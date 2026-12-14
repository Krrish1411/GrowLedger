/**
 * Sanitizes strings for built-in jsPDF Helvetica/WinAnsi fonts so Unicode symbols
 * (₹, ≥, ≤, −, –, —, •, ✓, curly quotes) render cleanly instead of garbled glyphs.
 */
export function pdfSafeText(input: string | number | null | undefined): string {
  if (input === null || input === undefined) return '';
  let out = String(input);
  out = out
    .replace(/≥/g, '>=')
    .replace(/≤/g, '<=')
    .replace(/[\u2212\u2013\u2014]/g, '-')
    .replace(/•/g, '-')
    .replace(/₹/g, 'Rs.')
    .replace(/✓/g, 'OK')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"');
  // Strip any remaining non-WinAnsi (> U+00FF) characters
  let cleaned = '';
  for (let i = 0; i < out.length; i++) {
    const code = out.charCodeAt(i);
    if (code <= 0x00ff) {
      cleaned += out[i];
    }
  }
  return cleaned;
}
