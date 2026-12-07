import React from 'react';

/**
 * Editorial illustration of two people transferring large files directly
 * between their laptops without a cloud intermediary.
 */
export const PeerSharingIllustration: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div
      className={`relative overflow-hidden rounded-3xl border border-dn-border bg-white p-6 shadow-editorial-lg sm:p-8 ${className}`}
    >
      {/* Soft editorial backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-dn-bg/90 to-transparent"
      />

      <svg
        viewBox="0 0 540 360"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Illustration of two people sharing large files directly between laptops"
        className="relative z-10 h-auto w-full"
      >
        <defs>
          <linearGradient id="dn-arc-grad" x1="150" y1="120" x2="390" y2="120" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3978F6" />
            <stop offset="100%" stopColor="#7050E8" />
          </linearGradient>
          <linearGradient id="dn-pill-grad" x1="215" y1="68" x2="325" y2="112" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3978F6" />
            <stop offset="100%" stopColor="#7050E8" />
          </linearGradient>
        </defs>

        {/* Soft architectural floor shadow */}
        <ellipse cx="270" cy="316" rx="225" ry="18" fill="#EDF1FC" />

        {/* Direct P2P transfer arc */}
        <path
          d="M150 162C185 78 355 78 390 162"
          stroke="url(#dn-arc-grad)"
          strokeWidth="3"
          strokeDasharray="7 7"
          strokeLinecap="round"
        />

        {/* Center P2P encrypted badge */}
        <rect x="206" y="64" width="128" height="44" rx="22" fill="url(#dn-pill-grad)" />
        <path
          d="M232 82L244 78.5L239.5 90L237 85.2L232 82Z"
          fill="#FFFFFF"
        />
        <text
          x="252"
          y="90"
          fill="#FFFFFF"
          fontFamily="Inter, sans-serif"
          fontSize="12"
          fontWeight="600"
        >
          Direct P2P
        </text>

        {/* Floating file packet cards along path */}
        <g transform="translate(154, 108)">
          <rect width="58" height="32" rx="10" fill="#FFFFFF" stroke="#DCE3F5" strokeWidth="1.5" />
          <rect x="8" y="8" width="16" height="16" rx="5" fill="#EBF1FE" />
          <path d="M13 16H19M16 13V19" stroke="#3978F6" strokeWidth="1.8" strokeLinecap="round" />
          <rect x="29" y="10" width="21" height="4" rx="2" fill="#17203D" opacity="0.8" />
          <rect x="29" y="18" width="14" height="3.5" rx="1.75" fill="#68728C" opacity="0.55" />
        </g>

        <g transform="translate(332, 108)">
          <rect width="62" height="32" rx="10" fill="#FFFFFF" stroke="#DCE3F5" strokeWidth="1.5" />
          <circle cx="16" cy="16" r="8" fill="#E7F9F3" />
          <path
            d="M12.5 16.2L15 18.6L19.8 13.8"
            stroke="#19B985"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="29" y="10" width="23" height="4" rx="2" fill="#17203D" opacity="0.8" />
          <rect x="29" y="18" width="17" height="3.5" rx="1.75" fill="#19B985" opacity="0.7" />
        </g>

        {/* Left Person (Sender) */}
        <g>
          {/* Chair / Desk block */}
          <rect x="38" y="256" width="174" height="14" rx="7" fill="#DCE3F5" />
          <rect x="56" y="270" width="10" height="42" rx="5" fill="#CBD5EE" />
          <rect x="184" y="270" width="10" height="42" rx="5" fill="#CBD5EE" />

          {/* Person torso */}
          <path
            d="M58 256C58 214 78 190 105 190C132 190 146 212 146 256H58Z"
            fill="#3978F6"
          />
          {/* Collar accent */}
          <path d="M92 192L103 206L114 192" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
          {/* Head & Hair */}
          <circle cx="102" cy="158" r="24" fill="#F3C6A5" />
          <path
            d="M78 156C78 140 89 130 104 130C118 130 127 139 126 153C120 146 111 144 100 145C90 146 83 151 78 156Z"
            fill="#111A3A"
          />
          {/* Friendly eye/smile */}
          <circle cx="111" cy="158" r="2" fill="#111A3A" />
          <path d="M107 166C110 168.5 114 168.5 116 166" stroke="#8C5843" strokeWidth="1.8" strokeLinecap="round" />

          {/* Arm reaching to laptop */}
          <path
            d="M110 218L142 246"
            stroke="#2B64DC"
            strokeWidth="14"
            strokeLinecap="round"
          />
          <circle cx="144" cy="248" r="6" fill="#F3C6A5" />

          {/* Sender Laptop */}
          <path d="M126 256H202L210 250H134L126 256Z" fill="#111A3A" />
          <path d="M140 198H206L196 250H130L140 198Z" fill="#1E2B58" stroke="#111A3A" strokeWidth="2" />
          {/* Laptop screen content */}
          <rect x="145" y="207" width="46" height="8" rx="4" fill="#3978F6" />
          <rect x="145" y="220" width="38" height="5" rx="2.5" fill="#7050E8" opacity="0.8" />
          <rect x="145" y="230" width="28" height="5" rx="2.5" fill="#94A8D8" opacity="0.6" />
        </g>

        {/* Right Person (Receiver) */}
        <g>
          {/* Desk */}
          <rect x="328" y="256" width="174" height="14" rx="7" fill="#DCE3F5" />
          <rect x="346" y="270" width="10" height="42" rx="5" fill="#CBD5EE" />
          <rect x="474" y="270" width="10" height="42" rx="5" fill="#CBD5EE" />

          {/* Person torso */}
          <path
            d="M394 256C394 212 410 190 436 190C464 190 482 214 482 256H394Z"
            fill="#7050E8"
          />
          <path d="M425 192L436 206L447 192" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />

          {/* Head & Hair */}
          <circle cx="436" cy="158" r="24" fill="#E4AE8C" />
          <path
            d="M412 162C410 142 422 128 438 128C454 128 464 142 462 162C457 148 448 142 436 142C424 142 417 149 412 162Z"
            fill="#17203D"
          />
          <circle cx="427" cy="158" r="2" fill="#111A3A" />
          <path d="M422 166C425 168.5 429 168.5 431 166" stroke="#7A4935" strokeWidth="1.8" strokeLinecap="round" />

          {/* Arm reaching to laptop */}
          <path
            d="M426 218L396 246"
            stroke="#593CC9"
            strokeWidth="14"
            strokeLinecap="round"
          />
          <circle cx="394" cy="248" r="6" fill="#E4AE8C" />

          {/* Receiver Laptop */}
          <path d="M330 250L338 256H414L406 250H330Z" fill="#111A3A" />
          <path d="M334 198H400L410 250H344L334 198Z" fill="#1E2B58" stroke="#111A3A" strokeWidth="2" />
          {/* Screen content */}
          <rect x="348" y="207" width="44" height="8" rx="4" fill="#19B985" />
          <rect x="348" y="220" width="38" height="5" rx="2.5" fill="#FFFFFF" opacity="0.65" />
          <rect x="348" y="230" width="26" height="5" rx="2.5" fill="#94A8D8" opacity="0.6" />
        </g>

        {/* Bottom labels */}
        <text
          x="125"
          y="296"
          textAnchor="middle"
          fill="#68728C"
          fontFamily="Inter, sans-serif"
          fontSize="12"
          fontWeight="600"
        >
          Sender Device
        </text>
        <text
          x="415"
          y="296"
          textAnchor="middle"
          fill="#68728C"
          fontFamily="Inter, sans-serif"
          fontSize="12"
          fontWeight="600"
        >
          Receiver Device
        </text>
      </svg>

      {/* Honest architectural caption */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-dn-border/70 pt-4 text-xs text-dn-muted">
        <span className="inline-flex items-center gap-1.5 font-medium text-dn-ink">
          <span className="h-2 w-2 rounded-full bg-dn-success" />
          Encrypted WebRTC DataChannel Architecture
        </span>
        <span>Zero cloud file storage · Direct peer stream</span>
      </div>
    </div>
  );
};
