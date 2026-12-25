import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { prefersReducedMotion } from '../../utils/device';

interface GiftVisualProps {
  recipientName: string;
  senderName: string;
  replayNonce: number;
}

export function ChristmasCandle({ replayNonce }: GiftVisualProps) {
  const sparkRef = useRef<SVGCircleElement | null>(null);
  const [lit, setLit] = useState(false);

  useEffect(() => {
    setLit(false);
    if (prefersReducedMotion()) {
      setLit(true);
      return;
    }
    const ctx = gsap.context(() => {
      gsap.fromTo(
        sparkRef.current,
        { cx: 70, cy: 52, opacity: 1 },
        {
          cx: 150,
          cy: 96,
          opacity: 0,
          duration: 1.05,
          delay: 0.35,
          ease: 'power2.inOut',
          onComplete: () => setLit(true),
        }
      );
    });
    return () => ctx.revert();
  }, [replayNonce]);

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 300 255"
        onClick={() => setLit((v) => !v)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setLit((v) => !v);
          }
        }}
        aria-label={lit ? 'Tap candle to extinguish flame' : 'Tap candle to light flame'}
        className="h-[214px] w-[250px] cursor-pointer select-none sm:h-[236px] sm:w-[278px]"
      >
        <defs>
          <radialGradient id="cnGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFE9AD" stopOpacity="0.58" />
            <stop offset="50%" stopColor="#D4AF75" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#D4AF75" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="cnWax" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#D8CBB8" />
            <stop offset="35%" stopColor="#FBF6EE" />
            <stop offset="100%" stopColor="#CBBBA4" />
          </linearGradient>
          <linearGradient id="cnGlass" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#DCE8F4" stopOpacity="0.28" />
            <stop offset="18%" stopColor="#FFFFFF" stopOpacity="0.48" />
            <stop offset="50%" stopColor="#DCE8F4" stopOpacity="0.08" />
            <stop offset="86%" stopColor="#FFFFFF" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#AFC4DA" stopOpacity="0.24" />
          </linearGradient>
        </defs>

        {/* Warm ambient halo when lit */}
        {lit && <circle cx="150" cy="96" r="108" fill="url(#cnGlow)" className="animate-[pulse_2.2s_ease-in-out_infinite]" />}

        {/* Pine branches & berries base */}
        <path d="M88 214 Q118 198 150 212 Q182 198 212 214" stroke="#184C38" strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d="M104 206 L94 195 M118 205 L115 191 M184 206 L195 195 M196 208 L208 204" stroke="#22634A" strokeWidth="2.8" strokeLinecap="round" />
        <circle cx="110" cy="208" r="5" fill="#8C1D2E" />
        <circle cx="119" cy="212" r="4" fill="#A62539" />
        <circle cx="190" cy="209" r="5" fill="#8C1D2E" />

        {/* Ivory pillar wax */}
        <rect x="118" y="106" width="64" height="106" rx="6" fill="url(#cnWax)" />
        <ellipse cx="150" cy="106" rx="32" ry="8" fill={lit ? '#F6E8CC' : '#E8DED0'} />
        {/* Wick */}
        <line x1="150" y1="106" x2="150" y2="94" stroke="#2A1D17" strokeWidth="2" />

        {/* Approach spark */}
        <circle ref={sparkRef} cx="70" cy="52" r="4" fill="#FFE6A3" opacity="0" />

        {/* Flickering flame */}
        {lit && (
          <g className="origin-[150px_96px] animate-[pulse_0.9s_ease-in-out_infinite]">
            <path d="M150 62 C164 82 162 96 150 100 C138 96 136 82 150 62 Z" fill="#F4B247" />
            <path d="M150 74 C157 86 156 96 150 98 C144 96 143 86 150 74 Z" fill="#FFFBE0" />
          </g>
        )}

        {/* Transparent glass holder */}
        <rect x="106" y="88" width="88" height="130" rx="12" fill="url(#cnGlass)" stroke="#E6EEF7" strokeOpacity="0.45" strokeWidth="1.6" />
        <ellipse cx="150" cy="216" rx="44" ry="8" fill="#182230" opacity="0.4" />
        <ellipse cx="150" cy="88" rx="44" ry="8" fill="none" stroke="#F0E1C0" strokeOpacity="0.55" strokeWidth="1.6" />
      </svg>
      <p className="mt-1 text-[11px] font-light tracking-wide text-[#E8D3AA]/75">
        {lit ? 'Tap the candle to extinguish or relight' : 'Tap the candle to light it again'}
      </p>
    </div>
  );
}
