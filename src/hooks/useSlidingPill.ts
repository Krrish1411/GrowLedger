import { useCallback, useEffect, useRef, useState } from 'react';

export function useSlidingPill(activeKey: string) {
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Record<string, HTMLElement | null>>({});
  const [pillStyle, setPillStyle] = useState<{
    transform: string;
    width: string;
    opacity: number;
  }>({
    transform: 'translate3d(0px, 0, 0)',
    width: '0px',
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
    setPillStyle({
      transform: `translate3d(${left}px, 0, 0)`,
      width: `${width}px`,
      opacity: width > 0 ? 1 : 0,
    });
  }, [activeKey]);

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
  }, [activeKey, measure]);

  return { containerRef, registerItem, pillStyle };
}
