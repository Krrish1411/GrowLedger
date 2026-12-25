import React, { useEffect, useMemo, useState } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { HoldToConfirmButton } from '../common/HoldToConfirmButton';
import type { Account, AccountType, PeopleLedgerEntry, Transaction } from '../../types';
import { getAccountDeleteImpact } from '../../domain/accountLifecycle';
import { formatCurrency } from '../../utils/formatters';
import { ArrowRightLeft, AlertTriangle, Plus, ShieldCheck, Trash2 } from 'lucide-react';

export interface DeleteAccountModalSubmit {
  mode: 'preserve' | 'move' | 'delete_all';
  targetAccountId?: string;
  newAccount?: {
    name: string;
    type: AccountType;
    currency: string;
    tag: 'personal' | 'household';
  };
}

interface DeleteAccountModalProps {
  account: Account | null;
  accounts: Account[];
  transactions: Transaction[];
  peopleLedger: PeopleLedgerEntry[];
  onClose: () => void;
  onConfirmDelete: (payload: DeleteAccountModalSubmit) => Promise<void>;
}

export const DeleteAccountModal: React.FC<DeleteAccountModalProps> = ({
  account,
  accounts,
  transactions,
  peopleLedger,
  onClose,
  onConfirmDelete,
}) => {
  const otherAccounts = useMemo(
    () => (account ? accounts.filter((a) => a.id !== account.id) : []),
    [accounts, account]
  );

  const impact = useMemo(() => {
    if (!account) {
      return { transactionCount: 0, peopleCount: 0, settlementCount: 0, totalLinkedCount: 0 };
    }
    return getAccountDeleteImpact(account.id, transactions, peopleLedger);
  }, [account, transactions, peopleLedger]);

  const [mode, setMode] = useState<'preserve' | 'move' | 'delete_all'>('preserve');
  const [targetMode, setTargetMode] = useState<'existing' | 'new'>(
    otherAccounts.length > 0 ? 'existing' : 'new'
  );
  const [selectedTargetId, setSelectedTargetId] = useState<string>(otherAccounts[0]?.id || '');
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState<AccountType>('bank');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setMode('preserve');
    setTargetMode(otherAccounts.length > 0 ? 'existing' : 'new');
    setSelectedTargetId(otherAccounts[0]?.id || '');
    setNewName('');
    setNewType('bank');
  }, [account?.id, otherAccounts]);

  if (!account) return null;

  const hasLinkedRecords = impact.totalLinkedCount > 0;
  const effectiveMode = hasLinkedRecords ? mode : 'preserve';

  const effectiveTargetId =
    otherAccounts.some((a) => a.id === selectedTargetId) ? selectedTargetId : otherAccounts[0]?.id || '';

  const canSubmit =
    !isSubmitting &&
    (effectiveMode !== 'move' ||
      (targetMode === 'existing' ? Boolean(effectiveTargetId) : newName.trim().length > 0));

  const handleConfirm = async () => {
    if (!canSubmit) return;
    setIsSubmitting(true);
    try {
      if (effectiveMode === 'move') {
        if (targetMode === 'new') {
          await onConfirmDelete({
            mode: 'move',
            newAccount: {
              name: newName.trim(),
              type: newType,
              currency: account.currency,
              tag: account.tag === 'household' ? 'household' : 'personal',
            },
          });
        } else {
          await onConfirmDelete({
            mode: 'move',
            targetAccountId: effectiveTargetId,
          });
        }
      } else {
        await onConfirmDelete({ mode: effectiveMode });
      }
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={Boolean(account)} onClose={onClose} title={`Delete "${account.name}"`}>
      <div className="space-y-4">
        {/* Impact Summary */}
        <div className="p-3.5 rounded-xl bg-moss/60 border border-line text-xs space-y-1.5">
          <div className="font-bold text-ink flex items-center gap-1.5">
            {hasLinkedRecords ? (
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
            ) : (
              <ShieldCheck className="w-4 h-4 text-pine-text shrink-0" />
            )}
            <span>
              {hasLinkedRecords
                ? 'This account has linked records'
                : 'No transactions or People records are linked to this account'}
            </span>
          </div>
          {hasLinkedRecords ? (
            <p className="text-muted">
              Found <strong className="text-ink">{impact.transactionCount}</strong> transactions,{' '}
              <strong className="text-ink">{impact.peopleCount}</strong> people entries, and{' '}
              <strong className="text-ink">{impact.settlementCount}</strong> settlements referencing{' '}
              <strong className="text-ink">{account.name}</strong>. Choose what happens to them:
            </p>
          ) : (
            <p className="text-muted leading-relaxed">
              Deleting <strong className="text-ink">{account.name}</strong> will permanently remove this account card.
              {Math.abs(account.balance) > 0.001 && (
                <span className="block mt-1.5 text-mari-700 dark:text-mari-300 font-medium">
                  Note: Its current balance ({formatCurrency(account.balance, account.currency)}) has no linked entries and will be removed from your total liquidity.
                </span>
              )}
            </p>
          )}
        </div>

        {/* Strategy Choices (Only needed when linked records exist) */}
        {hasLinkedRecords && (
        <div className="space-y-2.5">
          {/* Option 1: Preserve (Default) */}
          <label
            className={`block p-3.5 rounded-xl border cursor-pointer transition-all ${
              mode === 'preserve'
                ? 'border-pine bg-pine-soft/40 ring-1 ring-pine/30'
                : 'border-line bg-card2 hover:border-pine/40'
            }`}
          >
            <div className="flex items-start gap-2.5">
              <input
                type="radio"
                name="deleteAccountMode"
                checked={mode === 'preserve'}
                onChange={() => setMode('preserve')}
                className="mt-1 accent-pine"
              />
              <div className="space-y-0.5">
                <div className="text-sm font-bold text-ink flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-pine-text" />
                  <span>Preserve all entries (Default)</span>
                </div>
                <p className="text-xs text-muted">
                  Deletes only the account card. All historical transactions and reports remain intact.
                </p>
              </div>
            </div>
          </label>

          {/* Option 2: 1-Click Move to another or new account */}
          {impact.totalLinkedCount > 0 && (
            <div
              className={`p-3.5 rounded-xl border transition-all ${
                mode === 'move'
                  ? 'border-pine bg-pine-soft/40 ring-1 ring-pine/30'
                  : 'border-line bg-card2 hover:border-pine/40'
              }`}
            >
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="radio"
                  name="deleteAccountMode"
                  checked={mode === 'move'}
                  onChange={() => setMode('move')}
                  className="mt-1 accent-pine"
                />
                <div className="space-y-0.5 flex-1">
                  <div className="text-sm font-bold text-ink flex items-center gap-1.5">
                    <ArrowRightLeft className="w-4 h-4 text-pine-text" />
                    <span>Move all entries to another or new account (1-Click)</span>
                  </div>
                  <p className="text-xs text-muted">
                    Re-links every transaction, people entry, and balance automatically before deleting.
                  </p>
                </div>
              </label>

              {mode === 'move' && (
                <div className="mt-3 pl-6 space-y-3 border-t border-line/60 pt-3">
                  <div className="flex gap-2">
                    {otherAccounts.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setTargetMode('existing')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer border transition-colors ${
                          targetMode === 'existing'
                            ? 'bg-pine text-on-accent border-pine'
                            : 'bg-card border-line text-ink hover:bg-moss'
                        }`}
                      >
                        Existing Account
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setTargetMode('new')}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer border transition-colors ${
                        targetMode === 'new'
                          ? 'bg-pine text-on-accent border-pine'
                          : 'bg-card border-line text-ink hover:bg-moss'
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Create New Account</span>
                    </button>
                  </div>

                  {targetMode === 'existing' && otherAccounts.length > 0 ? (
                    <div>
                      <label className="block text-xs font-semibold text-muted mb-1">
                        Destination Account
                      </label>
                      <select
                        value={effectiveTargetId}
                        onChange={(e) => setSelectedTargetId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-line bg-card text-sm text-ink"
                      >
                        {otherAccounts.map((acc) => (
                          <option key={acc.id} value={acc.id}>
                            {acc.name} ({acc.type.replace('_', ' ')})
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-xs font-semibold text-muted mb-1">
                          New Account Name *
                        </label>
                        <input
                          type="text"
                          value={newName}
                          onChange={(e) => setNewName(e.target.value)}
                          placeholder="e.g. HDFC New Savings"
                          className="w-full px-3 py-2 rounded-xl border border-line bg-card text-sm text-ink"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-muted mb-1">
                          Account Type
                        </label>
                        <select
                          value={newType}
                          onChange={(e) => setNewType(e.target.value as AccountType)}
                          className="w-full px-3 py-2 rounded-xl border border-line bg-card text-sm text-ink"
                        >
                          <option value="bank">Bank Account</option>
                          <option value="cash">Cash Wallet</option>
                          <option value="upi">UPI / Digital</option>
                          <option value="credit_card">Credit Card</option>
                          <option value="wallet">Prepaid Wallet</option>
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Option 3: Delete All */}
          {impact.totalLinkedCount > 0 && (
            <label
              className={`block p-3.5 rounded-xl border cursor-pointer transition-all ${
                mode === 'delete_all'
                  ? 'border-flare bg-flare-soft/50 ring-1 ring-flare/30'
                  : 'border-line bg-card2 hover:border-flare/40'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <input
                  type="radio"
                  name="deleteAccountMode"
                  checked={mode === 'delete_all'}
                  onChange={() => setMode('delete_all')}
                  className="mt-1 accent-rose-600"
                />
                <div className="space-y-0.5">
                  <div className="text-sm font-bold text-flare-text flex items-center gap-1.5">
                    <Trash2 className="w-4 h-4" />
                    <span>
                      Delete account AND all {impact.totalLinkedCount} linked{' '}
                      {impact.totalLinkedCount === 1 ? 'record' : 'records'}
                    </span>
                  </div>
                  <p className="text-xs text-muted">
                    Permanently removes this account and wipes all linked transactions and people entries attached to it.
                  </p>
                </div>
              </div>
            </label>
          )}
        </div>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-line">
          <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          {effectiveMode === 'delete_all' || !hasLinkedRecords ? (
            <HoldToConfirmButton
              onConfirm={handleConfirm}
              disabled={!canSubmit || isSubmitting}
              isLoading={isSubmitting}
              durationMs={1100}
              label={effectiveMode === 'delete_all' ? 'Hold to Delete All' : 'Hold to Delete Account'}
              holdingLabel="Keep holding to delete…"
            />
          ) : (
            <Button
              type="button"
              variant="primary"
              onClick={handleConfirm}
              disabled={!canSubmit}
            >
              {isSubmitting ? 'Processing…' : 'Move & Delete Account'}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
};
