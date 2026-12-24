import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { Check, Download, RotateCw, Share2 } from 'lucide-react';
import { prefersReducedMotion } from '../../utils/device';
import { getFestivalGreeting } from '../../utils/festivalDate';
import { generateGreetingCardPng } from '../../utils/greetingCardPng';

interface GreetingCardProps {
  visitorName: string;
  cycleOpenedCount: number;
  onSpinAgain: () => void;
}

export function GreetingCard({ visitorName, cycleOpenedCount, onSpinAgain }: GreetingCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const greeting = useMemo(() => getFestivalGreeting(visitorName), [visitorName]);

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
      const blob = await generateGreetingCardPng(greeting);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'christmas-unwrapped-letter.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      setFeedback('Greeting saved');
      window.setTimeout(() => setFeedback(null), 2800);
    } catch {
      setFeedback('Unable to save image right now.');
    } finally {
      setSaving(false);
    }
  };

  const handleShare = async () => {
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
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto px-3.5 py-4 safe-pt safe-pb sm:px-6"
    >
      <article
        ref={cardRef}
        className="ivory-letter relative my-auto w-full max-w-[548px] rounded-[20px] border border-[#D4AF75]/80 px-6 pb-5 pt-6 text-center text-[#1F1C1A] sm:px-10 sm:pb-7 sm:pt-8"
      >
        {/* Whisper-thin inner champagne gold frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[10px] rounded-[13px] border border-[#B99252]/38"
        />

        {/* Minimal botanical pine line-art accents */}
        <svg
          aria-hidden="true"
          viewBox="0 0 110 42"
          className="pointer-events-none absolute left-4 top-3 h-8 w-20 text-[#12372A]/45 sm:left-6 sm:top-4 sm:h-9 sm:w-24"
        >
          <path d="M4 12 Q40 8 92 22" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M18 11 L10 2 M18 11 L16 20 M34 11 L27 2 M34 11 L30 22 M50 13 L44 3 M50 13 L46 25 M66 15 L60 6 M66 15 L62 27" stroke="currentColor" strokeWidth="1.05" strokeLinecap="round" />
          <circle cx="14" cy="14" r="2.2" fill="#D4AF75" opacity="0.82" />
          <circle cx="22" cy="18" r="1.8" fill="#781C2D" opacity="0.65" />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 110 42"
          className="pointer-events-none absolute right-4 top-3 h-8 w-20 -scale-x-100 text-[#12372A]/45 sm:right-6 sm:top-4 sm:h-9 sm:w-24"
        >
          <path d="M4 12 Q40 8 92 22" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M18 11 L10 2 M18 11 L16 20 M34 11 L27 2 M34 11 L30 22 M50 13 L44 3 M50 13 L46 25 M66 15 L60 6 M66 15 L62 27" stroke="currentColor" strokeWidth="1.05" strokeLinecap="round" />
          <circle cx="14" cy="14" r="2.2" fill="#D4AF75" opacity="0.82" />
          <circle cx="22" cy="18" r="1.8" fill="#781C2D" opacity="0.65" />
        </svg>

        <div className="relative z-10">
          <p className="text-[10.5px] font-medium uppercase tracking-[0.26em] text-[#781C2D]">
            {greeting.eyebrow}
          </p>
          <div aria-hidden="true" className="mx-auto mt-2 h-px w-14 bg-[#D4AF75]/75" />

          <h2 className="font-display mt-3 text-[clamp(1.7rem,5.5vw,2.2rem)] font-medium leading-[1.12] tracking-[-0.01em] text-[#1B2230]">
            {greeting.headline}
          </h2>

          <div className="mt-3 space-y-2 text-[14px] leading-[1.52] text-[#2F2A26] sm:text-[15.2px] sm:leading-[1.6]">
            {greeting.bodyParagraphs.map((para, i) => (
              <p key={i} className="font-display">
                {para}
              </p>
            ))}
          </div>

          {/* Bespoke Editorial Patisserie Christmas Cake Slice */}
          <div className="relative mx-auto my-2 flex h-[96px] w-[118px] items-center justify-center sm:h-[112px] sm:w-[136px]">
            <img
              src="/assets/illustrations/cake_slice.webp"
              alt="A slice of spiced Christmas cake with a lit candle"
              className="h-full w-full object-contain brightness-[1.06] contrast-[1.03] mix-blend-multiply [mask-image:radial-gradient(ellipse_48%_48%_at_50%_52%,#000_56%,transparent_96%)]"
              loading="eager"
            />
            {/* Delicate living candle warmth halo positioned above the beeswax candle flame */}
            <span
              aria-hidden="true"
              className="anim-candle-halo pointer-events-none absolute left-[51%] top-[14%] h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{
                background: 'radial-gradient(circle, rgba(255,214,132,0.52) 0%, rgba(212,175,117,0) 70%)',
              }}
            />
          </div>

          <div className="mt-1">
            <p className="font-display text-xs italic text-[#6D5F53]">
              {greeting.signatureLabel}
            </p>
            <p className="font-signature mt-0.5 text-[2.25rem] leading-none text-[#781C2D] sm:text-[2.55rem]">
              {greeting.signatureName}
            </p>
          </div>

          <p className="mt-2.5 text-[10.5px] font-medium uppercase tracking-[0.18em] text-[#7A6D62]">
            {cycleOpenedCount} / 10 gifts opened
          </p>

          {/* Refined Action Controls */}
          <div className="mt-3.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-center">
            <button
              type="button"
              onClick={onSpinAgain}
              className="btn-burgundy-luxe flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 text-[13px] font-medium tracking-[0.03em] text-[#F5EFE5] sm:w-auto"
            >
              <RotateCw className="h-3.5 w-3.5 shrink-0 text-[#E8D3AA]" />
              Discover Another Gift
            </button>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#12372A]/45 bg-[#12372A] px-4 text-[13px] font-medium text-[#F5EFE5] transition hover:bg-[#194938] active:scale-[0.98] disabled:opacity-65 sm:flex-none"
              >
                <Download className="h-3.5 w-3.5 shrink-0 text-[#E8D3AA]" />
                {saving ? 'Saving…' : 'Save Greeting'}
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#B99252]/65 bg-[#FBF7F0] px-4 text-[13px] font-medium text-[#591522] transition hover:bg-white active:scale-[0.98]"
              >
                <Share2 className="h-3.5 w-3.5 shrink-0" />
                Share
              </button>
            </div>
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
    </div>
  );
}
