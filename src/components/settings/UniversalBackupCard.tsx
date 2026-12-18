import React, { useState, useRef } from 'react';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { Input } from '../common/Input';
import { useAuth } from '../../context/AuthContext';
import { useVault } from '../../context/VaultContext';
import {
  exportVaultEncrypted,
  importVaultEncrypted,
  importPlainSnapshot,
  inspectBackupPayload,
  decryptBackupToVaultData,
} from '../../services/backup';
import { isAcceptablePassword } from '../../services/crypto';
import { buildPostSaveToastOptions, openAppBackupFolder, saveAppFile } from '../../services/fileSaver';
import { SimpleBackupButton } from '../household/SimpleBackupButton';
import { PasswordRequirementsList } from '../security/PasswordRequirementsList';
import { MergeVaultModal } from './MergeVaultModal';
import { getStoredAutoBackupLimit, setStoredAutoBackupLimit } from '../../domain/accountLifecycle';
import { isPackagedNativeApp } from '../../utils/runtime';
import { isElectron, isNativeMobile } from '../../utils/native';
import { markFilePickerOpened, markFilePickerClosed } from '../../utils/filePickerGuard';
import { isAllowedBackupFile } from '../../utils/backupValidation';
import {
  BACKUP_FRESHNESS_EVENT,
  isBrowserBackupDue,
  recordManualBackupTimestamp,
} from '../../utils/backupFreshness';
import type { VaultData } from '../../types';
import {
  Download,
  Lock,
  Upload,
  AlertTriangle,
  ShieldCheck,
  Smartphone,
  Laptop,
  CheckCircle2,
  FileDown,
  KeyRound,
  Eye,
  EyeOff,
  GitMerge,
  PlusCircle,
  FolderOpen,
  ShieldAlert,
} from 'lucide-react';
import { useToast } from '../../ui/Toast';

export const UniversalBackupCard: React.FC = () => {
  const { toast } = useToast();
  const { activeVault, refreshVaultList, setSessionCredentials } = useAuth();
  const {
    accounts,
    transactions,
    categories,
    peopleLedger,
    budgets,
    goals,
    assets,
    liabilities,
    documents,
    documentFolders,
    plannedExpenses,
    splitGroups,
    notes,
    folders,
    householdPrefs,
    reloadVaultData,
    getAllDocPayloads,
  } = useVault();

  const getDecryptedVaultData = async (): Promise<VaultData> => {
    const docPayloads = await getAllDocPayloads();
    return {
      accounts,
      transactions,
      categories,
      peopleLedger,
      budgets,
      goals,
      assets,
      liabilities,
      documents,
      documentFolders,
      plannedExpenses,
      splitGroups,
      notes,
      folders,
      householdPrefs,
      docPayloads,
    };
  };

  const [autoBackupOnClose, setAutoBackupOnClose] = useState<boolean>(() => {
    try {
      return localStorage.getItem('growledger_auto_backup_on_close') !== 'false';
    } catch {
      return true;
    }
  });

  const [autoBackupLimit, setAutoBackupLimit] = useState<number>(() => getStoredAutoBackupLimit());
  const isNativeDesktopOrAndroid = isPackagedNativeApp();
  const [, setBackupBump] = useState(0);

  React.useEffect(() => {
    const onRecorded = () => setBackupBump((v) => v + 1);
    window.addEventListener(BACKUP_FRESHNESS_EVENT, onRecorded);
    return () => window.removeEventListener(BACKUP_FRESHNESS_EVENT, onRecorded);
  }, []);

  const showBrowserBackupDue = isBrowserBackupDue({
    hasData: transactions.length > 0 || accounts.length > 0,
    isElectronApp: isElectron,
    isNativeMobileApp: isNativeMobile,
    isDemoMode: Boolean(activeVault?.isDemo),
  });

  const handleToggleAutoBackupOnClose = (checked: boolean) => {
    setAutoBackupOnClose(checked);
    try {
      localStorage.setItem('growledger_auto_backup_on_close', checked ? 'true' : 'false');
    } catch {
      // ignore storage errors
    }
  };

  const handleChangeRetentionLimit = (limit: number) => {
    const clamped = setStoredAutoBackupLimit(limit);
    setAutoBackupLimit(clamped);
    toast({
      message: isNativeDesktopOrAndroid
        ? `Auto-backup retention set to last ${clamped} files`
        : `Saved preference (${clamped}); clear older downloads manually in browser`,
    });
  };

  // Export Plain Modal
  const [isPlainWarningOpen, setIsPlainWarningOpen] = useState(false);
  const [isExportingPlain, setIsExportingPlain] = useState(false);

  // Password-Protect Export Modal
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [exportPassword, setExportPassword] = useState('');
  const [confirmExportPassword, setConfirmExportPassword] = useState('');
  const [showExportPassword, setShowExportPassword] = useState(false);
  const [isExportingProtected, setIsExportingProtected] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  // Import Modal
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importPassword, setImportPassword] = useState('');
  const [confirmImportPassword, setConfirmImportPassword] = useState('');
  const [showImportPassword, setShowImportPassword] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importError, setImportError] = useState('');
  const [importSuccess, setImportSuccess] = useState('');
  const [pendingFileContent, setPendingFileContent] = useState<string | null>(null);
  const [isPendingEncrypted, setIsPendingEncrypted] = useState(false);
  const [importStep, setImportStep] = useState<'decrypt_first' | 'choose_mode' | 'new_vault'>('choose_mode');
  const [inspectedSourceName, setInspectedSourceName] = useState('Restored Vault');
  const [newVaultNameInput, setNewVaultNameInput] = useState('');
  const [newVaultPasswordless, setNewVaultPasswordless] = useState(false);
  const [inspectedSourceData, setInspectedSourceData] = useState<VaultData | null>(null);
  const [decryptedBackupSecret, setDecryptedBackupSecret] = useState('');
  const [isMergeModalOpen, setIsMergeModalOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // 1. Export Plain Portable Snapshot (.khataghar)
  const handleConfirmPlainExport = async () => {
    if (!activeVault) return;
    setIsExportingPlain(true);
    try {
      const data = await getDecryptedVaultData();
      const payload = {
        app: 'GrowLedger',
        format: 'khataghar-portable-snapshot',
        version: 2,
        isEncrypted: false,
        exportedAt: new Date().toISOString(),
        vaultMeta: activeVault,
        data,
      };

      const dateStr = new Date().toISOString().split('T')[0];
      const safeName = (activeVault.name || 'GrowLedger').replace(/\s+/g, '_');
      const filename = `GrowLedger_Snapshot_${safeName}_${dateStr}.growledger`;
      const result = await saveAppFile({
        content: JSON.stringify(payload, null, 2),
        filename,
        mimeType: 'application/octet-stream',
        notifyToast: false,
      });
      recordManualBackupTimestamp();
      setIsPlainWarningOpen(false);
      toast(buildPostSaveToastOptions(result));
    } catch (err: any) {
      console.error('Failed to export plain snapshot:', err);
      toast({ message: 'Failed to export snapshot: ' + (err?.message || 'Unknown error') });
    } finally {
      setIsExportingPlain(false);
    }
  };

  // 2. Export Password-Protected Backup (.khataghar)
  const handlePasswordProtectedExport = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');

    const acceptability = isAcceptablePassword(exportPassword);
    if (!acceptability.valid) {
      setPasswordError(acceptability.reason || 'Password does not meet security requirements.');
      return;
    }
    if (exportPassword !== confirmExportPassword) {
      setPasswordError('Passwords do not match.');
      return;
    }

    if (!activeVault) return;
    setIsExportingProtected(true);

    try {
      const data = await getDecryptedVaultData();
      const encryptedBackupJson = await exportVaultEncrypted(
        activeVault,
        data,
        exportPassword
      );

      const dateStr = new Date().toISOString().split('T')[0];
      const safeName = (activeVault.name || 'GrowLedger').replace(/\s+/g, '_');
      const filename = `GrowLedger_Protected_${safeName}_${dateStr}.growledger`;
      const result = await saveAppFile({
        content: encryptedBackupJson,
        filename,
        mimeType: 'application/octet-stream',
        notifyToast: false,
      });
      recordManualBackupTimestamp();

      setIsPasswordModalOpen(false);
      setExportPassword('');
      setConfirmExportPassword('');
      toast(buildPostSaveToastOptions(result));
    } catch (err: any) {
      setPasswordError('Export failed: ' + (err?.message || 'Encryption error'));
    } finally {
      setIsExportingProtected(false);
    }
  };

  // 3. File Selected for Import (.growledger / .khataghar / .json)
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    markFilePickerClosed();
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!isAllowedBackupFile(file)) {
      const msg =
        'Unsupported file. Please choose a .growledger, .khataghar, .json, or .sqlite backup file.';
      toast({ message: msg, duration: 5000 });
      setImportError(msg);
      return;
    }

    setImportError('');
    setImportSuccess('');
    setImportPassword('');
    setConfirmImportPassword('');
    setShowImportPassword(false);
    setNewVaultPasswordless(false);
    setInspectedSourceData(null);
    setDecryptedBackupSecret('');

    try {
      const text = await file.text();
      setPendingFileContent(text);

      let inspected;
      try {
        inspected = inspectBackupPayload(text, file.name);
      } catch {
        const msg = 'Invalid backup file: no valid GrowLedger data found.';
        toast({ message: msg, duration: 5000 });
        setImportError(msg);
        return;
      }

      setInspectedSourceName(inspected.suggestedName);
      setNewVaultNameInput(inspected.suggestedName);

      if (!inspected.isEncrypted) {
        const dec = await decryptBackupToVaultData(text);
        setIsPendingEncrypted(false);
        setInspectedSourceData(dec.data);
        setImportStep(activeVault ? 'choose_mode' : 'new_vault');
        setIsImportModalOpen(true);
      } else {
        setIsPendingEncrypted(true);
        setImportStep('decrypt_first');
        setIsImportModalOpen(true);
      }
    } catch (err: any) {
      setImportError('Failed to read file: ' + err.message);
      setIsImportModalOpen(true);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Decrypt encrypted backup in memory before choosing Merge vs New Vault
  const handleDecryptBackupForChoice = async () => {
    if (!pendingFileContent || !importPassword) return;
    setIsImporting(true);
    setImportError('');
    try {
      const dec = await decryptBackupToVaultData(pendingFileContent, importPassword);
      setInspectedSourceData(dec.data);
      setDecryptedBackupSecret(dec.effectiveSecret || importPassword);
      const nameFromVault = dec.vaultMeta?.name?.trim() || inspectedSourceName;
      setInspectedSourceName(nameFromVault);
      setNewVaultNameInput(nameFromVault);
      setImportPassword('');
      setConfirmImportPassword('');
      setImportStep(activeVault ? 'choose_mode' : 'new_vault');
    } catch (err: any) {
      setImportError(err?.message || 'Incorrect backup password or corrupted file.');
    } finally {
      setIsImporting(false);
    }
  };

  // Create New Separate Vault from decrypted backup
  const handleExecuteCreateNewVaultImport = async () => {
    if (!pendingFileContent) return;
    setIsImporting(true);
    setImportError('');

    try {
      const chosenName = newVaultNameInput.trim() || inspectedSourceName || 'Restored Vault';

      if (!isPendingEncrypted) {
        if (!newVaultPasswordless) {
          const check = isAcceptablePassword(importPassword);
          if (!check.valid) {
            setImportError(check.reason || 'Master password does not meet security requirements.');
            setIsImporting(false);
            return;
          }
          if (importPassword !== confirmImportPassword) {
            setImportError('Master passwords do not match.');
            setIsImporting(false);
            return;
          }
        }

        const imported = await importPlainSnapshot(
          pendingFileContent,
          newVaultPasswordless ? '' : importPassword,
          { newVaultName: chosenName, passwordless: newVaultPasswordless }
        );
        setImportSuccess(`Created vault "${imported.vault.name}"!`);
        await refreshVaultList();
        setTimeout(async () => {
          setIsImportModalOpen(false);
          setSessionCredentials(imported.vault, imported.key);
          await reloadVaultData();
        }, 900);
      } else {
        const imported = await importVaultEncrypted(
          pendingFileContent,
          decryptedBackupSecret || importPassword,
          { newVaultName: chosenName, passwordless: newVaultPasswordless }
        );
        setImportSuccess(`Created vault "${imported.vault.name}"!`);
        await refreshVaultList();
        setTimeout(async () => {
          setIsImportModalOpen(false);
          setSessionCredentials(imported.vault, imported.key);
          await reloadVaultData();
        }, 900);
      }
    } catch (err: any) {
      setImportError('Import failed: ' + (err?.message || 'Could not create vault from backup'));
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Title Header matching user reference */}
      <div>
        <h3 className="font-display font-bold text-base sm:text-lg text-ink">
          Vault Backups & Migration
        </h3>
        <p className="text-sm text-muted mt-0.5">
          Everything is encrypted at rest using your local device key. Export portable snapshots or create password-protected backups for safe cloud storage.
        </p>
      </div>

      {/* Reference UI Card */}
      <div className="rounded-2xl border border-line bg-card p-5 sm:p-6 space-y-4 shadow-sm lift">
        {/* Title Bar with PC <-> Phone Badge */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            <span className="w-8 h-8 rounded-xl bg-pine-50 dark:bg-pine-950/40 border border-pine-200/60 dark:border-pine-800/40 grid place-items-center text-pine-600 shrink-0">
              <Download className="w-4 h-4" />
            </span>
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="font-display font-bold text-sm text-ink">
                Universal Backup &amp; Migration (.growledger)
              </span>
              <span className="px-2 py-0.5 rounded-full text-xs font-mono font-bold bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 inline-flex items-center gap-1 shrink-0">
                <Laptop className="w-3 h-3" />
                <span>PC ↔ Phone</span>
                <Smartphone className="w-3 h-3" />
              </span>
              {showBrowserBackupDue && (
                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-500/15 border border-amber-500/35 text-amber-800 dark:text-amber-300 inline-flex items-center gap-1 shrink-0">
                  <ShieldAlert className="w-3 h-3" />
                  <span>Backup due</span>
                </span>
              )}
            </div>
          </div>
        </div>

        <p className="text-sm text-muted leading-relaxed">
          Complete portable database snapshot with all accounts, transactions, people, budgets, notes, and attachments. 100% compatible across Desktop, Android, and Web.
        </p>

        {/* Action Buttons Row */}
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <SimpleBackupButton compact />

          {/* Button 1: Export Portable Snapshot */}
          <Button
            onClick={() => setIsPlainWarningOpen(true)}
            variant="primary"
            size="sm"
            className="shadow-sm w-full sm:w-auto"
          >
            <Download className="w-3.5 h-3.5 mr-1.5 shrink-0" />
            <span>Export Portable Snapshot (.growledger)</span>
          </Button>

          {/* Button 2: Password-Protect */}
          <Button
            onClick={() => {
              setPasswordError('');
              setExportPassword('');
              setConfirmExportPassword('');
              setIsPasswordModalOpen(true);
            }}
            variant="outline"
            size="sm"
            className="w-full sm:w-auto"
          >
            <Lock className="w-3.5 h-3.5 mr-1.5 text-pine-600 shrink-0" />
            <span>Password-Protect (.growledger)</span>
          </Button>

          {/* Button 3: Import Backup */}
          <div className="w-full sm:w-auto">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileSelect}
                accept={isNativeMobile ? undefined : '.growledger,.khataghar,.json,.sqlite,.db'}
                className="hidden"
              />
            <Button
              onClick={() => {
                markFilePickerOpened();
                fileInputRef.current?.click();
              }}
              variant="outline"
              size="sm"
              className="w-full sm:w-auto"
            >
              <Upload className="w-3.5 h-3.5 mr-1.5 text-muted shrink-0" />
              <span>Import Backup (.growledger / .khataghar)</span>
            </Button>
          </div>
        </div>

        {importError && !isImportModalOpen && (
          <div className="p-3 rounded-xl bg-flare-soft border border-flare/30 text-flare-text text-xs font-semibold">
            {importError}
          </div>
        )}

        {/* Auto-Backup on Close (Native Desktop / Android) OR Browser Storage Notice (Web) */}
        <div className="pt-3 mt-1 border-t border-line">
          {isNativeDesktopOrAndroid ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-ink">
                    Smart Daily Auto-Backup (Lock &amp; Close)
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-pine-soft text-pine-text">
                    {autoBackupOnClose ? 'Active' : 'Paused'}
                  </span>
                </div>
                <p className="text-sm text-muted break-words">
                  {isElectron ? (
                    <>
                      Silently updates today&apos;s <b className="text-ink">AES-256 encrypted</b> <code className="font-mono font-bold text-ink">.growledger</code> file in <code className="font-mono font-bold text-ink break-all">Documents/GrowLedger Backups</code> and keeps the last 7 daily backups automatically.
                    </>
                  ) : (
                    <>
                      Silently updates today&apos;s <b className="text-ink">AES-256 encrypted</b> <code className="font-mono font-bold text-ink">.growledger</code> file inside <code className="font-mono font-bold text-ink break-all">Downloads/GrowLedger</code> (same-day rewrite) and keeps the last 7 daily backups automatically.
                    </>
                  )}
                </p>
                <div className="pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      const res = await openAppBackupFolder();
                      if (!res.opened) {
                        toast({
                          message:
                            res.message ||
                            (isElectron
                              ? 'Open Documents → GrowLedger Backups'
                              : 'Open your Files app → Downloads → GrowLedger'),
                        });
                      }
                    }}
                    className="gap-1.5"
                  >
                    <FolderOpen className="w-3.5 h-3.5 text-pine-text shrink-0" />
                    <span>Open Backup Folder</span>
                  </Button>
                </div>
              </div>
              <label className="gl-toggle-label relative inline-flex items-center cursor-pointer shrink-0 self-start sm:self-center">
                <input
                  type="checkbox"
                  checked={autoBackupOnClose}
                  onChange={(e) => handleToggleAutoBackupOnClose(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="gl-toggle-track w-11 h-6 bg-line peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-pine" />
              </label>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/35 space-y-1.5">
              <div className="text-sm font-bold text-ink flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                <span>Web Browser Storage Notice</span>
              </div>
              <p className="text-xs sm:text-sm text-ink/85 leading-relaxed">
                In the web browser, your vault is stored encrypted in local IndexedDB. Clearing browser cache/site data or switching browsers can erase your local data, and browsers cannot run silent folder auto-backups. Please download an encrypted <code className="font-mono font-bold">.growledger</code> backup regularly using the button above—or install the <b>Desktop</b> or <b>Android</b> app for automatic daily backups.
              </p>
            </div>
          )}
        </div>

        {/* Security Tip Alert Box matching reference */}
        <div className="p-3.5 rounded-xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-300/60 dark:border-amber-800/50 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <span className="font-bold">Security Tip: </span>
            Unencrypted portable snapshots are intended for easy migration or trusted offline drives. Delete snapshot files after use or use password protection if uploading to cloud storage.
          </div>
        </div>
      </div>

      {/* ⚠️ Plain Snapshot Warning Modal */}
      <Modal
        isOpen={isPlainWarningOpen}
        onClose={() => setIsPlainWarningOpen(false)}
        title="Export Unencrypted Snapshot?"
        description="Review security guidelines before generating a portable file"
        maxWidth="md"
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 space-y-2">
            <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-bold text-sm">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
              <span>Unencrypted Financial Snapshot</span>
            </div>
            <p className="text-xs text-amber-900/80 dark:text-amber-200/80 leading-relaxed">
              This `.growledger` portable file contains raw readable records of your balances, accounts, transactions, and notes. Anyone with access to this file will be able to inspect your entire financial history.
            </p>
          </div>

          <div className="space-y-1.5 text-xs text-muted">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-pine-600 shrink-0" />
              <span>Intended for rapid transfer between your own trusted offline devices.</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-pine-600 shrink-0" />
              <span>For Google Drive, Dropbox, or email, use <b>Password-Protect</b> instead.</span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-line">
            <Button
              variant="ghost"
              onClick={() => setIsPlainWarningOpen(false)}
              disabled={isExportingPlain}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleConfirmPlainExport}
              isLoading={isExportingPlain}
            >
              <Download className="w-3.5 h-3.5 mr-1.5" />
              <span>Download Portable Snapshot</span>
            </Button>
          </div>
        </div>
      </Modal>

      {/* 🔒 Password-Protect Export Modal */}
      <Modal
        isOpen={isPasswordModalOpen}
        onClose={() => setIsPasswordModalOpen(false)}
        title="Password-Protect Vault Backup"
        description="Creates an AES-256-GCM zero-knowledge encrypted .growledger file"
        maxWidth="md"
      >
        <form onSubmit={handlePasswordProtectedExport} className="space-y-4">
          <div className="p-3 rounded-xl bg-pine-50 dark:bg-pine-950/40 border border-pine-200/60 dark:border-pine-800/40 flex items-center gap-2 text-xs text-pine-800 dark:text-pine-300">
            <ShieldCheck className="w-4 h-4 text-pine-600 shrink-0" />
            <span>Encrypted with PBKDF2 (600,000 iterations) + AES-256-GCM. Safe for cloud storage.</span>
          </div>

          <div className="space-y-3">
            <div className="relative">
              <Input
                type={showExportPassword ? 'text' : 'password'}
                label="Backup Password"
                placeholder="Min 10 chars (A-Z, a-z, 0-9, symbol)"
                value={exportPassword}
                onChange={(e) => setExportPassword(e.target.value)}
                required
                autoFocus
              />
              <button
                type="button"
                onClick={() => setShowExportPassword(!showExportPassword)}
                className="absolute right-3 top-8 text-muted hover:text-ink cursor-pointer"
              >
                {showExportPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <PasswordRequirementsList
              password={exportPassword}
              confirmPassword={confirmExportPassword}
            />

            <div>
              <Input
                type={showExportPassword ? 'text' : 'password'}
                label="Confirm Backup Password"
                placeholder="Re-enter backup passphrase"
                value={confirmExportPassword}
                onChange={(e) => setConfirmExportPassword(e.target.value)}
                required
              />
            </div>
          </div>

          {passwordError && (
            <div className="p-2.5 rounded-xl bg-flare-50 dark:bg-flare-950/40 border border-flare-200 text-flare-700 dark:text-flare-300 text-xs font-semibold">
              {passwordError}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-line">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setIsPasswordModalOpen(false)}
              disabled={isExportingProtected}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={isExportingProtected}
              disabled={!exportPassword || exportPassword !== confirmExportPassword}
            >
              <Lock className="w-3.5 h-3.5 mr-1.5" />
              <span>Encrypt & Export (.growledger)</span>
            </Button>
          </div>
        </form>
      </Modal>

      {/* 📥 Import Backup Modal */}
      <Modal
        isOpen={isImportModalOpen}
        onClose={() => {
          if (!isImporting) {
            setIsImportModalOpen(false);
            setImportPassword('');
            setConfirmImportPassword('');
            setImportError('');
            setImportSuccess('');
          }
        }}
        title={
          importStep === 'decrypt_first'
            ? 'Unlock Encrypted Backup'
            : importStep === 'choose_mode'
            ? `Import "${inspectedSourceName}"`
            : `Create New Vault from "${inspectedSourceName}"`
        }
        description={
          importStep === 'decrypt_first'
            ? 'Enter the backup password to inspect and choose whether to merge or create a new vault.'
            : importStep === 'choose_mode'
            ? 'Merge entries into your currently open vault or create a separate vault.'
            : 'Choose a name and optional password for the new vault.'
        }
        maxWidth="md"
      >
        <div className="space-y-4">
          {importStep === 'decrypt_first' && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-pine-50 dark:bg-pine-950/40 border border-pine-200/60 dark:border-pine-800/40 text-xs text-pine-800 dark:text-pine-300 flex items-start gap-2">
                <Lock className="w-4 h-4 text-pine-600 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <div className="font-bold">Password-Protected Backup Detected</div>
                  <p className="text-ink/80 leading-relaxed">
                    Enter the passphrase used when exporting this file. After unlocking, you can merge it into "{activeVault?.name}" without creating a new password.
                  </p>
                </div>
              </div>

              <div className="relative">
                <Input
                  type={showImportPassword ? 'text' : 'password'}
                  label="Backup Decryption Password"
                  placeholder="Enter backup password…"
                  value={importPassword}
                  onChange={(e) => setImportPassword(e.target.value)}
                  autoFocus
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowImportPassword(!showImportPassword)}
                  className="absolute right-3 top-8 text-muted hover:text-ink cursor-pointer"
                  title={showImportPassword ? 'Hide password' : 'Show password'}
                >
                  {showImportPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {importStep === 'choose_mode' && inspectedSourceData && activeVault && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-moss/60 border border-line text-xs text-ink flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold">{inspectedSourceName}</span>
                <span className="text-muted">
                  {(inspectedSourceData.accounts || []).length} Accounts •{' '}
                  {(inspectedSourceData.transactions || []).length} Entries
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsImportModalOpen(false);
                  setIsMergeModalOpen(true);
                }}
                className="w-full text-left p-4 rounded-2xl border-2 border-pine/40 bg-pine-soft/40 hover:bg-pine-soft/70 transition-colors cursor-pointer space-y-1"
              >
                <div className="flex items-center gap-2 font-bold text-sm text-ink">
                  <GitMerge className="w-4 h-4 text-pine-text shrink-0" />
                  <span>Merge into current vault ("{activeVault.name}")</span>
                </div>
                <p className="text-xs text-muted leading-relaxed">
                  No password needed. Match accounts &amp; categories interactively, skip duplicates, and add new entries into this vault.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setImportStep('new_vault')}
                className="w-full text-left p-4 rounded-2xl border border-line bg-card hover:border-pine/50 transition-colors cursor-pointer space-y-1"
              >
                <div className="flex items-center gap-2 font-bold text-sm text-ink">
                  <PlusCircle className="w-4 h-4 text-pine-text shrink-0" />
                  <span>Create a separate new vault</span>
                </div>
                <p className="text-xs text-muted leading-relaxed">
                  Keep this backup in its own separate book named "{newVaultNameInput || inspectedSourceName}" (with password or passwordless).
                </p>
              </button>
            </div>
          )}

          {importStep === 'new_vault' && (
            <div className="space-y-3">
              <Input
                type="text"
                label="New Vault Name"
                placeholder="e.g. Family Ledger"
                value={newVaultNameInput}
                onChange={(e) => setNewVaultNameInput(e.target.value)}
                required
              />

              <label className="flex items-start gap-2.5 p-3 rounded-xl border border-amber-500/30 bg-amber-500/10 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newVaultPasswordless}
                  onChange={(e) => setNewVaultPasswordless(e.target.checked)}
                  className="w-4 h-4 mt-0.5 shrink-0 accent-amber-600 cursor-pointer"
                />
                <span className="text-xs text-ink leading-snug">
                  <strong className="block">Skip password (Passwordless)</strong>
                  <span className="text-muted">Opens immediately on this device without asking for a password.</span>
                </span>
              </label>

              {!isPendingEncrypted && !newVaultPasswordless && (
                <>
                  <div className="relative">
                    <Input
                      type={showImportPassword ? 'text' : 'password'}
                      label="Set Vault Master Password"
                      placeholder="Min 10 chars (A-Z, a-z, 0-9, symbol)"
                      value={importPassword}
                      onChange={(e) => setImportPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowImportPassword(!showImportPassword)}
                      className="absolute right-3 top-8 text-muted hover:text-ink cursor-pointer"
                      title={showImportPassword ? 'Hide password' : 'Show password'}
                    >
                      {showImportPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  <PasswordRequirementsList
                    password={importPassword}
                    confirmPassword={confirmImportPassword}
                  />

                  <Input
                    type={showImportPassword ? 'text' : 'password'}
                    label="Confirm Master Password"
                    placeholder="Re-enter master password"
                    value={confirmImportPassword}
                    onChange={(e) => setConfirmImportPassword(e.target.value)}
                    required
                  />
                </>
              )}

              {isPendingEncrypted && !newVaultPasswordless && (
                <div className="p-3 rounded-xl bg-moss/50 border border-line text-xs text-muted">
                  This new vault will use the backup file's password so you can unlock it with the same passphrase.
                </div>
              )}
            </div>
          )}

          {importError && (
            <div className="p-2.5 rounded-xl bg-flare-50 dark:bg-flare-950/40 border border-flare-200 text-flare-700 dark:text-flare-300 text-xs font-semibold">
              {importError}
            </div>
          )}

          {importSuccess && (
            <div className="p-2.5 rounded-xl bg-pine-50 dark:bg-pine-950/40 border border-pine-200 text-pine-700 dark:text-pine-300 text-xs font-semibold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-pine-600 shrink-0" />
              <span>{importSuccess}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-line">
            {importStep === 'new_vault' && activeVault && (
              <Button
                variant="ghost"
                onClick={() => {
                  setImportError('');
                  setImportStep('choose_mode');
                }}
                disabled={isImporting}
                className="mr-auto"
              >
                Back
              </Button>
            )}
            <Button
              variant="ghost"
              onClick={() => {
                setIsImportModalOpen(false);
                setImportPassword('');
                setConfirmImportPassword('');
                setImportError('');
              }}
              disabled={isImporting}
            >
              Cancel
            </Button>
            {importStep === 'decrypt_first' && (
              <Button
                variant="primary"
                onClick={handleDecryptBackupForChoice}
                isLoading={isImporting}
                disabled={!importPassword}
              >
                <Lock className="w-3.5 h-3.5 mr-1.5" />
                <span>Decrypt &amp; Inspect</span>
              </Button>
            )}
            {importStep === 'new_vault' && (
              <Button
                variant="primary"
                onClick={handleExecuteCreateNewVaultImport}
                isLoading={isImporting}
                disabled={
                  !newVaultNameInput.trim() ||
                  (!isPendingEncrypted &&
                    !newVaultPasswordless &&
                    (!importPassword || importPassword !== confirmImportPassword))
                }
              >
                <Upload className="w-3.5 h-3.5 mr-1.5" />
                <span>Create &amp; Open Vault</span>
              </Button>
            )}
          </div>
        </div>
      </Modal>

      {isMergeModalOpen && inspectedSourceData && (
        <MergeVaultModal
          isOpen={isMergeModalOpen}
          onClose={() => setIsMergeModalOpen(false)}
          sourceName={inspectedSourceName}
          sourceData={inspectedSourceData}
          onMerged={() => {
            setPendingFileContent(null);
            setInspectedSourceData(null);
          }}
        />
      )}
    </div>
  );
};
