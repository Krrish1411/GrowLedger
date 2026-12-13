import { describe, it, expect } from 'vitest';
import type { Account, Category, Transaction } from '../../types';
import {
  buildHouseholdCashAccountInput,
  filterTodayHouseholdTx,
  findGroceriesCategoryId,
  findHouseholdCashAccount,
  reconcileSpend,
} from '../householdCash';

const mkAccount = (overrides: Partial<Account> = {}): Account => ({
  id: 'acc-1',
  vaultId: 'v1',
  name: 'Cash',
  type: 'cash',
  currency: 'INR',
  balance: 0,
  isVisibleOnDashboard: true,
  tag: 'personal',
  updatedAt: '2026-12-12T00:00:00Z',
  ...overrides,
});

const mkCategory = (overrides: Partial<Category> = {}): Category => ({
  id: 'cat-1',
  vaultId: 'v1',
  name: 'Groceries',
  type: 'expense',
  icon: 'ShoppingCart',
  isEssential: true,
  updatedAt: '2026-12-12T00:00:00Z',
  ...overrides,
});

describe('householdCash domain helpers', () => {
  it('reconcileSpend computes spent when counted balance is lower (3000 -> 1840 => spent 1160)', () => {
    expect(reconcileSpend(3000, 1840)).toEqual({ kind: 'spent', amount: 1160 });
  });

  it('reconcileSpend returns kind added when counted balance is higher than expected', () => {
    expect(reconcileSpend(1500, 1850.5)).toEqual({ kind: 'added', amount: 350.5 });
  });

  it('reconcileSpend returns equal and 0 when counted matches expected', () => {
    expect(reconcileSpend(2000, 2000)).toEqual({ kind: 'equal', amount: 0 });
  });

  it('reconcileSpend rejects negative counted balance', () => {
    expect(reconcileSpend(500, -10)).toEqual({ kind: 'invalid', amount: 0 });
  });

  it('findHouseholdCashAccount returns the first cash + household account', () => {
    const personalCash = mkAccount({ id: 'p-cash', type: 'cash', tag: 'personal' });
    const householdBank = mkAccount({ id: 'h-bank', type: 'bank', tag: 'household' });
    const householdCash = mkAccount({
      id: 'h-cash',
      name: 'Ghar ka Cash',
      type: 'cash',
      tag: 'household',
    });

    expect(findHouseholdCashAccount([personalCash, householdBank])).toBeUndefined();
    expect(findHouseholdCashAccount([personalCash, householdBank, householdCash])?.id).toBe(
      'h-cash'
    );
  });

  it('buildHouseholdCashAccountInput builds expected Household Cash defaults', () => {
    expect(buildHouseholdCashAccountInput('INR')).toEqual({
      name: 'Household Cash',
      type: 'cash',
      tag: 'household',
      currency: 'INR',
      balance: 0,
      isVisibleOnDashboard: true,
    });
  });

  it('findGroceriesCategoryId matches visible expense grocery categories only', () => {
    const hiddenGrocery = mkCategory({ id: 'c-hidden', name: 'Groceries', hidden: true });
    const incomeGrocery = mkCategory({ id: 'c-inc', name: 'Groceries Refund', type: 'income' });
    const foodGrocery = mkCategory({ id: 'c-food', name: 'Food & Groceries' });

    expect(findGroceriesCategoryId([hiddenGrocery, incomeGrocery])).toBeUndefined();
    expect(findGroceriesCategoryId([hiddenGrocery, incomeGrocery, foodGrocery])).toBe('c-food');
  });

  it('filterTodayHouseholdTx returns only transactions for accountId on todayISO, newest first', () => {
    const mkTx = (overrides: Partial<Transaction>): Transaction => ({
      id: 't-1',
      vaultId: 'v1',
      date: '2026-12-13',
      amount: 100,
      type: 'expense',
      currency: 'INR',
      accountId: 'h-cash',
      updatedAt: '2026-12-13T09:00:00Z',
      ...overrides,
    });
    const list = [
      mkTx({ id: 't-old', date: '2026-12-12' }),
      mkTx({ id: 't-other', accountId: 'bank-1' }),
      mkTx({ id: 't-1', updatedAt: '2026-12-13T08:00:00Z' }),
      mkTx({ id: 't-transfer-in', accountId: 'bank-1', toAccountId: 'h-cash', type: 'transfer', updatedAt: '2026-12-13T11:00:00Z' }),
    ];

    const filtered = filterTodayHouseholdTx(list, 'h-cash', '2026-12-13');
    expect(filtered.map((t) => t.id)).toEqual(['t-transfer-in', 't-1']);
  });
});
