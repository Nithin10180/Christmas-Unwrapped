import { memo, useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../../utils/device';

interface ChristmasBackgroundProps {
  dimmed?: boolean;
  carouselMode?: boolean;
}

export const ChristmasBackground = memo(function ChristmasBackground({
  dimmed = false,
  carouselMode = false,
}: ChristmasBackgroundProps) {
  const parallaxRef = useRef<HTMLDivElement | null>(null);

  // Subtle inertial camera parallax responding gently to cursor / touch without shaking
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const el = parallaxRef.current;
    if (!el) return;

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let rafId = 0;

    const handleMove = (e: PointerEvent) => {
      const nx = e.clientX / Math.max(1, window.innerWidth) - 0.5;
      const ny = e.clientY / Math.max(1, window.innerHeight) - 0.5;
      targetX = -nx * 14;
      targetY = -ny * 9;
    };

    const tick = () => {
      currentX += (targetX - currentX) * 0.04;
      currentY += (targetY - currentY) * 0.04;
      el.style.transform = `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(2)}px, 0) scale(1.045)`;
      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#050A12] select-none"
    >
      {/* Photorealistic European alpine village layer with gentle parallax */}
      <div
        ref={parallaxRef}
        className="absolute inset-0 will-change-transform"
        style={{ transform: 'translate3d(0, 0, 0) scale(1.045)' }}
      >
        <picture className="block h-full w-full">
          <source
            media="(min-width: 768px)"
            srcSet="/assets/illustrations/bg_desktop.webp"
          />
          <img
            src="/assets/illustrations/bg_mobile.webp"
            alt=""
            decoding="async"
            fetchPriority="high"
            className="h-full w-full object-cover object-[50%_42%] md:object-[64%_50%]"
          />
        </picture>

        {/* Subtle warm tungsten ambient breathing aligned with the real tree & street lamp */}
        <div
          className="anim-warm-breathe hidden md:block absolute right-[18%] top-[18%] h-[56%] w-[32%] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(232, 200, 134, 0.16) 0%, rgba(212, 175, 117, 0.06) 45%, transparent 72%)',
            mixBlendMode: 'screen',
          }}
        />
        <div
          className="anim-warm-breathe md:hidden absolute right-[10%] top-[34%] h-[36%] w-[56%] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(232, 200, 134, 0.16) 0%, rgba(212, 175, 117, 0.05) 48%, transparent 75%)',
            mixBlendMode: 'screen',
          }}
        />

        {/* Delicate occasional ambient shooting star across upper sky */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-[9%] h-[1.5px] w-[110px] rounded-full opacity-0 anim-shooting-star"
          style={{
            background:
              'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(232,211,170,0.85) 70%, #FFFFFF 100%)',
          }}
        />

        {/* Delicate drifting cloud mist across upper sky near the moon */}
        <div
          className="anim-mist absolute inset-x-[-10%] top-[4%] h-[28%]"
          style={{
            background:
              'radial-gradient(ellipse 46% 52% at 72% 45%, rgba(168, 198, 228, 0.16), transparent 72%), radial-gradient(ellipse 38% 46% at 32% 62%, rgba(132, 162, 198, 0.11), transparent 70%)',
          }}
        />

        {/* Subtle curling chimney smoke wisps aligned with cottage chimney */}
        <div className="hidden md:block absolute right-[10%] top-[37%] h-24 w-24">
          <span
            className="anim-chimney absolute bottom-0 left-0 h-9 w-9 rounded-full bg-[#DCE6F2]/18 blur-md"
            style={{ animationDelay: '0s' }}
          />
          <span
            className="anim-chimney absolute bottom-0 left-2 h-11 w-11 rounded-full bg-[#DCE6F2]/14 blur-lg"
            style={{ animationDelay: '3.6s' }}
          />
          <span
            className="anim-chimney absolute bottom-0 left-1 h-8 w-8 rounded-full bg-[#DCE6F2]/15 blur-md"
            style={{ animationDelay: '7s' }}
          />
        </div>
      </div>

      {/* Subtle directional legibility veil keeping left desktop composition & upper mobile sky crisp without muddying the village */}
      <div
        className="absolute inset-0 hidden md:block"
        style={{
          background:
            'linear-gradient(96deg, rgba(5, 10, 18, 0.62) 0%, rgba(5, 10, 18, 0.34) 36%, rgba(5, 10, 18, 0.04) 62%, rgba(5, 10, 18, 0.18) 100%)',
        }}
      />
      <div
        className="absolute inset-0 md:hidden"
        style={{
          background:
            'linear-gradient(180deg, rgba(5, 10, 18, 0.42) 0%, rgba(5, 10, 18, 0.08) 38%, rgba(5, 10, 18, 0.36) 70%, rgba(5, 10, 18, 0.72) 100%)',
        }}
      />

      {/* Atmospheric transition veil during 3D carousel & gift unwrapping */}
      <div
        className="absolute inset-0 transition-all duration-700 ease-out"
        style={{
          background: dimmed
            ? 'rgba(5, 10, 18, 0.76)'
            : carouselMode
              ? 'radial-gradient(ellipse at 50% 48%, rgba(5, 10, 18, 0.56) 0%, rgba(5, 10, 18, 0.78) 100%)'
              : 'transparent',
        }}
      />
    </div>
  );
});
