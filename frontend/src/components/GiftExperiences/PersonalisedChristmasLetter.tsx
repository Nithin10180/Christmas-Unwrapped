import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { Check, Download, Gift, LogIn, RotateCw, Send, Share2, Sparkles } from 'lucide-react';
import { SITE_CONFIG } from '../../config/site';
import { prefersReducedMotion } from '../../utils/device';
import { GiftMemeButton } from './GiftMemeButton';

interface PersonalisedChristmasLetterProps {
  giftNumber: string;
  giftTitle: string;
  headline: string;
  paragraphs: string[];
  senderName: string;
  personalMessage?: string | null;
  hasMemeVideo?: boolean;
  isGoldenTreasure?: boolean;
  saving?: boolean;
  feedback?: string | null;
  onWatchMeme?: () => void;
  onReplayButterflies: () => void;
  onReplayGift: () => void;
  onSaveCard: () => void;
  onDownloadTicket?: () => void;
  onShare: () => void;
  onReplayDelivery?: () => void;
  onSendToFriend?: () => void;
  onEnterAgain?: () => void;
}

/**
 * Unfolding textured ivory Christmas letter revealed AFTER the full-viewport butterflies exit.
 * Displays body text promptly and animates the handwritten signature smoothly over ~1 second.
 */
export function PersonalisedChristmasLetter({
  giftNumber,
  giftTitle,
  headline,
  paragraphs,
  senderName,
  personalMessage,
  hasMemeVideo = false,
  isGoldenTreasure = false,
  saving = false,
  feedback = null,
  onWatchMeme,
  onReplayButterflies,
  onReplayGift,
  onSaveCard,
  onDownloadTicket,
  onShare,
  onReplayDelivery,
  onSendToFriend,
  onEnterAgain,
}: PersonalisedChristmasLetterProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const sigRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    if (cardRef.current) {
      gsap.fromTo(
        cardRef.current,
        { opacity: 0, y: 24, rotateX: -12, scale: 0.96 },
        { opacity: 1, y: 0, rotateX: 0, scale: 1, duration: 0.85, ease: 'power3.out' }
      );
    }
    if (sigRef.current) {
      gsap.fromTo(
        sigRef.current,
        { clipPath: 'inset(0 100% 0 0)', opacity: 0.4 },
        { clipPath: 'inset(0 0% 0 0)', opacity: 1, duration: 1.05, delay: 0.35, ease: 'power2.out' }
      );
    }
  }, []);

  return (
    <div className="relative w-full [perspective:1100px]">
      {/* Warm backlighting behind completed letter */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-4 rounded-[28px] opacity-65 blur-2xl"
        style={{
          background: isGoldenTreasure
            ? 'radial-gradient(circle, rgba(232,196,112,0.34) 0%, transparent 72%)'
            : 'radial-gradient(circle, rgba(212,175,117,0.24) 0%, transparent 72%)',
        }}
      />

      <div
        ref={cardRef}
        className="ivory-letter relative w-full origin-top rounded-[22px] border border-[#D4AF75]/85 px-5 py-6 text-center text-[#1F1C1A] shadow-2xl sm:px-9 sm:py-7"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[10px] rounded-[14px] border border-[#B99252]/38"
        />

        <div className="relative z-10">
          <div className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-[#B99252]/65 bg-[#781C2D]/[0.07] px-3.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#781C2D]">
            <span>Gift No. {giftNumber}</span>
            <span aria-hidden="true">·</span>
            <span>{giftTitle}</span>
          </div>

          <h2
            className={`mt-3 break-words font-medium leading-tight ${
              isGoldenTreasure
                ? 'font-signature text-[clamp(2.15rem,6.5vw,2.85rem)] text-[#781C2D]'
                : 'font-display text-[clamp(1.5rem,4.8vw,2.05rem)] text-[#1B2230]'
            }`}
          >
            {headline}
          </h2>

          {personalMessage?.trim() && (
            <blockquote className="mx-auto mt-2.5 max-w-[440px] rounded-xl border border-[#B99252]/40 bg-white/62 px-3.5 py-2 font-display text-[13.5px] italic leading-snug text-[#5B352C]">
              &ldquo;{personalMessage.trim()}&rdquo;
            </blockquote>
          )}

          <div
            className={
              isGoldenTreasure
                ? 'mt-2.5 space-y-1.5 text-[13px] leading-[1.46] text-[#2F2A26] sm:text-[13.8px] sm:leading-[1.5]'
                : 'mt-3 space-y-2 text-[14px] leading-[1.56] text-[#2F2A26] sm:text-[15px] sm:leading-[1.62]'
            }
          >
            {paragraphs.map((p, i) => (
              <p key={i} className="font-display">
                {p}
              </p>
            ))}
          </div>

          {/* ~1s Handwritten Signature Draw-in */}
          <div className="mt-4">
            <p className="font-display text-xs italic text-[#6D5F53]">
              {SITE_CONFIG.signatureLabel}
            </p>
            <div ref={sigRef} className="inline-block">
              <p className="font-signature mt-0.5 text-[2.25rem] leading-none text-[#781C2D] sm:text-[2.55rem]">
                {senderName}{' '}
                <span className="align-middle font-sans text-[1.15rem] sm:text-[1.25rem]" aria-hidden="true">
                  {SITE_CONFIG.signatureEmoji}
                </span>
              </p>
            </div>
          </div>

          {/* Primary Noticeable Glowing Gift Meme CTA placed immediately below signature! */}
          {hasMemeVideo && onWatchMeme && (
            <GiftMemeButton isGoldenTreasure={isGoldenTreasure} onClick={onWatchMeme} />
          )}

          {/* Secondary Action Controls */}
          <div className="mt-5 flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={onReplayGift}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#781C2D]/45 bg-[#781C2D]/10 px-4 text-[12px] font-semibold text-[#781C2D] hover:bg-[#781C2D]/18"
              >
                <Gift className="h-3.5 w-3.5" />
                View My Gift Again
              </button>

              <button
                type="button"
                onClick={onSaveCard}
                disabled={saving}
                className="btn-burgundy-luxe inline-flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 text-[12px] font-medium text-[#F5EFE5] disabled:opacity-65"
              >
                <Download className="h-3.5 w-3.5 text-[#E8D3AA]" />
                {saving ? 'Saving…' : 'Download Greeting'}
              </button>

              {onDownloadTicket && (
                <button
                  type="button"
                  onClick={onDownloadTicket}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#B99252]/75 bg-[#F8E9C2] px-4 text-[12px] font-semibold text-[#591522] hover:bg-[#F5E0A4]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Download Golden Ticket
                </button>
              )}

              <button
                type="button"
                onClick={onReplayButterflies}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#12372A]/45 bg-[#12372A] px-3.5 text-[12px] font-medium text-[#F5EFE5] transition hover:bg-[#194938]"
              >
                <RotateCw className="h-3.5 w-3.5 text-[#E8D3AA]" />
                Replay Butterflies
              </button>

              <button
                type="button"
                onClick={onShare}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#B99252]/65 bg-[#FBF7F0] px-4 text-[12px] font-medium text-[#591522] transition hover:bg-white"
              >
                <Share2 className="h-3.5 w-3.5" />
                Share
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={onReplayGift}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#B99252]/45 px-3 text-[11.5px] font-medium text-[#591522] hover:bg-[#D4AF75]/15"
              >
                <RotateCw className="h-3 w-3" />
                Replay Gift
              </button>
              {onReplayDelivery && (
                <button
                  type="button"
                  onClick={onReplayDelivery}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#B99252]/45 px-3 text-[11.5px] font-medium text-[#591522] hover:bg-[#D4AF75]/15"
                >
                  <RotateCw className="h-3 w-3" />
                  Replay Santa&apos;s Delivery
                </button>
              )}
              {onSendToFriend && (
                <button
                  type="button"
                  onClick={onSendToFriend}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#B99252]/55 bg-[#D4AF75]/18 px-3.5 text-[11.5px] font-semibold text-[#591522] hover:bg-[#D4AF75]/30"
                >
                  <Send className="h-3 w-3" />
                  Send to a Friend
                </button>
              )}
              {onEnterAgain && (
                <button
                  type="button"
                  onClick={onEnterAgain}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#781C2D]/45 bg-[#781C2D]/10 px-3.5 text-[11.5px] font-semibold text-[#781C2D] hover:bg-[#781C2D]/20"
                >
                  <LogIn className="h-3 w-3" />
                  Enter Again
                </button>
              )}
            </div>

            {feedback && (
              <p
                aria-live="polite"
                className="mt-1 inline-flex items-center justify-center gap-1 text-[11px] font-medium text-[#12372A]"
              >
                <Check className="h-3.5 w-3.5" />
                {feedback}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
