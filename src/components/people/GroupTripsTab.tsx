import React, { useEffect, useMemo, useState, lazy, Suspense } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Plus,
  Receipt,
  Share2,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useVault } from '../../context/VaultContext';
import { usePrivacy } from '../../context/PrivacyContext';
import { useConfirm } from '../../context/DialogContext';
import { useToast } from '../../ui/Toast';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { Modal } from '../common/Modal';
import { formatCurrency } from '../../utils/formatters';
import { formatReadableDate } from '../../utils/dates';
import {
  buildEqualShares,
  computeGroupBalances,
  simplifyGroupDebts,
  type SimplifiedDebtTransfer,
} from '../../domain/splitSimplifier';
import { generateUUID } from '../../services/storage';
import { round2 } from '../../domain/fx';
import type { GroupSplitExpense, SplitGroup } from '../../types';

const CURRENCY_OPTIONS = ['INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD', 'CAD', 'AUD'];

const UdharShareModal = lazy(() =>
  import('./UdharShareModal').then((m) => ({ default: m.UdharShareModal }))
);

export const GroupTripsTab: React.FC = () => {
  const {
    activeVault,
    accounts,
    peopleLedger,
    splitGroups,
    addSplitGroup,
    updateSplitGroup,
    deleteSplitGroup,
    addTransaction,
  } = useVault();
  const { isPrivacyMode } = usePrivacy();
  const confirm = useConfirm();
  const { toast } = useToast();

  const baseCurrency = activeVault?.currency || 'INR';
  const numberFormat = activeVault?.numberFormat || 'indian';

  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(
    splitGroups[0]?.id || null
  );

  useEffect(() => {
    if (!selectedGroupId && splitGroups.length > 0) {
      setSelectedGroupId(splitGroups[0].id);
    } else if (selectedGroupId && !splitGroups.some((g) => g.id === selectedGroupId)) {
      setSelectedGroupId(splitGroups[0]?.id || null);
    }
  }, [splitGroups, selectedGroupId]);

  const activeGroup = useMemo(
    () => splitGroups.find((g) => g.id === selectedGroupId) || null,
    [splitGroups, selectedGroupId]
  );

  // Known contact suggestions from People Ledger
  const knownContacts = useMemo(() => {
    const set = new Set<string>();
    for (const entry of peopleLedger) {
      const n = entry.contactName.trim();
      if (n && n.toLowerCase() !== 'you') set.add(n);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [peopleLedger]);

  // Create Group Modal state
  const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false);
  const [groupNameInput, setGroupNameInput] = useState('');
  const [groupCurrency, setGroupCurrency] = useState(baseCurrency);
  const [participants, setParticipants] = useState<string[]>(['You']);
  const [newParticipantInput, setNewParticipantInput] = useState('');
  const [groupFormError, setGroupFormError] = useState('');

  // Add Expense Modal state
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [expDesc, setExpDesc] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expDate, setExpDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [expPaidBy, setExpPaidBy] = useState('You');
  const [expSplitMode, setExpSplitMode] = useState<'equal' | 'custom'>('equal');
  const [expEqualMembers, setExpEqualMembers] = useState<string[]>([]);
  const [expCustomShares, setExpCustomShares] = useState<Record<string, string>>({});
  const [expError, setExpError] = useState('');

  // Settle & Record in Ledger Modal state
  const [transferToSettle, setTransferToSettle] = useState<SimplifiedDebtTransfer | null>(null);
  const [isShareSplitOpen, setIsShareSplitOpen] = useState(false);
  const [settleAccountId, setSettleAccountId] = useState('');
  const [settleDate, setSettleDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [isSettling, setIsSettling] = useState(false);

  const netBalances = useMemo(() => {
    if (!activeGroup) return {};
    return computeGroupBalances(
      activeGroup.participants,
      activeGroup.expenses,
      activeGroup.settlements || []
    );
  }, [activeGroup]);

  const simplifiedTransfers = useMemo(
    () => simplifyGroupDebts(netBalances),
    [netBalances]
  );

  const groupTotalSpent = useMemo(() => {
    if (!activeGroup) return 0;
    return activeGroup.expenses.reduce((sum, e) => sum + e.totalAmount, 0);
  }, [activeGroup]);

  const openCreateGroupModal = () => {
    setGroupNameInput('');
    setGroupCurrency(baseCurrency);
    setParticipants(['You']);
    setNewParticipantInput('');
    setGroupFormError('');
    setIsCreateGroupOpen(true);
  };

  const addParticipantChip = (rawName: string) => {
    const clean = rawName.trim();
    if (!clean) return;
    if (participants.some((p) => p.toLowerCase() === clean.toLowerCase())) {
      setNewParticipantInput('');
      return;
    }
    setParticipants((prev) => [...prev, clean]);
    setNewParticipantInput('');
    setGroupFormError('');
  };

  const removeParticipantChip = (name: string) => {
    setParticipants((prev) => prev.filter((p) => p !== name));
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = groupNameInput.trim();
    if (!trimmedName) {
      setGroupFormError('Please enter a group name (e.g. Goa Trip).');
      return;
    }
    const cleanParticipants = [...participants];
    const pendingInput = newParticipantInput.trim();
    if (
      pendingInput &&
      !cleanParticipants.some((p) => p.toLowerCase() === pendingInput.toLowerCase())
    ) {
      cleanParticipants.push(pendingInput);
    }
    if (cleanParticipants.length < 2) {
      setGroupFormError('Add at least 2 participants to split expenses.');
      return;
    }

    const created = await addSplitGroup({
      name: trimmedName,
      currency: groupCurrency,
      participants: cleanParticipants,
      expenses: [],
      settlements: [],
    });
    setSelectedGroupId(created.id);
    setIsCreateGroupOpen(false);
    toast({ message: `Created group "${created.name}"` });
  };

  const openAddExpenseModal = (group: SplitGroup) => {
    setExpDesc('');
    setExpAmount('');
    setExpDate(new Date().toISOString().split('T')[0]);
    setExpPaidBy(group.participants.includes('You') ? 'You' : group.participants[0] || 'You');
    setExpSplitMode('equal');
    setExpEqualMembers([...group.participants]);
    const initialCustom: Record<string, string> = {};
    for (const p of group.participants) {
      initialCustom[p] = '';
    }
    setExpCustomShares(initialCustom);
    setExpError('');
    setIsAddExpenseOpen(true);
  };

  const handleToggleEqualMember = (member: string) => {
    setExpEqualMembers((prev) => {
      if (prev.includes(member)) {
        return prev.length > 1 ? prev.filter((m) => m !== member) : prev;
      }
      return [...prev, member];
    });
  };

  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGroup) return;
    const total = round2(parseFloat(expAmount));
    if (!expDesc.trim()) {
      setExpError('Enter a short description for this expense.');
      return;
    }
    if (!Number.isFinite(total) || total <= 0) {
      setExpError('Enter a valid amount greater than 0.');
      return;
    }

    let shares: Array<{ participant: string; amount: number }> = [];
    if (expSplitMode === 'equal') {
      if (expEqualMembers.length === 0) {
        setExpError('Select at least one person in the split.');
        return;
      }
      shares = buildEqualShares(total, expEqualMembers);
    } else {
      shares = activeGroup.participants
        .map((p) => ({
          participant: p,
          amount: round2(parseFloat(expCustomShares[p] || '0') || 0),
        }))
        .filter((s) => s.amount > 0);
      const sum = round2(shares.reduce((acc, s) => acc + s.amount, 0));
      if (Math.abs(sum - total) > 0.02) {
        setExpError(
          `Custom split shares (${sum.toFixed(2)}) must add up to ${total.toFixed(2)}.`
        );
        return;
      }
    }

    const newExp: GroupSplitExpense = {
      id: generateUUID(),
      description: expDesc.trim(),
      totalAmount: total,
      paidBy: expPaidBy,
      date: expDate || new Date().toISOString().split('T')[0],
      splitMode: expSplitMode,
      shares,
    };

    await updateSplitGroup({
      ...activeGroup,
      expenses: [newExp, ...activeGroup.expenses],
    });
    setIsAddExpenseOpen(false);
    toast({ message: `Added "${newExp.description}" to ${activeGroup.name}` });
  };

  const handleDeleteExpense = async (expenseId: string, desc: string) => {
    if (!activeGroup) return;
    const ok = await confirm({
      title: 'Delete Group Expense',
      description: `Remove "${desc}" from ${activeGroup.name}? Balances will recalculate automatically.`,
      confirmText: 'Remove',
      variant: 'danger',
    });
    if (!ok) return;
    await updateSplitGroup({
      ...activeGroup,
      expenses: activeGroup.expenses.filter((ex) => ex.id !== expenseId),
    });
  };

  const handleDeleteGroup = async (group: SplitGroup) => {
    const ok = await confirm({
      title: `Delete "${group.name}"?`,
      description:
        'Delete this split group and its local expense history? Existing ledger transactions will remain untouched.',
      confirmText: 'Delete Group',
      variant: 'danger',
    });
    if (!ok) return;
    await deleteSplitGroup(group.id);
  };

  const openSettleTransferModal = (transfer: SimplifiedDebtTransfer) => {
    setTransferToSettle(transfer);
    setSettleAccountId(accounts[0]?.id || '');
    setSettleDate(new Date().toISOString().split('T')[0]);
  };

  const handleConfirmSettleTransfer = async (recordInLedger: boolean) => {
    if (!activeGroup || !transferToSettle || isSettling) return;
    const involvesYou =
      transferToSettle.from.toLowerCase() === 'you' ||
      transferToSettle.to.toLowerCase() === 'you';

    if (recordInLedger && involvesYou && !settleAccountId) {
      toast({ message: 'Please pick an account to record this ledger transaction.' });
      return;
    }

    setIsSettling(true);
    try {
      let linkedTxId: string | undefined;
      if (recordInLedger && involvesYou && settleAccountId) {
        const youPaid = transferToSettle.from.toLowerCase() === 'you';
        const tx = await addTransaction({
          date: settleDate,
          amount: transferToSettle.amount,
          type: youPaid ? 'expense' : 'income',
          currency: activeGroup.currency || baseCurrency,
          accountId: settleAccountId,
          subType: 'people_settlement',
          note: `Group settle (${activeGroup.name}): ${transferToSettle.from} -> ${transferToSettle.to}`,
        });
        linkedTxId = tx.id;
      }

      const nextSettlements = [
        ...(activeGroup.settlements || []),
        {
          id: generateUUID(),
          from: transferToSettle.from,
          to: transferToSettle.to,
          amount: transferToSettle.amount,
          date: settleDate,
          accountId: recordInLedger && involvesYou ? settleAccountId : undefined,
          linkedTxId,
        },
      ];

      await updateSplitGroup({
        ...activeGroup,
        settlements: nextSettlements,
      });

      setTransferToSettle(null);
      toast({
        message:
          recordInLedger && involvesYou
            ? 'Settled and recorded in your account ledger'
            : 'Marked transfer as settled',
      });
    } finally {
      setIsSettling(false);
    }
  };

  const customShareAllocated = useMemo(() => {
    return Object.values(expCustomShares).reduce((sum, val) => {
      const n = parseFloat(val || '0');
      return sum + (Number.isFinite(n) && n > 0 ? n : 0);
    }, 0);
  }, [expCustomShares]);

  return (
    <div className="space-y-4">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-card p-3.5 shadow-sm">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-xl bg-pine-soft border border-pine/20 grid place-items-center text-pine-text shrink-0">
            <Users className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h2 className="font-display font-bold text-sm sm:text-base text-ink">
              Group Trips & Roommate Splits
            </h2>
            <p className="text-xs text-muted">
              Split shared bills offline and collapse messy debts into minimum transfers
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openCreateGroupModal}
          className="px-3.5 py-2 rounded-xl bg-pine hover:bg-pine-strong text-on-accent text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Create Group</span>
        </button>
      </div>

      {splitGroups.length === 0 ? (
        <Card className="p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-pine-soft border border-pine/20 grid place-items-center mx-auto text-pine-text">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-display font-bold text-sm text-ink">
              No trip or roommate groups yet
            </h3>
            <p className="text-sm text-muted mt-1 max-w-md mx-auto">
              Create a group for Goa Trip, Flat 402 Expenses, or Team Lunch. Log who paid what, and GrowLedger calculates the fewest transfers to settle everyone up.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateGroupModal}
            className="px-4 py-2 rounded-xl bg-pine hover:bg-pine-strong text-on-accent text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create First Group</span>
          </button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Group List Sidebar */}
          <div className="lg:col-span-4 space-y-2">
            {splitGroups.map((group) => {
              const isSelected = activeGroup?.id === group.id;
              const bal = computeGroupBalances(
                group.participants,
                group.expenses,
                group.settlements || []
              );
              const pendingTransfers = simplifyGroupDebts(bal);
              const totalExp = group.expenses.reduce((s, e) => s + e.totalAmount, 0);

              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => setSelectedGroupId(group.id)}
                  className={`w-full text-left rounded-2xl border p-3.5 transition-all cursor-pointer ${
                    isSelected
                      ? 'border-pine bg-pine-soft/45 ring-1 ring-pine/30 shadow-xs'
                      : 'border-line bg-card hover:border-pine/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-display font-bold text-sm text-ink truncate">
                        {group.name}
                      </div>
                      <div className="text-xs text-muted mt-0.5 truncate">
                        {group.participants.length} members · {group.expenses.length}{' '}
                        {group.expenses.length === 1 ? 'expense' : 'expenses'}
                      </div>
                    </div>
                    <Badge tone={pendingTransfers.length === 0 ? 'pine' : 'mari'} size="xs">
                      {pendingTransfers.length === 0
                        ? 'Settled'
                        : `${pendingTransfers.length} pending`}
                    </Badge>
                  </div>
                  <div className="mt-2 pt-2 border-t border-line/60 flex items-center justify-between text-xs">
                    <span className="text-muted">Total spend</span>
                    <span className="font-mono font-bold text-ink num">
                      {formatCurrency(
                        totalExp,
                        group.currency || baseCurrency,
                        numberFormat,
                        isPrivacyMode
                      )}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Group Detail */}
          {activeGroup && (
            <div className="lg:col-span-8 space-y-4">
              {/* Group Header Card */}
              <div className="rounded-2xl border border-line bg-card p-4 space-y-3 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-display font-extrabold text-lg text-ink">
                        {activeGroup.name}
                      </h3>
                      <Badge tone="gray">{activeGroup.currency}</Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      {activeGroup.participants.map((p) => {
                        const bal = netBalances[p] || 0;
                        return (
                          <span
                            key={p}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${
                              bal > 0.01
                                ? 'bg-pine-soft/70 border-pine/30 text-pine-text'
                                : bal < -0.01
                                ? 'bg-flare-100/70 dark:bg-flare-950/40 border-flare-500/30 text-flare-700 dark:text-flare-400'
                                : 'bg-moss border-line text-muted'
                            }`}
                          >
                            <span>{p}</span>
                            <span className="font-mono num font-bold">
                              {bal > 0.01 ? '+' : ''}
                              {formatCurrency(
                                bal,
                                activeGroup.currency || baseCurrency,
                                numberFormat,
                                isPrivacyMode
                              )}
                            </span>
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openAddExpenseModal(activeGroup)}
                      className="px-3.5 py-2 rounded-xl bg-pine hover:bg-pine-strong text-on-accent text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Group Expense</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteGroup(activeGroup)}
                      aria-label={`Delete group ${activeGroup.name}`}
                      className="p-2 rounded-xl border border-line text-muted hover:text-flare-600 hover:bg-flare-50 dark:hover:bg-flare-950/40 cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="pt-2 border-t border-line flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                  <span>
                    Group Spend:{' '}
                    <strong className="font-mono text-ink num">
                      {formatCurrency(
                        groupTotalSpent,
                        activeGroup.currency || baseCurrency,
                        numberFormat,
                        isPrivacyMode
                      )}
                    </strong>
                  </span>
                  <span>
                    {activeGroup.expenses.length} expenses ·{' '}
                    {(activeGroup.settlements || []).length} recorded settlements
                  </span>
                </div>
              </div>

              {/* Simplified Settlement Plan Card */}
              <div className="rounded-2xl border border-pine/30 bg-pine-soft/35 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-pine-text shrink-0" />
                    <h4 className="font-display font-bold text-sm text-ink">
                      Who Owes Whom (Simplified)
                    </h4>
                  </div>
                  <Badge tone="pine" size="xs">
                    {simplifiedTransfers.length === 0
                      ? 'All Square'
                      : `${simplifiedTransfers.length} min transfer${simplifiedTransfers.length > 1 ? 's' : ''}`}
                  </Badge>
                </div>

                {simplifiedTransfers.length === 0 ? (
                  <div className="rounded-xl border border-line bg-card/90 p-3.5 flex items-center gap-2.5 text-xs text-ink">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="font-semibold">
                      Everyone is settled up! No pending transfers in this group.
                    </span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {simplifiedTransfers.map((tr) => {
                      const involvesYou =
                        tr.from.toLowerCase() === 'you' ||
                        tr.to.toLowerCase() === 'you';
                      return (
                        <div
                          key={`${tr.from}-${tr.to}`}
                          className="rounded-xl border border-line bg-card p-3 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
                            <span className="font-bold text-ink">{tr.from}</span>
                            <ArrowRight className="w-3.5 h-3.5 text-muted shrink-0" />
                            <span className="font-bold text-pine-text">{tr.to}</span>
                            <span className="font-mono font-extrabold text-ink num ml-1">
                              {formatCurrency(
                                tr.amount,
                                activeGroup.currency || baseCurrency,
                                numberFormat,
                                isPrivacyMode
                              )}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => openSettleTransferModal(tr)}
                            className="px-3 py-1.5 rounded-xl bg-pine hover:bg-pine-strong text-on-accent text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
                          >
                            <Wallet className="w-3.5 h-3.5" />
                            <span>
                              {involvesYou ? 'Settle & Record in Ledger' : 'Mark Settled'}
                            </span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Group Expense Feed */}
              <div className="rounded-2xl border border-line bg-card p-4 space-y-3 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Receipt className="w-4 h-4 text-muted" />
                    <h4 className="font-display font-bold text-sm text-ink">Group Expenses</h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => openAddExpenseModal(activeGroup)}
                    className="text-xs font-bold text-pine-text hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Expense
                  </button>
                </div>

                {activeGroup.expenses.length === 0 ? (
                  <p className="text-xs text-muted py-4 text-center">
                    No expenses logged yet. Add dinner, travel, or utility bills to compute simplified debts.
                  </p>
                ) : (
                  <div className="divide-y divide-line">
                    {activeGroup.expenses.map((exp) => (
                      <div
                        key={exp.id}
                        className="py-2.5 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-ink truncate">
                            {exp.description}
                          </div>
                          <div className="text-xs text-muted mt-0.5">
                            Paid by <strong className="text-ink">{exp.paidBy}</strong> ·{' '}
                            {formatReadableDate(exp.date)} ·{' '}
                            {exp.splitMode === 'equal'
                              ? `Equal (${exp.shares.length} ways)`
                              : `Custom (${exp.shares.length} ways)`}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono font-bold text-sm text-ink num">
                            {formatCurrency(
                              exp.totalAmount,
                              activeGroup.currency || baseCurrency,
                              numberFormat,
                              isPrivacyMode
                            )}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteExpense(exp.id, exp.description)}
                            aria-label={`Delete ${exp.description}`}
                            className="p-1.5 rounded-lg text-muted hover:text-flare-600 hover:bg-moss cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {(activeGroup.settlements || []).length > 0 && (
                  <div className="pt-3 border-t border-line space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-muted">
                      Recorded Settlements
                    </div>
                    {(activeGroup.settlements || []).map((st) => (
                      <div
                        key={st.id}
                        className="text-xs flex items-center justify-between gap-2 text-muted"
                      >
                        <span>
                          <strong className="text-ink">{st.from}</strong> paid{' '}
                          <strong className="text-ink">{st.to}</strong> on{' '}
                          {formatReadableDate(st.date)}
                          {st.linkedTxId && ' (Recorded in Ledger)'}
                        </span>
                        <span className="font-mono font-bold text-pine-text num">
                          {formatCurrency(
                            st.amount,
                            activeGroup.currency || baseCurrency,
                            numberFormat,
                            isPrivacyMode
                          )}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* CREATE GROUP MODAL */}
      <Modal
        isOpen={isCreateGroupOpen}
        onClose={() => setIsCreateGroupOpen(false)}
        title="Create Split Group"
        description="Track shared expenses for a trip, flat, or outing"
        maxWidth="md"
      >
        <form onSubmit={handleCreateGroup} className="space-y-4">
          {groupFormError && (
            <div className="p-2.5 rounded-xl bg-flare-100/70 border border-flare-500/30 text-flare-700 text-xs font-semibold">
              {groupFormError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">
                Group Name
              </label>
              <input
                type="text"
                placeholder="e.g. Goa Trip, Flat 402 Roommates…"
                value={groupNameInput}
                onChange={(e) => setGroupNameInput(e.target.value)}
                className="w-full rounded-xl border border-line bg-card px-3.5 py-2 text-xs text-ink outline-none focus:border-pine"
                autoFocus
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">
                Currency
              </label>
              <select
                value={groupCurrency}
                onChange={(e) => setGroupCurrency(e.target.value)}
                className="w-full rounded-xl border border-line bg-card px-3 py-2 text-xs font-semibold text-ink outline-none focus:border-pine cursor-pointer"
              >
                {CURRENCY_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-muted">
              Participants ({participants.length})
            </label>
            <div className="flex flex-wrap gap-1.5">
              {participants.map((p) => (
                <span
                  key={p}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-pine-soft text-pine-text text-xs font-bold border border-pine/20"
                >
                  <span>{p}</span>
                  <button
                    type="button"
                    onClick={() => removeParticipantChip(p)}
                    aria-label={`Remove ${p}`}
                    className="hover:text-flare-600 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Add friend name (e.g. Aarav)…"
                value={newParticipantInput}
                onChange={(e) => setNewParticipantInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addParticipantChip(newParticipantInput);
                  }
                }}
                className="flex-1 min-w-0 rounded-xl border border-line bg-card px-3.5 py-2 text-xs text-ink outline-none focus:border-pine"
              />
              <button
                type="button"
                onClick={() => addParticipantChip(newParticipantInput)}
                className="px-3 py-2 rounded-xl border border-line bg-card2 hover:bg-moss text-xs font-bold text-ink inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <UserPlus className="w-3.5 h-3.5 text-pine-text" />
                <span>Add</span>
              </button>
            </div>

            {knownContacts.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[11px] font-semibold text-muted">Quick add:</span>
                {knownContacts
                  .filter((c) => !participants.some((p) => p.toLowerCase() === c.toLowerCase()))
                  .slice(0, 6)
                  .map((contact) => (
                    <button
                      key={contact}
                      type="button"
                      onClick={() => addParticipantChip(contact)}
                      className="px-2 py-0.5 rounded-full border border-line bg-moss/60 hover:border-pine/50 text-[11px] font-semibold text-ink cursor-pointer"
                    >
                      + {contact}
                    </button>
                  ))}
              </div>
            )}
          </div>

          <div className="pt-2 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsCreateGroupOpen(false)}
              className="flex-1 py-2.5 rounded-xl border border-line hover:bg-moss text-xs font-semibold text-ink cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-pine hover:bg-pine-strong text-on-accent text-xs font-bold cursor-pointer"
            >
              Create Group
            </button>
          </div>
        </form>
      </Modal>

      {/* ADD EXPENSE MODAL */}
      {activeGroup && (
        <Modal
          isOpen={isAddExpenseOpen}
          onClose={() => setIsAddExpenseOpen(false)}
          title={`Add Expense — ${activeGroup.name}`}
          description="Choose who paid and split equally or by custom shares"
          maxWidth="md"
        >
          <form onSubmit={handleSaveExpense} className="space-y-4">
            {expError && (
              <div className="p-2.5 rounded-xl bg-flare-100/70 border border-flare-500/30 text-flare-700 text-xs font-semibold">
                {expError}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">
                Description
              </label>
              <input
                type="text"
                placeholder="e.g. Villa Booking, Cab from Airport…"
                value={expDesc}
                onChange={(e) => setExpDesc(e.target.value)}
                className="w-full rounded-xl border border-line bg-card px-3.5 py-2 text-xs text-ink outline-none focus:border-pine"
                autoFocus
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">
                  Total Amount ({activeGroup.currency})
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="0"
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value.replace(/[^\d.]/g, ''))}
                  className="w-full rounded-xl border border-line bg-card px-3.5 py-2 text-base font-display font-extrabold num text-ink outline-none focus:border-pine"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">
                  Date
                </label>
                <input
                  type="date"
                  value={expDate}
                  onChange={(e) => setExpDate(e.target.value)}
                  className="w-full rounded-xl border border-line bg-card px-3 py-2 text-xs font-mono font-semibold text-ink outline-none focus:border-pine cursor-pointer"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">
                Paid By
              </label>
              <select
                value={expPaidBy}
                onChange={(e) => setExpPaidBy(e.target.value)}
                className="w-full rounded-xl border border-line bg-card px-3 py-2 text-xs font-semibold text-ink outline-none focus:border-pine cursor-pointer"
              >
                {activeGroup.participants.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-muted">
                  Split Mode
                </label>
                <div className="inline-flex p-0.5 rounded-xl bg-moss/80 border border-line text-xs">
                  <button
                    type="button"
                    onClick={() => setExpSplitMode('equal')}
                    className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
                      expSplitMode === 'equal'
                        ? 'bg-card text-ink shadow-xs'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    Equal
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpSplitMode('custom')}
                    className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
                      expSplitMode === 'custom'
                        ? 'bg-card text-ink shadow-xs'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    Custom
                  </button>
                </div>
              </div>

              {expSplitMode === 'equal' ? (
                <div className="rounded-xl border border-line bg-moss/40 p-3 space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    {activeGroup.participants.map((p) => {
                      const active = expEqualMembers.includes(p);
                      return (
                        <button
                          key={p}
                          type="button"
                          onClick={() => handleToggleEqualMember(p)}
                          className={`px-2.5 py-1 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                            active
                              ? 'border-pine bg-pine-soft text-pine-text'
                              : 'border-line bg-card text-muted'
                          }`}
                        >
                          {p}
                        </button>
                      );
                    })}
                  </div>
                  <div className="text-xs text-muted">
                    Each selected person owes{' '}
                    <strong className="font-mono text-ink num">
                      {formatCurrency(
                        expEqualMembers.length > 0 && parseFloat(expAmount) > 0
                          ? round2(parseFloat(expAmount) / expEqualMembers.length)
                          : 0,
                        activeGroup.currency || baseCurrency,
                        numberFormat,
                        false
                      )}
                    </strong>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-line bg-moss/40 p-3 space-y-2">
                  {activeGroup.participants.map((p) => (
                    <div key={p} className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-ink truncate">{p}</span>
                      <input
                        type="text"
                        inputMode="decimal"
                        placeholder="0"
                        value={expCustomShares[p] || ''}
                        onChange={(e) =>
                          setExpCustomShares((prev) => ({
                            ...prev,
                            [p]: e.target.value.replace(/[^\d.]/g, ''),
                          }))
                        }
                        className="w-28 rounded-lg border border-line bg-card px-2.5 py-1 text-right text-xs font-mono font-bold text-ink outline-none focus:border-pine"
                      />
                    </div>
                  ))}
                  <div className="pt-1.5 border-t border-line/60 flex items-center justify-between text-xs">
                    <span className="text-muted">Allocated:</span>
                    <span className="font-mono font-bold text-ink num">
                      {customShareAllocated.toFixed(2)} /{' '}
                      {(parseFloat(expAmount || '0') || 0).toFixed(2)}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsAddExpenseOpen(false)}
                className="flex-1 py-2.5 rounded-xl border border-line hover:bg-moss text-xs font-semibold text-ink cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-pine hover:bg-pine-strong text-on-accent text-xs font-bold cursor-pointer"
              >
                Save Expense
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* SETTLE & RECORD IN LEDGER MODAL */}
      {activeGroup && transferToSettle && (
        <Modal
          isOpen={true}
          onClose={() => setTransferToSettle(null)}
          title="Settle Group Transfer"
          description={`${transferToSettle.from} -> ${transferToSettle.to} (${activeGroup.name})`}
          maxWidth="sm"
        >
          <div className="space-y-4">
            <div className="rounded-xl border border-line bg-moss/60 p-3.5 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-muted">
                Settlement Amount
              </span>
              <span className="font-display font-extrabold text-xl num text-ink">
                {formatCurrency(
                  transferToSettle.amount,
                  activeGroup.currency || baseCurrency,
                  numberFormat,
                  isPrivacyMode
                )}
              </span>
            </div>

            {(transferToSettle.from.toLowerCase() === 'you' ||
              transferToSettle.to.toLowerCase() === 'you') && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">
                  {transferToSettle.from.toLowerCase() === 'you'
                    ? 'Pay From Account'
                    : 'Receive Into Account'}
                </label>
                <select
                  value={settleAccountId}
                  onChange={(e) => setSettleAccountId(e.target.value)}
                  className="w-full rounded-xl border border-line bg-card px-3 py-2 text-xs font-semibold text-ink outline-none focus:border-pine cursor-pointer"
                >
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} (
                      {formatCurrency(a.balance, a.currency, numberFormat, isPrivacyMode)})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">
                Settlement Date
              </label>
              <input
                type="date"
                value={settleDate}
                onChange={(e) => setSettleDate(e.target.value)}
                className="w-full rounded-xl border border-line bg-card px-3 py-2 text-xs font-mono font-semibold text-ink outline-none focus:border-pine cursor-pointer"
              />
            </div>

            <div className="pt-1 flex flex-col gap-2">
              {(transferToSettle.from.toLowerCase() === 'you' ||
                transferToSettle.to.toLowerCase() === 'you') && (
                <button
                  type="button"
                  disabled={isSettling || !settleAccountId}
                  onClick={() => handleConfirmSettleTransfer(true)}
                  className="w-full py-2.5 rounded-xl bg-pine hover:bg-pine-strong text-on-accent text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45"
                >
                  <Wallet className="w-4 h-4" />
                  <span>
                    {isSettling ? 'Recording…' : 'Confirm & Record in Account Ledger'}
                  </span>
                </button>
              )}

              <button
                type="button"
                disabled={isSettling}
                onClick={() => handleConfirmSettleTransfer(false)}
                className="w-full py-2 rounded-xl border border-line hover:bg-moss text-xs font-semibold text-ink cursor-pointer disabled:opacity-45"
              >
                {transferToSettle.from.toLowerCase() === 'you' ||
                transferToSettle.to.toLowerCase() === 'you'
                  ? 'Mark Settled Only (Without Ledger Entry)'
                  : 'Confirm Transfer Settled'}
              </button>
            </div>
          </div>
        </Modal>
      )}
      {isShareSplitOpen && activeGroup && (
        <Suspense fallback={null}>
          <UdharShareModal
            isOpen={isShareSplitOpen}
            onClose={() => setIsShareSplitOpen(false)}
            mode="group"
            title={activeGroup.name}
            currency={activeGroup.currency}
            totalSpend={groupTotalSpent}
            transfers={simplifiedTransfers.map((tr) => ({
              from: tr.from,
              to: tr.to,
              amount: tr.amount,
            }))}
          />
        </Suspense>
      )}
    </div>
  );
};
