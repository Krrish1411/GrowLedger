import React, { lazy, Suspense, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { isNativeMobile } from '../../utils/native';
import { markFilePickerOpened, markFilePickerClosed } from '../../utils/filePickerGuard';
import { isAllowedBackupFile } from '../../utils/backupValidation';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Modal } from '../common/Modal';
import { OnboardingModal } from './OnboardingModal';
import { PasswordRequirementsList } from './PasswordRequirementsList';
import { importVaultEncrypted, importPlainSnapshot, inspectBackupPayload } from '../../services/backup';
import { PASSWORDLESS_SECRET, isAcceptablePassword } from '../../services/crypto';
import { hasVaultBiometricSecret, getVaultBiometricSecret } from '../../utils/nativeBiometric';
import { Lock, Unlock, Shield, Plus, Upload, KeyRound, CheckCircle2, Sparkles, Eye, EyeOff, Fingerprint } from 'lucide-react';

const WelcomeLandingView = lazy(() =>
  import('../welcome/WelcomeLandingView').then((m) => ({ default: m.WelcomeLandingView }))
);

export const LockScreen: React.FC = () => {
  const { allVaults, activeVault, unlockVaultWithPassword, setActiveVaultMeta, refreshVaultList, openWelcomePage } = useAuth();

  const [showWelcomeLanding, setShowWelcomeLanding] = useState(allVaults.length === 0);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [shake, setShake] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isRestoreOpen, setIsRestoreOpen] = useState(false);

  // Restore state
  const [backupFileText, setBackupFileText] = useState('');
  const [backupFileName, setBackupFileName] = useState('');
  const [backupSecret, setBackupSecret] = useState('');
  const [confirmBackupSecret, setConfirmBackupSecret] = useState('');
  const [showBackupSecret, setShowBackupSecret] = useState(false);
  const [isBackupEncrypted, setIsBackupEncrypted] = useState(true);
  const [restorePasswordless, setRestorePasswordless] = useState(false);
  const [restoreError, setRestoreError] = useState('');
  const [isRestoring, setIsRestoring] = useState(false);
  const [hasBioSecret, setHasBioSecret] = useState(false);
  const [isBioUnlocking, setIsBioUnlocking] = useState(false);
  const passwordInputRef = React.useRef<HTMLInputElement>(null);
  const autoPromptedVaultRef = React.useRef<string | null>(null);

  const selectedVault = activeVault || allVaults[0];
  const isSelectedPasswordless = Boolean(selectedVault?.passwordless);

  React.useEffect(() => {
    let mounted = true;
    const vaultId = selectedVault?.id;
    if (!vaultId || isSelectedPasswordless) {
      setHasBioSecret(false);
      return;
    }
    void hasVaultBiometricSecret(vaultId).then((has) => {
      if (mounted) setHasBioSecret(has);
    });
    return () => {
      mounted = false;
    };
  }, [selectedVault?.id, isSelectedPasswordless]);

  const handleBiometricUnlock = React.useCallback(async () => {
    if (!selectedVault || isSelectedPasswordless || isBioUnlocking || isUnlocking) return;
    setIsBioUnlocking(true);
    setError('');
    try {
      const bioRes = await getVaultBiometricSecret(selectedVault.id);
      if (!bioRes.secret) {
        const msg = bioRes.error || '';
        const isUserCancel = /cancel|use master password|paused|switching apps|dismiss/i.test(msg);
        if (isUserCancel) {
          requestAnimationFrame(() => passwordInputRef.current?.focus());
          return;
        }
        if (msg) setError(msg);
        void hasVaultBiometricSecret(selectedVault.id).then(setHasBioSecret);
        return;
      }
      const success = await unlockVaultWithPassword(selectedVault.id, bioRes.secret);
      if (!success) {
        setError('Stored biometric key did not match vault password. Unlock with your password and re-enable biometrics in Settings.');
        setShake(true);
        setTimeout(() => setShake(false), 500);
      }
    } catch {
      setError('Biometric unlock failed. Please enter your master password.');
    } finally {
      setIsBioUnlocking(false);
    }
  }, [selectedVault, isSelectedPasswordless, isBioUnlocking, isUnlocking, unlockVaultWithPassword]);

  React.useEffect(() => {
    if (!hasBioSecret || !selectedVault?.id || isSelectedPasswordless) {
      autoPromptedVaultRef.current = null;
      return;
    }
    if (autoPromptedVaultRef.current === selectedVault.id) {
      return;
    }

    let timerId: number | undefined;
    const targetVaultId = selectedVault.id;

    const triggerOnce = () => {
      if (document.visibilityState !== 'visible') return;
      if (autoPromptedVaultRef.current === targetVaultId) return;
      autoPromptedVaultRef.current = targetVaultId;
      void handleBiometricUnlock();
    };

    if (document.visibilityState === 'visible') {
      timerId = window.setTimeout(triggerOnce, 180);
    } else {
      document.addEventListener('visibilitychange', triggerOnce);
    }

    return () => {
      if (timerId !== undefined) window.clearTimeout(timerId);
      document.removeEventListener('visibilitychange', triggerOnce);
    };
  }, [hasBioSecret, selectedVault?.id, isSelectedPasswordless, handleBiometricUnlock]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVault) return;
    if (!isSelectedPasswordless && !password) return;

    setIsUnlocking(true);
    setError('');

    try {
      const secret = isSelectedPasswordless ? PASSWORDLESS_SECRET : password;
      const success = await unlockVaultWithPassword(selectedVault.id, secret);
      if (!success) {
        setError(
          isSelectedPasswordless
            ? 'Could not unlock this vault. Please try again.'
            : 'Incorrect master password for this vault.'
        );
        setShake(true);
        setTimeout(() => setShake(false), 500);
      }
    } catch {
      setError('Unlock failed. Please try again.');
    } finally {
      setIsUnlocking(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    markFilePickerClosed();
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!isAllowedBackupFile(file)) {
      setRestoreError(
        'Unsupported file selected. Please choose a .growledger, .khataghar, .json, or .sqlite backup file.'
      );
      return;
    }
    setBackupFileName(file.name);
    setRestoreError('');
    setBackupSecret('');
    setConfirmBackupSecret('');
    setRestorePasswordless(false);
    const reader = new FileReader();
    reader.onload = (evt) => {
      const content = evt.target?.result as string;
      setBackupFileText(content);
      try {
        const info = inspectBackupPayload(content, file.name);
        setIsBackupEncrypted(info.isEncrypted);
      } catch {
        setIsBackupEncrypted(true);
      }
    };
    reader.readAsText(file);
  };

  const handleRestoreSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!backupFileText) return;

    setIsRestoring(true);
    setRestoreError('');

    try {
      if (!isBackupEncrypted) {
        if (!restorePasswordless) {
          const check = isAcceptablePassword(backupSecret);
          if (!check.valid) {
            setRestoreError(check.reason || 'Please meet all password requirements.');
            setIsRestoring(false);
            return;
          }
          if (backupSecret !== confirmBackupSecret) {
            setRestoreError('Master passwords do not match.');
            setIsRestoring(false);
            return;
          }
        }
        await importPlainSnapshot(backupFileText, restorePasswordless ? '' : backupSecret, {
          passwordless: restorePasswordless,
        });
      } else {
        if (!backupSecret) {
          setRestoreError('Please enter your backup password or recovery phrase.');
          setIsRestoring(false);
          return;
        }
        await importVaultEncrypted(backupFileText, backupSecret, {
          passwordless: restorePasswordless,
        });
      }

      await refreshVaultList();
      setIsRestoreOpen(false);
      setBackupFileText('');
      setBackupSecret('');
      setConfirmBackupSecret('');
      setRestorePasswordless(false);
      setError('');
    } catch (err: any) {
      setRestoreError(err?.message || 'Restore failed. Check file and password.');
    } finally {
      setIsRestoring(false);
    }
  };

  if (showWelcomeLanding || allVaults.length === 0) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen bg-ground flex items-center justify-center">
            <div className="w-8 h-8 border-4 border-pine-600 border-t-transparent rounded-full animate-spin" />
          </div>
        }
      >
        <WelcomeLandingView
          canGoBackToLock={allVaults.length > 0}
          onBackToLock={() => setShowWelcomeLanding(false)}
        />
      </Suspense>
    );
  }

  return (
    <div
      className="min-h-screen min-h-[100dvh] bg-ground text-ink flex flex-col items-center justify-center pt-[calc(1rem+env(safe-area-inset-top,0px))] pb-[calc(1rem+env(safe-area-inset-bottom,0px))] px-4 sm:p-6 relative select-none selection:bg-pine-500/20 selection:text-pine-600"
    >
      <div className="w-full max-w-[588px] space-y-6 sm:space-y-7">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-[72px] h-[72px] rounded-[20px] gl-brand-badge text-on-accent mb-1">
            {isSelectedPasswordless ? (
              <Unlock className="w-9 h-9 stroke-[2.2]" />
            ) : (
              <Lock className="w-9 h-9 stroke-[2.2]" />
            )}
          </div>
          <h1 className="text-[34px] sm:text-4xl font-extrabold tracking-tight text-ink font-display leading-tight" translate="no">
            GrowLedger
          </h1>
          <p className="text-[15px] sm:text-base text-muted font-medium">
            Private Offline Money Ledger
          </p>
        </div>

        {/* Unlock Card */}
        <div
          className={`bg-card border border-line rounded-3xl p-5 sm:p-9 shadow-card transition-transform lift ${
            shake ? 'gl-error-shake' : ''
          }`}
        >
          {/* Vault Selector if multiple vaults */}
          {allVaults.length > 1 && (
            <div className="mb-5">
              <label className="block text-[13px] font-bold text-muted uppercase tracking-wider mb-2">
                Select Vault
              </label>
              <div className="grid grid-cols-1 gap-2">
                {allVaults.map((vault) => {
                  const isSelected = selectedVault?.id === vault.id;
                  return (
                    <button
                      key={vault.id}
                      type="button"
                      onClick={() => {
                        setActiveVaultMeta(vault);
                        setError('');
                        setPassword('');
                      }}
                      className={`flex items-center justify-between gap-2 p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-pine-500/60 bg-pine-50 dark:bg-pine-950/40 text-pine-700 dark:text-pine-300 font-bold shadow-xs'
                          : 'border-line bg-moss/70 hover:bg-moss text-ink/80'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Shield className={`w-[18px] h-[18px] flex-shrink-0 ${isSelected ? 'text-pine-600 dark:text-pine-400' : 'text-muted'}`} />
                        <span className="text-sm sm:text-[15px] font-semibold truncate">{vault.name}</span>
                        {vault.isPrimary && (
                          <span className="text-xs bg-card text-muted px-2 py-0.5 rounded font-normal border border-line shrink-0">
                            Primary
                          </span>
                        )}
                        {vault.passwordless && (
                          <span className="text-xs bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded font-medium border border-emerald-500/25 shrink-0">
                            No password
                          </span>
                        )}
                      </div>
                      {isSelected && <CheckCircle2 className="w-[18px] h-[18px] text-pine-600 dark:text-pine-400 flex-shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <form onSubmit={handleUnlock} className="space-y-4">
            {isSelectedPasswordless ? (
              <div className="rounded-xl border border-line bg-moss/60 px-4 py-3.5 space-y-1">
                <div className="flex items-center gap-2 text-sm font-bold text-ink">
                  <Unlock className="w-4 h-4 text-pine-600 dark:text-pine-400 shrink-0" />
                  <span>{selectedVault?.name} (No password set)</span>
                </div>
                <p className="text-xs sm:text-sm text-muted">
                  No password is required for this vault. Click Unlock Vault below to open it.
                </p>
                {error && <p className="text-xs font-medium text-rose-500 pt-1">{error}</p>}
              </div>
            ) : (
              <Input
                ref={passwordInputRef}
                key={selectedVault?.id || 'pwd'}
                type="password"
                label={`Master Password (${selectedVault?.name || 'Vault'})`}
                placeholder="Enter master password…"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                error={error}
                autoFocus
                required
                className="py-3 text-[15px] sm:text-base"
                leftIcon={<KeyRound className="w-[18px] h-[18px]" />}
              />
            )}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full py-3.5 sm:py-4 text-base sm:text-[17px] font-bold shadow-md shadow-pine-900/20"
              isLoading={isUnlocking}
              disabled={isBioUnlocking}
            >
              <Unlock className="w-[18px] h-[18px] mr-2" />
              <span>Unlock Vault</span>
            </Button>

            {hasBioSecret && !isSelectedPasswordless && (
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => void handleBiometricUnlock()}
                isLoading={isBioUnlocking}
                disabled={isUnlocking}
                className="w-full py-3 sm:py-3.5 text-sm sm:text-base font-bold border-pine/40 text-pine-text hover:bg-pine-soft/40"
              >
                <Fingerprint className="w-5 h-5 mr-2 shrink-0" />
                <span>Unlock with Biometrics</span>
              </Button>
            )}
          </form>

          {/* Secondary Options */}
          <div className="mt-6 pt-4 border-t border-line flex items-center justify-between text-[13px] sm:text-[15px] text-muted">
            <button
              onClick={() => setIsCreateOpen(true)}
              className="flex items-center gap-1.5 hover:text-pine-600 font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New Vault</span>
            </button>
            <button
              onClick={() => setIsRestoreOpen(true)}
              className="flex items-center gap-1.5 hover:text-pine-600 font-semibold transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Restore Backup</span>
            </button>
          </div>

          {/* Full Screen Feature Guide & Welcome Page */}
          <div className="mt-4 pt-3.5 border-t border-line text-center">
            <button
              type="button"
              onClick={() => openWelcomePage()}
              className="text-[13px] sm:text-[15px] font-bold text-pine-600 dark:text-pine-400 hover:underline inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>View Welcome Page, Guide & Downloads</span>
            </button>
          </div>
        </div>

        {/* Security Info */}
        <div className="text-center text-[13px] sm:text-sm text-muted flex items-center justify-center gap-1.5">
          <Shield className="w-4 h-4 text-pine-600/70" />
          <span>AES-256-GCM Encrypted at Rest • Zero Server Telemetry</span>
        </div>
      </div>

      {/* Onboarding / New Vault Modal */}
      {isCreateOpen && (
        <OnboardingModal
          isOpen={isCreateOpen}
          onClose={() => setIsCreateOpen(false)}
          isInitialSetup={false}
        />
      )}

      {/* Restore Backup Modal */}
      {isRestoreOpen && (
        <Modal
          isOpen={isRestoreOpen}
          onClose={() => setIsRestoreOpen(false)}
          title="Restore Encrypted Backup"
          description="Select a GrowLedger backup file (.growledger or .json) and enter the password or 12-word recovery phrase used during export."
          maxWidth="md"
        >
          {restoreError && (
            <div className="p-3 mb-3 bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs rounded-xl">
              {restoreError}
            </div>
          )}

          <form onSubmit={handleRestoreSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                Backup File (.growledger / .json)
              </label>
              <input
                type="file"
                accept={isNativeMobile ? undefined : '.growledger,.khataghar,.khata,.json,application/json'}
                onClick={() => markFilePickerOpened()}
                onChange={handleFileChange}
                required
                className="block w-full text-xs text-slate-500 dark:text-slate-400 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-slate-100 dark:file:bg-navy-800 file:text-slate-700 dark:file:text-slate-200 hover:file:bg-slate-200 cursor-pointer"
              />
              {backupFileName && (
                <p className="text-xs text-emerald-500 mt-1">Selected: {backupFileName}</p>
              )}
            </div>

            {backupFileText && (
              <>
                {isBackupEncrypted ? (
                  <div className="relative">
                    <Input
                      type={showBackupSecret ? 'text' : 'password'}
                      label="Backup Password or 12-Word Phrase"
                      placeholder="Enter backup decryption password or phrase…"
                      value={backupSecret}
                      onChange={(e) => setBackupSecret(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowBackupSecret(!showBackupSecret)}
                      className="absolute right-3 top-8 text-muted hover:text-ink cursor-pointer"
                      aria-label={showBackupSecret ? 'Hide password' : 'Show password'}
                    >
                      {showBackupSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                ) : (
                  !restorePasswordless && (
                    <div className="space-y-3">
                      <div className="relative">
                        <Input
                          type={showBackupSecret ? 'text' : 'password'}
                          label="New Vault Master Password"
                          placeholder="Min 10 chars (A-Z, a-z, 0-9, symbol)…"
                          value={backupSecret}
                          onChange={(e) => setBackupSecret(e.target.value)}
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowBackupSecret(!showBackupSecret)}
                          className="absolute right-3 top-8 text-muted hover:text-ink cursor-pointer"
                          aria-label={showBackupSecret ? 'Hide password' : 'Show password'}
                        >
                          {showBackupSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>

                      <PasswordRequirementsList
                        password={backupSecret}
                        confirmPassword={confirmBackupSecret}
                      />

                      <Input
                        type={showBackupSecret ? 'text' : 'password'}
                        label="Confirm Master Password"
                        placeholder="Re-enter master password…"
                        value={confirmBackupSecret}
                        onChange={(e) => setConfirmBackupSecret(e.target.value)}
                        required
                      />
                    </div>
                  )
                )}

                <label className="flex items-start gap-2.5 p-3 rounded-xl border border-amber-500/30 bg-amber-500/10 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={restorePasswordless}
                    onChange={(e) => setRestorePasswordless(e.target.checked)}
                    className="w-4 h-4 mt-0.5 shrink-0 accent-amber-600 cursor-pointer"
                  />
                  <span className="text-xs text-ink leading-snug">
                    <strong className="block">Open restored vault without password (Passwordless)</strong>
                    <span className="text-muted">Skip lock screen password on this device. Use only on a personal device.</span>
                  </span>
                </label>
              </>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-white/[0.06]">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setIsRestoreOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={isRestoring}
                disabled={
                  !backupFileText ||
                  (isBackupEncrypted
                    ? !backupSecret
                    : !restorePasswordless && (!backupSecret || backupSecret !== confirmBackupSecret))
                }
              >
                {isBackupEncrypted ? 'Decrypt & Restore' : restorePasswordless ? 'Restore Passwordless Vault' : 'Encrypt & Restore'}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
