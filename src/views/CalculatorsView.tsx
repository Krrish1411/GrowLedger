import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useVault } from '../context/VaultContext';
import { usePrivacy } from '../context/PrivacyContext';
import { formatCurrency, formatCompactCurrency } from '../utils/formatters';
import { isTouchOrMobileViewport } from '../utils/runtime';
import {
  createInitialCasioState,
  casioDigit,
  casioBackspace,
  casioClearEntry,
  casioAllClear,
  casioToggleSign,
  casioOperator,
  casioPercent,
  casioEquals,
  casioMemoryAdd,
  casioMemorySubtract,
  casioMemoryRecall,
  casioMemoryClear,
  casioGrandTotal,
  casioCheckStep,
  casioStartCorrect,
  formatCasioNumber,
  type CasioState,
  type CasioHistoryEntry,
} from '../domain/casioCalc';
import {
  Calculator,
  TrendingUp,
  CreditCard,
  Layers,
  ArrowDownRight,
  Flame,
  PieChart,
  Calendar,
  Sparkles,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Copy,
  Check,
  Delete,
  Trash2,
  History,
  ChevronUp,
  ChevronDown,
  RotateCcw,
} from 'lucide-react';

type CalcType = 'basic' | 'sip' | 'loan' | 'lumpsum' | 'stepup' | 'swp' | 'fire';

const CALC_STORAGE_KEY = 'khataghar_calc_state_v1';

interface LegacyBasicHistoryEntry {
  expr: string;
  result: string;
}

interface PersistedCalcState {
  activeTab: CalcType;
  casioState?: CasioState;
  basicHistory?: LegacyBasicHistoryEntry[];
  sipMonthly: number;
  sipRate: number;
  sipYears: number;
  loanAmount: number;
  loanRate: number;
  loanTenureYears: number;
  loanPrepaymentMonthly: number;
  lumpAmount: number;
  lumpRate: number;
  lumpYears: number;
  stepUpInitial: number;
  stepUpAnnualPct: number;
  stepUpRate: number;
  stepUpYears: number;
  swpCorpus: number;
  swpMonthly: number;
  swpRate: number;
  swpYears: number;
  fireMonthlyExpense: number;
  fireCurrentSavings: number;
  fireMonthlySavings: number;
  fireExpectedReturn: number;
  fireSwr: number;
}

function loadPersistedCalcState(): Partial<PersistedCalcState> {
  try {
    const raw = localStorage.getItem(CALC_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<PersistedCalcState>;
  } catch {
    return {};
  }
}

export const CalculatorsView: React.FC = () => {
  const { activeVault } = useVault();
  const { isPrivacyMode } = usePrivacy();
  const [searchParams] = useSearchParams();

  const baseCurrency = activeVault?.currency || 'INR';
  const numberFormat = activeVault?.numberFormat || 'indian';
  const isTouchMobile = isTouchOrMobileViewport();

  const saved = useMemo(() => loadPersistedCalcState(), []);

  const [activeTab, setActiveTab] = useState<CalcType>(saved.activeTab ?? 'basic');

  // 12-Digit Calculator State
  const [casio, setCasio] = useState<CasioState>(() => {
    if (saved.casioState && typeof saved.casioState.display === 'string') {
      return {
        ...createInitialCasioState(),
        ...saved.casioState,
        checkIndex: null,
        correctMode: false,
      };
    }
    const migratedHistory: CasioHistoryEntry[] = (saved.basicHistory || []).map((item, idx) => ({
      id: `legacy-${idx}-${item.result}`,
      expression: item.expr,
      result: item.result,
      numericResult: Number(item.result) || 0,
      steps: [],
      timestamp: Date.now() - idx * 1000,
    }));
    return createInitialCasioState(migratedHistory);
  });
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyAmount = useCallback((valueText: string, badgeId: string) => {
    const clean = String(valueText).replace(/^=\s*/, '').trim();
    if (!clean || clean === 'Error') return;
    navigator.clipboard?.writeText(clean).catch(() => undefined);
    setCopiedId(badgeId);
    setTimeout(() => {
      setCopiedId((prev) => (prev === badgeId ? null : prev));
    }, 1500);
  }, []);

  // 1. SIP State (Return rate starts from 0%)
  const [sipMonthly, setSipMonthly] = useState<number>(saved.sipMonthly ?? 10000);
  const [sipRate, setSipRate] = useState<number>(saved.sipRate ?? 12);
  const [sipYears, setSipYears] = useState<number>(saved.sipYears ?? 15);

  // 2. Loan / Repayment Schedule State (Interest rate starts from 0%)
  const [loanAmount, setLoanAmount] = useState<number>(saved.loanAmount ?? 3000000);
  const [loanRate, setLoanRate] = useState<number>(saved.loanRate ?? 8.5);
  const [loanTenureYears, setLoanTenureYears] = useState<number>(saved.loanTenureYears ?? 20);
  const [loanPrepaymentMonthly, setLoanPrepaymentMonthly] = useState<number>(saved.loanPrepaymentMonthly ?? 0);
  const [loanScheduleView, setLoanScheduleView] = useState<'yearly' | 'monthly'>('yearly');

  // 3. Lumpsum State
  const [lumpAmount, setLumpAmount] = useState<number>(saved.lumpAmount ?? 500000);
  const [lumpRate, setLumpRate] = useState<number>(saved.lumpRate ?? 12);
  const [lumpYears, setLumpYears] = useState<number>(saved.lumpYears ?? 10);

  // 4. Step-Up SIP State
  const [stepUpInitial, setStepUpInitial] = useState<number>(saved.stepUpInitial ?? 10000);
  const [stepUpAnnualPct, setStepUpAnnualPct] = useState<number>(saved.stepUpAnnualPct ?? 10);
  const [stepUpRate, setStepUpRate] = useState<number>(saved.stepUpRate ?? 12);
  const [stepUpYears, setStepUpYears] = useState<number>(saved.stepUpYears ?? 15);

  // 5. SWP State
  const [swpCorpus, setSwpCorpus] = useState<number>(saved.swpCorpus ?? 5000000);
  const [swpMonthly, setSwpMonthly] = useState<number>(saved.swpMonthly ?? 35000);
  const [swpRate, setSwpRate] = useState<number>(saved.swpRate ?? 7.5);
  const [swpYears, setSwpYears] = useState<number>(saved.swpYears ?? 20);

  // 6. FIRE State
  const [fireMonthlyExpense, setFireMonthlyExpense] = useState<number>(saved.fireMonthlyExpense ?? 60000);
  const [fireCurrentSavings, setFireCurrentSavings] = useState<number>(saved.fireCurrentSavings ?? 2500000);
  const [fireMonthlySavings, setFireMonthlySavings] = useState<number>(saved.fireMonthlySavings ?? 40000);
  const [fireExpectedReturn, setFireExpectedReturn] = useState<number>(saved.fireExpectedReturn ?? 10);
  const [fireSwr, setFireSwr] = useState<number>(saved.fireSwr ?? 4.0);

  // Sync deep-linked calculator params (?tab=sip|loan|lumpsum&amount=...&rate=...&years=...)
  useEffect(() => {
    const paramTab = searchParams.get('tab') as CalcType | null;
    const validTabs: CalcType[] = ['basic', 'sip', 'loan', 'lumpsum', 'stepup', 'swp', 'fire'];
    if (!paramTab || !validTabs.includes(paramTab)) return;

    setActiveTab(paramTab);

    const amountParam = Number(searchParams.get('amount'));
    const rateParam = Number(searchParams.get('rate'));
    const yearsParam = Number(searchParams.get('years'));

    if (Number.isFinite(amountParam) && amountParam > 0) {
      if (paramTab === 'sip') setSipMonthly(Math.round(amountParam));
      if (paramTab === 'lumpsum') setLumpAmount(Math.round(amountParam));
      if (paramTab === 'loan') setLoanAmount(Math.round(amountParam));
      if (paramTab === 'stepup') setStepUpInitial(Math.round(amountParam));
      if (paramTab === 'swp') setSwpCorpus(Math.round(amountParam));
    }

    if (Number.isFinite(rateParam) && rateParam >= 0 && searchParams.has('rate')) {
      if (paramTab === 'loan') setLoanRate(Math.min(25, Math.max(0, rateParam)));
      if (paramTab === 'sip') setSipRate(Math.min(30, Math.max(0, rateParam)));
      if (paramTab === 'lumpsum') setLumpRate(Math.min(30, Math.max(0, rateParam)));
    }

    if (Number.isFinite(yearsParam) && yearsParam > 0 && searchParams.has('years')) {
      const clampedYears = Math.max(1, Math.round(yearsParam));
      if (paramTab === 'loan') setLoanTenureYears(Math.min(35, clampedYears));
      if (paramTab === 'sip') setSipYears(Math.min(40, clampedYears));
      if (paramTab === 'lumpsum') setLumpYears(Math.min(40, clampedYears));
    }
  }, [searchParams]);

  // Persist all calculator inputs & Casio state across route changes
  useEffect(() => {
    try {
      const payload: PersistedCalcState = {
        activeTab,
        casioState: casio,
        sipMonthly,
        sipRate,
        sipYears,
        loanAmount,
        loanRate,
        loanTenureYears,
        loanPrepaymentMonthly,
        lumpAmount,
        lumpRate,
        lumpYears,
        stepUpInitial,
        stepUpAnnualPct,
        stepUpRate,
        stepUpYears,
        swpCorpus,
        swpMonthly,
        swpRate,
        swpYears,
        fireMonthlyExpense,
        fireCurrentSavings,
        fireMonthlySavings,
        fireExpectedReturn,
        fireSwr,
      };
      localStorage.setItem(CALC_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
  }, [
    activeTab, casio,
    sipMonthly, sipRate, sipYears,
    loanAmount, loanRate, loanTenureYears, loanPrepaymentMonthly,
    lumpAmount, lumpRate, lumpYears,
    stepUpInitial, stepUpAnnualPct, stepUpRate, stepUpYears,
    swpCorpus, swpMonthly, swpRate, swpYears,
    fireMonthlyExpense, fireCurrentSavings, fireMonthlySavings, fireExpectedReturn, fireSwr,
  ]);

  const handleCasioKey = useCallback((key: string) => {
    setCasio((prev) => {
      switch (key) {
        case 'AC':
          return casioAllClear(prev);
        case 'C':
          return casioClearEntry(prev);
        case 'BACK':
          return casioBackspace(prev);
        case '+/-':
          return casioToggleSign(prev);
        case '%':
          return casioPercent(prev);
        case '=':
          return casioEquals(prev);
        case '+':
        case '-':
        case '×':
        case '÷':
        case 'MU':
          return casioOperator(prev, key);
        case 'M+':
          return casioMemoryAdd(prev);
        case 'M-':
          return casioMemorySubtract(prev);
        case 'MR':
          return casioMemoryRecall(prev);
        case 'MC':
          return casioMemoryClear(prev);
        case 'GT':
          return casioGrandTotal(prev);
        case 'CHECK_PREV':
          return casioCheckStep(prev, 'prev');
        case 'CHECK_NEXT':
          return casioCheckStep(prev, 'next');
        case 'CORRECT':
          return casioStartCorrect(prev);
        default:
          return casioDigit(prev, key);
      }
    });
  }, []);

  useEffect(() => {
    document.body.dataset.basicCalcActive = activeTab === 'basic' ? 'true' : 'false';
    return () => {
      document.body.dataset.basicCalcActive = 'false';
    };
  }, [activeTab]);

  useEffect(() => {
    if (activeTab !== 'basic') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (/^[0-9.]$/.test(e.key)) {
        e.preventDefault();
        handleCasioKey(e.key);
      } else if (e.key === '+' || e.key === '-') {
        e.preventDefault();
        handleCasioKey(e.key);
      } else if (e.key === '*') {
        e.preventDefault();
        handleCasioKey('×');
      } else if (e.key === '/') {
        e.preventDefault();
        handleCasioKey('÷');
      } else if (e.key === '%') {
        e.preventDefault();
        handleCasioKey('%');
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        handleCasioKey('=');
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleCasioKey('BACK');
      } else if (e.key === 'Delete') {
        e.preventDefault();
        handleCasioKey('C');
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleCasioKey('AC');
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        handleCasioKey('CHECK_PREV');
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        handleCasioKey('CHECK_NEXT');
      } else if (e.key === 'g' || e.key === 'G') {
        e.preventDefault();
        handleCasioKey('GT');
      } else if (e.key === 'm') {
        e.preventDefault();
        handleCasioKey('M+');
      } else if (e.key === 'M') {
        e.preventDefault();
        handleCasioKey('M-');
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleCasioKey('MR');
      } else if (e.key === 'u' || e.key === 'U') {
        e.preventDefault();
        handleCasioKey('MU');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, handleCasioKey]);

  // ------------------------------------------------------------------
  // COMPUTATIONS
  // ------------------------------------------------------------------

  // 1. SIP Calculations
  const sipResults = useMemo(() => {
    const P = Math.max(0, sipMonthly);
    const n = Math.max(1, sipYears * 12);
    const r = Math.max(0, sipRate);
    const totalInvested = P * n;

    let maturity = 0;
    if (r === 0) {
      maturity = totalInvested;
    } else {
      const i = r / 12 / 100;
      maturity = P * ((Math.pow(1 + i, n) - 1) / i) * (1 + i);
    }
    const wealthGain = Math.max(0, maturity - totalInvested);

    return { totalInvested, wealthGain, maturity };
  }, [sipMonthly, sipRate, sipYears]);

  // 2. Loan & Repayment Schedule Calculations
  const loanResults = useMemo(() => {
    const P = Math.max(0, loanAmount);
    const R = Math.max(0, loanRate);
    const n = Math.max(1, loanTenureYears * 12);
    const extraPerMonth = Math.max(0, loanPrepaymentMonthly);

    let baseEmi = 0;
    if (R === 0) {
      baseEmi = P / n;
    } else {
      const r = R / 12 / 100;
      baseEmi = (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    }

    // Generate month-by-month amortization schedule (with prepayment)
    const monthlySchedule: Array<{
      month: number;
      year: number;
      openingBalance: number;
      emi: number;
      interest: number;
      principal: number;
      prepayment: number;
      closingBalance: number;
    }> = [];

    const r = R / 12 / 100;
    let balance = P;
    let totalInterestPaid = 0;
    let actualMonthsTaken = 0;

    for (let m = 1; m <= n && balance > 0.01; m++) {
      const opening = balance;
      const interest = R === 0 ? 0 : opening * r;
      let principalPaid = baseEmi - interest;
      let prepay = extraPerMonth;

      if (principalPaid + prepay > opening) {
        prepay = Math.max(0, opening - principalPaid);
        if (principalPaid > opening) {
          principalPaid = opening;
          prepay = 0;
        }
      }

      balance = Math.max(0, opening - principalPaid - prepay);
      totalInterestPaid += interest;
      actualMonthsTaken = m;

      monthlySchedule.push({
        month: m,
        year: Math.ceil(m / 12),
        openingBalance: opening,
        emi: principalPaid + interest,
        interest,
        principal: principalPaid,
        prepayment: prepay,
        closingBalance: balance,
      });
    }

    // Standard schedule without prepayment (for comparison)
    const standardTotalInterest = R === 0 ? 0 : baseEmi * n - P;
    const interestSaved = Math.max(0, standardTotalInterest - totalInterestPaid);
    const monthsSaved = Math.max(0, n - actualMonthsTaken);

    // Group into yearly schedule
    const yearlyMap = new Map<number, {
      year: number;
      openingBalance: number;
      emiPaid: number;
      interestPaid: number;
      principalPaid: number;
      prepaymentPaid: number;
      closingBalance: number;
    }>();

    monthlySchedule.forEach((m) => {
      const existing = yearlyMap.get(m.year);
      if (!existing) {
        yearlyMap.set(m.year, {
          year: m.year,
          openingBalance: m.openingBalance,
          emiPaid: m.emi,
          interestPaid: m.interest,
          principalPaid: m.principal,
          prepaymentPaid: m.prepayment,
          closingBalance: m.closingBalance,
        });
      } else {
        existing.emiPaid += m.emi;
        existing.interestPaid += m.interest;
        existing.principalPaid += m.principal;
        existing.prepaymentPaid += m.prepayment;
        existing.closingBalance = m.closingBalance;
      }
    });

    const yearlySchedule = Array.from(yearlyMap.values());

    return {
      baseEmi,
      totalInterestPaid,
      totalPayment: P + totalInterestPaid,
      standardTotalInterest,
      interestSaved,
      monthsSaved,
      actualYearsTaken: (actualMonthsTaken / 12).toFixed(1),
      monthlySchedule,
      yearlySchedule,
    };
  }, [loanAmount, loanRate, loanTenureYears, loanPrepaymentMonthly]);

  // 3. Lumpsum Calculations
  const lumpResults = useMemo(() => {
    const P = Math.max(0, lumpAmount);
    const r = Math.max(0, lumpRate) / 100;
    const t = Math.max(1, lumpYears);
    const maturity = r === 0 ? P : P * Math.pow(1 + r, t);
    const wealthGain = Math.max(0, maturity - P);
    return { totalInvested: P, wealthGain, maturity };
  }, [lumpAmount, lumpRate, lumpYears]);

  // 4. Step-Up SIP Calculations
  const stepUpResults = useMemo(() => {
    let currentP = Math.max(0, stepUpInitial);
    const stepPct = Math.max(0, stepUpAnnualPct) / 100;
    const r = Math.max(0, stepUpRate);
    const monthlyRate = r / 12 / 100;

    let totalInvested = 0;
    let maturity = 0;

    for (let yr = 1; yr <= stepUpYears; yr++) {
      for (let m = 1; m <= 12; m++) {
        totalInvested += currentP;
        if (r === 0) {
          maturity += currentP;
        } else {
          maturity = (maturity + currentP) * (1 + monthlyRate);
        }
      }
      currentP = currentP * (1 + stepPct);
    }

    const wealthGain = Math.max(0, maturity - totalInvested);

    // Regular SIP comparison with same initial
    const regN = stepUpYears * 12;
    const regInvested = stepUpInitial * regN;
    let regMaturity = regInvested;
    if (r > 0) {
      regMaturity = stepUpInitial * ((Math.pow(1 + monthlyRate, regN) - 1) / monthlyRate) * (1 + monthlyRate);
    }

    return {
      totalInvested,
      wealthGain,
      maturity,
      regularInvested: regInvested,
      regularMaturity: regMaturity,
      extraGainFromStepUp: Math.max(0, maturity - regMaturity),
    };
  }, [stepUpInitial, stepUpAnnualPct, stepUpRate, stepUpYears]);

  // 5. SWP Calculations
  const swpResults = useMemo(() => {
    let balance = Math.max(0, swpCorpus);
    const W = Math.max(0, swpMonthly);
    const r = Math.max(0, swpRate) / 12 / 100;
    const totalMonths = Math.max(1, swpYears * 12);

    let totalWithdrawn = 0;
    let depletedMonth: number | null = null;

    for (let m = 1; m <= totalMonths; m++) {
      const growth = balance * r;
      balance += growth;
      const withdraw = Math.min(balance, W);
      balance -= withdraw;
      totalWithdrawn += withdraw;

      if (balance <= 0.01 && depletedMonth === null) {
        depletedMonth = m;
        break;
      }
    }

    return {
      totalWithdrawn,
      finalBalance: Math.max(0, balance),
      isSustainable: depletedMonth === null,
      depletedYears: depletedMonth ? (depletedMonth / 12).toFixed(1) : null,
    };
  }, [swpCorpus, swpMonthly, swpRate, swpYears]);

  // 6. FIRE Calculations
  const fireResults = useMemo(() => {
    const annualExpense = Math.max(0, fireMonthlyExpense) * 12;
    const swrFraction = Math.max(0.01, fireSwr) / 100;
    const fireTarget = annualExpense / swrFraction;

    const currentSavings = Math.max(0, fireCurrentSavings);
    const monthlyAddition = Math.max(0, fireMonthlySavings);
    const r = Math.max(0, fireExpectedReturn) / 12 / 100;

    let balance = currentSavings;
    let monthsToFire = 0;
    const maxSimMonths = 600; // 50 years max

    while (balance < fireTarget && monthsToFire < maxSimMonths) {
      monthsToFire++;
      balance = (balance + monthlyAddition) * (1 + r);
    }

    const currentRunwayMonths = annualExpense > 0 ? (currentSavings / (annualExpense / 12)).toFixed(1) : '∞';

    return {
      annualExpense,
      fireTarget,
      yearsToFire: monthsToFire >= maxSimMonths ? '> 50' : (monthsToFire / 12).toFixed(1),
      currentRunwayMonths,
      progressPct: Math.min(100, (currentSavings / fireTarget) * 100).toFixed(1),
    };
  }, [fireMonthlyExpense, fireCurrentSavings, fireMonthlySavings, fireExpectedReturn, fireSwr]);

  // Tab definitions with dynamic header metadata
  const tabs: Array<{
    id: CalcType;
    label: string;
    title: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'basic',
      label: 'Calculator',
      title: 'Calculator',
      subtitle: '12-digit calculator with M+/M-/MR/MC, Grand Total, Mark-Up, Check & Correct history, and 1-tap copy.',
      icon: Calculator,
    },
    {
      id: 'sip',
      label: 'SIP',
      title: 'SIP Calculator',
      subtitle: 'Project monthly Systematic Investment Plan wealth from 0% to 30% expected return.',
      icon: TrendingUp,
    },
    {
      id: 'loan',
      label: 'Loan Schedule',
      title: 'Loan & Amortization Schedule',
      subtitle: 'Calculate monthly EMIs, extra prepayment savings, and year-by-year payoff schedules.',
      icon: CreditCard,
    },
    {
      id: 'stepup',
      label: 'Step-Up SIP',
      title: 'Step-Up SIP Calculator',
      subtitle: 'See how raising your monthly SIP by a steady annual percentage accelerates compounding.',
      icon: Layers,
    },
    {
      id: 'lumpsum',
      label: 'Lumpsum',
      title: 'Lumpsum Return Calculator',
      subtitle: 'Estimate long-term compounding on a one-time deposit across any expected return rate.',
      icon: PieChart,
    },
    {
      id: 'swp',
      label: 'SWP Cashflow',
      title: 'SWP Cashflow Planner',
      subtitle: 'Simulate monthly retirement or passive withdrawals and test portfolio sustainability.',
      icon: ArrowDownRight,
    },
    {
      id: 'fire',
      label: 'FIRE Runway',
      title: 'FIRE & Runway Calculator',
      subtitle: 'Calculate your Financial Independence target corpus and years to freedom.',
      icon: Flame,
    },
  ];

  const activeMeta = tabs.find((t) => t.id === activeTab) || tabs[0];
  const ActiveHeaderIcon = activeMeta.icon;

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Header Banner — dynamically reflects active tool */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line pb-4">
        <div>
          <h1 className="font-display font-black text-xl sm:text-2xl text-ink flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-pine text-on-accent shadow-xs">
              <ActiveHeaderIcon className="w-5 h-5" />
            </div>
            <span>{activeMeta.title}</span>
          </h1>
          <p className="text-sm text-muted mt-1">{activeMeta.subtitle}</p>
        </div>
      </div>

      {/* Nav Tabs */}
      <div className="flex p-1 rounded-2xl bg-card border border-line overflow-x-auto custom-scrollbar gap-1">
        {tabs.map((t) => {
          const Icon = t.icon;
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as CalcType)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-pine text-on-accent shadow-sm'
                  : 'text-muted hover:text-ink hover:bg-moss'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 0. 12-DIGIT DESK CALCULATOR                                   */}
      {/* ------------------------------------------------------------- */}
      {activeTab === 'basic' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 p-5 sm:p-6 rounded-2xl bg-card border border-line shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h3 className="text-sm font-bold text-ink flex items-center gap-2">
                <Calculator className="w-4 h-4 text-pine-text" />
                <span>Calculator • 12-Digit</span>
              </h3>
              <span className="text-xs font-medium text-muted">
                {casio.correctMode
                  ? 'Editing Step — press CRT or ='
                  : casio.checkIndex !== null
                  ? `Reviewing Step ${casio.checkIndex + 1} of ${casio.steps.length}`
                  : 'Check & Correct History'}
              </span>
            </div>

            {/* Interactive LCD Screen (Click to copy current value) */}
            <div className="rounded-xl bg-card2 border border-line p-4 space-y-2">
              {/* Top Casio Status Strip */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    disabled={casio.memory === 0}
                    onClick={() => copyAmount(formatCasioNumber(casio.memory), 'mem')}
                    title={casio.memory !== 0 ? 'Tap to copy Memory (M)' : 'Memory empty'}
                    className={`px-2 py-0.5 rounded text-xs font-mono font-bold transition-colors ${
                      casio.memory !== 0
                        ? 'bg-pine text-on-accent cursor-pointer'
                        : 'bg-moss/70 text-muted/60 cursor-default'
                    }`}
                  >
                    {copiedId === 'mem'
                      ? 'M Copied!'
                      : `M${casio.memory !== 0 ? `: ${formatCasioNumber(casio.memory)}` : ''}`}
                  </button>

                  <button
                    type="button"
                    disabled={casio.grandTotal === 0}
                    onClick={() => copyAmount(formatCasioNumber(casio.grandTotal), 'gt')}
                    title={casio.grandTotal !== 0 ? 'Tap to copy Grand Total (GT)' : 'Grand Total empty'}
                    className={`px-2 py-0.5 rounded text-xs font-mono font-bold transition-colors ${
                      casio.grandTotal !== 0
                        ? 'bg-sky-600 text-white cursor-pointer'
                        : 'bg-moss/70 text-muted/60 cursor-default'
                    }`}
                  >
                    {copiedId === 'gt'
                      ? 'GT Copied!'
                      : `GT${casio.grandTotal !== 0 ? `: ${formatCasioNumber(casio.grandTotal)}` : ''}`}
                  </button>

                  {casio.steps.length > 0 && (
                    <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-moss text-ink border border-line">
                      STEP {String((casio.checkIndex ?? casio.steps.length - 1) + 1).padStart(2, '0')}/
                      {String(casio.steps.length).padStart(2, '0')}
                    </span>
                  )}

                  {casio.correctMode && (
                    <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-amber-500 text-white animate-pulse">
                      CRT
                    </span>
                  )}
                </div>

                {casio.pendingOperator && (
                  <span className="px-2 py-0.5 rounded bg-pine-soft text-pine-text text-xs font-mono font-extrabold">
                    {casio.pendingOperator}
                  </span>
                )}
              </div>

              {/* Expression / Step Context Line */}
              <div className="text-right text-xs font-mono text-muted min-h-[18px] truncate">
                {casio.checkIndex !== null && casio.steps[casio.checkIndex]
                  ? `Step ${casio.checkIndex + 1}: ${casio.steps[casio.checkIndex].displayText} (${casio.steps[casio.checkIndex].operator}) • Running ${formatCasioNumber(casio.steps[casio.checkIndex].runningResult)}`
                  : casio.steps.length > 0
                  ? casio.steps
                      .slice(-6)
                      .map((s, idx, arr) =>
                        idx < arr.length - 1 && s.operator !== '='
                          ? `${s.displayText} ${s.operator}`
                          : s.displayText
                      )
                      .join(' ')
                  : 'Tap LCD value anytime to copy'}
              </div>

              {/* Primary 12-Digit Tap-to-Copy Display */}
              <button
                type="button"
                onClick={() => copyAmount(casio.display, 'lcd')}
                title="Click to copy amount"
                className="w-full text-right group cursor-pointer focus:outline-none min-w-0"
              >
                <div className="flex flex-wrap items-center justify-end gap-2 min-w-0">
                  {copiedId === 'lcd' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-pine-soft text-pine-text text-xs font-bold shrink-0">
                      <Check className="w-3 h-3" />
                      Copied
                    </span>
                  )}
                  <span className="num-hero font-mono font-extrabold text-ink tracking-tight break-all group-hover:text-pine-text transition-colors tabular-nums max-w-full">
                    {casio.display}
                  </span>
                </div>
              </button>
            </div>

            {/* Fixed Quick Copy Bar (never jumps while typing) */}
            <div className="flex items-center gap-2 min-h-[36px]">
              <button
                type="button"
                onClick={() => copyAmount(casio.display, 'btn-copy')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-line bg-card2 hover:bg-moss text-xs font-bold text-ink cursor-pointer transition-colors"
              >
                {copiedId === 'btn-copy' ? (
                  <Check className="w-3.5 h-3.5 text-pine-text" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-pine-text" />
                )}
                <span>{copiedId === 'btn-copy' ? 'Copied!' : 'Copy Value'}</span>
              </button>
            </div>

            {/* Desk Calculator Keypad */}
            <div className="space-y-2">
              {/* Row 1: Check, Correct, Pricing & Sign Strip (6 keys) */}
              <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => handleCasioKey('CHECK_PREV')}
                  disabled={casio.steps.length === 0}
                  title="Check previous step (Arrow Up)"
                  className="min-h-[48px] rounded-xl border border-line bg-card2 hover:bg-moss disabled:opacity-40 text-xs font-bold text-ink flex flex-col items-center justify-center cursor-pointer transition-colors active:scale-95"
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                  <span>CHK</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCasioKey('CHECK_NEXT')}
                  disabled={casio.steps.length === 0}
                  title="Check next step (Arrow Down)"
                  className="min-h-[48px] rounded-xl border border-line bg-card2 hover:bg-moss disabled:opacity-40 text-xs font-bold text-ink flex flex-col items-center justify-center cursor-pointer transition-colors active:scale-95"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                  <span>CHK</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCasioKey('CORRECT')}
                  disabled={casio.steps.length === 0}
                  title="Edit selected step and recalculate"
                  className={`min-h-[48px] rounded-xl border text-xs font-extrabold flex items-center justify-center cursor-pointer transition-colors active:scale-95 disabled:opacity-40 ${
                    casio.correctMode
                      ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                      : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-400/40 hover:bg-amber-500/25'
                  }`}
                >
                  CRT
                </button>
                <button
                  type="button"
                  onClick={() => handleCasioKey('MU')}
                  title="Mark-Up pricing: Cost [MU] Margin% [=]"
                  className={`min-h-[44px] rounded-xl border text-xs font-extrabold flex items-center justify-center cursor-pointer transition-all active:scale-95 ${
                    casio.pendingOperator === 'MU'
                      ? 'bg-pine text-on-accent border-pine'
                      : 'bg-card2 text-ink border-line hover:bg-moss'
                  }`}
                >
                  MU
                </button>
                <button
                  type="button"
                  onClick={() => handleCasioKey('GT')}
                  title="Grand Total (press twice consecutively to clear GT)"
                  className={`min-h-[44px] rounded-xl border text-xs font-extrabold flex items-center justify-center cursor-pointer transition-all active:scale-95 ${
                    casio.gtJustPressed
                      ? 'bg-sky-600 text-white border-sky-600'
                      : 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-400/35 hover:bg-sky-500/20'
                  }`}
                >
                  GT
                </button>
                <button
                  type="button"
                  onClick={() => handleCasioKey('+/-')}
                  title="Toggle positive / negative sign"
                  className="min-h-[44px] rounded-xl border border-line bg-card2 hover:bg-moss text-xs font-bold text-ink flex items-center justify-center cursor-pointer transition-all active:scale-95"
                >
                  +/-
                </button>
              </div>

              {/* Rows 2–6: Standard 5-Column Casio Desk Matrix */}
              <div className="grid grid-cols-5 gap-2">
                {[
                  { label: 'MC', key: 'MC', variant: 'mem' },
                  { label: 'MR', key: 'MR', variant: 'mem' },
                  { label: 'M-', key: 'M-', variant: 'mem' },
                  { label: 'M+', key: 'M+', variant: 'mem' },
                  { label: 'AC', key: 'AC', variant: 'danger' },
                  { label: '7', key: '7', variant: 'num' },
                  { label: '8', key: '8', variant: 'num' },
                  { label: '9', key: '9', variant: 'num' },
                  { label: '⌫', key: 'BACK', variant: 'muted' },
                  { label: 'C', key: 'C', variant: 'danger' },
                  { label: '4', key: '4', variant: 'num' },
                  { label: '5', key: '5', variant: 'num' },
                  { label: '6', key: '6', variant: 'num' },
                  { label: '×', key: '×', variant: 'op' },
                  { label: '÷', key: '÷', variant: 'op' },
                  { label: '1', key: '1', variant: 'num' },
                  { label: '2', key: '2', variant: 'num' },
                  { label: '3', key: '3', variant: 'num' },
                  { label: '+', key: '+', variant: 'op' },
                  { label: '-', key: '-', variant: 'op' },
                  { label: '0', key: '0', variant: 'num' },
                  { label: '00', key: '00', variant: 'num' },
                  { label: '.', key: '.', variant: 'num' },
                  { label: '%', key: '%', variant: 'muted' },
                  { label: '=', key: '=', variant: 'eq' },
                ].map((btn) => {
                  const isActiveOp =
                    (btn.variant === 'op' && casio.pendingOperator === btn.key && casio.waitingForOperand) || false;
                  const cls =
                    btn.variant === 'eq'
                      ? 'bg-pine text-on-accent font-extrabold shadow-sm hover:opacity-95'
                      : btn.variant === 'op'
                      ? isActiveOp
                        ? 'bg-pine text-on-accent font-extrabold'
                        : 'bg-pine-soft text-pine-text font-extrabold hover:opacity-90'
                      : btn.variant === 'danger'
                      ? 'bg-flare-soft text-flare-text font-extrabold hover:opacity-90'
                      : btn.variant === 'mem'
                      ? 'bg-moss/80 text-ink font-bold border border-line hover:bg-moss text-sm'
                      : btn.variant === 'muted'
                      ? 'bg-card2 text-ink font-bold hover:bg-moss border border-line'
                      : 'bg-card2 text-ink font-bold hover:bg-moss border border-line';
                  return (
                    <button
                      key={btn.key}
                      type="button"
                      onClick={() => handleCasioKey(btn.key)}
                      className={`min-h-[48px] py-2.5 rounded-xl text-base sm:text-lg font-mono transition-all active:scale-95 cursor-pointer flex items-center justify-center ${cls}`}
                    >
                      {btn.key === 'BACK' ? <Delete className="w-5 h-5" /> : btn.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Send to Financial Calculators (below keypad so numbers never shift while typing) */}
            {(() => {
              const numericVal = Number(casio.display);
              const disabled = !Number.isFinite(numericVal) || numericVal <= 0;
              return (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      setSipMonthly(Math.round(numericVal));
                      setActiveTab('sip');
                    }}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg bg-pine-soft text-pine-text text-xs font-bold hover:opacity-90 disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-opacity"
                  >
                    Use in SIP →
                  </button>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      setLoanAmount(Math.round(numericVal));
                      setActiveTab('loan');
                    }}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg bg-pine-soft text-pine-text text-xs font-bold hover:opacity-90 disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-opacity"
                  >
                    Use in Loan →
                  </button>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      setLumpAmount(Math.round(numericVal));
                      setActiveTab('lumpsum');
                    }}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg bg-pine-soft text-pine-text text-xs font-bold hover:opacity-90 disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-opacity"
                  >
                    Use in Lumpsum →
                  </button>
                </div>
              );
            })()}

            {!isTouchMobile && (
              <p className="text-xs text-muted pt-1">
                Keyboard: digits, <code className="font-mono">+ - * / %</code>, <code className="font-mono">Enter</code> (=), <code className="font-mono">↑ ↓</code> (Check), <code className="font-mono">M / m</code> (M-/M+), <code className="font-mono">R</code> (MR), <code className="font-mono">G</code> (GT), <code className="font-mono">U</code> (MU), <code className="font-mono">Esc</code> (AC)
              </p>
            )}
          </div>

          {/* Right Column: Live Step Tape + Saved History (Tap any amount to copy) */}
          <div className="lg:col-span-6 p-5 sm:p-6 rounded-2xl bg-card border border-line shadow-xs flex flex-col space-y-5">
            {/* Active Step Audit Tape */}
            {casio.steps.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between border-b border-line pb-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted">
                    Current Tape ({casio.steps.length} Steps) — Tap CRT to edit step
                  </h4>
                  <button
                    type="button"
                    onClick={() => copyAmount(casio.display, 'step-total')}
                    className="text-xs font-bold text-pine-text hover:underline cursor-pointer"
                  >
                    {copiedId === 'step-total' ? 'Copied!' : 'Copy Result'}
                  </button>
                </div>
                <div className="max-h-40 overflow-y-auto space-y-1 pr-1">
                  {casio.steps.map((step, idx) => {
                    const isSelected = casio.checkIndex === idx;
                    return (
                      <div
                        key={step.id}
                        className={`flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg border text-xs font-mono transition-colors ${
                          isSelected
                            ? 'border-pine bg-pine-soft/50 text-ink font-bold'
                            : 'border-line/70 bg-card2 text-muted'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setCasio((prev) => ({
                              ...prev,
                              checkIndex: idx,
                              display: formatCasioNumber(step.value),
                              currentValue: step.value,
                              waitingForOperand: true,
                              correctMode: false,
                            }))
                          }
                          className="flex items-center gap-2 text-left flex-1 min-w-0 cursor-pointer"
                        >
                          <span className="text-xs opacity-70">#{String(idx + 1).padStart(2, '0')}</span>
                          <span className="text-ink font-semibold truncate">{step.displayText}</span>
                          <span className="text-pine-text font-bold">{step.operator}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => copyAmount(formatCasioNumber(step.runningResult), `step-${step.id}`)}
                          title="Tap to copy running amount"
                          className="px-2 py-0.5 rounded bg-moss hover:bg-pine-soft text-ink font-bold cursor-pointer shrink-0"
                        >
                          {copiedId === `step-${step.id}` ? 'Copied' : `= ${formatCasioNumber(step.runningResult)}`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Saved History */}
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h3 className="text-sm font-bold text-ink flex items-center gap-2">
                <History className="w-4 h-4 text-pine-text" />
                <span>Saved Calculation Tape</span>
              </h3>
              {casio.history.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCasio((prev) => ({ ...prev, history: [] }))}
                  className="inline-flex items-center gap-1 text-xs font-bold text-flare-text hover:underline cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear Tape</span>
                </button>
              )}
            </div>

            {casio.history.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-10 text-muted space-y-2">
                <Calculator className="w-8 h-8 opacity-60" />
                <p className="text-sm font-semibold text-ink">No completed calculations yet</p>
                <p className="text-sm text-muted max-w-xs">
                  Tap any number on the calculator LCD, step tape, or saved history to copy it in one click.
                </p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                {casio.history.map((item) => (
                  <div
                    key={item.id}
                    className="w-full p-3 rounded-xl border border-line bg-card2 hover:border-pine/50 transition-all flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => copyAmount(item.result, item.id)}
                      title="Tap to copy result amount"
                      className="flex-1 min-w-0 text-left flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <span className="text-sm font-mono text-muted truncate">{item.expression}</span>
                      <span className="text-base font-mono font-extrabold text-pine-text shrink-0 flex items-center gap-1.5">
                        {copiedId === item.id ? (
                          <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-pine text-on-accent">
                            <Check className="w-3 h-3" />
                            Copied
                          </span>
                        ) : (
                          <>
                            <span>= {item.result}</span>
                            <Copy className="w-3.5 h-3.5 opacity-60" />
                          </>
                        )}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCasio((prev) => ({
                          ...prev,
                          display: item.result,
                          currentValue: item.numericResult,
                          steps: item.steps || [],
                          checkIndex: null,
                          correctMode: false,
                          waitingForOperand: false,
                          justEvaluated: true,
                        }))
                      }
                      title="Recall onto calculator"
                      aria-label="Recall calculation"
                      className="p-1.5 rounded-lg border border-line bg-card hover:bg-moss text-muted hover:text-ink cursor-pointer shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 1. SIP CALCULATOR (Starts from 0% Return)                     */}
      {/* ------------------------------------------------------------- */}
      {activeTab === 'sip' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-5 p-5 rounded-2xl bg-card border border-line shadow-xs">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted border-b border-line pb-2 flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-pine-text" />
              <span>SIP Parameters</span>
            </h3>

            {/* Monthly Investment */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-muted">Monthly Investment</span>
                <span className="font-mono text-ink font-bold">
                  {formatCurrency(sipMonthly, baseCurrency, numberFormat, isPrivacyMode)}
                </span>
              </div>
              <input
                type="range"
                min="500"
                max="200000"
                step="500"
                value={sipMonthly}
                onChange={(e) => setSipMonthly(Number(e.target.value))}
                className="w-full accent-pine-600 cursor-pointer"
              />
              <input
                type="number"
                value={sipMonthly}
                onChange={(e) => setSipMonthly(Math.max(0, Number(e.target.value)))}
                className="w-full px-3 py-1.5 rounded-xl border border-line bg-moss/40 text-xs font-mono font-bold text-ink"
              />
            </div>

            {/* Expected Return Rate (Starts from 0%) */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-muted">Expected Rate of Return (p.a.)</span>
                <span className="font-mono text-pine-text font-bold">{sipRate}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="30"
                step="0.1"
                value={sipRate}
                onChange={(e) => setSipRate(Number(e.target.value))}
                className="w-full accent-pine-600 cursor-pointer"
              />
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={sipRate}
                onChange={(e) => setSipRate(Math.max(0, Number(e.target.value)))}
                className="w-full px-3 py-1.5 rounded-xl border border-line bg-moss/40 text-xs font-mono font-bold text-ink"
              />
            </div>

            {/* Time Period */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-muted">Time Horizon (Years)</span>
                <span className="font-mono text-ink font-bold">{sipYears} Years</span>
              </div>
              <input
                type="range"
                min="1"
                max="40"
                step="1"
                value={sipYears}
                onChange={(e) => setSipYears(Number(e.target.value))}
                className="w-full accent-pine-600 cursor-pointer"
              />
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4 p-5 sm:p-6 rounded-2xl bg-pine-soft border border-pine/25 flex flex-col justify-between min-w-0 overflow-hidden">
            <div className="min-w-0">
              <span className="text-xs font-bold uppercase tracking-wider text-pine-800 dark:text-pine-300 block">
                Projected Maturity Wealth
              </span>
              <div className="font-display font-black num-hero text-pine-text num mt-1">
                {formatCurrency(sipResults.maturity, baseCurrency, numberFormat, isPrivacyMode)}
              </div>
            </div>

            {/* Wealth Breakdown Cards */}
            <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3 pt-2">
              <div className="p-4 rounded-xl bg-card border border-line min-w-0 overflow-hidden">
                <span className="text-xs text-muted font-medium block">Total Invested</span>
                <div className="font-display font-extrabold num-card num text-ink mt-0.5">
                  {formatCurrency(sipResults.totalInvested, baseCurrency, numberFormat, isPrivacyMode)}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-card border border-line min-w-0 overflow-hidden">
                <span className="text-xs text-pine-text font-medium block">Estimated Returns</span>
                <div className="font-display font-extrabold num-card num text-pine-text mt-0.5">
                  +{formatCurrency(sipResults.wealthGain, baseCurrency, numberFormat, isPrivacyMode)}
                </div>
              </div>
            </div>

            {/* Visual Ratio Bar */}
            <div className="space-y-1.5 pt-2">
              <div className="flex justify-between text-xs text-muted font-semibold">
                <span>Principal: {sipResults.maturity > 0 ? ((sipResults.totalInvested / sipResults.maturity) * 100).toFixed(0) : 0}%</span>
                <span>Returns: {sipResults.maturity > 0 ? ((sipResults.wealthGain / sipResults.maturity) * 100).toFixed(0) : 0}%</span>
              </div>
              <div className="h-3.5 w-full rounded-full bg-moss border border-line overflow-hidden flex">
                <div
                  className="h-full bg-muted/50 transition-all duration-300"
                  style={{ width: `${sipResults.maturity > 0 ? (sipResults.totalInvested / sipResults.maturity) * 100 : 100}%` }}
                />
                <div
                  className="h-full bg-pine transition-all duration-300"
                  style={{ width: `${sipResults.maturity > 0 ? (sipResults.wealthGain / sipResults.maturity) * 100 : 0}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 2. LOAN REPAYMENT SCHEDULE & PREPAYMENT CALCULATOR           */}
      {/* ------------------------------------------------------------- */}
      {activeTab === 'loan' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Input Parameters */}
            <div className="lg:col-span-5 space-y-4 p-5 rounded-2xl bg-card border border-line shadow-xs">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted border-b border-line pb-2 flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-pine-text" />
                <span>Loan &amp; Prepayment Setup</span>
              </h3>

              {/* Loan Amount */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-muted">Loan Principal</span>
                  <span className="font-mono text-ink font-bold">
                    {formatCurrency(loanAmount, baseCurrency, numberFormat, isPrivacyMode)}
                  </span>
                </div>
                <input
                  type="range"
                  min="100000"
                  max="20000000"
                  step="50000"
                  value={loanAmount}
                  onChange={(e) => setLoanAmount(Number(e.target.value))}
                  className="w-full accent-pine-600 cursor-pointer"
                />
              </div>

              {/* Interest Rate (Starts from 0%) */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-muted">Interest Rate (p.a.)</span>
                  <span className="font-mono text-flare-600 font-bold">{loanRate}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="25"
                  step="0.1"
                  value={loanRate}
                  onChange={(e) => setLoanRate(Number(e.target.value))}
                  className="w-full accent-pine-600 cursor-pointer"
                />
              </div>

              {/* Tenure (Years) */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-muted">Loan Tenure</span>
                  <span className="font-mono text-ink font-bold">{loanTenureYears} Years</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="35"
                  step="1"
                  value={loanTenureYears}
                  onChange={(e) => setLoanTenureYears(Number(e.target.value))}
                  className="w-full accent-pine-600 cursor-pointer"
                />
              </div>

              {/* Extra Monthly Prepayment */}
              <div className="space-y-1 pt-2 border-t border-line/60">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-muted flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>Extra Monthly Prepayment</span>
                  </span>
                  <span className="font-mono text-pine-text font-bold">
                    {formatCurrency(loanPrepaymentMonthly, baseCurrency, numberFormat, isPrivacyMode)}
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="50000"
                  step="500"
                  value={loanPrepaymentMonthly}
                  onChange={(e) => setLoanPrepaymentMonthly(Number(e.target.value))}
                  className="w-full accent-pine-600 cursor-pointer"
                />
                <span className="text-xs text-muted block">
                  Simulate paying extra towards principal every month to crush interest early.
                </span>
              </div>
            </div>

            {/* Results & Prepayment Impact */}
            <div className="lg:col-span-7 space-y-4 p-5 sm:p-6 rounded-2xl bg-card border border-line shadow-xs flex flex-col justify-between min-w-0 overflow-hidden">
              <div className="grid grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-moss border border-line min-w-0 overflow-hidden">
                  <span className="text-xs text-muted font-semibold block">Monthly EMI</span>
                  <div className="font-display font-extrabold num-card num text-ink mt-0.5">
                    {formatCurrency(loanResults.baseEmi, baseCurrency, numberFormat, isPrivacyMode)}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-moss border border-line min-w-0 overflow-hidden">
                  <span className="text-xs text-muted font-semibold block">Total Interest</span>
                  <div className="font-display font-extrabold num-card num text-flare-600 mt-0.5">
                    {formatCurrency(loanResults.totalInterestPaid, baseCurrency, numberFormat, isPrivacyMode)}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-moss border border-line min-w-0 overflow-hidden">
                  <span className="text-xs text-muted font-semibold block">Total Repayment</span>
                  <div className="font-display font-extrabold num-card num text-ink mt-0.5">
                    {formatCurrency(loanResults.totalPayment, baseCurrency, numberFormat, isPrivacyMode)}
                  </div>
                </div>
              </div>

              {/* Prepayment Impact Banner */}
              {loanPrepaymentMonthly > 0 && (
                <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200 space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-sm text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Prepayment Advantage Detected</span>
                  </div>
                  <p>
                    By paying an extra <b>{formatCurrency(loanPrepaymentMonthly, baseCurrency, numberFormat, isPrivacyMode)}/mo</b>, you will save{' '}
                    <b>{formatCurrency(loanResults.interestSaved, baseCurrency, numberFormat, isPrivacyMode)}</b> in interest and finish your loan{' '}
                    <b>{loanResults.monthsSaved} months ({loanResults.actualYearsTaken} yrs total)</b> earlier!
                  </p>
                </div>
              )}

              {/* Progress Visualizer */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-muted font-semibold">
                  <span>Principal: {formatCurrency(loanAmount, baseCurrency, numberFormat, isPrivacyMode)}</span>
                  <span>Interest: {formatCurrency(loanResults.totalInterestPaid, baseCurrency, numberFormat, isPrivacyMode)}</span>
                </div>
                <div className="h-3.5 w-full rounded-full bg-moss border border-line overflow-hidden flex">
                  <div
                    className="h-full bg-pine"
                    style={{ width: `${(loanAmount / (loanAmount + loanResults.totalInterestPaid)) * 100}%` }}
                  />
                  <div
                    className="h-full bg-flare-500"
                    style={{ width: `${(loanResults.totalInterestPaid / (loanAmount + loanResults.totalInterestPaid)) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Amortization Repayment Schedule Table */}
          <div className="p-5 rounded-2xl bg-card border border-line space-y-4 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line pb-3">
              <div>
                <h3 className="font-display font-extrabold text-sm text-ink flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-pine-text" />
                  <span>Amortization Repayment Schedule</span>
                </h3>
                <span className="text-xs text-muted">
                  Principal paydown and interest reduction progression over time.
                </span>
              </div>

              {/* View Switcher: Yearly vs Monthly */}
              <div className="flex p-0.5 rounded-lg bg-moss border border-line self-start sm:self-auto">
                <button
                  onClick={() => setLoanScheduleView('yearly')}
                  className={`px-3 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                    loanScheduleView === 'yearly'
                      ? 'bg-card text-ink shadow-2xs'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  Yearly
                </button>
                <button
                  onClick={() => setLoanScheduleView('monthly')}
                  className={`px-3 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                    loanScheduleView === 'monthly'
                      ? 'bg-card text-ink shadow-2xs'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  Monthly
                </button>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto max-h-96 custom-scrollbar">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="sticky top-0 bg-moss text-muted uppercase tracking-wider text-xs font-bold border-b border-line z-10">
                  <tr>
                    <th className="py-2.5 px-3">{loanScheduleView === 'yearly' ? 'Year' : 'Month'}</th>
                    <th className="py-2.5 px-3 text-right">Opening Balance</th>
                    <th className="py-2.5 px-3 text-right">EMI Paid</th>
                    <th className="py-2.5 px-3 text-right">Principal Paid</th>
                    <th className="py-2.5 px-3 text-right">Interest Paid</th>
                    {loanPrepaymentMonthly > 0 && <th className="py-2.5 px-3 text-right">Prepayment</th>}
                    <th className="py-2.5 px-3 text-right">Closing Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/40 font-mono text-xs">
                  {loanScheduleView === 'yearly'
                    ? loanResults.yearlySchedule.map((row) => (
                        <tr key={row.year} className="hover:bg-moss/40 transition-colors">
                          <td className="py-2 px-3 font-bold text-ink">Year {row.year}</td>
                          <td className="py-2 px-3 text-right text-muted">
                            {formatCurrency(row.openingBalance, baseCurrency, numberFormat, isPrivacyMode)}
                          </td>
                          <td className="py-2 px-3 text-right text-ink">
                            {formatCurrency(row.emiPaid, baseCurrency, numberFormat, isPrivacyMode)}
                          </td>
                          <td className="py-2 px-3 text-right text-pine-text font-semibold">
                            {formatCurrency(row.principalPaid, baseCurrency, numberFormat, isPrivacyMode)}
                          </td>
                          <td className="py-2 px-3 text-right text-flare-600">
                            {formatCurrency(row.interestPaid, baseCurrency, numberFormat, isPrivacyMode)}
                          </td>
                          {loanPrepaymentMonthly > 0 && (
                            <td className="py-2 px-3 text-right text-emerald-600 font-bold">
                              {formatCurrency(row.prepaymentPaid, baseCurrency, numberFormat, isPrivacyMode)}
                            </td>
                          )}
                          <td className="py-2 px-3 text-right font-bold text-ink">
                            {formatCurrency(row.closingBalance, baseCurrency, numberFormat, isPrivacyMode)}
                          </td>
                        </tr>
                      ))
                    : loanResults.monthlySchedule.map((row) => (
                        <tr key={row.month} className="hover:bg-moss/40 transition-colors">
                          <td className="py-2 px-3 font-bold text-ink">Month {row.month}</td>
                          <td className="py-2 px-3 text-right text-muted">
                            {formatCurrency(row.openingBalance, baseCurrency, numberFormat, isPrivacyMode)}
                          </td>
                          <td className="py-2 px-3 text-right text-ink">
                            {formatCurrency(row.emi, baseCurrency, numberFormat, isPrivacyMode)}
                          </td>
                          <td className="py-2 px-3 text-right text-pine-text font-semibold">
                            {formatCurrency(row.principal, baseCurrency, numberFormat, isPrivacyMode)}
                          </td>
                          <td className="py-2 px-3 text-right text-flare-600">
                            {formatCurrency(row.interest, baseCurrency, numberFormat, isPrivacyMode)}
                          </td>
                          {loanPrepaymentMonthly > 0 && (
                            <td className="py-2 px-3 text-right text-emerald-600 font-bold">
                              {formatCurrency(row.prepayment, baseCurrency, numberFormat, isPrivacyMode)}
                            </td>
                          )}
                          <td className="py-2 px-3 text-right font-bold text-ink">
                            {formatCurrency(row.closingBalance, baseCurrency, numberFormat, isPrivacyMode)}
                          </td>
                        </tr>
                      ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 3. STEP-UP SIP CALCULATOR                                     */}
      {/* ------------------------------------------------------------- */}
      {activeTab === 'stepup' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-4 p-5 rounded-2xl bg-card border border-line shadow-xs">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted border-b border-line pb-2 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-pine-text" />
              <span>Step-Up SIP Parameters</span>
            </h3>

            <div className="space-y-1">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-muted">Initial Monthly Investment</span>
                <span className="font-mono text-ink font-bold">
                  {formatCurrency(stepUpInitial, baseCurrency, numberFormat, isPrivacyMode)}
                </span>
              </div>
              <input
                type="range"
                min="1000"
                max="200000"
                step="1000"
                value={stepUpInitial}
                onChange={(e) => setStepUpInitial(Number(e.target.value))}
                className="w-full accent-pine-600 cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-muted">Annual Step-Up Increment (%)</span>
                <span className="font-mono text-amber-600 font-bold">+{stepUpAnnualPct}% / year</span>
              </div>
              <input
                type="range"
                min="0"
                max="30"
                step="1"
                value={stepUpAnnualPct}
                onChange={(e) => setStepUpAnnualPct(Number(e.target.value))}
                className="w-full accent-pine-600 cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-muted">Expected Rate of Return (Starts 0%)</span>
                <span className="font-mono text-pine-text font-bold">{stepUpRate}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="30"
                step="0.1"
                value={stepUpRate}
                onChange={(e) => setStepUpRate(Number(e.target.value))}
                className="w-full accent-pine-600 cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-muted">Duration (Years)</span>
                <span className="font-mono text-ink font-bold">{stepUpYears} Years</span>
              </div>
              <input
                type="range"
                min="1"
                max="35"
                step="1"
                value={stepUpYears}
                onChange={(e) => setStepUpYears(Number(e.target.value))}
                className="w-full accent-pine-600 cursor-pointer"
              />
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4 p-5 sm:p-6 rounded-2xl bg-card border border-line shadow-xs flex flex-col justify-between min-w-0 overflow-hidden">
            <div className="min-w-0">
              <span className="text-xs font-bold uppercase tracking-wider text-pine-800 dark:text-pine-300 block">
                Step-Up SIP Maturity Wealth
              </span>
              <div className="font-display font-black num-hero text-pine-text num mt-1">
                {formatCurrency(stepUpResults.maturity, baseCurrency, numberFormat, isPrivacyMode)}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40 text-xs space-y-1.5">
              <div className="font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Power of Incremental Escalation</span>
              </div>
              <p className="text-amber-800/80 dark:text-amber-300/80 break-words">
                A regular flat SIP creates <b>{formatCurrency(stepUpResults.regularMaturity, baseCurrency, numberFormat, isPrivacyMode)}</b>.
                By stepping up by {stepUpAnnualPct}% every year, you gain an extra{' '}
                <b>+{formatCurrency(stepUpResults.extraGainFromStepUp, baseCurrency, numberFormat, isPrivacyMode)}</b>!
              </p>
            </div>

            <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-moss border border-line min-w-0 overflow-hidden">
                <span className="text-xs text-muted font-semibold block">Total Invested</span>
                <span className="font-display font-bold num-card num text-ink block mt-0.5">
                  {formatCurrency(stepUpResults.totalInvested, baseCurrency, numberFormat, isPrivacyMode)}
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-moss border border-line min-w-0 overflow-hidden">
                <span className="text-xs text-pine-text font-semibold block">Compound Gain</span>
                <span className="font-display font-bold num-card num text-pine-text block mt-0.5">
                  +{formatCurrency(stepUpResults.wealthGain, baseCurrency, numberFormat, isPrivacyMode)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 4. LUMPSUM CALCULATOR                                         */}
      {/* ------------------------------------------------------------- */}
      {activeTab === 'lumpsum' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-4 p-5 rounded-2xl bg-card border border-line shadow-xs">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted border-b border-line pb-2 flex items-center gap-1.5">
              <PieChart className="w-4 h-4 text-pine-text" />
              <span>Lumpsum Investment</span>
            </h3>

            <div className="space-y-1">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-muted">One-Time Deposit</span>
                <span className="font-mono text-ink font-bold">
                  {formatCurrency(lumpAmount, baseCurrency, numberFormat, isPrivacyMode)}
                </span>
              </div>
              <input
                type="range"
                min="10000"
                max="5000000"
                step="10000"
                value={lumpAmount}
                onChange={(e) => setLumpAmount(Number(e.target.value))}
                className="w-full accent-pine-600 cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-muted">Expected Return Rate (0% to 30%)</span>
                <span className="font-mono text-pine-text font-bold">{lumpRate}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="30"
                step="0.1"
                value={lumpRate}
                onChange={(e) => setLumpRate(Number(e.target.value))}
                className="w-full accent-pine-600 cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-muted">Tenure (Years)</span>
                <span className="font-mono text-ink font-bold">{lumpYears} Years</span>
              </div>
              <input
                type="range"
                min="1"
                max="40"
                step="1"
                value={lumpYears}
                onChange={(e) => setLumpYears(Number(e.target.value))}
                className="w-full accent-pine-600 cursor-pointer"
              />
            </div>
          </div>

          <div className="lg:col-span-7 p-5 sm:p-6 rounded-2xl bg-card border border-line shadow-xs flex flex-col justify-between space-y-4 min-w-0 overflow-hidden">
            <div className="min-w-0">
              <span className="text-xs font-bold uppercase tracking-wider text-muted block">Maturity Value</span>
              <div className="font-display font-black num-hero text-ink num mt-1">
                {formatCurrency(lumpResults.maturity, baseCurrency, numberFormat, isPrivacyMode)}
              </div>
            </div>

            <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-moss border border-line min-w-0 overflow-hidden">
                <span className="text-xs text-muted font-semibold block">Principal Invested</span>
                <span className="font-display font-bold num-card num text-ink block mt-0.5">
                  {formatCurrency(lumpResults.totalInvested, baseCurrency, numberFormat, isPrivacyMode)}
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-moss border border-line min-w-0 overflow-hidden">
                <span className="text-xs text-pine-text font-semibold block">Total Growth</span>
                <span className="font-display font-bold num-card num text-pine-text block mt-0.5">
                  +{formatCurrency(lumpResults.wealthGain, baseCurrency, numberFormat, isPrivacyMode)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 5. SWP (SYSTEMATIC WITHDRAWAL PLAN)                          */}
      {/* ------------------------------------------------------------- */}
      {activeTab === 'swp' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-4 p-5 rounded-2xl bg-card border border-line shadow-xs">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted border-b border-line pb-2 flex items-center gap-1.5">
              <ArrowDownRight className="w-4 h-4 text-pine-text" />
              <span>SWP Parameters</span>
            </h3>

            <div className="space-y-1">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-muted">Starting Corpus</span>
                <span className="font-mono text-ink font-bold">
                  {formatCurrency(swpCorpus, baseCurrency, numberFormat, isPrivacyMode)}
                </span>
              </div>
              <input
                type="range"
                min="500000"
                max="20000000"
                step="100000"
                value={swpCorpus}
                onChange={(e) => setSwpCorpus(Number(e.target.value))}
                className="w-full accent-pine-600 cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-muted">Monthly Withdrawal</span>
                <span className="font-mono text-ink font-bold">
                  {formatCurrency(swpMonthly, baseCurrency, numberFormat, isPrivacyMode)}
                </span>
              </div>
              <input
                type="range"
                min="5000"
                max="200000"
                step="1000"
                value={swpMonthly}
                onChange={(e) => setSwpMonthly(Number(e.target.value))}
                className="w-full accent-pine-600 cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-muted">Portfolio Return Rate (0% to 25%)</span>
                <span className="font-mono text-pine-text font-bold">{swpRate}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="25"
                step="0.1"
                value={swpRate}
                onChange={(e) => setSwpRate(Number(e.target.value))}
                className="w-full accent-pine-600 cursor-pointer"
              />
            </div>
          </div>

          <div className="lg:col-span-7 p-5 sm:p-6 rounded-2xl bg-card border border-line shadow-xs flex flex-col justify-between space-y-4 min-w-0 overflow-hidden">
            <div className="min-w-0">
              <span className="text-xs font-bold uppercase tracking-wider text-muted block">Total Withdrawn Cashflow</span>
              <div className="font-display font-black num-hero text-ink num mt-1">
                {formatCurrency(swpResults.totalWithdrawn, baseCurrency, numberFormat, isPrivacyMode)}
              </div>
            </div>

            <div className={`p-4 rounded-xl border text-xs space-y-1 ${
              swpResults.isSustainable
                ? 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                : 'bg-amber-50 dark:bg-amber-950/20 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200'
            }`}>
              <span className="font-bold block text-sm">
                {swpResults.isSustainable ? '✓ Sustainable Cashflow' : '⚠️ Depletion Warning'}
              </span>
              <p>
                {swpResults.isSustainable
                  ? `Your portfolio survives the full ${swpYears} years with ${formatCurrency(swpResults.finalBalance, baseCurrency, numberFormat, isPrivacyMode)} ending capital.`
                  : `At this withdrawal rate and return, your capital will deplete in approx ${swpResults.depletedYears} years.`}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 6. FIRE & RUNWAY CALCULATOR                                   */}
      {/* ------------------------------------------------------------- */}
      {activeTab === 'fire' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-4 p-5 rounded-2xl bg-card border border-line shadow-xs">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted border-b border-line pb-2 flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-mari-600" />
              <span>FIRE Inputs</span>
            </h3>

            <div className="space-y-1">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-muted">Monthly Living Expenses</span>
                <span className="font-mono text-ink font-bold">
                  {formatCurrency(fireMonthlyExpense, baseCurrency, numberFormat, isPrivacyMode)}
                </span>
              </div>
              <input
                type="range"
                min="10000"
                max="500000"
                step="2500"
                value={fireMonthlyExpense}
                onChange={(e) => setFireMonthlyExpense(Number(e.target.value))}
                className="w-full accent-pine-600 cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-muted">Current Liquid Wealth</span>
                <span className="font-mono text-ink font-bold">
                  {formatCurrency(fireCurrentSavings, baseCurrency, numberFormat, isPrivacyMode)}
                </span>
              </div>
              <input
                type="range"
                min="100000"
                max="30000000"
                step="100000"
                value={fireCurrentSavings}
                onChange={(e) => setFireCurrentSavings(Number(e.target.value))}
                className="w-full accent-pine-600 cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-muted">Monthly Savings Contribution</span>
                <span className="font-mono text-ink font-bold">
                  {formatCurrency(fireMonthlySavings, baseCurrency, numberFormat, isPrivacyMode)}
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="300000"
                step="2500"
                value={fireMonthlySavings}
                onChange={(e) => setFireMonthlySavings(Number(e.target.value))}
                className="w-full accent-pine-600 cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-muted">Safe Withdrawal Rate (SWR)</span>
                <span className="font-mono text-mari-600 font-bold">{fireSwr}%</span>
              </div>
              <input
                type="range"
                min="2.5"
                max="5.0"
                step="0.1"
                value={fireSwr}
                onChange={(e) => setFireSwr(Number(e.target.value))}
                className="w-full accent-pine-600 cursor-pointer"
              />
            </div>
          </div>

          <div className="lg:col-span-7 p-5 sm:p-6 rounded-2xl bg-card border border-line shadow-xs flex flex-col justify-between space-y-4 min-w-0 overflow-hidden">
            <div className="min-w-0">
              <span className="text-xs font-bold uppercase tracking-wider text-muted block">FIRE Target Number</span>
              <div className="font-display font-black num-hero text-mari-600 num mt-1">
                {formatCurrency(fireResults.fireTarget, baseCurrency, numberFormat, isPrivacyMode)}
              </div>
              <span className="text-xs text-muted mt-0.5 block break-words">
                Required capital to cover {formatCurrency(fireResults.annualExpense, baseCurrency, numberFormat, isPrivacyMode)}/yr at {fireSwr}% SWR forever.
              </span>
            </div>

            <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-moss border border-line min-w-0 overflow-hidden">
                <span className="text-xs text-muted font-semibold block">Years to FIRE</span>
                <span className="font-display font-extrabold num-card text-ink block mt-0.5">
                  {fireResults.yearsToFire} Years
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-moss border border-line min-w-0 overflow-hidden">
                <span className="text-xs text-muted font-semibold block">Survival Runway Today</span>
                <span className="font-display font-extrabold num-card text-pine-text block mt-0.5">
                  {fireResults.currentRunwayMonths} Mos
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-muted">FIRE Freedom Progress</span>
                <span className="font-mono text-ink font-bold">{fireResults.progressPct}%</span>
              </div>
              <div className="h-3.5 w-full rounded-full bg-moss border border-line overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-pine-600 to-emerald-500"
                  style={{ width: `${fireResults.progressPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
