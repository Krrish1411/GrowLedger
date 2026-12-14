import { describe, it, expect } from 'vitest';
import { shouldAutoOpen } from '../../utils/passwordless';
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

  it('falls back to primary or first vault when activeId is absent', () => {
    const v1 = makeVault({ id: 'v1', isPrimary: false, passwordless: false });
    const v2 = makeVault({ id: 'v2', isPrimary: true, passwordless: true });
    expect(shouldAutoOpen([v1, v2], null, false)?.id).toBe('v2');
  });
});
