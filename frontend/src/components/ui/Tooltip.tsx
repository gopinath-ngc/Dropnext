import React, { useState } from 'react';
import { HelpCircle } from 'lucide-react';

export interface TooltipProps {
  content: string;
  label?: string;
}

export const Tooltip: React.FC<TooltipProps> = ({ content, label = 'More information' }) => {
  const [open, setOpen] = useState(false);

  return (
    <span
      className="relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-label={label}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex h-5 w-5 items-center justify-center rounded-full text-dn-muted transition-colors hover:bg-dn-surface-muted hover:text-dn-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dn-blue/40"
      >
        <HelpCircle className="h-3.5 w-3.5" />
      </button>

      {open && (
        <span
          role="tooltip"
          className="absolute bottom-full left-1/2 z-40 mb-2 w-64 -translate-x-1/2 rounded-xl border border-dn-border bg-dn-navy px-3 py-2 text-xs font-normal leading-relaxed text-white shadow-editorial-lg"
        >
          {content}
        </span>
      )}
    </span>
  );
};
