import { describe, it, expect } from 'vitest';
import { computeMoneySummary } from '../moneyEngine';
import { syncDerivedDues } from '../dues';
import { applyDeleteTransaction } from '../ledger';
import { computeFinancialRatios, computeHealthScore } from '../../services/ratios';
import { computeFinancialInsights } from '../../services/insights';
import { sanitizeSpreadsheetCell } from '../../services/export';
import type {
  Account,
  Asset,
  Category,
  Liability,
  PeopleLedgerEntry,
  PlannedExpense,
  Transaction,
} from '../../types';

const BASE_DATE = new Date('2026-12-11T10:00:00Z');

describe('Audit fixes — Money Engine & Spendable', () => {
  it('excludes IOU derived dues from upcomingDuesTotal so lent money is never subtracted from Spendable and borrowed money is not double-subtracted', () => {
    const accounts: Account[] = [
      {
        id: 'acc-1',
        vaultId: 'v1',
        name: 'Bank',
        type: 'bank',
        currency: 'INR',
        balance: 50000,
        isVisibleOnDashboard: true,
        tag: 'personal',
        updatedAt: '2026-12-01',
      },
    ];
    const peopleLedger: PeopleLedgerEntry[] = [
      {
        id: 'p-lent',
        vaultId: 'v1',
        contactName: 'Rahul',
        type: 'lent',
        amount: 10000,
        currency: 'INR',
        date: '2026-12-01',
        dueDate: '2026-12-20',
        status: 'open',
        settlements: [],
        updatedAt: '2026-12-01',
      },
      {
        id: 'p-borrowed',
        vaultId: 'v1',
        contactName: 'Priya',
        type: 'borrowed',
        amount: 8000,
        currency: 'INR',
        date: '2026-12-02',
        dueDate: '2026-12-22',
        status: 'open',
        settlements: [],
        updatedAt: '2026-12-02',
      },
    ];
    const plannedExpenses: PlannedExpense[] = [
      {
        id: 'pe-lent',
        vaultId: 'v1',
        name: 'Collect from Rahul',
        amount: 10000,
        dueDate: '2026-12-20',
        recurrence: 'once',
        status: 'pending',
        kind: 'iou',
        linkedPeopleEntryId: 'p-lent',
        updatedAt: '2026-12-01',
      },
      {
        id: 'pe-borrowed',
        vaultId: 'v1',
        name: 'Repay Priya',
        amount: 8000,
        dueDate: '2026-12-22',
        recurrence: 'once',
        status: 'pending',
        kind: 'iou',
        linkedPeopleEntryId: 'p-borrowed',
        updatedAt: '2026-12-02',
      },
      {
        id: 'pe-bill',
        vaultId: 'v1',
        name: 'Electricity Bill',
        amount: 2000,
        dueDate: '2026-12-18',
        recurrence: 'monthly',
        status: 'pending',
        kind: 'bill',
        updatedAt: '2026-12-01',
      },
    ];

    const summary = computeMoneySummary({
      accounts,
      transactions: [],
      peopleLedger,
      budgets: [],
      assets: [],
      liabilities: [],
      goals: [],
      plannedExpenses,
      baseCurrency: 'INR',
      asOfDate: BASE_DATE,
    });

    // Only Electricity Bill (2000) should count as upcoming bill due
    expect(summary.upcomingDuesTotal).toBe(2000);
    // Spendable = 50000 - 8000 (othersMoney: borrowed) - 2000 (bill) = 40000
    expect(summary.availableToSpend).toBe(40000);
  });

  it('uses active non-zero past months (or current month) for avgMonthlyExpense instead of dividing a single month by 3', () => {
    const accounts: Account[] = [
      {
        id: 'acc-1',
        vaultId: 'v1',
        name: 'Bank',
        type: 'bank',
        currency: 'INR',
        balance: 90000,
        isVisibleOnDashboard: true,
        tag: 'personal',
        updatedAt: '2026-12-01',
      },
    ];
    const transactions: Transaction[] = [
      {
        id: 'tx-nov',
        vaultId: 'v1',
        date: '2026-11-15',
        amount: 30000,
        type: 'expense',
        currency: 'INR',
        accountId: 'acc-1',
        updatedAt: '2026-11-15',
      },
    ];

    const summary = computeMoneySummary({
      accounts,
      transactions,
      peopleLedger: [],
      budgets: [],
      assets: [],
      liabilities: [],
      goals: [],
      plannedExpenses: [],
      baseCurrency: 'INR',
      asOfDate: BASE_DATE,
    });

    // Only 1 past month had activity (30000), so average must be 30000 (not 10000)
    expect(summary.avgMonthlyExpense).toBe(30000);
    expect(summary.liquidityRatio).toBeCloseTo(3, 2);
  });
});

describe('Audit fixes — Derived Dues Lifecycle', () => {
  it('syncs updated dueDates and auto-closes paid-off EMI and settled IOU plans', () => {
    const initialPlans: PlannedExpense[] = [
      {
        id: 'due-emi',
        vaultId: 'v1',
        name: 'Car Loan EMI',
        amount: 10000,
        dueDate: '2026-12-10',
        recurrence: 'monthly',
        status: 'pending',
        kind: 'emi',
        autoCreated: true,
        linkedLiabilityId: 'l1',
        updatedAt: '2026-12-01',
      },
      {
        id: 'due-iou',
        vaultId: 'v1',
        name: 'Collect from Rahul',
        amount: 5000,
        dueDate: '2026-12-15',
        recurrence: 'once',
        status: 'pending',
        kind: 'iou',
        autoCreated: true,
        linkedPeopleEntryId: 'p1',
        updatedAt: '2026-12-01',
      },
      {
        id: 'due-emi-2',
        vaultId: 'v1',
        name: 'Home Loan EMI',
        amount: 20000,
        dueDate: '2026-12-05',
        recurrence: 'monthly',
        status: 'pending',
        kind: 'emi',
        autoCreated: true,
        linkedLiabilityId: 'l2',
        updatedAt: '2026-12-01',
      },
    ];

    const liabilities: Liability[] = [
      {
        id: 'l1',
        vaultId: 'v1',
        name: 'Car Loan',
        type: 'personal_loan',
        lender: 'HDFC',
        principalAmount: 100000,
        outstandingBalance: 0, // Paid off!
        interestRate: 9,
        emiAmount: 10000,
        nextDueDate: '2026-12-10',
        currency: 'INR',
        updatedAt: '2026-12-11',
      },
      {
        id: 'l2',
        vaultId: 'v1',
        name: 'Home Loan',
        type: 'home_loan',
        lender: 'SBI',
        principalAmount: 2000000,
        outstandingBalance: 1500000,
        interestRate: 8.5,
        emiAmount: 20000,
        nextDueDate: '2027-01-05', // Due date moved forward
        currency: 'INR',
        updatedAt: '2026-12-11',
      },
    ];

    const peopleLedger: PeopleLedgerEntry[] = [
      {
        id: 'p1',
        vaultId: 'v1',
        contactName: 'Rahul',
        type: 'lent',
        amount: 5000,
        currency: 'INR',
        date: '2026-12-01',
        dueDate: '2026-12-15',
        status: 'closed', // Settled!
        settlements: [{ id: 's1', amount: 5000, date: '2026-12-11', accountId: 'acc-1' }],
        updatedAt: '2026-12-11',
      },
    ];

    const result = syncDerivedDues({
      vaultId: 'v1',
      liabilities,
      assets: [],
      documents: [],
      peopleLedger,
      existingPlans: initialPlans,
      nowISO: '2026-12-11T00:00:00Z',
    });

    const carEmi = result.allPlans.find((p) => p.id === 'due-emi');
    const iou = result.allPlans.find((p) => p.id === 'due-iou');
    const homeEmi = result.allPlans.find((p) => p.id === 'due-emi-2');

    expect(carEmi?.status).toBe('paid');
    expect(iou?.status).toBe('paid');
    expect(homeEmi?.dueDate).toBe('2027-01-05');
  });
});

describe('Audit fixes — Ledger Split Reversal on Delete', () => {
  it('reverses split-level linkedAssetId and linkedLiabilityId when deleting a split transaction', () => {
    const accounts: Account[] = [
      {
        id: 'acc-1',
        vaultId: 'v1',
        name: 'Bank',
        type: 'bank',
        currency: 'INR',
        balance: 70000,
        isVisibleOnDashboard: true,
        tag: 'personal',
        updatedAt: '2026-12-01',
      },
    ];
    const assets: Asset[] = [
      {
        id: 'ast-1',
        vaultId: 'v1',
        name: 'Gold ETF',
        type: 'gold',
        currency: 'INR',
        currentValue: 20000,
        purchasePrice: 20000,
        valuationHistory: [],
        updatedAt: '2026-12-01',
      },
    ];
    const liabilities: Liability[] = [
      {
        id: 'liab-1',
        vaultId: 'v1',
        name: 'Personal Loan',
        type: 'personal_loan',
        lender: 'ICICI',
        currency: 'INR',
        principalAmount: 100000,
        outstandingBalance: 40000,
        interestRate: 11,
        emiAmount: 5000,
        updatedAt: '2026-12-01',
      },
    ];

    const splitTx: Transaction = {
      id: 'tx-split',
      vaultId: 'v1',
      date: '2026-12-10',
      amount: 30000,
      type: 'expense',
      currency: 'INR',
      accountId: 'acc-1',
      splits: [
        { id: 'sp-1', categoryId: 'cat-inv', amount: 10000, linkedAssetId: 'ast-1' },
        { id: 'sp-2', categoryId: 'cat-debt', amount: 20000, linkedLiabilityId: 'liab-1' },
      ],
      updatedAt: '2026-12-10',
    };

    const res = applyDeleteTransaction(
      { accounts, assets, liabilities, peopleLedger: [], transactions: [splitTx] },
      'tx-split'
    );

    expect(res.nextState.accounts[0].balance).toBe(100000);
    expect(res.nextState.assets[0].currentValue).toBe(10000);
    expect(res.nextState.assets[0].purchasePrice).toBe(10000);
    expect(res.nextState.liabilities[0].outstandingBalance).toBe(60000);
  });
});

describe('Audit fixes — Financial Ratios, Health Score & Insights', () => {
  it('normalizes DTI over 365-day periods, includes credit card debt, excludes people_settlement, and aligns holding in Net Worth', () => {
    const accounts: Account[] = [
      {
        id: 'acc-bank',
        vaultId: 'v1',
        name: 'Bank',
        type: 'bank',
        currency: 'INR',
        balance: 200000,
        isVisibleOnDashboard: true,
        tag: 'personal',
        updatedAt: '2026-12-01',
      },
      {
        id: 'acc-cc',
        vaultId: 'v1',
        name: 'HDFC Card',
        type: 'credit_card',
        currency: 'INR',
        balance: -25000,
        isVisibleOnDashboard: true,
        tag: 'personal',
        updatedAt: '2026-12-01',
      },
    ];
    const categories: Category[] = [
      { id: 'cat-rent', vaultId: 'v1', name: 'Rent & Housing', type: 'expense', icon: 'home', color: '#10b981', isEssential: true, updatedAt: '2026-12-01' },
      { id: 'cat-dining', vaultId: 'v1', name: 'Dining Out', type: 'expense', icon: 'utensils', color: '#f59e0b', isEssential: false, updatedAt: '2026-12-01' },
    ];
    const liabilities: Liability[] = [
      {
        id: 'l1',
        vaultId: 'v1',
        name: 'Car Loan',
        type: 'personal_loan',
        lender: 'SBI',
        currency: 'INR',
        principalAmount: 300000,
        outstandingBalance: 100000,
        interestRate: 9,
        emiAmount: 20000,
        updatedAt: '2026-12-01',
      },
    ];
    const peopleLedger: PeopleLedgerEntry[] = [
      {
        id: 'p-hold',
        vaultId: 'v1',
        contactName: 'Family Custody',
        type: 'holding',
        amount: 30000,
        currency: 'INR',
        date: '2026-12-01',
        status: 'open',
        settlements: [],
        updatedAt: '2026-12-01',
      },
    ];

    const transactions: Transaction[] = [
      {
        id: 'tx-inc',
        vaultId: 'v1',
        date: '2026-06-15',
        amount: 1200000,
        type: 'income',
        currency: 'INR',
        accountId: 'acc-bank',
        updatedAt: '2026-06-15',
      },
      {
        id: 'tx-settle',
        vaultId: 'v1',
        date: '2026-06-20',
        amount: 50000,
        type: 'income',
        subType: 'people_settlement',
        currency: 'INR',
        accountId: 'acc-bank',
        updatedAt: '2026-06-20',
      },
      {
        id: 'tx-exp',
        vaultId: 'v1',
        date: '2026-06-25',
        amount: 30000,
        type: 'expense',
        currency: 'INR',
        accountId: 'acc-bank',
        splits: [
          { id: 'sp-a', categoryId: 'cat-rent', amount: 20000 },
          { id: 'sp-b', categoryId: 'cat-dining', amount: 10000 },
        ],
        updatedAt: '2026-06-25',
      },
    ];

    const ratioParams = {
      accounts,
      transactions,
      categories,
      peopleLedger,
      budgets: [],
      assets: [],
      liabilities,
      startDate: '2026-01-01',
      endDate: '2026-12-31',
    };

    const ratios = computeFinancialRatios(ratioParams);

    // Monthly EMI (20k) / 30-day normalized monthly income (~98.6k) ≈ 0.203 (20.3%), NOT 0.0167 (1.67%)!
    expect(ratios.debtToIncomeRatio).toBeGreaterThan(0.18);
    expect(ratios.debtToIncomeRatio).toBeLessThan(0.22);
    // Split-aware needs (20k / 30k = 66.7%) vs wants (10k / 30k = 33.3%)
    expect(ratios.essentialSpendRatio).toBeCloseTo(66.67, 1);
    expect(ratios.discretionarySpendRatio).toBeCloseTo(33.33, 1);
    // Holding (30k) counts as negative peopleNetPosition
    expect(ratios.peopleNetPosition).toBe(-30000);
    // Asset-to-Debt includes Credit Card debt (25k) + Car Loan (100k) = 125k => 200k / 125k = 1.6
    expect(ratios.assetToDebtRatio).toBeCloseTo(1.6, 2);

    const health = computeHealthScore(ratioParams);
    expect(health.score).toBeGreaterThan(0);
    expect(health.score).toBeLessThanOrEqual(100);
    // Net worth = 200,000 - 25,000 (CC) - 100,000 (loan) - 30,000 (holding) = 45,000
    expect(health.netWorthTrendScore.value).toBe(45000);
    // 50/30/20 rule uses operating period txs (1,200,000 income, 30,000 expense => 98% savings, 1% needs, 1% wants)
    expect(health.rule503020).toBeDefined();
    expect(health.rule503020!.savingsPercent).toBe(98);
    expect(
      health.rule503020!.needsPercent +
        health.rule503020!.wantsPercent +
        health.rule503020!.savingsPercent
    ).toBe(100);
  });

  it('ignores paid planned expenses in Bill Due Soon insights', () => {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const dueStr = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}`;

    const insights = computeFinancialInsights({
      accounts: [],
      transactions: [],
      categories: [],
      budgets: [],
      assets: [],
      liabilities: [],
      peopleLedger: [],
      plannedExpenses: [
        {
          id: 'pe-paid',
          vaultId: 'v1',
          name: 'Already Paid Bill',
          amount: 5000,
          dueDate: dueStr,
          recurrence: 'monthly',
          status: 'paid',
          updatedAt: dueStr,
        },
      ],
      baseCurrency: 'INR',
      numberFormat: 'indian',
    });

    expect(insights.some((i) => i.title.includes('Already Paid Bill'))).toBe(false);
  });

  it('neutralizes spreadsheet formula injection prefixes cleanly', () => {
    expect(sanitizeSpreadsheetCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(sanitizeSpreadsheetCell('+1+1')).toBe("'+1+1");
    expect(sanitizeSpreadsheetCell('-100')).toBe("'-100");
    expect(sanitizeSpreadsheetCell('@cmd')).toBe("'@cmd");
    expect(sanitizeSpreadsheetCell('\tcmd')).toBe("'\tcmd");
    expect(sanitizeSpreadsheetCell('\rcmd')).toBe("'\rcmd");
    expect(sanitizeSpreadsheetCell('Groceries & Milk')).toBe('Groceries & Milk');
  });
});
