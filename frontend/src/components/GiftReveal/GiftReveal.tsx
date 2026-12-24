import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { GIFT_WRAPPING_MAP, type GiftId } from '../../config/gifts';
import { prefersReducedMotion } from '../../utils/device';
import { GiftBoxArt } from '../GiftBox/GiftBoxArt';

interface GiftRevealProps {
  giftId: GiftId;
  onGoldenBurst: (centerX: number, centerY: number) => void;
  onRevealed: () => void;
}

export function GiftReveal({ giftId, onGoldenBurst, onRevealed }: GiftRevealProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const glowRef = useRef<HTMLDivElement | null>(null);
  const [lidOpen, setLidOpen] = useState(0);

  const visual = GIFT_WRAPPING_MAP[giftId] ?? GIFT_WRAPPING_MAP.gift_01;

  useEffect(() => {
    const reduced = prefersReducedMotion();
    const boxEl = boxRef.current;
    const glowEl = glowRef.current;
    if (!boxEl || !glowEl) return;

    const tl = gsap.timeline();
    if (reduced) {
      tl.fromTo(boxEl, { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.35 })
        .call(() => setLidOpen(1))
        .to({}, { duration: 0.45 })
        .call(() => {
          onGoldenBurst(window.innerWidth * 0.5, window.innerHeight * 0.45);
          onRevealed();
        });
      return () => {
        tl.kill();
      };
    }

    tl.fromTo(
      boxEl,
      { scale: 0.32, y: -40, opacity: 0, rotate: -6 },
      { scale: 1.08, y: 0, opacity: 1, rotate: 0, duration: 0.78, ease: 'back.out(1.4)' }
    )
      .to(
        glowEl,
        { opacity: 0.9, scale: 1.25, duration: 0.5, ease: 'power2.out' },
        '-=0.35'
      )
      // Gentle anticipation wiggle as the ribbon unties
      .to(boxEl, { rotation: -4, duration: 0.12, ease: 'power1.inOut' })
      .to(boxEl, { rotation: 4, duration: 0.14, ease: 'power1.inOut' })
      .to(boxEl, { rotation: 0, duration: 0.12, ease: 'power1.inOut' })
      // Lift lid & release golden burst
      .call(() => {
        setLidOpen(1);
        onGoldenBurst(window.innerWidth * 0.5, window.innerHeight * 0.46);
      })
      .to(glowEl, { opacity: 1, scale: 2.1, duration: 0.72, ease: 'power2.out' })
      .to(boxEl, { scale: 1.16, y: 12, opacity: 0, duration: 0.52, ease: 'power2.in' }, '-=0.12')
      .call(onRevealed);

    return () => {
      tl.kill();
    };
  }, [onGoldenBurst, onRevealed]);

  return (
    <div
      ref={stageRef}
      data-snow-ignore="true"
      className="fixed inset-0 z-25 flex items-center justify-center px-4"
      role="status"
      aria-live="polite"
      aria-label="Opening your Christmas surprise"
    >
      {/* Warm golden burst aura */}
      <div
        ref={glowRef}
        aria-hidden="true"
        className="pointer-events-none absolute h-64 w-64 rounded-full opacity-0"
        style={{
          background:
            'radial-gradient(circle, rgba(255, 248, 220, 0.95) 0%, rgba(244, 213, 141, 0.62) 34%, rgba(244, 213, 141, 0) 72%)',
        }}
      />

      <div className="relative flex flex-col items-center">
        <div ref={boxRef}>
          <GiftBoxArt
            visual={visual}
            size={210}
            showSnowCap={false}
            lidOpenProgress={lidOpen}
            className="h-[195px] w-[195px] drop-shadow-[0_24px_45px_rgba(2,8,20,0.75)] sm:h-[230px] sm:w-[230px]"
          />
        </div>
        <p className="font-editorial mt-3 rounded-full border border-[#F4D58D]/30 bg-[#07152E]/72 px-4 py-1.5 text-base italic tracking-wide text-[#F4D58D] shadow-lg backdrop-blur-sm">
          Unwrapping your surprise…
        </p>
      </div>
    </div>
  );
}
