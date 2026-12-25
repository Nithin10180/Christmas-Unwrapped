import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { prefersReducedMotion } from '../../utils/device';

interface GiftVisualProps {
  recipientName: string;
  senderName: string;
  replayNonce: number;
}

export function HotChocolate({ recipientName, replayNonce }: GiftVisualProps) {
  const heartRef = useRef<SVGPathElement | null>(null);
  const mugRef = useRef<SVGGElement | null>(null);
  const [steamKey, setSteamKey] = useState(0);

  const playSteamHeart = () => {
    if (!heartRef.current || prefersReducedMotion()) return;
    gsap.fromTo(
      heartRef.current,
      { y: 18, scale: 0.45, opacity: 0, transformOrigin: '148px 72px' },
      { y: -18, scale: 1.08, opacity: 0.78, duration: 1.6, ease: 'power2.out', yoyo: false, onComplete: () => {
        gsap.to(heartRef.current, { y: -42, opacity: 0, duration: 1.3, ease: 'power1.in' });
      } }
    );
  };

  useEffect(() => {
    if (!mugRef.current || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(mugRef.current, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: 'power3.out', onComplete: playSteamHeart });
    });
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [replayNonce, steamKey]);

  const safeName = (recipientName.trim() || 'Friend').slice(0, 14);

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 300 250"
        onClick={() => setSteamKey((k) => k + 1)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setSteamKey((k) => k + 1);
          }
        }}
        aria-label="Tap the mug for a rising heart of warm steam"
        className="h-[212px] w-[258px] cursor-pointer select-none sm:h-[234px] sm:w-[285px]"
      >
        <defs>
          <linearGradient id="hcMug" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#6E1828" />
            <stop offset="32%" stopColor="#9E2A3F" />
            <stop offset="78%" stopColor="#6A1626" />
            <stop offset="100%" stopColor="#420C17" />
          </linearGradient>
        </defs>

        {/* Heart-shaped warm steam */}
        <path
          ref={heartRef}
          d="M148 92 C126 74 128 52 142 52 C146 52 148 56 148 58 C148 56 150 52 154 52 C168 52 170 74 148 92 Z"
          fill="none"
          stroke="#F0E8DD"
          strokeWidth="3.2"
          strokeLinecap="round"
          opacity="0"
        />

        {/* Delicate rising steam wisps */}
        <path d="M126 98 Q118 76 128 56" fill="none" stroke="#E8EFF7" strokeWidth="2.2" opacity="0.4" strokeLinecap="round" />
        <path d="M168 96 Q178 72 166 54" fill="none" stroke="#E8EFF7" strokeWidth="2.2" opacity="0.35" strokeLinecap="round" />

        <ellipse cx="148" cy="222" rx="82" ry="12" fill="#060E1B" opacity="0.48" />

        <g ref={mugRef}>
          {/* Handle */}
          <path d="M206 130 C240 128 240 190 202 192" fill="none" stroke="#7E1E30" strokeWidth="14" strokeLinecap="round" />
          <path d="M206 130 C234 130 234 186 202 188" fill="none" stroke="#D4AF75" strokeWidth="1.8" opacity="0.65" strokeLinecap="round" />

          {/* Ceramic mug body */}
          <path d="M88 118 L92 198 C92 222 204 222 204 198 L208 118 Z" fill="url(#hcMug)" stroke="#D4AF75" strokeWidth="1.6" />
          <ellipse cx="148" cy="118" rx="60" ry="14" fill="#F4EDE3" stroke="#D4AF75" strokeWidth="1.6" />
          {/* Rich dark cocoa surface */}
          <ellipse cx="148" cy="120" rx="52" ry="10" fill="#3C2014" />

          {/* Candy cane & cinnamon stick */}
          <path d="M180 116 L192 84 C196 74 209 78 206 90" fill="none" stroke="#FAF6F0" strokeWidth="6.5" strokeLinecap="round" />
          <path d="M180 116 L192 84 C196 74 209 78 206 90" fill="none" stroke="#A61F33" strokeWidth="6.5" strokeDasharray="6 6" strokeLinecap="round" />
          <line x1="108" y1="118" x2="94" y2="86" stroke="#6E3E22" strokeWidth="5.5" strokeLinecap="round" />

          {/* Soft marshmallows */}
          <rect x="122" y="109" width="16" height="11" rx="4" fill="#FAF5EC" />
          <rect x="142" y="111" width="16" height="11" rx="4" fill="#F2E9DB" />
          <rect x="161" y="109" width="14" height="10" rx="4" fill="#FAF5EC" />

          {/* Recipient name engraved gently on mug */}
          <text x="148" y="176" textAnchor="middle" fill="#F2DFB4" fontFamily="Cormorant Garamond, Georgia, serif" fontStyle="italic" fontSize="22" fontWeight="600">
            {safeName}
          </text>
        </g>
      </svg>
      <p className="mt-1 text-[11px] font-light tracking-wide text-[#E8D3AA]/75">
        Tap the mug for another warm heart of steam
      </p>
    </div>
  );
}
