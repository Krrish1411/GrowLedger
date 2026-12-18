export const ALLOWED_BACKUP_EXTENSIONS = [
  '.growledger',
  '.khataghar',
  '.khata',
  '.json',
  '.sqlite',
  '.db',
] as const;

export const ALLOWED_BACKUP_EXT_REGEX = /\.(growledger|khataghar|khata|json|sqlite|db)$/i;

export function isAllowedBackupFile(file: File): boolean {
  return ALLOWED_BACKUP_EXT_REGEX.test(file.name.trim());
}
