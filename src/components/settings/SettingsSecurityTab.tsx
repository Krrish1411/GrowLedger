import React, { lazy, Suspense, useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useVault } from '../../context/VaultContext';
import { usePrivacy } from '../../context/PrivacyContext';
import { useToast } from '../../ui/Toast';
import { Button } from '../common/Button';
import { HoldToConfirmButton } from '../common/HoldToConfirmButton';
import { Input } from '../common/Input';
import { Modal } from '../common/Modal';
import { PasswordStrengthMeter } from '../security/PasswordStrengthMeter';
import { PasswordRequirementsList } from '../security/PasswordRequirementsList';
import { PasswordProtectionCard } from './PasswordProtectionCard';
import { passwordStrength } from '../../utils/passwordStrength';
import {
  changeVaultPassword,
  deleteVaultCompletely,
  autoMigrateVaultTo600k,
} from '../../services/storage';
import {
  isAcceptablePassword,
  deriveKey,
  encryptData,
  generateVerifier,
  DEFAULT_PBKDF2_ITERATIONS,
} from '../../services/crypto';
import { db } from '../../db';
import {
  isBiometricAvailable,
  hasVaultBiometricSecret,
  saveVaultBiometricSecret,
  removeVaultBiometricSecret,
} from '../../utils/nativeBiometric';
import type { Account, Transaction } from '../../types';
import {
  KeyRound,
  Trash2,
  AlertTriangle,
  Shield,
  ShieldCheck,
  EyeOff,
  Eye,
  Lock,
  Fingerprint,
} from 'lucide-react';

const SecurityPrivacyView = lazy(() =>
  import('../../views/SecurityPrivacyView').then((m) => ({ default: m.SecurityPrivacyView }))
);

export const SettingsSecurityTab: React.FC = () => {
  const {
    activeVault,
    sessionKey,
    lockVault,
    refreshVaultList,
    setSessionCredentials,
  } = useAuth();
  const { accounts, transactions, categories, updateVaultSettings } = useVault();
  const { startInPrivacyMode, setStartInPrivacyMode } = usePrivacy();
  const { toast } = useToast();

  const [isSecurityArchOpen, setIsSecurityArchOpen] = useState(false);

  // Android Biometric Lock state (checked only when Security tab opens)
  const [bioAvailable, setBioAvailable] = useState(false);
  const [bioEnabled, setBioEnabled] = useState(false);
  const [showBioEnableForm, setShowBioEnableForm] = useState(false);
  const [bioPasswordInput, setBioPasswordInput] = useState('');
  const [bioError, setBioError] = useState('');
  const [isBioWorking, setIsBioWorking] = useState(false);

  useEffect(() => {
    let active = true;
    const checkBio = async () => {
      const available = await isBiometricAvailable();
      if (!active) return;
      setBioAvailable(available);
      if (available && activeVault?.id && !activeVault.passwordless) {
        const has = await hasVaultBiometricSecret(activeVault.id);
        if (active) setBioEnabled(has);
      } else {
        setBioEnabled(false);
      }
    };
    void checkBio();
    return () => {
      active = false;
    };
  }, [activeVault?.id, activeVault?.passwordless]);

  // Change Password State
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordChangeError, setPasswordChangeError] = useState('');
  const [passwordChangeSuccess, setPasswordChangeSuccess] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVault || !sessionKey) return;

    const acceptability = isAcceptablePassword(newPassword);
    if (!acceptability.valid) {
      setPasswordChangeError(
        acceptability.reason ||
          'High-end password required (min 10 characters, uppercase, lowercase, numbers, symbols).'
      );
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setPasswordChangeError('Passwords do not match.');
      return;
    }

    setIsChangingPassword(true);
    setPasswordChangeError('');
    setPasswordChangeSuccess('');

    try {
      const { updatedVault, newKey } = await changeVaultPassword(
        activeVault,
        sessionKey,
        newPassword
      );
      setSessionCredentials(updatedVault, newKey);
      await refreshVaultList();
      if (bioEnabled) {
        const bioRes = await saveVaultBiometricSecret(activeVault.id, newPassword);
        if (!bioRes.saved) {
          await removeVaultBiometricSecret(activeVault.id);
          setBioEnabled(false);
        }
      }
      setPasswordChangeSuccess(
        'Password changed successfully! Re-encryption complete. Locking vault to enforce re-authentication…'
      );
      setNewPassword('');
      setConfirmNewPassword('');
      setTimeout(() => {
        lockVault();
      }, 2000);
    } catch (err: any) {
      setPasswordChangeError(err.message || 'Failed to update vault password');
    } finally {
      setIsChangingPassword(false);
    }
  };

  // Duress PIN & Decoy Vault State
  const [decoyEnabled, setDecoyEnabled] = useState(activeVault?.decoyConfig?.enabled || false);
  const [decoyMode, setDecoyMode] = useState<'full_dummy' | 'mirror_scaled'>(
    activeVault?.decoyConfig?.mode || 'mirror_scaled'
  );
  const [decoyScaleFactor] = useState<number>(activeVault?.decoyConfig?.scaleFactor || 25);
  const [decoyPin, setDecoyPin] = useState('');
  const [confirmDecoyPin, setConfirmDecoyPin] = useState('');
  const [decoyMsg, setDecoyMsg] = useState('');
  const [decoyErr, setDecoyErr] = useState('');

  const handleSaveDecoy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVault) return;
    setDecoyErr('');
    setDecoyMsg('');

    if (decoyEnabled) {
      const existingBlob = await db.appConfig.get(`decoy_blob_${activeVault.id}`);
      if (!decoyPin && !existingBlob && !activeVault.decoyConfig?.pinHash) {
        setDecoyErr('Please choose a 4-8 digit Decoy PIN.');
        return;
      }

      if (decoyPin) {
        if (decoyPin.length < 4) {
          setDecoyErr('Decoy PIN must be at least 4 digits/characters.');
          return;
        }
        if (decoyPin !== confirmDecoyPin) {
          setDecoyErr('Decoy PINs do not match.');
          return;
        }

        try {
          const decoyKey = await deriveKey(decoyPin, activeVault.salt, DEFAULT_PBKDF2_ITERATIONS);
          const decoyVerifier = await generateVerifier(decoyKey);
          const cur = activeVault.currency || 'INR';
          const todayStr = new Date().toISOString().split('T')[0];

          const dummyAccs: Account[] = [
            {
              id: 'decoy-acc-1',
              vaultId: activeVault.id,
              name: 'Daily Wallet / Pocket Cash',
              type: 'wallet',
              currency: cur,
              balance: 1850,
              isVisibleOnDashboard: true,
              tag: 'personal',
              updatedAt: todayStr,
            },
            {
              id: 'decoy-acc-2',
              vaultId: activeVault.id,
              name: 'Primary Savings Bank',
              type: 'bank',
              currency: cur,
              balance: 4200,
              isVisibleOnDashboard: true,
              tag: 'personal',
              updatedAt: todayStr,
            },
          ];

          const dummyTxs: Transaction[] = [
            {
              id: 'decoy-tx-1',
              vaultId: activeVault.id,
              date: todayStr,
              amount: 45,
              type: 'expense',
              currency: cur,
              accountId: dummyAccs[0].id,
              categoryId: 'decoy-cat-1',
              note: 'Chai & snacks',
              updatedAt: todayStr,
            },
            {
              id: 'decoy-tx-2',
              vaultId: activeVault.id,
              date: todayStr,
              amount: 180,
              type: 'expense',
              currency: cur,
              accountId: dummyAccs[0].id,
              categoryId: 'decoy-cat-1',
              note: 'Groceries & milk',
              updatedAt: todayStr,
            },
          ];

          const useFullDummy = decoyMode === 'full_dummy' || accounts.length === 0;
          const decoyAccs: Account[] = useFullDummy
            ? dummyAccs
            : accounts.map((a) => ({
                ...a,
                balance: Math.min(4800, Math.max(240, Math.round(a.balance / decoyScaleFactor))),
              }));

          const decoyTxs: Transaction[] = useFullDummy
            ? dummyTxs
            : (transactions.length > 0 ? transactions.slice(0, 40) : dummyTxs).map((t) => ({
                ...t,
                amount: Math.max(20, Math.round(t.amount / decoyScaleFactor)),
              }));

          const snapshot = await encryptData(
            {
              accounts: decoyAccs,
              transactions: decoyTxs,
              categories: useFullDummy ? [] : categories,
            },
            decoyKey
          );

          await db.appConfig.put({
            key: `decoy_blob_${activeVault.id}`,
            value: JSON.stringify({ verifier: decoyVerifier, snapshot }),
          });
        } catch (encErr) {
          console.warn('Failed to pre-encrypt decoy snapshot:', encErr);
          setDecoyErr('Failed to save encrypted decoy vault.');
          return;
        }
      }

      await updateVaultSettings({
        decoyConfig: undefined,
      });
      setDecoyMsg('Decoy Vault saved securely! No plaintext PIN hash is stored in vault metadata.');
      setDecoyPin('');
      setConfirmDecoyPin('');
    } else {
      await db.appConfig.delete(`decoy_blob_${activeVault.id}`);
      await updateVaultSettings({
        decoyConfig: undefined,
      });
      setDecoyMsg('Decoy Vault disabled.');
    }
  };

  // Delete Vault Modal State
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteConfirmName, setDeleteConfirmName] = useState('');
  const [deleteConfirmPassword, setDeleteConfirmPassword] = useState('');
  const [showDeletePassword, setShowDeletePassword] = useState(false);
  const [isDeletingVault, setIsDeletingVault] = useState(false);
  const [deleteVaultError, setDeleteVaultError] = useState('');

  const handleOpenDeleteModal = () => {
    setDeleteConfirmName('');
    setDeleteConfirmPassword('');
    setShowDeletePassword(false);
    setDeleteVaultError('');
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDeleteVault = async () => {
    if (!activeVault || deleteConfirmName.trim() !== activeVault.name.trim()) return;
    if (!activeVault.passwordless && !deleteConfirmPassword) {
      setDeleteVaultError('Please enter your Master Password to confirm vault deletion.');
      return;
    }
    try {
      setIsDeletingVault(true);
      setDeleteVaultError('');
      if (!activeVault.passwordless) {
        const check = await autoMigrateVaultTo600k(activeVault, deleteConfirmPassword);
        if (!check.isValid) {
          setDeleteVaultError('Incorrect Master Password. Vault deletion cancelled.');
          setIsDeletingVault(false);
          return;
        }
      }
      await deleteVaultCompletely(activeVault.id);
      try {
        await removeVaultBiometricSecret(activeVault.id);
      } catch {
        // Ignore biometric cleanup errors on vault deletion
      }
      setIsDeleteModalOpen(false);
      setDeleteConfirmName('');
      setDeleteConfirmPassword('');
      window.location.reload();
    } catch (err: any) {
      console.error('Failed to delete vault completely:', err);
      setDeleteVaultError(err?.message || 'Failed to delete vault completely.');
      setIsDeletingVault(false);
    }
  };

  return (
    <>
      <div className="space-y-6">
        <div className="rounded-2xl border border-line bg-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-pine-soft border border-line grid place-items-center text-pine-text shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display font-bold text-sm text-ink">
                Security Architecture &amp; Cryptography Spec
              </h3>
              <p className="text-xs text-muted mt-0.5">
                PBKDF2-SHA256 (600,000+ iterations), AES-256-GCM per-record encryption, and what stays on-device.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsSecurityArchOpen(true)}
            className="self-start sm:self-center shrink-0"
          >
            Inspect Crypto Spec
          </Button>
        </div>

        {/* Auto-hide balances on launch (Privacy Shield default) */}
        <div className="rounded-2xl border border-line bg-card p-5 flex items-center justify-between gap-4 shadow-sm lift">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-mari-soft border border-line grid place-items-center text-mari-text shrink-0">
              <EyeOff className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display font-bold text-sm text-ink">
                Auto-hide balances on app launch
              </h3>
              <p className="text-xs text-muted mt-0.5">
                Start every session with numbers masked in Privacy Mode until you tap the eye button to reveal them.
              </p>
            </div>
          </div>
          <label className="relative inline-flex items-center cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={startInPrivacyMode}
              onChange={(e) => setStartInPrivacyMode(e.target.checked)}
              aria-label="Auto-hide balances on app launch"
              className="sr-only peer"
            />
            <div className="gl-toggle-track w-11 h-6 bg-moss peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-line after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-pine-600 border border-line"></div>
          </label>
        </div>

        <PasswordProtectionCard />

        {/* Native Android Biometric Lock (Fingerprint / Face) */}
        {bioAvailable && activeVault && !activeVault.passwordless && !activeVault.isDemo && (
          <div className="space-y-3">
            <h3 className="font-display font-bold text-xs uppercase tracking-wider text-muted px-1 flex items-center gap-2">
              <Fingerprint className="w-4 h-4 text-pine-600" />
              <span>Biometric Unlock (Fingerprint / Face)</span>
            </h3>

            <div className="rounded-2xl border border-line bg-card w-full p-5 sm:p-6 space-y-4 shadow-sm lift">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-bold text-ink">
                    {bioEnabled ? 'Biometric Unlock Enabled' : 'Unlock Vault with Biometrics'}
                  </div>
                  <p className="text-xs text-muted mt-0.5 leading-relaxed">
                    Uses Android Hardware Keystore (<code>BIOMETRIC_STRONG</code>). Requires Fingerprint or Face — automatically resets if new biometrics are enrolled on this device.
                  </p>
                </div>

                {bioEnabled ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    isLoading={isBioWorking}
                    onClick={async () => {
                      setIsBioWorking(true);
                      try {
                        await removeVaultBiometricSecret(activeVault.id);
                        setBioEnabled(false);
                        toast({ message: 'Biometric unlock disabled for this vault.' });
                      } finally {
                        setIsBioWorking(false);
                      }
                    }}
                    className="self-start sm:self-center shrink-0"
                  >
                    Disable Biometrics
                  </Button>
                ) : (
                  !showBioEnableForm && (
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        setBioError('');
                        setBioPasswordInput('');
                        setShowBioEnableForm(true);
                      }}
                      className="self-start sm:self-center shrink-0 gap-1.5"
                    >
                      <Fingerprint className="w-4 h-4" />
                      <span>Enable Biometric Unlock</span>
                    </Button>
                  )
                )}
              </div>

              {showBioEnableForm && !bioEnabled && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!bioPasswordInput || !activeVault) return;
                    setIsBioWorking(true);
                    setBioError('');
                    try {
                      const check = await autoMigrateVaultTo600k(activeVault, bioPasswordInput);
                      if (!check.isValid) {
                        setBioError('Incorrect master password for this vault.');
                        return;
                      }
                      const res = await saveVaultBiometricSecret(activeVault.id, bioPasswordInput);
                      if (!res.saved) {
                        setBioError(res.error || 'Biometric enrollment cancelled.');
                        return;
                      }
                      setBioEnabled(true);
                      setShowBioEnableForm(false);
                      setBioPasswordInput('');
                      toast({ message: 'Biometric Unlock enabled on this device!' });
                    } catch {
                      setBioError('Failed to verify password or save biometric key.');
                    } finally {
                      setIsBioWorking(false);
                    }
                  }}
                  className="space-y-3 pt-3 border-t border-line"
                >
                  {bioError && (
                    <div className="p-2.5 rounded-xl bg-flare-100/70 border border-flare-500/30 text-flare-700 text-xs font-semibold">
                      {bioError}
                    </div>
                  )}
                  <Input
                    type="password"
                    label="Verify Master Password Once"
                    placeholder="Enter current master password…"
                    value={bioPasswordInput}
                    onChange={(e) => setBioPasswordInput(e.target.value)}
                    required
                  />
                  <div className="flex items-center gap-2">
                    <Button type="submit" variant="primary" size="sm" isLoading={isBioWorking}>
                      Verify &amp; Enroll Biometrics
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setShowBioEnableForm(false);
                        setBioPasswordInput('');
                        setBioError('');
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        {bioAvailable && activeVault && activeVault.passwordless && !activeVault.isDemo && (
          <div className="rounded-2xl border border-line bg-card w-full p-5 sm:p-6 shadow-sm lift flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-moss border border-line grid place-items-center text-muted shrink-0">
              <Fingerprint className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-ink">
                Biometric Unlock (Fingerprint / Face)
              </div>
              <p className="text-xs text-muted mt-0.5 leading-relaxed">
                Biometric Unlock requires a Master Password. Set a Master Password above to enable Fingerprint / Face Unlock on this device.
              </p>
            </div>
          </div>
        )}

        {/* Master Password Re-Encryption */}
        <div className="space-y-3">
          <h3 className="font-display font-bold text-xs uppercase tracking-wider text-muted px-1 flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-pine-600" />
            <span>Change Master Password (Re-encrypt Vault)</span>
          </h3>

          <div className="rounded-2xl border border-line bg-card w-full p-5 sm:p-6 space-y-4 shadow-sm lift">
            <p className="text-sm text-muted leading-relaxed">
              Changing your password derives a new PBKDF2-SHA256 key and re-encrypts every single record in this vault atomically.
            </p>

            {passwordChangeSuccess && (
              <div className="p-3 rounded-xl bg-pine-50 dark:bg-pine-950/40 border border-pine-200/60 dark:border-pine-800/40 text-pine-800 dark:text-pine-200 text-xs font-semibold">
                {passwordChangeSuccess}
              </div>
            )}

            {passwordChangeError && (
              <div className="p-3 rounded-xl bg-flare-100/70 border border-flare-500/30 text-flare-600 text-xs font-semibold">
                {passwordChangeError}
              </div>
            )}

            <form onSubmit={handleChangePassword} className="space-y-3">
              <Input
                type="password"
                label="New Master Password"
                placeholder="Min 10 chars (A-Z, a-z, 0-9, symbol)…"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />

              <PasswordRequirementsList
                password={newPassword}
                confirmPassword={confirmNewPassword}
              />

              {newPassword && <PasswordStrengthMeter password={newPassword} />}

              {newPassword && (() => {
                const pwCheck = passwordStrength(newPassword);
                const barColors = [
                  'bg-flare',
                  'bg-flare',
                  'bg-mari',
                  'bg-pine',
                  'bg-pine',
                ];
                return (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted">Strength check:</span>
                      <span className="font-bold text-ink">{pwCheck.label}</span>
                    </div>
                    <div className="grid grid-cols-4 gap-1 h-1.5">
                      {[1, 2, 3, 4].map((step) => (
                        <div
                          key={step}
                          className={`rounded-full ${
                            pwCheck.score >= step ? barColors[pwCheck.score] : 'bg-line'
                          }`}
                        />
                      ))}
                    </div>
                    {pwCheck.isShortOrAllDigits && (
                      <p className="text-xs font-semibold text-mari-text bg-mari-soft border border-mari/30 rounded-lg px-2.5 py-1.5">
                        Short or all-digit passwords can be guessed offline
                      </p>
                    )}
                  </div>
                );
              })()}

              <Input
                type="password"
                label="Confirm New Password"
                placeholder="Re-enter new password…"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                required
              />

              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={isChangingPassword}
              >
                <span>Update Password & Re-encrypt</span>
              </Button>
            </form>
          </div>
        </div>

        {/* Auto-lock time */}
        <div className="space-y-3">
          <h3 className="font-display font-bold text-xs uppercase tracking-wider text-muted px-1 flex items-center gap-2">
            <Lock className="w-4 h-4 text-pine-text" />
            <span>Auto-lock time</span>
          </h3>

          <div className="rounded-2xl border border-line bg-card w-full p-5 sm:p-6 space-y-3 shadow-sm lift">
            <p className="text-sm text-muted leading-relaxed">
              Lock this vault automatically after no activity for:
            </p>

            <div className="flex flex-wrap gap-2" role="group" aria-label="Auto-lock time">
              {([1, 5, 15, 30, 60] as const).map((mins) => {
                const currentMins = activeVault?.autoLockMinutes ?? 5;
                const isActive = currentMins === mins;
                return (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => void updateVaultSettings({ autoLockMinutes: mins })}
                    aria-pressed={isActive}
                    className={`min-h-[44px] px-4 rounded-xl text-sm font-bold border transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-pine text-on-accent border-pine shadow-btn'
                        : 'bg-card2 text-ink border-line hover:border-pine'
                    }`}
                  >
                    {mins} min
                  </button>
                );
              })}
            </div>

            <p className="text-xs font-medium text-mari-text bg-mari-soft border border-mari/30 rounded-xl px-3 py-2">
              Longer time is easier but less safe if your phone is lost.
            </p>
          </div>
        </div>

        {/* Duress PIN & Decoy Vault */}
        <div className="space-y-3">
          <h3 className="font-display font-bold text-xs uppercase tracking-wider text-muted px-1 flex items-center gap-2">
            <EyeOff className="w-4 h-4 text-mari-600" />
            <span>Duress PIN & Decoy Vault (Physical Coercion Shield)</span>
          </h3>

          <div className="rounded-2xl border border-line bg-card w-full p-5 sm:p-6 space-y-4 shadow-sm lift">
            <div className="p-3.5 rounded-xl bg-mari-100/60 dark:bg-mari-950/40 border border-mari-400/40 space-y-1 text-xs">
              <span className="font-bold text-mari-800 dark:text-mari-300 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5" />
                What is a Duress PIN & Decoy Vault?
              </span>
              <p className="text-muted leading-relaxed">
                If an attacker, thief, or hostile party forces you to unlock your phone, enter your <b>Decoy PIN</b> instead of your master password.
                The app opens seamlessly into a harmless, believable decoy ledger without any warning banner.
              </p>
            </div>

            {decoyMsg && (
              <div className="p-3 rounded-xl bg-pine-50 dark:bg-pine-950/40 border border-pine-200/60 dark:border-pine-800/40 text-pine-800 dark:text-pine-200 text-xs font-semibold">
                {decoyMsg}
              </div>
            )}

            {decoyErr && (
              <div className="p-3 rounded-xl bg-flare-100/70 border border-flare-500/30 text-flare-600 text-xs font-semibold">
                {decoyErr}
              </div>
            )}

            <form onSubmit={handleSaveDecoy} className="space-y-4">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-line">
                <div className="min-w-0">
                  <span className="block text-sm font-bold text-ink">
                    Enable Decoy Vault Protection
                  </span>
                  <span className="block text-sm text-muted">
                    {activeVault?.decoyConfig?.enabled ? 'Active — protected by Decoy PIN' : 'Currently disabled'}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={decoyEnabled}
                  onChange={(e) => setDecoyEnabled(e.target.checked)}
                  className="w-4 h-4 rounded text-pine-600 accent-pine-600 shrink-0"
                />
              </div>

              {decoyEnabled && (
                <div className="space-y-3 pt-1">
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1.5">
                      Decoy Mode Type
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setDecoyMode('mirror_scaled')}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          decoyMode === 'mirror_scaled'
                            ? 'border-pine-500 bg-pine-50/80 dark:bg-pine-950/60 text-ink ring-2 ring-pine-500 ring-offset-1 ring-offset-card shadow-sm scale-[1.01]'
                            : 'border-line bg-moss/50 text-muted hover:text-ink'
                        }`}
                      >
                        <span className="block text-xs font-bold">1. Mirror Camouflage (Recommended)</span>
                        <span className="block text-sm text-muted mt-0.5">
                          Shows your real merchants and dates, but scaled down to small pocket balances (₹1k–₹4k). Completely strips properties, gold, and documents!
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDecoyMode('full_dummy')}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          decoyMode === 'full_dummy'
                            ? 'border-pine-500 bg-pine-50/80 dark:bg-pine-950/60 text-ink ring-2 ring-pine-500 ring-offset-1 ring-offset-card shadow-sm scale-[1.01]'
                            : 'border-line bg-moss/50 text-muted hover:text-ink'
                        }`}
                      >
                        <span className="block text-xs font-bold">2. Full Innocent Dummy</span>
                        <span className="block text-sm text-muted mt-0.5">
                          Loads an independent preset ledger with harmless mundane expenses (milk, vegetables, chai) and tiny pocket cash.
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-line">
                    <Input
                      type="password"
                      label="Decoy PIN (Numeric Only)"
                      placeholder="e.g. 1234 or 9999"
                      value={decoyPin}
                      onChange={(e) => setDecoyPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
                      helperText="Use a 4–8 digit PIN distinct from your master password."
                      required
                    />

                    <Input
                      type="password"
                      label="Confirm Decoy PIN"
                      placeholder="Re-enter decoy PIN…"
                      value={confirmDecoyPin}
                      onChange={(e) => setConfirmDecoyPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
                      required
                    />
                  </div>

                  <Button type="submit" variant="primary" size="sm">
                    <span>Save Decoy Protection</span>
                  </Button>
                </div>
              )}
            </form>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="space-y-3">
          <h3 className="font-display font-bold text-xs text-flare-600 uppercase tracking-wider px-1 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            <span>Danger Zone</span>
          </h3>

          <div className="rounded-2xl border border-flare-500/40 bg-flare-100/10 w-full p-5 sm:p-6 space-y-3 shadow-sm">
            <div>
              <h4 className="font-display font-bold text-sm text-ink">
                Delete This Vault Irreversibly
              </h4>
              <p className="text-sm text-muted mt-0.5">
                Permanently wipes every encrypted record in "{activeVault?.name}" from this device's storage.
              </p>
            </div>

            <Button
              onClick={handleOpenDeleteModal}
              variant="danger"
              size="sm"
              className="max-w-full"
            >
              <Trash2 className="w-4 h-4 mr-1.5 shrink-0" />
              <span className="truncate">Delete "{activeVault?.name}"</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Irreversible Delete Vault Confirmation Modal */}
      {isDeleteModalOpen && activeVault && (
        <Modal
          isOpen={isDeleteModalOpen}
          onClose={() => {
            if (!isDeletingVault) {
              setIsDeleteModalOpen(false);
              setDeleteConfirmName('');
              setDeleteVaultError('');
            }
          }}
          title="Delete Vault Irreversibly"
          maxWidth="md"
        >
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-flare-500/10 border border-flare-500/30 flex items-start gap-3">
              <div className="p-2 rounded-lg bg-flare-500/20 text-flare-600 shrink-0">
                <AlertTriangle className="w-5 h-5 text-flare-600" />
              </div>
              <div className="space-y-1 text-xs">
                <div className="font-bold text-flare-600">
                  Warning: Irreversible Data Deletion
                </div>
                <p className="text-ink/80 leading-relaxed">
                  This will permanently wipe the vault <span className="font-bold text-ink underline">"{activeVault.name}"</span> and all accounts, transactions, documents, and records associated with it. This action cannot be undone.
                </p>
              </div>
            </div>

            {deleteVaultError && (
              <div className="p-2.5 rounded-xl bg-flare-500/10 border border-flare-500/30 text-flare-600 text-xs font-medium">
                {deleteVaultError}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">
                Type <span className="font-mono font-bold text-flare-600 selection:bg-flare-500/20">"{activeVault.name}"</span> to confirm:
              </label>
              <input
                type="text"
                value={deleteConfirmName}
                onChange={(e) => setDeleteConfirmName(e.target.value)}
                placeholder={activeVault.name}
                className="w-full px-3 py-2 rounded-xl bg-moss/50 border border-line text-xs text-ink placeholder:text-ink/30 focus:outline-none focus:ring-2 focus:ring-flare-500/50"
                autoFocus
              />
            </div>

            {!activeVault.passwordless && (
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-ink">
                  Verify Master Password:
                </label>
                <div className="relative">
                  <input
                    type={showDeletePassword ? 'text' : 'password'}
                    value={deleteConfirmPassword}
                    onChange={(e) => setDeleteConfirmPassword(e.target.value)}
                    placeholder="Enter your Master Password…"
                    className="w-full px-3 py-2 pr-10 rounded-xl bg-moss/50 border border-line text-xs text-ink placeholder:text-ink/30 focus:outline-none focus:ring-2 focus:ring-flare-500/50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowDeletePassword((v) => !v)}
                    className="absolute right-3 top-2 text-muted hover:text-ink cursor-pointer"
                    aria-label={showDeletePassword ? 'Hide password' : 'Show password'}
                  >
                    {showDeletePassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-line">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setIsDeleteModalOpen(false);
                  setDeleteConfirmName('');
                  setDeleteConfirmPassword('');
                  setDeleteVaultError('');
                }}
                disabled={isDeletingVault}
                className="text-xs"
              >
                Cancel
              </Button>
              <HoldToConfirmButton
                onConfirm={handleConfirmDeleteVault}
                durationMs={1200}
                isLoading={isDeletingVault}
                disabled={
                  isDeletingVault ||
                  deleteConfirmName.trim() !== activeVault.name.trim() ||
                  (!activeVault.passwordless && !deleteConfirmPassword)
                }
                label="Hold to Delete Vault"
                holdingLabel="Keep holding to delete…"
                icon={<Trash2 className="w-4 h-4" />}
              />
            </div>
          </div>
        </Modal>
      )}

      {/* Security Architecture Pop-up Modal */}
      {isSecurityArchOpen && (
        <Modal
          isOpen={isSecurityArchOpen}
          onClose={() => setIsSecurityArchOpen(false)}
          title="Security & Cryptography Architecture"
          maxWidth="2xl"
        >
          <Suspense
            fallback={
              <div className="py-10 flex items-center justify-center">
                <div className="w-7 h-7 border-3 border-pine border-t-transparent rounded-full animate-spin" />
              </div>
            }
          >
            <SecurityPrivacyView />
          </Suspense>
        </Modal>
      )}
    </>
  );
};
