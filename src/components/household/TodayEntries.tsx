import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Account, Transaction } from '../../types';
import { useVault } from '../../context/VaultContext';
import { usePrivacy } from '../../context/PrivacyContext';
import { useToast } from '../../ui/Toast';
import { filterTodayHouseholdTx } from '../../domain/householdCash';
import { formatDateISO } from '../../utils/dates';
import { formatCurrency } from '../../utils/formatters';
import { tSimple, type SimpleLang } from '../../i18n/simple';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { round2 } from '../../domain/fx';
import { Trash2 } from 'lucide-react';

interface TodayEntriesProps {
  account: Account;
  numberFormat?: 'indian' | 'international';
  lang?: SimpleLang;
}

const MAX_ROWS = 8;

export const TodayEntries: React.FC<TodayEntriesProps> = ({
  account,
  numberFormat = 'indian',
  lang = 'en',
}) => {
  const { transactions, deleteTransaction, addTransaction, updateTransaction } = useVault();
  const { isPrivacyMode } = usePrivacy();
  const { toast } = useToast();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [editAmountStr, setEditAmountStr] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const editInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!editingTx) return;
    const raf = requestAnimationFrame(() => {
      editInputRef.current?.focus();
      editInputRef.current?.select();
    });
    return () => cancelAnimationFrame(raf);
  }, [editingTx]);

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTx || isSavingEdit) return;
    const parsed = Number.parseFloat(editAmountStr);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    const nextAmount = round2(parsed);
    const label =
      editingTx.note?.trim() ||
      (editingTx.type === 'income' ? tSimple(lang, 'incomeBtn') : tSimple(lang, 'expenseBtn'));
    setIsSavingEdit(true);
    try {
      await updateTransaction({ ...editingTx, amount: nextAmount });
      toast({
        message: tSimple(lang, 'entryUpdatedToast', {
          label,
          amount: formatCurrency(nextAmount, editingTx.currency, numberFormat),
        }),
      });
      setEditingTx(null);
    } finally {
      setIsSavingEdit(false);
    }
  };

  const todayISO = useMemo(() => formatDateISO(new Date()), []);
  const todayList = useMemo(
    () => filterTodayHouseholdTx(transactions, account.id, todayISO),
    [transactions, account.id, todayISO]
  );
  const visibleRows = useMemo(() => todayList.slice(0, MAX_ROWS), [todayList]);

  const handleDelete = async (tx: Transaction) => {
    const label =
      tx.note?.trim() ||
      (tx.type === 'income' ? tSimple(lang, 'incomeBtn') : tSimple(lang, 'expenseBtn'));
    setDeletingId(tx.id);
    try {
      const savedTx = tx;
      await deleteTransaction(tx.id);
      toast({
        message: tSimple(lang, 'entryDeletedToast', { label }),
        action: {
          label: tSimple(lang, 'undo'),
          onClick: async () => {
            const { id: _id, vaultId: _v, updatedAt: _u, ...rest } = savedTx;
            await addTransaction(rest);
          },
        },
      });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="rounded-3xl border border-line bg-card p-4 sm:p-5 shadow-card space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-ink">{tSimple(lang, 'todayEntriesTitle')}</h2>
        {todayList.length > 0 && (
          <Link
            to="/transactions"
            className="min-h-[44px] px-2.5 inline-flex items-center text-base font-bold text-pine-text hover:underline"
          >
            {tSimple(lang, 'viewAllEntries')}
          </Link>
        )}
      </div>

      {visibleRows.length === 0 ? (
        <p className="text-base text-muted">{tSimple(lang, 'todayEntriesEmpty')}</p>
      ) : (
        <ul className="divide-y divide-line/60">
          {visibleRows.map((tx) => {
            const isIncome =
              tx.type === 'income' ||
              (tx.type === 'transfer' && tx.toAccountId === account.id);
            const label =
              tx.note?.trim() ||
              (isIncome ? tSimple(lang, 'incomeBtn') : tSimple(lang, 'expenseBtn'));
            const sign = isIncome ? '+' : '-';

            return (
              <li
                key={tx.id}
                className="py-2 flex items-center justify-between gap-2"
              >
                <span className="text-lg font-medium text-ink truncate min-w-0">
                  {label}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  {isPrivacyMode ? (
                    <span
                      className={`text-lg font-mono font-bold tabular-nums px-2 py-1 ${
                        isIncome ? 'text-pine-text' : 'text-flare-text'
                      }`}
                    >
                      ₹ ••••
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTx(tx);
                        setEditAmountStr(String(tx.amount));
                      }}
                      title={tSimple(lang, 'tapAmountToEditHint')}
                      className={`min-h-[44px] text-lg font-mono font-bold tabular-nums hover:bg-moss/60 px-2 py-1 rounded-xl transition-colors cursor-pointer ${
                        isIncome ? 'text-pine-text' : 'text-flare-text'
                      }`}
                    >
                      {`${sign}${formatCurrency(tx.amount, tx.currency, numberFormat)}`}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(tx)}
                    disabled={deletingId === tx.id}
                    aria-label={`Delete ${label}`}
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-muted hover:text-flare-text hover:bg-moss/60 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {editingTx && (
        <Modal
          isOpen={Boolean(editingTx)}
          onClose={() => setEditingTx(null)}
          maxWidth="sm"
          swipeToClose
          title={tSimple(lang, 'editAmountTitle')}
        >
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-base font-bold text-ink truncate">
                {editingTx.note?.trim() ||
                  (editingTx.type === 'income'
                    ? tSimple(lang, 'incomeBtn')
                    : tSimple(lang, 'expenseBtn'))}
              </span>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-moss text-ink shrink-0">
                {account.name}
              </span>
            </div>

            <input
              ref={editInputRef}
              type="number"
              inputMode="decimal"
              step="any"
              min="0.01"
              required
              value={editAmountStr}
              onChange={(e) => setEditAmountStr(e.target.value)}
              className="w-full rounded-2xl border border-line bg-card2 px-4 py-3 text-3xl font-mono font-extrabold text-center text-ink focus:outline-none focus:border-pine"
            />

            <div className="space-y-2">
              <Button
                type="submit"
                size="touch"
                className="w-full"
                disabled={isSavingEdit || !(Number.parseFloat(editAmountStr) > 0)}
              >
                {tSimple(lang, 'saveAmountBtn', {
                  amount: formatCurrency(
                    Number.isFinite(Number.parseFloat(editAmountStr)) && Number.parseFloat(editAmountStr) > 0
                      ? Number.parseFloat(editAmountStr)
                      : 0,
                    editingTx.currency,
                    numberFormat
                  ),
                })}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="touch"
                className="w-full"
                onClick={() => setEditingTx(null)}
              >
                {tSimple(lang, 'close')}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
