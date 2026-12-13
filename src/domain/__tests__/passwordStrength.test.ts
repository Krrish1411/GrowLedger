import { describe, it, expect } from 'vitest';
import { passwordStrength, unlockDelayMs } from '../../utils/passwordStrength';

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
