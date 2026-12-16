// Encrypted Backup & Restore Service for Khata Ghar

import type { VaultMeta, VaultData } from '../types';
import {
  generateSalt,
  deriveKey,
  generateIV,
  bufferToHex,
  hexToBuffer,
  bufferToBase64,
  base64ToBuffer,
  generateVerifier,
  encryptData,
  DEFAULT_PBKDF2_ITERATIONS,
  LEGACY_PBKDF2_ITERATIONS,
  PASSWORDLESS_SECRET,
} from './crypto';
import { db } from '../db';
import { generateUUID } from './storage';
import { saveAppFile, type SaveFileResult } from './fileSaver';

export interface BackupHeader {
  app: 'KhataGhar' | 'GrowLedger';
  version: '1.0' | '2.0';
  formatVersion: 1;
  vaultName: string;
  exportDate: string;
  salt: string;
  iv: string;
  iterations?: number;
}

export interface BackupFileStructure {
  header: BackupHeader;
  ciphertext: string;
}

// 12-word mnemonic phrase wordlist (BIP-39 subset)
export const WORDLIST = [
  'amber', 'breeze', 'cedar', 'delta', 'ember', 'falcon', 'garnet', 'haven',
  'island', 'jasper', 'karma', 'lotus', 'marble', 'nectar', 'opal', 'pebble',
  'quartz', 'river', 'sapphire', 'timber', 'unity', 'valley', 'willow', 'zenith',
  'alpine', 'beacon', 'canyon', 'dune', 'echo', 'forest', 'grove', 'harbor',
  'indigo', 'jungle', 'lagoon', 'meadow', 'oasis', 'prairie', 'reef', 'summit',
  'tundra', 'upland', 'vortex', 'whisper', 'acorn', 'blossom', 'clover', 'drift',
];

export function generate12WordPassphrase(): string {
  const words: string[] = [];
  const randomBytes = new Uint8Array(12);
  crypto.getRandomValues(randomBytes);
  for (let i = 0; i < 12; i++) {
    const idx = randomBytes[i] % WORDLIST.length;
    words.push(WORDLIST[idx]);
  }
  return words.join(' ');
}

// Export Vault to Encrypted JSON string / file
export async function exportVaultEncrypted(
  vault: VaultMeta,
  data: VaultData,
  backupSecret: string
): Promise<string> {
  const salt = generateSalt();
  const key = await deriveKey(backupSecret, salt);
  const iv = generateIV();

  const payload = JSON.stringify({
    vault: {
      ...vault,
      id: generateUUID(), // New ID on export to avoid collisions
    },
    data,
  });

  const encoder = new TextEncoder();
  const ciphertextBuffer = await crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv,
    },
    key,
    encoder.encode(payload)
  );

  const backupObj: BackupFileStructure = {
    header: {
      app: 'GrowLedger',
      version: '2.0',
      formatVersion: 1,
      vaultName: vault.name,
      exportDate: new Date().toISOString(),
      salt,
      iv: bufferToHex(iv),
      iterations: DEFAULT_PBKDF2_ITERATIONS,
    },
    ciphertext: bufferToBase64(ciphertextBuffer),
  };

  return JSON.stringify(backupObj, null, 2);
}

/**
 * Encrypts a vault snapshot using an already-derived in-memory CryptoKey (sessionKey).
 * Used for zero-prompt AES-256-GCM encrypted auto-backups on app/tab close.
 * Can be restored anytime with importVaultEncrypted() using the vault's master password.
 */
export async function exportVaultEncryptedWithKey(
  vault: VaultMeta,
  data: VaultData,
  sessionKey: CryptoKey
): Promise<string> {
  const iv = generateIV();
  const payload = JSON.stringify({
    vault: {
      ...vault,
      id: generateUUID(),
    },
    data,
  });

  const encoder = new TextEncoder();
  const ciphertextBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    sessionKey,
    encoder.encode(payload)
  );

  const backupObj: BackupFileStructure = {
    header: {
      app: 'GrowLedger',
      version: '2.0',
      formatVersion: 1,
      vaultName: vault.name,
      exportDate: new Date().toISOString(),
      salt: vault.salt,
      iv: bufferToHex(iv),
      iterations: vault.iterations ?? DEFAULT_PBKDF2_ITERATIONS,
    },
    ciphertext: bufferToBase64(ciphertextBuffer),
  };

  return JSON.stringify(backupObj, null, 2);
}

export interface ImportVaultOptions {
  newVaultName?: string;
  passwordless?: boolean;
}

export interface InspectedBackupInfo {
  isEncrypted: boolean;
  suggestedName: string;
  sourceVaultName?: string;
  format: 'encrypted' | 'plain-snapshot';
  counts?: {
    accounts: number;
    transactions: number;
    categories: number;
    people: number;
    assets: number;
    liabilities: number;
    goals: number;
    budgets: number;
    plans: number;
    documents: number;
    notes: number;
  };
}

function cleanBackupFilenameToVaultName(fileName?: string): string {
  if (!fileName) return '';
  return fileName
    .replace(/\.(growledger|khataghar|json)$/i, '')
    .replace(/^GrowLedger_(Snapshot|Backup|AutoBackup)_/i, '')
    .replace(/_\d{4}-\d{2}-\d{2}(T\d{2}-\d{2})?$/i, '')
    .replace(/_/g, ' ')
    .trim();
}

function resolveImportOptions(
  optionsOrName?: string | ImportVaultOptions
): ImportVaultOptions {
  if (typeof optionsOrName === 'string') {
    return { newVaultName: optionsOrName };
  }
  return optionsOrName || {};
}

export function inspectBackupPayload(fileText: string, fileName?: string): InspectedBackupInfo {
  const parsed = JSON.parse(fileText);
  const isPlain =
    Boolean(parsed?.data) &&
    !parsed?.isEncrypted &&
    (parsed?.format === 'khataghar-portable-snapshot' ||
      parsed?.format === 'growledger-portable-snapshot' ||
      parsed?.app === 'GrowLedger' ||
      parsed?.app === 'KhataGhar');

  if (isPlain) {
    const data = parsed.data as VaultData;
    const rawMetaName = typeof parsed.vaultMeta?.name === 'string' ? parsed.vaultMeta.name.trim() : '';
    const suggestedName = rawMetaName || cleanBackupFilenameToVaultName(fileName) || 'Restored Vault';
    return {
      isEncrypted: false,
      format: 'plain-snapshot',
      suggestedName,
      sourceVaultName: rawMetaName || undefined,
      counts: {
        accounts: (data.accounts || []).length,
        transactions: (data.transactions || []).length,
        categories: (data.categories || []).length,
        people: (data.peopleLedger || []).length,
        assets: (data.assets || []).length,
        liabilities: (data.liabilities || []).length,
        goals: (data.goals || []).length,
        budgets: (data.budgets || []).length,
        plans: (data.plannedExpenses || []).length,
        documents: (data.documents || []).length,
        notes: (data.notes || []).length,
      },
    };
  }

  const headerName = typeof parsed?.header?.vaultName === 'string' ? parsed.header.vaultName.trim() : '';
  return {
    isEncrypted: true,
    format: 'encrypted',
    suggestedName: headerName || cleanBackupFilenameToVaultName(fileName) || 'Restored Vault',
    sourceVaultName: headerName || undefined,
  };
}

export async function decryptBackupToVaultData(
  backupJsonString: string,
  backupSecret?: string
): Promise<{ vaultMeta: Partial<VaultMeta>; data: VaultData; effectiveSecret?: string }> {
  const inspected = inspectBackupPayload(backupJsonString);
  if (!inspected.isEncrypted) {
    const parsed = JSON.parse(backupJsonString);
    return {
      vaultMeta: parsed.vaultMeta || {},
      data: parsed.data as VaultData,
    };
  }

  if (!backupSecret) {
    throw new Error('Please enter the backup password or passphrase.');
  }

  const backupObj = JSON.parse(backupJsonString) as BackupFileStructure;
  if (backupObj.header?.app !== 'KhataGhar' && backupObj.header?.app !== 'GrowLedger') {
    throw new Error('Invalid backup file: Not a GrowLedger / KhataGHAR backup.');
  }

  const { salt, iv } = backupObj.header;
  const ivBytes = hexToBuffer(iv);
  const ciphertextBytes = base64ToBuffer(backupObj.ciphertext);

  let decryptedBuffer: ArrayBuffer | null = null;
  let effectiveSecret = backupSecret;

  const candidateSecrets = [backupSecret];
  const normalized = backupSecret.trim().toLowerCase().replace(/[\r\n\t,]+/g, ' ').replace(/\s+/g, ' ');
  if (normalized !== backupSecret) {
    candidateSecrets.push(normalized);
  }

  const preferredIterations = backupObj.header.iterations ?? DEFAULT_PBKDF2_ITERATIONS;
  const candidateIterations = Array.from(
    new Set([preferredIterations, DEFAULT_PBKDF2_ITERATIONS, LEGACY_PBKDF2_ITERATIONS])
  );

  for (const secret of candidateSecrets) {
    for (const iter of candidateIterations) {
      try {
        const key = await deriveKey(secret, salt, iter);
        decryptedBuffer = await crypto.subtle.decrypt(
          { name: 'AES-GCM', iv: ivBytes },
          key,
          ciphertextBytes
        );
        if (decryptedBuffer) {
          effectiveSecret = secret;
          break;
        }
      } catch {
        // Try next candidate
      }
    }
    if (decryptedBuffer) break;
  }

  if (!decryptedBuffer) {
    throw new Error('Incorrect backup password or passphrase. Decryption failed.');
  }

  const decoder = new TextDecoder();
  const parsed = JSON.parse(decoder.decode(decryptedBuffer)) as { vault: VaultMeta; data: VaultData };
  return {
    vaultMeta: parsed.vault || {},
    data: parsed.data,
    effectiveSecret,
  };
}

// Restore Vault from Encrypted JSON
export async function importVaultEncrypted(
  backupJsonString: string,
  backupSecret: string,
  optionsOrName?: string | ImportVaultOptions
): Promise<{ vault: VaultMeta; data: VaultData; key: CryptoKey }> {
  const options = resolveImportOptions(optionsOrName);
  const { vaultMeta, data, effectiveSecret } = await decryptBackupToVaultData(backupJsonString, backupSecret);
  const parsed = { vault: vaultMeta as VaultMeta, data };
  const isPasswordless = Boolean(options.passwordless);
  const vaultSecret = isPasswordless ? PASSWORDLESS_SECRET : (effectiveSecret || backupSecret);

  const restoredVault: VaultMeta = {
    ...parsed.vault,
    id: generateUUID(),
    name: options.newVaultName || `${parsed.vault.name} (Restored)`,
    isPrimary: false,
    passwordless: isPasswordless,
    createdAt: new Date().toISOString(),
  };

  // Re-key vault with chosen secret (user's passphrase or PASSWORDLESS_SECRET)
  const newVaultSalt = generateSalt();
  const newVaultKey = await deriveKey(vaultSecret, newVaultSalt);
  restoredVault.salt = newVaultSalt;
  restoredVault.verifier = await generateVerifier(newVaultKey);
  restoredVault.iterations = DEFAULT_PBKDF2_ITERATIONS;

  // Save to IndexedDB
  await db.vaults.put(restoredVault);

  const encryptedRecords: Array<{ id: string; vaultId: string; type: any; iv: string; ciphertext: string; updatedAt: string }> = [];

  const types: Array<{ type: any; items: any[] }> = [
    { type: 'account', items: parsed.data.accounts || [] },
    { type: 'transaction', items: parsed.data.transactions || [] },
    { type: 'category', items: parsed.data.categories || [] },
    { type: 'people', items: parsed.data.peopleLedger || [] },
    { type: 'budget', items: parsed.data.budgets || [] },
    { type: 'goal', items: parsed.data.goals || [] },
    { type: 'asset', items: parsed.data.assets || [] },
    { type: 'liability', items: parsed.data.liabilities || [] },
    { type: 'document', items: parsed.data.documents || [] },
    { type: 'doc_folder', items: parsed.data.documentFolders || [] },
    { type: 'plan', items: parsed.data.plannedExpenses || [] },
    { type: 'note', items: (parsed.data as any).notes || [] },
    { type: 'folder', items: (parsed.data as any).folders || [] },
    {
      type: 'household_prefs',
      items: parsed.data.householdPrefs ? [parsed.data.householdPrefs] : [],
    },
  ];

  for (const group of types) {
    for (const item of group.items) {
      item.vaultId = restoredVault.id;
      const enc = await encryptData(item, newVaultKey);
      encryptedRecords.push({
        id: item.id,
        vaultId: restoredVault.id,
        type: group.type,
        iv: enc.iv,
        ciphertext: enc.ciphertext,
        updatedAt: item.updatedAt || new Date().toISOString(),
      });
    }
  }

  await db.records.bulkPut(encryptedRecords);

  return {
    vault: restoredVault,
    data: parsed.data,
    key: newVaultKey,
  };
}

// Trigger cross-platform file download / native Android Downloads/GrowLedger save
export async function downloadFile(
  content: string,
  filename: string,
  mimeType: string = 'application/json',
  options?: {
    replaceExisting?: boolean;
    prunePrefix?: string;
    maxRetained?: number;
    notifyToast?: boolean;
    toastMessage?: string;
  }
): Promise<SaveFileResult> {
  return saveAppFile({
    content,
    filename,
    mimeType,
    replaceExisting: options?.replaceExisting,
    prunePrefix: options?.prunePrefix,
    maxRetained: options?.maxRetained,
    notifyToast: options?.notifyToast,
    toastMessage: options?.toastMessage,
  });
}

// Restore Vault from Unencrypted Portable Snapshot (.khataghar)
export async function importPlainSnapshot(
  snapshotJsonString: string,
  masterPassword: string,
  optionsOrName?: string | ImportVaultOptions
): Promise<{ vault: VaultMeta; data: VaultData; key: CryptoKey }> {
  const options = resolveImportOptions(optionsOrName);
  const parsed = JSON.parse(snapshotJsonString);
  const data: VaultData = parsed.data;
  if (!data) throw new Error('Invalid snapshot: missing data payload.');

  const isPasswordless = Boolean(options.passwordless);
  const vaultSecret = isPasswordless ? PASSWORDLESS_SECRET : masterPassword;
  if (!isPasswordless && !vaultSecret) {
    throw new Error('Master password is required unless passwordless mode is chosen.');
  }

  const sourceMeta = parsed.vaultMeta || {};
  const newVaultSalt = generateSalt();
  const newVaultKey = await deriveKey(vaultSecret, newVaultSalt);
  const verifier = await generateVerifier(newVaultKey);

  const restoredVault: VaultMeta = {
    ...sourceMeta,
    id: generateUUID(),
    name: options.newVaultName || (sourceMeta.name ? `${sourceMeta.name} (Restored)` : 'Restored Vault'),
    currency: sourceMeta.currency || 'INR',
    numberFormat: sourceMeta.numberFormat || 'indian',
    fyStartMonth: sourceMeta.fyStartMonth || 4,
    includeInFamilyOverview: sourceMeta.includeInFamilyOverview ?? true,
    autoLockMinutes: sourceMeta.autoLockMinutes ?? 15,
    exchangeRates: sourceMeta.exchangeRates || { USD: 83.5, EUR: 90.2, GBP: 105.4, AED: 22.7, SGD: 62.1, CAD: 61.2, AUD: 54.8 },
    isPrimary: false,
    passwordless: isPasswordless,
    createdAt: new Date().toISOString(),
    salt: newVaultSalt,
    verifier,
    iterations: DEFAULT_PBKDF2_ITERATIONS,
  };

  await db.vaults.put(restoredVault);

  const encryptedRecords: Array<{ id: string; vaultId: string; type: any; iv: string; ciphertext: string; updatedAt: string }> = [];

  const types: Array<{ type: any; items: any[] }> = [
    { type: 'account', items: data.accounts || [] },
    { type: 'transaction', items: data.transactions || [] },
    { type: 'category', items: data.categories || [] },
    { type: 'people', items: data.peopleLedger || [] },
    { type: 'budget', items: data.budgets || [] },
    { type: 'goal', items: data.goals || [] },
    { type: 'asset', items: data.assets || [] },
    { type: 'liability', items: data.liabilities || [] },
    { type: 'document', items: data.documents || [] },
    { type: 'doc_folder', items: data.documentFolders || [] },
    { type: 'plan', items: data.plannedExpenses || [] },
    { type: 'note', items: (data as any).notes || [] },
    { type: 'folder', items: (data as any).folders || [] },
    {
      type: 'household_prefs',
      items: data.householdPrefs ? [data.householdPrefs] : [],
    },
  ];

  for (const group of types) {
    for (const item of group.items) {
      item.vaultId = restoredVault.id;
      const enc = await encryptData(item, newVaultKey);
      encryptedRecords.push({
        id: item.id,
        vaultId: restoredVault.id,
        type: group.type,
        iv: enc.iv,
        ciphertext: enc.ciphertext,
        updatedAt: item.updatedAt || new Date().toISOString(),
      });
    }
  }

  await db.records.bulkPut(encryptedRecords);

  return {
    vault: restoredVault,
    data,
    key: newVaultKey,
  };
}

