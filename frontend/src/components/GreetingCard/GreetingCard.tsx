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
  const [downloading, setDownloading] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  const greeting = useMemo(() => getFestivalGreeting(visitorName), [visitorName]);

  useEffect(() => {
    if (!cardRef.current || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        cardRef.current,
        { opacity: 0, y: 24, scale: 0.94 },
        { opacity: 1, y: 0, scale: 1, duration: 0.72, ease: 'power3.out' }
      );
    }, cardRef);
    return () => ctx.revert();
  }, []);

  const handleDownload = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      const blob = await generateGreetingCardPng(greeting);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `christmas-unwrapped-greeting.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      setShareFeedback('Greeting card saved!');
      window.setTimeout(() => setShareFeedback(null), 3000);
    } catch {
      setShareFeedback('Could not generate card image. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  const handleShare = async () => {
    // Share ONLY the clean public base URL (never include name, email, age, or city).
    const cleanShareUrl = window.location.origin;
    const shareText = 'A little Christmas magic, just for you! Unwrap your surprise on Christmas Unwrapped.';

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
        setShareFeedback('Share link copied!');
        window.setTimeout(() => setShareFeedback(null), 3000);
        return;
      }
      await handleDownload();
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setShareFeedback('Tap Download Greeting Card to share it anywhere!');
      window.setTimeout(() => setShareFeedback(null), 3200);
    }
  };

  return (
    <div
      data-snow-ignore="true"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto px-3.5 py-4 safe-pt safe-pb sm:px-6"
    >
      <div
        ref={cardRef}
        className="greeting-paper relative my-auto w-full max-w-[490px] rounded-[24px] border-2 border-[#DFB968] px-5 pb-5 pt-5 text-center text-[#2B1F1B] sm:px-8 sm:pb-7 sm:pt-7"
      >
        {/* Double inner gold frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[8px] rounded-[19px] border border-[#C99B44]/65"
        />

        {/* Hanging mini ornaments */}
        <svg
          aria-hidden="true"
          viewBox="0 0 80 70"
          className="pointer-events-none absolute left-4 top-2 h-14 w-16 opacity-90 sm:left-6"
        >
          <line x1="20" y1="0" x2="20" y2="28" stroke="#C99B44" strokeWidth="1.4" />
          <circle cx="20" cy="37" r="10" fill="#C62838" stroke="#F4D58D" strokeWidth="1.3" />
          <circle cx="17" cy="34" r="2.8" fill="#FFFFFF" opacity="0.4" />
          <line x1="48" y1="0" x2="48" y2="18" stroke="#C99B44" strokeWidth="1.2" />
          <circle cx="48" cy="26" r="7.5" fill="#124B38" stroke="#F4D58D" strokeWidth="1.2" />
        </svg>

        <svg
          aria-hidden="true"
          viewBox="0 0 80 70"
          className="pointer-events-none absolute right-4 top-2 h-14 w-16 opacity-90 sm:right-6"
        >
          <line x1="60" y1="0" x2="60" y2="28" stroke="#C99B44" strokeWidth="1.4" />
          <circle cx="60" cy="37" r="10" fill="#124B38" stroke="#F4D58D" strokeWidth="1.3" />
          <circle cx="57" cy="34" r="2.8" fill="#FFFFFF" opacity="0.35" />
          <line x1="32" y1="0" x2="32" y2="18" stroke="#C99B44" strokeWidth="1.2" />
          <circle cx="32" cy="26" r="7.5" fill="#C62838" stroke="#F4D58D" strokeWidth="1.2" />
        </svg>

        {/* Holly corner accents at bottom */}
        <svg
          aria-hidden="true"
          viewBox="0 0 70 46"
          className="pointer-events-none absolute bottom-2 left-2.5 h-7 w-10 opacity-80"
        >
          <path d="M18 32 L34 6 L50 32 Z" fill="#124B38" />
          <path d="M22 18 L34 2 L46 18 Z" fill="#1D754E" />
          <circle cx="34" cy="2" r="2.6" fill="#F4D58D" />
          <circle cx="14" cy="36" r="4" fill="#C62838" />
          <circle cx="22" cy="38" r="3.4" fill="#941D2E" />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 70 46"
          className="pointer-events-none absolute bottom-2 right-2.5 h-7 w-10 opacity-80"
        >
          <path d="M18 32 L34 6 L50 32 Z" fill="#124B38" />
          <path d="M22 18 L34 2 L46 18 Z" fill="#1D754E" />
          <circle cx="34" cy="2" r="2.6" fill="#F4D58D" />
          <circle cx="56" cy="36" r="4" fill="#C62838" />
          <circle cx="48" cy="38" r="3.4" fill="#941D2E" />
        </svg>

        <div className="relative z-10">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#941D2E]">
            Christmas Unwrapped
          </p>
          <p aria-hidden="true" className="mt-1 text-xs tracking-[0.3em] text-[#C99B44]">
            ✦ ❄ ✦
          </p>

          <h2 className="font-festive mt-1.5 text-[clamp(1.5rem,5.5vw,2.1rem)] leading-tight text-[#8F1B2B]">
            {greeting.headline}
          </h2>

          <div className="mt-2.5 space-y-2 px-1 text-[13.5px] leading-snug text-[#2F231E] sm:px-3 sm:text-[15px] sm:leading-relaxed">
            {greeting.bodyParagraphs.map((para, i) => (
              <p key={i} className="font-editorial">
                {para}
              </p>
            ))}
          </div>

          {/* Animated Illustrated Christmas Cake Slice with Flickering Candle */}
          <div className="my-2 flex flex-col items-center">
            <svg viewBox="0 0 130 92" className="h-[62px] w-[90px] drop-shadow-[0_4px_8px_rgba(74,46,24,0.18)] sm:h-[72px] sm:w-[104px]" aria-hidden="true">
              {/* Soft golden candle aura */}
              <circle cx="65" cy="18" r="18" fill="#F4D58D" opacity="0.28" className="anim-candle" />
              {/* Porcelain plate */}
              <ellipse cx="65" cy="79" rx="52" ry="9" fill="#EFE7D8" stroke="#C99B44" strokeWidth="1.6" />
              {/* Rich cake sponge */}
              <path
                d="M28 74 L102 74 L102 52 L54 38 L28 52 Z"
                fill="#C98A54"
                stroke="#8E582C"
                strokeWidth="1"
              />
              {/* Cream middle filling */}
              <rect x="28" y="61" width="74" height="5" fill="#FFF9EE" />
              {/* Chocolate/berry drizzle frosting */}
              <path
                d="M26 52 L54 36 L104 52 L92 59 Q76 63 62 56 Q44 63 26 52 Z"
                fill="#FFFFFF"
                stroke="#E5D8C3"
                strokeWidth="0.9"
              />
              {/* Holly leaves & berry garnish */}
              <path d="M72 44 Q64 38 62 45 Q66 49 72 44 Z" fill="#1D754E" />
              <path d="M74 44 Q82 38 84 45 Q80 49 74 44 Z" fill="#124B38" />
              <circle cx="73" cy="45" r="3.4" fill="#C62838" />
              <circle cx="72" cy="43.8" r="1" fill="#FFF8EB" opacity="0.7" />
              {/* Red striped candle */}
              <rect x="61.5" y="21" width="7" height="20" rx="2" fill="#C62838" />
              <line x1="61.5" y1="27" x2="68.5" y2="30" stroke="#FFF8EB" strokeWidth="1.3" />
              <line x1="61.5" y1="34" x2="68.5" y2="37" stroke="#FFF8EB" strokeWidth="1.3" />
              {/* Wick */}
              <line x1="65" y1="18" x2="65" y2="21" stroke="#2B1F1B" strokeWidth="1.3" />
              {/* Flickering flame */}
              <g className="anim-candle">
                <path
                  d="M65 6 C71 13, 70 19, 65 20 C60 19, 59 13, 65 6 Z"
                  fill="#F5A623"
                />
                <path
                  d="M65 10 C68 14, 68 18, 65 18.5 C62 18, 62 14, 65 10 Z"
                  fill="#FFF7CC"
                />
              </g>
            </svg>
            <p className="font-editorial text-sm italic text-[#553B31]">
              {greeting.cakeLine}
            </p>
          </div>

          <p className="mx-auto max-w-sm rounded-xl border border-[#124B38]/20 bg-[#124B38]/[0.06] px-3 py-2 text-[12.5px] font-medium leading-snug text-[#124B38] sm:text-[13.5px]">
            {greeting.newYearLine}
          </p>

          <div className="mt-2.5">
            <p className="font-editorial text-xs italic text-[#6A574B]">
              {greeting.signatureLabel}
            </p>
            <p className="font-handwritten mt-0.5 text-[1.95rem] leading-tight text-[#941D2E] sm:text-[2.15rem]">
              {greeting.signatureName}
            </p>
          </div>

          <p className="mt-1 text-[11px] font-medium text-[#7A685B]">
            {cycleOpenedCount} of 10 surprises opened
          </p>

          {/* Action Buttons */}
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-center">
            <button
              type="button"
              onClick={onSpinAgain}
              className="btn-christmas-primary flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-5 py-2 text-sm font-bold text-[#FFF8EB] sm:w-auto sm:min-w-[150px]"
            >
              <RotateCw className="h-4 w-4" />
              Spin Again
            </button>

            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[#124B38]/45 bg-[#124B38] px-4 py-2 text-sm font-semibold text-[#FFF8EB] transition hover:bg-[#186047] active:scale-[0.98] disabled:opacity-65 sm:w-auto"
            >
              <Download className="h-4 w-4 text-[#F4D58D]" />
              {downloading ? 'Preparing…' : 'Download Greeting Card'}
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[#C99B44]/85 bg-[#FFFDF8] px-4 py-2 text-sm font-semibold text-[#6B2D30] shadow-sm transition hover:bg-[#FFFFFF] active:scale-[0.98] sm:w-auto"
            >
              <Share2 className="h-4 w-4" />
              Share Greeting
            </button>
          </div>

          {shareFeedback && (
            <p
              aria-live="polite"
              className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-[#124B38]/10 px-3 py-1 text-xs font-medium text-[#124B38]"
            >
              <Check className="h-3.5 w-3.5" />
              {shareFeedback}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
