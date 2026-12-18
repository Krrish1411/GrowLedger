import React, { useMemo, useState } from 'react';
import type { Account, Transaction } from '../../types';
import { useVault } from '../../context/VaultContext';
import { daysSinceCount, getEffectiveLastCountedAt } from '../../domain/householdPrefs';
import { formatDateISO } from '../../utils/dates';
import { tSimple, type SimpleLang } from '../../i18n/simple';
import { BellRing } from 'lucide-react';

interface CountNudgeProps {
  vaultId: string;
  account: Account | undefined;
  transactions: Transaction[];
  onOpenCount: () => void;
  lang?: SimpleLang;
  largeText?: boolean;
}

const DISMISS_KEY_PREFIX = 'growledger_nudge_dismissed_';

function isDismissedToday(vaultId: string, todayISO: string): boolean {
  if (typeof localStorage === 'undefined' || !vaultId) return false;
  try {
    return localStorage.getItem(`${DISMISS_KEY_PREFIX}${vaultId}`) === todayISO;
  } catch {
    return false;
  }
}

function saveDismissToday(vaultId: string, todayISO: string): void {
  if (typeof localStorage === 'undefined' || !vaultId) return;
  try {
    localStorage.setItem(`${DISMISS_KEY_PREFIX}${vaultId}`, todayISO);
  } catch {
    // ignore storage errors
  }
}

/**
 * Gentle marigold reminder when household cash has not been counted for 2+ days
 * (or never counted while having transactions).
 */
export const CountNudge: React.FC<CountNudgeProps> = ({
  vaultId,
  account,
  transactions,
  onOpenCount,
  lang = 'en',
  largeText = false,
}) => {
  const { householdPrefs } = useVault();
  const todayISO = useMemo(() => formatDateISO(new Date()), []);
  const [dismissed, setDismissed] = useState<boolean>(() => isDismissedToday(vaultId, todayISO));

  const lastCountedAt = useMemo(
    () => getEffectiveLastCountedAt(householdPrefs, vaultId),
    [householdPrefs, vaultId]
  );

  const accountHasTx = useMemo(() => {
    if (!account) return false;
    return transactions.some(
      (tx) => tx.accountId === account.id || tx.toAccountId === account.id
    );
  }, [account, transactions]);

  const days = useMemo(
    () => daysSinceCount(lastCountedAt, todayISO),
    [lastCountedAt, todayISO]
  );

  const shouldShow = useMemo(() => {
    if (!account || dismissed) return false;
    if (days === null) return accountHasTx;
    return days >= 2;
  }, [account, dismissed, days, accountHasTx]);

  if (!shouldShow) return null;

  const message =
    days === null
      ? tSimple(lang, 'nudgeNeverTitle')
      : tSimple(lang, 'nudgeDaysTitle', { days });

  const handleDismiss = () => {
    saveDismissToday(vaultId, todayISO);
    setDismissed(true);
  };

  return (
    <div
      role="status"
      className="rounded-2xl border border-mari/45 bg-mari-soft/85 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="flex items-start sm:items-center gap-2.5 min-w-0">
        <BellRing className="w-5 h-5 text-mari-text shrink-0 mt-0.5 sm:mt-0" />
        <p className={`${largeText ? 'text-lg' : 'text-sm'} font-semibold text-ink leading-snug`}>
          {message}
        </p>
      </div>

      <div className="flex items-center gap-2 shrink-0 flex-wrap">
        <button
          type="button"
          onClick={onOpenCount}
          className={`min-h-[44px] px-4 rounded-xl bg-pine hover:bg-pine-strong text-on-accent font-bold shadow-btn cursor-pointer transition-colors ${
            largeText ? 'text-base' : 'text-xs'
          }`}
        >
          {tSimple(lang, 'nudgeCountNow')}
        </button>
        <button
          type="button"
          onClick={handleDismiss}
          className={`min-h-[44px] px-3 rounded-xl text-ink/80 hover:text-ink font-semibold underline underline-offset-2 cursor-pointer ${
            largeText ? 'text-base' : 'text-xs'
          }`}
        >
          {tSimple(lang, 'nudgeDismissToday')}
        </button>
      </div>
    </div>
  );
};
