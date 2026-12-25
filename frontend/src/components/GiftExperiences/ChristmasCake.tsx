import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Sparkles } from 'lucide-react';
import { prefersReducedMotion } from '../../utils/device';

interface GiftVisualProps {
  recipientName: string;
  senderName: string;
  replayNonce: number;
}

export function ChristmasCake({ replayNonce }: GiftVisualProps) {
  const cakeRef = useRef<SVGGElement | null>(null);
  const sliceRef = useRef<SVGGElement | null>(null);
  const [wished, setWished] = useState(false);

  useEffect(() => {
    setWished(false);
    if (!sliceRef.current || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(cakeRef.current, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.85, ease: 'power3.out' });
      gsap.fromTo(sliceRef.current, { x: 0, y: 0 }, { x: 24, y: 12, duration: 1.0, delay: 0.65, ease: 'power3.out' });
    }, cakeRef);
    return () => ctx.revert();
  }, [replayNonce]);

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 300 250" className="h-[212px] w-[260px] sm:h-[234px] sm:w-[285px]">
        <defs>
          <linearGradient id="ckChoc" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5C3220" />
            <stop offset="100%" stopColor="#31180E" />
          </linearGradient>
          <linearGradient id="ckCream" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FAF4EB" />
            <stop offset="100%" stopColor="#DECDB6" />
          </linearGradient>
          <radialGradient id="ckFlame" cx="50%" cy="60%" r="55%">
            <stop offset="0%" stopColor="#FFFCE0" />
            <stop offset="55%" stopColor="#F5BA4B" />
            <stop offset="100%" stopColor="#C8621E" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Decorative serving plate */}
        <ellipse cx="145" cy="212" rx="112" ry="22" fill="#E8DFD2" stroke="#D4AF75" strokeWidth="2" />
        <ellipse cx="145" cy="209" rx="88" ry="15" fill="#F8F3EC" />

        <g ref={cakeRef}>
          {/* Main layered chocolate sponge cake */}
          <path d="M62 128 L62 192 C62 214 218 214 218 192 L218 128 Z" fill="url(#ckChoc)" />
          {/* Cream fillings */}
          <path d="M62 155 C62 173 218 173 218 155" fill="none" stroke="url(#ckCream)" strokeWidth="7" />
          <path d="M62 178 C62 196 218 196 218 178" fill="none" stroke="url(#ckCream)" strokeWidth="6" />
          {/* Frosted top with scalloped drips */}
          <ellipse cx="140" cy="128" rx="78" ry="20" fill="url(#ckCream)" />
          <path
            d="M62 128 C66 150 82 142 90 152 C102 166 112 140 128 154 C140 164 156 142 172 152 C188 160 202 144 218 130"
            fill="url(#ckCream)"
          />

          {/* Strawberries, cherries & gold leaf accents */}
          <circle cx="102" cy="124" r="8" fill="#A61C31" />
          <circle cx="122" cy="118" r="7" fill="#B8253A" />
          <circle cx="164" cy="120" r="8" fill="#9E1A2E" />
          <circle cx="142" cy="130" r="4" fill="#D4AF75" />
          <circle cx="178" cy="130" r="3" fill="#D4AF75" />
          {/* Pine sprig */}
          <path d="M84 134 L72 126 M84 134 L82 121 M92 135 L96 122" stroke="#184C38" strokeWidth="2.4" strokeLinecap="round" />

          {/* 3 Slender candles */}
          {[112, 140, 168].map((x, idx) => (
            <g key={x}>
              <rect x={x - 3.5} y={idx === 1 ? 76 : 86} width="7" height={idx === 1 ? 46 : 38} rx="2" fill="#F5EFE5" stroke="#D4AF75" strokeWidth="0.9" />
              <line x1={x} y1={idx === 1 ? 76 : 86} x2={x} y2={idx === 1 ? 70 : 80} stroke="#2A1D17" strokeWidth="1.4" />
              {!wished ? (
                <ellipse
                  cx={x}
                  cy={idx === 1 ? 62 : 72}
                  rx="6"
                  ry="11"
                  fill="url(#ckFlame)"
                  className="animate-[pulse_0.95s_ease-in-out_infinite]"
                />
              ) : (
                <path
                  d={`M${x} ${idx === 1 ? 68 : 78} Q${x + 6} ${idx === 1 ? 46 : 56} ${x - 2} ${idx === 1 ? 24 : 34}`}
                  fill="none"
                  stroke="#DCE5F0"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  opacity="0.58"
                />
              )}
            </g>
          ))}

          {/* Gliding serving slice */}
          <g ref={sliceRef}>
            <polygon points="184,186 238,162 246,192 192,216" fill="url(#ckChoc)" stroke="#D4AF75" strokeWidth="1" />
            <polygon points="184,186 238,162 222,150 170,174" fill="url(#ckCream)" />
            <circle cx="206" cy="166" r="5" fill="#A61C31" />
          </g>
        </g>
      </svg>

      <button
        type="button"
        onClick={() => setWished(true)}
        className="mt-1 inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#D4AF75]/55 bg-[#0B1628]/80 px-4 text-xs font-medium text-[#E8D3AA] transition hover:border-[#D4AF75] hover:bg-[#12243E]"
      >
        <Sparkles className="h-3.5 w-3.5 text-[#D4AF75]" />
        {wished ? 'Wish made ✨' : 'Make a Wish'}
      </button>
    </div>
  );
}
