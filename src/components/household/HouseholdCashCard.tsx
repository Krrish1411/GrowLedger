import React, { lazy, Suspense, useMemo, useState } from 'react';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { AnimatedNumber } from '../common/AnimatedNumber';

const QuickAddModal = lazy(() =>
  import('../transactions/QuickAddModal').then((m) => ({ default: m.QuickAddModal }))
);
import { CountCashSheet } from './CountCashSheet';
import { CountNudge } from './CountNudge';
import { WeeklyEnvelopeBar } from './WeeklyEnvelopeBar';
import { PresetChips } from './PresetChips';
import { useVault } from '../../context/VaultContext';
import { usePrivacy } from '../../context/PrivacyContext';
import { useToast } from '../../ui/Toast';
import {
  buildHouseholdCashAccountInput,
  findHouseholdCashAccount,
} from '../../domain/householdCash';
import { Banknote, PlusCircle, Calculator, ArrowUpRight } from 'lucide-react';

export const HouseholdCashCard: React.FC = () => {
  const { activeVault, accounts, transactions, addAccount } = useVault();
  const { isPrivacyMode } = usePrivacy();
  const { toast } = useToast();

  const [isCreating, setIsCreating] = useState(false);
  const [isCountOpen, setIsCountOpen] = useState(false);
  const [isAddCashOpen, setIsAddCashOpen] = useState(false);
  const [isLogSpendOpen, setIsLogSpendOpen] = useState(false);

  const baseCurrency = activeVault?.currency || 'INR';
  const numberFormat = activeVault?.numberFormat || 'indian';

  const cashAccount = useMemo(() => findHouseholdCashAccount(accounts), [accounts]);

  const handleSetup = async () => {
    setIsCreating(true);
    try {
      await addAccount(buildHouseholdCashAccountInput(baseCurrency));
      toast({ message: 'Household Cash account ready' });
    } finally {
      setIsCreating(false);
    }
  };

  if (!cashAccount) {
    return (
      <Card className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-pine-soft text-pine-text flex items-center justify-center shrink-0">
            <Banknote className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-ink">
              Household Cash
            </h2>
            <p className="text-sm text-muted">
              Track daily household cash in 10 seconds — just count what is left.
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="primary"
          onClick={handleSetup}
          disabled={isCreating}
          className="min-h-[48px] px-4 shrink-0"
        >
          <PlusCircle className="w-4 h-4 mr-1.5" />
          <span>{isCreating ? 'Setting up…' : 'Set up Household Cash'}</span>
        </Button>
      </Card>
    );
  }

  return (
    <>
      <Card className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-pine-soft text-pine-text flex items-center justify-center shrink-0">
              <Banknote className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-bold uppercase tracking-wider text-muted block">
                Household Cash Box
              </span>
              <h2 className="font-display text-lg font-bold text-ink truncate">
                {cashAccount.name}
              </h2>
            </div>
          </div>

          <div className="num-hero font-mono font-extrabold text-ink tracking-tight min-w-0 max-w-full">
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
        </div>

        {activeVault && (
          <WeeklyEnvelopeBar
            vaultId={activeVault.id}
            account={cashAccount}
            transactions={transactions}
            numberFormat={numberFormat}
          />
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <Button
            type="button"
            variant="secondary"
            onClick={() => setIsAddCashOpen(true)}
            className="min-h-[48px] w-full text-sm font-bold"
          >
            <PlusCircle className="w-4 h-4 mr-1.5 text-pine-text" />
            <span>Add Cash</span>
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => setIsLogSpendOpen(true)}
            className="min-h-[48px] w-full text-sm font-bold"
          >
            <ArrowUpRight className="w-4 h-4 mr-1.5 text-flare-text" />
            <span>Log Spend</span>
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={() => setIsCountOpen(true)}
            className="min-h-[48px] w-full text-sm font-bold"
          >
            <Calculator className="w-4 h-4 mr-1.5" />
            <span>Count Cash</span>
          </Button>
        </div>

        {activeVault && (
          <div className="pt-2 border-t border-line">
            <PresetChips
              vaultId={activeVault.id}
              account={cashAccount}
              numberFormat={numberFormat}
            />
          </div>
        )}
      </Card>

      {activeVault && (
        <div className="mt-3">
          <CountNudge
            vaultId={activeVault.id}
            account={cashAccount}
            transactions={transactions}
            onOpenCount={() => setIsCountOpen(true)}
          />
        </div>
      )}

      {isCountOpen && (
        <CountCashSheet
          isOpen={isCountOpen}
          onClose={() => setIsCountOpen(false)}
          account={cashAccount}
        />
      )}

      {isAddCashOpen && (
        <Suspense fallback={null}>
          <QuickAddModal
            isOpen={isAddCashOpen}
            onClose={() => setIsAddCashOpen(false)}
            initialType="income"
            initialAccountId={cashAccount.id}
          />
        </Suspense>
      )}

      {isLogSpendOpen && (
        <Suspense fallback={null}>
          <QuickAddModal
            isOpen={isLogSpendOpen}
            onClose={() => setIsLogSpendOpen(false)}
            initialType="expense"
            initialAccountId={cashAccount.id}
          />
        </Suspense>
      )}
    </>
  );
};
