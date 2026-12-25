import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { EnvelopeTheme } from '../../config/gifts';
import { prefersReducedMotion } from '../../utils/device';

interface UniversalChristmasEnvelopeProps {
  recipientName: string;
  senderName: string;
  theme: EnvelopeTheme;
  isRoyalGold?: boolean;
  onStartOpening?: () => void;
  onStartButterflyFlight: (origin: { x: number; y: number }) => void;
  onSkip?: () => void;
}

function SealIcon({ shape, color }: { shape: EnvelopeTheme['sealShape']; color: string }) {
  switch (shape) {
    case 'heart':
      return (
        <svg viewBox="0 0 36 36" className="h-7 w-7" style={{ color }}>
          <path d="M18 30 C8 22 5 16 8 11 C11 7 16 8 18 12 C20 8 25 7 28 11 C31 16 28 22 18 30 Z" fill="currentColor" />
        </svg>
      );
    case 'rose':
      return (
        <svg viewBox="0 0 36 36" className="h-7 w-7" style={{ color }}>
          <circle cx="18" cy="18" r="8" fill="none" stroke="currentColor" strokeWidth="2.2" />
          <path d="M18 10 C24 14 24 22 18 26 C12 22 12 14 18 10 Z" fill="currentColor" opacity="0.85" />
        </svg>
      );
    case 'snowflake':
      return (
        <svg viewBox="0 0 36 36" className="h-7 w-7" style={{ color }} stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <line x1="18" y1="5" x2="18" y2="31" />
          <line x1="6.7" y1="11.5" x2="29.3" y2="24.5" />
          <line x1="6.7" y1="24.5" x2="29.3" y2="11.5" />
        </svg>
      );
    case 'cherry':
      return (
        <svg viewBox="0 0 36 36" className="h-7 w-7" style={{ color }}>
          <path d="M18 8 Q12 14 12 21 M18 8 Q24 14 24 21" stroke="currentColor" strokeWidth="2" fill="none" />
          <circle cx="12" cy="23" r="5" fill="currentColor" />
          <circle cx="24" cy="23" r="5" fill="currentColor" />
        </svg>
      );
    case 'candle':
      return (
        <svg viewBox="0 0 36 36" className="h-7 w-7" style={{ color }}>
          <path d="M18 6 C22 11 22 15 18 17 C14 15 14 11 18 6 Z" fill="currentColor" />
          <rect x="14" y="19" width="8" height="11" rx="2" fill="currentColor" />
        </svg>
      );
    case 'cross':
      return (
        <svg viewBox="0 0 36 36" className="h-7 w-7" style={{ color }}>
          <rect x="15.5" y="6" width="5" height="24" rx="1.5" fill="currentColor" />
          <rect x="9" y="12.5" width="18" height="5" rx="1.5" fill="currentColor" />
        </svg>
      );
    case 'coffee':
      return (
        <svg viewBox="0 0 36 36" className="h-7 w-7" style={{ color }}>
          <rect x="9" y="14" width="14" height="13" rx="3" fill="currentColor" />
          <path d="M23 17 Q28 17 28 21 Q28 24 23 24" stroke="currentColor" strokeWidth="2.2" fill="none" />
          <path d="M13 10 Q14 7 13 5 M19 10 Q20 7 19 5" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'diamond':
      return (
        <svg viewBox="0 0 36 36" className="h-7 w-7" style={{ color }}>
          <polygon points="18,6 28,18 18,30 8,18" fill="currentColor" />
        </svg>
      );
    case 'royal':
    case 'star':
    default:
      return (
        <svg viewBox="0 0 36 36" className="h-7 w-7" style={{ color }}>
          <polygon points="18,4 21.5,13.5 31,18 21.5,22.5 18,32 14.5,22.5 5,18 14.5,13.5" fill="currentColor" />
        </svg>
      );
  }
}

function EnvelopeMotif({ motif, color }: { motif: EnvelopeTheme['motif']; color: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 360 220" className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.22]">
      {motif === 'snowflakes' && (
        <g stroke={color} strokeWidth="1.2" fill="none">
          <path d="M40 40 L40 60 M30 50 L50 50 M33 43 L47 57 M47 43 L33 57" />
          <path d="M316 155 L316 179 M304 167 L328 167 M307 158 L325 176 M325 158 L307 176" />
        </g>
      )}
      {motif === 'constellations' && (
        <g stroke={color} strokeWidth="1" fill={color}>
          <circle cx="48" cy="48" r="2.2" /><circle cx="88" cy="70" r="1.5" /><circle cx="62" cy="110" r="1.8" />
          <line x1="48" y1="48" x2="88" y2="70" /><line x1="88" y1="70" x2="62" y2="110" />
          <circle cx="304" cy="150" r="2.4" /><circle cx="272" cy="124" r="1.5" /><circle cx="322" cy="108" r="1.7" />
          <line x1="304" y1="150" x2="272" y2="124" /><line x1="272" y1="124" x2="322" y2="108" />
        </g>
      )}
      {motif === 'botanical' && (
        <g stroke={color} strokeWidth="1.3" fill="none">
          <path d="M22 184 Q42 150 58 118 M28 168 L18 156 M42 150 L56 146 M48 134 L34 128" />
          <path d="M338 184 Q318 150 302 118 M332 168 L342 156 M318 150 L304 146" />
        </g>
      )}
      {(motif === 'royal-ornaments' || motif === 'gold-filigree' || motif === 'petals' || motif === 'heart' || motif === 'cherries' || motif === 'candlelight' || motif === 'linen-cream') && (
        <g stroke={color} strokeWidth="1.2" fill="none">
          <path d="M24 24 Q42 24 42 42" /><path d="M336 24 Q318 24 318 42" />
          <path d="M24 196 Q42 196 42 178" /><path d="M336 196 Q318 196 318 178" />
          <circle cx="48" cy="168" r="14" strokeDasharray="3 3" />
          <circle cx="312" cy="168" r="14" strokeDasharray="3 3" />
        </g>
      )}
    </svg>
  );
}

/**
 * Universal bespoke Christmas envelope shared by ALL 10 gifts.
 * Entire envelope surface is touch/click-friendly, snow rests softly along the top rim
 * and slides away when the flap hinges open, releasing large butterflies from inside!
 */
export function UniversalChristmasEnvelope({
  recipientName,
  senderName,
  theme,
  isRoyalGold = false,
  onStartOpening,
  onStartButterflyFlight,
  onSkip,
}: UniversalChristmasEnvelopeProps) {
  const envelopeRef = useRef<HTMLDivElement | null>(null);
  const flapRef = useRef<HTMLDivElement | null>(null);
  const sealRef = useRef<HTMLDivElement | null>(null);
  const snowCapRef = useRef<SVGSVGElement | null>(null);
  const glowRef = useRef<HTMLDivElement | null>(null);
  const shimmerRef = useRef<HTMLDivElement | null>(null);
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    if (!envelopeRef.current || prefersReducedMotion()) return;
    gsap.fromTo(
      envelopeRef.current,
      { opacity: 0, y: 20, scale: 0.94 },
      { opacity: 1, y: 0, scale: 1, duration: 0.72, ease: 'power3.out' }
    );
  }, []);

  const handleOpen = () => {
    if (opened) return;
    setOpened(true);
    onStartOpening?.();

    const rect = envelopeRef.current?.getBoundingClientRect();
    const origin = rect
      ? { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.34 }
      : { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5 };

    if (prefersReducedMotion()) {
      onStartButterflyFlight(origin);
      return;
    }

    const tl = gsap.timeline();
    // 0–0.65s: Wax seal lifts & fades, gentle shimmer sweeps envelope, snow slides away
    tl.to(sealRef.current, { scale: 1.14, duration: 0.2, ease: 'power1.out' }, 0)
      .to(sealRef.current, { scale: 0.55, opacity: 0, y: -14, duration: 0.42, ease: 'power2.in' }, 0.2)
      .to(shimmerRef.current, { xPercent: 220, duration: 0.75, ease: 'power2.out' }, 0.05)
      .to(snowCapRef.current, { y: 26, opacity: 0, duration: 0.55, ease: 'power2.in' }, 0.35)
      // 0.65–1.55s: Flap hinges upward realistically & warm interior light blooms
      .to(
        flapRef.current,
        { rotateX: 174, duration: 0.95, ease: 'power2.inOut', transformOrigin: 'top center' },
        0.55
      )
      .to(glowRef.current, { opacity: 1, scale: 1.15, duration: 0.75, ease: 'power2.out' }, 0.9)
      // 1.45s: Release LARGE full-viewport butterfly fleet directly from envelope mouth!
      .call(() => onStartButterflyFlight(origin), [], 1.38);
  };

  return (
    <div className="flex flex-col items-center py-2 text-center">
      <button
        type="button"
        onClick={handleOpen}
        disabled={opened}
        aria-label={`Open Christmas envelope from ${senderName} to ${recipientName}`}
        className="group relative mx-auto block w-[308px] cursor-pointer text-left [perspective:1100px] focus:outline-none sm:w-[376px]"
      >
        <div
          ref={envelopeRef}
          className={`relative flex h-[212px] w-full flex-col items-center justify-end overflow-visible rounded-[18px] shadow-[0_26px_64px_rgba(0,0,0,0.68)] transition-transform duration-300 sm:h-[242px] ${
            opened ? '' : 'group-hover:-translate-y-1 group-active:scale-[0.985]'
          }`}
          style={{
            background: theme.bodyGradient,
            border: `1.5px solid ${theme.borderColor}`,
          }}
        >
          {/* Delicate settled snow along top edge of unopened envelope */}
          <svg
            ref={snowCapRef}
            aria-hidden="true"
            viewBox="0 0 360 18"
            preserveAspectRatio="none"
            className="pointer-events-none absolute -top-[8px] left-4 right-4 z-30 h-[15px] w-[calc(100%-32px)] opacity-95"
          >
            <path
              d="M0 15 Q32 3 72 10 Q118 2 174 11 Q232 3 288 10 Q328 5 360 15 Z"
              fill="#F1F6FB"
            />
            <path
              d="M0 15 Q32 8 72 12 Q118 6 174 13 Q232 7 288 12 Q328 8 360 15 Z"
              fill="#CFE0F0"
              opacity="0.45"
            />
          </svg>

          {/* Subtle shimmer sweep */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[17px]">
            <div
              ref={shimmerRef}
              className="absolute -left-1/2 top-0 h-full w-1/2 -skew-x-12 opacity-40"
              style={{
                background: 'linear-gradient(90deg, transparent, rgba(255,248,220,0.65), transparent)',
              }}
            />
          </div>

          <EnvelopeMotif motif={theme.motif} color={theme.borderColor} />

          {/* Warm inner glow inside envelope mouth */}
          <div
            ref={glowRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 top-2 h-28 rounded-full opacity-0"
            style={{
              background: `radial-gradient(circle, ${theme.glowColor} 0%, transparent 72%)`,
            }}
          />

          {/* Embossed inner border */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[10px] rounded-[12px]"
            style={{ border: `1px solid ${theme.innerBorderColor}` }}
          />

          {/* Hinged upper flap */}
          <div
            ref={flapRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[122px] origin-top rounded-t-[17px]"
            style={{
              background: theme.flapGradient,
              clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
              boxShadow: 'inset 0 -1px 0 rgba(255,255,255,0.2)',
            }}
          />

          {/* Handwritten recipient & sender inscription */}
          <div className="relative z-10 pb-5 text-center" style={{ color: theme.inkColor }}>
            <p className="font-signature text-[2.05rem] leading-none sm:text-[2.25rem]">
              To: {recipientName.trim() || 'Friend'}
            </p>
            <p className="mt-1 font-display text-xs italic tracking-wide" style={{ color: theme.subInkColor }}>
              From: {senderName.trim() || 'Nithin'}
            </p>
          </div>

          {/* Centered embossed wax seal via flex wrapper (never shifted by GSAP scale!) */}
          <div className="pointer-events-none absolute inset-x-0 top-[76px] z-30 flex justify-center sm:top-[86px]">
            <div
              ref={sealRef}
              className={`flex h-[66px] w-[66px] items-center justify-center rounded-full shadow-[0_10px_24px_rgba(16,8,12,0.52)] ${
                isRoyalGold ? 'ring-2 ring-[#FFF1C4]/80' : ''
              }`}
              style={{
                background: theme.sealGradient,
                border: `2px solid ${theme.sealRimColor}`,
              }}
            >
              <SealIcon shape={theme.sealShape} color={theme.sealIconColor} />
            </div>
          </div>
        </div>
      </button>

      {!opened ? (
        <div className="mt-4 space-y-1">
          <p className="font-display text-base italic text-[#F5EFE5]/92">
            A little letter written especially for you.
          </p>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#E8D3AA]">
            Tap the envelope to open
          </p>
        </div>
      ) : (
        <div className="mt-4 flex flex-col items-center gap-2">
          <p className="text-[11.5px] font-light tracking-wide text-[#E8D3AA]/85">
            Watch your butterflies carry this Christmas wish across the sky…
          </p>
          {onSkip && (
            <button
              type="button"
              onClick={onSkip}
              className="min-h-[32px] rounded-full border border-[#D4AF75]/35 bg-[#050A12]/60 px-3.5 text-[11px] font-medium text-[#E8D3AA]/85 hover:border-[#D4AF75]"
            >
              Skip Animation
            </button>
          )}
        </div>
      )}
    </div>
  );
}
