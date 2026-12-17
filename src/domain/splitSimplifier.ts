import type { GroupSettlementRecord, GroupSplitExpense } from '../types';
import { round2 } from './fx';

export interface SimplifiedDebtTransfer {
  from: string;
  to: string;
  amount: number;
}

/**
 * Computes net balance per participant across all group expenses and recorded settlements.
 * Positive (+) means the participant is owed money.
 * Negative (-) means the participant owes money.
 * Preserves the zero-sum invariant when expense share sums equal totalAmount.
 */
export function computeGroupBalances(
  participants: string[],
  expenses: GroupSplitExpense[],
  settlements: GroupSettlementRecord[] = []
): Record<string, number> {
  const balances: Record<string, number> = {};

  const ensure = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return '';
    if (!(trimmed in balances)) {
      balances[trimmed] = 0;
    }
    return trimmed;
  };

  for (const p of participants) {
    ensure(p);
  }

  for (const exp of expenses) {
    const payer = ensure(exp.paidBy);
    if (payer) {
      balances[payer] = round2((balances[payer] || 0) + (Number(exp.totalAmount) || 0));
    }
    for (const share of exp.shares || []) {
      const member = ensure(share.participant);
      if (member) {
        balances[member] = round2((balances[member] || 0) - (Number(share.amount) || 0));
      }
    }
  }

  for (const settle of settlements) {
    const amt = round2(Number(settle.amount) || 0);
    if (amt <= 0) continue;
    const from = ensure(settle.from);
    const to = ensure(settle.to);
    if (from && to && from !== to) {
      balances[from] = round2((balances[from] || 0) + amt);
      balances[to] = round2((balances[to] || 0) - amt);
    }
  }

  for (const key of Object.keys(balances)) {
    balances[key] = Math.abs(balances[key]) < 0.005 ? 0 : round2(balances[key]);
  }

  return balances;
}

/**
 * Deterministic greedy minimum-transfers algorithm:
 * Pairs the largest net debtor with the largest net creditor until all balances settle (< 0.01).
 */
export function simplifyGroupDebts(
  netBalances: Record<string, number>
): SimplifiedDebtTransfer[] {
  const debtors: Array<{ name: string; remaining: number }> = [];
  const creditors: Array<{ name: string; remaining: number }> = [];

  for (const [name, raw] of Object.entries(netBalances)) {
    const val = round2(raw);
    if (val < -0.01) {
      debtors.push({ name, remaining: round2(-val) });
    } else if (val > 0.01) {
      creditors.push({ name, remaining: val });
    }
  }

  const sortQueue = (a: { name: string; remaining: number }, b: { name: string; remaining: number }) => {
    const diff = b.remaining - a.remaining;
    if (Math.abs(diff) > 0.005) return diff;
    return a.name.localeCompare(b.name);
  };

  debtors.sort(sortQueue);
  creditors.sort(sortQueue);

  const transfers: SimplifiedDebtTransfer[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const transferAmt = round2(Math.min(debtor.remaining, creditor.remaining));

    if (transferAmt >= 0.01) {
      transfers.push({
        from: debtor.name,
        to: creditor.name,
        amount: transferAmt,
      });
    }

    debtor.remaining = round2(debtor.remaining - transferAmt);
    creditor.remaining = round2(creditor.remaining - transferAmt);

    if (debtor.remaining < 0.01) i += 1;
    if (creditor.remaining < 0.01) j += 1;
  }

  return transfers;
}

/**
 * Helper to split an amount cleanly across selected participants, putting any 0.01 rounding
 * remainder on the first selected participant so sum(shares) === totalAmount exactly.
 */
export function buildEqualShares(
  totalAmount: number,
  selectedParticipants: string[]
): Array<{ participant: string; amount: number }> {
  const clean = selectedParticipants.map((p) => p.trim()).filter(Boolean);
  if (clean.length === 0 || totalAmount <= 0) return [];
  const totalCents = Math.round(totalAmount * 100);
  const baseCents = Math.floor(totalCents / clean.length);
  const remainder = totalCents - baseCents * clean.length;

  return clean.map((participant, idx) => ({
    participant,
    amount: (baseCents + (idx < remainder ? 1 : 0)) / 100,
  }));
}
