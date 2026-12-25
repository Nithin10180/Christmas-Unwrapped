import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Sparkles } from 'lucide-react';
import { prefersReducedMotion } from '../../utils/device';

interface GiftVisualProps {
  recipientName: string;
  senderName: string;
  replayNonce: number;
}

export function WishingStar({ replayNonce }: GiftVisualProps) {
  const starRef = useRef<SVGGElement | null>(null);
  const trailRef = useRef<SVGPathElement | null>(null);
  const [wish, setWish] = useState('');
  const [released, setReleased] = useState(false);
  const nextYear = new Date().getMonth() === 0 && new Date().getDate() === 1 ? new Date().getFullYear() : new Date().getFullYear() + 1;

  useEffect(() => {
    setReleased(false);
    if (!starRef.current) return;
    gsap.set(starRef.current, { x: 0, y: 0, scale: 1, opacity: 1 });
    gsap.set(trailRef.current, { opacity: 0 });
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(starRef.current, { y: 24, opacity: 0, scale: 0.78 }, { y: 0, opacity: 1, scale: 1, duration: 0.95, ease: 'power3.out' });
      gsap.to(starRef.current, { rotate: 8, duration: 2.8, repeat: -1, yoyo: true, ease: 'sine.inOut', transformOrigin: '150px 118px' });
    });
    return () => ctx.revert();
  }, [replayNonce]);

  const handleRelease = () => {
    if (released) return;
    setReleased(true);
    setWish(''); // Intentionally keep typed wish strictly local & cleared (NEVER sent to backend!)
    if (!starRef.current || prefersReducedMotion()) return;
    gsap.timeline()
      .to(trailRef.current, { opacity: 0.9, duration: 0.35 }, 0)
      .to(starRef.current, { x: 165, y: -155, scale: 0.25, opacity: 0, duration: 1.4, ease: 'power2.in' }, 0)
      .to(trailRef.current, { opacity: 0, duration: 0.7 }, 0.7);
  };

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 300 225" className="h-[195px] w-[260px] overflow-visible sm:h-[215px] sm:w-[290px]">
        <defs>
          <radialGradient id="wsHalo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F5DFAC" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#D4AF75" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="wsFacetA" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFF5D8" />
            <stop offset="100%" stopColor="#C8A05C" />
          </linearGradient>
          <linearGradient id="wsFacetB" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#DFBD7F" />
            <stop offset="100%" stopColor="#8A6832" />
          </linearGradient>
        </defs>

        <circle cx="150" cy="118" r="95" fill="url(#wsHalo)" />

        <path
          ref={trailRef}
          d="M150 118 Q210 60 305 -25"
          fill="none"
          stroke="#F4DDA6"
          strokeWidth="3.5"
          strokeLinecap="round"
          opacity="0"
        />

        <g ref={starRef}>
          {/* Dimensional 8-point champagne-gold compass star */}
          <polygon points="150,24 166,102 244,118 166,134 150,212 134,134 56,118 134,102" fill="url(#wsFacetA)" stroke="#FFF6DE" strokeWidth="0.9" />
          <polygon points="150,24 166,102 150,118" fill="#8C6A34" opacity="0.5" />
          <polygon points="244,118 166,134 150,118" fill="url(#wsFacetB)" opacity="0.65" />
          <polygon points="150,212 134,134 150,118" fill="#8C6A34" opacity="0.55" />
          <polygon points="56,118 134,102 150,118" fill="url(#wsFacetB)" opacity="0.55" />
          <polygon points="150,62 161,107 206,118 161,129 150,174 139,129 94,118 139,107" fill="#FFF7DF" opacity="0.32" />
          <circle cx="150" cy="118" r="6" fill="#FFFDF5" />
        </g>
      </svg>

      {!released ? (
        <div className="mt-1 flex w-full max-w-[300px] flex-col gap-2">
          <label htmlFor="private-wish" className="text-center text-[11px] font-medium uppercase tracking-[0.18em] text-[#E8D3AA]">
            Make a Wish for {nextYear}
          </label>
          <input
            id="private-wish"
            type="text"
            maxLength={140}
            value={wish}
            onChange={(e) => setWish(e.target.value)}
            placeholder="Optional private wish (stays on this device)"
            className="min-h-[40px] rounded-full border border-[#D4AF75]/40 bg-[#050A12]/70 px-4 text-center text-xs text-[#F5EFE5] placeholder-[#F4F7FA]/40 focus:border-[#D4AF75] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleRelease}
            className="btn-burgundy-luxe inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full text-xs font-medium text-[#F5EFE5]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#E8D3AA]" />
            Release My Wish
          </button>
        </div>
      ) : (
        <p className="mt-2 rounded-full border border-[#D4AF75]/40 bg-[#050A12]/65 px-4 py-1.5 text-xs text-[#E8D3AA]">
          Your wish is rising into the winter sky ✨
        </p>
      )}
    </div>
  );
}
