import test from 'node:test';
import assert from 'node:assert/strict';
import {
  contrastRatio,
  CUSTOM_ACCENT_SWATCHES,
  DEFAULT_CUSTOM_ACCENT,
  generateThemeTokens,
  sanitizeHexColor,
} from '../../utils/themeColor';

test('sanitizeHexColor validates 3-digit, 6-digit, and invalid strings safely', () => {
  assert.equal(sanitizeHexColor('#abc'), '#AABBCC');
  assert.equal(sanitizeHexColor('1d4ed8'), '#1D4ED8');
  assert.equal(sanitizeHexColor('not-a-color'), DEFAULT_CUSTOM_ACCENT);
  assert.equal(sanitizeHexColor('javascript:alert(1)'), DEFAULT_CUSTOM_ACCENT);
});

test('generateThemeTokens guarantees >= 4.5:1 WCAG AA contrast across light & dark modes', () => {
  const challengingInputs = [
    ...CUSTOM_ACCENT_SWATCHES,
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
  }
});
