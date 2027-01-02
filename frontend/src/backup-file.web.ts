import { checkBackupSize, parseBackupJson } from './backup-json';
import type { Snapshot } from './domain';

export function pickBackupFile(): Promise<Snapshot | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    // The OS picker must be opened in the original user gesture.
    input.oncancel = () => resolve(null);
    input.onchange = async () => {
      try {
        const file = input.files?.[0];
        if (!file) { resolve(null); return; }
        checkBackupSize(file.size);
        resolve(parseBackupJson(await file.text()));
      } catch (error) { reject(error); }
    };
    input.click();
  });
}

export async function exportBackupFile(json: string): Promise<string | null> {
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'service-backup.json';
  document.body.appendChild(a);
  try { a.click(); }
  finally {
    a.remove();
    // Mobile browsers can need a moment to start reading the Blob.
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
  return 'JSON download requested.';
}
