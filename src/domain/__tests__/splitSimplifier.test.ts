import { describe, it, expect } from 'vitest';
import {
  buildEqualShares,
  computeGroupBalances,
  simplifyGroupDebts,
} from '../splitSimplifier';
import type { GroupSplitExpense } from '../../types';

describe('splitSimplifier domain engine', () => {
  it('computes simple 3-person equal split paid by one person', () => {
    const participants = ['You', 'Aarav', 'Rohan'];
    const expenses: GroupSplitExpense[] = [
      {
        id: 'exp-1',
        description: 'Dinner at Thalassa',
        totalAmount: 3000,
        paidBy: 'You',
        date: '2026-10-01',
        splitMode: 'equal',
        shares: buildEqualShares(3000, participants),
      },
    ];

    const balances = computeGroupBalances(participants, expenses);
    expect(balances).toEqual({
      You: 2000,
      Aarav: -1000,
      Rohan: -1000,
    });

    const sum = Object.values(balances).reduce((acc, v) => acc + v, 0);
    expect(Math.abs(sum)).toBeLessThan(0.01);

    const transfers = simplifyGroupDebts(balances);
    expect(transfers).toHaveLength(2);
    expect(transfers).toEqual([
      { from: 'Aarav', to: 'You', amount: 1000 },
      { from: 'Rohan', to: 'You', amount: 1000 },
    ]);
  });

  it('simplifies a 4-person multi-payer Goa trip while preserving zero-sum conservation', () => {
    const participants = ['You', 'Aarav', 'Priya', 'Kabir'];
    const expenses: GroupSplitExpense[] = [
      {
        id: 'e1',
        description: 'Villa Booking',
        totalAmount: 12000,
        paidBy: 'You',
        date: '2026-11-10',
        splitMode: 'equal',
        shares: buildEqualShares(12000, participants), // 3000 each
      },
      {
        id: 'e2',
        description: 'Scooter Rentals',
        totalAmount: 3200,
        paidBy: 'Aarav',
        date: '2026-11-11',
        splitMode: 'equal',
        shares: buildEqualShares(3200, participants), // 800 each
      },
      {
        id: 'e3',
        description: 'Beach Shack Lunch',
        totalAmount: 2400,
        paidBy: 'Priya',
        date: '2026-11-11',
        splitMode: 'equal',
        shares: buildEqualShares(2400, participants), // 600 each
      },
      {
        id: 'e4',
        description: 'Flight Snacks (Kabir & Priya)',
        totalAmount: 1000,
        paidBy: 'Kabir',
        date: '2026-11-12',
        splitMode: 'custom',
        shares: [
          { participant: 'Kabir', amount: 400 },
          { participant: 'Priya', amount: 600 },
        ],
      },
    ];

    const balances = computeGroupBalances(participants, expenses);
    // Fair shares:
    // You: paid 12000, share 4400 => +7600
    // Aarav: paid 3200, share 4400 => -1200
    // Priya: paid 2400, share 4400 + 600 = 5000 => -2600
    // Kabir: paid 1000, share 4400 + 400 = 4800 => -3800
    expect(balances).toEqual({
      You: 7600,
      Aarav: -1200,
      Priya: -2600,
      Kabir: -3800,
    });

    const sumBalances = Object.values(balances).reduce((acc, v) => acc + v, 0);
    expect(Math.abs(sumBalances)).toBeLessThan(0.01);

    const transfers = simplifyGroupDebts(balances);
    // At most N - 1 = 3 transfers instead of 6 pairwise transfers
    expect(transfers.length).toBeLessThanOrEqual(3);
    expect(transfers).toEqual([
      { from: 'Kabir', to: 'You', amount: 3800 },
      { from: 'Priya', to: 'You', amount: 2600 },
      { from: 'Aarav', to: 'You', amount: 1200 },
    ]);
  });

  it('handles recorded settlements cleanly without double counting', () => {
    const participants = ['You', 'Meera', 'Dev'];
    const expenses: GroupSplitExpense[] = [
      {
        id: 'r1',
        description: 'Flat Wi-Fi & Electricity',
        totalAmount: 3001, // tests rounding penny distribution
        paidBy: 'Meera',
        date: '2026-12-01',
        splitMode: 'equal',
        shares: buildEqualShares(3001, participants),
      },
    ];

    const beforeSettle = computeGroupBalances(participants, expenses);
    expect(Math.abs(Object.values(beforeSettle).reduce((a, b) => a + b, 0))).toBeLessThan(0.01);

    // You already settled what you owed Meera
    const youOwe = -beforeSettle.You;
    const afterPartial = computeGroupBalances(participants, expenses, [
      {
        id: 's1',
        from: 'You',
        to: 'Meera',
        amount: youOwe,
        date: '2026-12-02',
      },
    ]);

    expect(afterPartial.You).toBe(0);
    const remainingTransfers = simplifyGroupDebts(afterPartial);
    expect(remainingTransfers).toEqual([
      { from: 'Dev', to: 'Meera', amount: 1000.33 },
    ]);
  });

  it('returns empty transfers when all participants are square', () => {
    const balances = computeGroupBalances(
      ['You', 'Sam'],
      [
        {
          id: 'b1',
          description: 'Cab',
          totalAmount: 500,
          paidBy: 'You',
          date: '2026-12-05',
          splitMode: 'equal',
          shares: buildEqualShares(500, ['You', 'Sam']),
        },
        {
          id: 'b2',
          description: 'Dinner',
          totalAmount: 500,
          paidBy: 'Sam',
          date: '2026-12-05',
          splitMode: 'equal',
          shares: buildEqualShares(500, ['You', 'Sam']),
        },
      ]
    );
    expect(balances).toEqual({ You: 0, Sam: 0 });
    expect(simplifyGroupDebts(balances)).toEqual([]);
  });
});
