import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '../../utils/cn';

import { useBodyScrollLock } from '../../utils/scrollLock';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  description?: string;
  children: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl';
  /** If true, clicking the backdrop does NOT close the modal */
  preventBackdropClose?: boolean;
  /** Optional mobile (<640px) swipe-down on the header to dismiss */
  swipeToClose?: boolean;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  description,
  children,
  maxWidth = 'md',
  preventBackdropClose = false,
  swipeToClose = false,
}) => {
  const titleId = useId();
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const modalContainerRef = useRef<HTMLDivElement>(null);
  const previousActiveElementRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragStateRef = useRef<{ startY: number; startTime: number; pointerId: number } | null>(null);

  useBodyScrollLock(isOpen);

  useEffect(() => {
    setDragY(0);
    setIsDragging(false);
    dragStateRef.current = null;
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    previousActiveElementRef.current = document.activeElement as HTMLElement | null;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current();
        return;
      }

      if (e.key === 'Tab' && modalContainerRef.current) {
        const focusable = Array.from(
          modalContainerRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null);
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (e.shiftKey) {
          if (!active || active === first || !modalContainerRef.current.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else if (!active || active === last || !modalContainerRef.current.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);

    // Focus initial element ONLY once when opening
    const timer = setTimeout(() => {
      if (!modalContainerRef.current) return;
      if (
        document.activeElement &&
        modalContainerRef.current.contains(document.activeElement) &&
        document.activeElement !== closeButtonRef.current
      ) {
        return;
      }
      const focusTarget = modalContainerRef.current.querySelector<HTMLElement>(
        '[autofocus], input:not([disabled]):not([type="hidden"]), textarea:not([disabled]), select:not([disabled])'
      );
      if (focusTarget) {
        focusTarget.focus();
      } else if (closeButtonRef.current) {
        closeButtonRef.current.focus();
      }
    }, 50);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown, true);
      previousActiveElementRef.current?.focus();
    };
  }, [isOpen]); // Only depends on isOpen, NOT onClose, preventing focus stealing on re-renders

  if (!isOpen) return null;

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  const handleHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!swipeToClose || typeof window === 'undefined' || window.innerWidth >= 640) return;
    if ((e.target as HTMLElement).closest('button, a, input, select, textarea')) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragStateRef.current = {
      startY: e.clientY,
      startTime: performance.now(),
      pointerId: e.pointerId,
    };
    setIsDragging(true);
  };

  const handleHeaderPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current;
    if (!state || e.pointerId !== state.pointerId) return;
    const rawDelta = e.clientY - state.startY;
    const clamped = rawDelta < 0 ? Math.max(-14, rawDelta * 0.15) : rawDelta;
    setDragY(clamped);
  };

  const finishHeaderDrag = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const state = dragStateRef.current;
    if (!state || e.pointerId !== state.pointerId) return;
    const delta = Math.max(0, e.clientY - state.startY);
    const elapsed = Math.max(1, performance.now() - state.startTime);
    const velocity = delta / elapsed;
    dragStateRef.current = null;
    setIsDragging(false);
    setDragY(0);

    if (!cancelled && (delta > 90 || (delta > 28 && velocity > 0.55))) {
      onCloseRef.current();
    }
  };

  const maxWidthClasses = {
    sm: 'max-w-sm',
    md: 'max-w-md sm:max-w-lg',
    lg: 'max-w-lg sm:max-w-xl lg:max-w-2xl',
    xl: 'max-w-xl sm:max-w-2xl lg:max-w-3xl',
    '2xl': 'max-w-2xl sm:max-w-3xl lg:max-w-4xl',
    '3xl': 'max-w-3xl sm:max-w-4xl lg:max-w-5xl',
    '4xl': 'max-w-4xl sm:max-w-5xl lg:max-w-6xl',
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? titleId : undefined}
      className={cn(
        'fixed inset-0 z-[100] flex flex-col items-center overflow-hidden modal-contain',
        swipeToClose ? 'justify-end sm:justify-center p-0 sm:p-4' : 'justify-center p-3 sm:p-4'
      )}
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 md:backdrop-blur-sm transition-opacity animate-in fade-in duration-150"
        onClick={preventBackdropClose ? undefined : onClose}
        aria-hidden="true"
      />

      <div
        data-modal-panel="true"
        ref={modalContainerRef}
        style={
          swipeToClose && dragY !== 0
            ? {
                transform: `translateY(${dragY}px)`,
                transition:
                  !isDragging && !prefersReducedMotion
                    ? 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)'
                    : 'none',
              }
            : undefined
        }
        className={cn(
          'relative z-10 w-full flex flex-col text-left overflow-hidden',
          'gl-modal-enter max-h-[92%] sm:max-h-[90%]',
          swipeToClose ? 'rounded-t-3xl sm:rounded-2xl' : 'rounded-2xl',
          'bg-card border border-line shadow-card',
          swipeToClose ? 'px-4 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:p-6' : 'p-4 sm:p-6',
          maxWidthClasses[maxWidth]
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          onPointerDown={handleHeaderPointerDown}
          onPointerMove={handleHeaderPointerMove}
          onPointerUp={(e) => finishHeaderDrag(e, false)}
          onPointerCancel={(e) => finishHeaderDrag(e, true)}
          className={cn(
            'shrink-0 pb-3 mb-3 sm:pb-4 sm:mb-4 border-b border-line',
            swipeToClose && 'touch-none sm:touch-auto select-none sm:select-auto'
          )}
        >
          {swipeToClose && (
            <div
              className="sm:hidden w-10 h-1 rounded-full bg-line mx-auto -mt-1.5 mb-3"
              aria-hidden="true"
            />
          )}
          <div className="flex items-start justify-between">
            <div className="pr-4">
              {title && (
                <h3
                  id={titleId}
                  className="text-base font-bold font-display text-ink tracking-tight"
                >
                  {title}
                </h3>
              )}
              {description && (
                <p className="gl-modal-desc text-xs sm:text-sm text-muted mt-1 leading-snug">
                  {description}
                </p>
              )}
            </div>
            <button
              ref={closeButtonRef}
              onClick={onClose}
              aria-label="Close dialog"
              className="flex-shrink-0 inline-flex items-center justify-center min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-xl text-muted hover:text-ink hover:bg-moss transition-colors cursor-pointer -mt-2 -mr-2 sm:-mt-1 sm:-mr-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div
          className="overflow-y-auto overscroll-contain min-h-0 flex-1 -mx-1 px-1 pb-2"
          onFocus={(e) => {
            const target = e.target as HTMLElement;
            if (
              target &&
              (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') &&
              typeof target.scrollIntoView === 'function'
            ) {
              window.setTimeout(() => {
                target.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
              }, 180);
            }
          }}
        >
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
};
