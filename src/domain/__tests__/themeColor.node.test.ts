import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACCENT_PRESETS,
  contrastRatio,
  CUSTOM_ACCENT_SWATCHES,
  DEFAULT_CUSTOM_ACCENT,
  generateThemeTokens,
  hslToHex,
  sanitizeHexColor,
} from '../../utils/themeColor';

test('sanitizeHexColor and hslToHex validate hex & numeric HSL inputs safely', () => {
  assert.equal(sanitizeHexColor('#abc'), '#AABBCC');
  assert.equal(sanitizeHexColor('1d4ed8'), '#1D4ED8');
  assert.equal(sanitizeHexColor('not-a-color'), DEFAULT_CUSTOM_ACCENT);
  assert.equal(sanitizeHexColor('javascript:alert(1)'), DEFAULT_CUSTOM_ACCENT);
  assert.equal(hslToHex(0, 100, 50), '#FF0000');
  assert.equal(hslToHex({ h: 240, s: 100, l: 50 }), '#0000FF');
  assert.equal(ACCENT_PRESETS.length, 6);
});

test('generateThemeTokens guarantees >= 4.5:1 WCAG AA (and >= 6.5:1 high-contrast) across light & dark modes', () => {
  const challengingInputs = [
    ...CUSTOM_ACCENT_SWATCHES,
    ...ACCENT_PRESETS.map((p) => p.hex),
    '#FFFF00', // bright yellow edge case
    '#FFFFFF', // pure white edge case
    '#000000', // pure black edge case
    '#FF99CC', // pastel pink
    '#0F766E',
  ];

  for (const hex of challengingInputs) {
    const light = generateThemeTokens(hex, 'light');
    assert.ok(
      light.accentContrastOnSurface >= 4.5,
      `Light pineText contrast failed for ${hex}: ${light.accentContrastOnSurface}`
    );
    assert.ok(
      light.buttonTextContrast >= 4.5,
      `Light button contrast failed for ${hex}: ${light.buttonTextContrast}`
    );
    assert.ok(
      contrastRatio(light.pine, '#FFFFFF') >= 4.5,
      `Light primary button vs white surface failed for ${hex}`
    );

    const dark = generateThemeTokens(hex, 'dark');
    assert.ok(
      dark.accentContrastOnSurface >= 4.5,
      `Dark pineText contrast failed for ${hex}: ${dark.accentContrastOnSurface}`
    );
    assert.ok(
      dark.buttonTextContrast >= 4.5,
      `Dark button contrast failed for ${hex}: ${dark.buttonTextContrast}`
    );

    const lightHC = generateThemeTokens(hex, 'light', true);
    assert.ok(
      lightHC.accentContrastOnSurface >= 6.5,
      `Light highContrast pineText failed for ${hex}: ${lightHC.accentContrastOnSurface}`
    );
    assert.ok(
      lightHC.buttonTextContrast >= 6.5,
      `Light highContrast button failed for ${hex}: ${lightHC.buttonTextContrast}`
    );

    const darkHC = generateThemeTokens(hex, 'dark', true);
    assert.ok(
      darkHC.accentContrastOnSurface >= 6.5,
      `Dark highContrast pineText failed for ${hex}: ${darkHC.accentContrastOnSurface}`
    );
    assert.ok(
      darkHC.buttonTextContrast >= 6.5,
      `Dark highContrast button failed for ${hex}: ${darkHC.buttonTextContrast}`
    );
  }
});
