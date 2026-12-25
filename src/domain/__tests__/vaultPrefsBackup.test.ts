import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import type { VaultData, VaultPreferences } from '../../types';
import { exportVaultEncrypted, importVaultEncrypted } from '../../services/backup';

describe('vault_prefs encrypted backup round-trip', () => {
  it('preserves vaultPrefs (including upiId and starredDocIds) across export and restore', async () => {
    const vaultId = crypto.randomUUID();
    const vaultPrefs: VaultPreferences = {
      id: 'vault_prefs',
      vaultId,
      starredDocIds: ['doc-1', 'doc-2'],
      lastAccountId: 'acc-1',
      peopleViewMode: 'table',
      upiId: 'growuser@okaxis',
      upiDisplayName: 'GrowLedger User',
      showShareBranding: true,
      updatedAt: new Date().toISOString(),
    };

    const data: VaultData = {
      accounts: [],
      transactions: [],
      categories: [],
      peopleLedger: [],
      budgets: [],
      goals: [],
      assets: [],
      liabilities: [],
      documents: [],
      vaultPrefs,
    };

    const meta = {
      id: vaultId,
      name: 'PrefsTestVault',
      salt: '',
      verifier: '',
      iterations: 600000,
      createdAt: new Date().toISOString(),
      currency: 'INR',
      numberFormat: 'indian' as const,
      fyStartMonth: 4,
      isPrimary: true,
      includeInFamilyOverview: true,
      autoLockMinutes: 5,
      exchangeRates: {},
    };

    const json = await exportVaultEncrypted(meta, data, 'StrongPass!123');
    const parsed = JSON.parse(json);
    expect(parsed.header?.iterations).toBe(600000);

    const restored = await importVaultEncrypted(json, 'StrongPass!123', 'RestoredPrefsVault');
    expect(restored.vault.name).toBe('RestoredPrefsVault');
    expect(restored.data.vaultPrefs?.upiId).toBe('growuser@okaxis');
    expect(restored.data.vaultPrefs?.upiDisplayName).toBe('GrowLedger User');
    expect(restored.data.vaultPrefs?.starredDocIds).toEqual(['doc-1', 'doc-2']);
    expect(restored.data.vaultPrefs?.showShareBranding).toBe(true);
  });
});
