export const MANUAL_BACKUP_TS_KEY = 'growledger_last_manual_backup_at';
export const BACKUP_FRESHNESS_EVENT = 'growledger:backup-recorded';
export const BACKUP_FRESHNESS_THRESHOLD_MS = 7 * 24 * 60 * 60 * 1000;

export function getLastManualBackupTimestamp(): string | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    return localStorage.getItem(MANUAL_BACKUP_TS_KEY);
  } catch {
    return null;
  }
}

export function recordManualBackupTimestamp(date: Date = new Date()): string {
  const iso = date.toISOString();
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(MANUAL_BACKUP_TS_KEY, iso);
    } catch {
      // ignore storage errors
    }
  }
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    try {
      window.dispatchEvent(new CustomEvent<string>(BACKUP_FRESHNESS_EVENT, { detail: iso }));
    } catch {
      // ignore event errors
    }
  }
  return iso;
}

export function isBrowserBackupDue(params: {
  hasData: boolean;
  isElectronApp: boolean;
  isNativeMobileApp: boolean;
  isDemoMode: boolean;
  nowMs?: number;
}): boolean {
  const { hasData, isElectronApp, isNativeMobileApp, isDemoMode, nowMs = Date.now() } = params;
  if (isElectronApp || isNativeMobileApp || isDemoMode || !hasData) {
    return false;
  }
  const iso = getLastManualBackupTimestamp();
  if (!iso) return true;
  const savedMs = Date.parse(iso);
  if (!Number.isFinite(savedMs)) return true;
  return nowMs - savedMs >= BACKUP_FRESHNESS_THRESHOLD_MS;
}
