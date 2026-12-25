import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { prefersReducedMotion } from '../../utils/device';

export interface ButterflyPalette {
  id: number;
  outer: string;
  inner: string;
  vein: string;
  scale: number;
  delay: number;
  targetX: number;
  targetY: number;
  driftX: number;
  flapSpeed: number;
  isResting?: boolean;
}

/**
 * Generates adaptive luxury butterfly swarm emerging visibly from inside the golden envelope.
 * Desktop: 14 butterflies, Mobile: 8 butterflies, Low-end: 5 butterflies.
 */
export function buildButterflySwarm(): ButterflyPalette[] {
  const hw = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency ?? 4 : 4;
  const isMob = typeof window !== 'undefined' && window.innerWidth < 640;
  const count = hw <= 2 ? 5 : isMob ? 8 : 14;

  const palettes = [
    { outer: '#E8CFA0', inner: '#FFF6DE', vein: '#8F6D34' }, // Champagne gold
    { outer: '#FAF5EC', inner: '#E9DFCE', vein: '#B59052' }, // Ivory white
    { outer: '#E5BFA8', inner: '#FCEAE0', vein: '#8F5E48' }, // Soft rose gold
    { outer: '#1B2D4E', inner: '#D4AF75', vein: '#F4DFB4' }, // Midnight blue + gold edge
    { outer: '#DFB06A', inner: '#FBE8C2', vein: '#7D5822' }, // Warm amber
  ];

  return Array.from({ length: count }, (_, i) => {
    const p = palettes[i % palettes.length];
    const side = i % 2 === 0 ? -1 : 1;
    const isResting = i === count - 1;
    return {
      id: i,
      outer: p.outer,
      inner: p.inner,
      vein: p.vein,
      scale: isResting ? 0.92 : 0.62 + (i % 4) * 0.14,
      delay: i * 0.22,
      targetX: isResting ? 115 : side * (65 + ((i * 37) % 165)),
      targetY: isResting ? -92 : -(95 + ((i * 43) % 160)),
      driftX: side * (16 + (i % 3) * 14),
      flapSpeed: 0.16 + (i % 5) * 0.035,
      isResting,
    };
  });
}

interface ButterflySwarmProps {
  butterflies: ButterflyPalette[];
  active: boolean;
  onRestFlutter?: () => void;
}

export function ButterflySwarm({ butterflies, active }: ButterflySwarmProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!active || !containerRef.current) return;
    const ctx = gsap.context(() => {
      butterflies.forEach((b) => {
        const node = `.bf-${b.id}`;
        const wingL = `.bf-l-${b.id}`;
        const wingR = `.bf-r-${b.id}`;

        // Continuous articulated wing flapping around thorax hinge
        gsap.to(wingL, {
          scaleX: 0.22,
          transformOrigin: 'right center',
          duration: b.isResting ? 0.65 : b.flapSpeed,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
        gsap.to(wingR, {
          scaleX: 0.22,
          transformOrigin: 'left center',
          duration: b.isResting ? 0.65 : b.flapSpeed,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });

        if (prefersReducedMotion()) {
          gsap.set(node, { x: b.targetX, y: b.targetY, opacity: b.isResting ? 1 : 0.4 });
          return;
        }

        // Emerge straight UP out of the golden envelope mouth, then curve outward!
        const tl = gsap.timeline({ delay: b.delay });
        tl.fromTo(
          node,
          { x: 0, y: 12, scale: 0.25, opacity: 0 },
          { x: b.driftX * 0.3, y: -42, scale: b.scale * 0.78, opacity: 0.96, duration: 0.85, ease: 'power2.out' }
        );
        if (b.isResting) {
          // One butterfly gently lands on upper edge of letter and stays slowly fluttering!
          tl.to(node, {
            x: b.targetX,
            y: b.targetY,
            scale: b.scale,
            rotation: -14,
            duration: 2.8,
            ease: 'power2.inOut',
          });
        } else {
          tl.to(node, {
            x: b.targetX,
            y: b.targetY,
            scale: b.scale,
            rotation: b.targetX > 0 ? 18 : -18,
            duration: 2.4,
            ease: 'sine.inOut',
          }).to(node, {
            x: b.targetX + b.driftX * 2.1,
            y: b.targetY - 120,
            opacity: 0,
            duration: 2.6,
            ease: 'power1.in',
          });
        }
      });
    }, containerRef);

    return () => ctx.revert();
  }, [active, butterflies]);

  if (!active) return null;

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute left-1/2 top-[44%] z-30 h-0 w-0"
    >
      {butterflies.map((b) => (
        <div
          key={b.id}
          className={`bf-${b.id} absolute -left-5 -top-5 opacity-0`}
        >
          <svg viewBox="0 0 48 40" className="h-9 w-11 overflow-visible drop-shadow-[0_3px_8px_rgba(212,175,117,0.45)]">
            {/* Left articulated wing with veins */}
            <g className={`bf-l-${b.id}`}>
              <path
                d="M24 20 C12 2 2 6 4 19 C5 25 14 25 24 21 Z"
                fill={b.outer}
                fillOpacity="0.9"
                stroke={b.vein}
                strokeWidth="0.9"
              />
              <path
                d="M24 21 C12 24 8 34 15 36 C20 37 23 28 24 22 Z"
                fill={b.inner}
                fillOpacity="0.88"
                stroke={b.vein}
                strokeWidth="0.8"
              />
              <line x1="22" y1="19" x2="9" y2="12" stroke={b.vein} strokeWidth="0.6" opacity="0.65" />
            </g>
            {/* Right articulated wing with veins */}
            <g className={`bf-r-${b.id}`}>
              <path
                d="M24 20 C36 2 46 6 44 19 C43 25 34 25 24 21 Z"
                fill={b.outer}
                fillOpacity="0.9"
                stroke={b.vein}
                strokeWidth="0.9"
              />
              <path
                d="M24 21 C36 24 40 34 33 36 C28 37 25 28 24 22 Z"
                fill={b.inner}
                fillOpacity="0.88"
                stroke={b.vein}
                strokeWidth="0.8"
              />
              <line x1="26" y1="19" x2="39" y2="12" stroke={b.vein} strokeWidth="0.6" opacity="0.65" />
            </g>
            {/* Thorax & delicate antennae */}
            <ellipse cx="24" cy="21" rx="1.6" ry="7" fill="#3B2918" />
            <path d="M23.5 15 Q20 8 17 6 M24.5 15 Q28 8 31 6" fill="none" stroke="#3B2918" strokeWidth="0.7" strokeLinecap="round" />
          </svg>
        </div>
      ))}
    </div>
  );
}
