import { describe, it, expect } from 'vitest';
import { parseStatementDate } from '../dates';

describe('parseStatementDate', () => {
  it('rejects impossible calendar dates', () => {
    expect(parseStatementDate('31/11/26')).toBeNull();
    expect(parseStatementDate('29/02/25')).toBeNull();
    expect(parseStatementDate('')).toBeNull();
  });

  it('accepts valid leap day and various statement formats', () => {
    expect(parseStatementDate('29/02/24')).toBe('2024-02-29');
    expect(parseStatementDate('5/12/26')).toBe('2026-12-05');
    expect(parseStatementDate('05-Dec-2026')).toBe('2026-12-05');
    expect(parseStatementDate('2026-12-05')).toBe('2026-12-05');
  });

  it('maps two-digit years 70-99 to 1900s and 00-69 to 2000s', () => {
    expect(parseStatementDate('15/08/99')).toBe('1999-08-15');
    expect(parseStatementDate('15/08/00')).toBe('2000-08-15');
  });
});
