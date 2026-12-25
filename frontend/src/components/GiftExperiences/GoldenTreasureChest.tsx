import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Download, Mail, Sparkles } from 'lucide-react';
import { SITE_CONFIG } from '../../config/site';
import { prefersReducedMotion } from '../../utils/device';
import { generateGoldenTicketPng } from '../../utils/goldenTicketPng';

interface GoldenTreasureChestProps {
  recipientName: string;
  senderName: string;
  replayNonce: number;
  onContinueToEnvelope: () => void;
}

/**
 * Brand-new Gift No. 10: THE GOLDEN CHRISTMAS TREASURE.
 * Mahogany & royal-gold luxury chest with rotating golden lock, rising crystal star,
 * decorative virtual coins & ornaments (explicitly decorative keepsake, no real-money implication),
 * and personalised downloadable THE GOLDEN CHRISTMAS TICKET!
 */
export function GoldenTreasureChest({
  recipientName,
  senderName,
  replayNonce,
  onContinueToEnvelope,
}: GoldenTreasureChestProps) {
  const chestLidRef = useRef<SVGGElement | null>(null);
  const lockRef = useRef<SVGGElement | null>(null);
  const glowRef = useRef<HTMLDivElement | null>(null);
  const starRef = useRef<HTMLDivElement | null>(null);
  const ticketRef = useRef<HTMLDivElement | null>(null);

  const [unlocked, setUnlocked] = useState(false);
  const [ticketReady, setTicketReady] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    setUnlocked(false);
    setTicketReady(false);
    if (chestLidRef.current) gsap.set(chestLidRef.current, { rotation: 0, y: 0 });
    if (lockRef.current) gsap.set(lockRef.current, { rotation: 0, scale: 1, opacity: 1 });
    if (glowRef.current) gsap.set(glowRef.current, { opacity: 0, scale: 0.7 });
    if (starRef.current) gsap.set(starRef.current, { opacity: 0, y: 24, scale: 0.5 });
  }, [replayNonce]);

  const handleUnlock = () => {
    if (unlocked) return;
    setUnlocked(true);

    if (prefersReducedMotion()) {
      setTicketReady(true);
      return;
    }

    const tl = gsap.timeline();
    tl.to(lockRef.current, { rotation: 36, scale: 1.12, duration: 0.45, ease: 'back.out(1.7)', transformOrigin: '50% 50%' }, 0)
      .to(lockRef.current, { opacity: 0, y: 12, duration: 0.35, ease: 'power2.in' }, 0.48)
      .to(
        chestLidRef.current,
        { rotation: -26, y: -18, duration: 1.0, ease: 'power3.inOut', transformOrigin: '14% 85%' },
        0.72
      )
      .to(glowRef.current, { opacity: 1, scale: 1.25, duration: 0.9, ease: 'power2.out' }, 0.95)
      .to(starRef.current, { opacity: 1, y: -42, scale: 1.05, duration: 1.15, ease: 'power3.out' }, 1.08)
      .call(() => setTicketReady(true), [], 1.85);
  };

  useEffect(() => {
    if (ticketReady && ticketRef.current && !prefersReducedMotion()) {
      gsap.fromTo(
        ticketRef.current,
        { opacity: 0, y: 20, scale: 0.92 },
        { opacity: 1, y: 0, scale: 1, duration: 0.75, ease: 'power3.out' }
      );
    }
  }, [ticketReady]);

  const handleDownloadTicket = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      const blob = await generateGoldenTicketPng({ recipientName, senderName });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'The-Golden-Christmas-Ticket.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="relative flex w-full flex-col items-center">
      {/* Interactive Mahogany & Royal Gold Treasure Chest */}
      <div className="relative flex h-[220px] w-full max-w-[340px] items-center justify-center sm:h-[240px]">
        {/* Warm golden interior bloom */}
        <div
          ref={glowRef}
          aria-hidden="true"
          className="pointer-events-none absolute top-4 h-44 w-64 rounded-full opacity-0"
          style={{
            background:
              'radial-gradient(circle, rgba(255,244,196,0.92) 0%, rgba(212,175,117,0.34) 48%, transparent 74%)',
          }}
        />

        {/* Rising rotating crystal Christmas star */}
        <div
          ref={starRef}
          aria-hidden="true"
          className="pointer-events-none absolute top-8 z-20 opacity-0"
        >
          <svg
            viewBox="0 0 80 80"
            className="h-20 w-20 animate-[spin_14s_linear_infinite] drop-shadow-[0_0_18px_rgba(255,235,168,0.9)]"
          >
            <defs>
              <linearGradient id="crystal-star-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="50%" stopColor="#FCE7A2" />
                <stop offset="100%" stopColor="#C89438" />
              </linearGradient>
            </defs>
            <polygon
              points="40,4 48,28 74,40 48,52 40,76 32,52 6,40 32,28"
              fill="url(#crystal-star-grad)"
              stroke="#FFF8DC"
              strokeWidth="1.2"
            />
            <polygon points="40,16 44,34 62,40 44,46 40,64 36,46 18,40 36,34" fill="#FFFFFF" opacity="0.55" />
          </svg>
        </div>

        <button
          type="button"
          onClick={handleUnlock}
          disabled={unlocked}
          aria-label="Tap the golden lock to open your Golden Christmas Treasure"
          className={`relative z-10 cursor-pointer transition-transform focus:outline-none ${
            unlocked ? '' : 'hover:scale-[1.03] active:scale-[0.98]'
          }`}
        >
          <svg viewBox="0 0 320 205" className="h-[188px] w-[290px] sm:h-[205px] sm:w-[320px]">
            <defs>
              <linearGradient id="mahog-body" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#5C241E" />
                <stop offset="55%" stopColor="#3B1512" />
                <stop offset="100%" stopColor="#1F0A09" />
              </linearGradient>
              <linearGradient id="royal-gold" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FBEAB8" />
                <stop offset="45%" stopColor="#D6A84E" />
                <stop offset="100%" stopColor="#8E641E" />
              </linearGradient>
            </defs>

            {/* Contact shadow */}
            <ellipse cx="160" cy="186" rx="124" ry="11" fill="rgba(0,0,0,0.48)" />

            {/* Decorative coins & ornaments resting inside velvet chest cavity */}
            <g opacity={unlocked ? 1 : 0.2}>
              <rect x="64" y="88" width="192" height="24" rx="6" fill="#4E0E1D" />
              {[84, 108, 132, 160, 186, 212, 232].map((cx, i) => (
                <ellipse key={cx} cx={cx} cy={98 - (i % 3) * 4} rx="12" ry="7" fill="url(#royal-gold)" />
              ))}
              <circle cx="118" cy="86" r="10" fill="#B62942" />
              <circle cx="204" cy="84" r="11" fill="#1C5B44" />
            </g>

            {/* Lower mahogany chest base */}
            <rect x="48" y="96" width="224" height="84" rx="10" fill="url(#mahog-body)" stroke="url(#royal-gold)" strokeWidth="5" />
            {/* Vertical gold bands & corner studs */}
            <rect x="92" y="96" width="14" height="84" fill="url(#royal-gold)" />
            <rect x="214" y="96" width="14" height="84" fill="url(#royal-gold)" />
            <rect x="48" y="130" width="224" height="7" fill="url(#royal-gold)" opacity="0.55" />
            {[60, 260].map((sx) =>
              [110, 166].map((sy) => <circle key={`${sx}-${sy}`} cx={sx} cy={sy} r="3.5" fill="#FBEAB8" />)
            )}

            {/* Hinged arched lid */}
            <g ref={chestLidRef}>
              <path
                d="M44 98 C44 54, 72 34, 160 34 C248 34, 276 54, 276 98 Z"
                fill="url(#mahog-body)"
                stroke="url(#royal-gold)"
                strokeWidth="5"
              />
              <rect x="92" y="38" width="14" height="60" fill="url(#royal-gold)" />
              <rect x="214" y="38" width="14" height="60" fill="url(#royal-gold)" />
              {/* Festive engraved crest */}
              <polygon
                points="160,48 165,61 178,66 165,71 160,84 155,71 142,66 155,61"
                fill="url(#royal-gold)"
                opacity="0.92"
              />
            </g>

            {/* Interactive ornate golden padlock */}
            <g ref={lockRef}>
              <path
                d="M148 94 V82 C148 72, 172 72, 172 82 V94"
                stroke="#FBEAB8"
                strokeWidth="5.5"
                fill="none"
                strokeLinecap="round"
              />
              <rect x="136" y="92" width="48" height="44" rx="10" fill="url(#royal-gold)" stroke="#5C3E10" strokeWidth="2" />
              <circle cx="160" cy="111" r="6" fill="#3B1A12" />
              <rect x="157.5" y="113" width="5" height="12" rx="2" fill="#3B1A12" />
            </g>
          </svg>
        </button>
      </div>

      {!unlocked && (
        <p className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#E8D3AA]">
          <Sparkles className="h-3.5 w-3.5 text-[#D4AF75]" />
          Tap the golden lock to unlock
        </p>
      )}

      {/* Personalised Decorative Golden Christmas Ticket */}
      {ticketReady && (
        <div ref={ticketRef} className="mt-2 w-full max-w-[490px] space-y-3">
          <div
            className="relative overflow-hidden rounded-[20px] border-2 border-[#FFF1C4]/90 px-6 py-5 text-center shadow-[0_24px_56px_rgba(0,0,0,0.68)]"
            style={{
              background:
                'linear-gradient(145deg, #F8E6B6 0%, #DBB76C 38%, #FBF1D0 60%, #B88738 100%)',
            }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-[9px] rounded-[13px] border border-[#591522]/38"
            />
            <p className="relative z-10 text-[9.5px] font-bold uppercase tracking-[0.24em] text-[#591522]">
              Gift No. 10 · Exclusive Keepsake
            </p>
            <h3 className="font-display relative z-10 mt-1 text-[clamp(1.2rem,4vw,1.55rem)] font-semibold tracking-[0.06em] text-[#2E1611]">
              THE GOLDEN CHRISTMAS TICKET
            </h3>
            <p className="relative z-10 mt-2 font-display text-xs italic text-[#591522]/80">
              Presented to:
            </p>
            <p className="font-signature relative z-10 text-[clamp(2rem,6vw,2.65rem)] leading-none text-[#591522]">
              {recipientName.trim() || 'Friend'}
            </p>
            <p className="font-display relative z-10 mx-auto mt-2 max-w-[360px] text-[13px] italic leading-snug text-[#3B2214]">
              For a year filled with happiness, unexpected opportunities and beautiful memories.
            </p>
            <p className="relative z-10 mt-2.5 text-[10.5px] font-bold uppercase tracking-[0.22em] text-[#591522]">
              Christmas 2026
            </p>
            <p className="relative z-10 mt-1 font-display text-xs italic text-[#422515]">
              {SITE_CONFIG.signatureLabel}{' '}
              <span className="font-signature text-lg not-italic text-[#591522]">
                {senderName.trim() || SITE_CONFIG.defaultSenderName}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => void handleDownloadTicket()}
              disabled={downloading}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#F5E0AC]/75 bg-[#0B1628]/85 px-4 text-xs font-medium text-[#F5E0AC] transition hover:bg-[#10213A]"
            >
              <Download className="h-3.5 w-3.5" />
              {downloading ? 'Saving…' : 'Download Golden Ticket'}
            </button>
            <button
              type="button"
              onClick={onContinueToEnvelope}
              className="btn-burgundy-luxe inline-flex min-h-[42px] items-center gap-1.5 rounded-full px-5 text-xs font-medium text-[#F5EFE5]"
            >
              <Mail className="h-3.5 w-3.5 text-[#E8D3AA]" />
              Open Your Golden Envelope →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
