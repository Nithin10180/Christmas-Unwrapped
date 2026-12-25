import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { prefersReducedMotion } from '../../utils/device';

interface GiftVisualProps {
  recipientName: string;
  senderName: string;
  replayNonce: number;
}

export function TeddyBear({ replayNonce }: GiftVisualProps) {
  const rootRef = useRef<SVGSVGElement | null>(null);
  const bearRef = useRef<SVGGElement | null>(null);
  const leftArmRef = useRef<SVGGElement | null>(null);
  const rightArmRef = useRef<SVGGElement | null>(null);
  const headRef = useRef<SVGGElement | null>(null);
  const glowRef = useRef<SVGGElement | null>(null);
  const [hugCount, setHugCount] = useState(0);

  const runHug = () => {
    if (!bearRef.current || !leftArmRef.current || !rightArmRef.current || !headRef.current) return;
    if (prefersReducedMotion()) return;
    const tl = gsap.timeline();
    tl.to(headRef.current, { rotate: -4, transformOrigin: '150px 115px', duration: 0.45, ease: 'sine.out' }, 0)
      .to(leftArmRef.current, { rotate: -28, transformOrigin: '112px 158px', duration: 0.55, ease: 'power2.out' }, 0)
      .to(rightArmRef.current, { rotate: 28, transformOrigin: '188px 158px', duration: 0.55, ease: 'power2.out' }, 0)
      .to(bearRef.current, { scale: 1.07, y: 4, transformOrigin: '150px 245px', duration: 0.65, ease: 'power2.out' }, 0.15)
      .fromTo(glowRef.current, { opacity: 0 }, { opacity: 1, duration: 0.55 }, 0.1)
      .to(glowRef.current, { opacity: 0, duration: 0.9 }, 0.95)
      .to(leftArmRef.current, { rotate: 0, duration: 0.8, ease: 'sine.inOut' }, 1.1)
      .to(rightArmRef.current, { rotate: 0, duration: 0.8, ease: 'sine.inOut' }, 1.1)
      .to(headRef.current, { rotate: 0, duration: 0.8, ease: 'sine.inOut' }, 1.1)
      .to(bearRef.current, { scale: 1, y: 0, duration: 0.8, ease: 'sine.inOut' }, 1.1);
  };

  useEffect(() => {
    if (!rootRef.current || !bearRef.current) return;
    const ctx = gsap.context(() => {
      if (!prefersReducedMotion()) {
        gsap.fromTo(bearRef.current, { y: 18, opacity: 0.9, scale: 0.92 }, { y: 0, opacity: 1, scale: 1, duration: 0.75, ease: 'power3.out', onComplete: runHug });
      }
    }, rootRef);
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [replayNonce]);

  return (
    <div className="flex flex-col items-center">
      <svg
        ref={rootRef}
        viewBox="0 0 300 265"
        onClick={() => {
          setHugCount((c) => c + 1);
          runHug();
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setHugCount((c) => c + 1);
            runHug();
          }
        }}
        aria-label="Tap the teddy bear for a warm Christmas hug"
        className="h-[220px] w-[250px] cursor-pointer select-none sm:h-[250px] sm:w-[285px]"
      >
        <defs>
          <radialGradient id="tbFur" cx="42%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#B88860" />
            <stop offset="55%" stopColor="#8B5E3C" />
            <stop offset="100%" stopColor="#563521" />
          </radialGradient>
          <radialGradient id="tbFurDark" cx="40%" cy="35%" r="68%">
            <stop offset="0%" stopColor="#9A6D47" />
            <stop offset="100%" stopColor="#4A2C19" />
          </radialGradient>
          <radialGradient id="tbSnout" cx="45%" cy="38%" r="65%">
            <stop offset="0%" stopColor="#DFC4A6" />
            <stop offset="100%" stopColor="#AE8966" />
          </radialGradient>
          <linearGradient id="tbScarf" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#9A263A" />
            <stop offset="55%" stopColor="#721828" />
            <stop offset="100%" stopColor="#4B0E1A" />
          </linearGradient>
          <radialGradient id="tbAura" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#E8D3AA" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#D4AF75" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Ground shadow & soft snowbank */}
        <ellipse cx="150" cy="242" rx="92" ry="13" fill="#060E1B" opacity="0.5" />
        <path d="M40 245 Q100 226 150 236 Q205 224 260 245 Z" fill="#DDE7F2" opacity="0.88" />
        <g ref={glowRef} opacity="0">
          <circle cx="150" cy="145" r="105" fill="url(#tbAura)" />
          <circle cx="88" cy="108" r="2.6" fill="#E8D3AA" />
          <circle cx="212" cy="116" r="2.2" fill="#F5EFE5" />
          <circle cx="118" cy="68" r="2" fill="#D4AF75" />
          <circle cx="192" cy="76" r="2.8" fill="#E8D3AA" />
        </g>

        <g ref={bearRef}>
          {/* Legs & feet */}
          <ellipse cx="118" cy="224" rx="23" ry="18" fill="url(#tbFurDark)" />
          <ellipse cx="182" cy="224" rx="23" ry="18" fill="url(#tbFurDark)" />
          <ellipse cx="116" cy="227" rx="13" ry="10" fill="url(#tbSnout)" opacity="0.85" />
          <ellipse cx="184" cy="227" rx="13" ry="10" fill="url(#tbSnout)" opacity="0.85" />

          {/* Arms (articulated for hugs!) */}
          <g ref={leftArmRef}>
            <path d="M115 152 C78 158 72 192 94 202 C108 208 122 186 124 166 Z" fill="url(#tbFur)" />
            <ellipse cx="94" cy="196" rx="9" ry="7" fill="url(#tbSnout)" opacity="0.72" />
          </g>
          <g ref={rightArmRef}>
            <path d="M185 152 C222 158 228 192 206 202 C192 208 178 186 176 166 Z" fill="url(#tbFur)" />
            <ellipse cx="206" cy="196" rx="9" ry="7" fill="url(#tbSnout)" opacity="0.72" />
          </g>

          {/* Torso with subtle stitched seam */}
          <ellipse cx="150" cy="184" rx="46" ry="50" fill="url(#tbFur)" />
          <ellipse cx="150" cy="186" rx="27" ry="30" fill="url(#tbSnout)" opacity="0.58" />
          <path d="M150 156 L150 218" stroke="#5E3A22" strokeWidth="1" strokeDasharray="3 4" opacity="0.45" />

          {/* Head */}
          <g ref={headRef}>
            {/* Ears */}
            <circle cx="112" cy="74" r="19" fill="url(#tbFurDark)" />
            <circle cx="112" cy="74" r="10" fill="url(#tbSnout)" opacity="0.75" />
            <circle cx="188" cy="74" r="19" fill="url(#tbFurDark)" />
            <circle cx="188" cy="74" r="10" fill="url(#tbSnout)" opacity="0.75" />

            {/* Plush head silhouette */}
            <ellipse cx="150" cy="108" rx="46" ry="42" fill="url(#tbFur)" />
            <path d="M150 68 L150 86" stroke="#5E3A22" strokeWidth="0.9" strokeDasharray="3 3" opacity="0.4" />

            {/* Muzzle */}
            <ellipse cx="150" cy="118" rx="20" ry="15" fill="url(#tbSnout)" />
            {/* Stitched nose & gentle smile */}
            <path d="M142 112 Q150 107 158 112 Q154 120 150 120 Q146 120 142 112 Z" fill="#2A1B14" />
            <path d="M146 111 Q150 109 154 111" stroke="#6E4E3E" strokeWidth="1" fill="none" opacity="0.7" />
            <path d="M150 120 L150 125 M141 126 Q150 132 159 126" stroke="#3D261B" strokeWidth="1.8" strokeLinecap="round" fill="none" />

            {/* Glossy realistic dark eyes */}
            <circle cx="133" cy="99" r="5.5" fill="#17110E" />
            <circle cx="131.5" cy="97.2" r="1.8" fill="#FFF8EB" opacity="0.9" />
            <circle cx="167" cy="99" r="5.5" fill="#17110E" />
            <circle cx="165.5" cy="97.2" r="1.8" fill="#FFF8EB" opacity="0.9" />
          </g>

          {/* Burgundy knit scarf with champagne gold trim & ribbon */}
          <path d="M108 136 Q150 156 192 136 Q195 151 150 165 Q105 151 108 136 Z" fill="url(#tbScarf)" />
          <path d="M111 143 Q150 159 189 143" stroke="#D4AF75" strokeWidth="2.2" fill="none" opacity="0.88" />
          <path d="M162 152 L175 194 L152 198 L148 158 Z" fill="url(#tbScarf)" />
          <path d="M153 190 L172 187" stroke="#D4AF75" strokeWidth="2.4" strokeLinecap="round" />
          {/* Tiny golden bow accent */}
          <path d="M142 150 L132 144 L132 156 Z M142 150 L152 144 L152 156 Z" fill="#D4AF75" />
          <circle cx="142" cy="150" r="3" fill="#F2DEC0" />
        </g>
      </svg>
      <p className="mt-1 text-[11px] font-light tracking-wide text-[#E8D3AA]/75">
        {hugCount > 0 ? `Sending warmth (${hugCount} hug${hugCount === 1 ? '' : 's'}) — tap again anytime` : 'Tap the teddy bear for a warm hug'}
      </p>
    </div>
  );
}
