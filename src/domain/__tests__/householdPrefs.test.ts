import 'fake-indexeddb/auto';
import { describe, it, expect } from 'vitest';
import {
  buildMigratedHouseholdPrefs,
  daysSinceCount,
  getEffectivePresets,
  getEffectiveReminder,
  getEffectiveWeeklyBudget,
  mergeHouseholdPrefs,
} from '../householdPrefs';
import { createVault } from '../../services/storage';
import { exportVaultEncrypted, importVaultEncrypted } from '../../services/backup';
import type { VaultData } from '../../types';
import { db } from '../../db';

describe('householdPrefs domain & encrypted backup round-trip', () => {
  it('merges preferences cleanly without clobbering existing fields', () => {
    const first = mergeHouseholdPrefs(undefined, 'v1', {
      weeklyHouseholdBudget: 3500,
      simpleLang: 'hi',
    });
    const second = mergeHouseholdPrefs(first, 'v1', {
      reminder: { enabled: true, time: '20:30' },
    });

    expect(second.vaultId).toBe('v1');
    expect(second.weeklyHouseholdBudget).toBe(3500);
    expect(second.simpleLang).toBe('hi');
    expect(second.reminder).toEqual({ enabled: true, time: '20:30' });
  });

  it('migrates legacy localStorage keys once and reads effective defaults cleanly', () => {
    localStorage.setItem('growledger_household_weekly_budget_v-mig', '4000');
    localStorage.setItem(
      'growledger_household_presets_v-mig',
      JSON.stringify([{ label: 'Milk', amount: 65 }])
    );
    localStorage.setItem(
      'growledger_household_reminder_v-mig',
      JSON.stringify({ enabled: true, time: '21:00' })
    );
    localStorage.setItem('growledger_simple_lang', 'gu');

    const migrated = buildMigratedHouseholdPrefs('v-mig');
    expect(migrated).toBeDefined();
    expect(getEffectiveWeeklyBudget(migrated, 'v-mig')).toBe(4000);
    expect(getEffectivePresets(migrated, 'v-mig')).toEqual([{ label: 'Milk', amount: 65 }]);
    expect(getEffectiveReminder(migrated, 'v-mig')).toEqual({ enabled: true, time: '21:00' });
    expect(migrated?.simpleLang).toBe('gu');
  });

  it('preserves household_prefs across exportVaultEncrypted -> importVaultEncrypted -> DB', async () => {
    const { vault, key } = await createVault({
      name: 'Family Vault',
      password: 'StrongPass#2026',
      currency: 'INR',
    });
    const prefs = mergeHouseholdPrefs(undefined, vault.id, {
      weeklyHouseholdBudget: 2800,
      presets: [{ label: 'Groceries', amount: 350 }],
      reminder: { enabled: true, time: '20:00' },
      simpleLang: 'hi',
      lastCountedAt: '2026-12-12',
    });

    const vaultData: VaultData = {
      accounts: [],
      transactions: [],
      categories: [],
      peopleLedger: [],
      budgets: [],
      goals: [],
      assets: [],
      liabilities: [],
      documents: [],
      householdPrefs: prefs,
    };

    const encryptedJson = await exportVaultEncrypted(vault, vaultData, 'BackupSecret#99');
    void key;
    const restored = await importVaultEncrypted(encryptedJson, 'BackupSecret#99', 'Restored Family');

    expect(restored.data.householdPrefs).toMatchObject({
      weeklyHouseholdBudget: 2800,
      presets: [{ label: 'Groceries', amount: 350 }],
      reminder: { enabled: true, time: '20:00' },
      simpleLang: 'hi',
      lastCountedAt: '2026-12-12',
    });

    const dbRows = await db.records.where('vaultId').equals(restored.vault.id).toArray();
    expect(dbRows.some((r) => r.type === 'household_prefs')).toBe(true);
  });

  it('computes daysSinceCount accurately for null, same day, and past days', () => {
    expect(daysSinceCount(null, '2026-12-13')).toBeNull();
    expect(daysSinceCount(undefined, '2026-12-13')).toBeNull();
    expect(daysSinceCount('', '2026-12-13')).toBeNull();
    expect(daysSinceCount('2026-12-13', '2026-12-13')).toBe(0);
    expect(daysSinceCount('2026-12-11', '2026-12-13')).toBe(2);
    expect(daysSinceCount('2026-12-08', '2026-12-13')).toBe(5);
  });
});
