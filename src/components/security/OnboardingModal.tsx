import React, { useEffect, useState } from 'react';
import { Modal } from '../common/Modal';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { Button } from '../common/Button';
import { Surface } from '../common/Card';
import { PasswordStrengthMeter } from './PasswordStrengthMeter';
import { PasswordRequirementsList } from './PasswordRequirementsList';
import { createVault } from '../../services/storage';
import { isAcceptablePassword } from '../../services/crypto';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../ui/Toast';
import { isBiometricAvailable, saveVaultBiometricSecret, verifyNativeBiometric } from '../../utils/nativeBiometric';
import { Shield, KeyRound, Sparkles, Fingerprint, CheckCircle2 } from 'lucide-react';
import type { CurrencyCode, NumberFormatType } from '../../types';

interface OnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  isInitialSetup?: boolean;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  isOpen,
  onClose,
  isInitialSetup = true,
}) => {
  const { setSessionCredentials, refreshVaultList } = useAuth();
  const { toast } = useToast();

  const [vaultName, setVaultName] = useState(isInitialSetup ? 'My Vault' : '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>('INR');
  const [numberFormat, setNumberFormat] = useState<NumberFormatType>('indian');
  const [fyStartMonth, setFyStartMonth] = useState<number>(4); // April Indian FY
  const [skipPassword, setSkipPassword] = useState(false);
  const [bioAvailable, setBioAvailable] = useState(false);
  const [enableBiometric, setEnableBiometric] = useState(false);
  const [isVerifyingBio, setIsVerifyingBio] = useState(false);
  const [bioStatusNote, setBioStatusNote] = useState('');

  const handleToggleBiometric = async (checked: boolean) => {
    setBioStatusNote('');
    if (!checked) {
      setEnableBiometric(false);
      return;
    }
    setIsVerifyingBio(true);
    try {
      const res = await verifyNativeBiometric();
      if (res.verified) {
        setEnableBiometric(true);
        setBioStatusNote('Fingerprint / Face verified on this device.');
      } else {
        setEnableBiometric(false);
        setBioStatusNote(res.error || 'Biometric verification cancelled.');
      }
    } finally {
      setIsVerifyingBio(false);
    }
  };
  const [error, setError] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    void isBiometricAvailable().then((avail) => {
      if (active) setBioAvailable(avail);
    });
    return () => {
      active = false;
    };
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vaultName.trim()) {
      setError('Please provide a name for this vault');
      return;
    }
    if (!skipPassword) {
      const acceptability = isAcceptablePassword(password);
      if (!acceptability.valid) {
        setError(acceptability.reason || 'High-end password required (min 10 characters, uppercase, lowercase, numbers, and symbols).');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match');
        return;
      }
    }

    setIsCreating(true);
    setError('');

    try {
      const { vault, key } = await createVault({
        name: vaultName.trim(),
        password: skipPassword ? '' : password,
        ...(skipPassword ? { passwordless: true } : {}),
        currency,
        numberFormat,
        fyStartMonth,
        isPrimary: isInitialSetup,
      });

      if (bioAvailable && !skipPassword && enableBiometric) {
        try {
          const bioRes = await saveVaultBiometricSecret(vault.id, password);
          if (!bioRes.saved) {
            toast({
              message: 'Vault created! Biometric setup was skipped — you can enable it anytime in Settings → Security.',
            });
          }
        } catch {
          toast({
            message: 'Vault created! You can enable Biometric Unlock anytime in Settings → Security.',
          });
        }
      }

      await refreshVaultList();
      setSessionCredentials(vault, key);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to create vault');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/20 flex-shrink-0">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <span className="text-base sm:text-lg font-bold">
              {isInitialSetup ? 'Initialize Secure Vault' : 'Create Enclave Vault'}
            </span>
          </div>
        </div>
      }
      description={
        isInitialSetup
          ? 'Setup your encrypted personal finance vault. Everything is encrypted and stored locally on this device.'
          : 'Create an independent, separately encrypted vault (e.g. for parents, spouse, or business).'
      }
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs font-medium">
            {error}
          </div>
        )}

        <Input
          label="Vault Name"
          placeholder="e.g. My Vault, Mom's Finances, Business Petty Cash"
          value={vaultName}
          onChange={(e) => setVaultName(e.target.value)}
          required
        />

        <div className="min-h-[48px] flex items-start gap-3 p-3 rounded-xl border border-amber-500/30 bg-amber-500/10">
          <input
            id="onboarding-skip-password"
            type="checkbox"
            checked={skipPassword}
            onChange={(e) => {
              const checked = e.target.checked;
              setSkipPassword(checked);
              if (checked) setEnableBiometric(false);
            }}
            className="w-6 h-6 mt-0.5 shrink-0 accent-amber-600 cursor-pointer"
          />
          <label htmlFor="onboarding-skip-password" className="cursor-pointer space-y-0.5">
            <span className="block text-sm font-semibold text-ink">
              Skip password (not recommended)
            </span>
            <span className="block text-xs text-amber-800 dark:text-amber-200 leading-snug">
              No password means anyone who opens this app on this device can read your data. Use only on a phone or computer only you use.
            </span>
          </label>
        </div>

        {!skipPassword && (
          <>
            <div className="space-y-2">
              <Input
                type="password"
                label="Master Password (Crucial)"
                placeholder="Min 10 chars (A-Z, a-z, 0-9, symbol)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                leftIcon={<KeyRound className="w-4 h-4" />}
              />
              <PasswordRequirementsList password={password} confirmPassword={confirmPassword} />
              <PasswordStrengthMeter password={password} />
            </div>

            <Input
              type="password"
              label="Confirm Master Password"
              placeholder="Repeat master password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              leftIcon={<KeyRound className="w-4 h-4" />}
            />

            {bioAvailable && (
              <label
                htmlFor="onboarding-enable-biometric"
                className="min-h-[48px] flex items-start gap-3 p-3 rounded-xl border border-pine/30 bg-pine-soft/50 cursor-pointer"
              >
                <input
                  id="onboarding-enable-biometric"
                  type="checkbox"
                  checked={enableBiometric}
                  disabled={isVerifyingBio || isCreating}
                  onChange={(e) => void handleToggleBiometric(e.target.checked)}
                  className="w-5 h-5 mt-0.5 shrink-0 accent-pine-600 cursor-pointer"
                />
                <div className="space-y-0.5 min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2 text-sm font-semibold text-ink">
                    <span className="flex items-center gap-1.5">
                      <Fingerprint className="w-4 h-4 text-pine-600 shrink-0" />
                      <span>
                        {isVerifyingBio
                          ? 'Verifying with device biometrics…'
                          : 'Enable Fingerprint / Face Unlock'}
                      </span>
                    </span>
                    {enableBiometric && !isVerifyingBio && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-pine-text shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5 text-pine-600" />
                        <span>Verified</span>
                      </span>
                    )}
                  </span>
                  <span className="block text-xs text-muted leading-snug">
                    Unlock this vault quickly with Android Hardware Biometrics (BIOMETRIC_STRONG). You can toggle this anytime in Settings → Security.
                  </span>
                  {bioStatusNote && (
                    <span className="block text-xs font-semibold text-pine-text mt-1">
                      {bioStatusNote}
                    </span>
                  )}
                </div>
              </label>
            )}
          </>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <Select
            label="Base Currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
            options={[
              { value: 'INR', label: 'INR (₹) — Indian Rupee' },
              { value: 'USD', label: 'USD ($) — US Dollar' },
              { value: 'EUR', label: 'EUR (€) — Euro' },
              { value: 'GBP', label: 'GBP (£) — British Pound' },
              { value: 'AED', label: 'AED (د.إ) — UAE Dirham' },
              { value: 'SGD', label: 'SGD (S$) — Singapore Dollar' },
              { value: 'CAD', label: 'CAD (CA$) — Canadian Dollar' },
              { value: 'AUD', label: 'AUD (A$) — Australian Dollar' },
            ]}
          />

          <Select
            label="Number System"
            value={numberFormat}
            onChange={(e) => setNumberFormat(e.target.value as NumberFormatType)}
            options={[
              { value: 'indian', label: 'Indian (1,00,000 / Lakhs)' },
              { value: 'international', label: 'International (100,000 / M)' },
            ]}
          />
        </div>

        <Select
          label="Financial Year Start"
          value={String(fyStartMonth)}
          onChange={(e) => setFyStartMonth(parseInt(e.target.value, 10))}
          options={[
            { value: '4', label: 'April to March (Indian Financial Year)' },
            { value: '1', label: 'January to December (Calendar Year)' },
            { value: '7', label: 'July to June (Australian FY)' },
            { value: '10', label: 'October to September (US FY)' },
          ]}
        />

        <Surface className="p-3 text-xs text-slate-600 dark:text-slate-400 space-y-1">
          <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>Zero-Server Cryptographic Isolation</span>
          </div>
          <p className="leading-relaxed text-xs">
            {skipPassword
              ? 'This vault will open without a password. You can add a password later from Settings.'
              : 'Your master password is never transmitted anywhere. An AES-256-GCM key is derived locally using PBKDF2 with 600,000+ SHA-256 iterations (OWASP standard).'}
          </p>
        </Surface>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-white/[0.06]">
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="md"
            className="w-full sm:w-auto"
            isLoading={isCreating}
          >
            {isInitialSetup ? 'Initialize Vault' : 'Create Enclave'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
