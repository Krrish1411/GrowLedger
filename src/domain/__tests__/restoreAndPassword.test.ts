import { describe, it, expect, beforeEach } from 'vitest';
import 'fake-indexeddb/auto';
import { db } from '../../db';
import { getPasswordRuleChecks, isAcceptablePassword, verifyKey } from '../../services/crypto';
import { exportVaultEncrypted, importPlainSnapshot, importVaultEncrypted } from '../../services/backup';
import { createVault } from '../../services/storage';
import { markMilestoneNoticeShown, getMilestoneShownNoticeIds } from '../../services/updater';
import type { VaultData } from '../../types';

describe('Password rules, Passwordless restore & Notice milestones', () => {
  beforeEach(async () => {
    const existing = await db.vaults.toArray();
    for (const v of existing) {
      await db.vaults.delete(v.id);
    }
    await db.records.clear();
    localStorage.clear();
  });

  it('keeps getPasswordRuleChecks and isAcceptablePassword strictly aligned on 10+ chars', () => {
    expect(getPasswordRuleChecks('Ab1!short').minLength).toBe(false);
    expect(isAcceptablePassword('Ab1!short').valid).toBe(false);

    const strong = 'StrongPass#2026';
    const checks = getPasswordRuleChecks(strong);
    expect(checks.allMet).toBe(true);
    expect(isAcceptablePassword(strong).valid).toBe(true);
  });

  it('supports restoring encrypted and plain backups as passwordless when requested', async () => {
    const { vault, key } = await createVault({
      name: 'Original Book',
      password: 'StrongPass#2026',
    });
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
    };
    expect(await verifyKey(key, vault.verifier)).toBe(true);

    const encryptedJson = await exportVaultEncrypted(vault, data, 'ExportPass#2026');
    const restoredEnc = await importVaultEncrypted(encryptedJson, 'ExportPass#2026', {
      newVaultName: 'Restored NoLock',
      passwordless: true,
    });
    expect(restoredEnc.vault.passwordless).toBe(true);
    expect(restoredEnc.vault.name).toBe('Restored NoLock');

    const plainSnapshot = JSON.stringify({
      app: 'GrowLedger',
      format: 'khataghar-portable-snapshot',
      isEncrypted: false,
      vaultMeta: { name: 'Plain Book' },
      data,
    });
    const restoredPlain = await importPlainSnapshot(plainSnapshot, '', {
      newVaultName: 'Plain NoLock',
      passwordless: true,
    });
    expect(restoredPlain.vault.passwordless).toBe(true);
    expect(restoredPlain.vault.name).toBe('Plain NoLock');
  });

  it('tracks demo and real_vault notice milestones independently', () => {
    markMilestoneNoticeShown('demo', 'notice-v2');
    expect(getMilestoneShownNoticeIds('demo')).toContain('notice-v2');
    expect(getMilestoneShownNoticeIds('real_vault')).not.toContain('notice-v2');
  });
});
