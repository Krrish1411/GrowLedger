import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  GitMerge,
  PlusCircle,
  Sparkles,
  Upload,
} from 'lucide-react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { useVault } from '../../context/VaultContext';
import { useToast } from '../../ui/Toast';
import { formatCurrency } from '../../utils/formatters';
import { isAllowedBackupFile } from '../../utils/backupValidation';
import { markFilePickerClosed, markFilePickerOpened } from '../../utils/filePickerGuard';
import { decryptBackupToVaultData, inspectBackupPayload } from '../../services/backup';
import { isNativeMobile } from '../../utils/native';
import type { VaultData } from '../../types';
import {
  CREATE_NEW_TARGET,
  buildVaultMergePlan,
  suggestAccountMappings,
  suggestCategoryMappings,
} from '../../domain/vaultMerge';

interface MergeVaultModalProps {
  isOpen: boolean;
  onClose: () => void;
  sourceName: string;
  sourceData: VaultData;
  onMerged?: () => void;
}

export const MergeVaultModal: React.FC<MergeVaultModalProps> = ({
  isOpen,
  onClose,
  sourceName,
  sourceData,
  onMerged,
}) => {
  const {
    activeVault,
    accounts,
    transactions,
    categories,
    peopleLedger,
    budgets,
    goals,
    assets,
    liabilities,
    documents,
    plannedExpenses,
    splitGroups,
    notes,
    folders,
    householdPrefs,
    mergeVaultData,
  } = useVault();
  const { toast } = useToast();
  const [overrideSource, setOverrideSource] = useState<{ name: string; data: VaultData } | null>(null);
  const switchFileInputRef = useRef<HTMLInputElement>(null);

  const effectiveSourceName = overrideSource?.name || sourceName;
  const effectiveSourceData = overrideSource?.data || sourceData;

  const targetData: VaultData = useMemo(
    () => ({
      accounts,
      transactions,
      categories,
      peopleLedger,
      budgets,
      goals,
      assets,
      liabilities,
      documents,
      plannedExpenses,
      splitGroups,
      notes,
      folders,
      householdPrefs,
    }),
    [
      accounts,
      transactions,
      categories,
      peopleLedger,
      budgets,
      goals,
      assets,
      liabilities,
      documents,
      plannedExpenses,
      splitGroups,
      notes,
      folders,
      householdPrefs,
    ]
  );

  const accountSuggestions = useMemo(
    () =>
      suggestAccountMappings(
        effectiveSourceData.accounts || [],
        accounts,
        effectiveSourceData.transactions || []
      ),
    [effectiveSourceData.accounts, effectiveSourceData.transactions, accounts]
  );

  const categorySuggestions = useMemo(
    () => suggestCategoryMappings(effectiveSourceData.categories || [], categories),
    [effectiveSourceData.categories, categories]
  );

  const [accountMapping, setAccountMapping] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const s of accountSuggestions) {
      initial[s.sourceAccount.id] = s.suggestedTargetId;
    }
    return initial;
  });

  const [categoryMapping, setCategoryMapping] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const s of categorySuggestions) {
      initial[s.sourceCategory.id] = s.suggestedTargetId;
    }
    return initial;
  });

  const [showCategories, setShowCategories] = useState(false);
  const [showDuplicateList, setShowDuplicateList] = useState(false);
  const [skipLikelyDuplicates, setSkipLikelyDuplicates] = useState(true);
  const [adjustBalancesForMergedEntries, setAdjustBalancesForMergedEntries] = useState(true);
  const [isMerging, setIsMerging] = useState(false);
  const [mergeError, setMergeError] = useState('');

  const handleSwitchBackupFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    markFilePickerClosed();
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!isAllowedBackupFile(file)) {
      const msg =
        'Unsupported file. Please choose a .growledger, .khataghar, .json, or .sqlite backup file.';
      toast({ message: msg, duration: 5000 });
      setMergeError(msg);
      return;
    }
    setMergeError('');
    try {
      const text = await file.text();
      const inspected = inspectBackupPayload(text, file.name);
      if (inspected.isEncrypted) {
        setMergeError('Encrypted backups require unlocking first. Use Import Backup in Settings.');
        return;
      }
      const decrypted = await decryptBackupToVaultData(text);
      const nextAccounts = suggestAccountMappings(
        decrypted.data.accounts || [],
        accounts,
        decrypted.data.transactions || []
      );
      const nextCategories = suggestCategoryMappings(decrypted.data.categories || [], categories);
      const nextAccMap: Record<string, string> = {};
      for (const s of nextAccounts) nextAccMap[s.sourceAccount.id] = s.suggestedTargetId;
      const nextCatMap: Record<string, string> = {};
      for (const s of nextCategories) nextCatMap[s.sourceCategory.id] = s.suggestedTargetId;
      setOverrideSource({ name: inspected.suggestedName, data: decrypted.data });
      setAccountMapping(nextAccMap);
      setCategoryMapping(nextCatMap);
    } catch {
      const msg = 'Invalid backup file: no valid GrowLedger data found.';
      toast({ message: msg, duration: 5000 });
      setMergeError(msg);
    }
  };

  const mergePlan = useMemo(() => {
    if (!activeVault) return null;
    return buildVaultMergePlan({
      targetVaultId: activeVault.id,
      targetData,
      sourceData: effectiveSourceData,
      config: {
        accountMapping,
        categoryMapping,
        skipLikelyDuplicates,
        adjustBalancesForMergedEntries,
        importHouseholdPrefs: true,
      },
    });
  }, [
    activeVault,
    targetData,
    effectiveSourceData,
    accountMapping,
    categoryMapping,
    skipLikelyDuplicates,
    adjustBalancesForMergedEntries,
  ]);

  if (!activeVault || !mergePlan) return null;

  const numFormat = activeVault.numberFormat || 'indian';
  const baseCurrency = activeVault.currency || 'INR';

  const autoMatchedCategoriesCount = categorySuggestions.filter(
    (c) => (categoryMapping[c.sourceCategory.id] || CREATE_NEW_TARGET) !== CREATE_NEW_TARGET
  ).length;
  const newCategoriesCount = categorySuggestions.length - autoMatchedCategoriesCount;

  const handleConfirmMerge = async () => {
    setIsMerging(true);
    setMergeError('');
    try {
      await mergeVaultData(mergePlan);
      const s = mergePlan.stats;
      const parts: string[] = [];
      if (s.txAdded) parts.push(`${s.txAdded} ${s.txAdded === 1 ? 'entry' : 'entries'}`);
      if (s.accountsCreated) parts.push(`${s.accountsCreated} ${s.accountsCreated === 1 ? 'account' : 'accounts'}`);
      if (s.assetsAdded) parts.push(`${s.assetsAdded} ${s.assetsAdded === 1 ? 'holding' : 'holdings'}`);
      if (s.liabilitiesAdded) parts.push(`${s.liabilitiesAdded} ${s.liabilitiesAdded === 1 ? 'loan' : 'loans'}`);
      if (s.peopleAdded) parts.push(`${s.peopleAdded} ${s.peopleAdded === 1 ? 'person' : 'people'}`);
      if (s.budgetsAdded) parts.push(`${s.budgetsAdded} ${s.budgetsAdded === 1 ? 'budget' : 'budgets'}`);
      if (s.goalsAdded) parts.push(`${s.goalsAdded} ${s.goalsAdded === 1 ? 'goal' : 'goals'}`);
      if (s.plansAdded) parts.push(`${s.plansAdded} ${s.plansAdded === 1 ? 'plan' : 'plans'}`);
      if (s.notesAdded) parts.push(`${s.notesAdded} ${s.notesAdded === 1 ? 'note' : 'notes'}`);
      if (s.docsAdded) parts.push(`${s.docsAdded} ${s.docsAdded === 1 ? 'document' : 'documents'}`);
      const totalAdded =
        (s.txAdded || 0) +
        (s.accountsCreated || 0) +
        (s.assetsAdded || 0) +
        (s.liabilitiesAdded || 0) +
        (s.peopleAdded || 0) +
        (s.budgetsAdded || 0) +
        (s.goalsAdded || 0) +
        (s.plansAdded || 0) +
        (s.notesAdded || 0) +
        (s.docsAdded || 0);
      const summary = parts.length > 0 ? parts.join(', ') : '0 new items (all records already up to date)';
      const message =
        totalAdded > 0
          ? `Merged ${summary} into "${activeVault.name}"`
          : `No new items to merge into "${activeVault.name}" (all records already exist)`;
      toast({ message });
      onMerged?.();
      onClose();
    } catch (err: any) {
      setMergeError(err?.message || 'Merge failed. No changes were saved.');
    } finally {
      setIsMerging(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (!isMerging) onClose();
      }}
      title={`Match & Merge "${effectiveSourceName}"`}
      description={`Choose which accounts in "${activeVault.name}" should receive entries from this backup, or create new accounts.`}
      maxWidth="2xl"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl border border-line bg-moss/35 text-xs">
          <span className="text-muted truncate">
            Source: <b className="text-ink">{effectiveSourceName}</b>
          </span>
          <div>
            <input
              ref={switchFileInputRef}
              type="file"
              onChange={handleSwitchBackupFileSelect}
              accept={isNativeMobile ? undefined : '.growledger,.khataghar,.khata,.json,.sqlite,.db'}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => {
                markFilePickerOpened();
                switchFileInputRef.current?.click();
              }}
              className="inline-flex items-center gap-1 font-semibold text-pine-text hover:underline cursor-pointer"
            >
              <Upload className="w-3 h-3" />
              <span>Choose another file</span>
            </button>
          </div>
        </div>

        {mergeError && (
          <div className="p-3 rounded-xl bg-flare-500/10 border border-flare-500/30 text-flare-600 text-xs font-semibold">
            {mergeError}
          </div>
        )}

        {/* Section 1: Account Matching */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted">
              1. Match Accounts ({accountSuggestions.length})
            </h4>
            <span className="text-[11px] text-muted">
              Transfers, bills &amp; balances follow your choice
            </span>
          </div>

          {accountSuggestions.length === 0 ? (
            <div className="p-3 rounded-xl border border-line bg-moss/40 text-xs text-muted">
              No accounts inside this backup file.
            </div>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {accountSuggestions.map((sugg) => {
                const src = sugg.sourceAccount;
                const selectedTargetId = accountMapping[src.id] || CREATE_NEW_TARGET;
                const matchedTarget = accounts.find((a) => a.id === selectedTargetId);
                const hasCurrencyMismatch = Boolean(
                  matchedTarget && matchedTarget.currency !== src.currency
                );

                return (
                  <div
                    key={src.id}
                    className="p-3 rounded-xl border border-line bg-moss/40 space-y-2"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-xs text-ink truncate">
                            {src.name}
                          </span>
                          <span className="px-1.5 py-0.5 rounded-md bg-card border border-line text-[10px] font-semibold uppercase text-muted">
                            {src.type.replace('_', ' ')}
                          </span>
                          {sugg.confidence !== 'new' && selectedTargetId !== CREATE_NEW_TARGET && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-pine-soft text-pine-text text-[10px] font-bold">
                              <Sparkles className="w-2.5 h-2.5" />
                              Auto-matched
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-muted mt-0.5">
                          Backup balance: {formatCurrency(src.balance, src.currency, numFormat)} •{' '}
                          {sugg.txCount} {sugg.txCount === 1 ? 'entry' : 'entries'}
                        </p>
                      </div>

                      <div className="sm:w-64 shrink-0">
                        <select
                          aria-label={`Map account ${src.name}`}
                          value={selectedTargetId}
                          onChange={(e) =>
                            setAccountMapping((prev) => ({
                              ...prev,
                              [src.id]: e.target.value,
                            }))
                          }
                          className="w-full min-h-[40px] px-2.5 py-1.5 rounded-xl bg-card border border-line text-xs font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-pine/40"
                        >
                          <option value={CREATE_NEW_TARGET}>
                            + Create new account "{src.name}"
                          </option>
                          {accounts.map((tAcc) => (
                            <option key={tAcc.id} value={tAcc.id}>
                              Merge into: {tAcc.name} ({tAcc.type},{' '}
                              {formatCurrency(tAcc.balance, tAcc.currency, numFormat)})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {hasCurrencyMismatch && matchedTarget && (
                      <div className="flex items-start gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-800 dark:text-amber-200">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>
                          Currency mismatch ({src.currency} → {matchedTarget.currency}). Choose "+ Create new account" unless you want amounts added as {matchedTarget.currency}.
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Section 2: Collapsible Category Matching */}
        {categorySuggestions.length > 0 && (
          <div className="rounded-xl border border-line bg-moss/30 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowCategories((v) => !v)}
              className="w-full min-h-[44px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-moss/60 transition-colors cursor-pointer"
            >
              <div className="text-xs">
                <span className="font-bold text-ink">2. Category Mapping </span>
                <span className="text-muted">
                  ({autoMatchedCategoriesCount} matched, {newCategoriesCount} new)
                </span>
              </div>
              {showCategories ? (
                <ChevronUp className="w-4 h-4 text-muted shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-muted shrink-0" />
              )}
            </button>

            {showCategories && (
              <div className="px-3.5 pb-3 pt-1 space-y-2 max-h-52 overflow-y-auto border-t border-line">
                {categorySuggestions.map((sugg) => {
                  const srcCat = sugg.sourceCategory;
                  const chosen = categoryMapping[srcCat.id] || CREATE_NEW_TARGET;
                  const sameTypeTargets = categories.filter((c) => c.type === srcCat.type);

                  return (
                    <div
                      key={srcCat.id}
                      className="flex flex-col xs:flex-row xs:items-center justify-between gap-1.5 py-1 border-b border-line/50 last:border-b-0"
                    >
                      <span className="text-xs font-medium text-ink truncate">
                        {srcCat.name}{' '}
                        <span className="text-[10px] uppercase text-muted">({srcCat.type})</span>
                      </span>
                      <select
                        aria-label={`Map category ${srcCat.name}`}
                        value={chosen}
                        onChange={(e) =>
                          setCategoryMapping((prev) => ({
                            ...prev,
                            [srcCat.id]: e.target.value,
                          }))
                        }
                        className="xs:w-56 min-h-[36px] px-2 py-1 rounded-lg bg-card border border-line text-xs text-ink"
                      >
                        <option value={CREATE_NEW_TARGET}>+ Create "{srcCat.name}"</option>
                        {sameTypeTargets.map((tCat) => (
                          <option key={tCat.id} value={tCat.id}>
                            Merge into: {tCat.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Section 3: Options & Live Balance Preview */}
        <div className="space-y-2.5 rounded-xl border border-line bg-card p-3.5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-muted">
            3. Merge Options &amp; Balance Preview
          </h4>

          <label className="flex items-start gap-2.5 cursor-pointer text-xs">
            <input
              type="checkbox"
              checked={skipLikelyDuplicates}
              onChange={(e) => setSkipLikelyDuplicates(e.target.checked)}
              className="w-4 h-4 mt-0.5 shrink-0 accent-pine cursor-pointer"
            />
            <span className="text-ink leading-snug">
              <strong>Skip likely duplicate entries</strong> ({mergePlan.likelyDuplicates.length} detected by same date, amount &amp; account)
              {mergePlan.stats.txSkippedExact > 0 && (
                <span className="text-muted"> • {mergePlan.stats.txSkippedExact} exact ID matches auto-skipped</span>
              )}
            </span>
          </label>

          {mergePlan.likelyDuplicates.length > 0 && (
            <button
              type="button"
              onClick={() => setShowDuplicateList((v) => !v)}
              className="text-[11px] font-semibold text-pine-text underline cursor-pointer"
            >
              {showDuplicateList ? 'Hide matching entries' : `Inspect ${mergePlan.likelyDuplicates.length} matching entries`}
            </button>
          )}

          {showDuplicateList && mergePlan.likelyDuplicates.length > 0 && (
            <div className="max-h-28 overflow-y-auto rounded-lg border border-line bg-moss/40 p-2 space-y-1 text-[11px]">
              {mergePlan.likelyDuplicates.slice(0, 20).map((d, i) => (
                <div key={i} className="flex items-center justify-between gap-2 text-muted">
                  <span className="truncate">
                    {d.sourceTx.date} • {d.sourceTx.note || d.sourceTx.type}
                  </span>
                  <span className="font-mono font-semibold text-ink shrink-0">
                    {formatCurrency(d.sourceTx.amount, d.sourceTx.currency || baseCurrency, numFormat)}
                  </span>
                </div>
              ))}
            </div>
          )}

          <label className="flex items-start gap-2.5 cursor-pointer text-xs">
            <input
              type="checkbox"
              checked={adjustBalancesForMergedEntries}
              onChange={(e) => setAdjustBalancesForMergedEntries(e.target.checked)}
              className="w-4 h-4 mt-0.5 shrink-0 accent-pine cursor-pointer"
            />
            <span className="text-ink leading-snug">
              <strong>Update account balances</strong> with newly merged entries (uncheck if your current account balances are already up to date)
            </span>
          </label>

          {/* Balance Preview List */}
          {mergePlan.accountPreviews.length > 0 && (
            <div className="pt-2 border-t border-line space-y-1.5">
              {mergePlan.accountPreviews.map((prev) => (
                <div
                  key={prev.targetAccountId}
                  className="flex flex-wrap items-center justify-between gap-2 text-xs px-2.5 py-1.5 rounded-lg bg-moss/50"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    {prev.isNew ? (
                      <PlusCircle className="w-3.5 h-3.5 text-pine-text shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-pine-text shrink-0" />
                    )}
                    <span className="font-semibold text-ink truncate">{prev.name}</span>
                    <span className="text-[11px] text-muted">
                      ({prev.isNew ? 'new' : `+${prev.txAdded} entries`})
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 font-mono text-xs shrink-0">
                    {!prev.isNew && (
                      <>
                        <span className="text-muted">
                          {formatCurrency(prev.beforeBalance, prev.currency, numFormat)}
                        </span>
                        <ArrowRight className="w-3 h-3 text-muted" />
                      </>
                    )}
                    <span className="font-bold text-ink">
                      {formatCurrency(prev.afterBalance, prev.currency, numFormat)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Summary Pills */}
          <div className="flex flex-wrap gap-1.5 pt-1 text-[11px]">
            <span className="px-2 py-0.5 rounded-full bg-pine-soft text-pine-text font-bold">
              +{mergePlan.stats.txAdded} Entries
            </span>
            {mergePlan.stats.accountsCreated > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-moss border border-line text-ink font-semibold">
                +{mergePlan.stats.accountsCreated} New Accounts
              </span>
            )}
            {mergePlan.stats.peopleAdded > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-moss border border-line text-ink font-semibold">
                +{mergePlan.stats.peopleAdded} People
              </span>
            )}
            {mergePlan.stats.assetsAdded + mergePlan.stats.liabilitiesAdded > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-moss border border-line text-ink font-semibold">
                +{mergePlan.stats.assetsAdded + mergePlan.stats.liabilitiesAdded} Assets/Loans
              </span>
            )}
            {mergePlan.stats.budgetsAdded + mergePlan.stats.goalsAdded + mergePlan.stats.plansAdded > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-moss border border-line text-ink font-semibold">
                +{mergePlan.stats.budgetsAdded + mergePlan.stats.goalsAdded + mergePlan.stats.plansAdded} Plans/Budgets/Goals
              </span>
            )}
            {mergePlan.stats.docsAdded + mergePlan.stats.notesAdded > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-moss border border-line text-ink font-semibold">
                +{mergePlan.stats.docsAdded + mergePlan.stats.notesAdded} Docs/Notes
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-line">
          <Button type="button" variant="ghost" size="sm" onClick={onClose} disabled={isMerging}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={handleConfirmMerge}
            isLoading={isMerging}
            className="gap-1.5"
          >
            <GitMerge className="w-4 h-4" />
            <span>Confirm &amp; Merge into {activeVault.name}</span>
          </Button>
        </div>
      </div>
    </Modal>
  );
};
