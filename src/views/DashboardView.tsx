import React, { lazy, Suspense, useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useVault } from '../context/VaultContext';
import { usePrivacy } from '../context/PrivacyContext';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { AnimatedNumber } from '../components/common/AnimatedNumber';
import { Modal } from '../components/common/Modal';

const QuickAddModal = lazy(() =>
  import('../components/transactions/QuickAddModal').then((m) => ({ default: m.QuickAddModal }))
);
import { DashboardSkeleton } from '../ui/Skeleton';
import { HouseholdCashCard } from '../components/household/HouseholdCashCard';
import { DueTodayStrip } from '../components/common/DueTodayStrip';
import { MoneyPulseCard } from '../components/dashboard/MoneyPulseCard';
import { formatCurrency, formatCompactCurrency } from '../utils/formatters';
import { computeDerivedFinancials } from '../utils/financials';
import { isOperatingExpenseTx } from '../domain/moneyEngine';
import { isTouchOrMobileViewport } from '../utils/runtime';
import type { Category } from '../types';
import {
  ArrowUpRight,
  ArrowDownLeft,
  ArrowLeftRight,
  Plus,
  TrendingUp,
  TrendingDown,
  Landmark,
  Coins,
  CreditCard,
  Smartphone,
  BarChart3,
  Calendar,
  CalendarClock,
  Lock,
  Send,
  Users,
  Bell,
  SlidersHorizontal,
  Sparkles,
  PieChart,
  Command,
  Keyboard,
  ArrowRight,
  Target,
  Wallet,
  X,
} from 'lucide-react';
import { computeFinancialInsights, type FinancialInsight } from '../services/insights';
import { NetWorthAreaSvgChart } from '../components/charts/GrowSvgCharts';

export const DashboardView: React.FC = () => {
  const navigate = useNavigate();
  const goTo = (route: string) => navigate(route.startsWith('#') ? route.slice(1) : route);

  const { activeVault, accounts, transactions, categories, peopleLedger, budgets, goals, assets, liabilities, plannedExpenses, isDecrypting } =
    useVault();
  const { isPrivacyMode, togglePrivacy } = usePrivacy();

  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [quickAddType, setQuickAddType] = useState<'expense' | 'income' | 'transfer'>('expense');
  const [isBreakdownOpen, setIsBreakdownOpen] = useState(false);
  const [isSpendableWhyOpen, setIsSpendableWhyOpen] = useState(false);
  const [netWorthMode, setNetWorthMode] = useState<'total' | 'liquid'>('total');
  const [showLiquidCash, setShowLiquidCash] = useState<boolean>(() => {
    return typeof localStorage !== 'undefined' ? localStorage.getItem('khataghar_hero_show_liquid') !== 'false' : true;
  });

  const toggleShowLiquidCash = () => {
    setShowLiquidCash((prev) => {
      const next = !prev;
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('khataghar_hero_show_liquid', String(next));
      }
      return next;
    });
  };

  const baseCurrency = activeVault?.currency || 'INR';
  const numberFormat = activeVault?.numberFormat || 'indian';

  // Visible accounts on dashboard (excludes accounts where isVisibleOnDashboard === false)
  const visibleAccounts = useMemo(() => accounts.filter((a) => a.isVisibleOnDashboard !== false), [accounts]);
  const isTouchMobile = isTouchOrMobileViewport();

  // Compute all derived financials & 8-month series via unified moneyEngine
  const d = useMemo(
    () =>
      computeDerivedFinancials(
        accounts,
        transactions,
        peopleLedger,
        budgets,
        assets,
        liabilities,
        goals,
        plannedExpenses,
        categories,
        baseCurrency,
        activeVault?.exchangeRates || {}
      ),
    [accounts, transactions, peopleLedger, budgets, assets, liabilities, goals, plannedExpenses, categories, baseCurrency, activeVault?.exchangeRates]
  );

  // Liquid Net Worth calculation (pure liquid cash/bank minus short term credit, excluding illiquid property/gold)
  const liquidNetWorth = useMemo(() => {
    return d.liquidBalance - d.creditOutstanding - d.reservedTotal + d.givenOutTotal;
  }, [d]);


  // Delta net worth vs previous month
  const deltaNW = useMemo(() => {
    const s = d.series;
    return s.length > 1 ? s[s.length - 1].netWorth - s[s.length - 2].netWorth : 0;
  }, [d.series]);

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
      plannedExpenses,
      baseCurrency,
      numberFormat,
      isPrivacyMode,
    });
  }, [accounts, transactions, budgets, categories, peopleLedger, assets, liabilities, plannedExpenses, baseCurrency, numberFormat, isPrivacyMode]);

  const [dismissedInsightIds, setDismissedInsightIds] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem('khataghar_dismissed_insights');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const handleCardSpotlight = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  const dismissInsight = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setDismissedInsightIds((prev) => {
      const updated = [...new Set([...prev, id])];
      try {
        localStorage.setItem('khataghar_dismissed_insights', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const dismissAllActionable = () => {
    const allIds = actionableInsights.map((a) => a.id);
    setDismissedInsightIds((prev) => {
      const updated = [...new Set([...prev, ...allIds])];
      try {
        localStorage.setItem('khataghar_dismissed_insights', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  // Only actionable items (critical & warning) that are not dismissed show on the top notification banner
  const actionableInsights = useMemo(() => {
    return insights.filter(
      (i) => (i.severity === 'critical' || i.severity === 'warning') && !dismissedInsightIds.includes(i.id)
    );
  }, [insights, dismissedInsightIds]);

  // Account helper mapping
  const accountHeldMap = useMemo(() => {
    const map = new Map<string, number>();
    peopleLedger
      .filter((p) => p.status !== 'closed' && (p.type === 'holding' || p.type === 'borrowed') && p.accountId && p.heldInType !== 'asset')
      .forEach((p) => {
        const settled = (p.settlements || []).reduce((s, st) => s + st.amount, 0);
        const rem = Math.max(0, p.amount - settled);
        map.set(p.accountId!, (map.get(p.accountId!) || 0) + rem);
      });
    return map;
  }, [peopleLedger]);

  const catMap = useMemo(() => new Map<string, Category>(categories.map((c) => [c.id, c])), [categories]);
  const accMap = useMemo(() => new Map<string, any>(accounts.map((a) => [a.id, a])), [accounts]);

  const activePeopleEntries = useMemo(() => {
    return peopleLedger.filter((p) => p.status !== 'closed').slice(0, 5);
  }, [peopleLedger]);

  const recentEntries = useMemo(() => {
    const txItems = transactions.map((tx) => ({
      kind: 'tx' as const,
      id: `tx-${tx.id}`,
      date: tx.date,
      sortKey: `${tx.date}|${tx.updatedAt || tx.id}`,
      tx,
    }));
    const peopleItems = peopleLedger.map((p) => ({
      kind: 'people' as const,
      id: `pl-${p.id}`,
      date: p.date,
      sortKey: `${p.date}|${p.updatedAt || p.id}`,
      person: p,
    }));
    return [...txItems, ...peopleItems]
      .sort((a, b) => b.date.localeCompare(a.date) || b.sortKey.localeCompare(a.sortKey))
      .slice(0, 6);
  }, [transactions, peopleLedger]);

  // Categorized breakdown for Monthly Outflow Breakdown modal (current month operating expenses, split-aware)
  const categoryBreakdown = useMemo(() => {
    const now = new Date();
    const curMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const spendMap = new Map<string, { id: string; name: string; amount: number; color: string }>();
    const addSlice = (catId: string | undefined, amt: number) => {
      const cat = catId ? catMap.get(catId) : undefined;
      const name = cat?.name || 'Uncategorized';
      const color = cat?.color || '#12855a';
      const id = cat?.id || name;
      const existing = spendMap.get(id) || { id, name, amount: 0, color };
      spendMap.set(id, { ...existing, amount: existing.amount + amt });
    };
    transactions
      .filter((t) => {
        const effMonth = t.accrualMonth || (t.date || '').slice(0, 7);
        return effMonth === curMonthPrefix && isOperatingExpenseTx(t, catMap);
      })
      .forEach((t) => {
        if (t.splits && t.splits.length > 0) {
          t.splits.forEach((s) => addSlice(s.categoryId, s.amount));
        } else {
          addSlice(t.categoryId, t.amount);
        }
      });
    return Array.from(spendMap.values()).sort((a, b) => b.amount - a.amount);
  }, [transactions, catMap]);

  const getAccountTypeIcon = (type: string) => {
    switch (type) {
      case 'bank':
        return <Landmark className="w-4 h-4" />;
      case 'cash':
        return <Coins className="w-4 h-4" />;
      case 'credit_card':
        return <CreditCard className="w-4 h-4" />;
      case 'wallet':
        return <Smartphone className="w-4 h-4" />;
      default:
        return <Landmark className="w-4 h-4" />;
    }
  };

  const currentMonthLabel = useMemo(() => {
    return new Intl.DateTimeFormat('en-IN', { month: 'short', year: 'numeric' }).format(new Date());
  }, []);

  if (isDecrypting) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-4 w-full max-w-[1600px] mx-auto px-1 sm:px-2 pb-12 anim-fade">
      {/* 0. FINANCIAL INTELLIGENCE LIVING ALERT BANNER */}
      {actionableInsights.length > 0 && (
        <div className="w-full rounded-2xl border border-mari-400/50 bg-mari-100/75 dark:bg-mari-950/40 p-4 shadow-xs anim-fade-up">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div
                className={`w-8 h-8 rounded-xl grid place-items-center shrink-0 mt-0.5 ${
                  actionableInsights.some((a) => a.severity === 'critical')
                    ? 'bg-flare-100 text-flare-600 dark:bg-flare-950 dark:text-flare-400 border border-flare-500/30'
                    : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400 border border-amber-500/30'
                }`}
              >
                <Bell className="w-4 h-4" />
              </div>
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-ink">
                    {actionableInsights.length} item{actionableInsights.length > 1 ? 's' : ''} require attention
                  </span>
                  <span className="text-xs font-semibold text-muted">
                    · Financial Insight
                  </span>
                </div>
                <p className="text-xs font-bold text-ink truncate">
                  {actionableInsights[0].title}
                </p>
                <p className="text-sm text-muted leading-relaxed line-clamp-2 sm:line-clamp-none">
                  {actionableInsights[0].description}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
              <button
                onClick={() => goTo(actionableInsights[0].targetRoute)}
                className="px-3.5 py-2 rounded-xl bg-card border border-line text-xs font-bold text-ink hover:bg-moss active:scale-95 transition-all shadow-xs cursor-pointer"
              >
                {actionableInsights[0].actionLabel}
              </button>
              <button
                onClick={() => goTo('/reports')}
                className="px-3.5 py-2 rounded-xl bg-pine hover:bg-pine-strong text-on-accent text-xs font-bold active:scale-95 transition-all shadow-xs flex items-center gap-1 cursor-pointer"
              >
                <span>View in Reports Hub</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={dismissAllActionable}
                className="p-2 rounded-xl hover:bg-black/10 text-muted hover:text-ink transition-colors cursor-pointer"
                title="Dismiss alerts"
                aria-label="Dismiss all notifications"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* If multiple actionable insights, list each one clearly without '+1 more' hiding */}
          {actionableInsights.length > 1 && (
            <div className="mt-3 pt-3 border-t border-mari-400/30 flex flex-wrap gap-2 items-center">
              <span className="text-xs font-bold uppercase tracking-wider text-muted">
                Also flagged:
              </span>
              {actionableInsights.slice(1).map((item) => (
                <div
                  key={item.id}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-card/80 border border-line text-xs font-medium text-ink hover:border-pine-400 transition-colors"
                >
                  <button
                    onClick={() => goTo(item.targetRoute)}
                    className="inline-flex items-center gap-1.5 cursor-pointer hover:text-pine-700"
                    title={item.description}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-mari-600" />
                    <span className="font-semibold">{item.title}</span>
                    <ArrowRight className="w-3 h-3 text-muted" />
                  </button>
                  <button
                    onClick={(e) => dismissInsight(item.id, e)}
                    className="ml-1 text-muted hover:text-flare-600 cursor-pointer p-0.5 rounded"
                    title="Dismiss alert"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 0.5 DUE TODAY 1-TAP STRIP */}
      <DueTodayStrip />

      {/* BAND 1: PRIMARY BENTO PAIR (HERO LIQUID CASH + NET WORTH 8M) */}
      <div
        data-bento-band="primary"
        className="grid grid-cols-1 xl:grid-cols-12 group-data-[sidebar-collapsed=true]/shell:lg:grid-cols-12 gap-4 items-stretch"
      >
        <div className="xl:col-span-5 group-data-[sidebar-collapsed=true]/shell:lg:col-span-5 flex flex-col min-w-0">
          {/* 1. HERO WEAVE CARD (PaisaBook Exact Signature) */}
          <section className="hero-weave hero-sheen gl-ambient-gradient relative overflow-hidden rounded-2xl text-pine-50 p-4 sm:p-5 h-full flex flex-col justify-between anim-fade-up shadow-lg shadow-pine-900/25">
            <div className="rupee-watermark">₹</div>
            <div className="relative h-full flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs uppercase tracking-[0.14em] font-semibold text-pine-200 min-w-0">
                    <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                    <span>{currentMonthLabel} · {showLiquidCash ? 'Total Liquid Cash' : 'Available to spend'}</span>
                  </div>
                  <button
                    type="button"
                    onClick={toggleShowLiquidCash}
                    className="min-h-[44px] text-xs font-bold px-3 py-1 rounded-full bg-white/15 hover:bg-white/25 text-pine-100 transition-colors cursor-pointer border border-white/20 flex items-center gap-1.5 shrink-0"
                    title="Toggle between Available to spend and Total Liquid Cash"
                  >
                    <Wallet className="w-3 h-3 text-pine-200" />
                    <span>{showLiquidCash ? 'Show Spendable' : 'Show Liquid Cash'}</span>
                  </button>
                </div>

                <div className="gl-mask-rise font-display font-extrabold text-[clamp(1.65rem,2.6vw,2.35rem)] leading-tight num tracking-tight mt-1 text-white min-w-0 break-words">
            <AnimatedNumber
              value={showLiquidCash ? d.liquidBalance : d.availableToSpend}
              currency={baseCurrency}
              numberFormat={numberFormat}
              isPrivacyMode={isPrivacyMode}
              decimals={2}
            />
          </div>

          <div className="text-xs text-pine-200/90 font-medium mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
            {transactions.length === 0 && peopleLedger.length === 0 ? (
              <span>No entries yet — tap Record Entry to add your first transaction.</span>
            ) : transactions.length === 0 ? (
              <span>
                {peopleLedger.length} people ledger {peopleLedger.length === 1 ? 'entry' : 'entries'} active ·{' '}
                <b className="text-white num">{formatCompactCurrency(d.availableToSpend, baseCurrency, numberFormat, isPrivacyMode)}</b> left to spend.
              </span>
            ) : (
              <span>
                This month: <b className="text-white num">{formatCompactCurrency(d.thisMonthIncome, baseCurrency, numberFormat, isPrivacyMode)}</b> in,{' '}
                <b className="text-white num">{formatCompactCurrency(d.thisMonthExpense, baseCurrency, numberFormat, isPrivacyMode)}</b> out,{' '}
                <b className="text-white num">{formatCompactCurrency(d.availableToSpend, baseCurrency, numberFormat, isPrivacyMode)}</b> left to spend.
              </span>
            )}
            <button
              type="button"
              onClick={() => setIsSpendableWhyOpen(true)}
              className="min-h-[44px] inline-flex items-center px-1.5 underline text-pine-100 hover:text-white font-semibold cursor-pointer"
            >
              Why this number?
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 mt-2 text-[12.5px]">
            <span className="flex items-center gap-1.5 text-pine-200 min-w-0 max-w-full">
              <ArrowDownLeft className="w-3.5 h-3.5 text-pine-300 shrink-0" />
              <span className="shrink-0">In</span>
              <b className="num text-pine-50 break-words min-w-0">
                {formatCurrency(d.thisMonthIncome, baseCurrency, numberFormat, isPrivacyMode)}
              </b>
            </span>
            <span className="flex items-center gap-1.5 text-pine-200 min-w-0 max-w-full flex-wrap">
              <ArrowUpRight className="w-3.5 h-3.5 text-mari-300 shrink-0" />
              <span className="shrink-0">Out</span>
              <b className="num text-pine-50 break-words min-w-0">
                {formatCurrency(d.thisMonthExpense, baseCurrency, numberFormat, isPrivacyMode)}
              </b>
              {!isPrivacyMode && d.lastMonthExpense > 0 && (() => {
                const diffPct = Math.round(((d.thisMonthExpense - d.lastMonthExpense) / d.lastMonthExpense) * 100);
                if (diffPct === 0) return null;
                const isLower = diffPct < 0;
                return (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-xs font-bold ${
                      isLower
                        ? 'bg-emerald-500/20 text-emerald-200'
                        : 'bg-amber-400/20 text-amber-200'
                    }`}
                  >
                    {isLower ? `↓${Math.abs(diffPct)}%` : `↑${diffPct}%`} vs last month
                  </span>
                );
              })()}
            </span>
          </div>

          {/* PaisaBook Pill Badges */}
          <div className="flex flex-wrap gap-1.5 mt-3.5">
            <Badge
              tone="gray"
              className="!bg-white/10 !text-pine-100 !border-white/20 cursor-help"
              icon={<Wallet className="w-3 h-3" />}
              title="Verified liquid money across active bank and cash accounts"
            >
              {formatCompactCurrency(d.liquidBalance, baseCurrency, numberFormat, isPrivacyMode)} liquid cash
            </Badge>
            <Badge tone="mari" icon={<Lock className="w-3 h-3" />}>
              {formatCompactCurrency(d.reservedTotal, baseCurrency, numberFormat, isPrivacyMode)} not yours
            </Badge>
            <Badge tone="sky" icon={<Send className="w-3 h-3" />}>
              {formatCompactCurrency(d.givenOutTotal, baseCurrency, numberFormat, isPrivacyMode)} given out
            </Badge>
            <Badge
              tone="gray"
              className="!bg-white/10 !text-pine-100 !border-white/20 cursor-help"
              icon={<CalendarClock className="w-3 h-3" />}
              title={
                d.committedPaidThisMonth > 0
                  ? `${formatCurrency(d.committedTotal, baseCurrency, numberFormat, isPrivacyMode)} remaining of ${formatCurrency(d.grossCommittedTotal, baseCurrency, numberFormat, isPrivacyMode)} budgeted (${formatCurrency(d.committedPaidThisMonth, baseCurrency, numberFormat, isPrivacyMode)} already paid this month)`
                  : `${formatCurrency(d.committedTotal, baseCurrency, numberFormat, isPrivacyMode)} committed upcoming bills & EMIs`
              }
            >
              {formatCompactCurrency(d.committedTotal, baseCurrency, numberFormat, isPrivacyMode)} committed
            </Badge>
            {d.goalReservations > 0 && (
              <Badge
                tone="pine"
                className="!bg-white/10 !text-pine-100 !border-white/20 cursor-help"
                icon={<Target className="w-3 h-3" />}
                title={`${formatCurrency(d.goalReservations, baseCurrency, numberFormat, isPrivacyMode)} saved in goals (deducted from available to spend)`}
              >
                {formatCompactCurrency(d.goalReservations, baseCurrency, numberFormat, isPrivacyMode)} saved in goals
              </Badge>
            )}
          </div>
          </div>

          {/* Action Trigger Bar */}
          <div className="pt-3 mt-auto flex flex-wrap items-center gap-2 border-t border-white/10">
            <button
              onClick={() => {
                setQuickAddType('expense');
                setIsQuickAddOpen(true);
              }}
              className="px-4 py-2 rounded-xl bg-white text-pine-900 hover:bg-pine-50 active:scale-[0.97] transition-all text-xs font-bold shadow-sm flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Record Entry</span>
            </button>

            <button
              onClick={() => {
                setQuickAddType('transfer');
                setIsQuickAddOpen(true);
              }}
              className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/20 active:scale-[0.97] text-white border border-white/20 transition-all text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Quick Transfer</span>
            </button>

            <div className="flex items-center gap-2 sm:ml-auto">
              <button
                onClick={() => navigate('/monthly-review')}
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 active:scale-[0.97] text-pine-100 border border-white/15 transition-all text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <CalendarClock className="w-3.5 h-3.5" />
                <span>Monthly Review</span>
              </button>
              <button
                onClick={() => setIsBreakdownOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 active:scale-[0.97] text-pine-100 border border-white/15 transition-all text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Monthly Breakdown</span>
              </button>
            </div>
          </div>
        </div>
      </section>
        </div>

        <div className="xl:col-span-7 group-data-[sidebar-collapsed=true]/shell:lg:col-span-7 flex flex-col min-w-0">
      {/* 2. NET WORTH CARD & 8-MONTH TRAJECTORY */}
      <Card className="p-4 sm:p-5 overflow-hidden relative lift h-full flex flex-col justify-between">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="text-xs uppercase tracking-[0.14em] font-bold text-muted flex items-center gap-1.5">
                {deltaNW >= 0 ? (
                  <TrendingUp className="w-3.5 h-3.5 text-pine-600" />
                ) : (
                  <TrendingDown className="w-3.5 h-3.5 text-flare-600" />
                )}
                <span>Net worth · 8 months</span>
              </div>

              {/* Mode Switcher Pill */}
              <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-moss border border-line text-xs">
                <button
                  type="button"
                  onClick={() => setNetWorthMode('total')}
                  className={`px-2 py-0.5 rounded-md font-bold transition-all cursor-pointer ${
                    netWorthMode === 'total'
                      ? 'bg-card text-pine-700 dark:text-pine-300 shadow-xs border border-line'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  Total
                </button>
                <button
                  type="button"
                  onClick={() => setNetWorthMode('liquid')}
                  className={`px-2 py-0.5 rounded-md font-bold transition-all cursor-pointer ${
                    netWorthMode === 'liquid'
                      ? 'bg-card text-pine-700 dark:text-pine-300 shadow-xs border border-line'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  Liquid Only
                </button>
              </div>
            </div>

            <div className="font-display font-extrabold text-[clamp(1.375rem,6vw,2rem)] leading-tight num text-ink tracking-tight mt-1 break-words">
              <AnimatedNumber
                value={netWorthMode === 'total' ? d.netWorth : liquidNetWorth}
                currency={baseCurrency}
                numberFormat={numberFormat}
                isPrivacyMode={isPrivacyMode}
              />
            </div>

            {netWorthMode === 'total' ? (
              <>
                <div className={`text-xs font-bold num mt-0.5 ${deltaNW >= 0 ? 'text-pine-600' : 'text-flare-600'}`}>
                  {deltaNW >= 0 ? '▲' : '▼'}{' '}
                  {formatCompactCurrency(Math.abs(deltaNW), baseCurrency, numberFormat, isPrivacyMode)} vs last month
                </div>

                {/* The exact PaisaBook formula breakdown (pureDebtTotal separates debt from Others' Money) */}
                <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs num">
                  <span className="font-bold text-pine-700 dark:text-pine-400">
                    +{formatCompactCurrency(d.totalAssets, baseCurrency, numberFormat, isPrivacyMode)} assets
                  </span>
                  <span className="text-muted">−</span>
                  <span className="font-semibold text-flare-600">
                    {formatCompactCurrency(d.pureDebtTotal, baseCurrency, numberFormat, isPrivacyMode)} owed
                  </span>
                  {d.reservedTotal > 0 && (
                    <>
                      <span className="text-muted">−</span>
                      <span className="font-semibold text-mari-600">
                        {formatCompactCurrency(d.reservedTotal, baseCurrency, numberFormat, isPrivacyMode)} others&apos; money
                      </span>
                    </>
                  )}
                  {d.givenOutTotal > 0 && (
                    <>
                      <span className="text-muted">+</span>
                      <span className="font-semibold text-skyx-600 dark:text-skyx-400">
                        {formatCompactCurrency(d.givenOutTotal, baseCurrency, numberFormat, isPrivacyMode)} given out
                      </span>
                    </>
                  )}
                </div>
              </>
            ) : (
              <div className="mt-1 text-xs text-muted leading-snug">
                Pure liquid cash in bank accounts & cash (excludes real estate, gold, and long-term loans).
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {!isTouchMobile && (
              <button
                type="button"
                onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: '?' }))}
                className="hidden sm:flex px-2.5 py-1 rounded-xl border border-line bg-moss/60 hover:bg-moss text-muted hover:text-ink text-xs font-semibold items-center gap-1.5 cursor-pointer transition-all"
                title="View Keyboard Shortcuts (?)"
              >
                <Keyboard className="w-3.5 h-3.5" />
                <span>Keys</span>
                <kbd className="px-1 py-0.2 rounded bg-card border border-line text-xs font-mono text-muted">?</kbd>
              </button>
            )}
            <Badge tone="pine" icon={<TrendingUp className="w-3 h-3" />}>
              {formatCompactCurrency(d.liquidBalance, baseCurrency, numberFormat, isPrivacyMode)} liquid
            </Badge>
          </div>
        </div>

        {/* Responsive Area Chart with pine sheen */}
        <div className="h-[180px] -mx-1 mt-3">
          <NetWorthAreaSvgChart
            data={d.series}
            formatCompact={(v) => formatCompactCurrency(v, baseCurrency, numberFormat, isPrivacyMode)}
            formatFull={(v) => formatCurrency(v, baseCurrency, numberFormat, isPrivacyMode)}
          />
        </div>
      </Card>
        </div>
      </div>

      {/* 3. ACCOUNTS STRIP (Widget 1) */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="font-display font-bold text-[15px] tracking-tight text-ink flex items-center gap-2">
            <Landmark className="w-4 h-4 text-pine-600" />
            <span>Accounts & Enclaves</span>
          </h2>
          <button
            onClick={() => goTo('/accounts')}
            className="text-xs font-semibold text-pine-700 dark:text-pine-400 hover:underline flex items-center gap-1 cursor-pointer"
          >
            all accounts →
          </button>
        </div>

        {visibleAccounts.length === 0 ? (
          <Card className="p-6 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-pine-50 dark:bg-pine-950/40 border border-pine-200/60 dark:border-pine-800/40 grid place-items-center mx-auto text-pine-600">
              <Landmark className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-display font-bold text-sm text-ink">Set up your first account</h3>
              <p className="text-sm text-muted mt-1 max-w-md mx-auto">
                Add your bank, cash, or wallet to start tracking balances and cashflow.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 pt-1">
              <button
                onClick={() => {
                  goTo('/accounts');
                }}
                className="px-3.5 py-2 rounded-xl bg-pine hover:bg-pine-strong text-on-accent text-xs font-bold shadow-sm flex items-center gap-1.5 cursor-pointer transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Account</span>
              </button>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 group-data-[sidebar-collapsed=true]/shell:lg:grid-cols-4 group-data-[sidebar-collapsed=true]/shell:xl:grid-cols-5 gap-3">
            {visibleAccounts.map((acc) => {
              const held = accountHeldMap.get(acc.id) || 0;
              const isCredit = acc.type === 'credit_card';

              return (
                <div
                  key={acc.id}
                  onPointerMove={handleCardSpotlight}
                  className="overflow-hidden rounded-2xl border border-line bg-card p-4 shadow-sm lift gl-spotlight-card gl-card-hover"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-8 h-8 rounded-lg bg-pine-soft border border-pine/20 grid place-items-center text-pine-text shrink-0">
                      {getAccountTypeIcon(acc.type)}
                    </span>
                    <span className="text-[12px] font-semibold text-muted truncate">{acc.name}</span>
                    {acc.currency !== baseCurrency && <Badge tone="sky">{acc.currency}</Badge>}
                  </div>

                  <div
                    className={`font-display font-extrabold num-card num mt-2 ${
                      isCredit && acc.balance < 0 ? 'text-flare-600' : 'text-ink'
                    }`}
                  >
                    <AnimatedNumber
                      value={acc.balance}
                      currency={acc.currency}
                      numberFormat={numberFormat}
                      isPrivacyMode={isPrivacyMode}
                    />
                  </div>

                  <div className="text-xs text-muted mt-0.5">
                    {isCredit ? (
                      'outstanding debt'
                    ) : held > 0 ? (
                      <span className="text-mari-600 font-semibold">
                        {formatCompactCurrency(held, acc.currency, numberFormat, isPrivacyMode)} reserved inside
                      </span>
                    ) : (
                      'unencumbered'
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </section>

      {/* BAND 3: OPERATIONAL BENTO GRID */}
      <div
        data-bento-band="operational"
        className="grid grid-cols-1 xl:grid-cols-12 group-data-[sidebar-collapsed=true]/shell:lg:grid-cols-12 gap-4 items-start"
      >
        <div className="xl:col-span-7 group-data-[sidebar-collapsed=true]/shell:lg:col-span-7 space-y-4 min-w-0">
          <MoneyPulseCard />

      {/* 4. NOT YOUR MONEY (Custodial Funds) (Widget 2) */}
      {activePeopleEntries.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <h2 className="font-display font-bold text-[15px] tracking-tight text-ink flex items-center gap-2">
              <Lock className="w-4 h-4 text-mari-600" />
              <span>Not your money</span>
            </h2>
            <Badge tone="mari" icon={<Lock className="w-3 h-3" />}>
              kept honest
            </Badge>
          </div>

          <div className="space-y-2">
            {activePeopleEntries.map((f) => {
              const cfg =
                f.type === 'holding'
                  ? {
                      icon: Lock,
                      label: 'holding for them',
                      cls: 'bg-mari-100 dark:bg-mari-950/50 text-mari-600 border-mari-400/40',
                      badge: 'mari' as const,
                    }
                  : f.type === 'borrowed'
                  ? {
                      icon: Users,
                      label: 'borrowed from them',
                      cls: 'bg-skyx-100 dark:bg-skyx-950/50 text-skyx-600 border-skyx-600/20',
                      badge: 'sky' as const,
                    }
                  : {
                      icon: Send,
                      label: 'yours, with them',
                      cls: 'bg-pine-50 dark:bg-pine-950/50 text-pine-600 border-pine-200/70',
                      badge: 'pine' as const,
                    };
              const Icon = cfg.icon;

              return (
                <button
                  key={f.id}
                  onClick={() => goTo('/people')}
                  onPointerMove={handleCardSpotlight}
                  className="w-full text-left rounded-2xl border border-line bg-card p-3.5 flex flex-wrap sm:flex-nowrap items-center gap-3 lift cursor-pointer gl-spotlight-card gl-card-hover"
                >
                  <span className={`w-10 h-10 rounded-xl grid place-items-center shrink-0 border ${cfg.cls}`}>
                    <Icon className="w-4 h-4" />
                  </span>

                  <span className="flex-1 min-w-0">
                    <span className="flex items-center gap-2 flex-wrap">
                      <span className="font-display font-bold text-[14.5px] text-ink">{f.contactName}</span>
                      <Badge tone={cfg.badge}>{cfg.label}</Badge>
                    </span>
                    <span className="block text-xs text-muted mt-0.5 truncate">
                      {f.notes || `Recorded on ${f.date}`}
                      {f.dueDate && <span className="font-semibold text-mari-600"> · Due {f.dueDate}</span>}
                    </span>
                  </span>

                  <span className="font-display font-extrabold num-card num text-ink max-w-full sm:shrink-0 ml-auto text-right">
                    <AnimatedNumber
                      value={Math.max(
                        0,
                        f.amount - (f.settlements || []).reduce((s, st) => s + st.amount, 0)
                      )}
                      currency={f.currency || baseCurrency}
                      numberFormat={numberFormat}
                      isPrivacyMode={isPrivacyMode}
                    />
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}
        </div>

        <div className="xl:col-span-5 group-data-[sidebar-collapsed=true]/shell:lg:col-span-5 space-y-4 min-w-0">
          <HouseholdCashCard />
        </div>
      </div>

      {/* 5. SAVINGS MILESTONES & TARGET POTS (Decoupled from Available Cash) */}
      {goals.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <h2 className="font-display font-bold text-[15px] tracking-tight text-ink flex items-center gap-2">
              <Target className="w-4 h-4 text-pine-600" />
              <span>Savings Goals & Milestones</span>
            </h2>
            <button
              onClick={() => goTo('/budgets')}
              className="text-xs font-semibold text-pine-700 dark:text-pine-400 hover:underline cursor-pointer"
            >
              manage goals →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {goals.map((g) => {
              const pct = g.targetAmount > 0 ? Math.min(100, (g.currentAmount / g.targetAmount) * 100) : 0;
              return (
                <div
                  key={g.id}
                  onClick={() => goTo('/budgets')}
                  onPointerMove={handleCardSpotlight}
                  className="rounded-2xl border border-line bg-card p-4 space-y-2.5 shadow-sm lift cursor-pointer gl-spotlight-card gl-card-hover"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-sm text-ink truncate">{g.name}</span>
                    <div className="flex items-center gap-1">
                      {g.deductFromAvailableToSpend && (
                        <span className="text-xs bg-pine-500/10 text-pine-700 dark:text-pine-300 font-semibold px-1.5 py-0.5 rounded">
                          Deducted
                        </span>
                      )}
                      <Badge tone={pct >= 100 ? 'pine' : 'sky'}>{pct.toFixed(0)}%</Badge>
                    </div>
                  </div>

                  <div className="h-2 w-full bg-moss rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500 bg-pine"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-mono">
                    <span className="font-bold text-ink break-words">
                      {formatCurrency(g.currentAmount, baseCurrency, numberFormat, isPrivacyMode)}
                    </span>
                    <span className="text-muted break-words">
                      target: {formatCurrency(g.targetAmount, baseCurrency, numberFormat, isPrivacyMode)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 6. MONEY VITALS / RATIOS (Widget 3) */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="font-display font-bold text-[15px] tracking-tight text-ink flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-pine-600" />
            <span>Money vitals</span>
          </h2>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => goTo('/health-score')}
              className="text-xs font-semibold text-pine-700 dark:text-pine-400 hover:underline cursor-pointer"
            >
              Health Score →
            </button>
            <button
              type="button"
              onClick={() => goTo('/reports')}
              className="text-xs font-semibold text-pine-700 dark:text-pine-400 hover:underline cursor-pointer"
            >
              full reports →
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          {[
            {
              label: 'Savings rate',
              val: `${Math.round(d.savingsRate * 100)}%`,
              ok: d.savingsRate >= 0.2,
              hint: "of this month's income",
            },
            {
              label: 'Spend ÷ income',
              val: `${Math.round(d.expenseRatio * 100)}%`,
              ok: d.expenseRatio <= 0.7,
              hint: 'under 70% is healthy',
            },
            {
              label: 'Liquidity',
              val: d.liquidityRatio > 0 ? `${d.liquidityRatio.toFixed(1)}×` : '∞',
              ok: d.liquidityRatio >= 3,
              hint: 'months of expenses covered',
            },
            {
              label: 'Debt ÷ income',
              val: `${Math.round(d.debtToIncome * 100)}%`,
              ok: d.debtToIncome <= 0.35,
              hint: 'credit + borrowed funds',
            },
          ].map((r, i) => (
            <div
              key={r.label}
              onPointerMove={handleCardSpotlight}
              className="rounded-2xl border border-line bg-card p-3.5 hover:border-pine/35 transition-colors anim-tick lift gl-spotlight-card gl-card-hover gl-stagger-item"
              style={{ animationDelay: `${i * 45}ms` }}
            >
              <div className="text-xs uppercase tracking-wider font-semibold text-muted">{r.label}</div>
              <div
                className={`font-display font-extrabold text-[22px] num mt-0.5 ${
                  r.ok ? 'text-pine-700 dark:text-pine-400' : 'text-mari-600'
                }`}
              >
                {r.val}
              </div>
              <div className="text-xs text-muted mt-0.5">{r.hint}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 6. RECENT ENTRIES (Widget 4) */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="font-display font-bold text-[15px] tracking-tight text-ink flex items-center gap-2">
            <Calendar className="w-4 h-4 text-pine-600" />
            <span>Recent Entries</span>
          </h2>
          <button
            onClick={() => goTo('/transactions')}
            className="text-xs font-semibold text-pine-700 dark:text-pine-400 hover:underline cursor-pointer"
          >
            all entries →
          </button>
        </div>

        <Card className="px-4 py-0.5">
          {recentEntries.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted space-y-2">
              <p>No entries recorded yet.</p>
              <button
                onClick={() => {
                  setQuickAddType('expense');
                  setIsQuickAddOpen(true);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-pine text-on-accent text-xs font-semibold cursor-pointer"
              >
                Add first entry
              </button>
            </div>
          ) : (
            recentEntries.map((entry) => {
              if (entry.kind === 'people') {
                const p = entry.person;
                const acc = p.accountId ? accMap.get(p.accountId) : undefined;
                const typeLabel =
                  p.type === 'holding'
                    ? 'Holding for them'
                    : p.type === 'borrowed'
                    ? 'Borrowed'
                    : 'Lent';
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => goTo('/people')}
                    className="ledger-row w-full text-left flex items-center gap-3 py-2.5 hover:bg-moss/40 transition-colors rounded-lg px-1 -mx-1 cursor-pointer"
                  >
                    <span className="w-9 h-9 rounded-xl grid place-items-center shrink-0 border bg-mari-soft text-mari-text border-mari/30">
                      <Users className="w-4 h-4" />
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block text-[13.5px] font-semibold text-ink/90 truncate">
                        {p.contactName} · {typeLabel}
                      </span>
                      <span className="block text-xs text-muted truncate">
                        {acc?.name || 'People Ledger'} · {p.date}
                        {p.notes ? ` · ${p.notes}` : ''}
                      </span>
                    </span>

                    <span className="num font-bold text-[13.5px] sm:text-[14px] text-mari-text shrink-0 max-w-[46%] sm:max-w-none text-right break-words">
                      {p.type === 'lent' ? '−' : '+'}
                      {formatCurrency(p.amount, p.currency || baseCurrency, numberFormat, isPrivacyMode)}
                    </span>
                  </button>
                );
              }

              const tx = entry.tx;
              const cat = tx.categoryId ? catMap.get(tx.categoryId) : undefined;
              const acc = accMap.get(tx.accountId);
              const toAcc = tx.toAccountId ? accMap.get(tx.toAccountId) : undefined;
              const isIncome = tx.type === 'income';

              return (
                <div key={entry.id} className="ledger-row flex items-center gap-3 py-2.5">
                  <span
                    className={`w-9 h-9 rounded-xl grid place-items-center shrink-0 border ${
                      isIncome
                        ? 'bg-pine-50 dark:bg-pine-950/40 text-pine-600 border-pine-200/60 dark:border-pine-800/40'
                        : tx.type === 'transfer'
                        ? 'bg-moss text-muted border-line'
                        : 'bg-moss text-pine-700 dark:text-pine-400 border-line'
                    }`}
                  >
                    {tx.type === 'transfer' ? (
                      <ArrowLeftRight className="w-4 h-4" />
                    ) : isIncome ? (
                      <ArrowDownLeft className="w-4 h-4" />
                    ) : (
                      <ArrowUpRight className="w-4 h-4" />
                    )}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block text-[13.5px] font-semibold text-ink/90 truncate">
                      {tx.note || cat?.name || 'Transaction'}
                    </span>
                    <span className="block text-xs text-muted truncate">
                      {acc?.name || 'Account'}
                      {tx.type === 'transfer' ? ` → ${toAcc?.name || 'Account'}` : ''} · {tx.date}
                    </span>
                  </span>

                  <span
                    className={`num font-bold text-[13.5px] sm:text-[14px] shrink-0 max-w-[46%] sm:max-w-none text-right break-words ${
                      isIncome ? 'text-pine-600' : tx.type === 'transfer' ? 'text-muted' : 'text-ink'
                    }`}
                  >
                    {isIncome ? '+' : tx.type === 'transfer' ? '' : '−'}
                    {formatCurrency(tx.amount, tx.currency || baseCurrency, numberFormat, isPrivacyMode)}
                  </span>
                </div>
              );
            })
          )}
        </Card>
      </section>

      {/* MONTHLY BREAKDOWN MODAL */}
      <Modal
        isOpen={isBreakdownOpen}
        onClose={() => setIsBreakdownOpen(false)}
        title="Monthly Outflow Breakdown"
        description={`Analysis of expenses for ${currentMonthLabel}`}
        maxWidth="md"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-2xl bg-moss/70 border border-line">
            <span className="text-xs font-bold text-muted uppercase tracking-wide">Total Outflow</span>
            <span className="font-display font-extrabold text-xl num text-ink break-words">
              {formatCurrency(d.thisMonthExpense, baseCurrency, numberFormat, isPrivacyMode)}
            </span>
          </div>

          <div className="space-y-2.5 max-h-72 overflow-y-auto custom-scrollbar pr-1">
            {categoryBreakdown.length === 0 ? (
              <p className="text-center py-6 text-sm text-muted">No expenses recorded for this month yet.</p>
            ) : (
              categoryBreakdown.map((item) => {
                const percentage = d.thisMonthExpense > 0 ? (item.amount / d.thisMonthExpense) * 100 : 0;
                return (
                  <div key={item.id} className="p-3 rounded-xl border border-line bg-card space-y-1.5 lift">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                        <span className="font-bold text-ink truncate">{item.name}</span>
                      </div>
                      <div className="flex items-center gap-2 ml-auto">
                        <span className="font-mono font-bold text-ink break-words text-right">
                          {formatCurrency(item.amount, baseCurrency, numberFormat, isPrivacyMode)}
                        </span>
                        <span className="text-xs text-muted w-10 text-right shrink-0">
                          {percentage.toFixed(0)}%
                        </span>
                      </div>
                    </div>
                    <div className="h-1.5 w-full bg-moss rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${percentage}%`, backgroundColor: item.color }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </Modal>

      {/* WHY THIS NUMBER? SPENDABLE BREAKDOWN MODAL */}
      <Modal
        isOpen={isSpendableWhyOpen}
        onClose={() => setIsSpendableWhyOpen(false)}
        title="How Your Spendable Cash Is Calculated"
        maxWidth="sm"
      >
        <div className="space-y-2.5 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 py-1.5 border-b border-line">
            <span className="text-muted">Total Liquid Bank &amp; Cash</span>
            <span className="font-mono font-bold text-ink break-words text-right">
              {formatCurrency(d.spendableBreakdown.liquidCash, baseCurrency, numberFormat, isPrivacyMode)}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 py-1.5 border-b border-line">
            <span className="text-muted">− Others&apos; Money (Borrowed / Holding)</span>
            <span className="font-mono font-bold text-mari-text break-words text-right">
              −{formatCurrency(d.spendableBreakdown.othersMoney, baseCurrency, numberFormat, isPrivacyMode)}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 py-1.5 border-b border-line">
            <span className="text-muted">− Unpaid Credit Card Dues</span>
            <span className="font-mono font-bold text-mari-text break-words text-right">
              −{formatCurrency(d.spendableBreakdown.creditCardDues, baseCurrency, numberFormat, isPrivacyMode)}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 py-1.5 border-b border-line">
            <span className="text-muted">− Upcoming EMIs &amp; Bills This Month</span>
            <span className="font-mono font-bold text-mari-text break-words text-right">
              −{formatCurrency(d.spendableBreakdown.upcomingDues, baseCurrency, numberFormat, isPrivacyMode)}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 py-1.5 border-b border-line">
            <span className="text-muted">− Earmarked Savings Goals</span>
            <span className="font-mono font-bold text-mari-text break-words text-right">
              −{formatCurrency(d.spendableBreakdown.goalEarmarks, baseCurrency, numberFormat, isPrivacyMode)}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-base font-extrabold text-pine-text">
            <span>Left to Spend</span>
            <span className="font-mono break-words text-right">
              {formatCurrency(d.spendableBreakdown.availableToSpend, baseCurrency, numberFormat, isPrivacyMode)}
            </span>
          </div>
        </div>
      </Modal>

      {/* QUICK ADD ENTRY SHEET */}
      {isQuickAddOpen && (
        <Suspense fallback={null}>
          <QuickAddModal
            isOpen={isQuickAddOpen}
            onClose={() => setIsQuickAddOpen(false)}
            initialType={quickAddType}
          />
        </Suspense>
      )}
    </div>
  );
};
