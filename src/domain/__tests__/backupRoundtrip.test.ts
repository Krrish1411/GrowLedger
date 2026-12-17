import 'fake-indexeddb/auto';
import { describe, it, expect } from 'vitest';
import { exportVaultEncrypted, importVaultEncrypted } from '../../services/backup';
import { DEFAULT_PBKDF2_ITERATIONS } from '../../services/crypto';
import { db } from '../../db';
import type { VaultMeta, VaultData } from '../../types';

const sampleVault: VaultMeta = {
  id: 'v-backup-test',
  name: 'Test Backup Vault',
  salt: '00112233445566778899aabbccddeeff',
  verifier: 'v',
  iterations: DEFAULT_PBKDF2_ITERATIONS,
  createdAt: '2026-12-01T00:00:00.000Z',
  currency: 'INR',
  numberFormat: 'indian',
  fyStartMonth: 4,
  isPrimary: true,
  includeInFamilyOverview: true,
  autoLockMinutes: 5,
  exchangeRates: { INR: 1, USD: 85, EUR: 92, GBP: 108, AED: 23, SGD: 63 },
};

const sampleData: VaultData = {
  accounts: [
    {
      id: 'acc-1',
      vaultId: 'v-backup-test',
      name: 'Household Cash',
      type: 'cash',
      currency: 'INR',
      balance: 4500,
      isVisibleOnDashboard: true,
      tag: 'household',
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
  ],
  transactions: [
    {
      id: 'tx-500',
      vaultId: 'v-backup-test',
      accountId: 'acc-1',
      amount: 500,
      type: 'expense',
      categoryId: 'cat-food',
      currency: 'INR',
      date: '2026-12-01',
      note: 'Groceries 500',
      tags: ['household'],
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
  ],
  categories: [],
  budgets: [],
  goals: [],
  plannedExpenses: [],
  assets: [],
  liabilities: [],
  peopleLedger: [],
  documents: [],
  notes: [],
  householdPrefs: {
    id: 'hp-1',
    vaultId: 'v-backup-test',
    weeklyHouseholdBudget: 8000,
    simpleLang: 'en',
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
};

describe('backup roundtrip (pre-D5 legacy header and post-D5 600k header)', () => {
  it('writes iterations: 600000 in header and restores accounts, 500rs transaction, and householdPrefs', async () => {
    const json = await exportVaultEncrypted(sampleVault, sampleData, 'Strong#Backup99');
    const parsed = JSON.parse(json);
    expect(parsed.header.iterations).toBe(600000);

    const restored = await importVaultEncrypted(json, 'Strong#Backup99');
    expect(restored.data.accounts).toHaveLength(1);
    expect(restored.data.transactions).toHaveLength(1);
    expect(restored.data.transactions[0].amount).toBe(500);
    expect(restored.data.householdPrefs?.weeklyHouseholdBudget).toBe(8000);
  });

  it('restores legacy backup files that omit header.iterations', async () => {
    const json = await exportVaultEncrypted(sampleVault, sampleData, 'Strong#Backup99');
    const parsed = JSON.parse(json);
    delete parsed.header.iterations;
    const legacyJson = JSON.stringify(parsed);

    const restored = await importVaultEncrypted(legacyJson, 'Strong#Backup99');
    expect(restored.data.transactions[0].amount).toBe(500);
    expect(restored.data.accounts[0].name).toBe('Household Cash');
  });

  it('does not overwrite Vault 1 db.records rows on restore and preserves doc_payload records', async () => {
    await db.vaults.put(sampleVault);
    await db.records.put({
      id: 'tx-500',
      vaultId: sampleVault.id,
      type: 'transaction',
      iv: 'vault1-iv',
      ciphertext: 'vault1-ciphertext',
      updatedAt: '2026-12-01T00:00:00.000Z',
    });

    const dataWithDocs: VaultData = {
      ...sampleData,
      documents: [
        {
          id: 'doc-1',
          vaultId: 'v-backup-test',
          name: 'Receipt.pdf',
          fileType: 'application/pdf',
          fileSize: 128,
          linkedType: 'none',
          createdAt: '2026-12-01T00:00:00.000Z',
          updatedAt: '2026-12-01T00:00:00.000Z',
          links: [],
        },
      ],
      docPayloads: [
        {
          id: 'payload_doc-1',
          vaultId: 'v-backup-test',
          dataUrl: 'data:application/pdf;base64,JVBERi0=',
          mimeType: 'application/pdf',
          updatedAt: '2026-12-01T00:00:00.000Z',
        },
      ],
    };

    const json = await exportVaultEncrypted(sampleVault, dataWithDocs, 'Strong#Backup99');
    const restored = await importVaultEncrypted(json, 'Strong#Backup99', { newVaultName: 'Restored Copy' });

    const originalTxRow = await db.records.get('tx-500');
    expect(originalTxRow).toBeDefined();
    expect(originalTxRow?.vaultId).toBe(sampleVault.id);
    expect(originalTxRow?.ciphertext).toBe('vault1-ciphertext');

    expect(restored.vault.id).not.toBe(sampleVault.id);
    expect(restored.data.transactions[0].id).not.toBe('tx-500');
    expect(restored.data.transactions[0].accountId).toBe(restored.data.accounts[0].id);

    expect(restored.data.documents).toHaveLength(1);
    expect(restored.data.docPayloads).toHaveLength(1);
    const remappedDocId = restored.data.documents[0].id;
    expect(remappedDocId).not.toBe('doc-1');
    expect(restored.data.docPayloads![0].id).toBe(`payload_${remappedDocId}`);

    const restoredPayloadRow = await db.records.get(`payload_${remappedDocId}`);
    expect(restoredPayloadRow).toBeDefined();
    expect(restoredPayloadRow?.vaultId).toBe(restored.vault.id);
    expect(restoredPayloadRow?.type).toBe('doc_payload');
  });
});
