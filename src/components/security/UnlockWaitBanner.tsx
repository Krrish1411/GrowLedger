import React, { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const UnlockWaitBanner: React.FC = () => {
  const { unlockWaitUntil } = useAuth();
  const [secondsLeft, setSecondsLeft] = useState<number>(0);

  useEffect(() => {
    if (!unlockWaitUntil) {
      setSecondsLeft(0);
      return;
    }

    const updateRemaining = () => {
      const diffMs = unlockWaitUntil - Date.now();
      if (diffMs <= 0) {
        setSecondsLeft(0);
      } else {
        setSecondsLeft(Math.ceil(diffMs / 1000));
      }
    };

    updateRemaining();
    const timer = window.setInterval(updateRemaining, 250);
    return () => window.clearInterval(timer);
  }, [unlockWaitUntil]);

  if (!unlockWaitUntil || secondsLeft <= 0) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-3 left-1/2 -translate-x-1/2 z-[120] w-[calc(100%-1.5rem)] max-w-md px-4 py-3 rounded-2xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/95 text-amber-900 dark:text-amber-100 shadow-lg flex items-center gap-3 motion-reduce:transition-none"
    >
      <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
        <Clock className="w-4 h-4" />
      </div>
      <p className="text-xs sm:text-sm font-semibold leading-snug">
        Wrong password. Please wait <span className="font-mono font-bold">{secondsLeft}s</span> before trying again.
      </p>
    </div>
  );
};
