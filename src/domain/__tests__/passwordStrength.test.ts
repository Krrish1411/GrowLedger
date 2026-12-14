import { describe, it, expect } from 'vitest';
import {
  passwordStrength,
  unlockDelayMs,
  readFailState,
  nextFailState,
  UNLOCK_FAIL_TTL_MS,
} from '../../utils/passwordStrength';

describe('unlockDelayMs exponential backoff', () => {
  it('returns 0ms for fewer than 5 failures', () => {
    expect(unlockDelayMs(0)).toBe(0);
    expect(unlockDelayMs(1)).toBe(0);
    expect(unlockDelayMs(4)).toBe(0);
  });

  it('doubles from 2s at 5 failures and caps at 30s', () => {
    expect(unlockDelayMs(5)).toBe(2000);
    expect(unlockDelayMs(6)).toBe(4000);
    expect(unlockDelayMs(7)).toBe(8000);
    expect(unlockDelayMs(8)).toBe(16000);
    expect(unlockDelayMs(9)).toBe(30000);
    expect(unlockDelayMs(20)).toBe(30000);
  });
});

describe('passwordStrength evaluator', () => {
  it('marks short or all-digit passwords under 8 chars as weak', () => {
    const pin = passwordStrength('482910');
    expect(pin.score).toBeLessThanOrEqual(1);
    expect(pin.isShortOrAllDigits).toBe(true);

    const common = passwordStrength('password');
    expect(common.score).toBeLessThanOrEqual(1);
  });

  it('scores strong mixed passphrases highly', () => {
    const strong = passwordStrength('PineLeaf#2026$Ledger');
    expect(strong.score).toBe(4);
    expect(strong.label).toBe('Very Strong');
    expect(strong.isShortOrAllDigits).toBe(false);
  });
});

describe('readFailState & nextFailState', () => {
  it('reads legacy plain-number strings as active failure count', () => {
    const now = 1_700_000_000_000;
    expect(readFailState('4', now)).toEqual({ count: 4, lastAt: now });
    expect(readFailState(null, now)).toEqual({ count: 0, lastAt: now });
  });

  it('expires stored failure count after 15 minutes', () => {
    const t0 = 1_700_000_000_000;
    const raw = JSON.stringify({ count: 7, lastAt: t0 });
    expect(readFailState(raw, t0 + UNLOCK_FAIL_TTL_MS - 1)).toEqual({ count: 7, lastAt: t0 });
    expect(readFailState(raw, t0 + UNLOCK_FAIL_TTL_MS + 1)).toEqual({
      count: 0,
      lastAt: t0 + UNLOCK_FAIL_TTL_MS + 1,
    });
  });

  it('increments within window and resets after expiry', () => {
    const t0 = 1_700_000_000_000;
    const first = nextFailState({ count: 4, lastAt: t0 }, t0 + 1000);
    expect(first).toEqual({ count: 5, lastAt: t0 + 1000 });
    expect(unlockDelayMs(first.count)).toBe(2000);

    const expired = nextFailState({ count: 7, lastAt: t0 }, t0 + UNLOCK_FAIL_TTL_MS + 5);
    expect(expired).toEqual({ count: 1, lastAt: t0 + UNLOCK_FAIL_TTL_MS + 5 });
    expect(unlockDelayMs(expired.count)).toBe(0);
  });
});
