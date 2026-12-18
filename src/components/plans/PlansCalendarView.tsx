import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Check,
  Edit2,
  Plus,
  Calendar as CalendarIcon,
  TrendingUp,
} from 'lucide-react';
import type { PlannedExpense } from '../../types';
import { formatCurrency } from '../../utils/formatters';
import { Badge } from '../common/Badge';

interface PlansCalendarViewProps {
  plans: PlannedExpense[];
  todayStr: string;
  baseCurrency: string;
  numberFormat: 'indian' | 'international';
  isPrivacyMode: boolean;
  priceHikeMap?: Map<string, { pct: number; previousAmount: number }>;
  onMarkPaid: (plan: PlannedExpense) => void;
  onEditPlan: (plan: PlannedExpense) => void;
  onAddBillOnDate: (dateStr: string) => void;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export const PlansCalendarView: React.FC<PlansCalendarViewProps> = ({
  plans,
  todayStr,
  baseCurrency,
  numberFormat,
  isPrivacyMode,
  priceHikeMap,
  onMarkPaid,
  onEditPlan,
  onAddBillOnDate,
}) => {
  const initialYearMonth = useMemo(() => {
    const [y, m] = todayStr.split('-').map(Number);
    return { year: y || new Date().getFullYear(), month: (m || 1) - 1 };
  }, [todayStr]);

  const [viewYear, setViewYear] = useState<number>(initialYearMonth.year);
  const [viewMonth, setViewMonth] = useState<number>(initialYearMonth.month); // 0-indexed
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);

  const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;

  const monthTitle = useMemo(() => {
    return new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(
      new Date(viewYear, viewMonth, 1)
    );
  }, [viewYear, viewMonth]);

  const plansByDate = useMemo(() => {
    const map = new Map<string, PlannedExpense[]>();
    for (const p of plans) {
      const list = map.get(p.dueDate) || [];
      list.push(p);
      map.set(p.dueDate, list);
    }
    return map;
  }, [plans]);

  const monthlyDueTotal = useMemo(() => {
    return plans
      .filter((p) => p.dueDate.startsWith(monthPrefix) && p.status !== 'cancelled')
      .reduce((sum, p) => sum + p.amount, 0);
  }, [plans, monthPrefix]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    // Convert JS getDay (0=Sun..6=Sat) to Mon-first index (0=Mon..6=Sun)
    const startOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const cells: Array<{ dateStr: string | null; dayNum: number | null }> = [];
    for (let i = 0; i < startOffset; i += 1) {
      cells.push({ dateStr: null, dayNum: null });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const dateStr = `${monthPrefix}-${String(d).padStart(2, '0')}`;
      cells.push({ dateStr, dayNum: d });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ dateStr: null, dayNum: null });
    }
    return cells;
  }, [viewYear, viewMonth, monthPrefix]);

  const getStatusTone = (plan: PlannedExpense): 'paid' | 'overdue' | 'soon' | 'upcoming' => {
    if (plan.status === 'paid') return 'paid';
    const pTime = new Date(plan.dueDate + 'T00:00:00').getTime();
    const nowTime = new Date(todayStr + 'T00:00:00').getTime();
    const diff = Math.round((pTime - nowTime) / (1000 * 60 * 60 * 24));
    if (diff < 0) return 'overdue';
    if (diff <= 3) return 'soon';
    return 'upcoming';
  };

  const dotColorClass = (tone: ReturnType<typeof getStatusTone>) => {
    if (tone === 'overdue') return 'bg-flare-500';
    if (tone === 'soon') return 'bg-mari-500';
    if (tone === 'paid') return 'bg-emerald-500';
    return 'bg-pine';
  };

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleToday = () => {
    setViewYear(initialYearMonth.year);
    setViewMonth(initialYearMonth.month);
    setSelectedDate(todayStr);
  };

  const selectedDayPlans = useMemo(
    () => plansByDate.get(selectedDate) || [],
    [plansByDate, selectedDate]
  );

  const selectedDateFormatted = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    if (!y || !m || !d) return selectedDate;
    return new Intl.DateTimeFormat('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(y, m - 1, d));
  }, [selectedDate]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      {/* Monthly Grid */}
      <div className="lg:col-span-7 rounded-2xl border border-line bg-card p-4 space-y-3 shadow-sm">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-line">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Previous month"
              className="p-2 rounded-xl border border-line bg-card2 hover:bg-moss text-ink cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <h2 className="font-display font-bold text-sm sm:text-base text-ink px-1 sm:px-2 min-w-[108px] sm:min-w-[130px] text-center">
              {monthTitle}
            </h2>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Next month"
              className="p-2 rounded-xl border border-line bg-card2 hover:bg-moss text-ink cursor-pointer transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleToday}
              className="ml-1 px-2.5 py-1.5 rounded-xl border border-line bg-card2 hover:border-pine/50 text-xs font-bold text-pine-text cursor-pointer transition-colors"
            >
              Today
            </button>
          </div>

          <div className="text-xs font-semibold text-muted">
            Month due:{' '}
            <span className="font-mono font-bold text-ink num">
              {formatCurrency(monthlyDueTotal, baseCurrency, numberFormat, isPrivacyMode)}
            </span>
          </div>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 gap-1 text-center">
          {WEEKDAYS.map((day) => (
            <div key={day} className="text-[11px] font-bold uppercase tracking-wider text-muted py-1">
              {day}
            </div>
          ))}
        </div>

        {/* Date Cells */}
        <div className="grid grid-cols-7 gap-1">
          {calendarCells.map((cell, idx) => {
            if (!cell.dateStr || !cell.dayNum) {
              return <div key={`empty-${idx}`} className="min-h-[54px] sm:min-h-[64px] rounded-xl bg-moss/20" />;
            }
            const dayPlans = plansByDate.get(cell.dateStr) || [];
            const isToday = cell.dateStr === todayStr;
            const isSelected = cell.dateStr === selectedDate;

            return (
              <button
                key={cell.dateStr}
                type="button"
                onClick={() => setSelectedDate(cell.dateStr!)}
                className={`min-h-[54px] sm:min-h-[64px] rounded-xl border p-1.5 flex flex-col items-start justify-between text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'border-pine bg-pine-soft/60 ring-2 ring-pine/30'
                    : isToday
                    ? 'border-pine/50 bg-card2/80'
                    : 'border-line/70 bg-card hover:border-pine/40'
                }`}
              >
                <span
                  className={`text-xs font-bold num leading-none px-1 py-0.5 rounded-md ${
                    isToday ? 'bg-pine text-on-accent' : 'text-ink'
                  }`}
                >
                  {cell.dayNum}
                </span>

                {dayPlans.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1 w-full mt-1">
                    {dayPlans.slice(0, 3).map((plan) => (
                      <span
                        key={plan.id}
                        title={plan.name}
                        className={`w-2 h-2 rounded-full ${dotColorClass(getStatusTone(plan))}`}
                      />
                    ))}
                    {dayPlans.length > 3 && (
                      <span className="text-[10px] font-bold text-muted leading-none">
                        +{dayPlans.length - 3}
                      </span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="pt-2 border-t border-line/70 flex flex-wrap items-center gap-3 text-[11px] font-semibold text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-flare-500" />
            Overdue
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-mari-500" />
            Due ≤ 3 days
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-pine" />
            Upcoming
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            Paid
          </span>
        </div>
      </div>

      {/* Selected Day Detail Panel */}
      <div className="lg:col-span-5 rounded-2xl border border-line bg-card p-4 space-y-3 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-line">
          <div className="flex items-center gap-2 min-w-0">
            <CalendarIcon className="w-4 h-4 text-pine-text shrink-0" />
            <div className="min-w-0">
              <h3 className="font-display font-bold text-sm text-ink truncate">
                {selectedDateFormatted}
              </h3>
              <p className="text-xs text-muted">
                {selectedDayPlans.length === 0
                  ? 'No bills due on this date'
                  : `${selectedDayPlans.length} item${selectedDayPlans.length > 1 ? 's' : ''} scheduled`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onAddBillOnDate(selectedDate)}
            className="px-2.5 py-1.5 rounded-xl bg-pine hover:bg-pine-strong text-on-accent text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Bill on this Date</span>
          </button>
        </div>

        {selectedDayPlans.length === 0 ? (
          <div className="py-8 text-center text-xs text-muted">
            Tap any highlighted date on the calendar or add a bill directly for this day.
          </div>
        ) : (
          <div className="space-y-2.5">
            {selectedDayPlans.map((plan) => {
              const tone = getStatusTone(plan);
              const hike = priceHikeMap?.get(plan.id);
              return (
                <div
                  key={plan.id}
                  className="rounded-xl border border-line bg-card2/50 p-3 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-display font-bold text-sm text-ink truncate">
                          {plan.name}
                        </span>
                        {plan.status === 'paid' && <Badge tone="pine">Paid</Badge>}
                        {tone === 'overdue' && <Badge tone="flare">Overdue</Badge>}
                        {tone === 'soon' && <Badge tone="mari">Due Soon</Badge>}
                        {hike && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[11px] font-bold">
                            <TrendingUp className="w-3 h-3" />
                            ↑ +{hike.pct}% hike
                          </span>
                        )}
                      </div>
                      {plan.notes && (
                        <p className="text-xs text-muted mt-0.5 truncate">{plan.notes}</p>
                      )}
                    </div>

                    <div className="font-display font-extrabold text-sm num text-ink shrink-0">
                      {formatCurrency(plan.amount, baseCurrency, numberFormat, isPrivacyMode)}
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onEditPlan(plan)}
                      className="px-2.5 py-1 rounded-lg border border-line bg-card hover:bg-moss text-xs font-semibold text-ink inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Edit2 className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                    {plan.status !== 'paid' && (
                      <button
                        type="button"
                        onClick={() => onMarkPaid(plan)}
                        className="px-2.5 py-1 rounded-lg bg-pine hover:bg-pine-strong text-on-accent text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3 h-3" />
                        <span>Mark Paid</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
