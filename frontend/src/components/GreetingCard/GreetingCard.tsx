import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { Check, Download, LogOut, RotateCw, Send, Share2, X } from 'lucide-react';
import { recordGreetingDownload } from '../../services/api';
import { prefersReducedMotion } from '../../utils/device';
import { getFestivalGreeting } from '../../utils/festivalDate';
import { generateGreetingCardPng } from '../../utils/greetingCardPng';

interface GreetingCardProps {
  visitorName: string;
  giftNumber: string | null;
  senderName?: string | null;
  personalMessage?: string | null;
  isPreview?: boolean;
  onReplayDelivery: () => void;
  onSendToFriend: () => void;
  onLogout: () => void;
  onClosePreview?: () => void;
}

export function GreetingCard({
  visitorName,
  giftNumber,
  senderName,
  personalMessage,
  isPreview = false,
  onReplayDelivery,
  onSendToFriend,
  onLogout,
  onClosePreview,
}: GreetingCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const greeting = useMemo(
    () =>
      getFestivalGreeting(visitorName, {
        senderName,
        personalMessage,
      }),
    [visitorName, senderName, personalMessage]
  );

  useEffect(() => {
    if (!cardRef.current || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        cardRef.current,
        { opacity: 0, y: 20, scale: 0.965 },
        { opacity: 1, y: 0, scale: 1, duration: 0.85, ease: 'power3.out' }
      );
    }, cardRef);
    return () => ctx.revert();
  }, []);

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const blob = await generateGreetingCardPng(greeting, giftNumber);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'christmas-unwrapped-greeting.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      if (!isPreview) {
        void recordGreetingDownload().catch(() => {});
      }
      setFeedback('Greeting saved');
      window.setTimeout(() => setFeedback(null), 2800);
    } catch {
      setFeedback('Unable to save image right now.');
    } finally {
      setSaving(false);
    }
  };

  const handleShare = async () => {
    // Public share link never embeds visitor email, age, location, or private data
    const cleanShareUrl = window.location.origin;
    const shareText = 'Some gifts are meant to be discovered — Christmas Unwrapped.';
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Christmas Unwrapped',
          text: shareText,
          url: cleanShareUrl,
        });
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(`${shareText} ${cleanShareUrl}`);
        setFeedback('Link copied');
        window.setTimeout(() => setFeedback(null), 2800);
        return;
      }
      await handleSave();
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setFeedback('Tap Save Greeting to share anywhere.');
      window.setTimeout(() => setFeedback(null), 3000);
    }
  };

  return (
    <div
      data-snow-ignore="true"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-y-auto px-3.5 py-5 safe-pt safe-pb sm:px-6"
    >
      <article
        ref={cardRef}
        className="ivory-letter relative my-auto w-full max-w-[560px] rounded-[20px] border border-[#D4AF75]/80 px-5 pb-5 pt-6 text-center text-[#1F1C1A] sm:px-9 sm:pb-6 sm:pt-7"
      >
        {isPreview && onClosePreview && (
          <button
            type="button"
            onClick={onClosePreview}
            aria-label="Close preview"
            className="absolute right-3.5 top-3.5 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-[#B99252]/55 bg-[#FBF7F0] text-[#781C2D]"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        {/* Whisper-thin inner champagne gold frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[10px] rounded-[13px] border border-[#B99252]/38"
        />

        {/* Minimal botanical pine line-art accents */}
        <svg
          aria-hidden="true"
          viewBox="0 0 110 42"
          className="pointer-events-none absolute left-4 top-3 h-7 w-18 text-[#12372A]/45 sm:left-6 sm:top-4 sm:h-9 sm:w-24"
        >
          <path d="M4 12 Q40 8 92 22" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M18 11 L10 2 M18 11 L16 20 M34 11 L27 2 M34 11 L30 22 M50 13 L44 3 M50 13 L46 25 M66 15 L60 6 M66 15 L62 27" stroke="currentColor" strokeWidth="1.05" strokeLinecap="round" />
          <circle cx="14" cy="14" r="2.2" fill="#D4AF75" opacity="0.82" />
          <circle cx="22" cy="18" r="1.8" fill="#781C2D" opacity="0.65" />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 110 42"
          className="pointer-events-none absolute right-4 top-3 h-7 w-18 -scale-x-100 text-[#12372A]/45 sm:right-6 sm:top-4 sm:h-9 sm:w-24"
        >
          <path d="M4 12 Q40 8 92 22" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M18 11 L10 2 M18 11 L16 20 M34 11 L27 2 M34 11 L30 22 M50 13 L44 3 M50 13 L46 25 M66 15 L60 6 M66 15 L62 27" stroke="currentColor" strokeWidth="1.05" strokeLinecap="round" />
          <circle cx="14" cy="14" r="2.2" fill="#D4AF75" opacity="0.82" />
          <circle cx="22" cy="18" r="1.8" fill="#781C2D" opacity="0.65" />
        </svg>

        <div className="relative z-10">
          {isPreview && (
            <p className="mb-1.5 inline-block rounded-full border border-[#B99252]/50 bg-[#D4AF75]/18 px-3 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[#781C2D]">
              Preview Mode
            </p>
          )}

          {giftNumber && (
            <div className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-[#B99252]/65 bg-[#781C2D]/[0.07] px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#781C2D]">
              <span>Your Lucky Gift</span>
              <span aria-hidden="true">·</span>
              <span>No. {giftNumber}</span>
            </div>
          )}

          <p className="mt-2.5 text-[10px] font-medium uppercase tracking-[0.24em] text-[#781C2D]/85">
            {greeting.eyebrow}
          </p>
          <div aria-hidden="true" className="mx-auto mt-1.5 h-px w-12 bg-[#D4AF75]/75" />

          <h2 className="font-display mt-2.5 break-words text-[clamp(1.6rem,5.2vw,2.15rem)] font-medium leading-[1.12] tracking-[-0.01em] text-[#1B2230]">
            {greeting.headline}
          </h2>

          {greeting.personalMessage && (
            <blockquote className="mx-auto mt-2.5 max-w-[430px] rounded-xl border border-[#B99252]/35 bg-white/55 px-3.5 py-2 font-display text-[14px] italic leading-snug text-[#5B352C]">
              &ldquo;{greeting.personalMessage}&rdquo;
            </blockquote>
          )}

          <div className="mt-2.5 space-y-1.5 text-[13.5px] leading-[1.48] text-[#2F2A26] sm:text-[14.6px] sm:leading-[1.54]">
            {greeting.bodyParagraphs.map((para, i) => (
              <p key={i} className="font-display">
                {para}
              </p>
            ))}
          </div>

          {/* Realistic Patisserie Christmas Cake Slice */}
          <div className="relative mx-auto my-1.5 flex h-[86px] w-[106px] items-center justify-center sm:h-[98px] sm:w-[120px]">
            <img
              src="/assets/illustrations/cake_slice.webp"
              alt="A slice of spiced Christmas cake with a lit candle"
              className="h-full w-full object-contain brightness-[1.06] contrast-[1.03] mix-blend-multiply [mask-image:radial-gradient(ellipse_48%_48%_at_50%_52%,#000_56%,transparent_96%)]"
              loading="eager"
            />
            <span
              aria-hidden="true"
              className="anim-candle-halo pointer-events-none absolute left-[51%] top-[14%] h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{
                background: 'radial-gradient(circle, rgba(255,214,132,0.52) 0%, rgba(212,175,117,0) 70%)',
              }}
            />
          </div>

          <div>
            <p className="font-display text-xs italic text-[#6D5F53]">
              {greeting.signatureLabel}
            </p>
            <p className="font-signature mt-0.5 text-[2.2rem] leading-none text-[#781C2D] sm:text-[2.45rem]">
              {greeting.signatureName}{' '}
              <span className="align-middle font-sans text-[1.15rem] sm:text-[1.28rem]" aria-hidden="true">
                {greeting.signatureEmoji}
              </span>
            </p>
          </div>

          {/* Controls: Save, Share, Replay, Logout (NO Discover Another Gift!) */}
          <div className="mt-3.5 flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="btn-burgundy-luxe inline-flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 text-[12.5px] font-medium text-[#F5EFE5] disabled:opacity-65"
              >
                <Download className="h-3.5 w-3.5 shrink-0 text-[#E8D3AA]" />
                {saving ? 'Saving…' : 'Save Greeting'}
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#B99252]/65 bg-[#FBF7F0] px-4 text-[12.5px] font-medium text-[#591522] transition hover:bg-white active:scale-[0.98]"
              >
                <Share2 className="h-3.5 w-3.5 shrink-0" />
                Share Greeting
              </button>
            </div>

            {!isPreview && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={onReplayDelivery}
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#12372A]/45 bg-[#12372A] px-3.5 text-[12px] font-medium text-[#F5EFE5] transition hover:bg-[#194938]"
                >
                  <RotateCw className="h-3.5 w-3.5 text-[#E8D3AA]" />
                  Replay Santa&apos;s Delivery
                </button>

                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#781C2D]/35 bg-transparent px-3.5 text-[12px] font-medium text-[#781C2D] transition hover:bg-[#781C2D]/10"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Logout
                </button>
              </div>
            )}

            {/* Mobile-accessible Send to a Friend inside card action area */}
            {!isPreview && (
              <button
                type="button"
                onClick={onSendToFriend}
                className="mx-auto mt-0.5 inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#B99252]/60 bg-[#D4AF75]/16 px-4 text-[12px] font-semibold text-[#591522] transition hover:bg-[#D4AF75]/28 sm:hidden"
              >
                <Send className="h-3.5 w-3.5" />
                Send to a Friend
              </button>
            )}
          </div>

          {feedback && (
            <p
              aria-live="polite"
              className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium tracking-wide text-[#12372A]"
            >
              <Check className="h-3.5 w-3.5" />
              {feedback}
            </p>
          )}
        </div>
      </article>

      {/* Discreet desktop bottom-right Send to a Friend trigger */}
      {!isPreview && (
        <button
          type="button"
          onClick={onSendToFriend}
          className="fixed bottom-5 right-6 z-50 hidden min-h-[42px] items-center gap-2 rounded-full border border-[#D4AF75]/55 bg-[#0B1628]/88 px-4 text-xs font-medium tracking-wide text-[#E8D3AA] shadow-xl backdrop-blur-md transition hover:border-[#D4AF75] hover:bg-[#12223C] sm:inline-flex"
        >
          <Send className="h-3.5 w-3.5 text-[#D4AF75]" />
          Send to a Friend
        </button>
      )}
    </div>
  );
}
