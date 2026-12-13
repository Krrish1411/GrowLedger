import React from 'react';

interface SuccessTickProps {
  size?: number;
  className?: string;
  label?: string;
}

/**
 * Animated SVG check mark that draws in 400ms (renders static tick under reduced motion).
 */
export const SuccessTick: React.FC<SuccessTickProps> = ({
  size = 22,
  className = '',
  label = 'Saved',
}) => {
  return (
    <span
      role="img"
      aria-label={label}
      className={`inline-flex items-center justify-center rounded-full bg-pine-soft text-pine-text shrink-0 ${className}`}
      style={{ width: size + 8, height: size + 8 }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M5 13l4.5 4.5L19 7" className="gl-tick-path" />
      </svg>
    </span>
  );
};
