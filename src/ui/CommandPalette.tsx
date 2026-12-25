import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useVault } from '../context/VaultContext';
import { isNativeMobile } from '../utils/native';
import { formatCurrency } from '../utils/formatters';
import { Search, ArrowRight, Plus, Wallet, Users, Landmark, StickyNote, X, Calculator, Copy, Check } from 'lucide-react';
import { evaluateBasicMath, isMathExpressionQuery } from '../utils/mathEval';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onQuickAdd: (type: 'expense' | 'income' | 'transfer') => void;
}

interface PaletteItem {
  id: string;
  title: string;
  subtitle: string;
  keywords?: string;
  kind: 'action' | 'route' | 'account' | 'person' | 'tx' | 'asset' | 'note';
  onSelect: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose, onQuickAdd }) => {
  const navigate = useNavigate();
  const { activeVault, accounts, transactions, peopleLedger, assets, notes } = useVault();
  const [query, setQuery] = useState('');
  const [copiedMath, setCopiedMath] = useState(false);

  const mathResult = useMemo(() => {
    if (!isMathExpressionQuery(query)) return null;
    return evaluateBasicMath(query);
  }, [query]);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const cur = activeVault?.currency || 'INR';
  const fmt = activeVault?.numberFormat || 'indian';

  const items = useMemo<PaletteItem[]>(() => {
    const q = query.trim().toLowerCase();
    const list: PaletteItem[] = [
      {
        id: 'act-spend',
        title: 'Add Expense',
        subtitle: 'Quick action',
        kind: 'action',
        onSelect: () => {
          onClose();
          onQuickAdd('expense');
        },
      },
      {
        id: 'act-earn',
        title: 'Add Income',
        subtitle: 'Quick action',
        kind: 'action',
        onSelect: () => {
          onClose();
          onQuickAdd('income');
        },
      },
      {
        id: 'act-move',
        title: 'Transfer Between Accounts',
        subtitle: 'Quick action',
        kind: 'action',
        onSelect: () => {
          onClose();
          onQuickAdd('transfer');
        },
      },
      { id: 'rt-home', title: 'Home', subtitle: 'Overview & spendable cash', kind: 'route', onSelect: () => { navigate('/'); onClose(); } },
      { id: 'rt-money', title: 'Money & Entries', subtitle: 'Accounts & transactions', kind: 'route', onSelect: () => { navigate('/transactions'); onClose(); } },
      { id: 'rt-people', title: 'People (Udhar)', subtitle: 'Money lent & borrowed', kind: 'route', onSelect: () => { navigate('/people'); onClose(); } },
      { id: 'rt-plans', title: 'Upcoming Bills & Dues', subtitle: 'Recurring bills & EMIs', kind: 'route', onSelect: () => { navigate('/plans'); onClose(); } },
      { id: 'rt-budgets', title: 'Budgets & Goals', subtitle: 'Limits & savings targets', kind: 'route', onSelect: () => { navigate('/budgets'); onClose(); } },
      { id: 'rt-assets', title: 'Assets & Loans', subtitle: 'Investments & debt', kind: 'route', onSelect: () => { navigate('/assets'); onClose(); } },
      { id: 'rt-calc', title: 'Calculator & Tools (Desk, SIP, Loan)', subtitle: '12-digit desk & financial calculators', kind: 'route', onSelect: () => { navigate('/calculators'); onClose(); } },
      { id: 'rt-reports', title: 'Monthly Reports', subtitle: 'Spending & net worth', kind: 'route', onSelect: () => { navigate('/reports'); onClose(); } },
      { id: 'rt-notes', title: 'Notes & Scratchpad', subtitle: 'Financial notes & reminders', kind: 'route', onSelect: () => { navigate('/notes'); onClose(); } },
      { id: 'rt-drive', title: 'Document Drive', subtitle: 'Encrypted receipts & deeds', kind: 'route', onSelect: () => { navigate('/documents'); onClose(); } },
      { id: 'rt-settings', title: 'Settings', subtitle: 'Themes, backup & security', kind: 'route', onSelect: () => { navigate('/settings'); onClose(); } },
      ...(
        [
          { id: 'set-decoy', title: 'Duress & Decoy PIN', subtitle: 'Settings → Security', tab: 'security', sectionId: 'settings-decoy', keywords: 'pin decoy duress fake vault emergency', platform: 'all' as const },
          { id: 'set-bio', title: 'Biometric Unlock & Amount Reveal', subtitle: 'Settings → Security', tab: 'security', sectionId: 'settings-biometrics', keywords: 'fingerprint faceid biometric strong reveal', platform: 'mobile' as const },
          { id: 'set-autolock', title: 'Auto-Lock & Lock on App/Tab Switch', subtitle: 'Settings → Security', tab: 'security', sectionId: 'settings-autolock', keywords: 'auto lock tab switch minimize background timeout', platform: 'all' as const },
          { id: 'set-password', title: 'Master Password & Vault Encryption', subtitle: 'Settings → Security', tab: 'security', sectionId: 'settings-password', keywords: 'password change encryption aes', platform: 'all' as const },
          { id: 'set-appearance', title: 'Appearance, Dark Mode & Custom Accent', subtitle: 'Settings → General', tab: 'general', sectionId: 'settings-appearance', keywords: 'theme dark light color accent contrast', platform: 'all' as const },
          { id: 'set-notifications', title: 'Notifications & Custom Sound', subtitle: 'Settings → General', tab: 'general', sectionId: 'settings-notifications', keywords: 'notification tone sound reminder evening cash', platform: 'all' as const },
          { id: 'set-categories', title: 'Categories Manager', subtitle: 'Settings → Customize', tab: 'customize', sectionId: 'settings-categories', keywords: 'category categories icon tag', platform: 'all' as const },
          { id: 'set-shortcuts', title: 'Keyboard Shortcuts', subtitle: 'Settings → Customize', tab: 'customize', sectionId: 'settings-shortcuts', keywords: 'shortcut hotkey keybind ctrl', platform: 'desktop' as const },
          { id: 'set-backups', title: 'Encrypted Backup, Restore & Merge Vault', subtitle: 'Settings → Backups', tab: 'backups', sectionId: 'settings-backups', keywords: 'backup restore import export merge growledger sqlite json', platform: 'all' as const },
          { id: 'set-updates', title: 'Updates & Developer Notice', subtitle: 'Settings → General', tab: 'general', sectionId: 'settings-updates', keywords: 'update version release notice changelog', platform: 'all' as const },
          { id: 'set-guide', title: 'Daily Life Guide & Power Tips', subtitle: 'Settings → General', tab: 'general', sectionId: 'settings-guide', keywords: 'tips guide help tutorial simple essentials pro how to', platform: 'all' as const },
        ]
      )
        .filter((item) => {
          if (item.platform === 'mobile') return isNativeMobile;
          if (item.platform === 'desktop') return !isNativeMobile;
          return true;
        })
        .map((item) => ({
        id: item.id,
        title: item.title,
        subtitle: item.subtitle,
        keywords: item.keywords,
        kind: 'route' as const,
        onSelect: () => {
          navigate('/settings', {
            state: {
              tab: item.tab,
              sectionId: item.sectionId,
              openGuide: item.id === 'set-guide',
              highlightNonce: Date.now(),
            },
          });
          onClose();
        },
      })),
    ];

    accounts.forEach((a) => {
      list.push({
        id: `acc-${a.id}`,
        title: a.name,
        subtitle: `Account · ${formatCurrency(a.balance, a.currency || cur, fmt)}`,
        kind: 'account',
        onSelect: () => { navigate('/accounts', { state: { highlightId: a.id } }); onClose(); },
      });
    });

    peopleLedger.slice(0, 30).forEach((p) => {
      list.push({
        id: `ppl-${p.id}`,
        title: p.contactName,
        subtitle: `${p.type} · ${formatCurrency(p.amount, p.currency || cur, fmt)}`,
        kind: 'person',
        onSelect: () => { navigate('/people', { state: { highlightId: p.id } }); onClose(); },
      });
    });

    assets.forEach((a) => {
      list.push({
        id: `ast-${a.id}`,
        title: a.name,
        subtitle: `Asset · ${formatCurrency(a.currentValue, a.currency || cur, fmt)}`,
        kind: 'asset',
        onSelect: () => { navigate('/assets', { state: { highlightId: a.id } }); onClose(); },
      });
    });

    notes.slice(0, 20).forEach((n) => {
      list.push({
        id: `note-${n.id}`,
        title: n.title || 'Untitled Note',
        subtitle: 'Financial note',
        kind: 'note',
        onSelect: () => { navigate('/notes', { state: { highlightId: n.id } }); onClose(); },
      });
    });

    if (q) {
      transactions.slice(0, 200).forEach((t) => {
        if ((t.note || '').toLowerCase().includes(q) || String(t.amount).includes(q)) {
          list.push({
            id: `tx-${t.id}`,
            title: t.note || t.type,
            subtitle: `${t.date} · ${formatCurrency(t.amount, t.currency || cur, fmt)}`,
            kind: 'tx',
            onSelect: () => { navigate('/transactions', { state: { highlightId: t.id } }); onClose(); },
          });
        }
      });
    }

    const filtered = q
      ? list.filter((it) => it.title.toLowerCase().includes(q) || it.subtitle.toLowerCase().includes(q) || (it.keywords || '').toLowerCase().includes(q))
      : list.slice(0, 12);
    return filtered.slice(0, 14);
  }, [query, accounts, peopleLedger, assets, notes, transactions, cur, fmt, navigate, onClose, onQuickAdd]);

  if (!isOpen) return null;

  const iconFor = (kind: PaletteItem['kind']) => {
    switch (kind) {
      case 'action': return <Plus className="w-4 h-4 text-pine" />;
      case 'account': return <Wallet className="w-4 h-4 text-pine" />;
      case 'person': return <Users className="w-4 h-4 text-skyx" />;
      case 'asset': return <Landmark className="w-4 h-4 text-mari" />;
      case 'note': return <StickyNote className="w-4 h-4 text-muted" />;
      default: return <ArrowRight className="w-4 h-4 text-muted" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 md:bg-black/50 md:backdrop-blur-xs flex items-start justify-center pt-16 sm:pt-24 px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-card border border-line rounded-3xl shadow-card overflow-hidden anim-pop"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Global search"
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-line">
          <Search className="w-4 h-4 text-muted shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search or calculate (e.g. 150+150, 1200/3)…"
            className="flex-1 bg-transparent border-none text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-0 p-0"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-card2 cursor-pointer"
            aria-label="Close search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {/* Instant Command Palette Math Result */}
        {mathResult !== null && (
          <div className="mx-3 mt-3 p-3.5 rounded-2xl bg-pine-soft/70 border border-pine/30 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-pine text-on-accent grid place-items-center shrink-0">
                <Calculator className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="text-xs font-mono text-muted truncate">{query.trim()}</div>
                <div className="text-xl font-mono font-extrabold text-pine-text">
                  = {mathResult.toLocaleString('en-IN')}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(String(mathResult));
                  setCopiedMath(true);
                  setTimeout(() => setCopiedMath(false), 1500);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-card border border-line text-xs font-bold text-ink hover:bg-card2 cursor-pointer"
              >
                {copiedMath ? <Check className="w-3.5 h-3.5 text-pine-text" /> : <Copy className="w-3.5 h-3.5 text-pine-text" />}
                <span>{copiedMath ? 'Copied' : 'Copy'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onQuickAdd('expense');
                }}
                className="px-2.5 py-1.5 rounded-lg bg-pine hover:bg-pine-strong text-on-accent text-xs font-bold cursor-pointer"
              >
                + Log Expense
              </button>
            </div>
          </div>
        )}
        <div className="max-h-80 overflow-y-auto p-2 space-y-0.5">
          {items.length === 0 ? (
            <p className="text-center text-xs text-muted py-8">No matching entries or actions found.</p>
          ) : (
            items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={item.onSelect}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-card2 text-left transition-colors cursor-pointer"
              >
                <span className="w-8 h-8 rounded-lg bg-card2 border border-line flex items-center justify-center shrink-0">
                  {iconFor(item.kind)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-ink truncate">{item.title}</div>
                  <div className="text-xs text-muted truncate">{item.subtitle}</div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
