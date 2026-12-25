import React, { lazy, Suspense } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { flushPendingAutoBackup } from './services/autoBackupQueue';
import { PrivacyProvider } from './context/PrivacyContext';
import { DialogProvider } from './context/DialogContext';
import { LensProvider, useLens } from './context/LensContext';
import { VaultProvider } from './context/VaultContext';
import { AppLayout } from './components/layout/AppLayout';
import { LockScreen } from './components/security/LockScreen';
import { UnlockWaitBanner } from './components/security/UnlockWaitBanner';
import { ErrorBoundary } from './ui/ErrorBoundary';
import { ToastProvider } from './ui/Toast';
import { ConfirmSheetProvider } from './ui/ConfirmSheet';

const WelcomeLandingView = lazy(() =>
  import('./components/welcome/WelcomeLandingView').then((m) => ({ default: m.WelcomeLandingView }))
);

// Lazy-load Home views to trim cold-start index.js bundle; idle-prefetched in AppLayout
const DashboardView = lazy(() => import('./views/DashboardView').then((m) => ({ default: m.DashboardView })));
const SimpleHomeView = lazy(() => import('./views/SimpleHomeView').then((m) => ({ default: m.SimpleHomeView })));

const HomeRoute: React.FC = () => {
  const { lens } = useLens();
  return lens === 'simple' ? <SimpleHomeView /> : <DashboardView />;
};

const AccountsView = lazy(() => import('./views/AccountsView').then((m) => ({ default: m.AccountsView })));
const TransactionsView = lazy(() => import('./views/TransactionsView').then((m) => ({ default: m.TransactionsView })));
const PeopleLedgerView = lazy(() => import('./views/PeopleLedgerView').then((m) => ({ default: m.PeopleLedgerView })));
const BudgetsGoalsView = lazy(() => import('./views/BudgetsGoalsView').then((m) => ({ default: m.BudgetsGoalsView })));
const PlansView = lazy(() => import('./views/PlansView').then((m) => ({ default: m.PlansView })));
const AssetsLiabilitiesView = lazy(() => import('./views/AssetsLiabilitiesView').then((m) => ({ default: m.AssetsLiabilitiesView })));
const ReportsView = lazy(() => import('./views/ReportsView').then((m) => ({ default: m.ReportsView })));
const HealthScoreView = lazy(() => import('./views/HealthScoreView').then((m) => ({ default: m.HealthScoreView })));
const ImportView = lazy(() => import('./views/ImportView').then((m) => ({ default: m.ImportView })));
const DocumentsView = lazy(() => import('./views/DocumentsView').then((m) => ({ default: m.DocumentsView })));
const NotesView = lazy(() => import('./views/NotesView').then((m) => ({ default: m.NotesView })));
const FamilyOverviewView = lazy(() => import('./views/FamilyOverviewView').then((m) => ({ default: m.FamilyOverviewView })));
const SettingsView = lazy(() => import('./views/SettingsView').then((m) => ({ default: m.SettingsView })));
const CalculatorsView = lazy(() => import('./views/CalculatorsView').then((m) => ({ default: m.CalculatorsView })));
const SecurityPrivacyView = lazy(() => import('./views/SecurityPrivacyView').then((m) => ({ default: m.SecurityPrivacyView })));
const MonthlyReviewView = lazy(() => import('./views/MonthlyReviewView').then((m) => ({ default: m.MonthlyReviewView })));

const AuthenticatedApp: React.FC = () => {
  const { isUnlocked, isLoading, isWelcomePreviewOpen, closeWelcomePage, allVaults } = useAuth();

  React.useEffect(() => {
    const winSys = (window as unknown as {
      electronAPI?: {
        system?: {
          onPrepareClose?: (cb: () => void) => (() => void) | void;
          notifyCloseReady?: () => void;
        };
      };
    }).electronAPI?.system;
    if (!winSys?.onPrepareClose || !winSys?.notifyCloseReady) return;
    const unsub = winSys.onPrepareClose(() => {
      void flushPendingAutoBackup('close').finally(() => {
        winSys.notifyCloseReady?.();
      });
    });
    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-pine border-t-transparent rounded-full animate-spin" />
          <span className="text-xs text-muted font-mono tracking-wider">
            Opening your private money book…
          </span>
        </div>
      </div>
    );
  }

  if (isWelcomePreviewOpen) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen bg-bg flex items-center justify-center">
            <div className="w-8 h-8 border-4 border-pine border-t-transparent rounded-full animate-spin" />
          </div>
        }
      >
        <WelcomeLandingView
          canGoBackToLock={allVaults.length > 0}
          isUnlockedSession={isUnlocked}
          onBackToLock={closeWelcomePage}
        />
      </Suspense>
    );
  }

  if (!isUnlocked) {
    return (
      <>
        <LockScreen />
        <UnlockWaitBanner />
      </>
    );
  }

  return (
    <VaultProvider>
      <ErrorBoundary>
        <HashRouter>
          <Routes>
            <Route path="/" element={<AppLayout />}>
              <Route index element={<HomeRoute />} />
              <Route path="accounts" element={<AccountsView />} />
              <Route path="transactions" element={<TransactionsView />} />
              <Route path="people" element={<PeopleLedgerView />} />
              <Route path="plans" element={<PlansView />} />
              <Route path="budgets" element={<BudgetsGoalsView />} />
              <Route path="assets" element={<AssetsLiabilitiesView />} />
              <Route path="reports" element={<ReportsView />} />
              <Route path="calculators" element={<CalculatorsView />} />
              <Route path="health-score" element={<HealthScoreView />} />
              <Route path="notes" element={<NotesView />} />
              <Route path="import" element={<ImportView />} />
              <Route path="documents" element={<DocumentsView />} />
              <Route path="family" element={<FamilyOverviewView />} />
              <Route path="settings" element={<SettingsView />} />
              <Route path="security-privacy" element={<SecurityPrivacyView />} />
              <Route path="monthly-review" element={<MonthlyReviewView />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </HashRouter>
      </ErrorBoundary>
    </VaultProvider>
  );
};

export function App() {
  return (
    <ThemeProvider>
      <LensProvider>
        <AuthProvider>
          <PrivacyProvider>
            <DialogProvider>
              <ToastProvider>
                <ConfirmSheetProvider>
                  <AuthenticatedApp />
                </ConfirmSheetProvider>
              </ToastProvider>
            </DialogProvider>
          </PrivacyProvider>
        </AuthProvider>
      </LensProvider>
    </ThemeProvider>
  );
}

export default App;
