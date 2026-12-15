import type { VaultMeta } from '../types';

/**
 * Pure selector for auto-opening a passwordless vault on app startup.
 * Picks the activeId vault if present, else primary, else first vault,
 * and returns it only when `passwordless === true` and `alreadyTried` is false.
 */
export function shouldAutoOpen(
  vaults: VaultMeta[],
  activeId: string | null | undefined,
  alreadyTried: boolean
): VaultMeta | null {
  if (alreadyTried || !vaults || vaults.length === 0) return null;
  const candidate =
    (activeId ? vaults.find((v) => v.id === activeId) : undefined) ||
    vaults.find((v) => v.isPrimary) ||
    vaults[0];
  if (candidate && candidate.passwordless === true && !candidate.isDemo) {
    return candidate;
  }
  return null;
}
