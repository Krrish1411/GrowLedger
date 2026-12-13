/**
 * Subtle tactile vibration feedback on supported devices when motion is not reduced.
 */
export function tapFeedback(durationMs: number = 25): void {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return;
  try {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    if (typeof navigator.vibrate === 'function') {
      navigator.vibrate(durationMs);
    }
  } catch {
    // ignore unsupported environments
  }
}
