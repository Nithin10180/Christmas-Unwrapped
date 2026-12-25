import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { prefersReducedMotion } from '../../utils/device';

interface GiftVisualProps {
  recipientName: string;
  senderName: string;
  replayNonce: number;
}

interface Petal {
  id: number;
  x: number;
  y: number;
  rot: number;
  drift: number;
}

const ROSES = [
  { cx: 150, cy: 84, s: 1.05, delay: 0.1 },
  { cx: 112, cy: 102, s: 0.92, delay: 0.25 },
  { cx: 188, cy: 102, s: 0.92, delay: 0.35 },
  { cx: 132, cy: 124, s: 0.96, delay: 0.45 },
  { cx: 170, cy: 124, s: 0.96, delay: 0.55 },
];

export function RoseBouquet({ replayNonce }: GiftVisualProps) {
  const bouquetRef = useRef<SVGGElement | null>(null);
  const [petals, setPetals] = useState<Petal[]>([]);
  const nextIdRef = useRef(0);

  useEffect(() => {
    if (!bouquetRef.current || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        bouquetRef.current,
        { y: 34, opacity: 0, scale: 0.88, transformOrigin: '150px 245px' },
        { y: 0, opacity: 1, scale: 1, duration: 1.05, ease: 'power3.out' }
      );
      gsap.fromTo(
        '.rose-bloom',
        { scale: 0.55, opacity: 0.3, transformOrigin: 'center' },
        { scale: 1, opacity: 1, duration: 0.9, stagger: 0.12, delay: 0.25, ease: 'back.out(1.4)' }
      );
    }, bouquetRef);
    return () => ctx.revert();
  }, [replayNonce]);

  const releasePetals = (cx: number, cy: number) => {
    const batch: Petal[] = Array.from({ length: 5 }, (_, i) => ({
      id: nextIdRef.current++,
      x: cx + (i - 2) * 10,
      y: cy,
      rot: Math.random() * 140 - 70,
      drift: (Math.random() - 0.5) * 90,
    }));
    setPetals((prev) => [...prev.slice(-14), ...batch]);
    window.setTimeout(() => {
      const ids = new Set(batch.map((b) => b.id));
      setPetals((prev) => prev.filter((p) => !ids.has(p.id)));
    }, 2100);
  };

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 300 265"
        className="h-[220px] w-[250px] overflow-visible sm:h-[250px] sm:w-[285px]"
        aria-label="A bouquet of deep red roses. Tap any rose to release floating petals."
      >
        <defs>
          <radialGradient id="rbOuter" cx="42%" cy="38%" r="65%">
            <stop offset="0%" stopColor="#A62238" />
            <stop offset="65%" stopColor="#6D1224" />
            <stop offset="100%" stopColor="#3B0712" />
          </radialGradient>
          <radialGradient id="rbInner" cx="48%" cy="42%" r="60%">
            <stop offset="0%" stopColor="#CC3B50" />
            <stop offset="100%" stopColor="#6E1222" />
          </radialGradient>
          <linearGradient id="rbPaper" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FAF5EC" />
            <stop offset="60%" stopColor="#EDE1CD" />
            <stop offset="100%" stopColor="#D3C2A6" />
          </linearGradient>
          <linearGradient id="rbGold" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#A8844A" />
            <stop offset="50%" stopColor="#F0DCAC" />
            <stop offset="100%" stopColor="#9B773E" />
          </linearGradient>
          <linearGradient id="rbLeaf" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#26614A" />
            <stop offset="100%" stopColor="#0E2E22" />
          </linearGradient>
        </defs>

        <ellipse cx="150" cy="245" rx="68" ry="11" fill="#060E1B" opacity="0.45" />

        <g ref={bouquetRef}>
          {/* Back paper collar */}
          <path d="M84 114 L150 66 L216 114 L178 190 L122 190 Z" fill="#EFE4D2" stroke="#D4AF75" strokeWidth="1" />

          {/* Natural dark green leaves */}
          <path d="M108 110 C70 92 60 120 96 132 Z" fill="url(#rbLeaf)" />
          <path d="M192 110 C230 92 240 120 204 132 Z" fill="url(#rbLeaf)" />
          <path d="M128 84 C108 52 132 42 146 72 Z" fill="url(#rbLeaf)" />
          <path d="M172 84 C192 52 168 42 154 72 Z" fill="url(#rbLeaf)" />
          <path d="M98 134 C68 134 74 156 108 152 Z" fill="#174433" />
          <path d="M202 134 C232 134 226 156 192 152 Z" fill="#174433" />

          {/* Layered interactive roses */}
          {ROSES.map((r, i) => (
            <g
              key={i}
              className="rose-bloom cursor-pointer"
              transform={`translate(${r.cx} ${r.cy}) scale(${r.s})`}
              onClick={() => releasePetals(r.cx, r.cy)}
              role="button"
              tabIndex={0}
              aria-label={`Tap rose ${i + 1} to release petals`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  releasePetals(r.cx, r.cy);
                }
              }}
            >
              <circle r="24" fill="url(#rbOuter)" />
              <path d="M-19 -6 C-12 -22 12 -22 19 -6 C16 14 -16 14 -19 -6 Z" fill="#8B182C" />
              <path d="M-13 6 C-20 -10 -4 -20 10 -12 C20 -4 14 16 -2 15 Z" fill="url(#rbInner)" />
              <path d="M-8 -4 C-4 -14 10 -10 8 2 C6 11 -10 10 -8 -4 Z" fill="#781326" />
              <path d="M-4 -2 C0 -9 8 -4 4 4 C1 8 -6 4 -4 -2 Z" fill="#D4485E" opacity="0.88" />
              <circle cx="-2" cy="-1" r="2.2" fill="#4D0A17" />
            </g>
          ))}

          {/* Ivory pleated wrap front */}
          <path d="M98 134 L150 162 L202 134 L168 238 L132 238 Z" fill="url(#rbPaper)" stroke="#D4AF75" strokeWidth="1.2" />
          <path d="M126 150 L144 236 M174 150 L156 236" stroke="#C9B79B" strokeWidth="1" opacity="0.7" />

          {/* Champagne gold satin ribbon & bow */}
          <rect x="131" y="182" width="38" height="12" rx="4" fill="url(#rbGold)" />
          <path d="M150 188 C126 172 118 198 142 196 Z" fill="url(#rbGold)" />
          <path d="M150 188 C174 172 182 198 158 196 Z" fill="url(#rbGold)" />
          <path d="M145 194 L132 222 M155 194 L168 224" stroke="url(#rbGold)" strokeWidth="5" strokeLinecap="round" />
          <circle cx="150" cy="188" r="5" fill="#F6E6C0" />
        </g>

        {/* Floating released rose petals */}
        {petals.map((p) => (
          <path
            key={p.id}
            d="M0 0 C5 -7 12 -4 9 4 C6 10 -4 8 0 0 Z"
            fill="#A62238"
            opacity="0.88"
            transform={`translate(${p.x} ${p.y}) rotate(${p.rot})`}
          >
            <animateTransform
              attributeName="transform"
              type="translate"
              from={`${p.x} ${p.y}`}
              to={`${p.x + p.drift} ${p.y + 110}`}
              dur="2s"
              fill="freeze"
            />
            <animate attributeName="opacity" from="0.92" to="0" dur="2s" fill="freeze" />
          </path>
        ))}
      </svg>
      <p className="mt-1 text-[11px] font-light tracking-wide text-[#E8D3AA]/75">
        Tap any rose to release floating petals
      </p>
    </div>
  );
}
