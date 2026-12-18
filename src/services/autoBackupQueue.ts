import { Capacitor } from '@capacitor/core';
import { saveAppFile } from './fileSaver';
import { getStoredAutoBackupLimit } from '../domain/accountLifecycle';

export interface StagedEncryptedAutoBackup {
  filename: string;
  ciphertextJson: string;
  stateSig: string;
}

let staged: StagedEncryptedAutoBackup | null = null;
let lastSavedSig: string | null = null;

export function stageEncryptedAutoBackup(
  prepared: StagedEncryptedAutoBackup | null
): void {
  staged = prepared;
}

export function hasUnsavedAutoBackup(): boolean {
  return Boolean(staged && staged.stateSig !== lastSavedSig);
}

export async function flushPendingAutoBackup(
  reason: 'lock' | 'close' | 'background' | 'manual'
): Promise<boolean> {
  try {
    if (localStorage.getItem('growledger_auto_backup_on_close') === 'false') {
      return false;
    }
  } catch {
    // ignore storage errors
  }

  if (!staged) return false;
  if (staged.stateSig === lastSavedSig) return false;

  const snapshot = staged;
  const maxRetained = getStoredAutoBackupLimit();

  const electronAPI = (window as unknown as {
    electronAPI?: {
      system?: {
        saveAutoBackup?: (
          filename: string,
          content: string,
          maxFiles?: number
        ) => Promise<{ ok: boolean }>;
      };
    };
  }).electronAPI;

  try {
    if (electronAPI?.system?.saveAutoBackup) {
      const res = await electronAPI.system.saveAutoBackup(
        snapshot.filename,
        snapshot.ciphertextJson,
        maxRetained
      );
      if (!res?.ok) return false;
    } else if (Capacitor.isNativePlatform()) {
      await saveAppFile({
        content: snapshot.ciphertextJson,
        filename: snapshot.filename,
        mimeType: 'application/octet-stream',
        replaceExisting: true,
        prunePrefix: 'GrowLedger-AutoBackup-',
        maxRetained,
      });
    } else if (reason === 'close' || reason === 'manual') {
      await saveAppFile({
        content: snapshot.ciphertextJson,
        filename: snapshot.filename,
        mimeType: 'application/octet-stream',
      });
    } else {
      return false;
    }

    lastSavedSig = snapshot.stateSig;
    try {
      localStorage.setItem('growledger_last_auto_backup_name', snapshot.filename);
      localStorage.setItem('growledger_last_auto_backup_at', new Date().toISOString());
    } catch {
      // ignore storage errors
    }

    if (reason === 'lock' || reason === 'close') {
      staged = null;
    }
    return true;
  } catch {
    return false;
  }
}
