import { memo } from 'react';
import type { GiftWrappingVisual } from '../../config/gifts';

interface GiftBoxArtProps {
  visual: GiftWrappingVisual;
  size?: number;
  opened?: boolean;
  showSnowCap?: boolean;
  lidOpenProgress?: number; // 0 = closed, 1 = lifted off
  className?: string;
}

export const GiftBoxArt = memo(function GiftBoxArt({
  visual,
  size = 64,
  opened = false,
  showSnowCap = true,
  lidOpenProgress = 0,
  className = '',
}: GiftBoxArtProps) {
  const uid = `gift-${visual.id}-${size}`;
  const lidLiftY = -lidOpenProgress * 34;
  const lidTilt = -lidOpenProgress * 18;
  const bowScale = 1 - Math.min(0.4, lidOpenProgress * 0.35);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-front`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={visual.wrapLight} />
          <stop offset="52%" stopColor={visual.wrapBase} />
          <stop offset="100%" stopColor={visual.wrapDark} />
        </linearGradient>
        <linearGradient id={`${uid}-lid`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={visual.wrapLight} />
          <stop offset="100%" stopColor={visual.wrapBase} />
        </linearGradient>
        <linearGradient id={`${uid}-ribbon`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={visual.ribbonDark} />
          <stop offset="35%" stopColor={visual.ribbonLight} />
          <stop offset="68%" stopColor={visual.ribbonBase} />
          <stop offset="100%" stopColor={visual.ribbonDark} />
        </linearGradient>
        <linearGradient id={`${uid}-ribbonV`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={visual.ribbonLight} />
          <stop offset="55%" stopColor={visual.ribbonBase} />
          <stop offset="100%" stopColor={visual.ribbonDark} />
        </linearGradient>
        <radialGradient id={`${uid}-glow`} cx="50%" cy="40%" r="55%">
          <stop offset="0%" stopColor="#FFF6D6" stopOpacity="0.95" />
          <stop offset="55%" stopColor="#F4D58D" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#F4D58D" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${uid}-bodyClip`}>
          <rect x="16" y="42" width="68" height="47" rx="4.5" />
        </clipPath>
      </defs>

      {/* Soft contact shadow */}
      <ellipse cx="50" cy="91" rx="34" ry="5.8" fill="#040C1E" opacity="0.46" />

      {/* Warm inner light peeking out when lid lifts */}
      {lidOpenProgress > 0.02 && (
        <ellipse
          cx="50"
          cy="44"
          rx={24 + lidOpenProgress * 22}
          ry={12 + lidOpenProgress * 18}
          fill={`url(#${uid}-glow)`}
          opacity={Math.min(1, lidOpenProgress * 1.35)}
        />
      )}

      {/* Box Body */}
      <g>
        <rect
          x="16"
          y="42"
          width="68"
          height="47"
          rx="4.5"
          fill={`url(#${uid}-front)`}
          stroke="rgba(255,248,235,0.28)"
          strokeWidth="1"
        />

        {/* Subtle wrapping pattern */}
        <g clipPath={`url(#${uid}-bodyClip)`} opacity="0.22">
          {visual.hasPattern === 'stripes' && (
            <>
              <line x1="10" y1="88" x2="48" y2="38" stroke={visual.accentDot} strokeWidth="5" />
              <line x1="36" y1="92" x2="74" y2="38" stroke={visual.accentDot} strokeWidth="5" />
              <line x1="62" y1="92" x2="100" y2="38" stroke={visual.accentDot} strokeWidth="5" />
            </>
          )}
          {visual.hasPattern === 'dots' && (
            <>
              {[26, 40, 62, 74].map((cx) =>
                [52, 66, 80].map((cy) => (
                  <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="2.3" fill={visual.accentDot} />
                ))
              )}
            </>
          )}
          {visual.hasPattern === 'diamond' && (
            <>
              <path d="M24 58 L32 48 L40 58 L32 68 Z" fill={visual.accentDot} />
              <path d="M60 58 L68 48 L76 58 L68 68 Z" fill={visual.accentDot} />
              <path d="M24 80 L32 70 L40 80 L32 90 Z" fill={visual.accentDot} />
              <path d="M60 80 L68 70 L76 80 L68 90 Z" fill={visual.accentDot} />
            </>
          )}
          {visual.hasPattern === 'foil' && (
            <path d="M16 42 L58 42 L34 89 L16 89 Z" fill="#FFFFFF" opacity="0.45" />
          )}
        </g>

        {/* Right edge dimensional shadow */}
        <rect x="74" y="42" width="10" height="47" rx="3" fill={visual.wrapDark} opacity="0.34" />

        {/* Vertical Satin Ribbon */}
        <rect x="43.5" y="42" width="13" height="47" fill={`url(#${uid}-ribbon)`} />
        {/* Horizontal accent ribbon across body */}
        <rect x="16" y="61" width="68" height="8" fill={`url(#${uid}-ribbonV)`} opacity="0.92" />
        {/* Underside lid drop shadow */}
        <rect x="16" y="42" width="68" height="6" fill="#040C1E" opacity="0.28" />
      </g>

      {/* Lid + Bow Group (animates smoothly on reveal) */}
      <g
        style={{
          transformOrigin: '26px 40px',
          transform: `translateY(${lidLiftY}px) rotate(${lidTilt}deg)`,
          transition: 'transform 650ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <rect
          x="12"
          y="30"
          width="76"
          height="16"
          rx="3.5"
          fill={`url(#${uid}-lid)`}
          stroke="rgba(255,248,235,0.34)"
          strokeWidth="1"
        />
        <rect x="43" y="30" width="14" height="16" fill={`url(#${uid}-ribbon)`} />
        <rect x="13" y="30.5" width="74" height="3" rx="1.5" fill="#FFFFFF" opacity="0.26" />

        {/* Snow dusting resting on upper lid */}
        {showSnowCap && (
          <path
            d="M13 31 Q22 25 32 30 Q36 33 41 31 L41 35 Q28 36 14 34 Z"
            fill="#F4FAFF"
            opacity="0.9"
          />
        )}

        {/* Detailed Double-Loop Satin Bow */}
        <g
          style={{
            transformOrigin: '50px 28px',
            transform: `scale(${bowScale}) translateY(${-lidOpenProgress * 8}px)`,
          }}
        >
          {/* Ribbon tails */}
          <path
            d="M46 28 Q37 36 32 42 L38 41 Q43 36 48 31 Z"
            fill={visual.ribbonDark}
            opacity="0.88"
          />
          <path
            d="M54 28 Q63 36 68 42 L62 41 Q57 36 52 31 Z"
            fill={visual.ribbonDark}
            opacity="0.88"
          />
          {/* Left loop */}
          <path
            d="M48 28 C34 10, 17 16, 25 27 C30 33, 42 32, 48 29 Z"
            fill={`url(#${uid}-ribbonV)`}
            stroke="rgba(255,255,255,0.35)"
            strokeWidth="0.9"
          />
          {/* Right loop */}
          <path
            d="M52 28 C66 10, 83 16, 75 27 C70 33, 58 32, 52 29 Z"
            fill={`url(#${uid}-ribbonV)`}
            stroke="rgba(255,255,255,0.35)"
            strokeWidth="0.9"
          />
          {/* Inner crease */}
          <path d="M45 27 Q35 21 31 24" fill="none" stroke={visual.ribbonDark} strokeWidth="1.2" opacity="0.55" />
          <path d="M55 27 Q65 21 69 24" fill="none" stroke={visual.ribbonDark} strokeWidth="1.2" opacity="0.55" />
          {/* Knot center */}
          <ellipse cx="50" cy="27.5" rx="6.2" ry="5.2" fill={`url(#${uid}-ribbon)`} />
          <ellipse cx="48.5" cy="25.8" rx="2.5" ry="1.4" fill="#FFFFFF" opacity="0.48" />
        </g>
      </g>

      {/* Subtle golden checkmark indicator for opened gifts in the current cycle */}
      {opened && (
        <g transform="translate(76, 18)">
          <circle cx="0" cy="0" r="12" fill="#0E2E24" stroke="#F4D58D" strokeWidth="2.2" />
          <path
            d="M-5 0.5 L-1.5 4 L5.5 -4"
            fill="none"
            stroke="#F4D58D"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}
    </svg>
  );
});
