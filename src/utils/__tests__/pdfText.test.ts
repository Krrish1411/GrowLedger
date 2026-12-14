import { describe, it, expect } from 'vitest';
import { pdfSafeText } from '../pdfText';

describe('pdfSafeText', () => {
  it('replaces Unicode comparison, dash, currency, bullet, check, and quote symbols', () => {
    expect(pdfSafeText('≥ 30% and ≤ 70%')).toBe('>= 30% and <= 70%');
    expect(pdfSafeText('Assets − Liabilities')).toBe('Assets - Liabilities');
    expect(pdfSafeText('₹1,25,000 • ✓ “Clean” ‘Note’ — Done')).toBe(
      'Rs.1,25,000 - OK "Clean" \'Note\' - Done'
    );
  });

  it('strips unsupported characters above U+00FF', () => {
    expect(pdfSafeText('Score 🎉 100%')).toBe('Score  100%');
  });
});
