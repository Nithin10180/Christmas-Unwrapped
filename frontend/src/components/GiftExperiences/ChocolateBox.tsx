import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { prefersReducedMotion } from '../../utils/device';

interface GiftVisualProps {
  recipientName: string;
  senderName: string;
  replayNonce: number;
}

const CHOCOLATES = [
  { id: 0, label: 'Dark Truffle', fill: '#3B2016', accent: '#D4AF75', note: 'You are appreciated.' },
  { id: 1, label: 'Milk Praline', fill: '#6E4229', accent: '#F0DEC0', note: 'Good things take time.' },
  { id: 2, label: 'White Velvet', fill: '#EDE4D6', accent: '#A88248', note: 'Your best days are ahead.' },
  { id: 3, label: 'Hazelnut Gold', fill: '#56301D', accent: '#E8D3AA', note: 'Keep believing in yourself.' },
  { id: 4, label: 'Caramel Ganache', fill: '#7D4B2B', accent: '#F4DFB4', note: 'You deserve happiness.' },
  { id: 5, label: 'Espresso Dark', fill: '#2B150E', accent: '#C8A366', note: 'Your kindness makes a difference.' },
];

export function ChocolateBox({ replayNonce }: GiftVisualProps) {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const lidRef = useRef<HTMLDivElement | null>(null);
  const [selectedNote, setSelectedNote] = useState<string | null>(null);

  useEffect(() => {
    if (!lidRef.current) return;
    const ctx = gsap.context(() => {
      if (prefersReducedMotion()) {
        gsap.set(lidRef.current, { y: -12, opacity: 0.25 });
      } else {
        gsap.fromTo(
          lidRef.current,
          { rotateX: 0, y: 0, opacity: 1 },
          { rotateX: -128, y: -14, opacity: 0.2, duration: 1.05, delay: 0.35, ease: 'power3.inOut' }
        );
      }
    }, boxRef);
    return () => ctx.revert();
  }, [replayNonce]);

  return (
    <div ref={boxRef} className="flex flex-col items-center">
      <div className="relative mx-auto w-[278px] [perspective:900px] sm:w-[310px]">
        {/* Velvet tray exterior */}
        <div
          className="relative rounded-[18px] border-2 border-[#D4AF75] p-3.5 shadow-[0_24px_50px_rgba(0,0,0,0.6)]"
          style={{ background: 'linear-gradient(145deg, #5E1626 0%, #3E0D19 100%)' }}
        >
          <div className="grid grid-cols-3 gap-2.5 rounded-xl border border-[#D4AF75]/35 bg-[#1B0B10]/85 p-3">
            {CHOCOLATES.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => setSelectedNote(ch.note)}
                aria-label={`${ch.label} — reveal uplifting message`}
                className="group relative flex aspect-square items-center justify-center rounded-xl border border-[#D4AF75]/45 transition hover:scale-105 active:scale-95"
                style={{
                  background: `radial-gradient(circle at 30% 28%, ${ch.accent}33 0%, ${ch.fill} 55%, #160906 100%)`,
                }}
              >
                {/* Foil drizzle accent */}
                <svg viewBox="0 0 48 48" className="h-9 w-9">
                  <circle cx="24" cy="24" r="17" fill={ch.fill} stroke={ch.accent} strokeWidth="1.2" opacity="0.9" />
                  <path
                    d="M11 20 Q24 12 37 22 M12 28 Q24 21 36 30"
                    fill="none"
                    stroke={ch.accent}
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    opacity="0.82"
                  />
                  <ellipse cx="18" cy="15" rx="4" ry="2" fill="#FFF8EB" opacity="0.32" />
                </svg>
              </button>
            ))}
          </div>

          {/* Hinged velvet lid opening gracefully on mount */}
          <div
            ref={lidRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex origin-top items-center justify-center rounded-[16px] border-2 border-[#D4AF75]"
            style={{ background: 'linear-gradient(155deg, #7A1E32 0%, #4C101E 100%)' }}
          >
            <div className="h-full w-4 bg-gradient-to-b from-[#E8D3AA] via-[#D4AF75] to-[#A68247] opacity-85" />
            <div className="absolute inset-x-0 h-4 bg-gradient-to-r from-[#A68247] via-[#F0DCAC] to-[#A68247] opacity-85" />
          </div>
        </div>
      </div>

      <p
        aria-live="polite"
        className="mt-3 min-h-[20px] rounded-full border border-[#D4AF75]/35 bg-[#050A12]/65 px-4 py-1 text-[11.5px] font-medium text-[#E8D3AA]"
      >
        {selectedNote ? `“${selectedNote}”` : 'Tap any chocolate for a sweet note'}
      </p>
    </div>
  );
}
