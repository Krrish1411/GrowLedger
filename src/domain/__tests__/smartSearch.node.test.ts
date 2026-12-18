import test from 'node:test';
import assert from 'node:assert/strict';
import {
  matchesSmartSearch,
  parseSmartSearch,
  type SmartSearchCandidate,
} from '../smartSearch';

const NOW = new Date(2026, 11, 18, 10, 0, 0); // Friday, 2026-12-18

function makeCandidate(overrides: Partial<SmartSearchCandidate> = {}): SmartSearchCandidate {
  return {
    date: '2026-12-18',
    amount: 750,
    title: 'Swiggy Food Order',
    subtitle: 'Food',
    note: 'Dinner with team',
    categoryName: 'Food & Dining',
    accountName: 'HDFC Bank',
    ...overrides,
  };
}

test('parseSmartSearch parses >, >=, <, <= amount predicates and keywords cleanly', () => {
  const gt = parseSmartSearch('>500 food', NOW);
  assert.deepEqual(gt.amountFilters, [{ op: '>', value: 500 }]);
  assert.deepEqual(gt.keywords, ['food']);
  assert.equal(gt.dateFilter, null);

  const range = parseSmartSearch('>=1,000 <=2.5k hdfc', NOW);
  assert.deepEqual(range.amountFilters, [
    { op: '>=', value: 1000 },
    { op: '<=', value: 2500 },
  ]);
  assert.deepEqual(range.keywords, ['hdfc']);

  const lt = parseSmartSearch('<200', NOW);
  assert.deepEqual(lt.amountFilters, [{ op: '<', value: 200 }]);
  assert.deepEqual(lt.keywords, []);
});

test('parseSmartSearch extracts relative date phrases accurately', () => {
  const today = parseSmartSearch('today coffee', NOW);
  assert.equal(today.dateFilter?.start, '2026-12-18');
  assert.equal(today.dateFilter?.end, '2026-12-18');
  assert.deepEqual(today.keywords, ['coffee']);

  const yesterday = parseSmartSearch('yesterday', NOW);
  assert.equal(yesterday.dateFilter?.start, '2026-12-17');
  assert.equal(yesterday.dateFilter?.end, '2026-12-17');

  // 2026-12-18 is Friday -> Mon Dec 14 .. Sun Dec 20
  const thisWeek = parseSmartSearch('this week groceries', NOW);
  assert.equal(thisWeek.dateFilter?.start, '2026-12-14');
  assert.equal(thisWeek.dateFilter?.end, '2026-12-20');

  const lastWeek = parseSmartSearch('last week', NOW);
  assert.equal(lastWeek.dateFilter?.start, '2026-12-07');
  assert.equal(lastWeek.dateFilter?.end, '2026-12-13');

  const thisMonth = parseSmartSearch('this month', NOW);
  assert.equal(thisMonth.dateFilter?.start, '2026-12-01');
  assert.equal(thisMonth.dateFilter?.end, '2026-12-31');

  const lastMonth = parseSmartSearch('last month rent', NOW);
  assert.equal(lastMonth.dateFilter?.start, '2026-11-01');
  assert.equal(lastMonth.dateFilter?.end, '2026-11-30');
  assert.deepEqual(lastMonth.keywords, ['rent']);
});

test('matchesSmartSearch evaluates combined amount, date, and multi-field keywords', () => {
  const diningDec = makeCandidate({ date: '2026-12-16', amount: 1200, accountName: 'HDFC Savings' });
  const coffeeDec = makeCandidate({
    date: '2026-12-18',
    amount: 180,
    title: 'Cafe Latte',
    categoryName: 'Food',
    accountName: 'Cash',
    note: '',
  });
  const novRent = makeCandidate({
    date: '2026-11-05',
    amount: 15000,
    title: 'House Rent',
    categoryName: 'Housing',
    accountName: 'SBI Bank',
    note: 'Paid landlord',
  });

  const q1 = parseSmartSearch('>500 food this month', NOW);
  assert.equal(matchesSmartSearch(diningDec, q1), true);
  assert.equal(matchesSmartSearch(coffeeDec, q1), false);
  assert.equal(matchesSmartSearch(novRent, q1), false);

  const q2 = parseSmartSearch('hdfc this week', NOW);
  assert.equal(matchesSmartSearch(diningDec, q2), true);
  assert.equal(matchesSmartSearch(coffeeDec, q2), false);

  const q3 = parseSmartSearch('last month >=15000 sbi', NOW);
  assert.equal(matchesSmartSearch(novRent, q3), true);
  assert.equal(matchesSmartSearch(diningDec, q3), false);

  const qSplit = parseSmartSearch('petrol', NOW);
  const splitTx = makeCandidate({
    title: 'Highway Trip',
    categoryName: 'Travel',
    splitCategoryNames: ['Petrol & Fuel'],
  });
  assert.equal(matchesSmartSearch(splitTx, qSplit), true);
});
