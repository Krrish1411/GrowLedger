/**
 * Custom Accent Color & WCAG AA/AAA Auto-Contrast Token Engine
 * Sanitizes arbitrary hex colors and derives Light + Dark CSS variables
 * maintaining >= 4.5:1 (or >= 6.5:1 in High-Contrast mode) text contrast.
 */

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface HSL {
  h: number; // 0..360
  s: number; // 0..100
  l: number; // 0..100
}

export interface GeneratedAccentTokens {
  accentHex: string;
  pine: string;
  pineStrong: string;
  pineSoft: string;
  pineText: string;
  onAccentText: string;
  heroA: string;
  heroB: string;
  heroC: string;
  accentContrastOnSurface: number;
  buttonTextContrast: number;
}

export interface AccentPreset {
  id: string;
  name: string;
  hex: string;
}

export const ACCENT_PRESETS: AccentPreset[] = [
  { id: 'pine', name: 'Botanical Pine', hex: '#0E7C5B' },
  { id: 'cyan', name: 'Luma Cyan', hex: '#0EA5E9' },
  { id: 'violet', name: 'Proton Violet', hex: '#7C3AED' },
  { id: 'indigo', name: 'Linear Indigo', hex: '#4F46E5' },
  { id: 'amber', name: 'Amber Gold', hex: '#D97706' },
  { id: 'rose', name: 'Crimson Rose', hex: '#E11D48' },
];

export const DEFAULT_CUSTOM_ACCENT = '#0F766E';

export const CUSTOM_ACCENT_SWATCHES = [
  '#0F766E', // Deep Teal
  '#1D4ED8', // Royal Cobalt
  '#7C3AED', // Plum Violet
  '#BE185D', // Crimson Rose
  '#B45309', // Warm Amber
  '#047857', // Emerald
  '#334155', // Slate Ink
  '#0369A1', // Cerulean
];

export function sanitizeHexColor(raw: string | null | undefined, fallback: string = DEFAULT_CUSTOM_ACCENT): string {
  if (!raw || typeof raw !== 'string') return fallback;
  let cleaned = raw.trim().toUpperCase();
  if (!cleaned.startsWith('#')) cleaned = `#${cleaned}`;
  if (/^#[0-9A-F]{3}$/.test(cleaned)) {
    const r = cleaned[1];
    const g = cleaned[2];
    const b = cleaned[3];
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  if (/^#[0-9A-F]{6}$/.test(cleaned)) {
    return cleaned;
  }
  return fallback;
}

export function hexToRgb(hex: string): RGB {
  const safe = sanitizeHexColor(hex);
  const num = parseInt(safe.slice(1), 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHex({ r, g, b }: RGB): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, '0').toUpperCase())
      .join('')
  );
}

export function rgbToHsl({ r, g, b }: RGB): HSL {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  const l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));

  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }

  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

export function hslToRgb({ h, s, l }: HSL): RGB {
  const hn = ((h % 360) + 360) % 360;
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;

  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;

  if (hn < 60) [r1, g1, b1] = [c, x, 0];
  else if (hn < 120) [r1, g1, b1] = [x, c, 0];
  else if (hn < 180) [r1, g1, b1] = [0, c, x];
  else if (hn < 240) [r1, g1, b1] = [0, x, c];
  else if (hn < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];

  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255),
  };
}

export function hslToHex(hsl: HSL): string;
export function hslToHex(h: number, s: number, l: number): string;
export function hslToHex(hslOrH: HSL | number, s?: number, l?: number): string {
  const hsl: HSL =
    typeof hslOrH === 'number'
      ? { h: hslOrH, s: s ?? 50, l: l ?? 50 }
      : hslOrH;
  return rgbToHex(hslToRgb(hsl));
}

function channelLuminance(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return 0.2126 * channelLuminance(r) + 0.7152 * channelLuminance(g) + 0.0722 * channelLuminance(b);
}

export function contrastRatio(hexA: string, hexB: string): number {
  const lA = relativeLuminance(hexA);
  const lB = relativeLuminance(hexB);
  const lighter = Math.max(lA, lB);
  const darker = Math.min(lA, lB);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Adjusts lightness of `hsl` until contrast against `bgHex` (and optional button text) reaches `minRatio`.
 */
function tuneLightnessForContrast(
  hsl: HSL,
  bgHex: string,
  direction: 'darker' | 'lighter',
  minRatio = 4.6,
  ensureButtonTextMinRatio = 0
): string {
  let candidate = { ...hsl };
  let hex = hslToHex(candidate);
  for (let i = 0; i < 50; i += 1) {
    const surfaceOk = contrastRatio(hex, bgHex) >= minRatio;
    const btnOk =
      ensureButtonTextMinRatio <= 0 ||
      contrastRatio(pickReadableTextOnBg(hex), hex) >= ensureButtonTextMinRatio;
    if (surfaceOk && btnOk) {
      return hex;
    }
    if (direction === 'darker') {
      if (candidate.l <= 4) break;
      candidate = { ...candidate, l: Math.max(4, candidate.l - 2) };
    } else {
      if (candidate.l >= 96) break;
      candidate = { ...candidate, l: Math.min(96, candidate.l + 2) };
    }
    hex = hslToHex(candidate);
  }
  return hex;
}

export function pickReadableTextOnBg(bgHex: string): '#FFFFFF' | '#0F172A' {
  const whiteRatio = contrastRatio('#FFFFFF', bgHex);
  const darkRatio = contrastRatio('#0F172A', bgHex);
  return whiteRatio >= darkRatio ? '#FFFFFF' : '#0F172A';
}

export function generateThemeTokens(
  rawHex: string,
  mode: 'light' | 'dark',
  highContrast: boolean = false
): GeneratedAccentTokens {
  const accentHex = sanitizeHexColor(rawHex);
  const baseHsl = rgbToHsl(hexToRgb(accentHex));
  const targetSurfaceMin = highContrast ? 6.6 : 4.55;
  const targetTextMin = highContrast ? 6.6 : 5.2;
  const targetButtonMin = highContrast ? 6.6 : 4.55;

  if (mode === 'light') {
    const surfaceBg = '#FFFFFF';
    const primaryHsl: HSL = {
      h: baseHsl.h,
      s: Math.max(30, Math.min(88, baseHsl.s)),
      l: Math.max(20, Math.min(48, baseHsl.l)),
    };
    const pine = tuneLightnessForContrast(primaryHsl, surfaceBg, 'darker', targetSurfaceMin, targetButtonMin);
    const pineHsl = rgbToHsl(hexToRgb(pine));
    const pineStrong = hslToHex({ h: pineHsl.h, s: pineHsl.s, l: Math.max(12, pineHsl.l - 9) });
    const pineSoft = hslToHex({ h: pineHsl.h, s: Math.max(24, Math.min(60, pineHsl.s)), l: 94 });
    const pineText = tuneLightnessForContrast(pineHsl, surfaceBg, 'darker', targetTextMin);
    const onAccentText = pickReadableTextOnBg(pine);

    const heroA = hslToHex({ h: pineHsl.h, s: Math.min(65, pineHsl.s), l: Math.max(14, pineHsl.l - 12) });
    const heroB = hslToHex({ h: (pineHsl.h + 12) % 360, s: Math.min(68, pineHsl.s + 6), l: Math.max(20, pineHsl.l - 4) });
    const heroC = hslToHex({ h: (pineHsl.h + 24) % 360, s: Math.min(62, pineHsl.s), l: Math.min(44, pineHsl.l + 8) });

    return {
      accentHex,
      pine,
      pineStrong,
      pineSoft,
      pineText,
      onAccentText,
      heroA,
      heroB,
      heroC,
      accentContrastOnSurface: Number(contrastRatio(pineText, surfaceBg).toFixed(2)),
      buttonTextContrast: Number(contrastRatio(onAccentText, pine).toFixed(2)),
    };
  }

  // Dark mode
  const darkSurfaceBg = '#141B2D';
  const darkAccentHsl: HSL = {
    h: baseHsl.h,
    s: Math.max(38, Math.min(86, baseHsl.s)),
    l: Math.max(54, Math.min(72, baseHsl.l < 52 ? 62 : baseHsl.l)),
  };
  const pine = tuneLightnessForContrast(
    darkAccentHsl,
    darkSurfaceBg,
    'lighter',
    highContrast ? 6.6 : 4.6,
    targetButtonMin
  );
  const pineHsl = rgbToHsl(hexToRgb(pine));
  const pineStrong = hslToHex({ h: pineHsl.h, s: pineHsl.s, l: Math.min(86, pineHsl.l + 10) });
  const { r, g, b } = hexToRgb(pine);
  const pineSoft = `rgba(${r}, ${g}, ${b}, 0.16)`;
  const pineText = tuneLightnessForContrast(pineHsl, darkSurfaceBg, 'lighter', targetTextMin);
  const onAccentText = pickReadableTextOnBg(pine);

  const heroA = hslToHex({ h: pineHsl.h, s: Math.min(60, pineHsl.s), l: 11 });
  const heroB = hslToHex({ h: (pineHsl.h + 12) % 360, s: Math.min(62, pineHsl.s), l: 17 });
  const heroC = hslToHex({ h: (pineHsl.h + 24) % 360, s: Math.min(58, pineHsl.s), l: 24 });

  return {
    accentHex,
    pine,
    pineStrong,
    pineSoft,
    pineText,
    onAccentText,
    heroA,
    heroB,
    heroC,
    accentContrastOnSurface: Number(contrastRatio(pineText, darkSurfaceBg).toFixed(2)),
    buttonTextContrast: Number(contrastRatio(onAccentText, pine).toFixed(2)),
  };
}
