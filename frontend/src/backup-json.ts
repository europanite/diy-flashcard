import { validateSnapshot, type Snapshot } from './domain.ts';

export const MAX_BACKUP_BYTES = 20 * 1024 * 1024;

export function checkBackupSize(size: number | undefined): void {
  if (size !== undefined && (!Number.isFinite(size) || size < 0 || size > MAX_BACKUP_BYTES)) {
    throw new Error('The file must be 20 MB or smaller.');
  }
}

/** Identical validation for local JSON on Web, Android and iOS. */
export function parseBackupJson(text: string): Snapshot {
  // Native and web adapters check actual file size before reading.
  checkBackupSize(text.length);
  const data: unknown = JSON.parse(text.replace(/^\uFEFF/, ''));
  validateSnapshot(data);
  return data;
}
