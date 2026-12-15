/**
 * Pure Casio MJ-12D 12-Digit Desk Calculator Engine
 * Supports:
 * - Standard 4-function arithmetic + %, +/-, 00, Backspace, C, AC
 * - Independent Memory: M+, M-, MR, MC
 * - Grand Total (GT) accumulation on `=` presses + recall/reset
 * - Mark-Up (MU) pricing (e.g., Cost [MU] Margin% [=] -> Selling Price = Cost / (1 - Margin/100); or A + B [MU] / [MU] Cost% margin)
 * - 150-Step Check & Correct Tape (`CHECK ▲`, `CHECK ▼`, `CORRECT` inline step value edit + instant GT & expression recalculation)
 */

export type CasioOperator = '+' | '-' | '×' | '÷';

export interface CasioStep {
  id: string;
  stepNumber: number;
  value: number;
  operator: CasioOperator | '=' | 'MU';
  runningResult: number;
  displayText: string;
}

export interface CasioHistoryEntry {
  id: string;
  expression: string;
  result: string;
  numericResult: number;
  steps: CasioStep[];
  timestamp: number;
}

export interface CasioState {
  display: string;
  currentValue: number | null;
  pendingOperator: CasioOperator | 'MU' | null;
  storedOperand: number | null;
  waitingForOperand: boolean;
  justEvaluated: boolean;
  memory: number;
  grandTotal: number;
  gtJustPressed: boolean;
  steps: CasioStep[];
  checkIndex: number | null; // null = live entry mode; 0..steps.length-1 = reviewing/correcting
  correctMode: boolean;
  error: boolean;
  history: CasioHistoryEntry[];
  lastCopiedValue?: string;
}

export const CASIO_MAX_DIGITS = 12;
export const CASIO_MAX_STEPS = 150;

let stepSeq = 0;
function nextStepId(): string {
  stepSeq += 1;
  return `step-${Date.now().toString(36)}-${stepSeq}`;
}

export function createInitialCasioState(history: CasioHistoryEntry[] = []): CasioState {
  return {
    display: '0',
    currentValue: 0,
    pendingOperator: null,
    storedOperand: null,
    waitingForOperand: false,
    justEvaluated: false,
    memory: 0,
    grandTotal: 0,
    gtJustPressed: false,
    steps: [],
    checkIndex: null,
    correctMode: false,
    error: false,
    history,
  };
}

export function formatCasioNumber(num: number): string {
  if (!Number.isFinite(num)) return 'Error';
  if (Object.is(num, -0) || num === 0) return '0';

  const abs = Math.abs(num);
  // Overflow beyond 12 integer digits
  if (abs >= 1e12) {
    return num.toExponential(6).slice(0, 13);
  }

  // Round floating point noise to up to 10 fractional digits, then fit 12 significant digits
  const rounded = Number(num.toPrecision(12));
  let str = String(rounded);

  if (str.includes('e')) {
    return str.slice(0, 13);
  }

  const sign = str.startsWith('-') ? '-' : '';
  const body = sign ? str.slice(1) : str;
  const digitsOnly = body.replace('.', '');
  if (digitsOnly.length <= CASIO_MAX_DIGITS) {
    return str;
  }

  // Trim decimal precision to fit 12 digits total
  const [intPart, decPart = ''] = body.split('.');
  if (intPart.length >= CASIO_MAX_DIGITS) {
    return sign + intPart.slice(0, CASIO_MAX_DIGITS);
  }
  const allowedDecimals = CASIO_MAX_DIGITS - intPart.length;
  const trimmedDec = Number(`0.${decPart}`).toFixed(allowedDecimals).slice(2).replace(/0+$/, '');
  return trimmedDec ? `${sign}${intPart}.${trimmedDec}` : `${sign}${intPart}`;
}

function countDigits(str: string): number {
  return str.replace(/[^0-9]/g, '').length;
}

function applyArithmetic(a: number, op: CasioOperator | 'MU', b: number): { value: number; error: boolean } {
  switch (op) {
    case '+':
      return { value: a + b, error: false };
    case '-':
      return { value: a - b, error: false };
    case '×':
      return { value: a * b, error: false };
    case '÷':
      if (b === 0) return { value: 0, error: true };
      return { value: a / b, error: false };
    case 'MU': {
      // Casio MU: Cost MU Margin% = Cost / (1 - Margin/100)
      const denom = 1 - b / 100;
      if (Math.abs(denom) < 1e-12) return { value: 0, error: true };
      return { value: a / denom, error: false };
    }
  }
}

export function recalculateCasioSteps(steps: CasioStep[]): { steps: CasioStep[]; finalValue: number; error: boolean } {
  if (steps.length === 0) return { steps: [], finalValue: 0, error: false };
  let acc = steps[0].value;
  const updated: CasioStep[] = [
    {
      ...steps[0],
      stepNumber: 1,
      runningResult: acc,
      displayText: formatCasioNumber(steps[0].value),
    },
  ];

  for (let i = 1; i < steps.length; i += 1) {
    const prevOp = steps[i - 1].operator;
    const cur = steps[i];
    if (prevOp === '=') {
      acc = cur.value;
    } else {
      const res = applyArithmetic(acc, prevOp, cur.value);
      if (res.error) {
        return { steps: updated, finalValue: 0, error: true };
      }
      acc = res.value;
    }
    updated.push({
      ...cur,
      stepNumber: i + 1,
      runningResult: cur.operator === '=' ? acc : acc,
      displayText: formatCasioNumber(cur.value),
    });
  }

  return { steps: updated, finalValue: acc, error: false };
}

function buildExpressionFromSteps(steps: CasioStep[]): string {
  if (steps.length === 0) return '';
  return steps
    .map((s, idx) => (idx < steps.length - 1 && s.operator !== '=' ? `${formatCasioNumber(s.value)} ${s.operator}` : formatCasioNumber(s.value)))
    .join(' ');
}

export function casioDigit(state: CasioState, digit: string): CasioState {
  if (state.error) {
    return casioDigit(createInitialCasioState(state.history), digit);
  }

  // Exit review mode unless in correctMode
  if (state.checkIndex !== null && !state.correctMode) {
    return casioDigit(
      {
        ...state,
        checkIndex: null,
        display: '0',
        waitingForOperand: true,
        justEvaluated: false,
      },
      digit
    );
  }

  // Starting a fresh number immediately after `=` (or M+/M-/GT) starts a fresh tape unless editing in CORRECT mode
  const isFreshAfterEval = state.justEvaluated && !state.correctMode;
  const freshReset = isFreshAfterEval
    ? { storedOperand: null, pendingOperator: null, steps: [] as CasioStep[] }
    : {};
  const baseDisplay = state.waitingForOperand || state.justEvaluated ? '0' : state.display;

  if (digit === '.') {
    if (baseDisplay.includes('.')) {
      return { ...state, ...freshReset, waitingForOperand: false, justEvaluated: false, gtJustPressed: false };
    }
    const nextDisp = `${baseDisplay}.`;
    return {
      ...state,
      ...freshReset,
      display: nextDisp,
      currentValue: Number(nextDisp),
      waitingForOperand: false,
      justEvaluated: false,
      gtJustPressed: false,
    };
  }

  if (digit === '00') {
    if (baseDisplay === '0') {
      return { ...state, ...freshReset, display: '0', currentValue: 0, waitingForOperand: false, justEvaluated: false, gtJustPressed: false };
    }
    const remaining = CASIO_MAX_DIGITS - countDigits(baseDisplay);
    if (remaining <= 0) return state;
    const append = remaining >= 2 ? '00' : '0';
    const nextDisp = baseDisplay + append;
    return {
      ...state,
      ...freshReset,
      display: nextDisp,
      currentValue: Number(nextDisp),
      waitingForOperand: false,
      justEvaluated: false,
      gtJustPressed: false,
    };
  }

  // Single digit 0-9
  if (!/^[0-9]$/.test(digit)) return state;
  if (baseDisplay === '0') {
    return {
      ...state,
      ...freshReset,
      display: digit,
      currentValue: Number(digit),
      waitingForOperand: false,
      justEvaluated: false,
      gtJustPressed: false,
    };
  }

  if (countDigits(baseDisplay) >= CASIO_MAX_DIGITS) return state;
  const nextDisp = baseDisplay + digit;
  return {
    ...state,
    ...freshReset,
    display: nextDisp,
    currentValue: Number(nextDisp),
    waitingForOperand: false,
    justEvaluated: false,
    gtJustPressed: false,
  };
}

export function casioBackspace(state: CasioState): CasioState {
  if (state.error) return createInitialCasioState(state.history);
  if (state.waitingForOperand || state.justEvaluated) return state;

  let next = state.display.slice(0, -1);
  if (next === '' || next === '-') next = '0';
  return {
    ...state,
    display: next,
    currentValue: Number(next),
    gtJustPressed: false,
  };
}

export function casioClearEntry(state: CasioState): CasioState {
  if (state.error) {
    return {
      ...state,
      display: '0',
      currentValue: 0,
      error: false,
      waitingForOperand: false,
    };
  }
  return {
    ...state,
    display: '0',
    currentValue: 0,
    waitingForOperand: false,
    gtJustPressed: false,
  };
}

export function casioAllClear(state: CasioState): CasioState {
  return {
    ...createInitialCasioState(state.history),
    memory: state.memory, // On Casio MJ-12D, AC preserves Memory (MC clears Memory)
  };
}

export function casioToggleSign(state: CasioState): CasioState {
  if (state.error) return state;
  const num = Number(state.display);
  if (!Number.isFinite(num) || num === 0) return state;
  const flipped = -num;
  return {
    ...state,
    display: formatCasioNumber(flipped),
    currentValue: flipped,
    gtJustPressed: false,
  };
}

export function casioOperator(state: CasioState, op: CasioOperator | 'MU'): CasioState {
  if (state.error) return state;

  // If currently in review/check mode (not correcting), exit review into live op
  if (state.checkIndex !== null) {
    if (state.correctMode) {
      // Finish correction before applying operator? Better: disallow silent op during correctMode or apply correction first
      const committed = casioCommitCorrect(state);
      return casioOperator(committed, op);
    }
    return {
      ...state,
      checkIndex: null,
      pendingOperator: op,
      storedOperand: Number(state.display),
      waitingForOperand: true,
      justEvaluated: false,
      gtJustPressed: false,
    };
  }

  const inputVal = Number(state.display);
  if (!Number.isFinite(inputVal)) return { ...state, display: 'Error', error: true };

  // Operator change when user hasn't typed next operand yet
  if (state.waitingForOperand && state.pendingOperator !== null && !state.justEvaluated) {
    const updatedSteps = [...state.steps];
    if (updatedSteps.length > 0) {
      updatedSteps[updatedSteps.length - 1] = {
        ...updatedSteps[updatedSteps.length - 1],
        operator: op,
      };
    }
    return {
      ...state,
      pendingOperator: op,
      steps: updatedSteps,
      gtJustPressed: false,
    };
  }

  // Starting a fresh calculation after pressing `=`
  if (state.justEvaluated || state.steps.length === 0) {
    const firstStep: CasioStep = {
      id: nextStepId(),
      stepNumber: 1,
      value: inputVal,
      operator: op,
      runningResult: inputVal,
      displayText: formatCasioNumber(inputVal),
    };
    return {
      ...state,
      storedOperand: inputVal,
      pendingOperator: op,
      waitingForOperand: true,
      justEvaluated: false,
      gtJustPressed: false,
      steps: [firstStep],
    };
  }

  // Chain calculation: evaluate pendingOperator
  const base = state.storedOperand ?? 0;
  const activeOp = state.pendingOperator ?? '+';
  const res = applyArithmetic(base, activeOp, inputVal);
  if (res.error) {
    return { ...state, display: 'Error', error: true, waitingForOperand: true };
  }

  const newStep: CasioStep = {
    id: nextStepId(),
    stepNumber: state.steps.length + 1,
    value: inputVal,
    operator: op,
    runningResult: res.value,
    displayText: formatCasioNumber(inputVal),
  };

  const nextSteps = [...state.steps, newStep].slice(-CASIO_MAX_STEPS);

  return {
    ...state,
    display: formatCasioNumber(res.value),
    currentValue: res.value,
    storedOperand: res.value,
    pendingOperator: op,
    waitingForOperand: true,
    justEvaluated: false,
    gtJustPressed: false,
    steps: nextSteps,
  };
}

export function casioPercent(state: CasioState): CasioState {
  if (state.error) return state;
  const inputVal = Number(state.display);
  if (!Number.isFinite(inputVal)) return state;

  // If there is a pending + / - / × / ÷:
  // Casio % behavior:
  //  A + B % -> A + (A * B / 100)
  //  A - B % -> A - (A * B / 100)
  //  A × B % -> A * B / 100
  //  A ÷ B % -> (A / B) * 100
  //  A MU B % -> Cost / (1 - B/100)
  if (state.pendingOperator && state.storedOperand !== null) {
    const a = state.storedOperand;
    let result = 0;
    let error = false;

    switch (state.pendingOperator) {
      case '+':
        result = a + (a * inputVal) / 100;
        break;
      case '-':
        result = a - (a * inputVal) / 100;
        break;
      case '×':
        result = (a * inputVal) / 100;
        break;
      case '÷':
        if (inputVal === 0) error = true;
        else result = (a / inputVal) * 100;
        break;
      case 'MU': {
        const denom = 1 - inputVal / 100;
        if (Math.abs(denom) < 1e-12) error = true;
        else result = a / denom;
        break;
      }
    }

    if (error) {
      return { ...state, display: 'Error', error: true, waitingForOperand: true };
    }

    const finalStep: CasioStep = {
      id: nextStepId(),
      stepNumber: state.steps.length + 1,
      value: inputVal,
      operator: '=',
      runningResult: result,
      displayText: `${formatCasioNumber(inputVal)}%`,
    };
    const nextSteps = [...state.steps, finalStep].slice(-CASIO_MAX_STEPS);
    const formatted = formatCasioNumber(result);
    const entry: CasioHistoryEntry = {
      id: `hist-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      expression: `${buildExpressionFromSteps(nextSteps)}%`,
      result: formatted,
      numericResult: result,
      steps: nextSteps,
      timestamp: Date.now(),
    };

    return {
      ...state,
      display: formatted,
      currentValue: result,
      storedOperand: result,
      pendingOperator: null,
      waitingForOperand: true,
      justEvaluated: true,
      grandTotal: state.grandTotal + result,
      gtJustPressed: false,
      steps: nextSteps,
      history: [entry, ...state.history].slice(0, 50),
    };
  }

  // Standalone % converts N -> N / 100
  const val = inputVal / 100;
  return {
    ...state,
    display: formatCasioNumber(val),
    currentValue: val,
    waitingForOperand: true,
    gtJustPressed: false,
  };
}

export function casioEquals(state: CasioState): CasioState {
  if (state.error) return state;

  if (state.correctMode) {
    return casioCommitCorrect(state);
  }

  if (state.pendingOperator === null || state.storedOperand === null) {
    const val = Number(state.display);
    if (!Number.isFinite(val)) return state;
    // Pressing `=` on a standalone number still contributes to GT in Casio calculators when non-zero
    return {
      ...state,
      justEvaluated: true,
      waitingForOperand: true,
      gtJustPressed: false,
    };
  }

  const inputVal = Number(state.display);
  const res = applyArithmetic(state.storedOperand, state.pendingOperator, inputVal);
  if (res.error) {
    return { ...state, display: 'Error', error: true, waitingForOperand: true };
  }

  const finalStep: CasioStep = {
    id: nextStepId(),
    stepNumber: state.steps.length + 1,
    value: inputVal,
    operator: '=',
    runningResult: res.value,
    displayText: formatCasioNumber(inputVal),
  };
  const nextSteps = [...state.steps, finalStep].slice(-CASIO_MAX_STEPS);
  const formatted = formatCasioNumber(res.value);

  const historyEntry: CasioHistoryEntry = {
    id: `hist-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    expression: buildExpressionFromSteps(nextSteps),
    result: formatted,
    numericResult: res.value,
    steps: nextSteps,
    timestamp: Date.now(),
  };

  return {
    ...state,
    display: formatted,
    currentValue: res.value,
    storedOperand: res.value,
    pendingOperator: null,
    waitingForOperand: true,
    justEvaluated: true,
    grandTotal: state.grandTotal + res.value,
    gtJustPressed: false,
    steps: nextSteps,
    checkIndex: null,
    history: [historyEntry, ...state.history].slice(0, 50),
  };
}

// Memory Functions
export function casioMemoryAdd(state: CasioState): CasioState {
  if (state.error) return state;
  const evaluated = state.pendingOperator !== null && !state.waitingForOperand ? casioEquals(state) : state;
  if (evaluated.error) return evaluated;
  const val = Number(evaluated.display);
  return {
    ...evaluated,
    memory: evaluated.memory + val,
    waitingForOperand: true,
    justEvaluated: true,
    gtJustPressed: false,
  };
}

export function casioMemorySubtract(state: CasioState): CasioState {
  if (state.error) return state;
  const evaluated = state.pendingOperator !== null && !state.waitingForOperand ? casioEquals(state) : state;
  if (evaluated.error) return evaluated;
  const val = Number(evaluated.display);
  return {
    ...evaluated,
    memory: evaluated.memory - val,
    waitingForOperand: true,
    justEvaluated: true,
    gtJustPressed: false,
  };
}

export function casioMemoryRecall(state: CasioState): CasioState {
  if (state.error) return state;
  return {
    ...state,
    display: formatCasioNumber(state.memory),
    currentValue: state.memory,
    waitingForOperand: false,
    justEvaluated: false,
    gtJustPressed: false,
  };
}

export function casioMemoryClear(state: CasioState): CasioState {
  return {
    ...state,
    memory: 0,
    gtJustPressed: false,
  };
}

// Grand Total (GT) Function: 1st tap recalls GT; 2nd consecutive tap clears GT
export function casioGrandTotal(state: CasioState): CasioState {
  if (state.error) return state;
  if (state.gtJustPressed) {
    return {
      ...state,
      grandTotal: 0,
      gtJustPressed: false,
    };
  }
  return {
    ...state,
    display: formatCasioNumber(state.grandTotal),
    currentValue: state.grandTotal,
    waitingForOperand: true,
    justEvaluated: true,
    gtJustPressed: true,
  };
}

// 150-Step Check & Correct Functions
export function casioCheckStep(state: CasioState, direction: 'prev' | 'next'): CasioState {
  if (state.steps.length === 0) return state;
  if (state.correctMode) return state; // Must finish or cancel CRT before stepping

  let nextIdx: number;
  if (state.checkIndex === null) {
    nextIdx = direction === 'prev' ? state.steps.length - 1 : 0;
  } else {
    nextIdx =
      direction === 'prev'
        ? Math.max(0, state.checkIndex - 1)
        : Math.min(state.steps.length - 1, state.checkIndex + 1);
  }

  const targetStep = state.steps[nextIdx];
  return {
    ...state,
    checkIndex: nextIdx,
    display: formatCasioNumber(targetStep.value),
    currentValue: targetStep.value,
    waitingForOperand: true,
    gtJustPressed: false,
  };
}

export function casioStartCorrect(state: CasioState): CasioState {
  if (state.steps.length === 0) return state;
  if (state.correctMode) {
    return casioCommitCorrect(state);
  }
  const idx = state.checkIndex ?? state.steps.length - 1;
  const targetStep = state.steps[idx];
  return {
    ...state,
    checkIndex: idx,
    correctMode: true,
    display: formatCasioNumber(targetStep.value),
    currentValue: targetStep.value,
    waitingForOperand: true,
    gtJustPressed: false,
  };
}

export function casioCommitCorrect(state: CasioState): CasioState {
  if (!state.correctMode || state.checkIndex === null || !state.steps[state.checkIndex]) {
    return { ...state, correctMode: false };
  }

  const newVal = Number(state.display);
  if (!Number.isFinite(newVal)) {
    return { ...state, error: true, display: 'Error', correctMode: false };
  }

  const oldFinal = state.steps[state.steps.length - 1]?.runningResult ?? 0;
  const patchedSteps = state.steps.map((s, idx) =>
    idx === state.checkIndex ? { ...s, value: newVal, displayText: formatCasioNumber(newVal) } : s
  );

  const recalc = recalculateCasioSteps(patchedSteps);
  if (recalc.error) {
    return { ...state, error: true, display: 'Error', correctMode: false };
  }

  const wasComplete = patchedSteps[patchedSteps.length - 1]?.operator === '=';
  const nextGT = wasComplete
    ? state.grandTotal - oldFinal + recalc.finalValue
    : state.grandTotal;

  const formatted = formatCasioNumber(recalc.finalValue);
  let nextHistory = state.history;
  if (wasComplete) {
    const correctedEntry: CasioHistoryEntry = {
      id: `hist-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      expression: `${buildExpressionFromSteps(recalc.steps)} (Edited)`,
      result: formatted,
      numericResult: recalc.finalValue,
      steps: recalc.steps,
      timestamp: Date.now(),
    };
    nextHistory = [correctedEntry, ...state.history].slice(0, 50);
  }

  return {
    ...state,
    steps: recalc.steps,
    display: formatted,
    currentValue: recalc.finalValue,
    storedOperand: recalc.finalValue,
    grandTotal: nextGT,
    checkIndex: null,
    correctMode: false,
    waitingForOperand: true,
    justEvaluated: wasComplete,
    history: nextHistory,
  };
}
