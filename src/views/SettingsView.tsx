import React, { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { isNativeMobile, isElectron } from '../utils/native';
import { useAuth } from '../context/AuthContext';
import { useVault } from '../context/VaultContext';
import { useTheme } from '../context/ThemeContext';
import {
  WALLPAPER_PRESETS,
  compressWallpaperImage,
  type WallpaperIntensity,
} from '../utils/wallpaperPresets';
import { markFilePickerOpened, markFilePickerClosed } from '../utils/filePickerGuard';
import { useLens, type InterfaceLens } from '../context/LensContext';
import { Input } from '../components/common/Input';
import { Select } from '../components/common/Select';
import { Button } from '../components/common/Button';
import { NotificationSettingsCard } from '../components/settings/NotificationSettingsCard';
import { HouseholdReminderCard } from '../components/settings/HouseholdReminderCard';
import { SupportSettingsCard } from '../components/settings/SupportSettingsCard';
import { FeedbackSupportCard } from '../components/settings/FeedbackSupportCard';
import { UpdateSettingsCard } from '../components/settings/UpdateSettingsCard';
import { SettingsCategoryCard } from '../components/settings/SettingsCategoryCard';
import { SettingsShortcutsCard } from '../components/settings/SettingsShortcutsCard';
import { useSlidingPill } from '../hooks/useSlidingPill';
import type { CurrencyCode, NumberFormatType } from '../types';
import {
  Settings,
  Download,
  Sun,
  Moon,
  RefreshCw,
  Database,
  Sparkles,
  ShieldCheck,
  Layers,
  Palette,
  ArrowRight,
  Sliders,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';
import { isTouchOrMobileViewport } from '../utils/runtime';
import { generateThemeTokens } from '../utils/themeColor';

const SettingsSecurityTab = lazy(() =>
  import('../components/settings/SettingsSecurityTab').then((m) => ({
    default: m.SettingsSecurityTab,
  }))
);
const SettingsStorageTab = lazy(() =>
  import('../components/settings/SettingsStorageTab').then((m) => ({
    default: m.SettingsStorageTab,
  }))
);
const UniversalBackupCard = lazy(() =>
  import('../components/settings/UniversalBackupCard').then((m) => ({
    default: m.UniversalBackupCard,
  }))
);
const SyncMergedVaultModal = lazy(() =>
  import('../components/vault/SyncMergedVaultModal').then((m) => ({
    default: m.SyncMergedVaultModal,
  }))
);
const DailyGuideModal = lazy(() =>
  import('../components/common/DailyGuideModal').then((m) => ({
    default: m.DailyGuideModal,
  }))
);
const SupportCoffeeModal = lazy(() =>
  import('../components/common/SupportCoffeeModal').then((m) => ({
    default: m.SupportCoffeeModal,
  }))
);
const AccentColorModal = lazy(() =>
  import('../components/settings/AccentColorModal').then((m) => ({
    default: m.AccentColorModal,
  }))
);

const TabLoadingFallback: React.FC = () => (
  <div className="space-y-4">
    <div className="h-28 rounded-2xl bg-card2 border border-line animate-pulse" />
    <div className="h-44 rounded-2xl bg-card2 border border-line animate-pulse" />
  </div>
);

export const SettingsView: React.FC = () => {
  const { activeVault, openWelcomePage } = useAuth();
  const { accounts, transactions, updateVaultSettings, vaultPrefs, updateVaultPrefs } = useVault();
  const {
    palette,
    setPalette,
    mode,
    setMode,
    customAccentHex,
    highContrast,
    effectiveTheme,
    wallpaper,
    setWallpaper,
  } = useTheme();
  const [wallpaperError, setWallpaperError] = useState('');
  const { lens, setLens } = useLens();
  const isTouchMobile = isTouchOrMobileViewport();

  const [isAccentModalOpen, setIsAccentModalOpen] = useState(false);
  const [vaultNameInput, setVaultNameInput] = useState(activeVault?.name || '');
  const [vaultNameSuccess, setVaultNameSuccess] = useState('');
  const [upiIdInput, setUpiIdInput] = useState(vaultPrefs?.upiId || '');
  const [upiNameInput, setUpiNameInput] = useState(vaultPrefs?.upiDisplayName || '');
  const [upiError, setUpiError] = useState('');
  const [upiSavedMsg, setUpiSavedMsg] = useState('');
  const [showShareBranding, setShowShareBranding] = useState(vaultPrefs?.showShareBranding ?? true);

  useEffect(() => {
    setUpiIdInput(vaultPrefs?.upiId || '');
    setUpiNameInput(vaultPrefs?.upiDisplayName || '');
    setShowShareBranding(vaultPrefs?.showShareBranding ?? true);
  }, [vaultPrefs]);

  const handleSaveSharePrefs = async () => {
    const trimmed = upiIdInput.trim();
    if (trimmed && !/^[\w.-]{2,}@[a-zA-Z]{2,}$/.test(trimmed)) {
      setUpiError('Please enter a valid UPI ID (e.g., yourname@okaxis).');
      return;
    }
    setUpiError('');
    await updateVaultPrefs({
      upiId: trimmed || undefined,
      upiDisplayName: upiNameInput.trim() || undefined,
      showShareBranding,
    });
    setUpiSavedMsg('Saved encrypted UPI & share preferences.');
    setTimeout(() => setUpiSavedMsg(''), 2500);
  };
  const [activeTab, setActiveTab] = useState<
    'general' | 'customize' | 'security' | 'storage' | 'backups'
  >('general');
  const location = useLocation();
  const { containerRef: tabStripRef, registerItem: registerTabItem, pillStyle: tabPillStyle } =
    useSlidingPill(activeTab);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [highlightedSectionId, setHighlightedSectionId] = useState<string | null>(null);

  const updateTabScrollHints = useCallback(() => {
    const el = tabStripRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }, [tabStripRef]);

  useEffect(() => {
    updateTabScrollHints();
    const el = tabStripRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => updateTabScrollHints());
    ro.observe(el);
    return () => ro.disconnect();
  }, [tabStripRef, updateTabScrollHints]);

  useEffect(() => {
    const state = location.state as {
      tab?: 'general' | 'customize' | 'security' | 'storage' | 'backups';
      sectionId?: string;
      openGuide?: boolean;
      highlightNonce?: number;
    } | null;
    if (!state?.tab) return;
    setActiveTab(state.tab);
    if (state.openGuide) {
      setIsGuideOpen(true);
    }
    if (!state.sectionId) return;
    const targetId = state.sectionId;
    const timer = window.setTimeout(() => {
      const targetEl = document.getElementById(targetId);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setHighlightedSectionId(targetId);
        window.setTimeout(() => setHighlightedSectionId(null), 1600);
      }
    }, 140);
    return () => window.clearTimeout(timer);
  }, [location.state]);

  useEffect(() => {
    if (activeVault?.name) {
      setVaultNameInput(activeVault.name);
    }
  }, [activeVault?.name]);

  const handleRenameVault = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVault || !vaultNameInput.trim()) return;
    await updateVaultSettings({ name: vaultNameInput.trim() });
    setVaultNameSuccess('Vault renamed successfully!');
    setTimeout(() => setVaultNameSuccess(''), 3000);
  };

  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [isSupportPreviewOpen, setIsSupportPreviewOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  const handleUpdateBaseCurrency = async (val: CurrencyCode) => {
    await updateVaultSettings({ currency: val });
  };

  const handleUpdateNumberFormat = async (val: NumberFormatType) => {
    await updateVaultSettings({ numberFormat: val });
  };

  const handleUpdateFyStart = async (val: number) => {
    await updateVaultSettings({ fyStartMonth: val });
  };

  // Auto-lock tab switch
  const [autoLockTab, setAutoLockTab] = useState(() => {
    try {
      return localStorage.getItem('khata_auto_lock_tab_switch') === 'true';
    } catch {
      return false;
    }
  });

  const handleToggleAutoLockTab = (val: boolean) => {
    setAutoLockTab(val);
    try {
      localStorage.setItem('khata_auto_lock_tab_switch', String(val));
    } catch {
      // ignore storage error
    }
  };

  const customContrastRatio = useMemo(() => {
    if (palette !== 'custom') return null;
    return generateThemeTokens(customAccentHex, effectiveTheme, highContrast).accentContrastOnSurface;
  }, [palette, customAccentHex, effectiveTheme, highContrast]);

  return (
    <div className="space-y-8 w-full max-w-[1600px] mx-auto px-1 sm:px-2 pb-20">
      {/* Header */}
      <div className="flex items-center gap-3">
        <span className="w-9 h-9 rounded-btn bg-pine-soft border border-line grid place-items-center text-pine-text">
          <Settings className="w-4 h-4" />
        </span>
        <div>
          <h1 className="font-display font-extrabold text-[22px] sm:text-[24px] tracking-tight text-ink">
            Vault Settings &amp; Backups
          </h1>
          <p className="text-sm text-muted mt-0.5">
            Currency formatting, auto-lock, decoy vault protection, and encrypted backups
          </p>
        </div>
      </div>

      {/* 5-Tab Navigation Bar with Sliding Pill & Mobile Scroll Cue */}
      <div className="relative border-b border-line pb-2">
        <div
          ref={tabStripRef}
          onScroll={updateTabScrollHints}
          className="relative flex items-center gap-1.5 overflow-x-auto no-scrollbar"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0.5 bottom-0.5 rounded-btn bg-pine shadow-btn transition-[transform,width] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
            style={tabPillStyle}
          />
          {[
            { id: 'general', label: 'General', icon: Settings },
            { id: 'customize', label: 'Customize', icon: Sliders },
            { id: 'security', label: 'Security', icon: ShieldCheck },
            { id: 'backups', label: 'Backups', icon: Download },
            { id: 'storage', label: 'Storage', icon: Database },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={registerTabItem(tab.id)}
                onClick={(e) => {
                  setActiveTab(tab.id as 'general' | 'customize' | 'security' | 'backups' | 'storage');
                  e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
                }}
                className={`relative z-10 px-4 py-2.5 rounded-btn text-xs font-bold transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap ${
                  isActive
                    ? 'text-on-accent'
                    : 'text-muted hover:text-ink hover:bg-card2/60'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-on-accent' : 'text-pine-text'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
        {canScrollLeft && (
          <button
            type="button"
            aria-label="Scroll settings tabs left"
            onClick={() => tabStripRef.current?.scrollBy({ left: -140, behavior: 'smooth' })}
            className="sm:hidden absolute left-0 top-0 bottom-2 w-9 flex items-center justify-start pl-1 bg-gradient-to-r from-ground via-ground/85 to-transparent text-ink cursor-pointer z-20"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}
        {canScrollRight && (
          <button
            type="button"
            aria-label="Scroll settings tabs right"
            onClick={() => tabStripRef.current?.scrollBy({ left: 140, behavior: 'smooth' })}
            className="sm:hidden absolute right-0 top-0 bottom-2 w-9 flex items-center justify-end pr-1 bg-gradient-to-l from-ground via-ground/85 to-transparent text-ink cursor-pointer z-20"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* TAB 1: General & Preferences */}
      {activeTab === 'general' && (
        <div className="space-y-8">
          {/* General & Formatting Preferences */}
          <div className="space-y-3">
            <h3 className="font-display font-bold text-xs uppercase tracking-wider text-muted px-1">
              General & Formatting Preferences
            </h3>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Vault Name / Renaming */}
              <div className="rounded-card border border-line bg-card p-5 sm:p-6 space-y-3 shadow-card lift lg:col-span-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="block text-sm font-bold text-ink">
                      Vault Name & Identification
                    </span>
                    <span className="block text-sm text-muted mt-0.5">
                      Customize the display name for this encrypted financial enclave.
                    </span>
                  </div>
                  {vaultNameSuccess && (
                    <span className="text-xs text-pine-600 font-semibold bg-pine-50 dark:bg-pine-950/50 px-2.5 py-1 rounded-lg border border-pine-200">
                      {vaultNameSuccess}
                    </span>
                  )}
                </div>
                <form
                  onSubmit={handleRenameVault}
                  className="flex flex-col sm:flex-row gap-2 pt-1 max-w-md"
                >
                  <Input
                    value={vaultNameInput}
                    onChange={(e) => setVaultNameInput(e.target.value)}
                    placeholder="Vault name (e.g. Personal Finances, Vault Hub)"
                    className="flex-1"
                    required
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-pine hover:bg-pine-strong active:scale-[0.97] text-on-accent text-xs font-bold shadow-xs cursor-pointer transition-all w-full sm:w-auto sm:shrink-0"
                  >
                    Rename Vault
                  </button>
                </form>
              </div>

              {/* Merged Vault Re-Sync (if this active vault is a merged enclave) */}
              {activeVault?.isMerged && (
                <div className="rounded-card border border-mari/40 bg-mari-soft/40 p-5 sm:p-6 space-y-3 shadow-card lift lg:col-span-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-mari-500/10 text-mari-600 border border-mari-500/20 grid place-items-center shrink-0">
                          <Layers className="w-3.5 h-3.5" />
                        </span>
                        <span className="text-sm font-bold text-ink">
                          Combined Vault Sync
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-mari-100 dark:bg-mari-900/50 text-mari-700 dark:text-mari-300 text-xs font-bold">
                          Multi-Source
                        </span>
                      </div>
                      <p className="text-sm text-muted max-w-2xl leading-relaxed">
                        This vault is a consolidated enclave that aggregates financial records from multiple independent vaults. Whenever new transactions, account balance changes, or asset additions occur in source vaults, you can pull the latest encrypted records into this vault.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsSyncModalOpen(true)}
                      className="px-4 py-2.5 rounded-xl bg-mari-700 hover:bg-mari-600 active:scale-[0.97] text-white text-xs font-bold shadow-sm inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all max-w-full sm:shrink-0 self-start sm:self-auto"
                    >
                      <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                      <span>Sync Latest Data from Source Vaults</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Notifications & Sound Reminders */}
              <div className="lg:col-span-2 space-y-4">
                <NotificationSettingsCard />
                <HouseholdReminderCard />
              </div>

              {/* UPI & Share Preferences (Encrypted in vault_prefs) */}
              <div className="rounded-card border border-line bg-card p-5 sm:p-6 space-y-4 shadow-card lift lg:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="block text-sm font-display font-bold text-ink">
                      UPI &amp; Share Preferences
                    </span>
                    <span className="block text-xs text-muted mt-0.5">
                      Stored encrypted inside your vault and included in backups. Used only on Udhar / Trip Split share cards.
                    </span>
                  </div>
                  <Button type="button" size="sm" onClick={handleSaveSharePrefs}>
                    Save
                  </Button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label="Your UPI ID (optional)"
                    placeholder="yourname@okaxis"
                    value={upiIdInput}
                    onChange={(e) => setUpiIdInput(e.target.value)}
                    error={upiError || undefined}
                  />
                  <Input
                    label="Display Name on Share Cards"
                    placeholder={activeVault?.name || 'Your Name'}
                    value={upiNameInput}
                    onChange={(e) => setUpiNameInput(e.target.value)}
                  />
                </div>
                <label className="flex items-center gap-2.5 text-xs text-ink cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={showShareBranding}
                    onChange={(e) => setShowShareBranding(e.target.checked)}
                    className="rounded border-line text-pine focus:ring-pine/30"
                  />
                  <span>Show &ldquo;Tracked with GrowLedger&rdquo; footer on shared cards</span>
                </label>
                {upiSavedMsg && (
                  <p className="text-xs font-semibold text-pine-text">{upiSavedMsg}</p>
                )}
              </div>

              {/* Default Startup / Interface Mode */}
              <div className="rounded-card border border-line bg-card p-5 sm:p-6 space-y-4 shadow-card lift lg:col-span-2">
                <div>
                  <span className="block text-sm font-display font-bold text-ink">
                    Default Interface Mode
                  </span>
                  <span className="block text-sm text-muted mt-0.5">
                    Choose which mode opens by default when you unlock GrowLedger (Essentials is default; your choice is saved).
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {(
                    [
                      {
                        id: 'essentials' as InterfaceLens,
                        title: 'Essentials (Default)',
                        desc: 'Daily balances, accounts, spending, people & bills',
                      },
                      {
                        id: 'pro' as InterfaceLens,
                        title: 'Pro Mode',
                        desc: 'Full tools — assets, loans, calculators, documents & reports',
                      },
                      {
                        id: 'simple' as InterfaceLens,
                        title: 'Simple Mode',
                        desc: '3 big buttons for Household Cash in English, हिन्दी, or ગુજરાતી',
                      },
                    ]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setLens(opt.id)}
                      className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer min-h-[48px] ${
                        lens === opt.id
                          ? 'border-pine bg-pine-soft text-pine-text ring-2 ring-pine/30'
                          : 'border-line bg-card2 text-ink hover:border-pine/50'
                      }`}
                    >
                      <div className="text-sm font-bold">{opt.title}</div>
                      <div className="text-xs text-muted mt-1 leading-snug">{opt.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Theme Mode & Palettes */}
              <div className="rounded-card border border-line bg-card p-5 sm:p-6 space-y-4 shadow-card lift lg:col-span-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="block text-sm font-display font-bold text-ink">
                      Appearance &amp; Calm Money Theme
                    </span>
                    <span className="block text-sm text-muted mt-0.5">
                      Choose Light/Dark mode and your signature accent palette
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-2">
                      Color Mode
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'light', label: 'Light', icon: Sun },
                        { id: 'dark', label: 'Dark', icon: Moon },
                        { id: 'system', label: 'System', icon: RefreshCw },
                      ].map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setMode(t.id as any)}
                          className={`flex flex-col items-center justify-center p-2.5 rounded-btn border text-xs font-bold transition-all cursor-pointer ${
                            mode === t.id
                              ? 'border-pine bg-pine-soft text-pine-text ring-2 ring-pine/30'
                              : 'border-line bg-card2 text-muted hover:text-ink'
                          }`}
                        >
                          <t.icon className="w-4 h-4 mb-1" />
                          <span>{t.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-2">
                      Curated Palette &amp; Custom Accent
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[
                        { id: 'pine', label: 'Pine', preview: '#12855A', badge: 'Warm Paper' },
                        { id: 'neel', label: 'Neel', preview: '#4F46E5', badge: 'Indigo' },
                        { id: 'gulal', label: 'Gulal', preview: '#A21D6B', badge: 'Plum' },
                        { id: 'custom', label: 'Custom', preview: customAccentHex, badge: 'Any Color' },
                      ].map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setPalette(p.id as any);
                            if (p.id === 'custom') {
                              setIsAccentModalOpen(true);
                            }
                          }}
                          className={`p-2.5 rounded-btn border text-left flex items-center gap-2 transition-all cursor-pointer ${
                            palette === p.id
                              ? 'border-pine bg-pine-soft text-pine-text ring-2 ring-pine/30 font-bold'
                              : 'border-line bg-card2 text-ink hover:border-pine/50'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-full shrink-0 border border-white/30"
                            style={{ backgroundColor: p.preview }}
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate leading-tight">
                              {p.label}
                            </div>
                            <div className="text-xs text-muted truncate leading-tight">
                              {p.badge}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>

                    <div className="mt-3 pt-3 border-t border-line/70 flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-4 h-4 rounded-full border border-line shrink-0"
                          style={{ backgroundColor: customAccentHex }}
                        />
                        <span className="text-xs font-semibold text-muted truncate">
                          {palette === 'custom' && customContrastRatio !== null
                            ? `Active Accent ${customAccentHex} • Contrast ${customContrastRatio}:1`
                            : 'Tune custom hex colors & WCAG readability'}
                          {highContrast ? ' • High Contrast ON' : ''}
                        </span>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setIsAccentModalOpen(true)}
                        className="gap-1.5 shrink-0"
                      >
                        <Palette className="w-3.5 h-3.5 text-pine-text" />
                        <span>Customize Accent &amp; Contrast</span>
                      </Button>
                    </div>
                  </div>

                  {/* Ambient Background & Wallpaper */}
                  <div className="pt-4 border-t border-line space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="block text-sm font-bold text-ink">
                          Ambient Background &amp; Wallpaper
                        </span>
                        <span className="block text-xs text-muted">
                          {highContrast
                            ? 'High-Contrast Mode keeps backgrounds solid for maximum readability.'
                            : 'Zero-bloat CSS mesh gradients, optional film grain, or a compressed custom photo.'}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                      {WALLPAPER_PRESETS.map((preset) => {
                        const isSelected = wallpaper.preset === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            disabled={highContrast}
                            onClick={() => {
                              setWallpaperError('');
                              setWallpaper({ ...wallpaper, preset: preset.id });
                            }}
                            className={`text-left rounded-xl border p-2 transition-all cursor-pointer disabled:opacity-50 ${
                              isSelected
                                ? 'border-pine ring-2 ring-pine/30 bg-pine-soft/40'
                                : 'border-line bg-card2 hover:border-pine/50'
                            }`}
                          >
                            <div
                              className="h-9 w-full rounded-lg border border-line/70 mb-1.5"
                              style={{
                                background:
                                  effectiveTheme === 'dark'
                                    ? preset.darkPreviewCss
                                    : preset.lightPreviewCss,
                              }}
                            />
                            <span className="block text-xs font-bold text-ink truncate">
                              {preset.label}
                            </span>
                          </button>
                        );
                      })}

                      <label
                        className={`text-left rounded-xl border p-2 transition-all cursor-pointer flex flex-col justify-between ${
                          highContrast ? 'opacity-50 pointer-events-none' : ''
                        } ${
                          wallpaper.preset === 'custom'
                            ? 'border-pine ring-2 ring-pine/30 bg-pine-soft/40'
                            : 'border-dashed border-line bg-card2 hover:border-pine/50'
                        }`}
                      >
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onClick={() => markFilePickerOpened()}
                          onChange={async (e) => {
                            markFilePickerClosed();
                            const file = e.target.files?.[0];
                            e.target.value = '';
                            if (!file) return;
                            try {
                              setWallpaperError('');
                              const dataUrl = await compressWallpaperImage(file);
                              setWallpaper({
                                ...wallpaper,
                                preset: 'custom',
                                customDataUrl: dataUrl,
                              });
                            } catch (err) {
                              setWallpaperError(
                                err instanceof Error ? err.message : 'Could not load image.'
                              );
                            }
                          }}
                        />
                        <div
                          className="h-9 w-full rounded-lg border border-line/70 mb-1.5 bg-cover bg-center grid place-items-center text-[10px] font-bold text-muted"
                          style={
                            wallpaper.customDataUrl
                              ? { backgroundImage: `url("${wallpaper.customDataUrl}")` }
                              : undefined
                          }
                        >
                          {!wallpaper.customDataUrl && '+ Photo'}
                        </div>
                        <span className="block text-xs font-bold text-ink truncate">
                          Custom Photo
                        </span>
                      </label>
                    </div>

                    {wallpaperError && (
                      <p className="text-xs font-semibold text-flare-text">{wallpaperError}</p>
                    )}

                    {wallpaper.preset !== 'solid' && !highContrast && (
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <div className="flex items-center gap-1 rounded-xl bg-card2 border border-line p-1">
                          {(['subtle', 'balanced', 'rich'] as WallpaperIntensity[]).map((level) => (
                            <button
                              key={level}
                              type="button"
                              onClick={() => setWallpaper({ ...wallpaper, intensity: level })}
                              className={`px-2.5 py-1 rounded-lg text-xs font-bold capitalize cursor-pointer transition-colors ${
                                wallpaper.intensity === level
                                  ? 'bg-pine text-on-accent'
                                  : 'text-muted hover:text-ink'
                              }`}
                            >
                              {level}
                            </button>
                          ))}
                        </div>

                        <label className="gl-toggle-label flex items-center gap-2 cursor-pointer text-xs font-bold text-ink">
                          <span>Subtle Film Grain</span>
                          <span className="relative inline-flex items-center">
                            <input
                              type="checkbox"
                              checked={wallpaper.grain}
                              onChange={(e) =>
                                setWallpaper({ ...wallpaper, grain: e.target.checked })
                              }
                              className="sr-only peer"
                            />
                            <span className="gl-toggle-track w-9 h-5 bg-line rounded-full peer peer-checked:bg-pine transition-colors after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-full" />
                          </span>
                        </label>

                        {wallpaper.preset === 'custom' && wallpaper.customDataUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setWallpaper({
                                ...wallpaper,
                                preset: 'solid',
                                customDataUrl: undefined,
                              })
                            }
                            className="text-xs font-bold text-flare-text hover:underline cursor-pointer"
                          >
                            Remove Photo
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Number System */}
              <div className="rounded-card border border-line bg-card p-5 sm:p-6 space-y-2 shadow-card lift">
                <Select
                  label="Numbering Format"
                  value={activeVault?.numberFormat || 'indian'}
                  onChange={(e: any) =>
                    handleUpdateNumberFormat(e.target.value as NumberFormatType)
                  }
                  options={[
                    { value: 'indian', label: 'Indian System (1,00,000 / Lakhs / Crores)' },
                    { value: 'international', label: 'International System (100,000 / Millions)' },
                  ]}
                  helperText="Determines comma grouping across all screens"
                />
              </div>

              {/* Base Currency */}
              <div className="rounded-2xl border border-line bg-card p-4 sm:p-5 space-y-2 shadow-sm lift">
                <Select
                  label="Base Currency"
                  value={activeVault?.currency || 'INR'}
                  onChange={(e: any) => handleUpdateBaseCurrency(e.target.value as CurrencyCode)}
                  options={[
                    { value: 'INR', label: 'INR (₹) — Indian Rupee' },
                    { value: 'USD', label: 'USD ($) — US Dollar' },
                    { value: 'EUR', label: 'EUR (€) — Euro' },
                    { value: 'GBP', label: 'GBP (£) — British Pound' },
                    { value: 'AED', label: 'AED (د.إ) — UAE Dirham' },
                    { value: 'SGD', label: 'SGD (S$) — Singapore Dollar' },
                    { value: 'CAD', label: 'CAD (CA$) — Canadian Dollar' },
                    { value: 'AUD', label: 'AUD (A$) — Australian Dollar' },
                  ]}
                />
              </div>

              {/* Financial Year Start */}
              <div className="rounded-2xl border border-line bg-card p-4 sm:p-5 space-y-2 shadow-sm lift">
                <Select
                  label="Financial Year Start"
                  value={String(activeVault?.fyStartMonth || 4)}
                  onChange={(e: any) => handleUpdateFyStart(Number(e.target.value))}
                  options={[
                    { value: '1', label: 'January (Calendar Year)' },
                    { value: '4', label: 'April (Indian Fiscal Year)' },
                    { value: '7', label: 'July (Australian Fiscal Year)' },
                    { value: '10', label: 'October (US Federal Year)' },
                  ]}
                  helperText="Defines the 'This FY' date range boundary"
                />
              </div>
            </div>

            {/* Manual Multi-Currency Exchange Rates */}
            <div className="rounded-card border border-line bg-card p-5 sm:p-6 space-y-3 shadow-card lift [content-visibility:auto] [contain-intrinsic-size:auto_180px]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="block text-sm font-bold text-ink">
                    Multi-Currency Exchange Rates (to {activeVault?.currency || 'INR'})
                  </span>
                  <span className="block text-sm text-muted mt-0.5">
                    Rates are manual. Used to convert USD, EUR, GBP, AED &amp; SGD accounts or assets into your Net Worth.
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 pt-1">
                {(['USD', 'EUR', 'GBP', 'AED', 'SGD'] as const).map((code) => {
                  const currentVal =
                    activeVault?.exchangeRates?.[code] ??
                    { USD: 85, EUR: 92, GBP: 107, AED: 23.1, SGD: 63 }[code];
                  return (
                    <div key={code} className="space-y-1">
                      <label className="block text-xs font-bold text-muted uppercase">
                        1 {code} = ₹
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        min="0.01"
                        defaultValue={currentVal}
                        onBlur={(e) => {
                          const num = parseFloat(e.target.value);
                          if (!isNaN(num) && num > 0) {
                            updateVaultSettings({
                              exchangeRates: {
                                ...(activeVault?.exchangeRates || {
                                  USD: 85,
                                  EUR: 92,
                                  GBP: 107,
                                  AED: 23.1,
                                  SGD: 63,
                                }),
                                [code]: num,
                              },
                            });
                          }
                        }}
                        className="w-full rounded-xl border border-line bg-card2 px-3 py-2 text-xs font-mono font-bold text-ink outline-none focus:border-pine-500"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ── APP UPDATES & RELEASE CHANNEL ─────────────────────── */}
          <div className="[content-visibility:auto] [contain-intrinsic-size:auto_280px]">
            <UpdateSettingsCard />
          </div>

          {/* ── FEEDBACK, BUG REPORTS & CONTACT ────────────────────── */}
          <div className="[content-visibility:auto] [contain-intrinsic-size:auto_280px]">
            <FeedbackSupportCard />
          </div>

          {/* ── INDEPENDENT DEVELOPMENT & SUPPORT ────────────────────── */}
          <div className="[content-visibility:auto] [contain-intrinsic-size:auto_320px]">
            <SupportSettingsCard onOpenPreview={() => setIsSupportPreviewOpen(true)} />
          </div>

          {/* ── WELCOME PAGE, GUIDE & DOWNLOADS ────────────────────── */}
          <div className="rounded-card border border-line bg-card p-5 sm:p-6 shadow-card lift flex flex-col sm:flex-row sm:items-center justify-between gap-4 [content-visibility:auto] [contain-intrinsic-size:auto_120px]">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-pine-50 dark:bg-pine-950/40 border border-pine-200/60 dark:border-pine-800/40 grid place-items-center text-pine-600 shrink-0">
                  <Sparkles className="w-4 h-4" />
                </span>
                <h3 className="font-display font-bold text-sm text-ink">
                  Welcome Page, Product Guide & App Downloads
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-muted leading-relaxed">
                Locks your vault safely, remembers your current screen position, and opens the Welcome showcase, interactive sandbox, and Linux, Windows, macOS, or Android installers.
              </p>
            </div>
            <button
              type="button"
              onClick={openWelcomePage}
              className="px-4 py-2.5 rounded-xl bg-pine hover:bg-pine-strong active:scale-[0.98] text-on-accent text-xs font-bold shadow-sm inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all shrink-0 self-start sm:self-center"
            >
              <span>Open Welcome Page</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* ── DAILY LIFE GUIDE & POWER TIPS ───────────────────────── */}
          <div
            id="settings-guide"
            className={`rounded-card border border-line bg-card p-5 sm:p-6 shadow-card lift flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-shadow ${
              highlightedSectionId === 'settings-guide' ? 'ring-2 ring-pine' : ''
            }`}
          >
            <div className="space-y-1 min-w-0">
              <h3 className="text-sm font-bold text-ink">Daily Life Guide &amp; Power Tips</h3>
              <p className="text-xs text-muted leading-relaxed">
                English • हिन्दी • ગુજરાતી — Daily household cash routine, Simple vs Pro guide &amp; hidden power features
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsGuideOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-pine hover:bg-pine-strong text-on-accent text-xs font-bold shadow-btn inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all shrink-0 self-start sm:self-center"
            >
              <span>Open Guide</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

        </div>
      )}

      {/* TAB 2: Customize (Categories & Keyboard Shortcuts) */}
      {activeTab === 'customize' && (
        <div className="space-y-6 gl-skeleton-handoff">
          <div
            id="settings-categories"
            className={`[content-visibility:auto] [contain-intrinsic-size:auto_460px] rounded-card transition-shadow ${
              highlightedSectionId === 'settings-categories' ? 'ring-2 ring-pine' : ''
            }`}
          >
            <SettingsCategoryCard />
          </div>

          {!isTouchMobile && (
            <div
              id="settings-shortcuts"
              className={`rounded-card transition-shadow ${
                highlightedSectionId === 'settings-shortcuts' ? 'ring-2 ring-pine' : ''
              }`}
            >
              <SettingsShortcutsCard />
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Security & Auto-Lock */}
      {activeTab === 'security' && (
        <Suspense fallback={<TabLoadingFallback />}>
          <div className="gl-skeleton-handoff space-y-6">
            {/* Auto-Lock on App/Tab Switch (Visible on Android, Desktop & Web) */}
            <div
              id="settings-autolock"
              className={`rounded-card border border-line bg-card p-5 sm:p-6 space-y-2.5 shadow-card lift transition-shadow ${
                highlightedSectionId === 'settings-autolock' ? 'ring-2 ring-pine' : ''
              }`}
            >
              <label className="gl-toggle-label flex items-center justify-between gap-3 cursor-pointer">
                <div className="min-w-0">
                  <span className="block text-sm font-bold text-ink">
                    {isNativeMobile
                      ? 'Lock on App Switch'
                      : isElectron
                      ? 'Lock on App Switch or Minimizing Window'
                      : 'Lock on Tab Switch or Minimizing Browser'}
                  </span>
                  <span className="block text-sm text-muted mt-0.5">
                    {isNativeMobile
                      ? 'Instantly wipes the session key from memory whenever you switch apps or minimize GrowLedger.'
                      : isElectron
                      ? 'Instantly wipes the session key from memory whenever you Alt+Tab, switch apps, or minimize the window.'
                      : 'Instantly wipes session key from browser memory whenever you switch tabs or minimize the window.'}
                  </span>
                </div>
                <span className="relative inline-flex items-center shrink-0">
                  <input
                    type="checkbox"
                    checked={autoLockTab}
                    onChange={(e) => handleToggleAutoLockTab(e.target.checked)}
                    className="sr-only peer"
                  />
                  <span className="gl-toggle-track w-11 h-6 bg-line rounded-full peer peer-checked:bg-pine transition-colors after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full" />
                </span>
              </label>
            </div>

            <SettingsSecurityTab />
          </div>
        </Suspense>
      )}

      {/* TAB 3: Storage & SQLite */}
      {activeTab === 'storage' && (
        <Suspense fallback={<TabLoadingFallback />}>
          <div className="gl-skeleton-handoff">
            <SettingsStorageTab />
          </div>
        </Suspense>
      )}

      {/* TAB 4: Backups & Restore */}
      {activeTab === 'backups' && (
        <Suspense fallback={<TabLoadingFallback />}>
          <div className="gl-skeleton-handoff space-y-6">
            <UniversalBackupCard />
          </div>
        </Suspense>
      )}

      {isGuideOpen && (
        <Suspense fallback={null}>
          <DailyGuideModal isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} />
        </Suspense>
      )}

      {/* Sync Merged Vault Modal */}
      {isSyncModalOpen && activeVault && (
        <Suspense fallback={null}>
          <SyncMergedVaultModal
            isOpen={isSyncModalOpen}
            onClose={() => setIsSyncModalOpen(false)}
            mergedVault={activeVault}
          />
        </Suspense>
      )}

      {/* Support Milestone Modal Preview */}
      {isSupportPreviewOpen && (
        <Suspense fallback={null}>
          <SupportCoffeeModal
            open={isSupportPreviewOpen}
            onClose={() => setIsSupportPreviewOpen(false)}
            completedEntriesCount={transactions.length}
            totalAccountsCount={accounts.length}
            onSnoozeWeek={() => setIsSupportPreviewOpen(false)}
            onPermanentOptOut={() => setIsSupportPreviewOpen(false)}
          />
        </Suspense>
      )}

      {/* Accent Color & Readability Engine Modal */}
      {isAccentModalOpen && (
        <Suspense fallback={null}>
          <AccentColorModal
            isOpen={isAccentModalOpen}
            onClose={() => setIsAccentModalOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
};
