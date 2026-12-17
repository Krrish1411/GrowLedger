import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '../../utils/cn';

export interface TabItem {
  id: string;
  label: string;
  count?: number;
  icon?: React.ReactNode;
}

export interface TabsProps {
  tabs: TabItem[];
  activeTab: string;
  onChange: (id: string) => void;
  className?: string;
}

export const Tabs: React.FC<TabsProps> = ({ tabs, activeTab, onChange, className }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const [pillStyle, setPillStyle] = useState<{ left: number; width: number }>({ left: 0, width: 0 });

  const measurePill = useCallback(() => {
    const activeEl = buttonRefs.current.get(activeTab);
    if (!activeEl) {
      setPillStyle({ left: 0, width: 0 });
      return;
    }
    setPillStyle({
      left: activeEl.offsetLeft,
      width: activeEl.offsetWidth,
    });
  }, [activeTab]);

  useLayoutEffect(() => {
    measurePill();
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => measurePill());
    ro.observe(container);
    return () => ro.disconnect();
  }, [measurePill, tabs]);

  return (
    <div
      ref={containerRef}
      className={cn('relative inline-flex space-x-1 p-1 bg-slate-100 dark:bg-navy-900 rounded-xl', className)}
    >
      {pillStyle.width > 0 && (
        <span
          aria-hidden="true"
          style={{
            transform: `translate3d(${pillStyle.left}px, 0, 0)`,
            width: `${pillStyle.width}px`,
          }}
          className="pointer-events-none absolute top-1 bottom-1 left-0 rounded-lg bg-card shadow-sm border border-line/60 transition-[transform,width] duration-200 ease-out motion-reduce:transition-none"
        />
      )}
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              if (el) buttonRefs.current.set(tab.id, el);
              else buttonRefs.current.delete(tab.id);
            }}
            onClick={() => onChange(tab.id)}
            className={cn(
              'relative z-10 flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 select-none cursor-pointer',
              isActive
                ? 'text-ink dark:text-pine-text font-semibold'
                : 'text-muted hover:text-ink'
            )}
          >
            {tab.icon}
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className={cn(
                  'text-xs px-1.5 py-0.2 rounded-full',
                  isActive
                    ? 'bg-brand-100 dark:bg-brand-950/80 text-brand-700 dark:text-brand-300'
                    : 'bg-slate-200 dark:bg-navy-800 text-slate-600 dark:text-slate-400'
                )}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};
