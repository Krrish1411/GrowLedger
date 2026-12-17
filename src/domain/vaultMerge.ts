import type {
  Account,
  AccountType,
  Asset,
  Budget,
  Category,
  DocumentFolder,
  DocumentLink,
  DocumentPayload,
  DocumentRecord,
  HouseholdPrefsRecord,
  Liability,
  NoteFolder,
  PeopleLedgerEntry,
  PlannedExpense,
  SavingsGoal,
  SettlementRecord,
  SplitGroup,
  Transaction,
  VaultData,
  VaultNote,
} from '../types';
import { generateUUID } from '../services/storage';

export const CREATE_NEW_TARGET = '__CREATE_NEW__';

export type MappingConfidence = 'exact_id' | 'name_type' | 'name_only' | 'new';

export interface AccountMappingSuggestion {
  sourceAccount: Account;
  suggestedTargetId: string; // target Account.id or CREATE_NEW_TARGET
  confidence: MappingConfidence;
  txCount: number;
  currencyMismatch: boolean;
}

export interface CategoryMappingSuggestion {
  sourceCategory: Category;
  suggestedTargetId: string; // target Category.id or CREATE_NEW_TARGET
  confidence: MappingConfidence;
}

export interface DuplicateTxPreviewItem {
  sourceTx: Transaction;
  matchedTargetTx: Transaction;
  reason: 'exact_id' | 'content_match';
}

export interface AccountMergePreview {
  targetAccountId: string;
  name: string;
  isNew: boolean;
  currency: string;
  beforeBalance: number;
  addedDelta: number;
  afterBalance: number;
  txAdded: number;
  currencyMismatch: boolean;
}

export interface VaultMergeConfig {
  /** Map from sourceAccount.id -> targetAccount.id OR CREATE_NEW_TARGET */
  accountMapping: Record<string, string>;
  /** Map from sourceCategory.id -> targetCategory.id OR CREATE_NEW_TARGET */
  categoryMapping: Record<string, string>;
  skipLikelyDuplicates: boolean;
  adjustBalancesForMergedEntries: boolean;
  importHouseholdPrefs?: boolean;
}

export interface VaultMergePlan {
  newAccounts: Account[];
  updatedAccounts: Account[];
  newCategories: Category[];
  newAssets: Asset[];
  updatedAssets: Asset[];
  newLiabilities: Liability[];
  newDocumentFolders: DocumentFolder[];
  newDocuments: DocumentRecord[];
  newDocumentPayloads: DocumentPayload[];
  newPeopleEntries: PeopleLedgerEntry[];
  updatedPeopleEntries: PeopleLedgerEntry[];
  newTransactions: Transaction[];
  newBudgets: Budget[];
  newGoals: SavingsGoal[];
  newPlannedExpenses: PlannedExpense[];
  newSplitGroups: SplitGroup[];
  newNoteFolders: NoteFolder[];
  newNotes: VaultNote[];
  updatedHouseholdPrefs?: HouseholdPrefsRecord;
  accountPreviews: AccountMergePreview[];
  likelyDuplicates: DuplicateTxPreviewItem[];
  stats: {
    accountsCreated: number;
    accountsMerged: number;
    categoriesCreated: number;
    txAdded: number;
    txSkippedExact: number;
    txSkippedLikely: number;
    assetsAdded: number;
    liabilitiesAdded: number;
    peopleAdded: number;
    budgetsAdded: number;
    goalsAdded: number;
    plansAdded: number;
    notesAdded: number;
    docsAdded: number;
  };
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function norm(s?: string): string {
  return (s || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function areCompatibleAccountTypes(a: AccountType, b: AccountType): boolean {
  if (a === b) return true;
  const cashLike = new Set<AccountType>(['cash', 'wallet']);
  const bankLike = new Set<AccountType>(['bank', 'upi']);
  if (cashLike.has(a) && cashLike.has(b)) return true;
  if (bankLike.has(a) && bankLike.has(b)) return true;
  return false;
}

/**
 * Suggests best target account matches for each incoming backup account.
 */
export function suggestAccountMappings(
  sourceAccounts: Account[],
  targetAccounts: Account[],
  sourceTransactions: Transaction[] = []
): AccountMappingSuggestion[] {
  const txCounts = new Map<string, number>();
  for (const tx of sourceTransactions) {
    txCounts.set(tx.accountId, (txCounts.get(tx.accountId) || 0) + 1);
    if (tx.toAccountId) {
      txCounts.set(tx.toAccountId, (txCounts.get(tx.toAccountId) || 0) + 1);
    }
  }

  return sourceAccounts.map((src) => {
    const txCount = txCounts.get(src.id) || 0;

    // 1. Exact ID match
    const exactId = targetAccounts.find((t) => t.id === src.id);
    if (exactId) {
      return {
        sourceAccount: src,
        suggestedTargetId: exactId.id,
        confidence: 'exact_id',
        txCount,
        currencyMismatch: exactId.currency !== src.currency,
      };
    }

    // 2. Normalized name + exact type
    const srcName = norm(src.name);
    const exactNameType = targetAccounts.find(
      (t) => norm(t.name) === srcName && t.type === src.type
    );
    if (exactNameType) {
      return {
        sourceAccount: src,
        suggestedTargetId: exactNameType.id,
        confidence: 'name_type',
        txCount,
        currencyMismatch: exactNameType.currency !== src.currency,
      };
    }

    // 3. Normalized name with compatible type (e.g. cash <-> wallet, bank <-> upi)
    const nameCompatible = targetAccounts.find(
      (t) => norm(t.name) === srcName && areCompatibleAccountTypes(t.type, src.type)
    );
    if (nameCompatible) {
      return {
        sourceAccount: src,
        suggestedTargetId: nameCompatible.id,
        confidence: 'name_only',
        txCount,
        currencyMismatch: nameCompatible.currency !== src.currency,
      };
    }

    return {
      sourceAccount: src,
      suggestedTargetId: CREATE_NEW_TARGET,
      confidence: 'new',
      txCount,
      currencyMismatch: false,
    };
  });
}

/**
 * Suggests best target category matches for each incoming backup category.
 */
export function suggestCategoryMappings(
  sourceCategories: Category[],
  targetCategories: Category[]
): CategoryMappingSuggestion[] {
  return sourceCategories.map((src) => {
    const exactId = targetCategories.find((t) => t.id === src.id);
    if (exactId) {
      return {
        sourceCategory: src,
        suggestedTargetId: exactId.id,
        confidence: 'exact_id',
      };
    }

    const srcName = norm(src.name);
    const nameType = targetCategories.find(
      (t) => norm(t.name) === srcName && t.type === src.type
    );
    if (nameType) {
      return {
        sourceCategory: src,
        suggestedTargetId: nameType.id,
        confidence: 'name_type',
      };
    }

    return {
      sourceCategory: src,
      suggestedTargetId: CREATE_NEW_TARGET,
      confidence: 'new',
    };
  });
}

function txFingerprint(
  tx: Transaction,
  mappedAccountId: string,
  mappedToAccountId?: string
): string {
  return [
    tx.date,
    tx.type,
    round2(Math.abs(Number(tx.amount) || 0)).toFixed(2),
    mappedAccountId,
    mappedToAccountId || '',
    norm(tx.note),
  ].join('|');
}

/**
 * Builds a complete, deterministic relational merge plan across all 14 VaultData entity types.
 * Zero side-effects: computes ID maps, duplicate skips, foreign-key remappings, and balance previews.
 */
export function buildVaultMergePlan(params: {
  targetVaultId: string;
  targetData: VaultData;
  sourceData: VaultData;
  config: VaultMergeConfig;
  nowIso?: string;
}): VaultMergePlan {
  const { targetVaultId, targetData, sourceData, config } = params;
  const now = params.nowIso || new Date().toISOString();

  const targetAccounts = targetData.accounts || [];
  const targetCategories = targetData.categories || [];
  const targetAssets = targetData.assets || [];
  const targetLiabilities = targetData.liabilities || [];
  const targetPeople = targetData.peopleLedger || [];
  const targetTransactions = targetData.transactions || [];
  const targetBudgets = targetData.budgets || [];
  const targetGoals = targetData.goals || [];
  const targetPlans = targetData.plannedExpenses || [];
  const targetDocs = targetData.documents || [];
  const targetDocFolders = targetData.documentFolders || [];
  const targetNotes = targetData.notes || [];
  const targetNoteFolders = targetData.folders || [];

  const targetAccById = new Map(targetAccounts.map((a) => [a.id, a]));
  const targetCatById = new Map(targetCategories.map((c) => [c.id, c]));
  const targetTxById = new Map(targetTransactions.map((t) => [t.id, t]));
  const targetPeopleById = new Map(targetPeople.map((p) => [p.id, p]));
  const targetGoalIds = new Set(targetGoals.map((g) => g.id));
  const targetPlanIds = new Set(targetPlans.map((p) => p.id));
  const targetSplitGroupIds = new Set((targetData.splitGroups || []).map((g) => g.id));
  const targetNoteIds = new Set(targetNotes.map((n) => n.id));
  const targetDocIds = new Set(targetDocs.map((d) => d.id));

  // 1. Accounts Mapping
  const accountIdMap = new Map<string, string>();
  const newAccounts: Account[] = [];
  const newAccountById = new Map<string, Account>();
  const mergedTargetAccountIds = new Set<string>();

  for (const srcAcc of sourceData.accounts || []) {
    const chosen = config.accountMapping[srcAcc.id] || CREATE_NEW_TARGET;
    if (chosen !== CREATE_NEW_TARGET && targetAccById.has(chosen)) {
      accountIdMap.set(srcAcc.id, chosen);
      mergedTargetAccountIds.add(chosen);
    } else {
      const targetId = targetAccById.has(srcAcc.id) ? generateUUID() : srcAcc.id;
      accountIdMap.set(srcAcc.id, targetId);
      const created: Account = {
        ...srcAcc,
        id: targetId,
        vaultId: targetVaultId,
        updatedAt: now,
      };
      newAccounts.push(created);
      newAccountById.set(targetId, created);
    }
  }

  // 2. Categories Mapping
  const categoryIdMap = new Map<string, string>();
  const newCategories: Category[] = [];
  for (const srcCat of sourceData.categories || []) {
    const chosen = config.categoryMapping[srcCat.id] || CREATE_NEW_TARGET;
    if (chosen !== CREATE_NEW_TARGET && targetCatById.has(chosen)) {
      categoryIdMap.set(srcCat.id, chosen);
    } else {
      const newCatId = targetCatById.has(srcCat.id) ? generateUUID() : srcCat.id;
      categoryIdMap.set(srcCat.id, newCatId);
      newCategories.push({
        ...srcCat,
        id: newCatId,
        vaultId: targetVaultId,
        parentId: srcCat.parentId ? categoryIdMap.get(srcCat.parentId) || srcCat.parentId : undefined,
        updatedAt: now,
      });
    }
  }

  // 3. Assets & Liabilities
  const assetIdMap = new Map<string, string>();
  const newAssets: Asset[] = [];
  const updatedAssetsMap = new Map<string, Asset>();

  for (const srcAsset of sourceData.assets || []) {
    const existing =
      targetAssets.find((a) => a.id === srcAsset.id) ||
      targetAssets.find(
        (a) => norm(a.name) === norm(srcAsset.name) && a.type === srcAsset.type
      );
    if (existing) {
      assetIdMap.set(srcAsset.id, existing.id);
    } else {
      const newId = srcAsset.id;
      assetIdMap.set(srcAsset.id, newId);
      newAssets.push({
        ...srcAsset,
        id: newId,
        vaultId: targetVaultId,
        updatedAt: now,
      });
    }
  }

  const liabilityIdMap = new Map<string, string>();
  const newLiabilities: Liability[] = [];
  for (const srcLiab of sourceData.liabilities || []) {
    const existing =
      targetLiabilities.find((l) => l.id === srcLiab.id) ||
      targetLiabilities.find(
        (l) =>
          norm(l.name) === norm(srcLiab.name) &&
          norm(l.lender) === norm(srcLiab.lender)
      );
    if (existing) {
      liabilityIdMap.set(srcLiab.id, existing.id);
    } else {
      const newId = srcLiab.id;
      liabilityIdMap.set(srcLiab.id, newId);
      newLiabilities.push({
        ...srcLiab,
        id: newId,
        vaultId: targetVaultId,
        updatedAt: now,
      });
    }
  }

  // 4. Document Folders & Documents (pre-map IDs so Transactions/People/Goals can remap documentIds[])
  const docFolderIdMap = new Map<string, string>();
  const newDocumentFolders: DocumentFolder[] = [];
  for (const srcFolder of sourceData.documentFolders || []) {
    const existing =
      targetDocFolders.find((f) => f.id === srcFolder.id) ||
      targetDocFolders.find((f) => norm(f.name) === norm(srcFolder.name));
    if (existing) {
      docFolderIdMap.set(srcFolder.id, existing.id);
    } else {
      docFolderIdMap.set(srcFolder.id, srcFolder.id);
      newDocumentFolders.push({
        ...srcFolder,
        vaultId: targetVaultId,
        updatedAt: now,
      });
    }
  }

  const docIdMap = new Map<string, string>();
  for (const srcDoc of sourceData.documents || []) {
    docIdMap.set(srcDoc.id, srcDoc.id);
  }

  // 5. People Ledger & Settlements
  const peopleIdMap = new Map<string, string>();
  const settlementIdMap = new Map<string, string>();
  const newPeopleEntries: PeopleLedgerEntry[] = [];
  const updatedPeopleEntries: PeopleLedgerEntry[] = [];
  const addedPeopleForDelta: Array<{ accountId: string; date: string; delta: number }> = [];

  for (const srcPerson of sourceData.peopleLedger || []) {
    const existing = targetPeopleById.get(srcPerson.id);
    if (existing) {
      peopleIdMap.set(srcPerson.id, existing.id);
      const existingSettlementIds = new Set((existing.settlements || []).map((s) => s.id));
      const newSettlements: SettlementRecord[] = [];
      for (const s of srcPerson.settlements || []) {
        settlementIdMap.set(s.id, s.id);
        if (!existingSettlementIds.has(s.id)) {
          const mappedSetAcc = s.accountId ? accountIdMap.get(s.accountId) || s.accountId : undefined;
          newSettlements.push({ ...s, accountId: mappedSetAcc });
          if (mappedSetAcc) {
            const sDelta = existing.type === 'lent' ? s.amount : -s.amount;
            addedPeopleForDelta.push({ accountId: mappedSetAcc, date: s.date, delta: sDelta });
          }
        }
      }
      if (newSettlements.length > 0) {
        const mergedSettlements = [...(existing.settlements || []), ...newSettlements];
        const totalSettled = mergedSettlements.reduce((sum, s) => sum + s.amount, 0);
        const nextStatus =
          totalSettled >= existing.amount
            ? 'closed'
            : totalSettled > 0
            ? 'partially_settled'
            : 'open';
        updatedPeopleEntries.push({
          ...existing,
          settlements: mergedSettlements,
          status: nextStatus,
          updatedAt: now,
        });
      }
    } else {
      peopleIdMap.set(srcPerson.id, srcPerson.id);
      const mappedAcc = srcPerson.accountId
        ? accountIdMap.get(srcPerson.accountId) || srcPerson.accountId
        : undefined;
      const mappedAsset = srcPerson.linkedAssetId
        ? assetIdMap.get(srcPerson.linkedAssetId) || srcPerson.linkedAssetId
        : undefined;
      const mappedSettlements = (srcPerson.settlements || []).map((s) => {
        settlementIdMap.set(s.id, s.id);
        const mappedSetAcc = s.accountId ? accountIdMap.get(s.accountId) || s.accountId : undefined;
        return { ...s, accountId: mappedSetAcc };
      });
      newPeopleEntries.push({
        ...srcPerson,
        vaultId: targetVaultId,
        accountId: mappedAcc,
        linkedAssetId: mappedAsset,
        settlements: mappedSettlements,
        documentIds: srcPerson.documentIds?.map((id) => docIdMap.get(id) || id),
        updatedAt: now,
      });

      if (mappedAcc) {
        const entryDelta = srcPerson.type === 'lent' ? -srcPerson.amount : srcPerson.amount;
        addedPeopleForDelta.push({ accountId: mappedAcc, date: srcPerson.date, delta: entryDelta });
      }
      for (const s of mappedSettlements) {
        if (s.accountId) {
          const sDelta = srcPerson.type === 'lent' ? s.amount : -s.amount;
          addedPeopleForDelta.push({ accountId: s.accountId, date: s.date, delta: sDelta });
        }
      }
    }
  }

  // 6. Transactions (with 2-tier duplicate detection & full FK remapping)
  const targetFingerprints = new Map<string, Transaction>();
  for (const t of targetTransactions) {
    const fp = txFingerprint(t, t.accountId, t.toAccountId);
    if (!targetFingerprints.has(fp)) {
      targetFingerprints.set(fp, t);
    }
  }

  const txIdMap = new Map<string, string>();
  const newTransactions: Transaction[] = [];
  const likelyDuplicates: DuplicateTxPreviewItem[] = [];
  let txSkippedExact = 0;
  let txSkippedLikely = 0;

  for (const srcTx of sourceData.transactions || []) {
    const mappedAccId = accountIdMap.get(srcTx.accountId) || srcTx.accountId;
    const mappedToAccId = srcTx.toAccountId
      ? accountIdMap.get(srcTx.toAccountId) || srcTx.toAccountId
      : undefined;

    if (targetTxById.has(srcTx.id)) {
      txIdMap.set(srcTx.id, srcTx.id);
      txSkippedExact++;
      continue;
    }

    const fp = txFingerprint(srcTx, mappedAccId, mappedToAccId);
    const matchedTarget = targetFingerprints.get(fp);
    if (matchedTarget) {
      likelyDuplicates.push({
        sourceTx: srcTx,
        matchedTargetTx: matchedTarget,
        reason: 'content_match',
      });
      if (config.skipLikelyDuplicates) {
        txIdMap.set(srcTx.id, matchedTarget.id);
        txSkippedLikely++;
        continue;
      }
    }

    txIdMap.set(srcTx.id, srcTx.id);
    newTransactions.push({
      ...srcTx,
      vaultId: targetVaultId,
      accountId: mappedAccId,
      toAccountId: mappedToAccId,
      categoryId: srcTx.categoryId ? categoryIdMap.get(srcTx.categoryId) || srcTx.categoryId : undefined,
      subcategoryId: srcTx.subcategoryId
        ? categoryIdMap.get(srcTx.subcategoryId) || srcTx.subcategoryId
        : undefined,
      linkedAssetId: srcTx.linkedAssetId
        ? assetIdMap.get(srcTx.linkedAssetId) || srcTx.linkedAssetId
        : undefined,
      linkedLiabilityId: srcTx.linkedLiabilityId
        ? liabilityIdMap.get(srcTx.linkedLiabilityId) || srcTx.linkedLiabilityId
        : undefined,
      linkedPeopleEntryId: srcTx.linkedPeopleEntryId
        ? peopleIdMap.get(srcTx.linkedPeopleEntryId) || srcTx.linkedPeopleEntryId
        : undefined,
      linkedSettlementId: srcTx.linkedSettlementId
        ? settlementIdMap.get(srcTx.linkedSettlementId) || srcTx.linkedSettlementId
        : undefined,
      documentIds: srcTx.documentIds?.map((id) => docIdMap.get(id) || id),
      splits: srcTx.splits?.map((sp) => ({
        ...sp,
        categoryId: sp.categoryId ? categoryIdMap.get(sp.categoryId) || sp.categoryId : undefined,
        linkedAssetId: sp.linkedAssetId
          ? assetIdMap.get(sp.linkedAssetId) || sp.linkedAssetId
          : undefined,
        linkedLiabilityId: sp.linkedLiabilityId
          ? liabilityIdMap.get(sp.linkedLiabilityId) || sp.linkedLiabilityId
          : undefined,
      })),
      updatedAt: now,
    });
  }

  // Merge missing Asset tranches on matched existing assets (remapping tranche.transactionId)
  for (const srcAsset of sourceData.assets || []) {
    const mappedAssetId = assetIdMap.get(srcAsset.id);
    const existing = targetAssets.find((a) => a.id === mappedAssetId);
    if (existing && srcAsset.tranches && srcAsset.tranches.length > 0) {
      const existingTrancheIds = new Set((existing.tranches || []).map((t) => t.id));
      const netNewTranches = srcAsset.tranches
        .filter((tr) => !existingTrancheIds.has(tr.id))
        .map((tr) => ({
          ...tr,
          transactionId: tr.transactionId ? txIdMap.get(tr.transactionId) || tr.transactionId : undefined,
        }));
      if (netNewTranches.length > 0) {
        updatedAssetsMap.set(existing.id, {
          ...existing,
          tranches: [...(existing.tranches || []), ...netNewTranches],
          updatedAt: now,
        });
      }
    }
  }
  const updatedAssets = Array.from(updatedAssetsMap.values());

  // 7. Budgets, Goals, Plans, NoteFolders, Notes, Documents
  const existingBudgetKeys = new Set(
    targetBudgets.map((b) => `${b.categoryId}|${b.period}|${b.startDate || ''}|${b.endDate || ''}`)
  );
  const targetBudgetIds = new Set(targetBudgets.map((b) => b.id));
  const newBudgets: Budget[] = [];
  for (const srcBudget of sourceData.budgets || []) {
    const mappedCat = categoryIdMap.get(srcBudget.categoryId) || srcBudget.categoryId;
    const key = `${mappedCat}|${srcBudget.period}|${srcBudget.startDate || ''}|${srcBudget.endDate || ''}`;
    if (targetBudgetIds.has(srcBudget.id) || existingBudgetKeys.has(key)) continue;
    existingBudgetKeys.add(key);
    newBudgets.push({
      ...srcBudget,
      vaultId: targetVaultId,
      categoryId: mappedCat,
      updatedAt: now,
    });
  }

  const goalIdMap = new Map<string, string>();
  const newGoals: SavingsGoal[] = [];
  for (const srcGoal of sourceData.goals || []) {
    goalIdMap.set(srcGoal.id, srcGoal.id);
    if (targetGoalIds.has(srcGoal.id)) continue;
    newGoals.push({
      ...srcGoal,
      vaultId: targetVaultId,
      linkedAccountId: srcGoal.linkedAccountId
        ? accountIdMap.get(srcGoal.linkedAccountId) || srcGoal.linkedAccountId
        : undefined,
      documentIds: srcGoal.documentIds?.map((id) => docIdMap.get(id) || id),
      updatedAt: now,
    });
  }

  const newPlannedExpenses: PlannedExpense[] = [];
  for (const srcPlan of sourceData.plannedExpenses || []) {
    if (targetPlanIds.has(srcPlan.id)) continue;
    newPlannedExpenses.push({
      ...srcPlan,
      vaultId: targetVaultId,
      accountId: srcPlan.accountId ? accountIdMap.get(srcPlan.accountId) || srcPlan.accountId : null,
      categoryId: srcPlan.categoryId ? categoryIdMap.get(srcPlan.categoryId) || srcPlan.categoryId : null,
      linkedAssetId: srcPlan.linkedAssetId
        ? assetIdMap.get(srcPlan.linkedAssetId) || srcPlan.linkedAssetId
        : undefined,
      linkedLiabilityId: srcPlan.linkedLiabilityId
        ? liabilityIdMap.get(srcPlan.linkedLiabilityId) || srcPlan.linkedLiabilityId
        : undefined,
      linkedPeopleEntryId: srcPlan.linkedPeopleEntryId
        ? peopleIdMap.get(srcPlan.linkedPeopleEntryId) || srcPlan.linkedPeopleEntryId
        : undefined,
      linkedGoalId: srcPlan.linkedGoalId
        ? goalIdMap.get(srcPlan.linkedGoalId) || srcPlan.linkedGoalId
        : undefined,
      linkedDocumentId: srcPlan.linkedDocumentId
        ? docIdMap.get(srcPlan.linkedDocumentId) || srcPlan.linkedDocumentId
        : undefined,
      updatedAt: now,
    });
  }

  const noteFolderIdMap = new Map<string, string>();
  const newNoteFolders: NoteFolder[] = [];
  for (const srcFolder of sourceData.folders || []) {
    const existing =
      targetNoteFolders.find((f) => f.id === srcFolder.id) ||
      targetNoteFolders.find((f) => norm(f.name) === norm(srcFolder.name));
    if (existing) {
      noteFolderIdMap.set(srcFolder.id, existing.id);
    } else {
      noteFolderIdMap.set(srcFolder.id, srcFolder.id);
      newNoteFolders.push({
        ...srcFolder,
        vaultId: targetVaultId,
        updatedAt: now,
      });
    }
  }

  const noteIdMap = new Map<string, string>();
  const newNotes: VaultNote[] = [];
  for (const srcNote of sourceData.notes || []) {
    noteIdMap.set(srcNote.id, srcNote.id);
    if (targetNoteIds.has(srcNote.id)) continue;
    newNotes.push({
      ...srcNote,
      vaultId: targetVaultId,
      folderId: noteFolderIdMap.get(srcNote.folderId) || srcNote.folderId,
      updatedAt: now,
    });
  }

  const remapEntityId = (type: DocumentLink['entityType'], id: string): string => {
    switch (type) {
      case 'account':
        return accountIdMap.get(id) || id;
      case 'transaction':
        return txIdMap.get(id) || id;
      case 'asset':
        return assetIdMap.get(id) || id;
      case 'liability':
        return liabilityIdMap.get(id) || id;
      case 'goal':
        return goalIdMap.get(id) || id;
      case 'people':
        return peopleIdMap.get(id) || id;
      case 'note':
        return noteIdMap.get(id) || id;
      default:
        return id;
    }
  };

  const newDocuments: DocumentRecord[] = [];
  const newDocumentPayloads: DocumentPayload[] = [];
  for (const srcDoc of sourceData.documents || []) {
    if (targetDocIds.has(srcDoc.id)) continue;
    if (srcDoc.dataUrl) {
      newDocumentPayloads.push({
        id: `payload_${srcDoc.id}`,
        vaultId: targetVaultId,
        dataUrl: srcDoc.dataUrl,
        updatedAt: now,
      });
    }
    newDocuments.push({
      ...srcDoc,
      vaultId: targetVaultId,
      folderId: srcDoc.folderId ? docFolderIdMap.get(srcDoc.folderId) || srcDoc.folderId : undefined,
      linkedId: srcDoc.linkedId ? remapEntityId(srcDoc.linkedType, srcDoc.linkedId) : undefined,
      links: srcDoc.links?.map((l) => ({
        ...l,
        entityId: remapEntityId(l.entityType, l.entityId),
      })),
      dataUrl: undefined,
      updatedAt: now,
    });
  }

  // 8. Account Balance & Reconcile Invariant Math
  const deltaByAccount = new Map<string, number>();
  const txCountByAccount = new Map<string, number>();
  const earliestDateByAccount = new Map<string, string>();

  const recordAccountEvent = (accId: string, date: string, delta: number, countTx: boolean) => {
    deltaByAccount.set(accId, round2((deltaByAccount.get(accId) || 0) + delta));
    if (countTx) {
      txCountByAccount.set(accId, (txCountByAccount.get(accId) || 0) + 1);
    }
    const prevEarliest = earliestDateByAccount.get(accId);
    if (!prevEarliest || (date && date < prevEarliest)) {
      earliestDateByAccount.set(accId, date);
    }
  };

  for (const tx of newTransactions) {
    const amt = round2(Math.abs(Number(tx.amount) || 0));
    if (tx.type === 'expense') {
      if (!tx.paidByContactName && !tx.paidByContactId) {
        recordAccountEvent(tx.accountId, tx.date, -amt, true);
      } else {
        txCountByAccount.set(tx.accountId, (txCountByAccount.get(tx.accountId) || 0) + 1);
      }
    } else if (tx.type === 'income') {
      recordAccountEvent(tx.accountId, tx.date, amt, true);
    } else if (tx.type === 'transfer') {
      recordAccountEvent(tx.accountId, tx.date, -amt, true);
      if (tx.toAccountId) {
        recordAccountEvent(tx.toAccountId, tx.date, amt, true);
      }
    }
  }

  for (const pDelta of addedPeopleForDelta) {
    recordAccountEvent(pDelta.accountId, pDelta.date, pDelta.delta, false);
  }

  const updatedAccounts: Account[] = [];
  const accountPreviews: AccountMergePreview[] = [];

  for (const targetAccId of mergedTargetAccountIds) {
    const targetAcc = targetAccById.get(targetAccId);
    if (!targetAcc) continue;
    const addedDelta = deltaByAccount.get(targetAccId) || 0;
    const txAdded = txCountByAccount.get(targetAccId) || 0;
    const earliestNewDate = earliestDateByAccount.get(targetAccId);
    const nextBaseline =
      earliestNewDate && (!targetAcc.balanceAsOfDate || earliestNewDate < targetAcc.balanceAsOfDate)
        ? earliestNewDate
        : targetAcc.balanceAsOfDate;

    const mappedSources = (sourceData.accounts || []).filter(
      (s) => (config.accountMapping[s.id] || CREATE_NEW_TARGET) === targetAccId
    );
    const currencyMismatch = mappedSources.some((s) => s.currency !== targetAcc.currency);

    const beforeBalance = targetAcc.balance;
    const afterBalance = config.adjustBalancesForMergedEntries
      ? round2(beforeBalance + addedDelta)
      : beforeBalance;

    const nextInitial =
      !config.adjustBalancesForMergedEntries && targetAcc.initialBalance !== undefined
        ? round2(targetAcc.initialBalance - addedDelta)
        : targetAcc.initialBalance;

    updatedAccounts.push({
      ...targetAcc,
      balance: afterBalance,
      initialBalance: nextInitial,
      balanceAsOfDate: nextBaseline,
      updatedAt: now,
    });

    accountPreviews.push({
      targetAccountId: targetAcc.id,
      name: targetAcc.name,
      isNew: false,
      currency: targetAcc.currency,
      beforeBalance,
      addedDelta,
      afterBalance,
      txAdded,
      currencyMismatch,
    });
  }

  for (const createdAcc of newAccounts) {
    const txAdded = txCountByAccount.get(createdAcc.id) || 0;
    accountPreviews.push({
      targetAccountId: createdAcc.id,
      name: createdAcc.name,
      isNew: true,
      currency: createdAcc.currency,
      beforeBalance: 0,
      addedDelta: createdAcc.balance,
      afterBalance: createdAcc.balance,
      txAdded,
      currencyMismatch: false,
    });
  }

  const updatedHouseholdPrefs =
    config.importHouseholdPrefs && sourceData.householdPrefs && !targetData.householdPrefs
      ? {
          ...sourceData.householdPrefs,
          id: `household_prefs_${targetVaultId}`,
          vaultId: targetVaultId,
          updatedAt: now,
        }
      : undefined;

  const newSplitGroups: SplitGroup[] = [];
  for (const srcGroup of sourceData.splitGroups || []) {
    if (targetSplitGroupIds.has(srcGroup.id)) continue;
    newSplitGroups.push({
      ...srcGroup,
      vaultId: targetVaultId,
      settlements: (srcGroup.settlements || []).map((st) => ({
        ...st,
        accountId: st.accountId ? accountIdMap.get(st.accountId) || st.accountId : undefined,
        linkedTxId: st.linkedTxId ? txIdMap.get(st.linkedTxId) || st.linkedTxId : undefined,
      })),
      updatedAt: now,
    });
  }

  return {
    newAccounts,
    updatedAccounts,
    newCategories,
    newAssets,
    updatedAssets,
    newLiabilities,
    newDocumentFolders,
    newDocuments,
    newDocumentPayloads,
    newPeopleEntries,
    updatedPeopleEntries,
    newTransactions,
    newBudgets,
    newGoals,
    newPlannedExpenses,
    newSplitGroups,
    newNoteFolders,
    newNotes,
    updatedHouseholdPrefs,
    accountPreviews,
    likelyDuplicates,
    stats: {
      accountsCreated: newAccounts.length,
      accountsMerged: mergedTargetAccountIds.size,
      categoriesCreated: newCategories.length,
      txAdded: newTransactions.length,
      txSkippedExact,
      txSkippedLikely,
      assetsAdded: newAssets.length,
      liabilitiesAdded: newLiabilities.length,
      peopleAdded: newPeopleEntries.length,
      budgetsAdded: newBudgets.length,
      goalsAdded: newGoals.length,
      plansAdded: newPlannedExpenses.length,
      notesAdded: newNotes.length,
      docsAdded: newDocuments.length,
    },
  };
}
