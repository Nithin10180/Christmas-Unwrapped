import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { prefersReducedMotion } from '../../utils/device';
import { ButterflySwarm, buildButterflySwarm } from './Butterfly';

interface GoldenEnvelopeProps {
  recipientName: string;
  senderName: string;
  replayNonce: number;
  onLetterRevealed?: () => void;
}

/**
 * Gift 10 — The Golden Letter (Flagship Showpiece).
 * Waits for physical tap/click/keyboard press on the embossed burgundy wax seal,
 * hinges the champagne-gold flap open, releases articulated butterflies FROM INSIDE
 * the envelope mouth, and unveils the ivory handwritten letter.
 */
export function GoldenEnvelope({
  recipientName,
  senderName,
  replayNonce,
  onLetterRevealed,
}: GoldenEnvelopeProps) {
  const flapRef = useRef<HTMLDivElement | null>(null);
  const sealRef = useRef<HTMLButtonElement | null>(null);
  const dustRef = useRef<HTMLDivElement | null>(null);
  const [opened, setOpened] = useState(false);
  const [swarmActive, setSwarmActive] = useState(false);
  const butterflies = useMemo(() => buildButterflySwarm(), []);

  useEffect(() => {
    setOpened(false);
    setSwarmActive(false);
    if (flapRef.current) gsap.set(flapRef.current, { rotateX: 0 });
    if (sealRef.current) gsap.set(sealRef.current, { scale: 1, opacity: 1 });
  }, [replayNonce]);

  const handleBreakSeal = () => {
    if (opened) return;
    setOpened(true);

    if (prefersReducedMotion()) {
      setSwarmActive(true);
      onLetterRevealed?.();
      return;
    }

    const tl = gsap.timeline();
    // 0–1s: Wax seal reacts & dissolves cleanly
    tl.to(sealRef.current, { scale: 1.12, duration: 0.22, ease: 'power1.out' }, 0)
      .to(sealRef.current, { scale: 0.65, opacity: 0, duration: 0.45, ease: 'power2.in' }, 0.22)
      // 1–2.5s: Upper flap hinges open realistically
      .to(
        flapRef.current,
        { rotateX: 172, duration: 1.25, ease: 'power2.inOut', transformOrigin: 'top center' },
        0.55
      )
      // 2.5–4s: Golden dust & articulated butterfly swarm emerge from INSIDE the opening!
      .call(() => setSwarmActive(true), [], 1.55)
      .fromTo(
        dustRef.current,
        { opacity: 0, scale: 0.7 },
        { opacity: 0.9, scale: 1.2, duration: 1.1, ease: 'power2.out' },
        1.55
      )
      .to(dustRef.current, { opacity: 0, duration: 1.2 }, 2.9)
      // Notify parent to smoothly reveal the handwritten ivory letter!
      .call(() => onLetterRevealed?.(), [], 3.1);
  };

  return (
    <div className="relative flex flex-col items-center py-2">
      <div className="relative mx-auto w-[300px] [perspective:1100px] sm:w-[356px]">
        {/* Textured champagne-gold envelope body */}
        <div
          className="relative flex h-[212px] w-full flex-col items-center justify-end overflow-visible rounded-[18px] border border-[#F0DCAC]/85 shadow-[0_26px_64px_rgba(0,0,0,0.65)] sm:h-[234px]"
          style={{
            background: 'linear-gradient(155deg, #F0DCB0 0%, #CFA868 55%, #A68246 100%)',
          }}
        >
          {/* Inner warm glow inside envelope mouth */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-4 top-2 h-24 rounded-full transition-opacity duration-700 ${
              opened ? 'opacity-90' : 'opacity-0'
            }`}
            style={{
              background: 'radial-gradient(circle, rgba(255,244,205,0.82) 0%, rgba(212,175,117,0) 70%)',
            }}
          />

          {/* Golden dust burst emerging on open */}
          <div
            ref={dustRef}
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-10 h-28 w-44 -translate-x-1/2 opacity-0"
            style={{
              background: 'radial-gradient(circle, rgba(255,242,196,0.75) 0%, rgba(212,175,117,0.18) 55%, transparent 78%)',
            }}
          />

          {/* Articulated butterflies clipped to emerge from inside envelope mouth */}
          <ButterflySwarm butterflies={butterflies} active={swarmActive} />

          {/* Fine embossed inner border */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[10px] rounded-[12px] border border-[#4E3618]/28"
          />

          {/* Envelope upper hinged flap */}
          <div
            ref={flapRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[120px] origin-top rounded-t-[18px]"
            style={{
              background: 'linear-gradient(180deg, #E8CE96 0%, #C59B57 100%)',
              clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
            }}
          />

          {/* Handwritten recipient & sender inscription on envelope */}
          <div className="relative z-10 pb-4 text-center text-[#2B1D0F]">
            <p className="font-signature text-[1.95rem] leading-none text-[#4A1220]">
              To: {recipientName.trim() || 'Friend'}
            </p>
            <p className="mt-1 font-display text-xs italic tracking-wide text-[#3B2814]/90">
              From: {senderName.trim() || 'Nithin'}
            </p>
          </div>

          {/* Interactive deep burgundy wax seal centered via flex wrapper so GSAP scale never shifts it! */}
          <div className="pointer-events-none absolute inset-x-0 top-[74px] z-30 flex justify-center sm:top-[80px]">
            <button
              ref={sealRef}
              type="button"
              onClick={handleBreakSeal}
              aria-label="Tap the wax seal to open your golden letter"
              className="pointer-events-auto flex h-[64px] w-[64px] cursor-pointer items-center justify-center rounded-full border-2 border-[#F3DFB4]/90 shadow-[0_10px_24px_rgba(32,12,18,0.55)] transition hover:scale-105 focus:outline-none focus:ring-2 focus:ring-[#FFF0C8]"
              style={{
                background: 'radial-gradient(circle at 34% 30%, #9E263B 0%, #6D1425 60%, #420914 100%)',
              }}
            >
              <svg viewBox="0 0 36 36" className="h-7 w-7 text-[#F3DFB4]">
                <polygon
                  points="18,4 21,14 31,18 21,22 18,32 15,22 5,18 15,14"
                  fill="currentColor"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {!opened ? (
        <div className="mt-3 text-center">
          <p className="font-display text-sm italic text-[#F5EFE5]/90">
            A little letter, written especially for you.
          </p>
          <p className="mt-0.5 text-[11px] font-medium uppercase tracking-[0.2em] text-[#D4AF75]">
            Tap the seal to open
          </p>
        </div>
      ) : (
        <p className="mt-2 text-[11px] font-light tracking-wide text-[#E8D3AA]/80">
          May these butterflies carry light into your new year ✨
        </p>
      )}
    </div>
  );
}
