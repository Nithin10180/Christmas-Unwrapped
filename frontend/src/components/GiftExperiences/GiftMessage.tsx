import { Check, Download, LogOut, RotateCw, Send, Share2 } from 'lucide-react';
import { SITE_CONFIG } from '../../config/site';

interface GiftMessageProps {
  giftNumber: string;
  giftTitle: string;
  headline: string;
  paragraphs: string[];
  senderName: string;
  personalMessage?: string | null;
  saving?: boolean;
  feedback?: string | null;
  isLongLetter?: boolean;
  onReplayGift: () => void;
  onSaveCard: () => void;
  onShare: () => void;
  onReplayDelivery?: () => void;
  onSendToFriend?: () => void;
  onLogout?: () => void;
  saveLabel?: string;
}

export function GiftMessage({
  giftNumber,
  giftTitle,
  headline,
  paragraphs,
  senderName,
  personalMessage,
  saving = false,
  feedback = null,
  isLongLetter = false,
  onReplayGift,
  onSaveCard,
  onShare,
  onReplayDelivery,
  onSendToFriend,
  onLogout,
  saveLabel = 'Save Card',
}: GiftMessageProps) {
  return (
    <div className="ivory-letter relative mt-3 w-full rounded-[20px] border border-[#D4AF75]/80 px-5 py-5 text-center text-[#1F1C1A] shadow-2xl sm:px-8 sm:py-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[9px] rounded-[13px] border border-[#B99252]/36"
      />

      <div className="relative z-10">
        <div className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-[#B99252]/65 bg-[#781C2D]/[0.07] px-3.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#781C2D]">
          <span>Gift No. {giftNumber}</span>
          <span aria-hidden="true">·</span>
          <span>{giftTitle}</span>
        </div>

        <h2
          className={`mt-2.5 break-words text-[clamp(1.45rem,4.8vw,2rem)] font-medium leading-tight text-[#1B2230] ${
            isLongLetter ? 'font-signature text-[clamp(2rem,6vw,2.65rem)] text-[#781C2D]' : 'font-display'
          }`}
        >
          {headline}
        </h2>

        {personalMessage?.trim() && (
          <blockquote className="mx-auto mt-2 max-w-[440px] rounded-xl border border-[#B99252]/40 bg-white/60 px-3.5 py-2 font-display text-[13.5px] italic leading-snug text-[#5B352C]">
            &ldquo;{personalMessage.trim()}&rdquo;
          </blockquote>
        )}

        <div className="mt-2.5 space-y-1.5 text-[13.5px] leading-[1.52] text-[#2F2A26] sm:text-[14.5px] sm:leading-[1.58]">
          {paragraphs.map((p, i) => (
            <p key={i} className="font-display">
              {p}
            </p>
          ))}
        </div>

        <div className="mt-3">
          <p className="font-display text-xs italic text-[#6D5F53]">
            {SITE_CONFIG.signatureLabel}
          </p>
          <p className="font-signature mt-0.5 text-[2.1rem] leading-none text-[#781C2D] sm:text-[2.35rem]">
            {senderName}{' '}
            <span className="align-middle font-sans text-[1.1rem] sm:text-[1.2rem]" aria-hidden="true">
              {SITE_CONFIG.signatureEmoji}
            </span>
          </p>
        </div>

        {/* Action controls */}
        <div className="mt-4 flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={onSaveCard}
              disabled={saving}
              className="btn-burgundy-luxe inline-flex min-h-[40px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 text-[12px] font-medium text-[#F5EFE5] disabled:opacity-65"
            >
              <Download className="h-3.5 w-3.5 text-[#E8D3AA]" />
              {saving ? 'Saving…' : saveLabel}
            </button>

            <button
              type="button"
              onClick={onShare}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#B99252]/65 bg-[#FBF7F0] px-4 text-[12px] font-medium text-[#591522] transition hover:bg-white"
            >
              <Share2 className="h-3.5 w-3.5" />
              Share Greeting
            </button>

            <button
              type="button"
              onClick={onReplayGift}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#12372A]/45 bg-[#12372A] px-3.5 text-[12px] font-medium text-[#F5EFE5] transition hover:bg-[#194938]"
            >
              <RotateCw className="h-3.5 w-3.5 text-[#E8D3AA]" />
              {isLongLetter ? 'Replay Butterflies' : 'Replay Animation'}
            </button>
          </div>

          {(onReplayDelivery || onSendToFriend || onLogout) && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              {onReplayDelivery && (
                <button
                  type="button"
                  onClick={onReplayDelivery}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#B99252]/45 bg-transparent px-3 text-[11.5px] font-medium text-[#591522] hover:bg-[#D4AF75]/15"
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
              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[#781C2D]/30 px-3 text-[11.5px] font-medium text-[#781C2D] hover:bg-[#781C2D]/10"
                >
                  <LogOut className="h-3 w-3" />
                  Logout
                </button>
              )}
            </div>
          )}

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
  );
}
