import React, { lazy, Suspense, useState } from 'react';
import { useVault } from '../../context/VaultContext';
import { useConfirm } from '../../context/DialogContext';
import { Button } from '../common/Button';
import { StorageDiagnosticsCard } from './StorageDiagnosticsCard';
import { Database, RefreshCw, Sparkles, CheckCircle2 } from 'lucide-react';

const ReconciliationDiffModal = lazy(() =>
  import('../accounts/ReconciliationDiffModal').then((m) => ({
    default: m.ReconciliationDiffModal,
  }))
);

export const SettingsStorageTab: React.FC = () => {
  const { accounts, transactions, peopleLedger, loadDemoData } = useVault();
  const confirm = useConfirm();

  const [isLoadingDemo, setIsLoadingDemo] = useState(false);
  const [demoSuccess, setDemoSuccess] = useState('');
  const [reconcileSuccess, setReconcileSuccess] = useState('');
  const [isReconcileModalOpen, setIsReconcileModalOpen] = useState(false);

  const handleLoadDemo = async () => {
    const ok = await confirm({
      title: 'Load Institutional Demo Data?',
      description:
        'This will populate sample accounts, 4 months of categorized transactions, custodial funds, budgets, and savings goals into your active vault. Your existing custom records will be preserved.',
      confirmText: 'Load Demo Dataset',
      variant: 'warning',
    });
    if (!ok) return;

    setIsLoadingDemo(true);
    setDemoSuccess('');
    try {
      await loadDemoData();
      setDemoSuccess(
        'Realistic Indian demo dataset loaded! (4 accounts, 4 months of transactions, custodial funds, budgets & goals)'
      );
    } catch (err) {
      console.error('Failed to load demo data:', err);
    } finally {
      setIsLoadingDemo(false);
    }
  };

  return (
    <>
      <div className="space-y-6">
        <StorageDiagnosticsCard />

        {/* Ledger Maintenance & Demo Data */}
        <div className="space-y-3">
          <h3 className="font-display font-bold text-xs uppercase tracking-wider text-pine-700 dark:text-pine-400 px-1 flex items-center gap-2">
            <Database className="w-4 h-4 text-pine-600" />
            <span>Ledger Maintenance & Demo Data</span>
          </h3>

          <div className="rounded-2xl border border-line bg-card w-full p-5 sm:p-6 space-y-4 shadow-sm lift">
            <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
              <span className="text-muted">Current Ledger Size</span>
              <span className="font-mono font-bold text-ink num">
                {transactions.length} entries · {accounts.length} accounts · {peopleLedger.length} people records
              </span>
            </div>

            {/* Reconcile Section */}
            <div className="pt-3 border-t border-line/60 space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <div className="font-bold text-xs text-ink flex items-center gap-1.5">
                    <RefreshCw className="w-3.5 h-3.5 text-pine-600 shrink-0" />
                    <span>Reconcile Account Balances</span>
                  </div>
                  <p className="text-sm text-muted leading-relaxed">
                    Recalculates all balances from the complete double-entry transaction ledger and people records, preserving opening balances.
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsReconcileModalOpen(true)}
                  className="self-start sm:self-auto sm:shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5 mr-1.5 text-pine-600 shrink-0" />
                  <span>Reconcile Balances</span>
                </Button>
              </div>
              {reconcileSuccess && (
                <div className="p-2.5 rounded-xl bg-pine-50 dark:bg-pine-950/40 border border-pine-200/60 dark:border-pine-800/40 text-pine-800 dark:text-pine-200 text-xs font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-pine-600 shrink-0" />
                  <span>{reconcileSuccess}</span>
                </div>
              )}
            </div>

            {/* Demo Data Section */}
            <div className="pt-3 border-t border-line/60 space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <div className="font-bold text-xs text-ink flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-pine-600 shrink-0" />
                    <span>Load Realistic Indian Demo Data</span>
                  </div>
                  <p className="text-sm text-muted leading-relaxed">
                    Populates 4 accounts (HDFC, Cash, Paytm, SBI Credit Card), 4 months of transactions, custodial funds, budgets & goals.
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  isLoading={isLoadingDemo}
                  onClick={handleLoadDemo}
                  className="self-start sm:self-auto sm:shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5 mr-1.5 text-pine-600 shrink-0" />
                  <span>Load Demo Data</span>
                </Button>
              </div>
              {demoSuccess && (
                <div className="p-2.5 rounded-xl bg-pine-50 dark:bg-pine-950/40 border border-pine-200/60 dark:border-pine-800/40 text-pine-800 dark:text-pine-200 text-xs font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-pine-600 shrink-0" />
                  <span>{demoSuccess}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Reconciliation Diff Modal */}
      {isReconcileModalOpen && (
        <Suspense fallback={null}>
          <ReconciliationDiffModal
            isOpen={isReconcileModalOpen}
            onClose={() => setIsReconcileModalOpen(false)}
            onReconciled={() => {
              setReconcileSuccess('Account balances reconciled successfully against ledger records!');
              setTimeout(() => setReconcileSuccess(''), 5000);
            }}
          />
        </Suspense>
      )}
    </>
  );
};
