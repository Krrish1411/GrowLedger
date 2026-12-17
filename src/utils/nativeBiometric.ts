import { Capacitor, registerPlugin } from '@capacitor/core';

interface GrowLedgerBiometricPlugin {
  isAvailable(): Promise<{ available: boolean }>;
  authenticateOnly(options?: {
    title?: string;
    subtitle?: string;
    negativeButtonText?: string;
  }): Promise<{ verified: boolean }>;
  saveVaultSecret(options: { vaultId: string; secret: string }): Promise<{ saved: boolean }>;
  getVaultSecret(options: { vaultId: string }): Promise<{ secret: string }>;
  removeVaultSecret(options: { vaultId: string }): Promise<{ removed: boolean }>;
  hasVaultSecret(options: { vaultId: string }): Promise<{ hasSecret: boolean }>;
}

const GrowLedgerBiometric = registerPlugin<GrowLedgerBiometricPlugin>('GrowLedgerBiometric');

let activeBiometricPrompts = 0;

export function isNativeBiometricPromptActive(): boolean {
  return activeBiometricPrompts > 0;
}

export async function isBiometricAvailable(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const res = await GrowLedgerBiometric.isAvailable();
    return Boolean(res?.available);
  } catch {
    return false;
  }
}

export async function verifyNativeBiometric(options?: {
  title?: string;
  subtitle?: string;
  negativeButtonText?: string;
}): Promise<{ verified: boolean; error?: string }> {
  if (!Capacitor.isNativePlatform()) {
    return { verified: false, error: 'Biometrics are only available on the native mobile app.' };
  }
  activeBiometricPrompts += 1;
  try {
    const res = await GrowLedgerBiometric.authenticateOnly(options);
    return { verified: Boolean(res?.verified) };
  } catch (err: unknown) {
    return {
      verified: false,
      error: err instanceof Error ? err.message : 'Biometric verification cancelled or failed.',
    };
  } finally {
    activeBiometricPrompts = Math.max(0, activeBiometricPrompts - 1);
  }
}

export async function hasVaultBiometricSecret(vaultId: string): Promise<boolean> {
  if (!Capacitor.isNativePlatform() || !vaultId) return false;
  try {
    const res = await GrowLedgerBiometric.hasVaultSecret({ vaultId });
    return Boolean(res?.hasSecret);
  } catch {
    return false;
  }
}

export async function saveVaultBiometricSecret(
  vaultId: string,
  secret: string
): Promise<{ saved: boolean; error?: string }> {
  if (!Capacitor.isNativePlatform() || !vaultId || !secret) {
    return { saved: false, error: 'Biometrics are only available on the native mobile app.' };
  }
  activeBiometricPrompts += 1;
  try {
    const res = await GrowLedgerBiometric.saveVaultSecret({ vaultId, secret });
    return { saved: Boolean(res?.saved) };
  } catch (err: unknown) {
    return {
      saved: false,
      error: err instanceof Error ? err.message : 'Biometric authentication cancelled or failed.',
    };
  } finally {
    activeBiometricPrompts = Math.max(0, activeBiometricPrompts - 1);
  }
}

export async function getVaultBiometricSecret(
  vaultId: string
): Promise<{ secret: string | null; error?: string }> {
  if (!Capacitor.isNativePlatform() || !vaultId) {
    return { secret: null, error: 'Biometrics unavailable.' };
  }
  activeBiometricPrompts += 1;
  try {
    const res = await GrowLedgerBiometric.getVaultSecret({ vaultId });
    return { secret: res?.secret || null };
  } catch (err: unknown) {
    return {
      secret: null,
      error: err instanceof Error ? err.message : 'Biometric authentication cancelled or failed.',
    };
  } finally {
    activeBiometricPrompts = Math.max(0, activeBiometricPrompts - 1);
  }
}

export async function removeVaultBiometricSecret(vaultId: string): Promise<void> {
  if (!Capacitor.isNativePlatform() || !vaultId) return;
  try {
    await GrowLedgerBiometric.removeVaultSecret({ vaultId });
  } catch {
    // ignore cleanup failures
  }
}
