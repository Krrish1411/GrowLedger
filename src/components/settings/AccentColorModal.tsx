import React, { useEffect, useMemo, useState } from 'react';
import { Check, RotateCcw, Sparkles, ShieldCheck } from 'lucide-react';
import { Modal } from '../common/Modal';
import { useTheme } from '../../context/ThemeContext';
import {
  ACCENT_PRESETS,
  generateThemeTokens,
  hexToRgb,
  hslToHex,
  rgbToHsl,
  sanitizeHexColor,
} from '../../utils/themeColor';

interface AccentColorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const BOTANICAL_PINE_HEX = ACCENT_PRESETS[0].hex;

export const AccentColorModal: React.FC<AccentColorModalProps> = ({ isOpen, onClose }) => {
  const {
    customAccentHex,
    highContrast,
    effectiveTheme,
    setCustomAccentHex,
    setHighContrast,
    setPalette,
  } = useTheme();

  const [draftHex, setDraftHex] = useState(customAccentHex);
  const [hexInput, setHexInput] = useState(customAccentHex);
  const [draftHighContrast, setDraftHighContrast] = useState(highContrast);

  useEffect(() => {
    if (!isOpen) return;
    const clean = sanitizeHexColor(customAccentHex, BOTANICAL_PINE_HEX);
    setDraftHex(clean);
    setHexInput(clean);
    setDraftHighContrast(highContrast);
  }, [isOpen, customAccentHex, highContrast]);

  const draftHsl = useMemo(() => rgbToHsl(hexToRgb(draftHex)), [draftHex]);

  const draftTokens = useMemo(
    () => generateThemeTokens(draftHex, effectiveTheme, draftHighContrast),
    [draftHex, effectiveTheme, draftHighContrast]
  );

  const minContrast = Math.min(
    draftTokens.accentContrastOnSurface,
    draftTokens.buttonTextContrast
  );
  const wcagTier = minContrast >= 7.0 ? 'WCAG AAA' : minContrast >= 4.5 ? 'WCAG AA' : 'Auto';

  const handleSelectHex = (hex: string) => {
    const clean = sanitizeHexColor(hex, draftHex);
    setDraftHex(clean);
    setHexInput(clean);
  };

  const handleHueChange = (nextHue: number) => {
    const safeL = Math.max(24, Math.min(68, draftHsl.l));
    const safeS = Math.max(15, draftHsl.s);
    handleSelectHex(hslToHex(nextHue, safeS, safeL));
  };

  const handleSaturationChange = (nextSat: number) => {
    const safeL = Math.max(24, Math.min(68, draftHsl.l));
    handleSelectHex(hslToHex(draftHsl.h, nextSat, safeL));
  };

  const handleReset = () => {
    handleSelectHex(BOTANICAL_PINE_HEX);
    setDraftHighContrast(false);
  };

  const handleApply = () => {
    setCustomAccentHex(draftHex);
    setHighContrast(draftHighContrast);
    setPalette('custom');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Accent Color & Readability Engine"
      description="Pick any accent color. Our contrast engine automatically tunes text, button, and badge luminance so your vault stays crisp and legible."
      maxWidth="lg"
    >
      <div className="space-y-4 pr-0.5">
        {/* Section 1: Quick Presets */}
        <div className="space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-muted">
            Quick Presets
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {ACCENT_PRESETS.map((preset) => {
              const isSelected = draftHex.toUpperCase() === preset.hex.toUpperCase();
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectHex(preset.hex)}
                  className={`px-3 py-2 rounded-full border text-xs font-bold flex items-center gap-2 transition-all cursor-pointer min-w-0 ${
                    isSelected
                      ? 'border-pine bg-pine-soft/70 text-ink ring-2 ring-pine/30'
                      : 'border-line bg-card2/50 text-ink hover:border-pine/50'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/40 shadow-2xs"
                    style={{ backgroundColor: preset.hex }}
                  />
                  <span className="truncate">{preset.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Section 2: Color Picker & Sliders */}
        <div className="rounded-2xl border border-line bg-card2/40 p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="color"
                value={draftHex}
                onChange={(e) => handleSelectHex(e.target.value)}
                aria-label="Pick accent color"
                className="w-12 h-9 rounded-xl border border-line bg-card p-0.5 cursor-pointer shrink-0"
              />
              <div>
                <div className="text-xs font-bold text-ink">Color Picker</div>
                <div className="text-xs text-muted">Tap swatch or enter hex</div>
              </div>
            </label>

            <input
              type="text"
              value={hexInput}
              onChange={(e) => {
                const val = e.target.value;
                setHexInput(val);
                if (/^#?[0-9a-fA-F]{6}$/.test(val.trim())) {
                  setDraftHex(sanitizeHexColor(val, draftHex));
                }
              }}
              onBlur={() => handleSelectHex(hexInput)}
              maxLength={7}
              aria-label="Accent hex code"
              className="w-28 rounded-xl border border-line bg-card px-3 py-1.5 text-xs font-mono font-bold text-ink uppercase outline-none focus:border-pine"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-muted">Hue</span>
                <span className="font-mono font-bold text-ink">{draftHsl.h}°</span>
              </div>
              <input
                type="range"
                min={0}
                max={360}
                value={draftHsl.h}
                onChange={(e) => handleHueChange(Number(e.target.value))}
                aria-label="Hue slider"
                className="w-full accent-pine cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-muted">Saturation</span>
                <span className="font-mono font-bold text-ink">{draftHsl.s}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={draftHsl.s}
                onChange={(e) => handleSaturationChange(Number(e.target.value))}
                aria-label="Saturation slider"
                className="w-full accent-pine cursor-pointer"
              />
            </div>
          </div>

          <label className="flex items-start justify-between gap-3 pt-3 border-t border-line/70 cursor-pointer">
            <div className="min-w-0">
              <div className="text-xs font-bold text-ink">High-Contrast Readability Mode</div>
              <div className="text-xs text-muted mt-0.5 leading-relaxed">
                Boosts border definition, muted label brightness, and enforces ≥ 6.5:1 accent contrast.
              </div>
            </div>
            <input
              type="checkbox"
              checked={draftHighContrast}
              onChange={(e) => setDraftHighContrast(e.target.checked)}
              aria-label="High-Contrast Readability Mode"
              className="w-4 h-4 mt-0.5 rounded accent-pine shrink-0 cursor-pointer"
            />
          </label>
        </div>

        {/* Section 3: Live Readability Preview Box */}
        <div
          className="rounded-2xl border-2 p-4 space-y-3"
          style={{
            borderColor: draftTokens.pine,
            backgroundColor: draftTokens.pineSoft,
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-ink">
              <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: draftTokens.pineText }} />
              <span>Live Readability Preview</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span
                className="px-2 py-0.5 rounded-full font-mono font-bold"
                style={{
                  backgroundColor: draftTokens.pine,
                  color: draftTokens.onAccentText,
                }}
              >
                {wcagTier} · {minContrast.toFixed(2)}:1
              </span>
              <span className="font-semibold" style={{ color: draftTokens.pineText }}>
                Auto-tuned for legibility
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-card border border-line p-3 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="px-3.5 py-1.5 rounded-xl text-xs font-bold shadow-xs inline-flex items-center gap-1.5"
                style={{
                  backgroundColor: draftTokens.pine,
                  color: draftTokens.onAccentText,
                }}
              >
                Primary Action
              </span>
              <span
                className="px-2.5 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1"
                style={{
                  backgroundColor: draftTokens.pineSoft,
                  color: draftTokens.pineText,
                }}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Vault Encrypted · AES-256</span>
              </span>
            </div>

            <span className="text-xs font-mono text-muted">
              Button contrast {draftTokens.buttonTextContrast.toFixed(2)}:1
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-2 border-t border-line flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="px-3 py-2 rounded-xl border border-line bg-card2 hover:bg-moss text-xs font-semibold text-muted hover:text-ink inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Botanical Pine</span>
          </button>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl border border-line hover:bg-moss text-xs font-semibold text-ink cursor-pointer transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleApply}
              style={{ backgroundColor: draftHex, color: draftTokens.onAccentText }}
              className="px-4 py-2 rounded-xl text-xs font-bold shadow-btn inline-flex items-center gap-1.5 cursor-pointer transition-all hover:opacity-95"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Apply Accent</span>
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
