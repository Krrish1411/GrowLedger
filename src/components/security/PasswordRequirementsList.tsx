import React from 'react';
import { Check, Circle } from 'lucide-react';
import { getPasswordRuleChecks } from '../../services/crypto';
import { cn } from '../../utils/cn';

interface PasswordRequirementsListProps {
  password: string;
  confirmPassword?: string;
  className?: string;
}

/**
 * Always-visible live checklist of Master Password requirements so users know
 * exact rules (10+ chars, upper, lower, number, symbol, match) before typing.
 */
export const PasswordRequirementsList: React.FC<PasswordRequirementsListProps> = ({
  password,
  confirmPassword,
  className,
}) => {
  const checks = getPasswordRuleChecks(password);
  const showMatchRow = confirmPassword !== undefined;
  const passwordsMatch = Boolean(password) && password === confirmPassword;

  const rows: Array<{ key: string; label: string; met: boolean }> = [
    { key: 'len', label: 'At least 10 characters', met: checks.minLength },
    { key: 'upper', label: 'Uppercase letter (A-Z)', met: checks.hasUpper },
    { key: 'lower', label: 'Lowercase letter (a-z)', met: checks.hasLower },
    { key: 'num', label: 'Number (0-9)', met: checks.hasNumber },
    { key: 'sym', label: 'Special symbol (!@#$…)', met: checks.hasSymbol },
  ];

  if (showMatchRow) {
    rows.push({
      key: 'match',
      label: 'Both passwords match',
      met: passwordsMatch,
    });
  }

  return (
    <div
      className={cn(
        'rounded-xl border border-line bg-moss/40 px-3 py-2.5 space-y-1.5',
        className
      )}
    >
      <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
        Password Requirements
      </p>
      <div className="grid grid-cols-1 xs:grid-cols-2 gap-x-3 gap-y-1">
        {rows.map((row) => (
          <div
            key={row.key}
            className={cn(
              'flex items-center gap-1.5 text-xs transition-colors',
              row.met
                ? 'text-pine-700 dark:text-pine-400 font-semibold'
                : 'text-muted'
            )}
          >
            {row.met ? (
              <Check className="w-3.5 h-3.5 shrink-0 stroke-[2.5]" />
            ) : (
              <Circle className="w-3 h-3 shrink-0 opacity-50" />
            )}
            <span>{row.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
