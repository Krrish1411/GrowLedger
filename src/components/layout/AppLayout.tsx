import React, { lazy, Suspense, useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useLocation, useOutlet } from 'react-router-dom';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { BottomNav } from './BottomNav';
import { PageSkeleton } from '../../ui/Skeleton';
import { PrivacyAuthModal } from '../security/PrivacyAuthModal';
import { WelcomeModal } from '../common/WelcomeModal';

const QuickAddModal = lazy(() =>
  import('../transactions/QuickAddModal').then((m) => ({ default: m.QuickAddModal }))
);
import { OnboardingModal } from '../security/OnboardingModal';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { SupportCoffeeModal } from '../common/SupportCoffeeModal';
import { UpdateModal } from '../common/UpdateModal';
import { NoticeModal } from '../common/NoticeModal';
import { VaultRecoveryModal } from '../security/VaultRecoveryModal';
import {
  checkDailyUpdate,
  fetchPendingRemoteNotices,
  fetchMilestoneRemoteNotices,
  dismissRemoteNotice,
  markMilestoneNoticeShown,
} from '../../services/updater';
import { APP_VERSION, AppVersionInfo, RemoteNoticeInfo } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useVault } from '../../context/VaultContext';
import { usePrivacy } from '../../context/PrivacyContext';
import { useLens } from '../../context/LensContext';
import { useTheme } from '../../context/ThemeContext';
import {
  WALLPAPER_PRESETS,
  getWallpaperIntensityOpacity,
} from '../../utils/wallpaperPresets';
import { Sparkles, ArrowRight, Keyboard, Heart, X as CloseIcon, Plus, Search } from 'lucide-react';
import { getEffectiveShortcuts, APP_SHORTCUTS, formatKeyDisplay } from '../../services/shortcuts';
import type { TransactionEntryMode } from '../transactions/QuickAddModal';
import { initHardwareBackButton, configureStatusBar } from '../../utils/native';
import { CommandPalette } from '../../ui/CommandPalette';
import { downloadFile, exportVaultEncryptedWithKey } from '../../services/backup';
import { getStoredAutoBackupLimit } from '../../domain/accountLifecycle';
import { isTouchOrMobileViewport } from '../../utils/runtime';
import { formatDateISO } from '../../utils/dates';
import { scrollToPageTop, saveRouteScrollPosition, consumeRouteScrollPosition } from '../../utils/scrollLock';
import { stageEncryptedAutoBackup, flushPendingAutoBackup } from '../../services/autoBackupQueue';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import {
  consumePendingShortcut,
  SHORTCUT_EVENT_NAME,
} from '../../utils/shortcutsDeepLink';

export const AUTO_BACKUP_CLOSE_KEY = 'growledger_auto_backup_on_close';

export const AppLayout: React.FC = () => {
  const { activeVault, sessionKey, exitDemoVault } = useAuth();
  const {
    accounts,
    transactions,
    categories,
    peopleLedger,
    budgets,
    goals,
    assets,
    liabilities,
    documents,
    documentFolders,
    plannedExpenses,
    splitGroups,
    notes,
    folders,
    householdPrefs,
    getAllDocPayloads,
  } = useVault();
  const { togglePrivacy, setPrivacyMode } = usePrivacy();
  const { isSimple, setLens } = useLens();
  const { effectiveTheme, wallpaper, highContrast } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const currentOutlet = useOutlet();
  const isTouchMobile = isTouchOrMobileViewport();

  // Stagger lazy route chunk preloads during idle time so Sidebar navigation feels instant without blocking main thread
  useEffect(() => {
    let cancelled = false;
    const timers: number[] = [];
    const ricIds: number[] = [];
    const win = window as unknown as {
      requestIdleCallback?: (cb: () => void) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    const scheduleStep = (delayMs: number, loader: () => void) => {
      const t = window.setTimeout(() => {
        if (cancelled) return;
        if (typeof win.requestIdleCallback === 'function') {
          ricIds.push(
            win.requestIdleCallback(() => {
              if (!cancelled) loader();
            })
          );
        } else {
          loader();
        }
      }, delayMs);
      timers.push(t);
    };

    scheduleStep(120, () => {
      void import('../../views/SettingsView');
      void import('../../views/TransactionsView');
      void import('../../views/AccountsView');
      void import('../../views/PeopleLedgerView');
    });
    scheduleStep(550, () => {
      void import('../../views/BudgetsGoalsView');
      void import('../../views/PlansView');
      void import('../../views/ReportsView');
      void import('../../views/AssetsLiabilitiesView');
    });
    scheduleStep(1100, () => {
      void import('../../views/CalculatorsView');
      void import('../../views/HealthScoreView');
      void import('../../views/NotesView');
      void import('../../views/ImportView');
      void import('../../views/DocumentsView');
      void import('../../views/FamilyOverviewView');
    });

    return () => {
      cancelled = true;
      timers.forEach((t) => window.clearTimeout(t));
      ricIds.forEach((id) => win.cancelIdleCallback?.(id));
    };
  }, []);

  // Idle-preload home view & QuickAddModal chunks so navigation and + open instantaneously
  useEffect(() => {
    const preload = () => {
      void import('../../views/DashboardView');
      void import('../../views/SimpleHomeView');
      void import('../transactions/QuickAddModal');
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(preload, { timeout: 1500 });
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(preload, 1000);
    return () => window.clearTimeout(timer);
  }, []);
  // Simple Mode hides sidebar/header/bottom nav and lives strictly at '/' (SimpleHomeView)
  useEffect(() => {
    if (isSimple && location.pathname !== '/') {
      navigate('/', { replace: true });
    }
  }, [isSimple, location.pathname, navigate]);

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [quickAddType, setQuickAddType] = useState<TransactionEntryMode>('expense');

  // Consume any queued Android home-screen shortcut once vault is unlocked
  useEffect(() => {
    const applyQueuedShortcut = () => {
      const action = consumePendingShortcut();
      if (!action) return;
      if (action === 'privacy') {
        setPrivacyMode(true);
      } else if (action === 'expense') {
        setQuickAddType('expense');
        setIsQuickAddOpen(true);
      } else if (action === 'income') {
        setQuickAddType('income');
        setIsQuickAddOpen(true);
      } else if (action === 'people') {
        if (isSimple) {
          setLens('essentials');
        }
        navigate('/people');
      }
    };

    applyQueuedShortcut();
    window.addEventListener(SHORTCUT_EVENT_NAME, applyQueuedShortcut);
    return () => {
      window.removeEventListener(SHORTCUT_EVENT_NAME, applyQueuedShortcut);
    };
  }, [isSimple, navigate, setLens, setPrivacyMode]);

  const isFitScreenView = location.pathname === '/notes' || location.pathname === '/documents';
  const hideMainDesktopSidebar = isSimple || isFitScreenView;
  const isDemoMode = Boolean(activeVault?.isDemo);

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('growledger_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const toggleSidebarCollapsed = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('growledger_sidebar_collapsed', String(next));
      } catch {
        // ignore storage error
      }
      return next;
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'b') return;
      const el = e.target as HTMLElement | null;
      if (
        el &&
        (el.tagName === 'INPUT' ||
          el.tagName === 'TEXTAREA' ||
          el.tagName === 'SELECT' ||
          el.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      toggleSidebarCollapsed();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Restore saved scroll position (e.g. after returning from Welcome/Lock) or reset to top on route switch
  useEffect(() => {
    if (isFitScreenView) return;
    const savedY = consumeRouteScrollPosition(location.pathname);
    if (savedY !== null) {
      const raf = window.requestAnimationFrame(() => {
        window.scrollTo({ top: savedY, left: 0, behavior: 'auto' });
      });
      const timer = window.setTimeout(() => {
        window.scrollTo({ top: savedY, left: 0, behavior: 'auto' });
      }, 120);
      return () => {
        window.cancelAnimationFrame(raf);
        window.clearTimeout(timer);
      };
    }
    scrollToPageTop('auto');
  }, [location.pathname, isFitScreenView]);

  useEffect(() => {
    if (isFitScreenView) return;
    let timer: number | null = null;
    const onScroll = () => {
      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        saveRouteScrollPosition(location.pathname);
      }, 150);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (timer !== null) window.clearTimeout(timer);
    };
  }, [location.pathname, isFitScreenView]);

  const [isNewVaultOpen, setIsNewVaultOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isWelcomeOpen, setIsWelcomeOpen] = useState(false);

  const activeVaultId = activeVault?.id;

  // Show 3-step quick tour once per newly created (non-demo) vault
  useEffect(() => {
    if (!activeVaultId || isDemoMode) {
      setIsWelcomeOpen(false);
      return;
    }
    try {
      const seenKey = `growledger_welcome_seen_${activeVaultId}`;
      if (!localStorage.getItem(seenKey)) {
        setIsWelcomeOpen(true);
      }
    } catch {
      // ignore
    }
  }, [activeVaultId, isDemoMode]);
  const [isSupportModalOpen, setIsSupportModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [autoUpdateData, setAutoUpdateData] = useState<AppVersionInfo | null>(null);
  const [isAutoUpdateOpen, setIsAutoUpdateOpen] = useState(false);
  const [remoteNotices, setRemoteNotices] = useState<RemoteNoticeInfo[]>([]);

  // Daily Background Update Check & First-Open Remote Notice Check (silent, privacy-preserving)
  useEffect(() => {
    checkDailyUpdate(APP_VERSION)
      .then((info) => {
        if (info) {
          setAutoUpdateData(info);
          setIsAutoUpdateOpen(true);
        }
      })
      .catch(() => {});

    fetchPendingRemoteNotices(APP_VERSION)
      .then((notices) => {
        if (notices.length > 0) setRemoteNotices(notices);
      })
      .catch(() => {});
  }, []);

  // Ensure Developer Notice shows cleanly on first Demo open AND first Real Vault creation
  useEffect(() => {
    if (!activeVaultId) return;
    const context = isDemoMode ? 'demo' : 'real_vault';
    fetchMilestoneRemoteNotices(context, APP_VERSION)
      .then((notices) => {
        if (notices.length === 0) return;
        setRemoteNotices((prev) => {
          const seen = new Set(prev.map((n) => n.id));
          const additions = notices.filter((n) => !seen.has(n.id));
          return additions.length > 0 ? [...prev, ...additions] : prev;
        });
      })
      .catch(() => {});
  }, [activeVaultId, isDemoMode]);

  const encryptedBackupRef = useRef<{ filename: string; ciphertextJson: string; stateSig: string } | null>(null);
  const lastSavedAndroidBackupSigRef = useRef<string | null>(null);

  // Auto-Backup on Close/Lock/Background (Electron & Capacitor Android only; never auto-download in Web browsers)
  useEffect(() => {
    const isElectronEnv = Boolean(
      typeof window !== 'undefined' &&
        (
          window as unknown as {
            electronAPI?: { system?: { saveAutoBackup?: unknown } };
          }
        ).electronAPI?.system?.saveAutoBackup
    );
    const isNativeAutoBackupEnv = isElectronEnv || Capacitor.isNativePlatform();
    if (!isNativeAutoBackupEnv || isDemoMode) {
      encryptedBackupRef.current = null;
      stageEncryptedAutoBackup(null);
      return;
    }
    if (!activeVault || !sessionKey) {
      encryptedBackupRef.current = null;
      return;
    }
    const isEnabled = localStorage.getItem(AUTO_BACKUP_CLOSE_KEY) !== 'false';
    if (!isEnabled) {
      encryptedBackupRef.current = null;
      stageEncryptedAutoBackup(null);
      return;
    }

    let cancelled = false;
    const buildPreparedBackup = async (): Promise<{
      filename: string;
      ciphertextJson: string;
      stateSig: string;
    }> => {
      const dateStr = formatDateISO(new Date());
      const safeVaultName = (activeVault.name || 'GrowLedger').replace(/[^a-zA-Z0-9_-]/g, '_');
      const filename = `GrowLedger-AutoBackup-${safeVaultName}-${dateStr}.growledger`;
      const docPayloads = await getAllDocPayloads();
      const snapshotPayload = {
        accounts,
        transactions,
        categories,
        peopleLedger,
        budgets,
        goals,
        assets,
        liabilities,
        documents,
        documentFolders,
        plannedExpenses,
        splitGroups,
        notes,
        folders,
        householdPrefs,
        docPayloads,
      };
      const stateSig = `${activeVault.id}|${dateStr}|${JSON.stringify(snapshotPayload).length}|${accounts.map((a) => a.balance).join(',')}|${transactions.length}|${transactions[0]?.updatedAt || ''}|${transactions[transactions.length - 1]?.updatedAt || ''}|${peopleLedger.length}|${documents.length}|${docPayloads.length}|${notes.length}`;

      if (encryptedBackupRef.current && encryptedBackupRef.current.stateSig === stateSig) {
        return encryptedBackupRef.current;
      }
      const ciphertextJson = await exportVaultEncryptedWithKey(
        activeVault,
        snapshotPayload,
        sessionKey
      );
      const prepared = { filename, ciphertextJson, stateSig };
      if (!cancelled) {
        encryptedBackupRef.current = prepared;
        stageEncryptedAutoBackup(prepared);
      }
      return prepared;
    };

    const timer = window.setTimeout(() => {
      void buildPreparedBackup().catch(() => {});
    }, 800);

    const flushElectronBackup = async () => {
      try {
        if (localStorage.getItem(AUTO_BACKUP_CLOSE_KEY) === 'false') return;
        const win = window as unknown as {
          electronAPI?: {
            system?: {
              saveAutoBackup?: (name: string, data: string, maxBackups?: number) => Promise<unknown>;
            };
          };
        };
        if (!win.electronAPI?.system?.saveAutoBackup) return;
        const prepared = encryptedBackupRef.current || (await buildPreparedBackup());
        const maxBackups = getStoredAutoBackupLimit();
        await win.electronAPI.system.saveAutoBackup(
          prepared.filename,
          prepared.ciphertextJson,
          maxBackups
        );
      } catch {
        // ignore backup errors on close
      }
    };

    const winSys = (window as unknown as {
      electronAPI?: {
        system?: {
          saveAutoBackup?: (name: string, data: string, maxBackups?: number) => Promise<unknown>;
          onPrepareClose?: (cb: () => void) => () => void;
          notifyCloseReady?: () => void;
        };
      };
    }).electronAPI?.system;

    const handleBeforeUnload = () => {
      void flushPendingAutoBackup('close');
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    let capListener: { remove: () => Promise<void> } | null = null;
    if (Capacitor.isNativePlatform()) {
      CapApp.addListener('appStateChange', ({ isActive }) => {
        if (!isActive && localStorage.getItem(AUTO_BACKUP_CLOSE_KEY) !== 'false') {
          void (async () => {
            try {
              if (!encryptedBackupRef.current) {
                await buildPreparedBackup();
              }
              await flushPendingAutoBackup('background');
            } catch {
              // ignore
            }
          })();
        }
      })
        .then((handle) => {
          capListener = handle;
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (capListener) {
        void capListener.remove();
      }
    };
  }, [
    activeVault,
    sessionKey,
    isDemoMode,
    accounts,
    transactions,
    categories,
    peopleLedger,
    budgets,
    goals,
    assets,
    liabilities,
    documents,
    documentFolders,
    plannedExpenses,
    splitGroups,
    notes,
    folders,
    householdPrefs,
    getAllDocPayloads,
  ]);

  const effectiveShortcuts = useMemo(
    () => getEffectiveShortcuts(activeVault?.customShortcuts),
    [activeVault?.customShortcuts]
  );

  // Global Keyboard Shortcuts (active across whole app)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
        return;
      }
      const activeTag = (document.activeElement?.tagName || '').toLowerCase();
      const isEditable =
        activeTag === 'input' ||
        activeTag === 'textarea' ||
        activeTag === 'select' ||
        (document.activeElement as HTMLElement)?.isContentEditable;

      if (isEditable) return;

      // Only Basic Calculator tab owns all keyboard keys; SIP/Loan/etc. keep app shortcuts active
      if (location.pathname === '/calculators' && document.body.dataset.basicCalcActive === 'true') return;

      const key = e.key.toLowerCase();

      if (key === effectiveShortcuts.new_expense) {
        e.preventDefault();
        setQuickAddType('expense');
        setIsQuickAddOpen(true);
      } else if (key === effectiveShortcuts.new_income) {
        e.preventDefault();
        setQuickAddType('income');
        setIsQuickAddOpen(true);
      } else if (key === effectiveShortcuts.new_transfer) {
        e.preventDefault();
        setQuickAddType('transfer');
        setIsQuickAddOpen(true);
      } else if (key === effectiveShortcuts.new_invest) {
        e.preventDefault();
        setQuickAddType('invest');
        setIsQuickAddOpen(true);
      } else if (key === effectiveShortcuts.new_debt) {
        e.preventDefault();
        setQuickAddType('debt_payment');
        setIsQuickAddOpen(true);
      } else if (key === effectiveShortcuts.new_people) {
        e.preventDefault();
        setQuickAddType('people');
        setIsQuickAddOpen(true);
      } else if (key === effectiveShortcuts.toggle_privacy) {
        e.preventDefault();
        togglePrivacy();
      } else if (key === effectiveShortcuts.help) {
        e.preventDefault();
        setIsShortcutsOpen((prev) => !prev);
      } else if (key === effectiveShortcuts.nav_dashboard) {
        e.preventDefault();
        navigate('/');
      } else if (key === effectiveShortcuts.nav_transactions) {
        e.preventDefault();
        navigate('/transactions');
      } else if (key === effectiveShortcuts.nav_accounts) {
        e.preventDefault();
        navigate('/accounts');
      } else if (key === effectiveShortcuts.nav_assets) {
        e.preventDefault();
        navigate('/assets');
      } else if (key === effectiveShortcuts.nav_people) {
        e.preventDefault();
        navigate('/people');
      } else if (key === effectiveShortcuts.nav_budgets) {
        e.preventDefault();
        navigate('/budgets');
      } else if (key === effectiveShortcuts.nav_reports) {
        e.preventDefault();
        navigate('/reports');
      } else if (key === effectiveShortcuts.nav_import) {
        e.preventDefault();
        navigate('/import');
      } else if (key === effectiveShortcuts.nav_settings) {
        e.preventDefault();
        navigate('/settings');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [effectiveShortcuts, togglePrivacy, navigate, location.pathname]);

  // Auto-dismiss toast message after 5.5s
  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 5500);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  // Sync Android Status Bar with theme (only when theme changes, not on every route navigation)
  useEffect(() => {
    void configureStatusBar(effectiveTheme === 'dark');
  }, [effectiveTheme]);

  // Android Hardware Back Button listener
  useEffect(() => {
    const unsub = initHardwareBackButton(() => {
      if (isQuickAddOpen) {
        setIsQuickAddOpen(false);
        return true;
      }
      if (isShortcutsOpen) {
        setIsShortcutsOpen(false);
        return true;
      }
      if (isSupportModalOpen) {
        setIsSupportModalOpen(false);
        return true;
      }
      if (isNewVaultOpen) {
        setIsNewVaultOpen(false);
        return true;
      }
      if (isWelcomeOpen) {
        setIsWelcomeOpen(false);
        return true;
      }
      if (isMobileMenuOpen) {
        setIsMobileMenuOpen(false);
        return true;
      }
      return false;
    });

    return () => unsub();
  }, [
    isQuickAddOpen,
    isShortcutsOpen,
    isSupportModalOpen,
    isNewVaultOpen,
    isWelcomeOpen,
    isMobileMenuOpen,
  ]);

  // Milestone & Appreciation Support Modal Trigger
  // Triggers once user reaches 10+ entries, then every 7 days (1 week)
  useEffect(() => {
    if (!activeVault || isDemoMode) return;

    try {
      // If user permanently opted out in Settings or Modal, do nothing
      const isOptedOut = localStorage.getItem('khata_coffee_opt_out') === 'true';
      if (isOptedOut) return;

      // Must have recorded at least 10 entries
      const totalEntries = transactions.length;
      if (totalEntries < 10) return;

      // Don't interrupt onboarding / initial tour
      const welcomeSeen =
        localStorage.getItem(`growledger_welcome_seen_${activeVault.id}`) === 'true' ||
        localStorage.getItem('khataghar_welcome_seen') === 'true';
      if (!welcomeSeen || isWelcomeOpen) return;

      const lastPromptTsStr = localStorage.getItem('khata_coffee_last_prompt_ts');
      const now = Date.now();
      const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

      if (!lastPromptTsStr) {
        // Milestone reached: First prompt after 10+ entries!
        const timer = setTimeout(() => {
          setIsSupportModalOpen(true);
        }, 2500);
        return () => clearTimeout(timer);
      } else {
        const lastPromptTs = Number(lastPromptTsStr);
        if (now - lastPromptTs >= ONE_WEEK_MS) {
          const timer = setTimeout(() => {
            setIsSupportModalOpen(true);
          }, 2500);
          return () => clearTimeout(timer);
        }
      }
    } catch {
      // ignore localStorage errors
    }
  }, [transactions.length, activeVault, isDemoMode, isWelcomeOpen]);

  const handleSnoozeSupport = () => {
    try {
      localStorage.setItem('khata_coffee_last_prompt_ts', String(Date.now()));
    } catch {}
    setIsSupportModalOpen(false);
    setToastMessage(
      'No worries! GrowLedger is and will always remain 100% free, private, and offline forever.'
    );
  };

  const handleOptOutSupport = () => {
    try {
      localStorage.setItem('khata_coffee_opt_out', 'true');
      localStorage.setItem('khata_coffee_last_prompt_ts', String(Date.now()));
    } catch {}
    setIsSupportModalOpen(false);
    setToastMessage(
      'Support reminders disabled. GrowLedger stays 100% free, private, and offline forever.'
    );
  };

  const handleBuyCoffeeSupport = () => {
    try {
      localStorage.setItem('khata_coffee_last_prompt_ts', String(Date.now()));
    } catch {}
    setIsSupportModalOpen(false);
    window.open('https://buymeacoffee.com/Krrish1411', '_blank', 'noopener,noreferrer');
    setToastMessage(
      'Thank you deeply for supporting sovereign, independent software! ❤️'
    );
  };

  const activePresetMeta =
    wallpaper.preset !== 'solid' && wallpaper.preset !== 'custom'
      ? WALLPAPER_PRESETS.find((p) => p.id === wallpaper.preset)
      : undefined;
  const showWallpaper = !highContrast && (wallpaper.preset !== 'solid' || wallpaper.grain);
  const wallpaperOpacity = getWallpaperIntensityOpacity(wallpaper.intensity);
  const customScrimAlpha =
    wallpaper.intensity === 'rich' ? 0.56 : wallpaper.intensity === 'balanced' ? 0.72 : 0.84;

  return (
    <div
      data-sidebar-collapsed={isSidebarCollapsed ? 'true' : 'false'}
      className={
        isFitScreenView
          ? 'group/shell relative h-screen h-[100dvh] overflow-hidden flex bg-ground text-ink transition-colors'
          : 'group/shell relative min-h-screen flex bg-ground text-ink transition-colors overflow-x-clip'
      }
    >
      {showWallpaper && (
        <>
          {wallpaper.preset === 'custom' && wallpaper.customDataUrl ? (
            <>
              <div
                aria-hidden="true"
                className="gl-wallpaper-layer bg-cover bg-center bg-no-repeat"
                style={{ backgroundImage: `url("${wallpaper.customDataUrl}")` }}
              />
              <div
                aria-hidden="true"
                className="gl-wallpaper-scrim"
                style={{
                  backgroundColor:
                    effectiveTheme === 'dark'
                      ? `rgba(10, 15, 12, ${customScrimAlpha})`
                      : `rgba(248, 250, 249, ${customScrimAlpha})`,
                }}
              />
            </>
          ) : activePresetMeta ? (
            <div
              aria-hidden="true"
              className="gl-wallpaper-layer"
              style={{
                backgroundImage:
                  effectiveTheme === 'dark'
                    ? activePresetMeta.darkBgCss
                    : activePresetMeta.lightBgCss,
                opacity: wallpaperOpacity,
              }}
            />
          ) : null}
          {wallpaper.grain && <div aria-hidden="true" className="gl-wallpaper-grain" />}
        </>
      )}

      {/* Desktop Fixed Sidebar + Mobile Drawer */}
      {!isSimple && (
        <Sidebar
          isMobileOpen={isMobileMenuOpen}
          onCloseMobile={() => setIsMobileMenuOpen(false)}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={toggleSidebarCollapsed}
          hideOnDesktop={isFitScreenView}
        />
      )}

      {/* Main Content Column (Native document scroll keeps fixed Sidebar & sticky Header rock-solid) */}
      <div
        className={`relative z-10 flex-1 flex flex-col min-w-0 ${
          !hideMainDesktopSidebar
            ? isSidebarCollapsed
              ? 'md:pl-[72px] transition-[padding] duration-200 ease-out'
              : 'md:pl-64 transition-[padding] duration-200 ease-out'
            : ''
        } ${
          isFitScreenView
            ? 'h-screen h-[100dvh] overflow-hidden pb-0'
            : isSimple
            ? 'pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]'
            : 'pb-[calc(6rem+env(safe-area-inset-bottom,0px))] md:pb-8'
        }`}
      >
        {/* Solid Mobile Status-Bar Safe-Area Shield (prevents routine scroll from bleeding into Android notification bar) */}
        <div
          aria-hidden="true"
          className="md:hidden fixed top-0 inset-x-0 h-[env(safe-area-inset-top,0px)] bg-moss z-[45] pointer-events-none"
        />

        {!isSimple && (
          <Header
            className={isFitScreenView ? 'md:hidden' : ''}
            onOpenQuickAdd={() => setIsQuickAddOpen(true)}
            onToggleMobileMenu={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            onOpenWelcome={() => setIsWelcomeOpen(true)}
            onOpenSearch={() => setIsSearchOpen(true)}
            hasTopBanner={false}
          />
        )}

        <main
          onPointerMove={(e) => {
            if (e.pointerType !== 'mouse') return;
            const target = (e.target as HTMLElement | null)?.closest<HTMLElement>(
              '.gl-spotlight-card, .bg-card:not([data-modal-panel="true"]):not([data-no-spotlight="true"])'
            );
            if (!target) return;
            const rect = target.getBoundingClientRect();
            target.style.setProperty('--mx', `${e.clientX - rect.left}px`);
            target.style.setProperty('--my', `${e.clientY - rect.top}px`);
          }}
          className={`flex-1 w-full min-w-0 min-h-0 ${
            isFitScreenView
              ? 'px-2 py-2 md:p-0 flex flex-col overflow-hidden'
              : 'px-3 sm:px-6 lg:px-8 py-5'
          }`}
        >
          {isDemoMode && (
            <div
              className={`mb-4 rounded-2xl bg-pine-soft/85 border border-pine/25 px-3.5 py-2 text-xs flex flex-wrap items-center justify-between gap-2 shadow-xs ${
                isSimple ? 'mt-[env(safe-area-inset-top,0px)]' : ''
              }`}
            >
              <span className="flex items-center gap-1.5 font-semibold text-pine-text min-w-0">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Demo book · Try adding or editing entries</span>
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => setIsNewVaultOpen(true)}
                  className="px-2.5 py-1 rounded-full bg-pine hover:bg-pine-strong text-on-accent font-bold text-xs cursor-pointer flex items-center gap-1 whitespace-nowrap gl-btn-tactile"
                >
                  <span>Create Vault</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
                <button
                  onClick={exitDemoVault}
                  className="px-2.5 py-1 rounded-full bg-card border border-line text-muted hover:text-ink font-semibold text-xs cursor-pointer gl-btn-tactile"
                  title="Exit Demo"
                >
                  Exit
                </button>
              </div>
            </div>
          )}

          <Suspense fallback={<PageSkeleton />}>
            <div
              key={location.pathname}
              className={
                isFitScreenView
                  ? 'flex-1 min-h-0 flex flex-col gl-page-enter'
                  : 'gl-page-enter'
              }
            >
              {currentOutlet}
            </div>
          </Suspense>
        </main>
      </div>

      {/* Global Ctrl+K Command Palette */}
      <CommandPalette
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onQuickAdd={(type) => {
          setQuickAddType(type);
          setIsQuickAddOpen(true);
        }}
      />

      {/* Global Floating Quick-Add & Command Palette Bar (Desktop/Tablet) */}
      {!isSimple && (
        <div className="hidden md:flex fixed bottom-6 right-6 z-40 items-center gap-2">
          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            title={isTouchMobile ? 'Search vault' : 'Open Command Palette (Ctrl+K)'}
            className="h-11 px-3.5 rounded-full border border-line bg-card/95 backdrop-blur-md text-ink hover:border-pine shadow-lg flex items-center gap-2 text-xs font-bold transition-all hover:scale-[1.03] active:scale-[0.97] cursor-pointer"
          >
            <Search className="w-4 h-4 text-pine-text" />
            <span>Search</span>
            {!isTouchMobile && (
              <kbd className="px-1.5 py-0.5 rounded bg-card2 border border-line font-mono text-xs text-muted">
                Ctrl+K
              </kbd>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setQuickAddType('expense');
              setIsQuickAddOpen(true);
            }}
            title="Quick Add Transaction"
            className="h-12 px-4 rounded-full bg-pine hover:bg-pine-strong text-on-accent shadow-xl flex items-center gap-2 text-sm font-bold transition-all hover:scale-[1.04] active:scale-[0.96] cursor-pointer"
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
            <span>Quick Add</span>
          </button>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      {!isSimple && (
        <BottomNav
          onOpenMore={() => setIsMobileMenuOpen(true)}
          onOpenQuickAdd={() => setIsQuickAddOpen(true)}
        />
      )}

      {/* Global Privacy Re-Auth Modal */}
      <PrivacyAuthModal />

      {/* Quick Add Modal */}
      {isQuickAddOpen && (
        <Suspense fallback={null}>
          <QuickAddModal
            isOpen={isQuickAddOpen}
            onClose={() => setIsQuickAddOpen(false)}
            initialType={quickAddType}
          />
        </Suspense>
      )}

      {/* Global Keyboard Shortcuts Cheat Sheet Modal */}
      {isShortcutsOpen && (
        <Modal
          isOpen={isShortcutsOpen}
          onClose={() => setIsShortcutsOpen(false)}
          title={
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-pine-50 dark:bg-pine-950/40 text-pine-600 border border-pine-200/60 dark:border-pine-800/40">
                <Keyboard className="w-5 h-5" />
              </div>
              <div>
                <span className="text-base sm:text-lg font-bold text-ink">
                  Smart Keyboard Navigation
                </span>
                <span className="block text-xs text-muted">
                  Speed shortcuts for rapid entry & navigation across the entire app
                </span>
              </div>
            </div>
          }
          maxWidth="md"
        >
          <div className="space-y-4">
            <div className="divide-y divide-line text-xs max-h-96 overflow-y-auto custom-scrollbar pr-1">
              {APP_SHORTCUTS.map((s) => (
                <div key={s.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <span className="font-semibold text-ink block truncate">{s.name}</span>
                    <span className="text-xs text-muted block truncate">{s.description}</span>
                  </div>
                  <kbd className="px-2.5 py-1 rounded-lg bg-moss border border-line font-mono font-bold text-xs text-ink shrink-0 shadow-2xs">
                    {formatKeyDisplay(effectiveShortcuts[s.id] || s.defaultKey)}
                  </kbd>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-line">
              <span className="text-xs text-muted">
                Tip: You can customize all keys in <b>Settings &gt; Keyboard Shortcuts</b>
              </span>
              <Button variant="primary" size="sm" onClick={() => setIsShortcutsOpen(false)}>
                Got it
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Welcome Screen & Onboarding Tour */}
      <WelcomeModal
        isOpen={isWelcomeOpen}
        onClose={() => setIsWelcomeOpen(false)}
      />

      {/* Master Vault Creation Modal from Demo Bar */}
      {isNewVaultOpen && (
        <OnboardingModal
          isOpen={isNewVaultOpen}
          onClose={() => setIsNewVaultOpen(false)}
          isInitialSetup={false}
        />
      )}

      {/* Reassurance Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[150] max-w-md w-[92%] sm:w-auto px-4 py-3 rounded-2xl bg-card border border-pine-500/40 text-ink shadow-2xl backdrop-blur-md flex items-center gap-3 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <div className="w-7 h-7 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 flex items-center justify-center shrink-0">
            <Heart className="w-4 h-4 fill-amber-500 text-amber-500" />
          </div>
          <p className="text-xs font-semibold text-ink leading-snug flex-1">
            {toastMessage}
          </p>
          <button
            onClick={() => setToastMessage(null)}
            className="p-1 rounded-lg text-muted hover:text-ink hover:bg-moss shrink-0 transition cursor-pointer"
            aria-label="Dismiss notification"
          >
            <CloseIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Milestone & Supporter Coffee Modal */}
      {isSupportModalOpen && (
        <SupportCoffeeModal
          open={isSupportModalOpen}
          onClose={handleSnoozeSupport}
          completedEntriesCount={transactions.length}
          totalAccountsCount={accounts.length}
          onSnoozeWeek={handleSnoozeSupport}
          onPermanentOptOut={handleOptOutSupport}
          onBuyCoffee={handleBuyCoffeeSupport}
        />
      )}

      {/* In-App Update Modal */}
      {isAutoUpdateOpen && (
        <UpdateModal
          open={isAutoUpdateOpen}
          onClose={() => setIsAutoUpdateOpen(false)}
          data={autoUpdateData}
        />
      )}

      {/* Remote Announcement Modal (public/notice.json) */}
      <NoticeModal
        open={!isAutoUpdateOpen && remoteNotices.length > 0}
        notice={remoteNotices[0] || null}
        onDismiss={(id) => {
          dismissRemoteNotice(id);
          markMilestoneNoticeShown(isDemoMode ? 'demo' : 'real_vault', id);
          setRemoteNotices((prev) => prev.filter((n) => n.id !== id));
        }}
      />

      {/* Vault Migration & Recovery Modal */}
      <VaultRecoveryModal />
    </div>
  );
};
