import test from 'node:test';
import assert from 'node:assert/strict';
import type { Account, PeopleLedgerEntry, Transaction } from '../../types';
import {
  applyAccountOrder,
  buildAccountDeletionPlan,
  clampRetentionCount,
  getAccountDeleteImpact,
  sortAccountsByOrder,
} from '../accountLifecycle';
import { computeMoneySummary } from '../moneyEngine';

const NOW = '2026-12-01T00:00:00.000Z';

function makeAccount(id: string, name: string, balance: number, displayOrder?: number): Account {
  return {
    id,
    vaultId: 'v1',
    name,
    type: 'bank',
    currency: 'INR',
    balance,
    isVisibleOnDashboard: true,
    tag: 'personal',
    displayOrder,
    updatedAt: NOW,
  };
}

test('sortAccountsByOrder & applyAccountOrder preserve deterministic custom order', () => {
  const a1 = makeAccount('a1', 'HDFC', 1000, 2);
  const a2 = makeAccount('a2', 'Cash', 500, 0);
  const a3 = makeAccount('a3', 'SBI', 2000); // undefined order goes last

  const sorted = sortAccountsByOrder([a1, a2, a3]);
  assert.deepEqual(
    sorted.map((a) => a.id),
    ['a2', 'a1', 'a3']
  );

  const reordered = applyAccountOrder([a1, a2, a3], ['a3', 'a1', 'a2'], NOW);
  assert.deepEqual(
    reordered.map((a) => a.id),
    ['a3', 'a1', 'a2']
  );
  assert.deepEqual(
    reordered.map((a) => a.displayOrder),
    [0, 1, 2]
  );
});

test('buildAccountDeletionPlan handles preserve, 1-click move, and delete_all safely', () => {
  const accOld = makeAccount('old', 'Old Bank', 5000, 0);
  const accNew = makeAccount('new', 'New Bank', 1000, 1);

  const txs: Transaction[] = [
    {
      id: 't1',
      vaultId: 'v1',
      date: '2026-12-01',
      amount: 5000,
      type: 'income',
      currency: 'INR',
      accountId: 'old',
      updatedAt: NOW,
    },
    {
      id: 't2',
      vaultId: 'v1',
      date: '2026-12-01',
      amount: 200,
      type: 'expense',
      currency: 'INR',
      accountId: 'new',
      updatedAt: NOW,
    },
  ];

  const people: PeopleLedgerEntry[] = [
    {
      id: 'p1',
      vaultId: 'v1',
      contactName: 'Amit',
      type: 'holding',
      amount: 1000,
      currency: 'INR',
      date: '2026-12-01',
      status: 'open',
      accountId: 'old',
      settlements: [{ id: 's1', date: '2026-12-01', amount: 100, accountId: 'old' }],
      updatedAt: NOW,
    },
  ];

  const impact = getAccountDeleteImpact('old', txs, people);
  assert.equal(impact.transactionCount, 1);
  assert.equal(impact.peopleCount, 1);
  assert.equal(impact.settlementCount, 1);
  assert.equal(impact.totalLinkedCount, 3);

  // Preserve mode keeps transactions/people untouched and removes account
  const preservePlan = buildAccountDeletionPlan('old', [accOld, accNew], txs, people, { mode: 'preserve' }, NOW);
  assert.equal(preservePlan.remainingAccounts.length, 1);
  assert.equal(preservePlan.nextTransactions.length, 2);
  assert.equal(preservePlan.nextTransactions[0].accountId, 'old');

  // 1-click move transfers balance + transactions + people links to target account
  const movePlan = buildAccountDeletionPlan(
    'old',
    [accOld, accNew],
    txs,
    people,
    { mode: 'move', targetAccountId: 'new' },
    NOW
  );
  assert.equal(movePlan.remainingAccounts.length, 1);
  assert.equal(movePlan.remainingAccounts[0].balance, 6000);
  assert.equal(movePlan.nextTransactions[0].accountId, 'new');
  assert.equal(movePlan.nextPeopleLedger[0].accountId, 'new');
  assert.equal(movePlan.nextPeopleLedger[0].settlements[0].accountId, 'new');

  // Delete all deletes linked transactions and clears dead accountId refs on people
  const deleteAllPlan = buildAccountDeletionPlan('old', [accOld, accNew], txs, people, { mode: 'delete_all' }, NOW);
  assert.deepEqual(deleteAllPlan.deletedTransactionIds, ['t1']);
  assert.equal(deleteAllPlan.nextTransactions.length, 1);
  assert.equal(deleteAllPlan.nextPeopleLedger[0].accountId, undefined);
  assert.equal(deleteAllPlan.nextPeopleLedger[0].settlements[0].accountId, undefined);
});

test('moneyEngine exposes pureDebtTotal separately from holding entries (no ₹10K double count)', () => {
  const summary = computeMoneySummary({
    accounts: [makeAccount('bank', 'HDFC', 10000, 0)],
    transactions: [],
    peopleLedger: [
      {
        id: 'hold1',
        vaultId: 'v1',
        contactName: 'Uncle',
        type: 'holding',
        amount: 10000,
        currency: 'INR',
        date: '2026-12-01',
        status: 'open',
        accountId: 'bank',
        settlements: [],
        updatedAt: NOW,
      },
    ],
    budgets: [],
  });

  assert.equal(summary.totalAssets, 10000);
  assert.equal(summary.reservedTotal, 10000);
  assert.equal(summary.pureDebtTotal, 0);
  assert.equal(summary.netWorth, 0);
});

test('clampRetentionCount enforces 5..30 bounds with default 10', () => {
  assert.equal(clampRetentionCount(null), 10);
  assert.equal(clampRetentionCount('2'), 5);
  assert.equal(clampRetentionCount(50), 30);
  assert.equal(clampRetentionCount(15), 15);
});
