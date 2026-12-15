import test from 'node:test';
import assert from 'node:assert/strict';
import {
  casioAllClear,
  casioBackspace,
  casioCheckStep,
  casioClearEntry,
  casioDigit,
  casioEquals,
  casioGrandTotal,
  casioMemoryAdd,
  casioMemoryClear,
  casioMemoryRecall,
  casioMemorySubtract,
  casioOperator,
  casioPercent,
  casioStartCorrect,
  casioToggleSign,
  createInitialCasioState,
  formatCasioNumber,
} from '../casioCalc';

function enterDigits(state: ReturnType<typeof createInitialCasioState>, digits: string) {
  let s = state;
  for (const ch of digits) {
    s = casioDigit(s, ch);
  }
  return s;
}

test('Desk Calculator: basic arithmetic, 00, +/-, backspace, and 12-digit limit', () => {
  let s = createInitialCasioState();
  s = enterDigits(s, '15');
  s = casioDigit(s, '00'); // 1500
  assert.equal(s.display, '1500');
  s = casioBackspace(s); // 150
  assert.equal(s.display, '150');
  s = casioToggleSign(s);
  assert.equal(s.display, '-150');
  s = casioOperator(s, '+');
  s = enterDigits(s, '200');
  s = casioEquals(s);
  assert.equal(s.display, '50');
  assert.equal(s.history.length, 1);

  // 12-digit clamp
  let big = createInitialCasioState();
  big = enterDigits(big, '123456789012345');
  assert.equal(big.display, '123456789012');
  assert.equal(formatCasioNumber(1 / 3).replace('.', '').length <= 12, true);

  // Clear Entry preserves pending operator, AC clears current chain but keeps M
  s = casioMemoryAdd(s); // M = 50
  s = casioClearEntry(s);
  assert.equal(s.display, '0');
  s = casioAllClear(s);
  assert.equal(s.memory, 50);
});

test('Desk Calculator: M+, M-, MR, MC and Grand Total (GT) lifecycle', () => {
  let s = createInitialCasioState();
  // Calc 1: 100 + 50 = 150 (GT = 150)
  s = enterDigits(s, '100');
  s = casioOperator(s, '+');
  s = enterDigits(s, '50');
  s = casioEquals(s);
  assert.equal(s.display, '150');
  assert.equal(s.grandTotal, 150);

  s = casioMemoryAdd(s); // M = 150

  // Calc 2: 200 - 30 = 170 (GT = 320)
  s = enterDigits(s, '200');
  s = casioOperator(s, '-');
  s = enterDigits(s, '30');
  s = casioEquals(s);
  assert.equal(s.display, '170');
  assert.equal(s.grandTotal, 320);

  // M- subtracts 20 -> M = 130
  s = enterDigits(s, '20');
  s = casioMemorySubtract(s);
  assert.equal(s.memory, 130);

  // MR recalls 130
  s = casioMemoryRecall(s);
  assert.equal(s.display, '130');

  // MC resets M to 0
  s = casioMemoryClear(s);
  assert.equal(s.memory, 0);

  // GT first press shows 320; second consecutive press resets GT to 0
  s = casioGrandTotal(s);
  assert.equal(s.display, '320');
  assert.equal(s.grandTotal, 320);
  s = casioGrandTotal(s);
  assert.equal(s.grandTotal, 0);
});

test('Desk Calculator: Mark-Up (MU) pricing & percentage shortcuts', () => {
  // Cost = 1000, desired margin = 20% -> Selling Price = 1000 / (1 - 0.2) = 1250
  let s = createInitialCasioState();
  s = enterDigits(s, '1000');
  s = casioOperator(s, 'MU');
  s = enterDigits(s, '20');
  s = casioEquals(s);
  assert.equal(s.display, '1250');

  // Discount %: 500 - 10% = 450
  let p = createInitialCasioState();
  p = enterDigits(p, '500');
  p = casioOperator(p, '-');
  p = enterDigits(p, '10');
  p = casioPercent(p);
  assert.equal(p.display, '450');
});

test('Desk Calculator: Check ▲/▼ review, CORRECT recalculation & >150 steps retained', () => {
  let s = createInitialCasioState();
  // 10 + 20 + 30 = 60 (GT = 60)
  s = enterDigits(s, '10');
  s = casioOperator(s, '+');
  s = enterDigits(s, '20');
  s = casioOperator(s, '+');
  s = enterDigits(s, '30');
  s = casioEquals(s);
  assert.equal(s.display, '60');
  assert.equal(s.steps.length, 3);
  assert.equal(s.grandTotal, 60);

  // Step backward to step 2 (value = 20)
  s = casioCheckStep(s, 'prev'); // step 3 (30)
  assert.equal(s.display, '30');
  assert.equal(s.checkIndex, 2);

  s = casioCheckStep(s, 'prev'); // step 2 (20)
  assert.equal(s.display, '20');
  assert.equal(s.checkIndex, 1);

  // Enter CORRECT mode, replace 20 with 50, commit -> 10 + 50 + 30 = 90, GT = 90
  s = casioStartCorrect(s);
  assert.equal(s.correctMode, true);
  s = enterDigits(s, '50');
  s = casioEquals(s);
  assert.equal(s.correctMode, false);
  assert.equal(s.display, '90');
  assert.equal(s.grandTotal, 90);

  // Verify >150 steps are preserved without truncation
  let longCalc = createInitialCasioState();
  longCalc = enterDigits(longCalc, '1');
  for (let i = 0; i < 165; i++) {
    longCalc = casioOperator(longCalc, '+');
    longCalc = enterDigits(longCalc, '1');
  }
  longCalc = casioEquals(longCalc);
  assert.equal(longCalc.steps.length, 166);
  assert.equal(longCalc.display, '166');
});
