import type { Account, PeopleLedgerEntry, Transaction } from '../types';
import { round2 } from './fx';

export const AUTO_BACKUP_MAX_FILES_KEY = 'growledger_auto_backup_max_files';
export const DEFAULT_AUTO_BACKUP_LIMIT = 10;
export const MIN_AUTO_BACKUP_LIMIT = 5;
export const MAX_AUTO_BACKUP_LIMIT = 30;

export function clampRetentionCount(
  raw: unknown,
  min: number = MIN_AUTO_BACKUP_LIMIT,
  max: number = MAX_AUTO_BACKUP_LIMIT,
  fallback: number = DEFAULT_AUTO_BACKUP_LIMIT
): number {
  const num = typeof raw === 'string' ? parseInt(raw, 10) : typeof raw === 'number' ? Math.round(raw) : NaN;
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

export function getStoredAutoBackupLimit(): number {
  if (typeof localStorage === 'undefined') return DEFAULT_AUTO_BACKUP_LIMIT;
  try {
    return clampRetentionCount(localStorage.getItem(AUTO_BACKUP_MAX_FILES_KEY));
  } catch {
    return DEFAULT_AUTO_BACKUP_LIMIT;
  }
}

export function setStoredAutoBackupLimit(limit: number): number {
  const clamped = clampRetentionCount(limit);
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(AUTO_BACKUP_MAX_FILES_KEY, String(clamped));
    } catch {
      // ignore storage quota errors
    }
  }
  return clamped;
}

/**
 * Deterministic sorting of accounts by `displayOrder`, preserving insertion order
 * when `displayOrder` is undefined or equal.
 */
export function sortAccountsByOrder(accounts: Account[]): Account[] {
  return accounts
    .map((acc, index) => ({ acc, index }))
    .sort((a, b) => {
      const orderA = typeof a.acc.displayOrder === 'number' ? a.acc.displayOrder : Number.MAX_SAFE_INTEGER;
      const orderB = typeof b.acc.displayOrder === 'number' ? b.acc.displayOrder : Number.MAX_SAFE_INTEGER;
      if (orderA !== orderB) return orderA - orderB;
      return a.index - b.index;
    })
    .map((item) => item.acc);
}

/**
 * Assigns normalized sequential `displayOrder` values matching `orderedIds`.
 * Any accounts not in `orderedIds` are appended in their existing relative order.
 */
export function applyAccountOrder(accounts: Account[], orderedIds: string[], nowISO: string = new Date().toISOString()): Account[] {
  const orderMap = new Map<string, number>();
  orderedIds.forEach((id, idx) => {
    if (!orderMap.has(id)) orderMap.set(id, idx);
  });

  const sortedExisting = sortAccountsByOrder(accounts);
  let tailIdx = orderMap.size;
  const normalized = sortedExisting.map((acc) => {
    const pos = orderMap.has(acc.id) ? orderMap.get(acc.id)! : tailIdx++;
    return {
      ...acc,
      displayOrder: pos,
      updatedAt: acc.displayOrder === pos ? acc.updatedAt : nowISO,
    };
  });

  return sortAccountsByOrder(normalized);
}

export interface AccountDeleteImpact {
  transactionCount: number;
  peopleCount: number;
  settlementCount: number;
  totalLinkedCount: number;
}

export function getAccountDeleteImpact(
  accountId: string,
  transactions: Transaction[],
  peopleLedger: PeopleLedgerEntry[]
): AccountDeleteImpact {
  const transactionCount = transactions.filter(
    (t) => t.accountId === accountId || t.toAccountId === accountId
  ).length;
  const peopleCount = peopleLedger.filter((p) => p.accountId === accountId).length;
  let settlementCount = 0;
  for (const p of peopleLedger) {
    for (const s of p.settlements || []) {
      if (s.accountId === accountId) settlementCount += 1;
    }
  }
  return {
    transactionCount,
    peopleCount,
    settlementCount,
    totalLinkedCount: transactionCount + peopleCount + settlementCount,
  };
}

export type AccountDeleteStrategy =
  | { mode: 'preserve' }
  | { mode: 'move'; targetAccountId: string }
  | { mode: 'delete_all' };

export interface AccountDeletePlanResult {
  remainingAccounts: Account[];
  dirtyAccounts: Account[];
  nextTransactions: Transaction[];
  dirtyTransactions: Transaction[];
  deletedTransactionIds: string[];
  nextPeopleLedger: PeopleLedgerEntry[];
  dirtyPeople: PeopleLedgerEntry[];
}

/**
 * Pure planner for deleting an account with explicit handling of linked transactions and people entries:
 * - `preserve` (default): removes account only; keeps historical transactions/people entries intact
 * - `move`: reassigns all transactions (`accountId` / `toAccountId`), `peopleLedger[].accountId`, and `settlements[].accountId`
 *   to `targetAccountId` and transfers net transaction cashflow/balance cleanly onto the target account
 * - `delete_all`: removes the account and deletes transactions whose primary/destination account was `accountId`
 */
export function buildAccountDeletionPlan(
  accountId: string,
  accounts: Account[],
  transactions: Transaction[],
  peopleLedger: PeopleLedgerEntry[],
  strategy: AccountDeleteStrategy,
  nowISO: string = new Date().toISOString()
): AccountDeletePlanResult {
  const deletedAccount = accounts.find((a) => a.id === accountId);
  const remainingRaw = accounts.filter((a) => a.id !== accountId);

  if (strategy.mode === 'preserve') {
    const remainingAccounts = applyAccountOrder(
      remainingRaw,
      remainingRaw.map((a) => a.id),
      nowISO
    );
    return {
      remainingAccounts,
      dirtyAccounts: remainingAccounts.filter((a, idx) => a.displayOrder !== remainingRaw[idx]?.displayOrder),
      nextTransactions: transactions,
      dirtyTransactions: [],
      deletedTransactionIds: [],
      nextPeopleLedger: peopleLedger,
      dirtyPeople: [],
    };
  }

  if (strategy.mode === 'delete_all') {
    const deletedTxIds: string[] = [];
    const nextTransactions: Transaction[] = [];
    for (const t of transactions) {
      if (t.accountId === accountId || t.toAccountId === accountId) {
        deletedTxIds.push(t.id);
      } else {
        nextTransactions.push(t);
      }
    }

    const dirtyPeople: PeopleLedgerEntry[] = [];
    const nextPeopleLedger = peopleLedger.map((p) => {
      let changed = false;
      const nextSettlements = (p.settlements || []).map((s) => {
        if (s.accountId === accountId) {
          changed = true;
          return { ...s, accountId: undefined };
        }
        return s;
      });
      const nextAccountId = p.accountId === accountId ? undefined : p.accountId;
      if (p.accountId === accountId) changed = true;
      if (!changed) return p;
      const updated = { ...p, accountId: nextAccountId, settlements: nextSettlements, updatedAt: nowISO };
      dirtyPeople.push(updated);
      return updated;
    });

    const remainingAccounts = applyAccountOrder(
      remainingRaw,
      remainingRaw.map((a) => a.id),
      nowISO
    );
    return {
      remainingAccounts,
      dirtyAccounts: [],
      nextTransactions,
      dirtyTransactions: [],
      deletedTransactionIds: deletedTxIds,
      nextPeopleLedger,
      dirtyPeople,
    };
  }

  // strategy.mode === 'move'
  const targetId = strategy.targetAccountId;
  const dirtyTransactions: Transaction[] = [];
  let netDeltaForTarget = 0;

  const nextTransactions = transactions.map((t) => {
    const matchesFrom = t.accountId === accountId;
    const matchesTo = t.toAccountId === accountId;
    if (!matchesFrom && !matchesTo) return t;

    const updated: Transaction = {
      ...t,
      accountId: matchesFrom ? targetId : t.accountId,
      toAccountId: matchesTo ? targetId : t.toAccountId,
      updatedAt: nowISO,
    };
    dirtyTransactions.push(updated);

    // Accumulate net balance effect of transactions originally recorded on `accountId`
    if (matchesFrom) {
      if (t.type === 'expense' && !t.paidByContactName && !t.paidByContactId) {
        netDeltaForTarget -= t.amount;
      } else if (t.type === 'income') {
        netDeltaForTarget += t.amount;
      } else if (t.type === 'transfer' && !matchesTo) {
        netDeltaForTarget -= t.amount;
      }
    }
    if (matchesTo && t.type === 'transfer' && !matchesFrom) {
      netDeltaForTarget += t.amount;
    }

    return updated;
  });

  const dirtyPeople: PeopleLedgerEntry[] = [];
  const nextPeopleLedger = peopleLedger.map((p) => {
    let changed = false;
    const nextSettlements = (p.settlements || []).map((s) => {
      if (s.accountId === accountId) {
        changed = true;
        return { ...s, accountId: targetId };
      }
      return s;
    });
    const nextAccountId = p.accountId === accountId ? targetId : p.accountId;
    if (p.accountId === accountId) changed = true;
    if (!changed) return p;
    const updated = { ...p, accountId: nextAccountId, settlements: nextSettlements, updatedAt: nowISO };
    dirtyPeople.push(updated);
    return updated;
  });

  const targetAccount = remainingRaw.find((a) => a.id === targetId);
  const dirtyAccounts: Account[] = [];
  const updatedAccountsRaw = remainingRaw.map((a) => {
    if (a.id !== targetId) return a;
    // Also carry over any un-logged initial balance from deletedAccount if target started at 0 and deletedAccount had positive/negative balance delta beyond txs
    const extraBalance = deletedAccount ? round2(deletedAccount.balance) : round2(netDeltaForTarget);
    const updatedTarget: Account = {
      ...a,
      balance: round2(a.balance + extraBalance),
      updatedAt: nowISO,
    };
    dirtyAccounts.push(updatedTarget);
    return updatedTarget;
  });

  if (!targetAccount) {
    // Fallback shouldn't happen when caller ensures target exists
    const remainingAccounts = applyAccountOrder(remainingRaw, remainingRaw.map((a) => a.id), nowISO);
    return {
      remainingAccounts,
      dirtyAccounts: [],
      nextTransactions,
      dirtyTransactions,
      deletedTransactionIds: [],
      nextPeopleLedger,
      dirtyPeople,
    };
  }

  const remainingAccounts = applyAccountOrder(
    updatedAccountsRaw,
    updatedAccountsRaw.map((a) => a.id),
    nowISO
  );

  return {
    remainingAccounts,
    dirtyAccounts,
    nextTransactions,
    dirtyTransactions,
    deletedTransactionIds: [],
    nextPeopleLedger,
    dirtyPeople,
  };
}
