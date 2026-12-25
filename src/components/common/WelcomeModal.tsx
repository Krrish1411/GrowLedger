import React, { Suspense, lazy, useState, useEffect, useCallback } from 'react';
import { useVault } from '../../context/VaultContext';
import { buildHouseholdCashAccountInput, findHouseholdCashAccount } from '../../domain/householdCash';
import {
  ShieldCheck,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Plus,
  Search,
  Wallet,
  TrendingUp,
  Users,
  Calculator,
  X,
  CheckCircle2,
  BookOpen,
  Coins,
  FolderArchive,
} from 'lucide-react';

const DailyGuideModal = lazy(() =>
  import('./DailyGuideModal').then((m) => ({
    default: m.DailyGuideModal,
  }))
);

interface WelcomeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const TOTAL_STEPS = 3;

export const WelcomeModal: React.FC<WelcomeModalProps> = ({ isOpen, onClose }) => {
  const { activeVault, accounts, addAccount, loadDemoData } = useVault();
  const [step, setStep] = useState(0);
  const [isLoadingDemo, setIsLoadingDemo] = useState(false);
  const [isSettingUpCash, setIsSettingUpCash] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  const handleDismiss = useCallback(() => {
    try {
      localStorage.setItem('khataghar_welcome_seen', 'true');
      if (activeVault?.id) {
        localStorage.setItem(`growledger_welcome_seen_${activeVault.id}`, 'true');
      }
    } catch {
      // ignore
    }
    onClose();
  }, [activeVault?.id, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    setStep(0);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleDismiss();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, handleDismiss]);

  if (!isOpen) return null;

  const handleSetupHouseholdCash = async () => {
    setIsSettingUpCash(true);
    try {
      if (!findHouseholdCashAccount(accounts)) {
        await addAccount(buildHouseholdCashAccountInput(activeVault?.currency || 'INR'));
      }
      handleDismiss();
    } finally {
      setIsSettingUpCash(false);
    }
  };

  const handleLoadDemo = async () => {
    setIsLoadingDemo(true);
    try {
      await loadDemoData();
      handleDismiss();
    } finally {
      setIsLoadingDemo(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 sm:p-6 bg-black/65 md:backdrop-blur-md anim-fade"
      role="dialog"
      aria-modal="true"
      aria-label="GrowLedger Quick Tour"
    >
      <div className="relative w-full max-w-2xl rounded-3xl bg-card border border-line shadow-2xl overflow-hidden flex flex-col max-h-[90%] anim-pop">
        {/* Top Progress Bar */}
        <div className="h-1.5 w-full bg-card2">
          <div
            className="h-full bg-pine transition-all duration-300 ease-out"
            style={{ width: `${((step + 1) / TOTAL_STEPS) * 100}%` }}
          />
        </div>

        {/* Header */}
        <div className="px-6 pt-5 pb-4 border-b border-line flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-pine-soft border border-pine/20 grid place-items-center text-pine-text shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display font-black text-lg sm:text-xl text-ink tracking-tight">
                  GrowLedger Quick Tour
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-card2 border border-line text-xs font-mono font-bold text-muted">
                  {step + 1}/{TOTAL_STEPS}
                </span>
              </div>
              <p className="text-sm text-muted">
                Count it. Grow it. — Built for everyday family clarity
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDismiss}
              className="px-3 py-1.5 rounded-xl text-xs font-bold text-muted hover:text-ink hover:bg-card2 transition-colors cursor-pointer"
            >
              Skip Tour
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              className="p-1.5 rounded-xl text-muted hover:text-ink hover:bg-card2 transition-colors cursor-pointer"
              aria-label="Skip and close tour"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Step Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {step === 0 && (
            <div className="space-y-4 anim-fade-up">
              <div>
                <h3 className="font-display font-extrabold text-lg text-ink">
                  1. One Private Book for Home Cash, Banks &amp; Udhar
                </h3>
                <p className="text-sm text-muted mt-1 leading-relaxed">
                  Everything lives encrypted right on your device — zero servers, zero ads, and zero bank SMS access. Track pocket cash, bank accounts, SIPs, and money shared with family cleanly.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-2xl border border-line bg-card2 space-y-1.5 hover:-translate-y-0.5 transition-transform">
                  <div className="w-8 h-8 rounded-xl bg-pine-soft text-pine-text grid place-items-center">
                    <Wallet className="w-4 h-4" />
                  </div>
                  <div className="text-sm font-bold text-ink">Home Cash &amp; Banks</div>
                  <p className="text-xs text-muted leading-relaxed">
                    Count your household cash box in one tap or track bank cards and UPI wallets.
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl border border-line bg-card2 space-y-1.5 hover:-translate-y-0.5 transition-transform">
                  <div className="w-8 h-8 rounded-xl bg-pine-soft text-pine-text grid place-items-center">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                  <div className="text-sm font-bold text-ink">Savings &amp; Loans</div>
                  <p className="text-xs text-muted leading-relaxed">
                    Separate real spending from investments, gold, EPF, and loan repayments.
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl border border-line bg-card2 space-y-1.5 hover:-translate-y-0.5 transition-transform">
                  <div className="w-8 h-8 rounded-xl bg-pine-soft text-pine-text grid place-items-center">
                    <Users className="w-4 h-4" />
                  </div>
                  <div className="text-sm font-bold text-ink">People &amp; Money Held</div>
                  <p className="text-xs text-muted leading-relaxed">
                    Keep clear records of money lent, borrowed, or held safely for someone else.
                  </p>
                </div>
              </div>
              <div className="pt-1 flex justify-center">
                <button
                  type="button"
                  onClick={() => setIsGuideOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-line bg-card2 hover:bg-moss text-xs font-bold text-pine-text cursor-pointer transition-colors"
                >
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span>Open Daily Life Guide (EN • हिं • ગુજ)</span>
                </button>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4 anim-fade-up">
              <div>
                <h3 className="font-display font-extrabold text-lg text-ink">
                  2. Everyday Tools Built Right In
                </h3>
                <p className="text-sm text-muted mt-1 leading-relaxed">
                  No accounting jargon required — add expenses in seconds, tally receipts on a full desk calculator, and keep safe backups automatically.
                </p>
              </div>

              <div className="space-y-3">
                <div className="flex items-start gap-3 p-3.5 rounded-2xl border border-line bg-card2">
                  <span className="w-9 h-9 rounded-xl bg-pine text-on-accent grid place-items-center shrink-0">
                    <Plus className="w-5 h-5" />
                  </span>
                  <div>
                    <div className="text-sm font-bold text-ink">2-Tap Quick Add &amp; Last Account Memory</div>
                    <p className="text-sm text-muted mt-0.5">
                      Remembers your last used account automatically. Type math like{' '}
                      <code className="font-mono font-bold text-ink">450+120</code> directly in Amount and tap Save.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 rounded-2xl border border-line bg-card2">
                  <span className="w-9 h-9 rounded-xl bg-pine-soft text-pine-text border border-pine/20 grid place-items-center shrink-0">
                    <Calculator className="w-4 h-4" />
                  </span>
                  <div>
                    <div className="text-sm font-bold text-ink">12-Digit Calculator &amp; Tap-to-Copy</div>
                    <p className="text-sm text-muted mt-0.5">
                      Includes <code className="font-mono font-bold text-ink">M+ / M- / GT / MU</code> and full{' '}
                      <code className="font-mono font-bold text-ink">Check &amp; Correct</code>. Tap any total or history line to copy it.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 rounded-2xl border border-line bg-card2">
                  <span className="w-9 h-9 rounded-xl bg-pine-soft text-pine-text border border-pine/20 grid place-items-center shrink-0">
                    <FolderArchive className="w-4 h-4" />
                  </span>
                  <div>
                    <div className="text-sm font-bold text-ink">Safe Auto-Backups + Jump Anywhere (Ctrl+K)</div>
                    <p className="text-sm text-muted mt-0.5">
                      Encrypted <code className="font-mono font-bold text-ink">.growledger</code> backups keep your history safe (with automatic cleanup on Desktop/Android), plus press{' '}
                      <Search className="w-3 h-3 inline text-pine-text" /> anytime to jump pages.
                    </p>
                  </div>
                </div>
              </div>
              <div className="pt-1 flex justify-center">
                <button
                  type="button"
                  onClick={() => setIsGuideOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-line bg-card2 hover:bg-moss text-xs font-bold text-pine-text cursor-pointer transition-colors"
                >
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span>Open Daily Life Guide (EN • हिं • ગુજ)</span>
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4 anim-fade-up">
              <div>
                <h3 className="font-display font-extrabold text-lg text-ink">
                  3. Choose How You Want to Begin
                </h3>
                <p className="text-sm text-muted mt-1 leading-relaxed">
                  You can switch between Simple Mode and Pro Mode anytime in the sidebar, and customize your favorite accent color in Settings.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={handleSetupHouseholdCash}
                  disabled={isSettingUpCash}
                  className="p-4 rounded-2xl border-2 border-pine-600 bg-pine-soft/45 hover:bg-pine-soft/75 text-left space-y-1.5 transition-all cursor-pointer disabled:opacity-60"
                >
                  <div className="flex items-center gap-2 text-sm font-extrabold text-pine-text">
                    <Coins className="w-4 h-4 shrink-0" />
                    <span>{isSettingUpCash ? 'Setting Up…' : 'Set up Household Cash & Start'}</span>
                  </div>
                  <p className="text-xs text-muted leading-relaxed">
                    Creates your Ghar ka Cash box right away so you can count cash and log daily spends.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={handleDismiss}
                  className="p-4 rounded-2xl border border-line bg-card2 hover:border-pine/50 text-left space-y-1.5 transition-all cursor-pointer"
                >
                  <div className="flex items-center gap-2 text-sm font-extrabold text-ink">
                    <CheckCircle2 className="w-4 h-4 text-pine-text shrink-0" />
                    <span>Start Fresh Vault</span>
                  </div>
                  <p className="text-xs text-muted leading-relaxed">
                    Open a clean dashboard and add your own bank accounts, cards, or cash manually.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={handleLoadDemo}
                  disabled={isLoadingDemo}
                  className="p-4 rounded-2xl border border-line bg-card2 hover:border-pine/50 text-left space-y-1.5 transition-all cursor-pointer disabled:opacity-60"
                >
                  <div className="flex items-center gap-2 text-sm font-extrabold text-ink">
                    <Sparkles className="w-4 h-4 text-pine-text shrink-0" />
                    <span>{isLoadingDemo ? 'Loading Demo…' : 'Load Sample Demo Data'}</span>
                  </div>
                  <p className="text-xs text-muted leading-relaxed">
                    Fill 12 months of sample accounts, SIPs, assets, and udhar to test every screen first.
                  </p>
                </button>
              </div>
              <div className="pt-1 flex justify-center">
                <button
                  type="button"
                  onClick={() => setIsGuideOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-line bg-card2 hover:bg-moss text-xs font-bold text-pine-text cursor-pointer transition-colors"
                >
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span>Open Daily Life Guide (EN • हिं • ગુજ)</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        <div className="px-6 py-4 border-t border-line bg-card flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            {[0, 1, 2].map((i) => (
              <button
                key={i}
                type="button"
                onClick={() => setStep(i)}
                aria-label={`Step ${i + 1}`}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  step === i ? 'w-6 bg-pine' : 'w-2 bg-line hover:bg-muted'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="px-4 py-2 rounded-xl border border-line bg-card2 hover:bg-moss text-xs font-bold text-ink flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            )}

            {step < TOTAL_STEPS - 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="px-5 py-2 rounded-xl bg-pine hover:bg-pine-strong text-on-accent text-xs font-bold shadow-sm flex items-center gap-1.5 cursor-pointer"
              >
                <span>Next</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleDismiss}
                className="px-5 py-2 rounded-xl bg-pine hover:bg-pine-strong text-on-accent text-xs font-bold shadow-sm flex items-center gap-1.5 cursor-pointer"
              >
                <span>Go to Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
      {isGuideOpen && (
        <Suspense fallback={null}>
          <DailyGuideModal isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} />
        </Suspense>
      )}
    </div>
  );
};
