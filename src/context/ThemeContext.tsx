import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_CUSTOM_ACCENT,
  generateThemeTokens,
  sanitizeHexColor,
} from '../utils/themeColor';

export type CuratedPalette = 'pine' | 'neel' | 'gulal' | 'custom';
export type ColorMode = 'light' | 'dark' | 'system';

// Backward-compatible union for legacy callers
export type ThemePalette =
  | CuratedPalette
  | 'ember'
  | 'night'
  | 'ocean'
  | 'dusk'
  | 'sand'
  | 'berry'
  | 'graphite'
  | 'tokyo-oled';

export type Theme = ThemePalette | 'dark' | 'light' | 'system';

const PALETTE_STORAGE_KEY = 'khata_ghar_palette';
const MODE_STORAGE_KEY = 'khata_ghar_mode';
const CUSTOM_ACCENT_STORAGE_KEY = 'growledger_custom_accent_hex';
const HIGH_CONTRAST_STORAGE_KEY = 'growledger_high_contrast_mode';

const CUSTOM_CSS_VAR_KEYS = [
  '--pine',
  '--pine-strong',
  '--pine-soft',
  '--pine-text',
  '--on-accent',
  '--hero-a',
  '--hero-b',
  '--hero-c',
];

interface ThemeContextType {
  theme: Theme;
  effectiveTheme: 'dark' | 'light';
  currentPalette: ThemePalette;
  palette: CuratedPalette;
  mode: ColorMode;
  customAccentHex: string;
  highContrast: boolean;
  setTheme: (theme: Theme) => void;
  setPalette: (palette: CuratedPalette) => void;
  setMode: (mode: ColorMode) => void;
  setCustomAccentHex: (hex: string) => void;
  setHighContrast: (enabled: boolean) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

function mapLegacyTheme(saved: string | null): { palette: CuratedPalette; mode: ColorMode } {
  if (!saved || saved === 'pine' || saved === 'light' || saved === 'sand' || saved === 'ember') {
    return { palette: 'pine', mode: 'light' };
  }
  if (saved === 'night' || saved === 'dark' || saved === 'graphite' || saved === 'tokyo-oled') {
    return { palette: 'pine', mode: 'dark' };
  }
  if (saved === 'ocean') return { palette: 'neel', mode: 'light' };
  if (saved === 'dusk') return { palette: 'neel', mode: 'dark' };
  if (saved === 'berry') return { palette: 'gulal', mode: 'dark' };
  if (saved === 'system') return { palette: 'pine', mode: 'system' };
  if (saved === 'neel' || saved === 'gulal' || saved === 'custom') return { palette: saved, mode: 'light' };
  return { palette: 'pine', mode: 'light' };
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [palette, setPaletteState] = useState<CuratedPalette>(() => {
    const savedPal = localStorage.getItem(PALETTE_STORAGE_KEY) as CuratedPalette | null;
    if (savedPal === 'pine' || savedPal === 'neel' || savedPal === 'gulal' || savedPal === 'custom') {
      return savedPal;
    }
    return mapLegacyTheme(localStorage.getItem('khata_ghar_theme')).palette;
  });

  const [mode, setModeState] = useState<ColorMode>(() => {
    const savedMode = localStorage.getItem(MODE_STORAGE_KEY) as ColorMode | null;
    if (savedMode === 'light' || savedMode === 'dark' || savedMode === 'system') return savedMode;
    return mapLegacyTheme(localStorage.getItem('khata_ghar_theme')).mode;
  });

  const [customAccentHex, setCustomAccentHexState] = useState<string>(() =>
    sanitizeHexColor(localStorage.getItem(CUSTOM_ACCENT_STORAGE_KEY), DEFAULT_CUSTOM_ACCENT)
  );

  const [highContrast, setHighContrastState] = useState<boolean>(
    () => localStorage.getItem(HIGH_CONTRAST_STORAGE_KEY) === 'true'
  );

  const [effectiveTheme, setEffectiveTheme] = useState<'dark' | 'light'>('light');

  useEffect(() => {
    const root = document.documentElement;

    const apply = () => {
      const resolvedDark =
        mode === 'system'
          ? window.matchMedia('(prefers-color-scheme: dark)').matches
          : mode === 'dark';
      const resolvedMode: 'light' | 'dark' = resolvedDark ? 'dark' : 'light';

      setEffectiveTheme(resolvedMode);
      root.setAttribute('data-mode', resolvedMode);
      root.setAttribute('data-theme', resolvedDark ? 'night' : palette);
      root.setAttribute('data-high-contrast', highContrast ? 'true' : 'false');

      if (palette === 'pine') {
        root.removeAttribute('data-ui');
      } else {
        root.setAttribute('data-ui', palette);
      }

      if (palette === 'custom') {
        const tokens = generateThemeTokens(customAccentHex, resolvedMode, highContrast);
        root.style.setProperty('--pine', tokens.pine);
        root.style.setProperty('--pine-strong', tokens.pineStrong);
        root.style.setProperty('--pine-soft', tokens.pineSoft);
        root.style.setProperty('--pine-text', tokens.pineText);
        root.style.setProperty('--on-accent', tokens.onAccentText);
        root.style.setProperty('--hero-a', tokens.heroA);
        root.style.setProperty('--hero-b', tokens.heroB);
        root.style.setProperty('--hero-c', tokens.heroC);
      } else {
        for (const prop of CUSTOM_CSS_VAR_KEYS) {
          root.style.removeProperty(prop);
        }
      }

      if (resolvedDark) {
        root.classList.add('dark');
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#0a0f0c');
      } else {
        root.classList.remove('dark');
        const meta =
          palette === 'custom'
            ? generateThemeTokens(customAccentHex, 'light', highContrast).heroA
            : palette === 'neel'
            ? '#4338CA'
            : palette === 'gulal'
            ? '#962069'
            : '#0E5138';
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', meta);
      }
    };

    apply();

    if (mode === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', apply);
      return () => mq.removeEventListener('change', apply);
    }
  }, [palette, mode, customAccentHex, highContrast]);

  const setPalette = (next: CuratedPalette) => {
    setPaletteState(next);
    localStorage.setItem(PALETTE_STORAGE_KEY, next);
  };

  const setMode = (next: ColorMode) => {
    setModeState(next);
    localStorage.setItem(MODE_STORAGE_KEY, next);
  };

  const setCustomAccentHex = (hex: string) => {
    const clean = sanitizeHexColor(hex, DEFAULT_CUSTOM_ACCENT);
    setCustomAccentHexState(clean);
    localStorage.setItem(CUSTOM_ACCENT_STORAGE_KEY, clean);
    if (palette !== 'custom') {
      setPaletteState('custom');
      localStorage.setItem(PALETTE_STORAGE_KEY, 'custom');
    }
  };

  const setHighContrast = (enabled: boolean) => {
    setHighContrastState(enabled);
    localStorage.setItem(HIGH_CONTRAST_STORAGE_KEY, String(enabled));
  };

  const setTheme = (newTheme: Theme) => {
    localStorage.setItem('khata_ghar_theme', newTheme);
    const mapped = mapLegacyTheme(newTheme);
    setPaletteState(mapped.palette);
    setModeState(mapped.mode);
    localStorage.setItem(PALETTE_STORAGE_KEY, mapped.palette);
    localStorage.setItem(MODE_STORAGE_KEY, mapped.mode);
  };

  return (
    <ThemeContext.Provider
      value={{
        theme: mode === 'dark' ? 'night' : palette,
        effectiveTheme,
        currentPalette: palette,
        palette,
        mode,
        customAccentHex,
        highContrast,
        setTheme,
        setPalette,
        setMode,
        setCustomAccentHex,
        setHighContrast,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
