import type { Account, Category, Transaction } from '../types';
import { convertToBase, round2 } from './fx';
import { isOperatingExpenseTx, isOperatingIncomeTx } from './moneyEngine';

export interface MoneyPulseCategoryItem {
  id: string;
  name: string;
  amount: number;
  color: string;
}

export interface MoneyPulseSummary {
  monthLabel: string;
  thisMonthSpend: number;
  lastMonthSpend: number;
  thisMonthIncome: number;
  deltaPercent: number | null;
  savingsRatePercent: number;
  cashPercent: number;
  digitalPercent: number;
  hasSpend: boolean;
  topCategories: MoneyPulseCategoryItem[];
}

export interface ComputeMoneyPulseInput {
  transactions: Transaction[];
  accounts: Account[];
  categories: Category[];
  baseCurrency?: string;
  exchangeRates?: Record<string, number>;
  asOfDate?: Date;
}

const pad2 = (n: number) => (n < 10 ? `0${n}` : `${n}`);

export function computeMoneyPulse(input: ComputeMoneyPulseInput): MoneyPulseSummary {
  const {
    transactions,
    accounts,
    categories,
    baseCurrency = 'INR',
    exchangeRates = {},
    asOfDate = new Date(),
  } = input;

  const toBase = (amt: number, cur?: string) => convertToBase(amt, cur, baseCurrency, exchangeRates);
  const catMap = new Map<string, Category>(categories.map((c) => [c.id, c]));
  const accMap = new Map<string, Account>(accounts.map((a) => [a.id, a]));

  const curMonthKey = `${asOfDate.getFullYear()}-${pad2(asOfDate.getMonth() + 1)}`;
  const prevDate = new Date(asOfDate.getFullYear(), asOfDate.getMonth() - 1, 1);
  const prevMonthKey = `${prevDate.getFullYear()}-${pad2(prevDate.getMonth() + 1)}`;
  const monthLabel = new Intl.DateTimeFormat('en-IN', {
    month: 'short',
    year: 'numeric',
  }).format(asOfDate);

  let thisMonthSpend = 0;
  let lastMonthSpend = 0;
  let thisMonthIncome = 0;
  let cashSpend = 0;
  let digitalSpend = 0;

  const catSpendMap = new Map<string, MoneyPulseCategoryItem>();
  const addCatSlice = (categoryId: string | undefined, amountBase: number) => {
    if (amountBase <= 0) return;
    const cat = categoryId ? catMap.get(categoryId) : undefined;
    const id = cat?.id || 'uncategorized';
    const name = cat?.name || 'Uncategorized';
    const color = cat?.color || '#12855a';
    const prev = catSpendMap.get(id);
    if (prev) {
      prev.amount = round2(prev.amount + amountBase);
    } else {
      catSpendMap.set(id, { id, name, amount: round2(amountBase), color });
    }
  };

  for (const tx of transactions) {
    const effMonth = tx.accrualMonth || (tx.date || '').slice(0, 7);
    if (!effMonth) continue;

    if (effMonth === curMonthKey) {
      if (isOperatingIncomeTx(tx)) {
        thisMonthIncome += toBase(tx.amount, tx.currency);
      } else if (isOperatingExpenseTx(tx, catMap)) {
        const amtBase = toBase(tx.amount, tx.currency);
        thisMonthSpend += amtBase;

        const acc = accMap.get(tx.accountId);
        if (acc?.type === 'cash') {
          cashSpend += amtBase;
        } else {
          digitalSpend += amtBase;
        }

        if (tx.splits && tx.splits.length > 0) {
          for (const sp of tx.splits) {
            addCatSlice(sp.categoryId, toBase(sp.amount, tx.currency));
          }
        } else {
          addCatSlice(tx.categoryId, amtBase);
        }
      }
    } else if (effMonth === prevMonthKey) {
      if (isOperatingExpenseTx(tx, catMap)) {
        lastMonthSpend += toBase(tx.amount, tx.currency);
      }
    }
  }

  thisMonthSpend = round2(thisMonthSpend);
  lastMonthSpend = round2(lastMonthSpend);
  thisMonthIncome = round2(thisMonthIncome);

  const deltaPercent =
    lastMonthSpend > 0
      ? Math.round(((thisMonthSpend - lastMonthSpend) / lastMonthSpend) * 100)
      : null;

  const savingsRatePercent =
    thisMonthIncome > 0
      ? Math.max(0, Math.min(100, Math.round(((thisMonthIncome - thisMonthSpend) / thisMonthIncome) * 100)))
      : 0;

  const totalTypedSpend = cashSpend + digitalSpend;
  const cashPercent = totalTypedSpend > 0 ? Math.round((cashSpend / totalTypedSpend) * 100) : 0;
  const digitalPercent = totalTypedSpend > 0 ? 100 - cashPercent : 0;

  const topCategories = Array.from(catSpendMap.values())
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 3);

  return {
    monthLabel,
    thisMonthSpend,
    lastMonthSpend,
    thisMonthIncome,
    deltaPercent,
    savingsRatePercent,
    cashPercent,
    digitalPercent,
    hasSpend: thisMonthSpend > 0,
    topCategories,
  };
}
