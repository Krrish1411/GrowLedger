import { useCallback, useEffect, useRef, useState } from 'react';

export function useSlidingPill(
  activeKey: string,
  triggerKey?: unknown,
  trackVertical = false
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Record<string, HTMLElement | null>>({});
  const [pillStyle, setPillStyle] = useState<{
    transform: string;
    width: string;
    height?: string;
    opacity: number;
  }>({
    transform: 'translate3d(0px, 0, 0)',
    width: '0px',
    ...(trackVertical ? { height: '0px' } : {}),
    opacity: 0,
  });

  const registerItem = useCallback(
    (key: string) => (el: HTMLElement | null) => {
      itemRefs.current[key] = el;
    },
    []
  );

  const measure = useCallback(() => {
    const container = containerRef.current;
    const activeEl = itemRefs.current[activeKey];
    if (!container || !activeEl) {
      setPillStyle((prev) => (prev.opacity === 0 ? prev : { ...prev, opacity: 0 }));
      return;
    }
    const left = activeEl.offsetLeft;
    const width = activeEl.offsetWidth;
    if (trackVertical) {
      const top = activeEl.offsetTop;
      const height = activeEl.offsetHeight;
      setPillStyle({
        transform: `translate3d(${left}px, ${top}px, 0)`,
        width: `${width}px`,
        height: `${height}px`,
        opacity: width > 0 && height > 0 ? 1 : 0,
      });
      return;
    }
    setPillStyle({
      transform: `translate3d(${left}px, 0, 0)`,
      width: `${width}px`,
      opacity: width > 0 ? 1 : 0,
    });
  }, [activeKey, trackVertical]);

  useEffect(() => {
    const raf = window.requestAnimationFrame(measure);
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') {
      return () => window.cancelAnimationFrame(raf);
    }
    const ro = new ResizeObserver(() => measure());
    ro.observe(container);
    const activeEl = itemRefs.current[activeKey];
    if (activeEl) ro.observe(activeEl);
    return () => {
      window.cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [activeKey, triggerKey, measure]);

  return { containerRef, registerItem, pillStyle };
}
