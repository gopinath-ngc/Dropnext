import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:
    'bg-dn-blue text-white shadow-blue-glow hover:bg-dn-blue-hover active:translate-y-[0.5px] focus-visible:ring-dn-blue/40',
  secondary:
    'bg-dn-navy text-white hover:bg-dn-ink active:translate-y-[0.5px] focus-visible:ring-dn-navy/35',
  outline:
    'border border-dn-border bg-white text-dn-navy hover:border-dn-blue/40 hover:bg-dn-bg focus-visible:ring-dn-blue/30',
  ghost:
    'bg-transparent text-dn-ink hover:bg-dn-surface-muted focus-visible:ring-dn-blue/25',
  danger:
    'bg-dn-error text-white hover:bg-red-600 focus-visible:ring-dn-error/35',
};

const SIZE_CLASSES: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'h-9 px-3.5 text-sm rounded-xl gap-1.5',
  md: 'h-11 px-5 text-sm font-semibold rounded-xl gap-2',
  lg: 'h-12 px-6 text-base font-semibold rounded-2xl gap-2.5',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  leftIcon,
  rightIcon,
  className = '',
  children,
  type = 'button',
  ...props
}) => {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-4 disabled:cursor-not-allowed disabled:opacity-50 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {leftIcon && <span className="inline-flex shrink-0 items-center">{leftIcon}</span>}
      <span>{children}</span>
      {rightIcon && <span className="inline-flex shrink-0 items-center">{rightIcon}</span>}
    </button>
  );
};
