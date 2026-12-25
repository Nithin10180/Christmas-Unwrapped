import { useCallback, useEffect, useRef, useState } from 'react';
import { Gift, Loader2, Mail, Play, RefreshCw, RotateCw, Sparkles, X } from 'lucide-react';
import { prefersReducedMotion } from '../../utils/device';

interface GiftMemeModalProps {
  open: boolean;
  videoUrl: string | null;
  giftNumber: string;
  giftTitle: string;
  isGoldenTreasure?: boolean;
  onClose: () => void;
  onSendToFriend?: () => void;
  onAudioStart: (whenPaused: () => void) => void;
  onAudioEnd: () => void;
}

/**
 * Cinematic full-screen gift meme player.
 * - Lazy-loads ONLY the assigned gift's MP4 when opened.
 * - Ducks background music seamlessly via onAudioStart / resumes saved position via onAudioEnd.
 * - Blurred darkened duplicate <video> fills unused space on landscape/portrait screens.
 * - Foreground <video> strictly uses object-contain (ZERO stretching or caption cropping!).
 * - Plays once with original audio; on finish offers Watch Again, Back to Letter, Send to Friend,
 *   and an optional lightweight "Make a Christmas Wish" star release interaction!
 */
export function GiftMemeModal({
  open,
  videoUrl,
  giftNumber,
  giftTitle,
  isGoldenTreasure = false,
  onClose,
  onSendToFriend,
  onAudioStart,
  onAudioEnd,
}: GiftMemeModalProps) {
  const fgRef = useRef<HTMLVideoElement | null>(null);
  const bgRef = useRef<HTMLVideoElement | null>(null);
  const onCloseRef = useRef(onClose);
  const onAudioStartRef = useRef(onAudioStart);
  const onAudioEndRef = useRef(onAudioEnd);
  const [ended, setEnded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [showWish, setShowWish] = useState(false);
  const [wishLaunched, setWishLaunched] = useState(false);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);
  useEffect(() => {
    onAudioStartRef.current = onAudioStart;
  }, [onAudioStart]);
  useEffect(() => {
    onAudioEndRef.current = onAudioEnd;
  }, [onAudioEnd]);

  const startPlayback = useCallback(() => onAudioStartRef.current(() => {
    setEnded(false);
    setLoading(true);
    setError(false);
    setProgress(0);
    setPaused(false);
    setShowWish(false);
    setWishLaunched(false);

    const fg = fgRef.current;
    const bg = bgRef.current;
    if (!fg) return;

    fg.currentTime = 0;
    fg.muted = false;
    try {
      fg.volume = 1.0;
    } catch {
      // Read-only iOS volume
    }

    fg.play()
      .then(() => {
        if (bg) {
          bg.muted = true;
          bg.currentTime = 0;
          bg.play().catch(() => {});
        }
      })
      .catch(() => {
        // Fallback if browser blocks sound play unexpectedly
        setLoading(false);
        setPaused(true);
      });
  }), []);

  useEffect(() => {
    if (!open || !videoUrl) return;
    const fg = fgRef.current;
    const bg = bgRef.current;
    startPlayback();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      try {
        fg?.pause();
        bg?.pause();
      } catch {
        // Ignore
      }
      onAudioEndRef.current();
    };
  }, [open, startPlayback, videoUrl]);

  if (!open || !videoUrl) return null;

  const togglePlayPause = () => {
    const fg = fgRef.current;
    const bg = bgRef.current;
    if (!fg || ended) return;
    if (fg.paused) {
      fg.play().catch(() => {});
      bg?.play().catch(() => {});
      setPaused(false);
    } else {
      fg.pause();
      bg?.pause();
      setPaused(true);
    }
  };

  return (
    <div
      data-snow-ignore="true"
      role="dialog"
      aria-modal="true"
      aria-label={`${giftTitle} surprise video`}
      className="fixed inset-0 z-[80] flex flex-col items-center justify-center overflow-hidden bg-[#040810]/96 backdrop-blur-md"
    >
      {/* Blurred darkened duplicate background video */}
      <video
        ref={bgRef}
        src={videoUrl}
        muted
        playsInline
        preload="auto"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover blur-2xl brightness-[0.32] saturate-125"
      />

      {/* Cinematic subtle edge vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: isGoldenTreasure
            ? 'radial-gradient(ellipse at 50% 48%, rgba(255,214,112,0.16) 0%, rgba(5,10,18,0.68) 65%, rgba(4,8,14,0.94) 100%)'
            : 'radial-gradient(ellipse at 50% 48%, rgba(212,175,117,0.1) 0%, rgba(5,10,18,0.58) 65%, rgba(4,8,14,0.94) 100%)',
        }}
      />

      {/* Header pill + Close button */}
      <div className="fixed inset-x-4 top-[max(0.85rem,env(safe-area-inset-top))] z-[86] flex items-center justify-between gap-3">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.2em] backdrop-blur-md ${
            isGoldenTreasure
              ? 'border-[#FCE7A2]/75 bg-[#591522]/75 text-[#FCE7A2]'
              : 'border-[#D4AF75]/45 bg-[#0B1628]/78 text-[#E8D3AA]'
          }`}
        >
          {isGoldenTreasure ? <Sparkles className="h-3.5 w-3.5" /> : <Gift className="h-3.5 w-3.5" />}
          <span>Gift No. {giftNumber}</span>
        </span>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close meme video and return to letter"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#D4AF75]/55 bg-[#050A12]/78 text-[#F5EFE5] backdrop-blur-md transition hover:border-[#E8D3AA] hover:bg-[#781C2D]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Main crisp video stage (preserves portrait, square, and landscape ratios with ZERO crop!) */}
      <div className="relative z-[82] flex h-full w-full items-center justify-center px-3 py-16 sm:px-8">
        <video
          ref={fgRef}
          src={videoUrl}
          playsInline
          preload="auto"
          disablePictureInPicture
          controlsList="nodownload noplaybackrate noremoteplayback"
          onClick={togglePlayPause}
          onLoadedData={() => setLoading(false)}
          onPlaying={() => setLoading(false)}
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            if (v.duration > 0) {
              setProgress(Math.min(100, (v.currentTime / v.duration) * 100));
            }
          }}
          onEnded={() => {
            onAudioEndRef.current();
            setEnded(true);
            setProgress(100);
            bgRef.current?.pause();
          }}
          onError={() => {
            setLoading(false);
            onAudioEndRef.current();
            setError(true);
          }}
          className="max-h-full max-w-full cursor-pointer rounded-2xl object-contain shadow-[0_24px_80px_rgba(0,0,0,0.86)]"
        />

        {loading && !ended && !error && (
          <div className="pointer-events-none absolute inset-0 z-[83] flex flex-col items-center justify-center gap-2">
            <Loader2 className="h-8 w-8 animate-spin text-[#E8D3AA]" />
            <span className="text-[11px] font-medium tracking-[0.16em] uppercase text-[#E8D3AA]/85">
              Loading your surprise…
            </span>
          </div>
        )}

        {paused && !ended && !error && (
          <button
            type="button"
            onClick={togglePlayPause}
            aria-label="Play video"
            className="absolute inset-0 z-[83] flex items-center justify-center"
          >
            <span className="flex h-16 w-16 items-center justify-center rounded-full border border-[#E8D3AA]/80 bg-[#781C2D]/90 text-[#F5EFE5] shadow-2xl">
              <Play className="ml-0.5 h-7 w-7 fill-current" />
            </span>
          </button>
        )}

        {/* Friendly error / retry state */}
        {error && (
          <div className="luxury-panel absolute z-[85] max-w-sm rounded-2xl p-6 text-center">
            <p className="font-display text-xl text-[#F5EFE5]">Unable to load this surprise video</p>
            <p className="mt-1.5 text-xs text-[#C9E9FF]/80">
              Please check your connection and try again, or return to your letter.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={startPlayback}
                className="btn-burgundy-luxe inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 text-xs font-medium text-[#F5EFE5]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry Video
              </button>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#D4AF75]/55 px-4 text-xs font-medium text-[#E8D3AA]"
              >
                Back to Letter
              </button>
            </div>
          </div>
        )}

        {/* End-of-video celebration overlay with Replay, Back, Share & Make a Christmas Wish! */}
        {ended && !error && (
          <div className="luxury-panel absolute z-[85] mx-4 flex w-full max-w-md flex-col items-center rounded-[24px] border border-[#D4AF75]/70 px-6 py-6 text-center shadow-2xl">
            <p className="font-display text-[clamp(1.5rem,4.8vw,2rem)] font-medium text-[#F5EFE5]">
              Hope that made you smile! 😂🎄
            </p>

            <div className="mt-4 flex w-full flex-col gap-2.5">
              <button
                type="button"
                onClick={startPlayback}
                className={`inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold ${
                  isGoldenTreasure ? 'btn-meme-royal-gold text-[#3B180E]' : 'btn-burgundy-luxe text-[#F5EFE5]'
                }`}
              >
                <RotateCw className="h-4 w-4" />
                ▶ Watch Again
              </button>

              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[#D4AF75]/60 bg-[#050A12]/70 px-5 text-xs font-medium text-[#E8D3AA] hover:border-[#E8D3AA]"
              >
                <Mail className="h-4 w-4" />
                💌 Back to My Christmas Letter
              </button>

              {onSendToFriend && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSendToFriend();
                  }}
                  className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full border border-[#1D754E]/60 bg-[#12372A]/85 px-5 text-xs font-medium text-[#F5EFE5] hover:bg-[#194A38]"
                >
                  <Gift className="h-4 w-4 text-[#E8D3AA]" />
                  🎁 Send Christmas Magic to a Friend
                </button>
              )}
            </div>

            {/* Optional lightweight Make a Christmas Wish interaction */}
            <div className="mt-4 border-t border-[#D4AF75]/25 pt-3.5 w-full">
              {!showWish ? (
                <button
                  type="button"
                  onClick={() => setShowWish(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E8D3AA] hover:underline"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Make a Christmas Wish ✨
                </button>
              ) : !wishLaunched ? (
                <button
                  type="button"
                  onClick={() => setWishLaunched(true)}
                  className="group flex flex-col items-center gap-1.5 mx-auto"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-full border border-[#FFE9A6]/80 bg-[#D4AF75]/20 shadow-[0_0_24px_rgba(255,220,120,0.6)] transition group-hover:scale-110">
                    <Sparkles className="h-6 w-6 text-[#FFEBA8]" />
                  </span>
                  <span className="text-xs italic text-[#E8D3AA]">Tap the star to send your wish skyward</span>
                </button>
              ) : (
                <div className="relative">
                  {!prefersReducedMotion() && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-14 left-1/2 -translate-x-1/2 text-2xl animate-ping"
                    >
                      ✨
                    </span>
                  )}
                  <p className="font-display text-sm italic text-[#F8E2A6]">
                    May your wish find its way to you this Christmas. ❤️
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Hairline champagne-gold playback progress track */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-[86] h-1 bg-white/12"
      >
        <div
          className="h-full bg-gradient-to-r from-[#781C2D] via-[#D4AF75] to-[#FFF1C4] transition-[width] duration-150"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}
