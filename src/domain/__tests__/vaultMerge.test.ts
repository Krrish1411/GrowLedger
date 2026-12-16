import { describe, it, expect } from 'vitest';
import {
  CREATE_NEW_TARGET,
  buildVaultMergePlan,
  suggestAccountMappings,
  suggestCategoryMappings,
} from '../vaultMerge';
import type { VaultData } from '../../types';

const now = '2026-12-16T10:00:00.000Z';

function makeBaseTargetData(): VaultData {
  return {
    accounts: [
      {
        id: 't-cash',
        vaultId: 'v-target',
        name: 'Ghar ka Cash',
        type: 'cash',
        currency: 'INR',
        balance: 5000,
        initialBalance: 5000,
        balanceAsOfDate: '2026-12-01',
        isVisibleOnDashboard: true,
        tag: 'household',
        updatedAt: now,
      },
      {
        id: 't-bank',
        vaultId: 'v-target',
        name: 'HDFC Bank',
        type: 'bank',
        currency: 'INR',
        balance: 20000,
        initialBalance: 20000,
        balanceAsOfDate: '2026-12-01',
        isVisibleOnDashboard: true,
        tag: 'personal',
        updatedAt: now,
      },
    ],
    categories: [
      {
        id: 't-cat-groc',
        vaultId: 'v-target',
        name: 'Groceries',
        type: 'expense',
        icon: 'ShoppingCart',
        isEssential: true,
        updatedAt: now,
      },
    ],
    transactions: [
      {
        id: 'tx-existing-1',
        vaultId: 'v-target',
        date: '2026-12-05',
        amount: 300,
        type: 'expense',
        currency: 'INR',
        accountId: 't-cash',
        categoryId: 't-cat-groc',
        note: 'Milk and bread',
        updatedAt: now,
      },
    ],
    peopleLedger: [],
    budgets: [],
    goals: [],
    assets: [],
    liabilities: [],
    documents: [],
    plannedExpenses: [],
  };
}

describe('vaultMerge planner', () => {
  it('suggests name_type, name_only, and new account mappings', () => {
    const target = makeBaseTargetData();
    const sourceAccounts = [
      { ...target.accounts[1], id: 's-hdfc', vaultId: 'v-src' }, // same name+type
      { ...target.accounts[0], id: 's-wallet', name: 'Ghar ka Cash', type: 'wallet' as const, vaultId: 'v-src' },
      { ...target.accounts[0], id: 's-sbi', name: 'SBI Savings', type: 'bank' as const, vaultId: 'v-src' },
    ];
    const suggestions = suggestAccountMappings(sourceAccounts, target.accounts, []);
    expect(suggestions[0].suggestedTargetId).toBe('t-bank');
    expect(suggestions[0].confidence).toBe('name_type');
    expect(suggestions[1].suggestedTargetId).toBe('t-cash');
    expect(suggestions[1].confidence).toBe('name_only');
    expect(suggestions[2].suggestedTargetId).toBe(CREATE_NEW_TARGET);
    expect(suggestions[2].confidence).toBe('new');
  });

  it('remaps manual account/category choices, transfers, splits, people settlements, and skips duplicates cleanly', () => {
    const targetData = makeBaseTargetData();
    const sourceData: VaultData = {
      accounts: [
        {
          id: 's-drawer',
          vaultId: 'v-src',
          name: 'Cash Drawer',
          type: 'cash',
          currency: 'INR',
          balance: 1500,
          initialBalance: 1500,
          balanceAsOfDate: '2026-11-15',
          isVisibleOnDashboard: true,
          tag: 'household',
          updatedAt: now,
        },
        {
          id: 's-icici',
          vaultId: 'v-src',
          name: 'ICICI Savings',
          type: 'bank',
          currency: 'INR',
          balance: 10000,
          initialBalance: 10000,
          balanceAsOfDate: '2026-11-15',
          isVisibleOnDashboard: true,
          tag: 'personal',
          updatedAt: now,
        },
      ],
      categories: [
        {
          id: 's-kirana',
          vaultId: 'v-src',
          name: 'Kirana',
          type: 'expense',
          icon: 'ShoppingBag',
          isEssential: true,
          updatedAt: now,
        },
      ],
      transactions: [
        // Exact ID duplicate
        {
          id: 'tx-existing-1',
          vaultId: 'v-src',
          date: '2026-12-05',
          amount: 300,
          type: 'expense',
          currency: 'INR',
          accountId: 's-drawer',
          categoryId: 's-kirana',
          note: 'Milk and bread',
          updatedAt: now,
        },
        // Content-match duplicate with different ID
        {
          id: 'tx-dup-content',
          vaultId: 'v-src',
          date: '2026-12-05',
          amount: 300,
          type: 'expense',
          currency: 'INR',
          accountId: 's-drawer',
          categoryId: 's-kirana',
          note: 'milk and bread',
          updatedAt: now,
        },
        // New expense in November (earlier than target balanceAsOfDate 2026-12-01)
        {
          id: 'tx-new-exp',
          vaultId: 'v-src',
          date: '2026-11-20',
          amount: 400,
          type: 'expense',
          currency: 'INR',
          accountId: 's-drawer',
          categoryId: 's-kirana',
          splits: [{ id: 'sp-1', amount: 400, categoryId: 's-kirana' }],
          note: 'Sabzi',
          updatedAt: now,
        },
        // Transfer from new ICICI account into mapped Ghar ka Cash
        {
          id: 'tx-new-transfer',
          vaultId: 'v-src',
          date: '2026-12-10',
          amount: 1000,
          type: 'transfer',
          currency: 'INR',
          accountId: 's-icici',
          toAccountId: 's-drawer',
          note: 'ATM withdrawal',
          updatedAt: now,
        },
        // Third-party paid expense should NOT reduce Ghar ka Cash balance
        {
          id: 'tx-paid-by-other',
          vaultId: 'v-src',
          date: '2026-12-11',
          amount: 250,
          type: 'expense',
          currency: 'INR',
          accountId: 's-drawer',
          paidByContactName: 'Ravi',
          note: 'Lunch',
          updatedAt: now,
        },
      ],
      peopleLedger: [
        {
          id: 'p-1',
          vaultId: 'v-src',
          contactName: 'Amit',
          accountId: 's-drawer',
          type: 'lent',
          amount: 500,
          currency: 'INR',
          date: '2026-12-12',
          status: 'partially_settled',
          settlements: [
            { id: 'set-1', date: '2026-12-13', amount: 200, accountId: 's-drawer' },
          ],
          updatedAt: now,
        },
      ],
      budgets: [],
      goals: [],
      assets: [],
      liabilities: [],
      documents: [
        {
          id: 'doc-1',
          vaultId: 'v-src',
          name: 'bill.png',
          fileType: 'image/png',
          fileSize: 120,
          dataUrl: 'data:image/png;base64,AAA',
          linkedType: 'transaction',
          linkedId: 'tx-new-exp',
          createdAt: now,
          updatedAt: now,
        },
      ],
      plannedExpenses: [],
    };

    const catSuggs = suggestCategoryMappings(sourceData.categories, targetData.categories);
    expect(catSuggs[0].suggestedTargetId).toBe(CREATE_NEW_TARGET);

    const plan = buildVaultMergePlan({
      targetVaultId: 'v-target',
      targetData,
      sourceData,
      config: {
        // User manually maps "Cash Drawer" -> "Ghar ka Cash", leaves ICICI as new, maps Kirana -> Groceries
        accountMapping: {
          's-drawer': 't-cash',
          's-icici': CREATE_NEW_TARGET,
        },
        categoryMapping: {
          's-kirana': 't-cat-groc',
        },
        skipLikelyDuplicates: true,
        adjustBalancesForMergedEntries: true,
      },
      nowIso: now,
    });

    expect(plan.stats.txSkippedExact).toBe(1);
    expect(plan.stats.txSkippedLikely).toBe(1);
    expect(plan.stats.txAdded).toBe(3);
    expect(plan.stats.accountsCreated).toBe(1);
    expect(plan.stats.accountsMerged).toBe(1);
    expect(plan.stats.categoriesCreated).toBe(0);

    // Check transfer remapping
    const transfer = plan.newTransactions.find((t) => t.id === 'tx-new-transfer')!;
    expect(transfer.accountId).toBe('s-icici');
    expect(transfer.toAccountId).toBe('t-cash');

    // Check split remapping
    const exp = plan.newTransactions.find((t) => t.id === 'tx-new-exp')!;
    expect(exp.categoryId).toBe('t-cat-groc');
    expect(exp.splits?.[0].categoryId).toBe('t-cat-groc');

    // Check Ghar ka Cash updated balance: 5000 - 400 (exp) + 1000 (transfer in) - 500 (lent) + 200 (settlement) = 5300
    const updatedCash = plan.updatedAccounts.find((a) => a.id === 't-cash')!;
    expect(updatedCash.balance).toBe(5300);
    // Earliest date lowered so Reconcile includes 2026-11-20
    expect(updatedCash.balanceAsOfDate).toBe('2026-11-20');

    // Check lazy doc_payload extracted
    expect(plan.newDocumentPayloads).toHaveLength(1);
    expect(plan.newDocumentPayloads[0].id).toBe('payload_doc-1');
    expect(plan.newDocuments[0].dataUrl).toBeUndefined();
  });
});
