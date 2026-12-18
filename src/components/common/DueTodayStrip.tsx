import React, { useMemo, useState } from 'react';
import { CalendarClock, Check, X } from 'lucide-react';
import { useVault } from '../../context/VaultContext';
import { usePrivacy } from '../../context/PrivacyContext';
import { useToast } from '../../ui/Toast';
import { Modal } from './Modal';
import { Button } from './Button';
import { StyledSelect } from './StyledSelect';
import { formatCurrency } from '../../utils/formatters';
import { formatDateISO, formatShortDate } from '../../utils/dates';
import type { PlannedExpense } from '../../types';

const SKIP_PREFIX = 'growledger_due_skip_';
const LAST_ACCOUNT_KEY = 'growledger_last_account_id';

function readSkippedMap(plans: PlannedExpense[], todayISO: string): Record<string, boolean> {
  const skipped: Record<string, boolean> = {};
  if (typeof localStorage === 'undefined') return skipped;
  for (const p of plans) {
    try {
      if (localStorage.getItem(`${SKIP_PREFIX}${p.id}_${todayISO}`) === '1') {
        skipped[p.id] = true;
      }
    } catch {
      // ignore storage errors
    }
  }
  return skipped;
}

export const DueTodayStrip: React.FC = () => {
  const { activeVault, plannedExpenses, accounts, transactions, markPlanPaid } = useVault();
  const { isPrivacyMode } = usePrivacy();
  const { toast } = useToast();

  const todayISO = formatDateISO(new Date());
  const baseCurrency = activeVault?.currency || 'INR';
  const numberFormat = activeVault?.numberFormat || 'indian';

  const [skippedIds, setSkippedIds] = useState<Record<string, boolean>>(() =>
    readSkippedMap(plannedExpenses, todayISO)
  );
  const [confirmPlan, setConfirmPlan] = useState<PlannedExpense | null>(null);
  const [confirmAmount, setConfirmAmount] = useState('');
  const [confirmAccountId, setConfirmAccountId] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const dueItems = useMemo(() => {
    return plannedExpenses
      .filter((p) => {
        if (p.status === 'paid' || p.status === 'cancelled') return false;
        if (!p.dueDate || p.dueDate > todayISO) return false;
        if (skippedIds[p.id]) return false;
        try {
          if (typeof localStorage !== 'undefined' && localStorage.getItem(`${SKIP_PREFIX}${p.id}_${todayISO}`) === '1') {
            return false;
          }
        } catch {
          // ignore
        }
        return true;
      })
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.name.localeCompare(b.name));
  }, [plannedExpenses, todayISO, skippedIds]);

  const resolveDefaultAccountId = (plan: PlannedExpense): string => {
    if (plan.accountId && accounts.some((a) => a.id === plan.accountId)) {
      return plan.accountId;
    }
    if (plan.categoryId) {
      const sortedTx = [...transactions]
        .filter((t) => t.categoryId === plan.categoryId && t.accountId && accounts.some((a) => a.id === t.accountId))
        .sort((a, b) => b.date.localeCompare(a.date));
      if (sortedTx[0]?.accountId) return sortedTx[0].accountId;
    }
    try {
      const stored = typeof localStorage !== 'undefined' ? localStorage.getItem(LAST_ACCOUNT_KEY) : null;
      if (stored && accounts.some((a) => a.id === stored)) return stored;
    } catch {
      // ignore
    }
    return accounts[0]?.id || '';
  };

  const handleOpenConfirm = (plan: PlannedExpense) => {
    setConfirmPlan(plan);
    setConfirmAmount(plan.amount > 0 ? String(plan.amount) : '');
    setConfirmAccountId(resolveDefaultAccountId(plan));
  };

  const handleSkipToday = (plan: PlannedExpense) => {
    setSkippedIds((prev) => ({ ...prev, [plan.id]: true }));
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(`${SKIP_PREFIX}${plan.id}_${todayISO}`, '1');
      }
    } catch {
      // ignore
    }
  };

  const handleConfirmLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmPlan || isSaving) return;

    const parsedAmt = confirmPlan.kind === 'doc_expiry' && !confirmAmount.trim() ? 0 : Number(confirmAmount);
    if (!Number.isFinite(parsedAmt) || parsedAmt < 0 || (confirmPlan.kind !== 'doc_expiry' && parsedAmt <= 0)) {
      toast({ message: 'Please enter a valid positive amount.' });
      return;
    }
    if (parsedAmt > 0 && !confirmAccountId) {
      toast({ message: 'Please add or select an account first.' });
      return;
    }

    setIsSaving(true);
    try {
      await markPlanPaid(
        confirmPlan.id,
        confirmAccountId,
        todayISO,
        confirmPlan.dueDate.slice(0, 7),
        parsedAmt
      );
      try {
        if (confirmAccountId && typeof localStorage !== 'undefined') {
          localStorage.setItem(LAST_ACCOUNT_KEY, confirmAccountId);
        }
      } catch {
        // ignore
      }
      toast({
        message: `Logged "${confirmPlan.name}" (${formatCurrency(parsedAmt, baseCurrency, numberFormat, isPrivacyMode)})`,
      });
      setConfirmPlan(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Could not record due entry';
      toast({ message: msg });
    } finally {
      setIsSaving(false);
    }
  };

  if (dueItems.length === 0) return null;

  return (
    <>
      <section
        aria-label="Due Today"
        className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 space-y-2.5"
      >
        <div className="flex items-center justify-between gap-2 px-0.5">
          <div className="flex items-center gap-2 min-w-0">
            <CalendarClock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span className="font-display font-bold text-xs uppercase tracking-wider text-ink">
              Due Today
            </span>
            <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-800 dark:text-amber-200 text-xs font-mono font-bold">
              {dueItems.length}
            </span>
          </div>
          <span className="text-[11px] font-medium text-muted hidden xs:inline">
            1-tap confirm · never auto-deducts
          </span>
        </div>

        <div className="space-y-1.5">
          {dueItems.map((item) => {
            const isOverdue = item.dueDate < todayISO;
            return (
              <div
                key={item.id}
                className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 rounded-xl border border-amber-500/20 bg-card/85 px-3 py-2"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs sm:text-sm font-bold text-ink truncate">
                      {item.name}
                    </span>
                    {isOverdue && (
                      <span className="px-1.5 py-0.5 rounded-md bg-flare-soft text-flare-text text-[10px] font-bold">
                        Overdue · {formatShortDate(item.dueDate)}
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-mono font-semibold text-muted mt-0.5">
                    {item.amount > 0
                      ? formatCurrency(item.amount, baseCurrency, numberFormat, isPrivacyMode)
                      : 'Reminder due'}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                  <button
                    type="button"
                    onClick={() => handleSkipToday(item)}
                    className="min-h-[34px] px-2.5 py-1 rounded-xl text-xs font-semibold text-muted hover:text-ink hover:bg-moss transition-colors cursor-pointer"
                    title="Dismiss for today"
                  >
                    Skip
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenConfirm(item)}
                    className="min-h-[34px] px-3 py-1 rounded-xl bg-pine hover:bg-pine-strong text-on-accent text-xs font-bold shadow-xs flex items-center gap-1 transition-all active:scale-95 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Log</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <Modal
        isOpen={Boolean(confirmPlan)}
        onClose={() => {
          if (!isSaving) setConfirmPlan(null);
        }}
        title={confirmPlan ? `Confirm "${confirmPlan.name}"` : 'Confirm Due'}
        description="Adjust the final amount or account before recording this payment."
        maxWidth="sm"
      >
        {confirmPlan && (
          <form onSubmit={handleConfirmLog} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">
                Final Amount ({baseCurrency})
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                autoFocus
                onFocus={(e) => e.currentTarget.select()}
                value={confirmAmount}
                onChange={(e) => setConfirmAmount(e.target.value)}
                placeholder="0.00"
                required={confirmPlan.kind !== 'doc_expiry'}
                className="w-full rounded-xl border border-line bg-card2 px-3.5 py-2.5 text-lg font-mono font-extrabold text-ink outline-none focus:border-pine"
              />
            </div>

            {accounts.length > 0 && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">
                  Account
                </label>
                <StyledSelect
                  value={confirmAccountId}
                  onChange={setConfirmAccountId}
                  options={accounts.map((a) => ({
                    value: a.id,
                    label: a.name,
                    sublabel: isPrivacyMode
                      ? '••••'
                      : formatCurrency(a.balance, a.currency, numberFormat),
                  }))}
                  placeholder="Select account…"
                />
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-line">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setConfirmPlan(null)}
                disabled={isSaving}
              >
                <X className="w-3.5 h-3.5 mr-1" />
                <span>Cancel</span>
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={isSaving}
              >
                <Check className="w-3.5 h-3.5 mr-1" />
                <span>Confirm &amp; Log</span>
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
};
