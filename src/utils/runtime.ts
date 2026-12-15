import { Capacitor } from '@capacitor/core';

export interface RuntimeEnvSnapshot {
  isCapacitorNative?: boolean;
  hasElectronAPI?: boolean;
  isStandaloneMedia?: boolean;
  isNavigatorStandalone?: boolean;
}

/**
 * Pure runtime detector for unit testing.
 * Returns true for Capacitor native apps, Electron desktop apps, or installed standalone PWAs.
 */
export function computeIsNativeApp(env: RuntimeEnvSnapshot): boolean {
  return Boolean(
    env.isCapacitorNative ||
      env.hasElectronAPI ||
      env.isStandaloneMedia ||
      env.isNavigatorStandalone
  );
}

/**
 * Pure detector for packaged native apps only (Capacitor or Electron, excluding standalone PWA).
 */
export function computeIsPackagedNativeApp(env: RuntimeEnvSnapshot): boolean {
  return Boolean(env.isCapacitorNative || env.hasElectronAPI);
}

/**
 * True when running inside Capacitor Android/iOS, Electron desktop, or an installed standalone PWA.
 */
export function isNativeApp(): boolean {
  try {
    const win = typeof window !== 'undefined' ? window : undefined;
    const nav = typeof navigator !== 'undefined' ? navigator : undefined;
    return computeIsNativeApp({
      isCapacitorNative: typeof Capacitor?.isNativePlatform === 'function' && Capacitor.isNativePlatform(),
      hasElectronAPI: Boolean((win as unknown as { electronAPI?: unknown } | undefined)?.electronAPI),
      isStandaloneMedia: Boolean(
        typeof win?.matchMedia === 'function' && win.matchMedia('(display-mode: standalone)').matches
      ),
      isNavigatorStandalone: (nav as unknown as { standalone?: boolean } | undefined)?.standalone === true,
    });
  } catch {
    return false;
  }
}

/**
 * True only inside packaged native shells (Capacitor or Electron), not standalone browser PWAs.
 */
export function isPackagedNativeApp(): boolean {
  try {
    const win = typeof window !== 'undefined' ? window : undefined;
    return computeIsPackagedNativeApp({
      isCapacitorNative: typeof Capacitor?.isNativePlatform === 'function' && Capacitor.isNativePlatform(),
      hasElectronAPI: Boolean((win as unknown as { electronAPI?: unknown } | undefined)?.electronAPI),
    });
  } catch {
    return false;
  }
}

/**
 * True on native mobile platforms or narrow coarse-pointer touch screens where desktop keyboard shortcuts are irrelevant.
 */
export function isTouchOrMobileViewport(): boolean {
  try {
    if (typeof Capacitor?.isNativePlatform === 'function' && Capacitor.isNativePlatform()) {
      return true;
    }
    if (typeof window !== 'undefined') {
      const isCoarse = Boolean(window.matchMedia?.('(pointer: coarse)')?.matches);
      if (isCoarse && window.innerWidth < 1024) return true;
      if (window.innerWidth < 768) return true;
    }
    return false;
  } catch {
    return false;
  }
}

