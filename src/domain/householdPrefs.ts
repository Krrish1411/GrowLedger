import type { HouseholdPrefsRecord, HouseholdPresetItem, HouseholdReminderPref } from '../types';
import { getWeeklyHouseholdBudget } from './envelope';
import { round2 } from './fx';
import { getSimpleLang, type SimpleLang } from '../i18n/simple';

const PRESETS_KEY_PREFIX = 'growledger_household_presets_';
const REMINDER_KEY_PREFIX = 'growledger_household_reminder_';
const LAST_COUNT_KEY_PREFIX = 'growledger_household_lastcount_';
const SIMPLE_LANG_KEY = 'growledger_simple_lang';
const MAX_PRESETS = 12;

export const DEFAULT_HOUSEHOLD_PRESET_ITEMS: HouseholdPresetItem[] = [
  { label: 'Vegetables', amount: 100 },
  { label: 'Milk', amount: 60 },
  { label: 'Groceries', amount: 300 },
  { label: 'Cooking Gas', amount: 900 },
  { label: 'Bus / Transit', amount: 50 },
  { label: 'Tea & Snacks', amount: 40 },
];

export type HouseholdPrefsPatch = Partial<
  Omit<HouseholdPrefsRecord, 'id' | 'vaultId' | 'updatedAt'>
>;

export function householdPrefsRecordId(vaultId: string): string {
  return `household_prefs_${vaultId}`;
}

export function mergeHouseholdPrefs(
  current: HouseholdPrefsRecord | undefined,
  vaultId: string,
  patch: HouseholdPrefsPatch,
  nowISO: string = new Date().toISOString()
): HouseholdPrefsRecord {
  return {
    id: current?.id || householdPrefsRecordId(vaultId),
    vaultId,
    weeklyHouseholdBudget: current?.weeklyHouseholdBudget,
    presets: current?.presets,
    reminder: current?.reminder,
    simpleLang: current?.simpleLang,
    lastCountedAt: current?.lastCountedAt,
    ...patch,
    updatedAt: nowISO,
  };
}

export function readLegacyLocalStoragePresets(vaultId: string): HouseholdPresetItem[] | undefined {
  if (typeof localStorage === 'undefined' || !vaultId) return undefined;
  try {
    const raw = localStorage.getItem(`${PRESETS_KEY_PREFIX}${vaultId}`);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return undefined;
    return parsed
      .filter(
        (p): p is HouseholdPresetItem =>
          Boolean(p) &&
          typeof p.label === 'string' &&
          p.label.trim().length > 0 &&
          typeof p.amount === 'number' &&
          Number.isFinite(p.amount) &&
          p.amount > 0
      )
      .slice(0, MAX_PRESETS)
      .map((p) => ({ label: p.label.trim(), amount: round2(p.amount) }));
  } catch {
    return undefined;
  }
}

export function readLegacyLocalStorageReminder(vaultId: string): HouseholdReminderPref | undefined {
  if (typeof localStorage === 'undefined' || !vaultId) return undefined;
  try {
    const raw = localStorage.getItem(`${REMINDER_KEY_PREFIX}${vaultId}`);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw);
    return {
      enabled: Boolean(parsed?.enabled),
      time:
        typeof parsed?.time === 'string' && /^\d{2}:\d{2}$/.test(parsed.time)
          ? parsed.time
          : '20:00',
    };
  } catch {
    return undefined;
  }
}

export function readLegacyLocalStorageLastCount(vaultId: string): string | undefined {
  if (typeof localStorage === 'undefined' || !vaultId) return undefined;
  try {
    const raw = localStorage.getItem(`${LAST_COUNT_KEY_PREFIX}${vaultId}`);
    return raw && raw.trim() ? raw.trim() : undefined;
  } catch {
    return undefined;
  }
}

export function readLegacySimpleLang(): SimpleLang | undefined {
  if (typeof localStorage === 'undefined') return undefined;
  try {
    const raw = localStorage.getItem(SIMPLE_LANG_KEY);
    if (raw === 'en' || raw === 'hi' || raw === 'gu') return raw;
  } catch {
    // ignore
  }
  return undefined;
}

/**
 * One-time migration helper: gathers any legacy localStorage household settings for `vaultId`.
 */
export function buildMigratedHouseholdPrefs(
  vaultId: string,
  nowISO: string = new Date().toISOString()
): HouseholdPrefsRecord | undefined {
  const legacyBudget = getWeeklyHouseholdBudget(vaultId);
  const legacyPresets = readLegacyLocalStoragePresets(vaultId);
  const legacyReminder = readLegacyLocalStorageReminder(vaultId);
  const legacyLang = readLegacySimpleLang();
  const legacyLastCount = readLegacyLocalStorageLastCount(vaultId);

  if (
    legacyBudget <= 0 &&
    legacyPresets === undefined &&
    legacyReminder === undefined &&
    legacyLang === undefined &&
    legacyLastCount === undefined
  ) {
    return undefined;
  }

  return {
    id: householdPrefsRecordId(vaultId),
    vaultId,
    ...(legacyBudget > 0 ? { weeklyHouseholdBudget: legacyBudget } : {}),
    ...(legacyPresets !== undefined ? { presets: legacyPresets } : {}),
    ...(legacyReminder !== undefined ? { reminder: legacyReminder } : {}),
    ...(legacyLang !== undefined ? { simpleLang: legacyLang } : {}),
    ...(legacyLastCount !== undefined ? { lastCountedAt: legacyLastCount } : {}),
    updatedAt: nowISO,
  };
}

export function getEffectiveWeeklyBudget(
  prefs: HouseholdPrefsRecord | undefined,
  vaultId: string
): number {
  if (typeof prefs?.weeklyHouseholdBudget === 'number') {
    return prefs.weeklyHouseholdBudget > 0 ? round2(prefs.weeklyHouseholdBudget) : 0;
  }
  return getWeeklyHouseholdBudget(vaultId);
}

export function getEffectivePresets(
  prefs: HouseholdPrefsRecord | undefined,
  vaultId: string
): HouseholdPresetItem[] {
  if (Array.isArray(prefs?.presets)) {
    return prefs.presets;
  }
  return readLegacyLocalStoragePresets(vaultId) ?? DEFAULT_HOUSEHOLD_PRESET_ITEMS;
}

export function getEffectiveReminder(
  prefs: HouseholdPrefsRecord | undefined,
  vaultId: string
): HouseholdReminderPref {
  if (prefs?.reminder) return prefs.reminder;
  return readLegacyLocalStorageReminder(vaultId) ?? { enabled: false, time: '20:00' };
}

export function getEffectiveSimpleLang(prefs: HouseholdPrefsRecord | undefined): SimpleLang {
  if (prefs?.simpleLang === 'en' || prefs?.simpleLang === 'hi' || prefs?.simpleLang === 'gu') {
    return prefs.simpleLang;
  }
  return getSimpleLang();
}

export function getEffectiveLastCountedAt(
  prefs: HouseholdPrefsRecord | undefined,
  vaultId: string
): string | null {
  if (prefs?.lastCountedAt) return prefs.lastCountedAt;
  return readLegacyLocalStorageLastCount(vaultId) ?? null;
}

function toUtcDayMs(input: Date | string): number | null {
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) return null;
    return Date.UTC(input.getFullYear(), input.getMonth(), input.getDate());
  }
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input.trim());
  if (m) {
    const y = Number(m[1]);
    const mo = Number(m[2]) - 1;
    const d = Number(m[3]);
    return Date.UTC(y, mo, d);
  }
  const parsed = new Date(input);
  if (Number.isNaN(parsed.getTime())) return null;
  return Date.UTC(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
}

/**
 * Returns whole calendar days since `lastISO` was counted, or null if never counted.
 */
export function daysSinceCount(
  lastISO: string | null | undefined,
  today: Date | string = new Date()
): number | null {
  if (!lastISO || !lastISO.trim()) return null;
  const lastMs = toUtcDayMs(lastISO);
  const todayMs = toUtcDayMs(today);
  if (lastMs === null || todayMs === null) return null;
  return Math.max(0, Math.floor((todayMs - lastMs) / 86400000));
}
