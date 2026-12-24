import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowRight, Sparkles } from 'lucide-react';
import type { ActiveInvitation } from '../../types/experience';
import { prefersReducedMotion } from '../../utils/device';

interface InviteEnvelopeProps {
  invitation: ActiveInvitation;
  onComplete: () => void;
  onSwirl?: () => void;
}

/**
 * Luxury closed Christmas envelope opening animation shown ONLY for /s/:inviteId share links.
 */
export function InviteEnvelope({ invitation, onComplete, onSwirl }: InviteEnvelopeProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const flapRef = useRef<HTMLDivElement | null>(null);
  const sealRef = useRef<HTMLButtonElement | null>(null);
  const letterRef = useRef<HTMLDivElement | null>(null);
  const [opened, setOpened] = useState(false);

  const recipientLabel = invitation.recipientName?.trim() || 'Friend';

  useEffect(() => {
    if (!rootRef.current || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        rootRef.current,
        { opacity: 0, scale: 0.96, y: 18 },
        { opacity: 1, scale: 1, y: 0, duration: 0.85, ease: 'power3.out' }
      );
    }, rootRef);
    return () => ctx.revert();
  }, []);

  const handleOpen = () => {
    if (opened) return;
    setOpened(true);
    onSwirl?.();

    if (prefersReducedMotion()) {
      window.setTimeout(onComplete, 750);
      return;
    }

    const tl = gsap.timeline();
    tl.to(sealRef.current, { scale: 0.82, opacity: 0, duration: 0.35, ease: 'power2.in' }, 0)
      .to(
        flapRef.current,
        { rotateX: 175, duration: 0.8, ease: 'power2.inOut', transformOrigin: 'top center' },
        0.15
      )
      .fromTo(
        letterRef.current,
        { y: 24, opacity: 0, scale: 0.95 },
        { y: -38, opacity: 1, scale: 1, duration: 0.95, ease: 'power3.out' },
        0.48
      );
  };

  return (
    <div
      data-snow-ignore="true"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center px-5 py-8 safe-pt safe-pb"
      style={{ background: 'radial-gradient(ellipse at 50% 48%, rgba(11,22,40,0.68) 0%, rgba(5,10,18,0.88) 100%)' }}
    >
      <div ref={rootRef} className="flex w-full max-w-[440px] flex-col items-center text-center">
        <p className="text-[11px] font-medium uppercase tracking-[0.26em] text-[#D4AF75]/90">
          Personal Christmas Invitation
        </p>

        {/* Envelope stage */}
        <div className="relative mt-6 w-full [perspective:1200px]">
          <div className="relative mx-auto flex h-[248px] w-full max-w-[388px] flex-col items-center justify-end overflow-visible rounded-[18px] border border-[#D4AF75]/55 bg-gradient-to-b from-[#EDE2CE] to-[#DFCFAF] shadow-[0_28px_70px_rgba(0,0,0,0.62)]">
            {/* Inner letter emerging after seal opens */}
            <div
              ref={letterRef}
              className={`ivory-letter absolute inset-x-4 bottom-3 z-20 rounded-[14px] border border-[#D4AF75]/80 px-5 py-5 text-center text-[#1F1C1A] shadow-xl ${
                opened ? 'pointer-events-auto' : 'pointer-events-none opacity-0'
              }`}
            >
              <Sparkles className="mx-auto h-4 w-4 text-[#781C2D]" />
              <p className="font-display mt-2 text-2xl font-medium text-[#1B2230]">
                Welcome, <span className="italic text-[#781C2D]">{recipientLabel}</span>.
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#3E352E]">
                {invitation.personalMessage?.trim()
                  ? `"${invitation.personalMessage.trim()}"`
                  : 'Something special is waiting for you.'}
              </p>
              <p className="font-signature mt-2 text-2xl text-[#781C2D]">
                — {invitation.senderName} ❤️
              </p>
              <button
                type="button"
                onClick={onComplete}
                className="btn-burgundy-luxe mt-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-5 text-xs font-medium tracking-[0.06em] text-[#F5EFE5]"
              >
                Enter Wonderland
                <ArrowRight className="h-3.5 w-3.5 text-[#E8D3AA]" />
              </button>
            </div>

            {/* Envelope triangular top flap */}
            <div
              ref={flapRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[132px] origin-top rounded-t-[18px]"
              style={{
                background: 'linear-gradient(180deg, #E5D7BC 0%, #D9C6A5 100%)',
                clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
                borderBottom: '1px solid rgba(154,120,66,0.35)',
              }}
            />

            {/* Recipient inscription */}
            <div className={`relative z-0 pb-7 transition-opacity duration-300 ${opened ? 'opacity-20' : 'opacity-100'}`}>
              <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#6B5D51]">
                A Christmas surprise from {invitation.senderName}
              </p>
              <p className="font-display mt-1.5 text-3xl font-medium italic text-[#1B2230]">
                {recipientLabel}
              </p>
              <p className="mt-1 text-[11px] font-light text-[#5A4E43]">
                Open your invitation.
              </p>
            </div>

            {/* Golden wax seal button */}
            <button
              ref={sealRef}
              type="button"
              onClick={handleOpen}
              aria-label="Open your Christmas invitation"
              className="absolute left-1/2 top-[112px] z-30 flex h-[64px] w-[64px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#F5E7C8] shadow-[0_10px_24px_rgba(32,18,6,0.45)] transition hover:scale-105 active:scale-95"
              style={{
                background: 'radial-gradient(circle at 32% 30%, #F2DFB4 0%, #C8A15E 58%, #8F6D34 100%)',
              }}
            >
              <span className="font-display text-lg font-semibold italic text-[#3A2510]">
                Open
              </span>
            </button>
          </div>
        </div>

        {/* Discreet Skip option */}
        <button
          type="button"
          onClick={onComplete}
          className="mt-6 min-h-[40px] rounded-full border border-[#D4AF75]/28 bg-[#050A12]/55 px-4 text-xs font-medium tracking-wide text-[#E8D3AA]/85 transition hover:border-[#D4AF75]/65 hover:text-[#F5EFE5]"
        >
          Skip invitation animation
        </button>
      </div>
    </div>
  );
}
