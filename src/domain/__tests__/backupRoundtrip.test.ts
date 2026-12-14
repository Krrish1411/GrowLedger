import 'fake-indexeddb/auto';
import { describe, it, expect } from 'vitest';
import { exportVaultEncrypted, importVaultEncrypted } from '../../services/backup';
import { DEFAULT_PBKDF2_ITERATIONS } from '../../services/crypto';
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
});
