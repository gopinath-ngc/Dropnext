import React, { useId } from 'react';

export interface DropNextLogoProps {
  /** 'full' renders icon + wordmark; 'icon' renders only the mark */
  mode?: 'full' | 'icon';
  /** 'light' is for light backgrounds (dark navy text); 'dark' is for dark navy backgrounds (white text) */
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: { icon: 32, text: 'text-lg', tagline: 'text-[10px]' },
  md: { icon: 40, text: 'text-xl', tagline: 'text-[11px]' },
  lg: { icon: 48, text: 'text-2xl', tagline: 'text-xs' },
} as const;

/**
 * Original DropNext brand mark:
 * A sleek paper plane fused with a forward-moving directional arrow in DropNext Blue (#3978F6)
 * and Secondary Purple (#7050E8).
 */
export const DropNextLogo: React.FC<DropNextLogoProps> = ({
  mode = 'full',
  variant = 'light',
  size = 'md',
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const gradMainId = `dn-logo-main-${uid}`;
  const gradFoldId = `dn-logo-fold-${uid}`;
  const gradBadgeId = `dn-logo-badge-${uid}`;

  const dims = SIZE_MAP[size];
  const isDark = variant === 'dark';

  return (
    <span className={`inline-flex items-center gap-3 select-none ${className}`}>
      <svg
        width={dims.icon}
        height={dims.icon}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="DropNext logo mark"
        className="shrink-0"
      >
        <defs>
          <linearGradient id={gradBadgeId} x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={isDark ? '#1D2B59' : '#111A3A'} />
            <stop offset="100%" stopColor={isDark ? '#24346B' : '#1B2854'} />
          </linearGradient>
          <linearGradient id={gradMainId} x1="10" y1="36" x2="40" y2="10" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3978F6" />
            <stop offset="100%" stopColor="#7050E8" />
          </linearGradient>
          <linearGradient id={gradFoldId} x1="22" y1="34" x2="39" y2="12" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2659C8" />
            <stop offset="100%" stopColor="#5638C5" />
          </linearGradient>
        </defs>

        <rect
          x="1"
          y="1"
          width="46"
          height="46"
          rx="13"
          fill={`url(#${gradBadgeId})`}
          stroke={isDark ? 'rgba(255,255,255,0.14)' : 'rgba(57,120,246,0.2)'}
          strokeWidth="1.5"
        />

        {/* Subtle speed lines showing forward motion */}
        <path
          d="M8.5 29.5H17.5M11 34.5H16"
          stroke="#6FA0FF"
          strokeWidth="2.1"
          strokeLinecap="round"
          opacity="0.9"
        />

        {/* Combined paper plane silhouette & forward arrow */}
        <path
          d="M11.5 19.5L39 11.5L29 37.5L23 26.8L11.5 19.5Z"
          fill={`url(#${gradMainId})`}
        />

        {/* Folded lower wing & arrow shaft */}
        <path
          d="M39 11.5L23 26.8L29 37.5L26 24.4L39 11.5Z"
          fill={`url(#${gradFoldId})`}
        />

        {/* Crisp white forward-arrow arrowhead accent */}
        <path
          d="M30.8 14L39 11.5L36.5 19.7"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {mode === 'full' && (
        <span className="flex flex-col leading-none">
          <span className={`font-display font-extrabold tracking-tight ${dims.text}`}>
            <span className={isDark ? 'text-white' : 'text-dn-navy'}>Drop</span>
            <span className="bg-gradient-to-r from-dn-blue to-dn-purple bg-clip-text text-transparent">
              Next
            </span>
          </span>
          <span
            className={`mt-0.5 font-medium tracking-wide ${dims.tagline} ${
              isDark ? 'text-slate-300' : 'text-dn-muted'
            }`}
          >
            Direct P2P Transfer
          </span>
        </span>
      )}
    </span>
  );
};
