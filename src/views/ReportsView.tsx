import React, { useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useVault } from '../context/VaultContext';
import { usePrivacy } from '../context/PrivacyContext';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { AnimatedNumber } from '../components/common/AnimatedNumber';
import { formatCurrency, formatCompactCurrency, formatPercent } from '../utils/formatters';
import { formatDateISO, formatReadableDate, getDateRangePresets, getPreviousPeriodRange } from '../utils/dates';
import { computeFinancialRatios } from '../services/ratios';
import { isOperatingIncomeTx, isOperatingExpenseTx } from '../domain/moneyEngine';
import { computeDerivedFinancials } from '../utils/financials';
import { exportFinancialReportPDF, exportTransactionsToCSV, exportTransactionsToExcel } from '../services/export';
import { PdfExportModal } from '../components/reports/PdfExportModal';
import { MoneyPulseCard } from '../components/dashboard/MoneyPulseCard';
import type { Category, Transaction } from '../types';
import {
  BarChart3,
  Download,
  Calendar,
  Activity,
  FileText,
  FileSpreadsheet,
  PieChart as PieIcon,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownLeft,
  Scale,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Info,
  Zap,
  Compass,
  CheckCircle,
  XCircle,
  ArrowRight,
  Shield,
  ShieldAlert,
  Sparkles,
  Clock,
  AlertCircle,
  Receipt,
} from 'lucide-react';
import { PnLStatementSection } from '../components/reports/PnLStatementSection';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { computeFinancialInsights, type FinancialInsight } from '../services/insights';

export const ReportsView: React.FC = () => {
  const navigate = useNavigate();
  const goTo = (route: string) => navigate(route.startsWith('#') ? route.slice(1) : route);

  const { activeVault, transactions, accounts, categories, peopleLedger, budgets, assets, liabilities, plannedExpenses } =
    useVault();
  const { isPrivacyMode } = usePrivacy();

  // Comprehensive Automated Financial Insights
  const insights = useMemo(() => {
    return computeFinancialInsights({
      accounts,
      transactions,
      budgets,
      categories,
      peopleLedger,
      assets,
      liabilities,
      plannedExpenses: plannedExpenses || [],
      baseCurrency: activeVault?.currency || 'INR',
      numberFormat: activeVault?.numberFormat || 'indian',
      isPrivacyMode,
    });
  }, [accounts, transactions, budgets, categories, peopleLedger, assets, liabilities, plannedExpenses, activeVault, isPrivacyMode]);

  const [reportViewMode, setReportViewMode] = useState<
    'pnl' | 'overview' | 'cashflow' | 'ratios' | 'retro'
  >('pnl');
  const [timelinePreset, setTimelinePreset] = useState<string>('this-month');
  const [customStart, setCustomStart] = useState<string>('');
  const [customEnd, setCustomEnd] = useState<string>('');
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [hoveredCategory, setHoveredCategory] = useState<{ name: string; amount: number; pct: number } | null>(null);
  const [retroPeriod, setRetroPeriod] = useState<'prev-month' | 'prev-quarter' | 'prev-year'>('prev-month');
  const [ratioToneFilter, setRatioToneFilter] = useState<'all' | 'pine' | 'mari' | 'flare'>('all');

  const baseCurrency = activeVault?.currency || 'INR';
  const numberFormat = activeVault?.numberFormat || 'indian';

  const presets = useMemo(() => getDateRangePresets(activeVault?.fyStartMonth || 4), [activeVault]);

  // Selected Primary Range
  const selectedRange = useMemo(() => {
    if (timelinePreset === 'custom' && customStart && customEnd) {
      return {
        start: customStart,
        end: customEnd,
        label: `${formatReadableDate(customStart)} – ${formatReadableDate(customEnd)}`,
      };
    }
    return presets[timelinePreset] || presets['this-month'];
  }, [timelinePreset, customStart, customEnd, presets]);

  // Previous equivalent range for comparison
  const priorRange = useMemo(() => {
    return getPreviousPeriodRange(selectedRange.start, selectedRange.end);
  }, [selectedRange]);

  // Filter Transactions in Current & Prior Periods
  const currentPeriodTxs = useMemo(() => {
    return transactions.filter((t: Transaction) => t.date >= selectedRange.start && t.date <= selectedRange.end);
  }, [transactions, selectedRange]);

  const priorPeriodTxs = useMemo(() => {
    return transactions.filter((t: Transaction) => t.date >= priorRange.start && t.date <= priorRange.end);
  }, [transactions, priorRange]);

  // Current Summary Metrics (Pure P&L vs Capital Movements; Net Worth unified with moneyEngine)
  const currentSummary = useMemo(() => {
    let operatingIncome = 0;
    let grossInflow = 0;
    let operatingExpense = 0;
    let grossOutflow = 0;
    let realizedCapitalGains = 0;
    let investedCapital = 0;
    let assetRedemptions = 0;

    const catMap = new Map<string, Category>(categories.map((c) => [c.id, c]));

    currentPeriodTxs.forEach((t: Transaction) => {
      const isAssetSale =
        t.subType === 'asset_sale' ||
        (Boolean(t.linkedAssetId) && t.type === 'income') ||
        Boolean(t.tags && t.tags.includes('asset-sale'));

      const isInvestment =
        t.subType === 'investment' ||
        (Boolean(t.linkedAssetId) && t.type === 'expense') ||
        Boolean(t.tags && t.tags.includes('investment'));

      if (t.type === 'income') {
        grossInflow += t.amount;
        if (isAssetSale) {
          assetRedemptions += t.amount;
          if (t.realizedGain !== undefined) {
            realizedCapitalGains += t.realizedGain;
          }
        } else if (isOperatingIncomeTx(t)) {
          // Pure operational income (excludes loans, asset sales, and Udhar/people settlements)
          operatingIncome += t.amount;
        }
      } else if (t.type === 'expense') {
        grossOutflow += t.amount;
        if (isInvestment) {
          investedCapital += t.amount;
        } else if (isOperatingExpenseTx(t, catMap)) {
          operatingExpense += t.amount;
        } else {
          const cat = t.categoryId ? catMap.get(t.categoryId) : undefined;
          const isCatInvest = cat && (cat.name.toLowerCase().includes('invest') || cat.name.toLowerCase().includes('sip'));
          if (isCatInvest) {
            investedCapital += t.amount;
          }
        }
      }
    });

    const totalEconomicIncome = operatingIncome + Math.max(0, realizedCapitalGains);
    const netSavings = totalEconomicIncome - operatingExpense;
    const savingsRate = totalEconomicIncome > 0 ? (netSavings / totalEconomicIncome) * 100 : 0;

    const unified = computeDerivedFinancials(
      accounts,
      transactions,
      peopleLedger,
      budgets,
      assets,
      liabilities,
      [],
      [],
      categories,
      baseCurrency,
      activeVault?.exchangeRates || {}
    );

    return {
      totalIncome: totalEconomicIncome,
      pureOperatingIncome: operatingIncome,
      realizedCapitalGains,
      grossInflow,
      totalExpense: operatingExpense,
      grossOutflow,
      investedCapital,
      assetRedemptions,
      netSavings,
      savingsRate,
      netWorth: unified.netWorth,
    };
  }, [currentPeriodTxs, assets, accounts, liabilities, categories, transactions, peopleLedger, budgets, baseCurrency, activeVault?.exchangeRates]);

  // Prior Summary Metrics
  const priorSummary = useMemo(() => {
    let operatingIncome = 0;
    let operatingExpense = 0;
    let realizedCapitalGains = 0;

    const catMap = new Map<string, Category>(categories.map((c) => [c.id, c]));

    priorPeriodTxs.forEach((t: Transaction) => {
      const isAssetSale =
        t.subType === 'asset_sale' ||
        (Boolean(t.linkedAssetId) && t.type === 'income') ||
        Boolean(t.tags && t.tags.includes('asset-sale'));

      if (t.type === 'income') {
        if (isAssetSale) {
          if (t.realizedGain !== undefined) realizedCapitalGains += t.realizedGain;
        } else if (isOperatingIncomeTx(t)) {
          operatingIncome += t.amount;
        }
      } else if (t.type === 'expense') {
        if (isOperatingExpenseTx(t, catMap)) {
          operatingExpense += t.amount;
        }
      }
    });

    const totalEconomicIncome = operatingIncome + Math.max(0, realizedCapitalGains);
    const netSavings = totalEconomicIncome - operatingExpense;
    const savingsRate = totalEconomicIncome > 0 ? (netSavings / totalEconomicIncome) * 100 : 0;

    return {
      totalIncome: totalEconomicIncome,
      totalExpense: operatingExpense,
      netSavings,
      savingsRate,
    };
  }, [priorPeriodTxs, categories]);

  // Full 16-Ratio Engine for selected period
  const ratios = useMemo(
    () =>
      computeFinancialRatios({
        accounts,
        transactions,
        categories,
        peopleLedger,
        budgets,
        assets,
        liabilities,
        startDate: selectedRange.start,
        endDate: selectedRange.end,
        baseCurrency: activeVault?.currency,
        fxRates: activeVault?.exchangeRates,
      }),
    [
      accounts,
      transactions,
      categories,
      peopleLedger,
      budgets,
      assets,
      liabilities,
      selectedRange,
      activeVault?.currency,
      activeVault?.exchangeRates,
    ]
  );

  // Category Breakdown Data (Operating expenses only, split-aware)
  const categoryBreakdown = useMemo(() => {
    const catMap = new Map<string, Category>(categories.map((c) => [c.id, c]));
    const spendMap = new Map<string, { id: string; name: string; amount: number; color: string; isEssential: boolean }>();

    const addBucket = (catId: string | undefined, amount: number) => {
      const cat = catId ? catMap.get(catId) : undefined;
      const name = cat?.name || 'Uncategorized';
      const color = cat?.color || '#12855a';
      const isEssential = cat?.isEssential ?? false;
      const id = cat?.id || 'uncat';
      const existing = spendMap.get(name) || { id, name, amount: 0, color, isEssential };
      spendMap.set(name, { ...existing, amount: existing.amount + amount });
    };

    currentPeriodTxs
      .filter((t: Transaction) => isOperatingExpenseTx(t, catMap))
      .forEach((t: Transaction) => {
        if (t.splits && t.splits.length > 0) {
          t.splits.forEach((s) => addBucket(s.categoryId, s.amount));
        } else {
          addBucket(t.categoryId, t.amount);
        }
      });

    return Array.from(spendMap.values()).sort((a, b) => b.amount - a.amount);
  }, [currentPeriodTxs, categories]);

  // Emergency Runway Survival Calculations (Explicitly for Reports)
  const emergencySurvival = useMemo(() => {
    // 1. Net available liquid cash (bank, cash, wallet, upi minus unencumbered custodial holdings)
    const liquidAccounts = accounts
      .filter((a) => ['bank', 'cash', 'wallet', 'upi'].includes(a.type))
      .reduce((sum, a) => sum + Math.max(0, a.balance), 0);

    const reservedLiquidHolding = peopleLedger
      .filter((p) => p.status !== 'closed' && (p.type === 'holding' || p.type === 'borrowed'))
      .reduce((sum, p) => {
        if (p.type === 'holding' && (p.heldInType === 'asset' || p.linkedAssetId)) return sum;
        const settled = (p.settlements || []).reduce((s, st) => s + st.amount, 0);
        return sum + Math.max(0, p.amount - settled);
      }, 0);

    const netLiquid = Math.max(0, liquidAccounts - reservedLiquidHolding);

    // 2. Essential outflow per month (essential categories normalized to 30 days + monthly debt EMIs)
    const catMap = new Map<string, Category>(categories.map((c) => [c.id, c]));
    let essentialExpenseSum = 0;
    currentPeriodTxs.forEach((t) => {
      if (t.type === 'expense') {
        const cat = t.categoryId ? catMap.get(t.categoryId) : undefined;
        if (cat?.isEssential) {
          essentialExpenseSum += t.amount;
        }
      }
    });

    let daysInPeriod = 30;
    if (selectedRange.start && selectedRange.end) {
      const s = new Date(selectedRange.start + 'T00:00:00');
      const e = new Date(selectedRange.end + 'T00:00:00');
      daysInPeriod = Math.max(1, Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)) + 1);
    }

    const monthlyEssentialSpend = (essentialExpenseSum / daysInPeriod) * 30;
    const monthlyEMIs = liabilities.reduce((sum, l) => sum + (l.emiAmount || 0), 0);
    const totalMonthlyEssentialOutflow = Math.max(0, monthlyEssentialSpend + monthlyEMIs);

    // 3. Survival Runway (Months) = Liquid Balance / Monthly Essential Outflow
    const runwayMonths = totalMonthlyEssentialOutflow > 0 ? netLiquid / totalMonthlyEssentialOutflow : 999;

    // 4. Benchmarks: < 3 mos Fragile, 3-6 mos Adequate, >= 6 mos Fortress
    let benchmark: 'fragile' | 'adequate' | 'fortress' = 'fortress';
    if (runwayMonths < 3) benchmark = 'fragile';
    else if (runwayMonths < 6) benchmark = 'adequate';

    // 5. 6-Month Target Buffer and exact rupee gap
    const target6MonthBuffer = totalMonthlyEssentialOutflow * 6;
    const bufferGap = target6MonthBuffer - netLiquid;

    return {
      netLiquid,
      totalMonthlyEssentialOutflow,
      runwayMonths,
      benchmark,
      target6MonthBuffer,
      bufferGap,
    };
  }, [accounts, peopleLedger, categories, currentPeriodTxs, selectedRange, liabilities]);

  // PDF Export
  const handleExportPDF = () => {
    if (!activeVault) return;
    exportFinancialReportPDF({
      vault: activeVault,
      periodLabel: selectedRange.label,
      transactions: currentPeriodTxs,
      accounts,
      categories,
      peopleLedger,
      assets,
      liabilities,
      summary: currentSummary,
    });
  };

  // CSV Export
  const handleExportCSV = () => {
    if (!activeVault) return;
    exportTransactionsToCSV(currentPeriodTxs, categories, accounts, activeVault);
  };

  // Excel Export
  const handleExportExcel = () => {
    if (!activeVault) return;
    exportTransactionsToExcel(currentPeriodTxs, categories, accounts, activeVault);
  };

  // Delta Calculator Helper
  const calcDelta = (current: number, prior: number) => {
    const diff = current - prior;
    const pct = prior !== 0 ? (diff / Math.abs(prior)) * 100 : 0;
    return { diff, pct };
  };

  // 6-Month Historical Horizon Data (Operating cashflows only, IST-safe local dates)
  const multiMonthData = useMemo(() => {
    const months: Array<{ month: string; Income: number; Expense: number; Savings: number; rate: number }> = [];
    const now = new Date();
    const catMap = new Map<string, Category>(categories.map((c) => [c.id, c]));

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const year = d.getFullYear();
      const month = d.getMonth();
      const monthLabel = d.toLocaleDateString(undefined, { month: 'short' });

      const start = formatDateISO(new Date(year, month, 1));
      const end = formatDateISO(new Date(year, month + 1, 0));

      let inc = 0;
      let exp = 0;
      transactions.forEach((t) => {
        if (t.date >= start && t.date <= end) {
          if (isOperatingIncomeTx(t)) inc += t.amount;
          else if (isOperatingExpenseTx(t, catMap)) exp += t.amount;
        }
      });

      const sav = inc - exp;
      const rate = inc > 0 ? Math.round((sav / inc) * 100) : 0;

      months.push({
        month: monthLabel,
        Income: inc,
        Expense: exp,
        Savings: sav,
        rate,
      });
    }

    return months;
  }, [transactions, categories]);

  // Health indicator helper for ratio cards
  const getRatioMeta = useCallback((key: string) => {
    switch (key) {
      case 'savingsRate':
        if (ratios.savingsRate >= 30) return { tone: 'pine' as const, label: 'Optimal' };
        if (ratios.savingsRate >= 15) return { tone: 'mari' as const, label: 'Acceptable' };
        return { tone: 'flare' as const, label: 'Needs Boost' };
      case 'expenseToIncome':
        if (ratios.expenseToIncomeRatio <= 0.7) return { tone: 'pine' as const, label: 'Controlled' };
        if (ratios.expenseToIncomeRatio <= 0.85) return { tone: 'mari' as const, label: 'Elevated' };
        return { tone: 'flare' as const, label: 'Deficit Risk' };
      case 'debtToIncome':
        if (ratios.debtToIncomeRatio === 0) return { tone: 'pine' as const, label: 'Debt-Free ✨' };
        if (ratios.debtToIncomeRatio <= 0.3) return { tone: 'pine' as const, label: 'Safe Zone' };
        if (ratios.debtToIncomeRatio <= 0.45) return { tone: 'mari' as const, label: 'Moderate' };
        return { tone: 'flare' as const, label: 'High Debt' };
      case 'essentialSpend':
        if (ratios.essentialSpendRatio <= 50) return { tone: 'pine' as const, label: 'Balanced' };
        if (ratios.essentialSpendRatio <= 70) return { tone: 'mari' as const, label: 'Standard' };
        return { tone: 'flare' as const, label: 'High Fixed' };
      case 'liquidRunway':
        if (ratios.runwayMonths >= 999) return { tone: 'pine' as const, label: 'Self-Sustaining' };
        if (ratios.runwayMonths >= 6) return { tone: 'pine' as const, label: 'Resilient' };
        if (ratios.runwayMonths >= 3) return { tone: 'mari' as const, label: 'Moderate' };
        return { tone: 'flare' as const, label: 'Low Buffer' };
      case 'emergencyBuffer':
        if (ratios.emergencyFundCoverageMonths >= 999) return { tone: 'pine' as const, label: 'Fully Funded ✨' };
        if (ratios.emergencyFundCoverageMonths >= 6) return { tone: 'pine' as const, label: 'Resilient' };
        if (ratios.emergencyFundCoverageMonths >= 3) return { tone: 'mari' as const, label: 'Moderate' };
        return { tone: 'flare' as const, label: 'Low Buffer' };
      case 'investmentRate':
        if (ratios.investmentRate >= 20) return { tone: 'pine' as const, label: 'Aggressive' };
        if (ratios.investmentRate >= 10) return { tone: 'mari' as const, label: 'Active' };
        return { tone: 'flare' as const, label: 'Dormant' };
      case 'liquidityRatio':
        if (ratios.liquidityRatio === -1) return { tone: 'pine' as const, label: 'Debt-Free' };
        if (ratios.liquidityRatio >= 2) return { tone: 'pine' as const, label: 'Solvent' };
        if (ratios.liquidityRatio >= 1) return { tone: 'mari' as const, label: 'Tight' };
        return { tone: 'flare' as const, label: 'Illiquid' };
      case 'peopleNet':
        return ratios.peopleNetPosition >= 0
          ? { tone: 'pine' as const, label: 'Receivable' }
          : { tone: 'flare' as const, label: 'Net Payable' };
      case 'recurringSpend':
        if (ratios.recurringExpenseRatio <= 30) return { tone: 'pine' as const, label: 'Flexible' };
        if (ratios.recurringExpenseRatio <= 45) return { tone: 'mari' as const, label: 'Moderate' };
        return { tone: 'flare' as const, label: 'Sticky Costs' };
      case 'assetCoverage':
        if (ratios.assetToDebtRatio === -1) return { tone: 'pine' as const, label: 'Debt-Free (∞)' };
        if (ratios.assetToDebtRatio >= 3) return { tone: 'pine' as const, label: 'Super-Solvent' };
        if (ratios.assetToDebtRatio >= 1.5) return { tone: 'mari' as const, label: 'Covered' };
        return { tone: 'flare' as const, label: 'Leveraged' };
      case 'discretionary':
        if (ratios.discretionarySpendRatio <= 30) return { tone: 'pine' as const, label: 'Disciplined' };
        if (ratios.discretionarySpendRatio <= 45) return { tone: 'mari' as const, label: 'Lifestyle' };
        return { tone: 'flare' as const, label: 'Heavy Wants' };
      case 'netWorth':
        return currentSummary.netWorth >= 0
          ? { tone: 'pine' as const, label: 'Positive' }
          : { tone: 'flare' as const, label: 'Negative' };
      default:
        return { tone: 'gray' as const, label: 'Velocity' };
    }
  }, [ratios, currentSummary.netWorth]);

  // Cashflow Forecast & Net Burn Radar Calculations
  const cashflowStats = useMemo(() => {
    const liquidCash = accounts
      .filter((a) => a.isVisibleOnDashboard !== false && (a.type === 'bank' || a.type === 'wallet' || a.type === 'cash' || a.type === 'upi'))
      .reduce((s, a) => s + a.balance, 0);

    const monthlyEMIs = liabilities.reduce((s, l) => s + (l.emiAmount || 0), 0);
    const daysInPeriod = Math.max(
      1,
      Math.round((new Date(selectedRange.end).getTime() - new Date(selectedRange.start).getTime()) / 86400000)
    );
    const dailyOutflow = currentSummary.totalExpense / daysInPeriod;
    const monthlyGrossOutlay = dailyOutflow * 30 + monthlyEMIs;
    const monthlyIncome = (currentSummary.totalIncome / daysInPeriod) * 30;
    const isCashflowPositive = monthlyIncome >= monthlyGrossOutlay;
    const netSurplusMonthly = monthlyIncome - monthlyGrossOutlay;
    const monthlyNetBurn = Math.max(0, monthlyGrossOutlay - monthlyIncome);

    const runwayMonths = isCashflowPositive
      ? 999
      : monthlyNetBurn > 0
      ? liquidCash / monthlyNetBurn
      : 999;

    const proj30 = liquidCash + (isCashflowPositive ? netSurplusMonthly : -monthlyNetBurn);
    const proj60 = liquidCash + (isCashflowPositive ? netSurplusMonthly * 2 : -monthlyNetBurn * 2);
    const proj90 = liquidCash + (isCashflowPositive ? netSurplusMonthly * 3 : -monthlyNetBurn * 3);

    let radarTone: 'pine' | 'mari' | 'flare' = 'pine';
    let radarStatus = isCashflowPositive
      ? 'Cashflow Positive ✨ (Self-Sustaining)'
      : 'Resilient Buffer';

    if (!isCashflowPositive) {
      if (runwayMonths < 3) {
        radarTone = 'flare';
        radarStatus = 'Critical Runway Alert';
      } else if (runwayMonths < 6) {
        radarTone = 'mari';
        radarStatus = 'Moderate Runway';
      }
    }

    return {
      liquidCash,
      monthlyEMIs,
      dailyBurn: dailyOutflow,
      monthlyBurn: monthlyGrossOutlay,
      netBurn: monthlyNetBurn,
      isCashflowPositive,
      netSurplusMonthly,
      runwayMonths,
      proj30,
      proj60,
      proj90,
      radarTone,
      radarStatus,
    };
  }, [accounts, liabilities, selectedRange, currentSummary]);

  // Section 8: Deep Retrospective Diagnostics & Audit Calculations
  const retroData = useMemo(() => {
    const now = new Date();
    let rStart = '';
    let rEnd = '';
    let label = '';

    if (retroPeriod === 'prev-month') {
      const prevM = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const prevMEnd = new Date(now.getFullYear(), now.getMonth(), 0);
      rStart = formatDateISO(prevM);
      rEnd = formatDateISO(prevMEnd);
      label = prevM.toLocaleString('default', { month: 'long', year: 'numeric' });
    } else if (retroPeriod === 'prev-quarter') {
      const qEndMonth = Math.floor(now.getMonth() / 3) * 3;
      const qStart = new Date(now.getFullYear(), qEndMonth - 3, 1);
      const qEnd = new Date(now.getFullYear(), qEndMonth, 0);
      rStart = formatDateISO(qStart);
      rEnd = formatDateISO(qEnd);
      label = `Q${Math.floor(qStart.getMonth() / 3) + 1} ${qStart.getFullYear()}`;
    } else {
      const lastYr = now.getFullYear() - 1;
      rStart = `${lastYr}-01-01`;
      rEnd = `${lastYr}-12-31`;
      label = `Full Year ${lastYr}`;
    }

    const categoryLookup = new Map<string, Category>(categories.map((c) => [c.id, c]));
    const txs = transactions.filter((t) => t.date >= rStart && t.date <= rEnd);
    if (txs.length === 0) {
      return {
        hasData: false,
        txCount: 0,
        totalVaultTxCount: transactions.length,
        label,
        inc: 0,
        exp: 0,
        netSav: 0,
        savRate: 0,
        rights: [] as string[],
        wrongs: [] as string[],
        prescriptions: [] as string[],
        topLeak: undefined,
      };
    }

    let inc = 0;
    let exp = 0;
    const catMap = new Map<string, number>();

    txs.forEach((t) => {
      if (isOperatingIncomeTx(t)) inc += t.amount;
      else if (isOperatingExpenseTx(t, categoryLookup)) {
        exp += t.amount;
        if (t.splits && t.splits.length > 0) {
          t.splits.forEach((s) => {
            if (s.categoryId) {
              catMap.set(s.categoryId, (catMap.get(s.categoryId) || 0) + s.amount);
            }
          });
        } else if (t.categoryId) {
          catMap.set(t.categoryId, (catMap.get(t.categoryId) || 0) + t.amount);
        }
      }
    });

    const netSav = inc - exp;
    const savRate = inc > 0 ? (netSav / inc) * 100 : 0;

    // Filter out Investments & SIP from expense leakages!
    const sortedCats = Array.from(catMap.entries())
      .filter(([cid]) => {
        const c = categories.find((cat) => cat.id === cid);
        if (c && (c.name.toLowerCase().includes('invest') || c.name.toLowerCase().includes('sip'))) return false;
        return true;
      })
      .sort((a, b) => b[1] - a[1])
      .map(([cid, amt]) => ({
        name: categories.find((c) => c.id === cid)?.name || 'Category',
        amount: amt,
        share: exp > 0 ? (amt / exp) * 100 : 0,
      }));

    const rights: string[] = [];
    if (savRate >= 20) {
      rights.push(`Robust savings rate of ${savRate.toFixed(1)}% achieved (comfortably above the 20% benchmark).`);
    } else if (netSav > 0) {
      rights.push(`Maintained net surplus of ${formatCompactCurrency(netSav, baseCurrency, numberFormat, isPrivacyMode)}.`);
    } else if (inc > 0) {
      rights.push(`Recorded ${formatCompactCurrency(inc, baseCurrency, numberFormat, isPrivacyMode)} in operating inflows across accounts.`);
    } else {
      rights.push('Tracked all outflows accurately without uncategorized cash gaps.');
    }

    const totalAssetsVal = assets.reduce((s, a) => s + a.currentValue, 0);
    if (totalAssetsVal > 0) {
      rights.push(`Solid physical asset base of ${formatCompactCurrency(totalAssetsVal, baseCurrency, numberFormat, isPrivacyMode)} anchoring net worth.`);
    }

    const totalLiabs = liabilities.reduce((s, l) => s + l.outstandingBalance, 0);
    if (totalLiabs === 0) {
      rights.push('Zero tracked debt liabilities in the ledger.');
    } else {
      rights.push('Active debt balances tracked against current obligations.');
    }

    const wrongs: string[] = [];
    if (sortedCats.length > 0 && sortedCats[0].share > 30) {
      wrongs.push(`Heavy budget concentration: "${sortedCats[0].name}" consumed ${sortedCats[0].share.toFixed(1)}% (${formatCompactCurrency(sortedCats[0].amount, baseCurrency, numberFormat, isPrivacyMode)}) of total outlays.`);
    }
    if (savRate < 10 && inc > 0) {
      wrongs.push(`Sub-optimal savings rate of ${savRate.toFixed(1)}% (fell below safety threshold of 15%).`);
    }
    if (inc === 0 && exp > 0) {
      wrongs.push('No operating income recorded during this period to offset expenses.');
    }
    if (cashflowStats.runwayMonths < 4 && !cashflowStats.isCashflowPositive && exp > 0) {
      wrongs.push(`Compressed liquid runway of only ${cashflowStats.runwayMonths.toFixed(1)} months leaves vulnerability to cashflow shocks.`);
    }
    if (wrongs.length === 0) {
      wrongs.push('No major spending anomalies or deficit flags detected in this period.');
    }

    const prescriptions: string[] = [];
    if (sortedCats[0] && sortedCats[0].amount > 0) {
      prescriptions.push(
        `Review "${sortedCats[0].name}" (${formatCompactCurrency(sortedCats[0].amount, baseCurrency, numberFormat, isPrivacyMode)}): trimming 15% could save ${formatCompactCurrency(sortedCats[0].amount * 0.15, baseCurrency, numberFormat, isPrivacyMode)}.`
      );
    }
    prescriptions.push(
      cashflowStats.runwayMonths < 6 && !cashflowStats.isCashflowPositive
        ? 'Route next surplus income into liquid bank funds to attain the 6-month buffer threshold.'
        : 'Keep surplus liquidity working across diversified emergency and long-term reserves.'
    );
    if (totalLiabs > 0) {
      prescriptions.push(
        'Use the Debt Payoff Simulator to test extra prepayments toward the highest-rate liability.'
      );
    }

    return {
      hasData: true,
      txCount: txs.length,
      totalVaultTxCount: transactions.length,
      label,
      inc,
      exp,
      netSav,
      savRate,
      rights,
      wrongs,
      prescriptions,
      topLeak: sortedCats[0],
    };
  }, [retroPeriod, transactions, categories, assets, liabilities, baseCurrency, numberFormat, isPrivacyMode, cashflowStats]);

  // Ratios formatted for PDF export
  const computedRatiosArray = useMemo(() => {
    return [
      { name: '1. Savings Rate', value: `${ratios.savingsRate.toFixed(1)}%`, status: getRatioMeta('savingsRate').label, benchmark: '≥ 30%' },
      { name: '2. Expense-to-Income', value: `${(ratios.expenseToIncomeRatio * 100).toFixed(0)}%`, status: getRatioMeta('expenseToIncome').label, benchmark: '≤ 70%' },
      { name: '3. Debt-to-Income (DTI)', value: ratios.debtToIncomeRatio === 0 ? '0% (Debt-Free)' : `${(ratios.debtToIncomeRatio * 100).toFixed(0)}%`, status: getRatioMeta('debtToIncome').label, benchmark: '≤ 30%' },
      { name: '4. Essential Outflow %', value: `${ratios.essentialSpendRatio.toFixed(0)}%`, status: getRatioMeta('essentialSpend').label, benchmark: '≤ 50%' },
      { name: '5. Liquid Runway', value: ratios.runwayMonths >= 999 ? 'Self-Sustaining' : `${ratios.runwayMonths.toFixed(1)} mos`, status: getRatioMeta('liquidRunway').label, benchmark: '≥ 6 mos' },
      { name: '6. Investment Rate', value: `${ratios.investmentRate.toFixed(1)}%`, status: getRatioMeta('investmentRate').label, benchmark: '≥ 20%' },
      { name: '7. Liquidity Ratio', value: ratios.liquidityRatio === -1 ? 'Debt-Free' : `${ratios.liquidityRatio.toFixed(1)}x`, status: getRatioMeta('liquidityRatio').label, benchmark: '≥ 2.0x' },
      { name: '8. Asset Coverage', value: ratios.assetToDebtRatio === -1 ? 'Debt-Free (∞)' : `${ratios.assetToDebtRatio.toFixed(1)}x`, status: getRatioMeta('assetCoverage').label, benchmark: '≥ 3.0x' },
    ];
  }, [ratios, getRatioMeta]);

  return (
    <div className="space-y-7 w-full max-w-[1600px] mx-auto px-1 sm:px-2 pb-16 anim-fade">
      {/* Top Header & Export Action Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-pine-50 dark:bg-pine-950/40 border border-pine-200/60 dark:border-pine-800/40 grid place-items-center text-pine-600">
              <BarChart3 className="w-4 h-4" />
            </span>
            <h1 className="font-display font-extrabold text-[22px] sm:text-[24px] tracking-tight text-ink">
              Executive Financial Dossier
            </h1>
          </div>
          <p className="text-sm text-muted mt-1">
            Panoramic review — cashflows, category intelligence, variance matrix & 16-ratio diagnostics
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="px-3.5 py-2 rounded-xl border border-line bg-card hover:bg-moss active:scale-[0.97] text-xs font-semibold text-ink flex items-center gap-1.5 cursor-pointer transition-all"
          >
            <Download className="w-3.5 h-3.5 text-pine-600" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={handleExportExcel}
            className="px-3.5 py-2 rounded-xl border border-line bg-card hover:bg-moss active:scale-[0.97] text-xs font-semibold text-ink flex items-center gap-1.5 cursor-pointer transition-all"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-pine-600" />
            <span>Export Excel</span>
          </button>

          <button
            onClick={() => setIsPdfModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-pine hover:bg-pine-strong active:scale-[0.97] text-on-accent text-xs font-bold shadow-sm shadow-pine-900/20 flex items-center gap-1.5 cursor-pointer transition-all"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Download PDF</span>
          </button>
        </div>
      </div>

      {/* Monthly Money Pulse Summary */}
      <MoneyPulseCard />

      {/* Top Report View Mode Switcher: P&L + Editorial Financial Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-moss/80 dark:bg-moss/40 rounded-2xl border border-line max-w-full">
        {[
          { id: 'pnl', label: 'P&L Statement', badge: 'ITR', icon: Receipt },
          { id: 'overview', label: 'Overview & Runway', icon: ShieldCheck },
          { id: 'cashflow', label: 'Cashflow & Mix', icon: PieIcon },
          { id: 'ratios', label: '16 Ratios & Insights', badge: String(insights.length), icon: Activity },
          { id: 'retro', label: 'Retrospective Audit', icon: Sparkles },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = reportViewMode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setReportViewMode(tab.id as typeof reportViewMode)}
              className={`px-2.5 sm:px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 sm:gap-2 cursor-pointer max-w-full ${
                active
                  ? 'bg-card text-pine-700 dark:text-pine-300 shadow-xs border border-line'
                  : 'text-muted hover:text-ink'
              }`}
            >
              <Icon className="w-3.5 h-3.5 text-pine-text shrink-0" />
              <span>{tab.label}</span>
              {tab.badge && (
                <Badge tone={active ? 'pine' : 'gray'} size="xs">
                  {tab.badge}
                </Badge>
              )}
            </button>
          );
        })}
      </div>

      {/* Timeline Selector Bar */}
      <div className="rounded-2xl border border-line bg-card p-3 sm:p-4 space-y-3 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-moss/80 rounded-xl border border-line">
            {[
              { id: 'this-month', label: 'This Month' },
              { id: 'last-month', label: 'Last Month' },
              { id: 'this-quarter', label: 'This Quarter' },
              { id: 'this-fy', label: 'FY (Apr–Mar)' },
              { id: 'this-cy', label: 'Calendar Year' },
              { id: 'last-12-months', label: 'Last 12M' },
              { id: 'custom', label: 'Custom' },
            ].map((p) => (
              <button
                key={p.id}
                onClick={() => setTimelinePreset(p.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  timelinePreset === p.id
                    ? 'bg-card text-ink font-bold shadow-xs border border-line'
                    : 'text-muted hover:text-ink'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 text-xs text-muted font-medium px-2.5 py-1.5 rounded-xl bg-moss border border-line">
            <Calendar className="w-3.5 h-3.5 text-pine-600" />
            <span>Active: {selectedRange.label}</span>
          </div>
        </div>

        {/* Custom Range Inputs */}
        {timelinePreset === 'custom' && (
          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-line">
            <Input
              type="date"
              label="Start Date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
            />
            <Input
              type="date"
              label="End Date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
            />
          </div>
        )}
      </div>

      {/* REPORT CONTENT */}
      <div id="reports-dossier-capture" className="space-y-6">
        {reportViewMode === 'pnl' && (
          <PnLStatementSection
            currentPeriodTxs={currentPeriodTxs}
            categories={categories}
            assets={assets}
            liabilities={liabilities}
            accounts={accounts}
            selectedRange={selectedRange}
            baseCurrency={baseCurrency}
            numberFormat={numberFormat}
            isPrivacyMode={isPrivacyMode}
            vaultName={activeVault?.name || 'GrowLedger Vault'}
          />
        )}

        {reportViewMode === 'overview' && (
          <div className="space-y-6">
            {/* Visual KPI Cards with Prior-Period Comparison Deltas */}
            <div data-pdf-block className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <span className="font-display font-bold text-xs uppercase tracking-wider text-muted">
                  Period Financial Summary — {selectedRange.label}
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-xs font-mono font-bold text-pine-text">
                    Net Worth: {formatCompactCurrency(currentSummary.netWorth, baseCurrency, numberFormat, isPrivacyMode)}
                  </span>
                  <button
                    type="button"
                    onClick={() => goTo('/health-score')}
                    className="text-xs font-bold text-pine-text hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Health Score</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {[
                  {
                    label: 'Operating Inflow',
                    val: currentSummary.totalIncome,
                    prev: priorSummary.totalIncome,
                    positiveIsGood: true,
                    sub: 'Operating earnings & realized gains',
                    toneClass: 'text-pine-text',
                    borderAccent: 'border-t-2 border-t-pine-600',
                    isPercent: false,
                  },
                  {
                    label: 'Operating Outflow',
                    val: currentSummary.totalExpense,
                    prev: priorSummary.totalExpense,
                    positiveIsGood: false,
                    sub: 'Bills, living costs & discretionary',
                    toneClass: 'text-flare-600',
                    borderAccent: 'border-t-2 border-t-flare-500',
                    isPercent: false,
                  },
                  {
                    label: 'Net Surplus',
                    val: currentSummary.netSavings,
                    prev: priorSummary.netSavings,
                    positiveIsGood: true,
                    sub: 'Retained period cashflow',
                    toneClass: currentSummary.netSavings >= 0 ? 'text-ink' : 'text-flare-600',
                    borderAccent: 'border-t-2 border-t-sky-500',
                    isPercent: false,
                  },
                  {
                    label: 'Savings Rate',
                    val: currentSummary.savingsRate,
                    prev: priorSummary.savingsRate,
                    positiveIsGood: true,
                    sub: 'Target benchmark: 30%+',
                    toneClass: currentSummary.savingsRate >= 20 ? 'text-pine-text' : 'text-mari-600',
                    borderAccent: 'border-t-2 border-t-mari-500',
                    isPercent: true,
                  },
                ].map((kpi) => {
                  const delta = calcDelta(kpi.val, kpi.prev);
                  const hasPrior = Math.abs(kpi.prev) > 0.01;
                  const favorable = kpi.positiveIsGood ? delta.diff >= 0 : delta.diff <= 0;
                  return (
                    <div
                      key={kpi.label}
                      className={`rounded-2xl border border-line ${kpi.borderAccent} bg-card p-4 sm:p-5 shadow-xs min-w-0 flex flex-col justify-between gap-2`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-muted truncate">
                          {kpi.label}
                        </span>
                        {hasPrior && (
                          <Badge tone={favorable ? 'pine' : 'flare'} size="xs">
                            {delta.diff >= 0 ? '▲' : '▼'}{' '}
                            {kpi.isPercent
                              ? `${Math.abs(delta.diff).toFixed(1)} pts`
                              : `${Math.abs(delta.pct).toFixed(0)}%`}
                          </Badge>
                        )}
                      </div>
                      <div className={`font-display font-extrabold num-kpi num ${kpi.toneClass}`}>
                        <AnimatedNumber
                          value={kpi.val}
                          currency={kpi.isPercent ? undefined : baseCurrency}
                          numberFormat={numberFormat}
                          isPercent={kpi.isPercent}
                          isPrivacyMode={isPrivacyMode}
                        />
                      </div>
                      <span className="text-xs text-muted block">{kpi.sub}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Emergency Runway + Forward 30/60/90 Day Ledger */}
            <div data-pdf-block className="rounded-2xl border border-line bg-card p-5 sm:p-6 shadow-sm space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display font-extrabold text-base text-ink">
                      Emergency Runway &amp; Cash Projection
                    </h3>
                    <Badge
                      tone={emergencySurvival.benchmark === 'fortress' ? 'pine' : emergencySurvival.benchmark === 'adequate' ? 'mari' : 'flare'}
                      size="xs"
                    >
                      {emergencySurvival.benchmark === 'fortress'
                        ? 'Fortress (≥ 6 Mos)'
                        : emergencySurvival.benchmark === 'adequate'
                        ? 'Adequate (3–6 Mos)'
                        : 'Fragile (< 3 Mos)'}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted mt-0.5">
                    Unencumbered liquid reserves vs essential living needs &amp; active EMIs
                  </p>
                </div>
                <div className="text-left sm:text-right min-w-0">
                  <span className="text-xs uppercase font-bold tracking-wider text-muted block">Survival Endurance</span>
                  <span className="font-display font-extrabold text-xl sm:text-2xl num text-pine-text break-words">
                    {emergencySurvival.runwayMonths >= 999 ? 'Self-Sustaining' : `${emergencySurvival.runwayMonths.toFixed(1)} Months`}
                  </span>
                </div>
              </div>

              <div className="relative h-3 w-full bg-moss border border-line rounded-full overflow-hidden">
                <div className="absolute top-0 bottom-0 left-[25%] w-0.5 bg-line z-10" />
                <div className="absolute top-0 bottom-0 left-[50%] w-0.5 bg-line z-10" />
                <div
                  className={`h-full rounded-full transition-all duration-700 ${
                    emergencySurvival.benchmark === 'fortress'
                      ? 'bg-pine'
                      : emergencySurvival.benchmark === 'adequate'
                      ? 'bg-amber-500'
                      : 'bg-flare-500'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(3, (Math.min(12, emergencySurvival.runwayMonths) / 12) * 100))}%` }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-card2 border border-line min-w-0">
                  <span className="text-xs font-bold text-muted block">Liquid Reserves</span>
                  <span className="font-display font-extrabold num-card num text-ink block mt-1">
                    {formatCurrency(emergencySurvival.netLiquid, baseCurrency, numberFormat, isPrivacyMode)}
                  </span>
                  <span className="text-[11px] text-muted block mt-0.5">Bank + cash after held funds</span>
                </div>

                <div className="p-3.5 rounded-xl bg-card2 border border-line min-w-0">
                  <span className="text-xs font-bold text-muted block">Monthly Essential Burn</span>
                  <span className="font-display font-extrabold num-card num text-flare-600 block mt-1">
                    {formatCurrency(emergencySurvival.totalMonthlyEssentialOutflow, baseCurrency, numberFormat, isPrivacyMode)}
                  </span>
                  <span className="text-[11px] text-muted block mt-0.5">Essential spend + monthly EMIs</span>
                </div>

                <div
                  className={`p-3.5 rounded-xl border min-w-0 ${
                    emergencySurvival.bufferGap <= 0
                      ? 'bg-pine-soft/40 border-pine/30'
                      : 'bg-flare-soft/40 border-flare-500/30'
                  }`}
                >
                  <span className="text-xs font-bold text-muted block">6-Month Buffer Status</span>
                  <span
                    className={`font-display font-extrabold num-card num block mt-1 ${
                      emergencySurvival.bufferGap <= 0 ? 'text-pine-text' : 'text-flare-600'
                    }`}
                  >
                    {emergencySurvival.bufferGap <= 0
                      ? `+${formatCompactCurrency(Math.abs(emergencySurvival.bufferGap), baseCurrency, numberFormat, isPrivacyMode)}`
                      : `-${formatCompactCurrency(emergencySurvival.bufferGap, baseCurrency, numberFormat, isPrivacyMode)}`}
                  </span>
                  <span className="text-[11px] text-muted block mt-0.5">
                    {emergencySurvival.bufferGap <= 0 ? 'Surplus above 6-mo goal' : 'Shortfall to 6-mo target'}
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-card2 border border-line min-w-0">
                  <span className="text-xs font-bold text-muted block">30 / 60 / 90d Cash Outlook</span>
                  <div className="grid grid-cols-3 gap-1.5 mt-1.5 text-center">
                    {[
                      { label: '30d', val: cashflowStats.proj30 },
                      { label: '60d', val: cashflowStats.proj60 },
                      { label: '90d', val: cashflowStats.proj90 },
                    ].map((p) => (
                      <div key={p.label} className="px-1.5 py-1 rounded-lg bg-moss border border-line/70 min-w-0">
                        <span className="text-[10px] font-bold text-muted block">{p.label}</span>
                        <span className="text-xs font-mono font-bold text-ink truncate block">
                          {formatCompactCurrency(p.val, baseCurrency, numberFormat, isPrivacyMode)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {reportViewMode === 'cashflow' && (
          <div className="space-y-6">
            {/* Multi-Month Chart */}
            <div data-pdf-block className="rounded-2xl border border-line bg-card p-5 sm:p-6 space-y-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-line">
                <div>
                  <h3 className="font-display font-bold text-sm text-ink">6-Month Cashflow Trajectory</h3>
                  <p className="text-xs text-muted mt-0.5">Operating monthly inflows, outflows, and net margin</p>
                </div>
                <div className="flex items-center gap-4 text-xs font-semibold">
                  <span className="flex items-center gap-1.5 text-pine-text"><span className="w-2.5 h-2.5 rounded-sm bg-pine" />Inflow</span>
                  <span className="flex items-center gap-1.5 text-flare-600"><span className="w-2.5 h-2.5 rounded-sm bg-flare-500" />Outflow</span>
                  <span className="flex items-center gap-1.5 text-mari-600"><span className="w-3 h-0.5 bg-mari-500" />Net Margin</span>
                </div>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={multiMonthData} margin={{ top: 15, right: 15, left: -10, bottom: 5 }}>
                    <XAxis dataKey="month" stroke="#888888" fontSize={12} tickLine={false} />
                    <YAxis stroke="#888888" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => formatCompactCurrency(v, baseCurrency, numberFormat, isPrivacyMode)} />
                    <Tooltip
                      formatter={(val: any, name: any) => [formatCurrency(Number(val), baseCurrency, numberFormat, isPrivacyMode), name]}
                      contentStyle={{ backgroundColor: '#161c18', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.09)', fontSize: '12px', color: '#F8FAFC' }}
                    />
                    <Bar dataKey="Income" name="Gross Cash Inflow" fill="#12855a" radius={[4, 4, 0, 0]} maxBarSize={32} />
                    <Bar dataKey="Expense" name="Gross Cash Outflow" fill="#e05252" radius={[4, 4, 0, 0]} maxBarSize={32} />
                    <Line type="monotone" dataKey="Savings" name="Net Cash Margin" stroke="#d97706" strokeWidth={2.5} dot={{ fill: '#d97706', r: 4 }} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Visual Period Variance Cards */}
            <div data-pdf-block className="space-y-3">
              <div className="px-1">
                <h3 className="font-display font-bold text-xs uppercase tracking-wider text-muted">
                  Period Variance Comparison ({selectedRange.label} vs Prior Window)
                </h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {[
                  { label: 'Operating Inflow', cur: currentSummary.totalIncome, prev: priorSummary.totalIncome, positiveIsGood: true },
                  { label: 'Operating Outflow', cur: currentSummary.totalExpense, prev: priorSummary.totalExpense, positiveIsGood: false },
                  { label: 'Net Period Savings', cur: currentSummary.netSavings, prev: priorSummary.netSavings, positiveIsGood: true },
                ].map((row) => {
                  const delta = calcDelta(row.cur, row.prev);
                  const isFavorable = row.positiveIsGood ? delta.pct >= 0 : delta.pct <= 0;
                  return (
                    <div key={row.label} className="rounded-2xl border border-line bg-card p-4 shadow-xs space-y-2 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-muted">{row.label}</span>
                        <Badge tone={isFavorable ? 'pine' : 'flare'} size="xs">
                          {delta.pct >= 0 ? '▲' : '▼'} {formatPercent(Math.abs(delta.pct))}
                        </Badge>
                      </div>
                      <div className="font-display font-extrabold num-card num text-ink">
                        {formatCurrency(row.cur, baseCurrency, numberFormat, isPrivacyMode)}
                      </div>
                      <div className="flex items-center justify-between text-xs text-muted pt-1.5 border-t border-line/60 gap-2">
                        <span>Prior: {formatCompactCurrency(row.prev, baseCurrency, numberFormat, isPrivacyMode)}</span>
                        <span className={`font-mono font-bold ${isFavorable ? 'text-pine-text' : 'text-flare-600'}`}>
                          {delta.diff >= 0 ? '+' : ''}
                          {formatCompactCurrency(delta.diff, baseCurrency, numberFormat, isPrivacyMode)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Category Spend Donut & Ranked Table */}
            <div data-pdf-block className="rounded-2xl border border-line bg-card overflow-hidden shadow-sm">
              <div className="px-4 sm:px-5 py-3.5 border-b border-line bg-moss/40 flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display font-bold text-xs uppercase tracking-wider text-muted">
                  Category Spend Mix ({categoryBreakdown.length} Categories)
                </h3>
                <span className="text-xs font-mono font-bold text-ink break-words">
                  {formatCurrency(currentSummary.totalExpense, baseCurrency, numberFormat, isPrivacyMode)}
                </span>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-line">
                <div className="lg:col-span-5 p-5 h-72 relative flex items-center justify-center">
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-4">
                    <span className="text-xs font-bold text-muted max-w-[116px] truncate">
                      {hoveredCategory ? hoveredCategory.name : 'Total Outflow'}
                    </span>
                    <span className="font-display font-extrabold text-[clamp(0.875rem,3.6vw,1.2rem)] max-w-[116px] leading-tight break-words text-ink num mt-0.5">
                      {formatCurrency(hoveredCategory ? hoveredCategory.amount : currentSummary.totalExpense, baseCurrency, numberFormat, isPrivacyMode)}
                    </span>
                    {hoveredCategory && (
                      <span className="text-xs font-bold text-pine-text">{hoveredCategory.pct.toFixed(1)}%</span>
                    )}
                  </div>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryBreakdown}
                        dataKey="amount"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={64}
                        outerRadius={90}
                        paddingAngle={3}
                        onMouseEnter={(data) => {
                          const share = currentSummary.totalExpense > 0 ? (data.amount / currentSummary.totalExpense) * 100 : 0;
                          setHoveredCategory({ name: data.name, amount: data.amount, pct: share });
                        }}
                        onMouseLeave={() => setHoveredCategory(null)}
                      >
                        {categoryBreakdown.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="lg:col-span-7 divide-y divide-line/60 max-h-72 overflow-y-auto custom-scrollbar">
                  {categoryBreakdown.length === 0 ? (
                    <div className="p-8 text-center text-sm text-muted">No operating expenses recorded in this window.</div>
                  ) : (
                    categoryBreakdown.map((item) => {
                      const share = currentSummary.totalExpense > 0 ? (item.amount / currentSummary.totalExpense) * 100 : 0;
                      return (
                        <div key={item.id} className="px-4 py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-3 text-xs hover:bg-moss/30">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                            <span className="font-bold text-ink truncate">{item.name}</span>
                            <span className="text-[11px] text-muted shrink-0">{item.isEssential ? 'Essential' : 'Discretionary'}</span>
                          </div>
                          <div className="flex items-center gap-2 sm:gap-3 max-w-full sm:shrink-0 font-mono ml-auto">
                            <span className="font-bold text-ink tabular-nums break-words text-right">
                              {formatCurrency(item.amount, baseCurrency, numberFormat, isPrivacyMode)}
                            </span>
                            <span className="w-12 text-right font-bold text-pine-text tabular-nums shrink-0">{share.toFixed(1)}%</span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {reportViewMode === 'ratios' && (
          <div className="space-y-6">
            {/* Concise Actionable Insights Strip */}
            <div data-pdf-block className="rounded-2xl border border-line bg-card overflow-hidden shadow-sm">
              <div className="px-4 sm:px-5 py-3.5 border-b border-line bg-moss/40 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-mari-600" />
                  <h3 className="font-display font-bold text-xs uppercase tracking-wider text-muted">
                    Financial Intelligence Flags
                  </h3>
                </div>
                <Badge tone={insights.some((i) => i.severity === 'critical') ? 'flare' : 'pine'} size="xs">
                  {insights.length} Active
                </Badge>
              </div>
              {insights.length === 0 ? (
                <div className="p-5 text-sm text-muted flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-pine-text" />
                  <span>Zero red flags across budgets, overdrafts, custodial funds, and bills.</span>
                </div>
              ) : (
                <div className="divide-y divide-line/60">
                  {insights.map((insight) => (
                    <div key={insight.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-moss/25">
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          {insight.severity === 'critical' && <AlertTriangle className="w-4 h-4 text-flare-600 shrink-0" />}
                          {insight.severity === 'warning' && <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />}
                          {insight.severity === 'positive' && <CheckCircle className="w-4 h-4 text-pine-600 shrink-0" />}
                          {insight.severity === 'info' && <Info className="w-4 h-4 text-sky-600 shrink-0" />}
                          <span className="font-bold text-sm text-ink">{insight.title}</span>
                          {insight.metric && (
                            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-moss border border-line text-ink">
                              {insight.metric}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted">{insight.description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => goTo(insight.targetRoute)}
                        className="px-3 py-1.5 rounded-xl border border-line bg-card2 hover:bg-moss text-xs font-bold text-pine-text flex items-center gap-1 cursor-pointer shrink-0 self-start sm:self-center"
                      >
                        <span>{insight.actionLabel}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Color-Coded 16-Ratio Diagnostic Tiles */}
            {(() => {
              type RatioTile = {
                id: string;
                group: 'Cashflow & Savings' | 'Safety & Liquidity' | 'Debt & Solvency' | 'Habits & Wealth';
                name: string;
                val: string;
                target: string;
                formula: string;
                meta: { tone: 'pine' | 'mari' | 'flare' | 'gray'; label: string };
                progressPct?: number;
                route?: string;
                routeLabel?: string;
              };

              const ratioTiles: RatioTile[] = [
                {
                  id: 'savingsRate',
                  group: 'Cashflow & Savings',
                  name: 'Savings Rate',
                  val: `${ratios.savingsRate.toFixed(1)}%`,
                  target: 'Target ≥ 30%',
                  formula: '(Income − Outflow) ÷ Income',
                  meta: getRatioMeta('savingsRate'),
                  progressPct: Math.max(0, Math.min(100, ratios.savingsRate)),
                  route: '/health-score',
                  routeLabel: 'Health Score',
                },
                {
                  id: 'expenseToIncome',
                  group: 'Cashflow & Savings',
                  name: 'Expense-to-Income',
                  val: `${(ratios.expenseToIncomeRatio * 100).toFixed(0)}%`,
                  target: 'Target ≤ 70%',
                  formula: 'Operating Spend ÷ Operating Inflow',
                  meta: getRatioMeta('expenseToIncome'),
                  progressPct: Math.max(0, Math.min(100, ratios.expenseToIncomeRatio * 100)),
                },
                {
                  id: 'investmentRate',
                  group: 'Cashflow & Savings',
                  name: 'Investment Rate',
                  val: `${ratios.investmentRate.toFixed(1)}%`,
                  target: 'Target ≥ 20%',
                  formula: 'Net SIP & Capital Allocation %',
                  meta: getRatioMeta('investmentRate'),
                  progressPct: Math.max(0, Math.min(100, ratios.investmentRate * 2)),
                  route: '/assets',
                  routeLabel: 'Assets',
                },
                {
                  id: 'burnRate',
                  group: 'Cashflow & Savings',
                  name: 'Monthly Burn Rate',
                  val: formatCompactCurrency(ratios.burnRateMonthly, baseCurrency, numberFormat, isPrivacyMode),
                  target: '30-Day Velocity',
                  formula: 'Average monthly living outflow + EMIs',
                  meta: { tone: 'gray', label: 'Velocity' },
                },
                {
                  id: 'liquidRunway',
                  group: 'Safety & Liquidity',
                  name: 'Liquid Runway',
                  val: ratios.runwayMonths >= 999 ? 'Self-Sustaining' : `${ratios.runwayMonths.toFixed(1)} mos`,
                  target: 'Target ≥ 6 mos',
                  formula: 'Liquid Cash ÷ Net Monthly Burn',
                  meta: getRatioMeta('liquidRunway'),
                  progressPct: ratios.runwayMonths >= 999 ? 100 : Math.min(100, (ratios.runwayMonths / 6) * 100),
                },
                {
                  id: 'emergencyBuffer',
                  group: 'Safety & Liquidity',
                  name: 'Emergency Buffer',
                  val: ratios.emergencyFundCoverageMonths >= 999 ? 'Fully Funded' : `${ratios.emergencyFundCoverageMonths.toFixed(1)} mos`,
                  target: 'Target ≥ 6 mos',
                  formula: 'Months covered by liquid cash',
                  meta: getRatioMeta('emergencyBuffer'),
                  progressPct: ratios.emergencyFundCoverageMonths >= 999 ? 100 : Math.min(100, (ratios.emergencyFundCoverageMonths / 6) * 100),
                },
                {
                  id: 'liquidityRatio',
                  group: 'Safety & Liquidity',
                  name: 'Liquidity Ratio',
                  val: ratios.liquidityRatio === -1 ? 'Debt-Free' : `${ratios.liquidityRatio.toFixed(2)}x`,
                  target: 'Target ≥ 2.0x',
                  formula: 'Liquid Funds ÷ Immediate Obligations',
                  meta: getRatioMeta('liquidityRatio'),
                  progressPct: ratios.liquidityRatio === -1 ? 100 : Math.min(100, (ratios.liquidityRatio / 3) * 100),
                },
                {
                  id: 'peopleNet',
                  group: 'Safety & Liquidity',
                  name: 'People Ledger Net',
                  val: formatCompactCurrency(ratios.peopleNetPosition, baseCurrency, numberFormat, isPrivacyMode),
                  target: 'Lent − Borrowed − Held',
                  formula: 'Net balance across contacts',
                  meta: getRatioMeta('peopleNet'),
                  route: '/people',
                  routeLabel: 'People',
                },
                {
                  id: 'debtToIncome',
                  group: 'Debt & Solvency',
                  name: 'Debt-to-Income (DTI)',
                  val: ratios.debtToIncomeRatio === 0 ? '0% (Free)' : `${(ratios.debtToIncomeRatio * 100).toFixed(0)}%`,
                  target: 'Target ≤ 30%',
                  formula: 'Monthly Debt Service ÷ Monthly Income',
                  meta: getRatioMeta('debtToIncome'),
                  progressPct: Math.min(100, ratios.debtToIncomeRatio * 100),
                  route: '/assets?tab=liabilities',
                  routeLabel: 'Loans',
                },
                {
                  id: 'assetCoverage',
                  group: 'Debt & Solvency',
                  name: 'Asset Coverage',
                  val: ratios.assetToDebtRatio === -1 ? 'Debt-Free (∞)' : `${ratios.assetToDebtRatio.toFixed(1)}x`,
                  target: 'Target ≥ 3.0x',
                  formula: 'Total Assets ÷ Total Debt',
                  meta: getRatioMeta('assetCoverage'),
                  progressPct: ratios.assetToDebtRatio === -1 ? 100 : Math.min(100, (ratios.assetToDebtRatio / 3) * 100),
                  route: '/assets',
                  routeLabel: 'Portfolio',
                },
                {
                  id: 'recurringSpend',
                  group: 'Debt & Solvency',
                  name: 'Recurring Spend %',
                  val: `${ratios.recurringExpenseRatio.toFixed(0)}%`,
                  target: 'Target ≤ 30%',
                  formula: 'Fixed Bills & Subscriptions Share',
                  meta: getRatioMeta('recurringSpend'),
                  progressPct: Math.min(100, ratios.recurringExpenseRatio),
                  route: '/plans',
                  routeLabel: 'Bills',
                },
                {
                  id: 'netWorth',
                  group: 'Debt & Solvency',
                  name: 'Net Worth Position',
                  val: formatCompactCurrency(currentSummary.netWorth, baseCurrency, numberFormat, isPrivacyMode),
                  target: 'Assets − Liabilities',
                  formula: 'Total Owned Wealth after debt',
                  meta: getRatioMeta('netWorth'),
                },
                {
                  id: 'essentialSpend',
                  group: 'Habits & Wealth',
                  name: 'Essential Spend Share',
                  val: `${ratios.essentialSpendRatio.toFixed(0)}%`,
                  target: 'Target ≤ 50%',
                  formula: 'Needs as a share of operating spend',
                  meta: getRatioMeta('essentialSpend'),
                  progressPct: Math.min(100, ratios.essentialSpendRatio),
                  route: '/budgets',
                  routeLabel: 'Budgets',
                },
                {
                  id: 'discretionary',
                  group: 'Habits & Wealth',
                  name: 'Discretionary %',
                  val: `${ratios.discretionarySpendRatio.toFixed(0)}%`,
                  target: 'Target ≤ 30%',
                  formula: 'Lifestyle & non-essential share',
                  meta: getRatioMeta('discretionary'),
                  progressPct: Math.min(100, ratios.discretionarySpendRatio),
                },
                {
                  id: 'avgDailySpend',
                  group: 'Habits & Wealth',
                  name: 'Average Daily Spend',
                  val: formatCompactCurrency(ratios.averageDailySpend, baseCurrency, numberFormat, isPrivacyMode),
                  target: 'Daily Pace',
                  formula: 'Operating Spend ÷ Days in window',
                  meta: { tone: 'gray', label: 'Pace' },
                },
                {
                  id: 'avgTicketSize',
                  group: 'Habits & Wealth',
                  name: 'Average Ticket Size',
                  val: formatCompactCurrency(ratios.averageTransactionSize, baseCurrency, numberFormat, isPrivacyMode),
                  target: 'Per Expense',
                  formula: 'Mean amount per expense entry',
                  meta: { tone: 'gray', label: 'Per Entry' },
                },
              ];

              const groups: Array<RatioTile['group']> = [
                'Cashflow & Savings',
                'Safety & Liquidity',
                'Debt & Solvency',
                'Habits & Wealth',
              ];

              const counts = {
                pine: ratioTiles.filter((r) => r.meta.tone === 'pine').length,
                mari: ratioTiles.filter((r) => r.meta.tone === 'mari').length,
                flare: ratioTiles.filter((r) => r.meta.tone === 'flare').length,
              };

              const visibleTiles = ratioToneFilter === 'all'
                ? ratioTiles
                : ratioTiles.filter((r) => r.meta.tone === ratioToneFilter);

              const borderForTone = (tone: RatioTile['meta']['tone']) => {
                if (tone === 'pine') return 'border-l-4 border-l-pine-600 bg-pine-soft/15';
                if (tone === 'mari') return 'border-l-4 border-l-amber-500 bg-amber-500/5';
                if (tone === 'flare') return 'border-l-4 border-l-flare-500 bg-flare-soft/20';
                return 'border-l-4 border-l-line bg-card';
              };

              const barForTone = (tone: RatioTile['meta']['tone']) => {
                if (tone === 'pine') return 'bg-pine';
                if (tone === 'mari') return 'bg-amber-500';
                if (tone === 'flare') return 'bg-flare-500';
                return 'bg-muted';
              };

              return (
                <div data-pdf-block className="space-y-5">
                  {/* Ratio Health Filter Header */}
                  <div className="rounded-2xl border border-line bg-card p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="font-display font-extrabold text-sm text-ink">
                        16 Financial Health &amp; Solvency Ratios
                      </h3>
                      <p className="text-xs text-muted mt-0.5">
                        Color-coded diagnostics for {selectedRange.label} — tap any linked tile to jump straight to details.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[
                        { id: 'all' as const, label: `All (${ratioTiles.length})` },
                        { id: 'pine' as const, label: `Healthy (${counts.pine})` },
                        { id: 'mari' as const, label: `Watch (${counts.mari})` },
                        { id: 'flare' as const, label: `Action (${counts.flare})` },
                      ].map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setRatioToneFilter(f.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                            ratioToneFilter === f.id
                              ? 'bg-pine text-on-accent border-pine-700 shadow-xs'
                              : 'bg-card2 text-muted border-line hover:text-ink'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {groups.map((grp) => {
                    const groupTiles = visibleTiles.filter((t) => t.group === grp);
                    if (groupTiles.length === 0) return null;
                    return (
                      <div key={grp} className="space-y-2.5">
                        <div className="px-1 flex items-center justify-between">
                          <span className="text-xs font-bold uppercase tracking-wider text-muted">{grp}</span>
                          <span className="text-[11px] text-muted">{groupTiles.length} metrics</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
                          {groupTiles.map((tile) => (
                            <div
                              key={tile.id}
                              className={`rounded-2xl border border-line ${borderForTone(tile.meta.tone)} p-4 shadow-xs flex flex-col justify-between gap-2.5 min-w-0`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <span className="text-xs font-bold text-ink leading-snug">{tile.name}</span>
                                <Badge tone={tile.meta.tone} size="xs">{tile.meta.label}</Badge>
                              </div>

                              <div className="flex items-baseline justify-between gap-2">
                                <span className="font-display font-extrabold num-card num text-ink">
                                  {tile.val}
                                </span>
                                <span className="text-[11px] font-semibold text-muted shrink-0">
                                  {tile.target}
                                </span>
                              </div>

                              {typeof tile.progressPct === 'number' && (
                                <div className="h-1.5 w-full rounded-full bg-moss overflow-hidden">
                                  <div
                                    className={`h-full rounded-full transition-all duration-500 ${barForTone(tile.meta.tone)}`}
                                    style={{ width: `${Math.max(4, Math.min(100, tile.progressPct))}%` }}
                                  />
                                </div>
                              )}

                              <div className="flex items-center justify-between gap-2 pt-1 border-t border-line/50 text-[11px] text-muted">
                                <span className="truncate">{tile.formula}</span>
                                {tile.route && tile.routeLabel && (
                                  <button
                                    type="button"
                                    onClick={() => goTo(tile.route!)}
                                    className="font-bold text-pine-text hover:underline shrink-0 inline-flex items-center gap-0.5 cursor-pointer"
                                  >
                                    <span>{tile.routeLabel}</span>
                                    <ArrowRight className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        )}

        {reportViewMode === 'retro' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <p className="text-sm text-muted">
                Post-mortem audit of closed period: strengths, spending leakages, and tactical actions.
              </p>
              <div className="flex flex-wrap items-center gap-1 p-1 bg-moss/80 rounded-xl border border-line text-xs font-semibold self-start sm:self-auto max-w-full">
                {[
                  { id: 'prev-month', label: 'Previous Month' },
                  { id: 'prev-quarter', label: 'Previous Quarter' },
                  { id: 'prev-year', label: 'Previous Year' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setRetroPeriod(opt.id as typeof retroPeriod)}
                    className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                      retroPeriod === opt.id
                        ? 'bg-card text-ink font-bold shadow-xs border border-line'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div data-pdf-block className="rounded-2xl border border-line bg-card overflow-hidden shadow-sm">
              <div className="px-4 sm:px-5 py-4 border-b border-line bg-moss/40 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-bold text-muted uppercase block">Audited Window</span>
                  <span className="font-bold text-sm text-ink">{retroData.label}</span>
                </div>
                <div className="flex flex-wrap items-center gap-3 sm:gap-5 text-xs font-semibold">
                  <div>
                    <span className="text-muted block">Inflows</span>
                    <span className="font-mono font-bold text-pine-text">+{formatCompactCurrency(retroData.inc, baseCurrency, numberFormat, isPrivacyMode)}</span>
                  </div>
                  <div>
                    <span className="text-muted block">Outflows</span>
                    <span className="font-mono font-bold text-flare-600">−{formatCompactCurrency(retroData.exp, baseCurrency, numberFormat, isPrivacyMode)}</span>
                  </div>
                  <div>
                    <span className="text-muted block">Net Savings</span>
                    <span className={`font-mono font-bold ${retroData.netSav >= 0 ? 'text-pine-text' : 'text-flare-600'}`}>
                      {formatCompactCurrency(retroData.netSav, baseCurrency, numberFormat, isPrivacyMode)} ({retroData.savRate.toFixed(1)}%)
                    </span>
                  </div>
                </div>
              </div>

              {!retroData.hasData ? (
                <div className="p-8 text-center space-y-2">
                  <p className="font-display font-bold text-base text-ink">
                    No transactions found for {retroData.label}
                  </p>
                  <p className="text-xs text-muted max-w-md mx-auto leading-relaxed">
                    {retroData.totalVaultTxCount === 0
                      ? 'This vault is brand new with zero transactions. Add income or expense entries first so GrowLedger can generate an accurate retrospective audit.'
                      : 'There are no recorded transactions inside this closed window. Try switching to another period or adding entries.'}
                  </p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-line">
                    <div className="p-5 space-y-2.5">
                      <div className="flex items-center gap-2 text-pine-text font-bold text-xs uppercase tracking-wider">
                        <CheckCircle className="w-4 h-4" />
                        <span>What Went Right</span>
                      </div>
                      <ul className="space-y-2 text-xs text-ink/85">
                        {retroData.rights.map((r, i) => (
                          <li key={i} className="flex items-start gap-2 leading-relaxed">
                            <span className="text-pine-text font-bold">•</span>
                            <span>{r}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-5 space-y-2.5">
                      <div className="flex items-center gap-2 text-flare-600 font-bold text-xs uppercase tracking-wider">
                        <AlertCircle className="w-4 h-4" />
                        <span>Leakages &amp; Risks</span>
                      </div>
                      <ul className="space-y-2 text-xs text-ink/85">
                        {retroData.wrongs.map((w, i) => (
                          <li key={i} className="flex items-start gap-2 leading-relaxed">
                            <span className="text-flare-600 font-bold">•</span>
                            <span>{w}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="p-5 border-t border-line bg-moss/25 space-y-2">
                    <span className="text-xs font-bold text-mari-700 dark:text-mari-300 uppercase tracking-wider block">
                      Action Plan for Next Period
                    </span>
                    <div className="space-y-1.5 text-xs text-ink/85">
                      {retroData.prescriptions.map((p, i) => (
                        <div key={i} className="flex items-start gap-2">
                          <ArrowRight className="w-3.5 h-3.5 text-mari-600 shrink-0 mt-0.5" />
                          <span>{p}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>


      {/* Comprehensive PDF Export Modal */}
      {isPdfModalOpen && activeVault && (
        <PdfExportModal
          isOpen={isPdfModalOpen}
          onClose={() => setIsPdfModalOpen(false)}
          vault={activeVault}
          periodLabel={selectedRange.label}
          transactions={currentPeriodTxs}
          categories={categories}
          accounts={accounts}
          assets={assets}
          liabilities={liabilities}
          plannedExpenses={plannedExpenses || []}
          peopleLedger={peopleLedger}
          summary={currentSummary}
          ratios={computedRatiosArray}
        />
      )}
    </div>
  );
};
