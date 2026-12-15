import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

interface HighlightNavState {
  highlightId?: string;
  [key: string]: unknown;
}

interface UseHighlightNavigationOptions {
  /**
   * Optional hook invoked as soon as a highlightId is received from route state,
   * before scrolling. Useful when a view must switch tabs or clear filters so the
   * target `[data-record-id]` becomes mounted in the DOM.
   */
  onLocate?: (id: string) => void;
  durationMs?: number;
}

/**
 * Consumes `location.state.highlightId` (set by Document Hub or Command Palette),
 * clears the one-shot navigation state, smoothly scrolls the matching
 * `[data-record-id="<id>"]` element into view, and exposes `highlightedId` for
 * temporary visual emphasis.
 */
export function useHighlightNavigation(options?: UseHighlightNavigationOptions) {
  const location = useLocation();
  const navigate = useNavigate();
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const onLocateRef = useRef(options?.onLocate);
  onLocateRef.current = options?.onLocate;
  const durationMs = options?.durationMs ?? 3200;

  useEffect(() => {
    const state = location.state as HighlightNavState | null;
    const targetId = state?.highlightId;
    if (!targetId) return;

    setHighlightedId(targetId);
    onLocateRef.current?.(targetId);

    // Strip one-shot highlightId so reloads/back navigation don't re-trigger it
    const restState = { ...state };
    delete restState.highlightId;
    const nextState = Object.keys(restState).length > 0 ? restState : null;
    navigate(`${location.pathname}${location.search}`, {
      replace: true,
      state: nextState,
    });
  }, [location.pathname, location.search, location.state, navigate]);

  useEffect(() => {
    if (!highlightedId) return;

    let cancelled = false;
    let attempt = 0;
    const maxAttempts = 10;
    let retryTimer: number | null = null;

    const findAndScroll = () => {
      if (cancelled) return;
      const candidates = document.querySelectorAll('[data-record-id]');
      let fallbackMatch: Element | null = null;
      let visibleMatch: Element | null = null;
      for (const el of candidates) {
        if (el.getAttribute('data-record-id') === highlightedId) {
          if (!fallbackMatch) fallbackMatch = el;
          if (el.getClientRects().length > 0) {
            visibleMatch = el;
            break;
          }
        }
      }

      const match = visibleMatch || fallbackMatch;
      if (match) {
        match.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }

      attempt += 1;
      if (attempt < maxAttempts) {
        retryTimer = window.setTimeout(findAndScroll, 65);
      }
    };

    const rafId = window.requestAnimationFrame(findAndScroll);
    const clearTimer = window.setTimeout(() => {
      setHighlightedId((prev) => (prev === highlightedId ? null : prev));
    }, durationMs);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      if (retryTimer !== null) window.clearTimeout(retryTimer);
      window.clearTimeout(clearTimer);
    };
  }, [highlightedId, durationMs]);

  return {
    highlightedId,
    clearHighlight: () => setHighlightedId(null),
  };
}
