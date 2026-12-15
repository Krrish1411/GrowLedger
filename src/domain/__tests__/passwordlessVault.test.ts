import 'fake-indexeddb/auto';
import { describe, it, expect } from 'vitest';
import { shouldAutoOpen } from '../../utils/passwordless';
import { createVault, unlockVault } from '../../services/storage';
import { deriveKey, verifyKey, PASSWORDLESS_SECRET } from '../../services/crypto';
import { exportVaultEncrypted, importVaultEncrypted } from '../../services/backup';
import type { VaultMeta } from '../../types';

const makeVault = (overrides: Partial<VaultMeta>): VaultMeta => ({
  id: 'v1',
  name: 'Main',
  salt: 'salt',
  verifier: 'verifier',
  createdAt: '2026-01-01T00:00:00.000Z',
  currency: 'INR',
  numberFormat: 'indian',
  fyStartMonth: 4,
  isPrimary: true,
  includeInFamilyOverview: true,
  autoLockMinutes: 5,
  exchangeRates: { INR: 1, USD: 85, EUR: 92, GBP: 108, AED: 23, SGD: 63 },
  ...overrides,
});

describe('shouldAutoOpen', () => {
  it('returns null when alreadyTried is true or vaults empty', () => {
    const pwless = makeVault({ id: 'v1', passwordless: true });
    expect(shouldAutoOpen([pwless], 'v1', true)).toBeNull();
    expect(shouldAutoOpen([], null, false)).toBeNull();
  });

  it('prefers activeId, then primary, then first vault when passwordless', () => {
    const v1 = makeVault({ id: 'v1', isPrimary: true, passwordless: false });
    const v2 = makeVault({ id: 'v2', isPrimary: false, passwordless: true });
    expect(shouldAutoOpen([v1, v2], 'v2', false)?.id).toBe('v2');
    expect(shouldAutoOpen([v1, v2], 'v1', false)).toBeNull();
  });

  it('falls back to primary or first vault when activeId is absent and ignores demo vaults', () => {
    const v1 = makeVault({ id: 'v1', isPrimary: false, passwordless: false });
    const v2 = makeVault({ id: 'v2', isPrimary: true, passwordless: true });
    const demo = makeVault({ id: 'demo1', isPrimary: false, passwordless: true, isDemo: true });
    expect(shouldAutoOpen([v1, v2], null, false)?.id).toBe('v2');
    expect(shouldAutoOpen([demo], 'demo1', false)).toBeNull();
  });
});

describe('passwordless vault creation & backup', () => {
  it('creates a passwordless vault that verifies with PASSWORDLESS_SECRET', async () => {
    const { vault, data } = await createVault({
      name: 'Family Quick Vault',
      password: '',
      passwordless: true,
    });
    expect(vault.passwordless).toBe(true);
    const derived = await deriveKey(PASSWORDLESS_SECRET, vault.salt, vault.iterations);
    const ok = await verifyKey(derived, vault.verifier);
    expect(ok).toBe(true);
    expect(data.accounts.length).toBeGreaterThan(0);
  });

  it('unlocks a passwordless vault without user password even alongside a passworded vault', async () => {
    const locked = await createVault({
      name: 'Locked Vault',
      password: 'StrongPassword#2026',
      passwordless: false,
    });
    const open = await createVault({
      name: 'Open Vault',
      password: '',
      passwordless: true,
    });

    const unlockedLocked = await unlockVault(locked.vault.id, PASSWORDLESS_SECRET);
    expect(unlockedLocked).toBeNull();

    const unlockedOpen = await unlockVault(open.vault.id, PASSWORDLESS_SECRET);
    expect(unlockedOpen).not.toBeNull();
    expect(unlockedOpen?.vault.id).toBe(open.vault.id);
    expect(unlockedOpen?.vault.passwordless).toBe(true);
  });

  it('backup export requires explicit passphrase and restores as password-protected by default', async () => {
    const { vault, data } = await createVault({
      name: 'NoPass Vault',
      password: '',
      passwordless: true,
    });

    const backupPass = 'Backup#Pass99';
    const json = await exportVaultEncrypted(vault, data, backupPass);

    await expect(importVaultEncrypted(json, PASSWORDLESS_SECRET)).rejects.toThrow();

    const restored = await importVaultEncrypted(json, backupPass, 'Restored Protected');
    expect(restored.vault.name).toBe('Restored Protected');
    expect(restored.vault.passwordless).toBe(false);
    expect(shouldAutoOpen([restored.vault], restored.vault.id, false)).toBeNull();
  });
});
