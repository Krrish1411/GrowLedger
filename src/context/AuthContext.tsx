import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import type { VaultMeta } from '../types';
import { db } from '../db';
import { unlockDelayMs, readFailState, nextFailState, type UnlockFailState } from '../utils/passwordStrength';
import {
  deriveKey,
  verifyKey,
  generateVerifier,
  hashStringSHA256,
  DEFAULT_PBKDF2_ITERATIONS,
  LEGACY_PBKDF2_ITERATIONS,
  PASSWORDLESS_SECRET,
} from '../services/crypto';
import { shouldAutoOpen } from '../utils/passwordless';
import { saveRouteScrollPosition } from '../utils/scrollLock';
import { flushAllPendingDeletes } from '../utils/undoQueue';
import { autoMigrateVaultTo600k } from '../services/storage';
import { App as CapApp } from '@capacitor/app';
import { isNativeMobile, isElectron } from '../utils/native';
import { isFilePickerActive } from '../utils/filePickerGuard';
import { flushPendingAutoBackup } from '../services/autoBackupQueue';
import { isNativeBiometricPromptActive } from '../utils/nativeBiometric';

interface AuthContextType {
  activeVault: VaultMeta | null;
  allVaults: VaultMeta[];
  isUnlocked: boolean;
  isDecoyMode: boolean;
  isPasswordless: boolean;
  unlockWaitUntil: number | null;
  sessionKey: CryptoKey | null;
  isLoading: boolean;
  isWelcomePreviewOpen: boolean;
  openWelcomePage: () => void;
  closeWelcomePage: () => void;
  unlockVaultWithPassword: (vaultId: string, password: string) => Promise<boolean>;
  lockVault: () => void;
  refreshVaultList: () => Promise<void>;
  setActiveVaultMeta: (vault: VaultMeta) => void;
  setSessionCredentials: (vault: VaultMeta, key: CryptoKey) => void;
  exitDemoVault: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [allVaults, setAllVaults] = useState<VaultMeta[]>([]);
  const [activeVault, setActiveVault] = useState<VaultMeta | null>(null);
  const [sessionKey, setSessionKey] = useState<CryptoKey | null>(null);
  const [isDecoyMode, setIsDecoyMode] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [unlockWaitUntil, setUnlockWaitUntil] = useState<number | null>(null);
  const [isWelcomePreviewOpen, setIsWelcomePreviewOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.sessionStorage.getItem('growledger_welcome_preview_open') === '1';
    } catch {
      return false;
    }
  });

  const lockTimerRef = useRef<number | null>(null);
  const lastUnlockTimeRef = useRef<number>(0);
  const isUnlockingRef = useRef<boolean>(false);
  const autoOpenTriedRef = useRef<boolean>(false);

  const activeVaultRef = useRef<VaultMeta | null>(activeVault);
  activeVaultRef.current = activeVault;

  const isUnlocked = Boolean(activeVault && sessionKey);

  // Load all vaults from IndexedDB on initial mount (and purge temporary demo vaults on refresh)
  const refreshVaultList = useCallback(async (isInitialStartup = false, overrideActiveVault?: VaultMeta) => {
    try {
      if (isInitialStartup) {
        // Automatically delete ephemeral demo vaults on browser refresh/startup
        const allVaultsInDb = await db.vaults.toArray();
        const demoVaults = allVaultsInDb.filter((v) => Boolean(v.isDemo));
        for (const dv of demoVaults) {
          await db.records.where('vaultId').equals(dv.id).delete();
          await db.vaults.delete(dv.id);
        }
      }

      const vaults = await db.vaults.toArray();
      setAllVaults(vaults);

      const targetCurrent = overrideActiveVault ?? activeVaultRef.current;
      if (targetCurrent) {
        const refreshedActive = vaults.find((v) => v.id === targetCurrent.id) || targetCurrent;
        activeVaultRef.current = refreshedActive;
        setActiveVault(refreshedActive);
      } else if (vaults.length > 0) {
        // Select primary or first non-demo vault by default
        const primary = vaults.find((v) => v.isPrimary) || vaults[0];
        activeVaultRef.current = primary;
        setActiveVault(primary);
      } else {
        activeVaultRef.current = null;
        setActiveVault(null);
      }
    } catch (err) {
      console.error('Failed to load vaults:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshVaultList(true);
  }, [refreshVaultList]);

  // Exit & delete demo vault cleanly
  const exitDemoVault = useCallback(async () => {
    try {
      const allVaultsInDb = await db.vaults.toArray();
      const demoVaults = allVaultsInDb.filter((v) => Boolean(v.isDemo));
      for (const dv of demoVaults) {
        await db.records.where('vaultId').equals(dv.id).delete();
        await db.vaults.delete(dv.id);
      }
    } catch (err) {
      console.error('Error exiting demo vault:', err);
    }
    setSessionKey(null);
    setIsWelcomePreviewOpen(false);
    activeVaultRef.current = null;
    setActiveVault(null);
    await refreshVaultList(false);
  }, [refreshVaultList]);

  // Lock the active session: wipe sessionKey and reset state (works for both protected and passwordless vaults)
  const lockVault = useCallback(() => {
    void flushAllPendingDeletes();
    void flushPendingAutoBackup('lock');
    saveRouteScrollPosition();
    autoOpenTriedRef.current = true;
    setSessionKey(null);
    setIsDecoyMode(false);
    if (lockTimerRef.current) {
      clearTimeout(lockTimerRef.current);
      lockTimerRef.current = null;
    }
  }, []);

  const openWelcomePage = useCallback(() => {
    void flushPendingAutoBackup('lock');
    saveRouteScrollPosition();
    autoOpenTriedRef.current = true;
    setSessionKey(null);
    setIsDecoyMode(false);
    if (lockTimerRef.current) {
      clearTimeout(lockTimerRef.current);
      lockTimerRef.current = null;
    }
    try {
      window.sessionStorage.setItem('growledger_welcome_preview_open', '1');
    } catch {}
    setIsWelcomePreviewOpen(true);
  }, []);

  const closeWelcomePage = useCallback(() => {
    try {
      window.sessionStorage.removeItem('growledger_welcome_preview_open');
    } catch {}
    setIsWelcomePreviewOpen(false);
  }, []);

  // Unlock with password (or opaque decoy PIN)
  const unlockVaultWithPassword = async (vaultId: string, password: string): Promise<boolean> => {
    if (isUnlockingRef.current) return false;
    isUnlockingRef.current = true;

    const failKey = `growledger_unlock_fail_${vaultId}`;
    let failState: UnlockFailState = { count: 0, lastAt: Date.now() };
    try {
      failState = readFailState(localStorage.getItem(failKey), Date.now());
    } catch {
      // ignore storage errors
    }

    const resetFailCount = () => {
      try {
        localStorage.removeItem(failKey);
      } catch {
        // ignore storage errors
      }
    };

    const recordFailure = (): UnlockFailState => {
      const next = nextFailState(failState, Date.now());
      try {
        localStorage.setItem(failKey, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    };

    const sleepWithWaitBanner = async (waitMs: number) => {
      if (waitMs <= 0) return;
      setUnlockWaitUntil(Date.now() + waitMs);
      try {
        await new Promise((resolve) => setTimeout(resolve, waitMs));
      } finally {
        setUnlockWaitUntil(null);
      }
    };

    let targetVault: VaultMeta | undefined;
    try {
      // Always fetch fresh from IndexedDB to ensure updated salt/verifier are used after password changes
      targetVault = (await db.vaults.get(vaultId)) || allVaults.find((v) => v.id === vaultId);
      if (!targetVault) return false;

      const migrationResult = await autoMigrateVaultTo600k(targetVault, password);
      if (migrationResult.isValid) {
        resetFailCount();
        setUnlockWaitUntil(null);
        lastUnlockTimeRef.current = Date.now();
        setIsDecoyMode(false);
        activeVaultRef.current = targetVault;
        setSessionKey(migrationResult.modernKey);
        setActiveVault(targetVault);
        await refreshVaultList(false, targetVault);
        if (targetVault.decoyConfig?.enabled && targetVault.decoyConfig.pinHash) {
          window.dispatchEvent(
            new CustomEvent('growledger-toast', {
              detail: { message: 'Re-save your decoy PIN in Settings to upgrade its security' },
            })
          );
        }
        return true;
      }

      // Check opaque encrypted decoy blob (skip for passwordless vaults)
      const decoyBlobRow = targetVault.passwordless
        ? null
        : await db.appConfig.get(`decoy_blob_${vaultId}`);
      if (decoyBlobRow?.value) {
        const blob = JSON.parse(decoyBlobRow.value) as {
          verifier: string;
          snapshot?: { iv: string; ciphertext: string };
        };
        if (blob?.verifier) {
          const decoyKey = await deriveKey(password, targetVault.salt, DEFAULT_PBKDF2_ITERATIONS);
          const isDecoyValid = await verifyKey(decoyKey, blob.verifier);
          if (isDecoyValid) {
            resetFailCount();
            lastUnlockTimeRef.current = Date.now();
            setIsDecoyMode(true);
            activeVaultRef.current = targetVault;
            setActiveVault(targetVault);
            setSessionKey(decoyKey);
            await refreshVaultList(false, targetVault);
            return true;
          }
        }
      }

      // Legacy fallback if older vault still has decoyConfig.pinHash (skip for passwordless vaults)
      if (!targetVault.passwordless && targetVault.decoyConfig?.enabled && targetVault.decoyConfig.pinHash) {
        const enteredHash = await hashStringSHA256(password);
        if (enteredHash === targetVault.decoyConfig.pinHash) {
          resetFailCount();
          lastUnlockTimeRef.current = Date.now();
          setIsDecoyMode(true);
          const decoyKey = await deriveKey(password, targetVault.salt);
          activeVaultRef.current = targetVault;
          setActiveVault(targetVault);
          setSessionKey(decoyKey);
          await refreshVaultList(false, targetVault);
          return true;
        }
      }

      if (!targetVault.passwordless) {
        const next = recordFailure();
        const wait = unlockDelayMs(next.count);
        await sleepWithWaitBanner(wait);
      }
      return false;
    } catch (err) {
      console.error('Error during vault unlock:', err);
      if (!targetVault?.passwordless) {
        const next = recordFailure();
        const wait = unlockDelayMs(next.count);
        await sleepWithWaitBanner(wait);
      }
      return false;
    } finally {
      isUnlockingRef.current = false;
    }
  };

  const setSessionCredentials = (vault: VaultMeta, key: CryptoKey) => {
    lastUnlockTimeRef.current = Date.now();
    try {
      window.sessionStorage.removeItem('growledger_welcome_preview_open');
    } catch {}
    setIsWelcomePreviewOpen(false);
    activeVaultRef.current = vault;
    setActiveVault(vault);
    setSessionKey(key);
  };

  const setActiveVaultMeta = (vault: VaultMeta) => {
    activeVaultRef.current = vault;
    setActiveVault(vault);
  };

  // Auto-open passwordless vault once on app startup
  useEffect(() => {
    if (isLoading || isUnlocked) return;
    const candidate = shouldAutoOpen(allVaults, activeVault?.id, autoOpenTriedRef.current);
    if (candidate) {
      autoOpenTriedRef.current = true;
      void unlockVaultWithPassword(candidate.id, PASSWORDLESS_SECRET);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading, isUnlocked, allVaults, activeVault]);

  // Setup auto-lock inactivity timer
  useEffect(() => {
    if (!isUnlocked || !activeVault || activeVault.passwordless) return;

    const rawMinutes = Number(activeVault.autoLockMinutes);
    if (rawMinutes === 0) return; // Explicitly configured as "never lock"
    const timeoutMinutes = !isNaN(rawMinutes) && rawMinutes > 0 ? rawMinutes : 5;
    const timeoutMs = Math.max(60000, timeoutMinutes * 60 * 1000); // Minimum 60 seconds

    const resetTimer = () => {
      if (lockTimerRef.current) {
        clearTimeout(lockTimerRef.current);
      }
      lockTimerRef.current = window.setTimeout(() => {
        // Protect against spurious triggers within 10 seconds of unlocking
        if (Date.now() - lastUnlockTimeRef.current < 10000) return;
        console.warn('Auto-lock triggered due to inactivity');
        lockVault();
      }, timeoutMs);
    };

    resetTimer();

    const activityEvents = ['mousedown', 'mousemove', 'keydown', 'touchstart', 'scroll'];
    activityEvents.forEach((evt) => window.addEventListener(evt, resetTimer, { passive: true }));

    return () => {
      if (lockTimerRef.current) {
        clearTimeout(lockTimerRef.current);
      }
      activityEvents.forEach((evt) => window.removeEventListener(evt, resetTimer));
    };
  }, [isUnlocked, activeVault, lockVault]);

  // Tab switch / app switch / window blur auto-lock
  useEffect(() => {
    if (!isUnlocked) return;

    const triggerAutoLockIfEnabled = () => {
      // 1.5-second grace period prevents browser password autofill modals
      // or initial focus switches from immediately locking
      if (Date.now() - lastUnlockTimeRef.current < 1500) {
        return;
      }
      if (isNativeBiometricPromptActive() || isFilePickerActive()) {
        return;
      }

      const autoLockTab = localStorage.getItem('khata_auto_lock_tab_switch') === 'true';
      if (autoLockTab) {
        console.warn('Auto-lock triggered on tab / app switch');
        lockVault();
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        triggerAutoLockIfEnabled();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', triggerAutoLockIfEnabled);

    let blurTimer: number | null = null;
    const handleWindowBlur = () => {
      if (!isElectron) return;
      if (blurTimer !== null) window.clearTimeout(blurTimer);
      blurTimer = window.setTimeout(() => {
        if (!document.hasFocus() && !isFilePickerActive()) {
          triggerAutoLockIfEnabled();
        }
      }, 250);
    };
    const handleWindowFocus = () => {
      if (blurTimer !== null) {
        window.clearTimeout(blurTimer);
        blurTimer = null;
      }
    };
    if (isElectron) {
      window.addEventListener('blur', handleWindowBlur);
      window.addEventListener('focus', handleWindowFocus);
    }

    let capListener: { remove: () => Promise<void> } | null = null;
    if (isNativeMobile) {
      CapApp.addListener('appStateChange', ({ isActive }) => {
        if (!isActive) {
          triggerAutoLockIfEnabled();
        }
      })
        .then((handle) => {
          capListener = handle;
        })
        .catch(() => {});
    }

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', triggerAutoLockIfEnabled);
      if (blurTimer !== null) window.clearTimeout(blurTimer);
      if (isElectron) {
        window.removeEventListener('blur', handleWindowBlur);
        window.removeEventListener('focus', handleWindowFocus);
      }
      if (capListener) {
        void capListener.remove();
      }
    };
  }, [isUnlocked, activeVault, lockVault]);

  const isPasswordless = Boolean(activeVault?.passwordless);

  return (
    <AuthContext.Provider
      value={{
        activeVault,
        allVaults,
        isUnlocked,
        sessionKey,
        isLoading,
        isWelcomePreviewOpen,
        openWelcomePage,
        closeWelcomePage,
        unlockVaultWithPassword,
        lockVault,
        refreshVaultList,
        setActiveVaultMeta,
        setSessionCredentials,
        isDecoyMode,
        isPasswordless,
        unlockWaitUntil,
        exitDemoVault,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
