export interface PasswordStrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  label: 'Very Weak' | 'Weak' | 'Fair' | 'Strong' | 'Very Strong';
  isShortOrAllDigits: boolean;
}

const COMMON_WEAK_PATTERNS = [
  '123456',
  '12345678',
  '123456789',
  'password',
  'qwerty',
  'admin',
  'welcome',
  'letmein',
  'growledger',
  'khataghar',
];

export interface UnlockFailState {
  count: number;
  lastAt: number;
}

export const UNLOCK_FAIL_TTL_MS = 15 * 60 * 1000;

/**
 * Pure exponential backoff calculator for failed vault unlock attempts.
 * Starts delaying at 5 consecutive failures: 2s, 4s, 8s, 16s, capped at 30s.
 */
export function unlockDelayMs(failCount: number): number {
  if (!Number.isFinite(failCount) || failCount < 5) return 0;
  const exponent = Math.floor(failCount) - 5;
  return Math.min(30000, 2000 * Math.pow(2, exponent));
}

/**
 * Parses stored unlock failure state from localStorage.
 * Supports both legacy plain-number strings and JSON { count, lastAt }.
 * Resets count to 0 if lastAt is older than 15 minutes.
 */
export function readFailState(raw: string | null, now: number = Date.now()): UnlockFailState {
  if (!raw) return { count: 0, lastAt: now };
  const trimmed = raw.trim();
  if (!trimmed) return { count: 0, lastAt: now };

  if (!trimmed.startsWith('{')) {
    const parsedNum = Number(trimmed);
    if (Number.isFinite(parsedNum) && parsedNum > 0) {
      return { count: Math.floor(parsedNum), lastAt: now };
    }
    return { count: 0, lastAt: now };
  }

  try {
    const parsed = JSON.parse(trimmed) as Partial<UnlockFailState>;
    const count = typeof parsed?.count === 'number' && Number.isFinite(parsed.count) && parsed.count > 0
      ? Math.floor(parsed.count)
      : 0;
    const lastAt = typeof parsed?.lastAt === 'number' && Number.isFinite(parsed.lastAt)
      ? parsed.lastAt
      : now;

    if (count === 0 || now - lastAt > UNLOCK_FAIL_TTL_MS) {
      return { count: 0, lastAt: now };
    }
    return { count, lastAt };
  } catch {
    return { count: 0, lastAt: now };
  }
}

/**
 * Computes the next unlock failure state after a wrong attempt.
 */
export function nextFailState(prev: UnlockFailState, now: number = Date.now()): UnlockFailState {
  const baseCount =
    prev.count > 0 && now - prev.lastAt <= UNLOCK_FAIL_TTL_MS
      ? Math.floor(prev.count)
      : 0;
  return { count: baseCount + 1, lastAt: now };
}

/**
 * Pure password strength evaluator returning a 0..4 score, human label,
 * and whether the password is short or all-digits (vulnerable to offline guessing).
 */
export function passwordStrength(pw: string): PasswordStrengthResult {
  const value = pw || '';
  const isAllDigits = /^\d+$/.test(value);
  const isShort = value.length < 8;
  const isShortOrAllDigits = value.length > 0 && (isShort || isAllDigits);

  if (!value) {
    return { score: 0, label: 'Very Weak', isShortOrAllDigits: false };
  }

  let points = 0;
  if (value.length >= 8) points += 1;
  if (value.length >= 12) points += 1;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) points += 1;
  if (/\d/.test(value)) points += 1;
  if (/[^a-zA-Z0-9]/.test(value)) points += 1;

  const lower = value.toLowerCase();
  const hasCommonPattern =
    COMMON_WEAK_PATTERNS.some((p) => lower.includes(p)) || /^(.)\1+$/.test(value);

  if (hasCommonPattern) {
    points = Math.max(0, points - 2);
  }

  // All digits under 8 chars (or pure short numeric PIN) is strictly weak
  if (isAllDigits && value.length < 8) {
    points = Math.min(points, 1);
  } else if (isAllDigits) {
    points = Math.min(points, 2);
  }

  const score = Math.min(4, Math.max(0, points)) as 0 | 1 | 2 | 3 | 4;
  const labels: Record<0 | 1 | 2 | 3 | 4, PasswordStrengthResult['label']> = {
    0: 'Very Weak',
    1: 'Weak',
    2: 'Fair',
    3: 'Strong',
    4: 'Very Strong',
  };

  return {
    score,
    label: labels[score],
    isShortOrAllDigits,
  };
}
