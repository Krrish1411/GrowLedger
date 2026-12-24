import React, { useEffect, useRef, useState } from 'react';
import type { Account } from '../../types';
import { useVault } from '../../context/VaultContext';
import { useToast } from '../../ui/Toast';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { formatCurrency } from '../../utils/formatters';
import { formatDateISO } from '../../utils/dates';
import { round2 } from '../../domain/fx';
import { getEffectivePresets } from '../../domain/householdPrefs';
import { resolveOrCreateExpenseCategoryId } from '../../domain/presetCategoryResolver';
import { tapFeedback } from '../../utils/haptics';
import { SuccessTick } from '../../ui/SuccessTick';
import { ArrowDown, ArrowUp, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';

import { tSimple, type SimpleLang } from '../../i18n/simple';

export interface HouseholdPreset {
  label: string;
  amount: number;
}

const PRESETS_KEY_PREFIX = 'growledger_household_presets_';
const MAX_PRESETS = 12;

export const DEFAULT_HOUSEHOLD_PRESETS: HouseholdPreset[] = [
  { label: 'Vegetables', amount: 100 },
  { label: 'Milk', amount: 60 },
  { label: 'Groceries', amount: 300 },
  { label: 'Cooking Gas', amount: 900 },
  { label: 'Bus / Transit', amount: 50 },
  { label: 'Tea & Snacks', amount: 40 },
];

const DEFAULT_PRESET_TRANSLATIONS: Record<SimpleLang, Record<string, string>> = {
  en: {},
  hi: {
    Vegetables: 'सब्ज़ी',
    Milk: 'दूध',
    Groceries: 'किराना',
    'Cooking Gas': 'गैस सिलेंडर',
    'Bus / Transit': 'बस / ऑटो',
    'Tea & Snacks': 'चाय-नाश्ता',
  },
  gu: {
    Vegetables: 'શાકભાજી',
    Milk: 'દૂધ',
    Groceries: 'કરિયાણું',
    'Cooking Gas': 'ગેસ સિલિન્ડર',
    'Bus / Transit': 'બસ / રિક્ષા',
    'Tea & Snacks': 'ચા-નાસ્તો',
  },
};

function getDisplayLabel(label: string, lang: SimpleLang = 'en'): string {
  return DEFAULT_PRESET_TRANSLATIONS[lang]?.[label] || label;
}

export function loadHouseholdPresets(vaultId: string): HouseholdPreset[] {
  if (typeof localStorage === 'undefined' || !vaultId) {
    return DEFAULT_HOUSEHOLD_PRESETS;
  }
  try {
    const raw = localStorage.getItem(`${PRESETS_KEY_PREFIX}${vaultId}`);
    if (!raw) return DEFAULT_HOUSEHOLD_PRESETS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_HOUSEHOLD_PRESETS;
    const clean = parsed
      .filter(
        (p): p is HouseholdPreset =>
          Boolean(p) &&
          typeof p.label === 'string' &&
          p.label.trim().length > 0 &&
          typeof p.amount === 'number' &&
          Number.isFinite(p.amount) &&
          p.amount > 0
      )
      .slice(0, MAX_PRESETS)
      .map((p) => ({ label: p.label.trim(), amount: round2(p.amount) }));
    return clean;
  } catch {
    return DEFAULT_HOUSEHOLD_PRESETS;
  }
}

export function saveHouseholdPresets(vaultId: string, presets: HouseholdPreset[]): void {
  if (typeof localStorage === 'undefined' || !vaultId) return;
  try {
    localStorage.setItem(
      `${PRESETS_KEY_PREFIX}${vaultId}`,
      JSON.stringify(presets.slice(0, MAX_PRESETS))
    );
  } catch {
    // ignore storage errors
  }
}

interface PresetChipsProps {
  vaultId: string;
  account: Account;
  numberFormat?: 'indian' | 'international';
  largeText?: boolean;
  lang?: SimpleLang;
  labels?: {
    title?: string;
    edit?: string;
    addPreset?: string;
    presetName?: string;
    presetAmount?: string;
    save?: string;
    cancel?: string;
  };
}

export const PresetChips: React.FC<PresetChipsProps> = ({
  vaultId,
  account,
  numberFormat = 'indian',
  largeText = false,
  lang = 'en',
  labels,
}) => {
  const {
    addTransaction,
    deleteTransaction,
    categories,
    addCategory,
    householdPrefs,
    updateHouseholdPrefs,
  } = useVault();
  const { toast } = useToast();

  const presets = getEffectivePresets(householdPrefs, vaultId);
  const [isSavingTx, setIsSavingTx] = useState(false);

  // Confirm / Edit Amount Sheet State
  const [confirmPreset, setConfirmPreset] = useState<HouseholdPreset | null>(null);
  const [confirmAmount, setConfirmAmount] = useState('');
  const amountInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!confirmPreset) return;
    const raf = requestAnimationFrame(() => {
      amountInputRef.current?.focus();
      amountInputRef.current?.select();
    });
    return () => cancelAnimationFrame(raf);
  }, [confirmPreset]);

  // Edit / Reorder Sheet State
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [draftPresets, setDraftPresets] = useState<HouseholdPreset[]>([]);
  const [focusIndex, setFocusIndex] = useState<number | null>(null);
  const [editError, setEditError] = useState('');

  // Long-press handling (tap saves immediately; hold >= 500ms opens edit for that chip)
  const longPressTimerRef = useRef<number | null>(null);
  const didLongPressRef = useRef(false);

  const openEditor = (targetIdx: number | null = null) => {
    setDraftPresets(presets.map((p) => ({ ...p })));
    setFocusIndex(targetIdx);
    setEditError('');
    setIsEditOpen(true);
  };

  const handleQuickExpense = async (preset: HouseholdPreset, customAmount?: number) => {
    if (isSavingTx) return;
    const finalAmount = round2(customAmount ?? preset.amount);
    if (!Number.isFinite(finalAmount) || finalAmount <= 0) return;
    setIsSavingTx(true);
    try {
      const resolvedCategoryId = await resolveOrCreateExpenseCategoryId(
        preset.label,
        categories,
        addCategory
      );

      const created = await addTransaction({
        date: formatDateISO(new Date()),
        amount: finalAmount,
        type: 'expense',
        currency: account.currency,
        accountId: account.id,
        categoryId: resolvedCategoryId,
        note: preset.label,
      });

      const formatted = formatCurrency(finalAmount, account.currency, numberFormat);
      tapFeedback();
      toast({
        message: `Saved ${preset.label} ${formatted}`,
        icon: <SuccessTick size={18} />,
        action: {
          label: 'Undo',
          onClick: async () => {
            await deleteTransaction(created.id);
          },
        },
      });
    } finally {
      setIsSavingTx(false);
    }
  };

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handlePointerDown = (idx: number) => {
    didLongPressRef.current = false;
    clearLongPress();
    longPressTimerRef.current = window.setTimeout(() => {
      didLongPressRef.current = true;
      openEditor(idx);
    }, 500);
  };

  const handlePointerUpOrCancel = () => {
    clearLongPress();
  };

  const handleChipClick = (preset: HouseholdPreset) => {
    if (didLongPressRef.current) {
      didLongPressRef.current = false;
      return;
    }
    setConfirmPreset(preset);
    setConfirmAmount(String(preset.amount));
  };

  const handleConfirmSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmPreset) return;
    const parsed = Number.parseFloat(confirmAmount);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    const targetPreset = confirmPreset;
    setConfirmPreset(null);
    await handleQuickExpense(targetPreset, parsed);
  };

  const handleMoveDraft = (idx: number, direction: -1 | 1) => {
    const target = idx + direction;
    if (target < 0 || target >= draftPresets.length) return;
    setDraftPresets((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const handleAddDraft = () => {
    if (draftPresets.length >= MAX_PRESETS) return;
    setDraftPresets((prev) => [...prev, { label: '', amount: 50 }]);
    setFocusIndex(draftPresets.length);
  };

  const handleDeleteDraft = (idx: number) => {
    setDraftPresets((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleResetDefaults = () => {
    setDraftPresets(DEFAULT_HOUSEHOLD_PRESETS.map((p) => ({ ...p })));
    setEditError('');
  };

  const handleSavePresets = async (e: React.FormEvent) => {
    e.preventDefault();
    const sanitized = draftPresets
      .map((p) => ({ label: p.label.trim(), amount: round2(Number(p.amount) || 0) }))
      .filter((p) => p.label.length > 0 || p.amount > 0);

    for (const p of sanitized) {
      if (!p.label) {
        setEditError('Please enter a label for every preset.');
        return;
      }
      if (!Number.isFinite(p.amount) || p.amount <= 0) {
        setEditError(`Enter a valid positive amount for "${p.label}".`);
        return;
      }
    }

    const finalPresets = sanitized.slice(0, MAX_PRESETS);
    await updateHouseholdPrefs({ presets: finalPresets });
    setIsEditOpen(false);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className={`font-bold text-muted ${largeText ? 'text-base' : 'text-xs uppercase tracking-wider'}`}>
            {labels?.title || 'Quick Expenses'}
          </span>
          <p className="text-xs text-muted">{tSimple(lang, 'presetsHint')}</p>
        </div>
        <button
          type="button"
          onClick={() => openEditor(null)}
          className="min-h-[48px] px-3 rounded-xl text-sm font-semibold text-pine-text hover:bg-moss flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <Pencil className="w-4 h-4" />
          <span>{labels?.edit || 'Edit'}</span>
        </button>
      </div>

      {presets.length === 0 ? (
        <button
          type="button"
          onClick={() => openEditor(null)}
          className="min-h-[48px] w-full rounded-xl border border-dashed border-line text-sm font-semibold text-muted hover:text-ink hover:border-pine cursor-pointer"
        >
          + {labels?.addPreset || 'Add quick buttons'}
        </button>
      ) : (
        <div className="flex flex-wrap gap-2">
          {presets.map((preset, idx) => (
            <button
              key={`${preset.label}-${idx}`}
              type="button"
              disabled={isSavingTx}
              onPointerDown={() => handlePointerDown(idx)}
              onPointerUp={handlePointerUpOrCancel}
              onPointerLeave={handlePointerUpOrCancel}
              onPointerCancel={handlePointerUpOrCancel}
              onContextMenu={(e) => {
                e.preventDefault();
                openEditor(idx);
              }}
              onClick={() => handleChipClick(preset)}
              className={`min-h-[48px] px-4 py-2 rounded-2xl border border-line bg-card2 hover:border-pine hover:bg-pine-soft/40 text-ink font-semibold flex items-center gap-2 cursor-pointer gl-press transition-colors select-none ${
                largeText ? 'text-lg' : 'text-sm'
              }`}
              title="Tap to add expense, hold to edit amount"
            >
              <span>{getDisplayLabel(preset.label, lang)}</span>
              <span className="font-mono font-bold text-pine-text">
                ~{formatCurrency(preset.amount, account.currency, numberFormat)}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Minimal Tap-to-Confirm / Edit Amount Modal */}
      {confirmPreset && (
        <Modal
          isOpen={Boolean(confirmPreset)}
          onClose={() => setConfirmPreset(null)}
          maxWidth="sm"
          swipeToClose
          title={tSimple(lang, 'confirmAmountTitle')}
        >
          <form onSubmit={handleConfirmSave} className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-base font-bold text-ink">
                {getDisplayLabel(confirmPreset.label, lang)}
              </span>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-moss text-ink">
                {account.name}
              </span>
            </div>

            <input
              ref={amountInputRef}
              type="number"
              inputMode="decimal"
              step="any"
              min="0.01"
              required
              value={confirmAmount}
              onChange={(e) => setConfirmAmount(e.target.value)}
              className="w-full rounded-2xl border border-line bg-card2 px-4 py-3 text-3xl font-mono font-extrabold text-center text-ink focus:outline-none focus:border-pine"
            />

            <div className="space-y-2">
              <Button
                type="submit"
                size="touch"
                className="w-full"
                disabled={isSavingTx || !(Number.parseFloat(confirmAmount) > 0)}
              >
                {tSimple(lang, 'saveAmountBtn', {
                  amount: formatCurrency(
                    Number.isFinite(Number.parseFloat(confirmAmount)) && Number.parseFloat(confirmAmount) > 0
                      ? Number.parseFloat(confirmAmount)
                      : 0,
                    account.currency,
                    numberFormat
                  ),
                })}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="touch"
                className="w-full"
                onClick={() => setConfirmPreset(null)}
              >
                {labels?.cancel || 'Cancel'}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Dynamic Edit / Reorder / Add / Delete Modal */}
      {isEditOpen && (
        <Modal
          isOpen={isEditOpen}
          onClose={() => setIsEditOpen(false)}
          maxWidth="md"
          swipeToClose
          title={labels?.title || 'Quick Expense Buttons'}
          description={`Add, edit, delete, or reorder up to ${MAX_PRESETS} quick buttons.`}
        >
          <form onSubmit={handleSavePresets} className="space-y-3">
            {editError && (
              <div className="p-3 rounded-xl bg-flare-soft border border-flare/30 text-flare-text text-sm font-medium">
                {editError}
              </div>
            )}

            <div className="space-y-2 max-h-[55dvh] overflow-y-auto pr-1 custom-scrollbar">
              {draftPresets.map((item, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-2xl bg-moss border border-line flex flex-col sm:flex-row sm:items-center gap-2"
                >
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <input
                      type="text"
                      value={item.label}
                      onChange={(e) =>
                        setDraftPresets((prev) =>
                          prev.map((p, i) => (i === idx ? { ...p, label: e.target.value } : p))
                        )
                      }
                      placeholder={labels?.presetName || 'Item name'}
                      className="flex-1 min-w-0 min-h-[48px] px-3 rounded-xl border border-line bg-card text-base text-ink"
                    />
                    <input
                      type="number"
                      min="1"
                      step="any"
                      value={item.amount || ''}
                      autoFocus={focusIndex === idx}
                      onChange={(e) =>
                        setDraftPresets((prev) =>
                          prev.map((p, i) =>
                            i === idx ? { ...p, amount: Number(e.target.value) } : p
                          )
                        )
                      }
                      placeholder={labels?.presetAmount || 'Amount'}
                      className="w-24 min-h-[48px] px-3 rounded-xl border border-line bg-card text-base font-mono font-bold text-ink text-right"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveDraft(idx, -1)}
                      className="min-w-[48px] min-h-[48px] rounded-xl border border-line bg-card text-muted hover:text-ink disabled:opacity-30 flex items-center justify-center cursor-pointer"
                      aria-label="Move up"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === draftPresets.length - 1}
                      onClick={() => handleMoveDraft(idx, 1)}
                      className="min-w-[48px] min-h-[48px] rounded-xl border border-line bg-card text-muted hover:text-ink disabled:opacity-30 flex items-center justify-center cursor-pointer"
                      aria-label="Move down"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteDraft(idx)}
                      className="min-w-[48px] min-h-[48px] rounded-xl border border-line bg-card text-muted hover:text-flare-text flex items-center justify-center cursor-pointer"
                      aria-label="Delete preset"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2 flex-wrap">
              <button
                type="button"
                disabled={draftPresets.length >= MAX_PRESETS}
                onClick={handleAddDraft}
                className="min-h-[48px] px-3.5 rounded-xl border border-dashed border-line text-sm font-bold text-pine-text hover:bg-moss disabled:opacity-40 flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>
                  {labels?.addPreset || 'Add button'} ({draftPresets.length}/{MAX_PRESETS})
                </span>
              </button>

              <button
                type="button"
                onClick={handleResetDefaults}
                className="min-h-[48px] px-3 rounded-xl text-sm font-semibold text-muted hover:text-ink flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Defaults</span>
              </button>
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-line">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setIsEditOpen(false)}
                className="flex-1 min-h-[48px]"
              >
                {labels?.cancel || 'Cancel'}
              </Button>
              <Button type="submit" variant="primary" className="flex-1 min-h-[48px]">
                {labels?.save || 'Save'}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
