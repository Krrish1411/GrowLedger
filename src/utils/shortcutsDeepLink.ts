export type AppLaunchShortcutAction = 'expense' | 'income' | 'people' | 'privacy';

export const PENDING_SHORTCUT_KEY = 'growledger_pending_shortcut';
export const SHORTCUT_EVENT_NAME = 'growledger:shortcut';

const VALID_ACTIONS = new Set<AppLaunchShortcutAction>([
  'expense',
  'income',
  'people',
  'privacy',
]);

/**
 * Parses growledger://shortcut/<action> URLs emitted by Android home-screen static shortcuts.
 */
export function parseShortcutUrl(url?: string | null): AppLaunchShortcutAction | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim().toLowerCase();
  const match = trimmed.match(/^growledger:\/\/shortcut\/([a-z0-9_-]+)/i);
  if (!match) return null;
  const candidate = match[1] as AppLaunchShortcutAction;
  return VALID_ACTIONS.has(candidate) ? candidate : null;
}

export function storePendingShortcut(action: AppLaunchShortcutAction): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(PENDING_SHORTCUT_KEY, action);
  } catch {
    // ignore storage errors
  }
  try {
    window.dispatchEvent(new CustomEvent<AppLaunchShortcutAction>(SHORTCUT_EVENT_NAME, { detail: action }));
  } catch {
    // ignore event errors
  }
}

export function peekPendingShortcut(): AppLaunchShortcutAction | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(PENDING_SHORTCUT_KEY) as AppLaunchShortcutAction | null;
    return raw && VALID_ACTIONS.has(raw) ? raw : null;
  } catch {
    return null;
  }
}

export function consumePendingShortcut(): AppLaunchShortcutAction | null {
  if (typeof window === 'undefined') return null;
  const action = peekPendingShortcut();
  try {
    sessionStorage.removeItem(PENDING_SHORTCUT_KEY);
  } catch {
    // ignore storage errors
  }
  return action;
}
