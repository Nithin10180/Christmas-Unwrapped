import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { prefersReducedMotion } from '../../utils/device';

interface GiftVisualProps {
  recipientName: string;
  senderName: string;
  replayNonce: number;
}

/**
 * Gift 08 — A Christmas Blessing.
 * Respectful illuminated golden cross with star & heavenly rays.
 * Architecture preserves clean container slot for a future authorised personalised photo feature.
 */
export function ChristmasBlessing({ replayNonce }: GiftVisualProps) {
  const raysRef = useRef<SVGGElement | null>(null);
  const crossRef = useRef<SVGGElement | null>(null);
  const leftCloudRef = useRef<SVGGElement | null>(null);
  const rightCloudRef = useRef<SVGGElement | null>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(leftCloudRef.current, { x: 26 }, { x: -16, duration: 2.0, ease: 'power2.out' });
      gsap.fromTo(rightCloudRef.current, { x: -26 }, { x: 16, duration: 2.0, ease: 'power2.out' });
      gsap.fromTo(raysRef.current, { opacity: 0 }, { opacity: 0.9, duration: 1.5, delay: 0.35, ease: 'power2.out' });
      gsap.fromTo(crossRef.current, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 1.3, delay: 0.5, ease: 'power3.out' });
    });
    return () => ctx.revert();
  }, [replayNonce]);

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 300 245" className="h-[210px] w-[260px] sm:h-[234px] sm:w-[290px]">
        <defs>
          <radialGradient id="blHalo" cx="50%" cy="38%" r="55%">
            <stop offset="0%" stopColor="#FFF6DB" stopOpacity="0.62" />
            <stop offset="48%" stopColor="#D4AF75" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#050A12" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="blCross" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFF3D2" />
            <stop offset="50%" stopColor="#D4AF75" />
            <stop offset="100%" stopColor="#8E6B34" />
          </linearGradient>
        </defs>

        <circle cx="150" cy="108" r="118" fill="url(#blHalo)" />

        {/* Soft heavenly light rays */}
        <g ref={raysRef} opacity="0.85">
          {[15, 42, 72, 108, 138, 165].map((deg) => (
            <polygon
              key={deg}
              points="150,92 141,-20 159,-20"
              fill="#F5DFAB"
              opacity="0.1"
              transform={`rotate(${deg - 90} 150 92)`}
            />
          ))}
        </g>

        {/* Christmas Star above */}
        <polygon points="150,24 156,42 174,48 156,54 150,72 144,54 126,48 144,42" fill="#FFF8E2" />

        {/* Illuminated Golden Cross */}
        <g ref={crossRef}>
          <rect x="140" y="76" width="20" height="122" rx="4" fill="url(#blCross)" stroke="#FFF5D9" strokeWidth="1" />
          <rect x="108" y="108" width="84" height="18" rx="4" fill="url(#blCross)" stroke="#FFF5D9" strokeWidth="1" />
          <line x1="150" y1="82" x2="150" y2="192" stroke="#FFFDF4" strokeOpacity="0.48" strokeWidth="2" />
        </g>

        {/* Separating soft night clouds */}
        <g ref={leftCloudRef} opacity="0.34">
          <ellipse cx="78" cy="192" rx="58" ry="22" fill="#D7E4F2" />
          <ellipse cx="108" cy="182" rx="42" ry="18" fill="#E9F0F8" />
        </g>
        <g ref={rightCloudRef} opacity="0.34">
          <ellipse cx="222" cy="194" rx="58" ry="22" fill="#D7E4F2" />
          <ellipse cx="192" cy="184" rx="42" ry="18" fill="#E9F0F8" />
        </g>
      </svg>
    </div>
  );
}
