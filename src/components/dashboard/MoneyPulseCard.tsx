import React, { useMemo } from 'react';
import { Activity, TrendingDown, TrendingUp } from 'lucide-react';
import { useVault } from '../../context/VaultContext';
import { usePrivacy } from '../../context/PrivacyContext';
import { computeMoneyPulse } from '../../domain/moneyPulse';
import { formatCompactCurrency, formatCurrency } from '../../utils/formatters';

export const MoneyPulseCard: React.FC = () => {
  const { activeVault, transactions, accounts, categories } = useVault();
  const { isPrivacyMode } = usePrivacy();

  const baseCurrency = activeVault?.currency || 'INR';
  const numberFormat = activeVault?.numberFormat || 'indian';

  const pulse = useMemo(
    () =>
      computeMoneyPulse({
        transactions,
        accounts,
        categories,
        baseCurrency,
        exchangeRates: activeVault?.exchangeRates || {},
      }),
    [transactions, accounts, categories, baseCurrency, activeVault?.exchangeRates]
  );

  const deltaBadge = (() => {
    if (pulse.deltaPercent === null) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-moss border border-line text-muted">
          First month
        </span>
      );
    }
    if (pulse.deltaPercent < 0) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
          <TrendingDown className="w-3 h-3" />
          <span>↓ {Math.abs(pulse.deltaPercent)}% vs last month</span>
        </span>
      );
    }
    if (pulse.deltaPercent > 0) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30">
          <TrendingUp className="w-3 h-3" />
          <span>↑ {pulse.deltaPercent}% vs last month</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-moss border border-line text-muted">
        Same as last month
      </span>
    );
  })();

  const pace = useMemo(() => {
    const now = new Date();
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const dayOfMonth = Math.max(1, now.getDate());
    const daysLeft = Math.max(0, daysInMonth - dayOfMonth);
    const dailyAvgSpend = pulse.thisMonthSpend / dayOfMonth;
    const projectedMonthSpend = dailyAvgSpend * daysInMonth;
    const pacePercent = Math.min(100, Math.round((dayOfMonth / daysInMonth) * 100));
    const overPct =
      pulse.lastMonthSpend > 0
        ? Math.round(((projectedMonthSpend - pulse.lastMonthSpend) / pulse.lastMonthSpend) * 100)
        : 0;
    const barColor =
      pulse.lastMonthSpend <= 0 || overPct <= 0
        ? 'bg-pine'
        : overPct <= 15
        ? 'bg-amber-500'
        : 'bg-flare-500';
    return { dayOfMonth, daysInMonth, daysLeft, dailyAvgSpend, projectedMonthSpend, pacePercent, barColor };
  }, [pulse.thisMonthSpend, pulse.lastMonthSpend]);

  return (
    <section
      aria-label="Monthly Money Pulse"
      className="rounded-2xl border border-line bg-card p-4 sm:p-5 shadow-sm lift space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-xl bg-pine text-on-accent grid place-items-center shrink-0 shadow-xs">
            <Activity className="w-3.5 h-3.5" />
          </span>
          <div className="min-w-0">
            <h3 className="font-display font-bold text-sm text-ink leading-tight">
              Money Pulse
            </h3>
            <p className="text-xs text-muted">{pulse.monthLabel} snapshot</p>
          </div>
        </div>
        {deltaBadge}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div className="rounded-xl bg-moss/60 border border-line px-3 py-2.5 min-w-0">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-muted">
            This Month Spend
          </span>
          <span className="block font-display font-extrabold text-lg num text-ink mt-0.5 break-words">
            {formatCurrency(pulse.thisMonthSpend, baseCurrency, numberFormat, isPrivacyMode)}
          </span>
        </div>

        <div className="rounded-xl bg-moss/60 border border-line px-3 py-2.5 min-w-0">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-muted">
            Savings Rate
          </span>
          <span className="block font-display font-extrabold text-lg num text-pine-text mt-0.5">
            {isPrivacyMode ? '••••' : `${pulse.savingsRatePercent}%`}
          </span>
        </div>

        <div className="rounded-xl bg-moss/60 border border-line px-3 py-2.5 min-w-0">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-muted">
            Payment Split
          </span>
          <span className="block text-xs sm:text-sm font-bold text-ink mt-1">
            {pulse.hasSpend
              ? `Cash ${pulse.cashPercent}% • Bank/UPI ${pulse.digitalPercent}%`
              : 'No spend logged yet'}
          </span>
        </div>
      </div>

      {pulse.topCategories.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted mr-1">
            Top 3:
          </span>
          {pulse.topCategories.map((cat) => (
            <span
              key={cat.id}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-line bg-card2 text-xs font-semibold text-ink"
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: cat.color }}
              />
              <span className="truncate max-w-[120px]">{cat.name}</span>
              <span className="font-mono font-bold text-muted">
                {formatCompactCurrency(cat.amount, baseCurrency, numberFormat, isPrivacyMode)}
              </span>
            </span>
          ))}
        </div>
      )}

      {/* Monthly Daily Burn-Rate & Pace Strip */}
      <div className="pt-2 border-t border-line/70 space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-semibold">
          <span className="text-muted">
            Day {pace.dayOfMonth} of {pace.daysInMonth} · {pace.daysLeft}d left
          </span>
          <span className="text-ink num">
            Avg {formatCompactCurrency(pace.dailyAvgSpend, baseCurrency, numberFormat, isPrivacyMode)}/day
            {' · '}
            Est. {formatCompactCurrency(pace.projectedMonthSpend, baseCurrency, numberFormat, isPrivacyMode)}
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-moss overflow-hidden">
          <div
            className={`h-full rounded-full transition-[width] duration-300 ease-out ${pace.barColor}`}
            style={{ width: `${pace.pacePercent}%` }}
          />
        </div>
      </div>
    </section>
  );
};
