import { describe, it, expect } from 'vitest';
import { computeIsNativeApp, computeIsPackagedNativeApp } from '../../utils/runtime';

describe('computeIsNativeApp', () => {
  it('returns false in a normal browser tab', () => {
    expect(computeIsNativeApp({})).toBe(false);
    expect(
      computeIsNativeApp({
        isCapacitorNative: false,
        hasElectronAPI: false,
        isStandaloneMedia: false,
        isNavigatorStandalone: false,
      })
    ).toBe(false);
  });

  it('returns true for Capacitor native', () => {
    expect(computeIsNativeApp({ isCapacitorNative: true })).toBe(true);
    expect(computeIsPackagedNativeApp({ isCapacitorNative: true })).toBe(true);
  });

  it('returns true for Electron desktop', () => {
    expect(computeIsNativeApp({ hasElectronAPI: true })).toBe(true);
    expect(computeIsPackagedNativeApp({ hasElectronAPI: true })).toBe(true);
  });

  it('returns true for standalone media query (installed PWA)', () => {
    expect(computeIsNativeApp({ isStandaloneMedia: true })).toBe(true);
    expect(computeIsPackagedNativeApp({ isStandaloneMedia: true })).toBe(false);
  });

  it('returns true for navigator.standalone (iOS home screen PWA)', () => {
    expect(computeIsNativeApp({ isNavigatorStandalone: true })).toBe(true);
    expect(computeIsPackagedNativeApp({ isNavigatorStandalone: true })).toBe(false);
  });
});
