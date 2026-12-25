import type { Account, Category, Transaction } from '../../types';
import { applyAddTransaction, applyDeleteTransaction, type LedgerMutationResult, type LedgerState } from '../../domain/ledger';
import { round2 } from '../../domain/fx';

export interface LedgerBalanceSnapshot {
  accounts: Account[];
  transactions: Transaction[];
  categories: Category[];
}

export function sortAccountsByOrder(accounts: Account[]): Account[] {
  return [...accounts].sort((a, b) => {
    const orderA = a.displayOrder ?? Number.MAX_SAFE_INTEGER;
    const orderB = b.displayOrder ?? Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) return orderA - orderB;
    return a.name.localeCompare(b.name);
  });
}

export function computeTransactionBalancePatch(
  accounts: Account[],
  tx: Transaction,
  mode: 'add' | 'delete',
  idFactory: () => string = () => tx.id
): Account[] {
  const emptyState: LedgerState = {
    accounts,
    transactions: mode === 'delete' ? [tx] : [],
    assets: [],
    liabilities: [],
    peopleLedger: [],
  };
  const result: LedgerMutationResult =
    mode === 'add'
      ? applyAddTransaction(emptyState, tx, idFactory)
      : applyDeleteTransaction(emptyState, tx.id);
  return result.dirtyAccounts.map((acc) => ({ ...acc, balance: round2(acc.balance) }));
}
