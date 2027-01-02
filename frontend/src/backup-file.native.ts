import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { StorageAccessFramework, writeAsStringAsync } from 'expo-file-system/legacy';
import { checkBackupSize, parseBackupJson } from './backup-json';
import type { Snapshot } from './domain';

/** Use the OS file picker (including local Downloads/Files); no Google login needed. */
export async function pickBackupFile(): Promise<Snapshot | null> {
  // Some Android providers label JSON as text/plain or application/octet-stream.
  const result = await DocumentPicker.getDocumentAsync({
    type: '*/*', multiple: false, copyToCacheDirectory: true,
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  const file = new File(asset.uri);
  checkBackupSize(asset.size);
  checkBackupSize(file.size);
  return parseBackupJson(await file.text());
}

/** Share a real .json file, not a message containing the JSON text. */
export async function exportBackupFile(json: string): Promise<string | null> {
  // Android 11+ can save directly to an OS-selected local directory (SAF).
  // SDK 58 exposes this stable API in expo-file-system/legacy.
  if (Platform.OS === 'android' && Number(Platform.Version) >= 30) {
    const permission = await StorageAccessFramework.requestDirectoryPermissionsAsync();
    if (!permission.granted) return null;
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const name = `flashcard-backup-${stamp}`;
    const uri = await StorageAccessFramework.createFileAsync(permission.directoryUri, name, 'application/json');
    await writeAsStringAsync(uri, json);
    return 'JSON backup written to the selected folder.';
  }

  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('File sharing is unavailable on this device.');
  }
  const file = new File(Paths.cache, 'service-backup.json');
  file.create({ overwrite: true });
  await file.write(json);
  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/json',
    UTI: 'public.json',
    dialogTitle: 'Save or share DIY FlashCard backup',
  });
  return 'JSON share sheet closed. Check that the file was saved.';
}
