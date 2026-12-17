import React, { useState } from 'react';
import { ShieldAlert, ShieldCheck, KeyRound, LockOpen } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useVault } from '../../context/VaultContext';
import { useConfirmSheet } from '../../ui/ConfirmSheet';
import { useToast } from '../../ui/Toast';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { PasswordStrengthMeter } from '../security/PasswordStrengthMeter';
import { PasswordRequirementsList } from '../security/PasswordRequirementsList';
import { passwordStrength } from '../../utils/passwordStrength';
import {
  isAcceptablePassword,
  PASSWORDLESS_SECRET,
} from '../../services/crypto';
import { autoMigrateVaultTo600k, changeVaultPassword } from '../../services/storage';
import { removeVaultBiometricSecret } from '../../utils/nativeBiometric';

export const PasswordProtectionCard: React.FC = () => {
  const { activeVault, sessionKey, isDecoyMode, setSessionCredentials, refreshVaultList } = useAuth();
  const { updateVaultSettings } = useVault();
  const { confirm } = useConfirmSheet();
  const { toast } = useToast();

  const [showRemoveForm, setShowRemoveForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isWorking, setIsWorking] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!activeVault || !sessionKey || isDecoyMode || activeVault.isMerged || activeVault.isDemo) {
    return null;
  }

  const isPasswordless = Boolean(activeVault.passwordless);

  const handleStartRemove = async () => {
    setErrorMsg('');
    const ok = await confirm({
      title: 'Remove vault password?',
      body: 'Anyone who opens this app on this device will see all your data. Your data will no longer be protected by a password. Continue?',
      confirmLabel: 'Continue',
      danger: true,
    });
    if (ok) {
      setShowRemoveForm(true);
    }
  };

  const handleConfirmRemove = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!currentPassword) {
      setErrorMsg('Please enter your current password.');
      return;
    }

    setIsWorking(true);
    try {
      const check = await autoMigrateVaultTo600k(activeVault, currentPassword);
      if (!check.isValid) {
        setErrorMsg('Current password is incorrect.');
        return;
      }

      const { updatedVault, newKey } = await changeVaultPassword(
        activeVault,
        check.modernKey,
        PASSWORDLESS_SECRET
      );
      const nextVaultMeta = {
        ...updatedVault,
        passwordless: true,
        ...(updatedVault.decoyConfig
          ? { decoyConfig: { ...updatedVault.decoyConfig, enabled: false } }
          : {}),
      };
      setSessionCredentials(nextVaultMeta, newKey);
      await updateVaultSettings({
        passwordless: true,
        ...(nextVaultMeta.decoyConfig ? { decoyConfig: nextVaultMeta.decoyConfig } : {}),
      });
      await refreshVaultList();
      await removeVaultBiometricSecret(activeVault.id);
      setCurrentPassword('');
      setShowRemoveForm(false);
      toast({ message: 'Password removed' });
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to remove password.');
    } finally {
      setIsWorking(false);
    }
  };

  const handleAddPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const acceptability = isAcceptablePassword(newPassword);
    if (!acceptability.valid) {
      setErrorMsg(
        acceptability.reason ||
          'High-end password required (min 10 characters, uppercase, lowercase, numbers, symbols).'
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setIsWorking(true);
    try {
      const { updatedVault, newKey } = await changeVaultPassword(activeVault, sessionKey, newPassword);
      const nextVaultMeta = { ...updatedVault, passwordless: false };
      setSessionCredentials(nextVaultMeta, newKey);
      await updateVaultSettings({ passwordless: false });
      await refreshVaultList();
      setNewPassword('');
      setConfirmPassword('');
      setShowAddForm(false);
      toast({ message: 'Password added! Your vault is now protected.' });
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to add password.');
    } finally {
      setIsWorking(false);
    }
  };

  return (
    <div className="space-y-3">
      <h3 className="font-display font-bold text-xs uppercase tracking-wider text-muted px-1 flex items-center gap-2">
        {isPasswordless ? (
          <LockOpen className="w-4 h-4 text-amber-500" />
        ) : (
          <ShieldCheck className="w-4 h-4 text-pine-600" />
        )}
        <span>Password Protection</span>
      </h3>

      <div className="rounded-2xl border border-line bg-card w-full p-5 sm:p-6 space-y-4 shadow-sm lift">
        {errorMsg && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-200 text-xs font-semibold">
            {errorMsg}
          </div>
        )}

        {isPasswordless ? (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-100 flex items-start gap-2.5 text-xs">
              <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-bold">This vault has no password</p>
                <p className="text-muted">
                  Anyone who opens this app on this device can view your data. Add a password anytime to lock it.
                </p>
              </div>
            </div>

            {!showAddForm ? (
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => {
                  setErrorMsg('');
                  setShowAddForm(true);
                }}
                className="gap-1.5"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Add a password</span>
              </Button>
            ) : (
              <form onSubmit={handleAddPassword} className="space-y-3">
                <Input
                  type="password"
                  label="New Master Password"
                  placeholder="Min 10 chars (A-Z, a-z, 0-9, symbol)…"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
                <PasswordRequirementsList password={newPassword} confirmPassword={confirmPassword} />
                {newPassword && <PasswordStrengthMeter password={newPassword} />}
                {newPassword && (() => {
                  const pwCheck = passwordStrength(newPassword);
                  const barColors = ['bg-flare', 'bg-flare', 'bg-mari', 'bg-pine', 'bg-pine'];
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
                    </div>
                  );
                })()}
                <Input
                  type="password"
                  label="Confirm Password"
                  placeholder="Re-enter password…"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
                <div className="flex items-center gap-2">
                  <Button type="submit" variant="primary" size="sm" isLoading={isWorking}>
                    Save Password
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setShowAddForm(false);
                      setNewPassword('');
                      setConfirmPassword('');
                      setErrorMsg('');
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-muted leading-relaxed">
              This vault is locked with your master password. You can remove the password if you use this app only on a personal device.
            </p>

            {!showRemoveForm ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleStartRemove}
                className="text-amber-700 dark:text-amber-300 border-amber-500/30 hover:bg-amber-500/10"
              >
                Remove password
              </Button>
            ) : (
              <form onSubmit={handleConfirmRemove} className="space-y-3">
                <Input
                  type="password"
                  label="Confirm Current Password"
                  placeholder="Enter your current password…"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
                <div className="flex items-center gap-2">
                  <Button type="submit" variant="primary" size="sm" isLoading={isWorking}>
                    Confirm Remove Password
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setShowRemoveForm(false);
                      setCurrentPassword('');
                      setErrorMsg('');
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
