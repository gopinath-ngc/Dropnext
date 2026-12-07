import React from 'react';

export interface BadgeProps {
  tone?: 'blue' | 'purple' | 'navy' | 'success' | 'warning' | 'error' | 'neutral';
  children: React.ReactNode;
  className?: string;
}

const TONE_MAP: Record<NonNullable<BadgeProps['tone']>, string> = {
  blue: 'bg-dn-blue/10 text-dn-blue border-dn-blue/20',
  purple: 'bg-dn-purple/10 text-dn-purple border-dn-purple/20',
  navy: 'bg-dn-navy/10 text-dn-navy border-dn-navy/15',
  success: 'bg-dn-success/10 text-emerald-700 border-dn-success/25',
  warning: 'bg-dn-warning/15 text-amber-800 border-dn-warning/30',
  error: 'bg-dn-error/10 text-red-700 border-dn-error/25',
  neutral: 'bg-dn-surface-muted text-dn-muted border-dn-border',
};

export const Badge: React.FC<BadgeProps> = ({ tone = 'blue', children, className = '' }) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${TONE_MAP[tone]} ${className}`}
    >
      {children}
    </span>
  );
};
