import React, { Suspense, lazy, useMemo, useState } from 'react';
import { useVault } from '../context/VaultContext';
import { useAuth } from '../context/AuthContext';
import { useLens } from '../context/LensContext';
import { usePrivacy } from '../context/PrivacyContext';
import { useToast } from '../ui/Toast';
import { AnimatedNumber } from '../components/common/AnimatedNumber';
import {
  buildHouseholdCashAccountInput,
  findHouseholdCashAccount,
} from '../domain/householdCash';
import { WeeklyEnvelopeBar } from '../components/household/WeeklyEnvelopeBar';
import { CountCashSheet } from '../components/household/CountCashSheet';
import { CountNudge } from '../components/household/CountNudge';
import { PresetChips } from '../components/household/PresetChips';
import { TodayEntries } from '../components/household/TodayEntries';
import { SimpleBackupButton } from '../components/household/SimpleBackupButton';
import { DueTodayStrip } from '../components/common/DueTodayStrip';
import type { TransactionEntryMode } from '../components/transactions/QuickAddModal';

const QuickAddModal = lazy(() =>
  import('../components/transactions/QuickAddModal').then((m) => ({
    default: m.QuickAddModal,
  }))
);
import { tSimple, type SimpleLang } from '../i18n/simple';
import { getEffectiveSimpleLang } from '../domain/householdPrefs';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  Calculator,
  PlusCircle,
  Banknote,
  Lock,
  Sparkles,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useSlidingPill } from '../hooks/useSlidingPill';

const DailyGuideModal = lazy(() =>
  import('../components/common/DailyGuideModal').then((m) => ({
    default: m.DailyGuideModal,
  }))
);

export const SimpleHomeView: React.FC = () => {
  const { activeVault, accounts, transactions, addAccount, householdPrefs, updateHouseholdPrefs } =
    useVault();
  const { lockVault, openWelcomePage } = useAuth();
  const { setLens } = useLens();
  const { isPrivacyMode, togglePrivacy } = usePrivacy();
  const { toast } = useToast();

  const lang = getEffectiveSimpleLang(householdPrefs);
  const [isCreating, setIsCreating] = useState(false);

  const handleChangeLang = (next: SimpleLang) => {
    void updateHouseholdPrefs({ simpleLang: next });
  };
  const [isCountOpen, setIsCountOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const { containerRef: langRef, registerItem: registerLang, pillStyle: langPillStyle } =
    useSlidingPill(lang);
  const [quickAddMode, setQuickAddMode] = useState<TransactionEntryMode | null>(null);

  const baseCurrency = activeVault?.currency || 'INR';
  const numberFormat = activeVault?.numberFormat || 'indian';
  const cashAccount = useMemo(() => findHouseholdCashAccount(accounts), [accounts]);

  const handleSetup = async () => {
    setIsCreating(true);
    try {
      await addAccount(buildHouseholdCashAccountInput(baseCurrency));
      toast({ message: `${tSimple(lang, 'gharKaCash')} ready` });
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md min-h-[calc(100dvh-2.5rem)] flex flex-col justify-between gap-6 py-4 text-lg">
      <div className="space-y-5">
        {/* Top Action Bar: Vault Name + Full App + Privacy + Lock */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-pine text-on-accent flex items-center justify-center font-bold text-sm shrink-0">
              G
            </span>
            <span className="text-sm font-bold text-ink truncate">
              {activeVault?.name || 'GrowLedger'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setLens('essentials')}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl bg-pine hover:bg-pine-strong text-on-accent text-xs font-bold shadow-sm transition-colors active:scale-[0.97] cursor-pointer whitespace-nowrap"
            >
              Full App ↗
            </button>

            <button
              type="button"
              onClick={togglePrivacy}
              title={isPrivacyMode ? 'Show numbers' : 'Hide numbers (Privacy mode)'}
              aria-label="Toggle Privacy Mask"
              className={`min-w-[44px] min-h-[44px] rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                isPrivacyMode
                  ? 'bg-mari-soft border-mari text-mari-text'
                  : 'bg-card border-line text-muted hover:text-ink hover:border-pine'
              }`}
            >
              <span key={isPrivacyMode ? 'hidden' : 'visible'} className="gl-icon-swap">
                {isPrivacyMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </span>
            </button>

            <button
              type="button"
              onClick={lockVault}
              title="Lock Vault"
              aria-label="Lock Vault"
              className="min-w-[40px] min-h-[40px] rounded-xl bg-card border border-line text-muted hover:text-ink hover:border-pine flex items-center justify-center transition-colors cursor-pointer"
            >
              <Lock className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Due Today 1-Tap Confirm Strip */}
        <DueTodayStrip />

        {/* Language Chooser with Sliding Pill */}
        <div
          ref={langRef}
          className="relative grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-card border border-line"
          role="group"
          aria-label="Simple mode language"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1 bottom-1 rounded-xl bg-pine shadow-btn transition-[transform,width] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
            style={langPillStyle}
          />
          {(
            [
              { code: 'en', label: 'English' },
              { code: 'hi', label: 'हिन्दी' },
              { code: 'gu', label: 'ગુજરાતી' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.code}
              ref={registerLang(opt.code)}
              type="button"
              onClick={() => handleChangeLang(opt.code)}
              aria-pressed={lang === opt.code}
              className={`relative z-10 min-h-[44px] px-2 rounded-xl text-base font-bold transition-colors cursor-pointer truncate ${
                lang === opt.code ? 'text-on-accent' : 'text-muted hover:text-ink'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Gentle 2+ day cash-count nudge */}
        {activeVault && cashAccount && (
          <CountNudge
            vaultId={activeVault.id}
            account={cashAccount}
            transactions={transactions}
            onOpenCount={() => setIsCountOpen(true)}
            lang={lang}
            largeText
          />
        )}

        {/* Top Balance Display */}
        <div
          className="rounded-3xl border border-line bg-card p-5 sm:p-6 shadow-card space-y-4 gl-stagger-item"
          style={{ '--i': 0 } as React.CSSProperties}
        >
          <div className="flex items-center gap-2.5 text-muted">
            <Banknote className="w-6 h-6 text-pine-text shrink-0" />
            <span className="text-lg font-bold text-ink">{tSimple(lang, 'gharKaCash')}</span>
          </div>

          {!cashAccount ? (
            <div className="space-y-4">
              <p className="text-lg text-muted leading-snug">
                {tSimple(lang, 'setupSubtitle')}
              </p>
              <button
                type="button"
                onClick={handleSetup}
                disabled={isCreating}
                className="w-full min-h-[72px] px-5 rounded-2xl bg-pine hover:bg-pine-strong text-on-accent text-[22px] font-bold flex items-center justify-center gap-2.5 shadow-btn cursor-pointer active:scale-[0.98] transition-[transform,background-color,border-color] duration-150 ease-out"
              >
                <PlusCircle className="w-6 h-6 shrink-0" />
                <span>{tSimple(lang, 'setupButton')}</span>
              </button>
            </div>
          ) : (
            <>
              <div className="text-[clamp(1.5rem,7.5vw,2.625rem)] leading-tight font-mono font-extrabold text-ink tracking-tight break-words min-w-0 max-w-full">
                {isPrivacyMode ? (
                  '₹ ••••'
                ) : (
                  <AnimatedNumber
                    value={cashAccount.balance}
                    currency={cashAccount.currency}
                    numberFormat={numberFormat}
                  />
                )}
              </div>

              {activeVault && (
                <WeeklyEnvelopeBar
                  vaultId={activeVault.id}
                  account={cashAccount}
                  transactions={transactions}
                  numberFormat={numberFormat}
                  largeText
                  labels={{
                    setBudget: tSimple(lang, 'setWeeklyBudget'),
                    editBudget: tSimple(lang, 'editWeeklyBudget'),
                    budgetPrompt: tSimple(lang, 'budgetPrompt'),
                    save: tSimple(lang, 'save'),
                    shareSummary: tSimple(lang, 'shareSummary'),
                    sharedToast: tSimple(lang, 'sharedToast'),
                    formatLeftLine: (left, days) =>
                      tSimple(lang, 'weeklyLeft', { left, days }),
                    formatOverLine: (over, days) =>
                      tSimple(lang, 'weeklyOver', { over, days }),
                    formatLeftLastDay: (left) =>
                      tSimple(lang, 'weeklyLeftLastDay', { left }),
                    formatOverLastDay: (over) =>
                      tSimple(lang, 'weeklyOverLastDay', { over }),
                  }}
                />
              )}
            </>
          )}
        </div>

        {/* 3 Large Primary Buttons (>= 72px height, >= 22px font) */}
        {cashAccount && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setQuickAddMode('expense')}
              className="w-full min-h-[72px] px-5 rounded-2xl bg-card border-2 border-line hover:border-pine text-ink text-[22px] font-bold flex items-center justify-between shadow-card cursor-pointer active:scale-[0.98] transition-[transform,background-color,border-color] duration-150 ease-out"
            >
              <span>{tSimple(lang, 'expenseBtn')}</span>
              <ArrowUpRight className="w-7 h-7 text-flare-text shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => setQuickAddMode('income')}
              className="w-full min-h-[72px] px-5 rounded-2xl bg-card border-2 border-line hover:border-pine text-ink text-[22px] font-bold flex items-center justify-between shadow-card cursor-pointer active:scale-[0.98] transition-[transform,background-color,border-color] duration-150 ease-out"
            >
              <span>{tSimple(lang, 'incomeBtn')}</span>
              <ArrowDownLeft className="w-7 h-7 text-pine-text shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => setIsCountOpen(true)}
              className="w-full min-h-[72px] px-5 rounded-2xl bg-pine hover:bg-pine-strong text-on-accent text-[22px] font-bold flex items-center justify-between shadow-btn cursor-pointer active:scale-[0.98] transition-[transform,background-color,border-color] duration-150 ease-out"
            >
              <span>{tSimple(lang, 'countBtn')}</span>
              <Calculator className="w-7 h-7 shrink-0" />
            </button>

            {activeVault && (
              <div className="rounded-3xl border border-line bg-card p-4 sm:p-5 shadow-card">
                <PresetChips
                  vaultId={activeVault.id}
                  account={cashAccount}
                  numberFormat={numberFormat}
                  largeText
                  lang={lang}
                  labels={{
                    title: tSimple(lang, 'presetsTitle'),
                    edit: tSimple(lang, 'editPresets'),
                    addPreset: tSimple(lang, 'addPreset'),
                    presetName: tSimple(lang, 'presetName'),
                    presetAmount: tSimple(lang, 'presetAmount'),
                    save: tSimple(lang, 'save'),
                    cancel: tSimple(lang, 'cancel'),
                  }}
                />
              </div>
            )}

            <TodayEntries
              account={cashAccount}
              numberFormat={numberFormat}
              lang={lang}
            />
          </div>
        )}
      </div>

      {/* Bottom Footer: One-tap Backup & Switch back to full app */}
      <footer className="pt-2 pb-4 flex flex-col items-center gap-4">
        <SimpleBackupButton
          labels={{
            backupNow: tSimple(lang, 'backupNow'),
            backupReady: tSimple(lang, 'backupReady'),
            lastBackupNever: tSimple(lang, 'lastBackupNever'),
            lastBackupToday: tSimple(lang, 'lastBackupToday'),
            formatLastBackupDays: (days) => tSimple(lang, 'lastBackupDays', { days }),
            backupReminderOld: tSimple(lang, 'backupReminderOld'),
          }}
        />
        <div className="flex items-center justify-center gap-3 flex-wrap text-sm">
          <button
            type="button"
            onClick={() => setIsGuideOpen(true)}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-card border border-line text-muted hover:text-ink font-semibold cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            <span>Tips &amp; Guide</span>
          </button>
          <button
            type="button"
            onClick={openWelcomePage}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-card border border-line text-pine-text hover:bg-moss font-semibold cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Welcome Page</span>
          </button>
        </div>
      </footer>

      {isGuideOpen && (
        <Suspense fallback={null}>
          <DailyGuideModal isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} />
        </Suspense>
      )}

      {cashAccount && isCountOpen && (
        <CountCashSheet
          isOpen={isCountOpen}
          onClose={() => setIsCountOpen(false)}
          account={cashAccount}
          labels={{
            title: tSimple(lang, 'countTitle'),
            expectedLabel: tSimple(lang, 'expectedLabel'),
            countedLabel: tSimple(lang, 'countedLabel'),
            spentPrefix: tSimple(lang, 'spentPrefix'),
            correctionPrefix: tSimple(lang, 'correctionPrefix'),
            equalHint: tSimple(lang, 'equalHint'),
            negativeError: tSimple(lang, 'negativeError'),
            saveLabel: tSimple(lang, 'save'),
            cancelLabel: tSimple(lang, 'cancel'),
          }}
        />
      )}

      {cashAccount && quickAddMode && (
        <Suspense fallback={null}>
          <QuickAddModal
            isOpen={Boolean(quickAddMode)}
            onClose={() => setQuickAddMode(null)}
            initialType={quickAddMode}
            initialAccountId={cashAccount.id}
          />
        </Suspense>
      )}
    </div>
  );
};
