import { useEffect, useRef, useState } from 'react';
import { Gift, Sparkles } from 'lucide-react';
import { prefersReducedMotion } from '../../utils/device';

interface GiftMemeButtonProps {
  isGoldenTreasure?: boolean;
  onClick: () => void;
}

/**
 * Highly noticeable glowing call-to-action displayed prominently right below
 * the greeting & sender signature on every gift letter.
 * - Uses IntersectionObserver to trigger a graceful attention pulse when scrolled into view
 *   (or activates immediately if the letter fits without scrolling).
 * - Standard gifts (01-09): Red & metallic gold gradient -> "Watch Your Gift Meme"
 * - Gift No. 10 exclusive: Radiant royal gold gradient -> "Unlock Your Golden Surprise"
 */
export function GiftMemeButton({ isGoldenTreasure = false, onClick }: GiftMemeButtonProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [pulseActive, setPulseActive] = useState(false);
  const [bursting, setBursting] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || prefersReducedMotion()) return;

    const triggerPulse = () => {
      setPulseActive(true);
      window.setTimeout(() => setPulseActive(false), 2800);
    };

    if (typeof IntersectionObserver === 'undefined') {
      const t = window.setTimeout(triggerPulse, 950);
      return () => window.clearTimeout(t);
    }

    let fired = false;
    const obs = new IntersectionObserver(
      (entries) => {
        if (!fired && entries.some((e) => e.isIntersecting)) {
          fired = true;
          triggerPulse();
        }
      },
      { threshold: 0.45 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const handlePress = () => {
    setBursting(true);
    window.setTimeout(() => {
      setBursting(false);
      onClick();
    }, 240);
  };

  return (
    <div ref={containerRef} className="relative mx-auto mt-4 flex w-full max-w-[380px] flex-col items-center">
      <p className="mb-1.5 font-display text-[13.5px] font-semibold italic text-[#781C2D] sm:text-[14.5px]">
        {isGoldenTreasure
          ? 'Santa saved one last golden moment for you ✨'
          : 'Wait... Santa has one last surprise for you! 🎅'}
      </p>

      <div className="relative w-full">
        {/* Soft animated outer aura */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-1.5 rounded-full blur-lg transition-opacity duration-700 ${
            pulseActive ? 'opacity-95' : 'opacity-55'
          } ${isGoldenTreasure ? 'anim-meme-aura-gold' : 'anim-meme-aura-red'}`}
        />

        {/* Delicate floating golden particles around the CTA */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -left-2 -top-1.5 h-2 w-2 rounded-full bg-[#FBE5A2] opacity-80 anim-float-spark"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-1.5 bottom-0 h-1.5 w-1.5 rounded-full bg-[#FFE9B0] opacity-75 anim-float-spark"
          style={{ animationDelay: '1.1s' }}
        />

        {/* Click sparkle burst ring */}
        {bursting && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 animate-ping rounded-full border-2 border-[#FFF1C4]"
          />
        )}

        <button
          type="button"
          onClick={handlePress}
          className={`relative flex min-h-[54px] w-full items-center justify-center gap-2.5 overflow-hidden rounded-full px-6 py-3 text-[14.5px] font-bold tracking-[0.04em] shadow-xl transition-transform duration-200 hover:scale-[1.02] active:scale-[0.97] ${
            isGoldenTreasure ? 'btn-meme-royal-gold text-[#3B180E]' : 'btn-meme-red-gold text-[#FFF8EB]'
          } ${pulseActive ? 'ring-2 ring-[#FFF1C4]/90' : ''}`}
        >
          {/* Moving metallic light sheen reflection */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 anim-meme-sheen"
            style={{
              background:
                'linear-gradient(110deg, transparent 25%, rgba(255,248,220,0.42) 50%, transparent 75%)',
            }}
          />

          {isGoldenTreasure ? (
            <Sparkles className="relative z-10 h-5 w-5 shrink-0 animate-pulse text-[#591522]" />
          ) : (
            <Gift className="relative z-10 h-5 w-5 shrink-0 text-[#FBE5A2] anim-gift-bounce" />
          )}
          <span className="relative z-10">
            {isGoldenTreasure ? 'Unlock Your Golden Surprise' : 'Watch Your Gift Meme'}
          </span>
        </button>
      </div>

      <p className="mt-1.5 text-[11.5px] font-medium tracking-wide text-[#5C493A]">
        {isGoldenTreasure
          ? 'Santa saved something extra special for you.'
          : "Your Christmas surprise isn't over yet."}
      </p>
    </div>
  );
}
