import React, { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '../../utils/cn';

export interface HoldToConfirmButtonProps {
  onConfirm: () => void | Promise<void>;
  durationMs?: number;
  disabled?: boolean;
  isLoading?: boolean;
  label: string;
  holdingLabel?: string;
  className?: string;
  icon?: React.ReactNode;
}

export const HoldToConfirmButton: React.FC<HoldToConfirmButtonProps> = ({
  onConfirm,
  durationMs = 1200,
  disabled = false,
  isLoading = false,
  label,
  holdingLabel = 'Keep holding…',
  className,
  icon,
}) => {
  const [progress, setProgress] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const triggeredRef = useRef<boolean>(false);

  const cancelHold = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setIsHolding(false);
    setProgress(0);
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const startHold = useCallback(() => {
    if (disabled || isLoading || isHolding) return;
    triggeredRef.current = false;
    setIsHolding(true);
    startTimeRef.current = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTimeRef.current;
      const pct = Math.min(100, (elapsed / durationMs) * 100);
      setProgress(pct);
      if (pct >= 100) {
        if (!triggeredRef.current) {
          triggeredRef.current = true;
          if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
            try {
              navigator.vibrate(15);
            } catch {
              // ignore haptic errors
            }
          }
          cancelHold();
          void onConfirm();
        }
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [cancelHold, disabled, durationMs, isHolding, isLoading, onConfirm]);

  return (
    <button
      type="button"
      disabled={disabled || isLoading}
      onPointerDown={(e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        startHold();
      }}
      onPointerUp={cancelHold}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      onBlur={cancelHold}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault();
          startHold();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          cancelHold();
        }
      }}
      className={cn(
        'relative overflow-hidden select-none touch-none inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold border border-flare-500/40 bg-flare-600/15 text-flare-text transition-colors cursor-pointer disabled:opacity-45 disabled:pointer-events-none active:scale-[0.98]',
        className
      )}
    >
      <span
        aria-hidden="true"
        style={{ transform: `scaleX(${progress / 100})` }}
        className="pointer-events-none absolute inset-0 origin-left bg-flare-600 transition-none"
      />
      <span
        className={cn(
          'relative z-10 flex items-center justify-center gap-1.5 transition-colors duration-100',
          progress > 35 && 'text-white'
        )}
      >
        {isLoading ? (
          <span className="w-3.5 h-3.5 border-2 border-current/30 border-t-current rounded-full animate-spin" />
        ) : (
          icon
        )}
        <span>{isLoading ? 'Deleting…' : isHolding ? holdingLabel : label}</span>
      </span>
    </button>
  );
};
