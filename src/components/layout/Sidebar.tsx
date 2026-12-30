import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { PWAInstallModal } from '../common/PWAInstallModal';
import { isNativeApp } from '../../utils/runtime';
import { useLens } from '../../context/LensContext';
import { useAuth } from '../../context/AuthContext';
import {
  Home,
  Wallet,
  ArrowLeftRight,
  Users2,
  PieChart,
  Landmark,
  BarChart3,
  Activity,
  FileSpreadsheet,
  FolderLock,
  Layers,
  Settings,
  Shield,
  IndianRupee,
  CalendarClock,
  Download,
  StickyNote,
  Calculator,
  Sparkles,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { cn } from '../../utils/cn';
import { APP_VERSION } from '../../types';

interface SidebarProps {
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
  onOpenSync?: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  hideOnDesktop?: boolean;
}

const ESSENTIALS_GROUPS = [
  {
    label: 'Daily Money',
    items: [
      { path: '/', label: 'Home', icon: Home },
      { path: '/accounts', label: 'Accounts', icon: Wallet },
      { path: '/transactions', label: 'Entries', icon: ArrowLeftRight },
      { path: '/people', label: 'People (Udhar)', icon: Users2 },
      { path: '/plans', label: 'Bills & Dues', icon: CalendarClock },
      { path: '/budgets', label: 'Budgets & Goals', icon: PieChart },
    ],
  },
  {
    label: 'Your Book',
    items: [
      { path: '/reports', label: 'Monthly Report', icon: BarChart3 },
      { path: '/settings', label: 'Settings & Backup', icon: Settings },
    ],
  },
];

const PRO_GROUPS = [
  {
    label: 'Overview',
    items: [
      { path: '/', label: 'Home', icon: Home },
      { path: '/accounts', label: 'Accounts', icon: Wallet },
      { path: '/transactions', label: 'Entries', icon: ArrowLeftRight },
      { path: '/people', label: 'People Ledger', icon: Users2 },
    ],
  },
  {
    label: 'Plan & Grow',
    items: [
      { path: '/plans', label: 'Bills & Dues', icon: CalendarClock },
      { path: '/budgets', label: 'Budgets & Goals', icon: PieChart },
      { path: '/assets', label: 'Assets & Loans', icon: Landmark },
      { path: '/reports', label: 'Reports', icon: BarChart3 },
      { path: '/calculators', label: 'Calculator & Tools', icon: Calculator },
      { path: '/health-score', label: 'Health Score', icon: Activity },
    ],
  },
  {
    label: 'Vault & Tools',
    items: [
      { path: '/notes', label: 'Notes', icon: StickyNote },
      { path: '/import', label: 'Import Statement', icon: FileSpreadsheet },
      { path: '/documents', label: 'Documents', icon: FolderLock },
      { path: '/family', label: 'Family Vaults', icon: Layers },
    ],
  },
  {
    label: 'System',
    items: [
      { path: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  isMobileOpen,
  onCloseMobile,
  isCollapsed = false,
  onToggleCollapse,
  hideOnDesktop = false,
}) => {
  const [isInstallOpen, setIsInstallOpen] = useState(false);
  const { lens, isPro, setLens } = useLens();
  const { openWelcomePage } = useAuth();

  useEffect(() => {
    if (!isMobileOpen || !onCloseMobile) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileOpen, onCloseMobile]);

  const groups = isPro ? PRO_GROUPS : ESSENTIALS_GROUPS;

  return (
    <>
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 md:backdrop-blur-xs z-40 md:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 md:z-40 h-[100dvh] md:h-screen w-64 flex flex-col shrink-0 overflow-hidden',
          'pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)] md:pt-0 md:pb-0',
          'bg-card border-r border-line',
          'transition-[transform,width] duration-200 ease-out md:translate-x-0',
          isCollapsed ? 'md:w-[72px]' : 'md:w-64',
          hideOnDesktop && 'md:hidden',
          isMobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        )}
      >
        {/* Brand Header */}
        <div
          className={cn(
            'flex items-center px-4 h-[60px] border-b border-line shrink-0',
            isCollapsed ? 'md:flex-col md:justify-center md:gap-1 md:px-0 md:h-[76px]' : 'justify-between gap-2'
          )}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center justify-center w-9 h-9 rounded-btn gl-brand-badge text-[#F3C76F] shrink-0">
              <IndianRupee className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div className={cn('min-w-0', isCollapsed && 'md:hidden')}>
              <span className="text-[15px] font-extrabold font-display text-ink tracking-tight flex items-center truncate" translate="no">
                GrowLedger
                {APP_VERSION.includes('beta') && (
                  <span className="ml-1.5 inline-flex items-center rounded-full border border-pine/30 bg-pine-soft px-1.5 py-0.5 text-[9px] font-bold tracking-wider uppercase text-pine-text align-middle shrink-0">
                    BETA
                  </span>
                )}
              </span>
              <span className="text-xs text-muted block truncate font-medium">
                {isPro ? 'Pro Mode' : 'Essentials'}
              </span>
            </div>
          </div>
          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              title={isCollapsed ? 'Expand sidebar (Ctrl+B)' : 'Collapse sidebar (Ctrl+B)'}
              aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden md:inline-flex items-center justify-center w-7 h-7 rounded-lg border border-transparent hover:border-line hover:bg-card2 text-muted hover:text-ink transition-colors cursor-pointer shrink-0"
            >
              {isCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          )}
        </div>

        {/* Mobile Mode Switcher (Simple / Essentials / Pro) */}
        <div className="sm:hidden px-3 pt-3 shrink-0">
          <div
            className="grid grid-cols-3 bg-card2 border border-line rounded-xl p-1 gap-1"
            role="tablist"
            aria-label="Interface mode"
          >
            {(['simple', 'essentials', 'pro'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  setLens(mode);
                  if (mode === 'simple') {
                    onCloseMobile?.();
                  }
                }}
                className={cn(
                  'min-h-[40px] rounded-lg text-xs font-bold capitalize transition-colors cursor-pointer',
                  lens === mode ? 'bg-pine text-on-accent shadow-btn' : 'text-muted hover:text-ink'
                )}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        {/* Navigation Sections */}
        <nav className="flex-1 min-h-0 overflow-y-auto px-3 py-3.5 pb-6 space-y-4" aria-label="Main navigation">
          {groups.map((group) => (
            <div key={group.label} className="space-y-1">
              <div className={cn('px-3 py-1 text-xs font-bold text-muted uppercase tracking-wider select-none', isCollapsed && 'md:hidden')}>
                {group.label}
              </div>
              {isCollapsed && <div className="hidden md:block my-2 mx-3 border-t border-line/70" />}
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.path}>
                      <NavLink
                        to={item.path}
                        end={item.path === '/'}
                        title={isCollapsed ? item.label : undefined}
                        aria-label={item.label}
                        onClick={onCloseMobile}
                        onPointerEnter={
                          item.path === '/settings'
                            ? () => void import('../../views/SettingsView')
                            : undefined
                        }
                        onFocus={
                          item.path === '/settings'
                            ? () => void import('../../views/SettingsView')
                            : undefined
                        }
                        onTouchStart={
                          item.path === '/settings'
                            ? () => void import('../../views/SettingsView')
                            : undefined
                        }
                        className={({ isActive }) =>
                          cn(
                            'relative flex items-center gap-3 px-3 py-2.5 rounded-btn text-[13.5px] transition-colors duration-150 group',
                            isCollapsed && 'md:justify-center md:px-0',
                            isActive
                              ? 'bg-pine-soft text-pine-text font-bold'
                              : 'text-muted font-medium hover:text-ink hover:bg-card2'
                          )
                        }
                      >
                        {({ isActive }) => (
                          <>
                            {isActive && <span aria-hidden="true" className="gl-active-rail" />}
                            <Icon
                              className={cn(
                                'gl-nav-icon-motion w-[18px] h-[18px] shrink-0 transition-colors',
                                isActive ? 'text-pine-text' : 'text-muted group-hover:text-ink'
                              )}
                              strokeWidth={isActive ? 2.3 : 1.9}
                              aria-hidden="true"
                            />
                            <span className={cn('truncate', isCollapsed && 'md:hidden')}>{item.label}</span>
                          </>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}

          {!isPro && (
            <div className={cn('px-1 pt-2 pb-2', isCollapsed && 'md:hidden')}>
              <button
                type="button"
                onClick={() => setLens('pro')}
                className="w-full text-left p-3 rounded-inner bg-card2 border border-line hover:border-pine transition-colors cursor-pointer space-y-1"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-pine-text">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>Unlock Pro Tools</span>
                </div>
                <p className="text-sm text-muted leading-snug">
                  Assets, loans, calculators, notes, documents &amp; statement import.
                </p>
              </button>
            </div>
          )}
        </nav>

        {/* Quick Welcome Page + Install Offline App CTA */}
        <div className="px-3 pb-2 shrink-0 space-y-1.5">
          <button
            type="button"
            title={isCollapsed ? 'Welcome Page & Guide' : undefined}
            aria-label="Welcome Page & Guide"
            onClick={() => {
              onCloseMobile?.();
              openWelcomePage();
            }}
            className={cn(
              'w-full flex items-center justify-center gap-2 py-2 px-3 rounded-btn bg-card2 hover:bg-pine-soft border border-line text-xs font-bold text-ink hover:text-pine-text transition-colors cursor-pointer',
              isCollapsed && 'md:px-0'
            )}
          >
            <Sparkles className="w-3.5 h-3.5 text-pine-text shrink-0" />
            <span className={cn(isCollapsed && 'md:hidden')}>Welcome Page &amp; Guide</span>
          </button>

          {!isNativeApp() && (
            <button
              title={isCollapsed ? 'Install Offline App' : undefined}
              aria-label="Install Offline App"
              onClick={() => setIsInstallOpen(true)}
              className={cn(
                'w-full flex items-center justify-center gap-2 py-2 px-3 rounded-btn bg-pine-soft hover:opacity-90 border border-line text-xs font-bold text-pine-text transition-opacity cursor-pointer',
                isCollapsed && 'md:px-0'
              )}
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span className={cn(isCollapsed && 'md:hidden')}>Install Offline App</span>
            </button>
          )}
        </div>

        {/* Bottom Status Badge & Author Attribution */}
        <div className="p-3 border-t border-line shrink-0 space-y-1.5">
          <div
            title={isCollapsed ? 'Encrypted on this device' : undefined}
            className={cn(
              'flex items-center gap-2 px-3 py-2 rounded-btn bg-card2 border border-line text-xs text-ink/80',
              isCollapsed && 'md:justify-center md:px-0'
            )}
          >
            <Shield className="w-3.5 h-3.5 text-pine-text shrink-0" />
            <span className={cn('truncate font-semibold text-xs', isCollapsed && 'md:hidden')}>
              Encrypted on this device
            </span>
          </div>
          <div className={cn('px-1 text-center', isCollapsed && 'md:hidden')}>
            <span className="text-xs font-medium text-muted tracking-tight block">
              Crafted by <span className="text-pine-text font-bold">Krish Patel</span>
            </span>
          </div>
        </div>
      </aside>

      {!isNativeApp() && isInstallOpen && (
        <PWAInstallModal isOpen={isInstallOpen} onClose={() => setIsInstallOpen(false)} />
      )}
    </>
  );
};
