import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, SkipForward } from 'lucide-react';
import { SITE_CONFIG } from '../../config/site';

interface IntroVideoProps {
  onComplete: () => void;
  /** Preload hint trigger so Santa sky ride assets warm up while video plays */
  onWarmup?: () => void;
}

/**
 * Full-screen mouse introduction video (101.mp4 — 478x850 portrait, 13.33s).
 * - Attempts unmuted autoplay immediately.
 * - If blocked by browser autoplay policy, shows an elegant one-tap entrance overlay with sound.
 * - Uses a blurred, darkened duplicate background video on landscape displays (zero cropping/bars).
 * - Subtle champagne/burgundy cinematic edge lighting & smooth crossfade exit (zero black flash!).
 * - Zero native video controls or volume sliders.
 */
export function IntroVideo({ onComplete, onWarmup }: IntroVideoProps) {
  const fgRef = useRef<HTMLVideoElement | null>(null);
  const bgRef = useRef<HTMLVideoElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  const onWarmupRef = useRef(onWarmup);
  const doneRef = useRef(false);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);
  useEffect(() => {
    onWarmupRef.current = onWarmup;
  }, [onWarmup]);

  const [needsTap, setNeedsTap] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [videoError, setVideoError] = useState(false);

  const finishIntro = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    setExiting(true);
    try {
      fgRef.current?.pause();
      bgRef.current?.pause();
    } catch {
      // Ignore
    }
    window.setTimeout(() => {
      onCompleteRef.current();
    }, 520);
  }, []);

  useEffect(() => {
    onWarmupRef.current?.();
    const fg = fgRef.current;
    const bg = bgRef.current;
    if (!fg) return;

    fg.muted = false;
    try {
      fg.volume = 1.0;
    } catch {
      // Read-only hardware volume on iOS
    }

    const startSync = async () => {
      try {
        await fg.play();
        setNeedsTap(false);
        if (bg) {
          bg.muted = true;
          bg.currentTime = fg.currentTime;
          bg.play().catch(() => {});
        }
      } catch {
        // Browser blocked unmuted autoplay -> show elegant one-tap entrance to enable sound!
        setNeedsTap(true);
        // Play background visually paused/muted at first frame so screen is never black
        if (bg) {
          bg.muted = true;
          bg.play().catch(() => {});
        }
      }
    };

    void startSync();

    // Keep duplicate blurred background synced loosely without heavy CPU polling
    const syncId = window.setInterval(() => {
      if (fg && bg && !fg.paused && Math.abs(bg.currentTime - fg.currentTime) > 0.35) {
        try {
          bg.currentTime = fg.currentTime;
        } catch {
          // Ignore seek mismatch
        }
      }
    }, 900);

    return () => {
      window.clearInterval(syncId);
    };
  }, []);

  const handleTapWithSound = () => {
    const fg = fgRef.current;
    const bg = bgRef.current;
    if (!fg) {
      finishIntro();
      return;
    }
    fg.muted = false;
    try {
      fg.volume = 1.0;
    } catch {
      // Ignore
    }
    fg.play()
      .then(() => {
        setNeedsTap(false);
        if (bg) {
          bg.muted = true;
          bg.currentTime = fg.currentTime;
          bg.play().catch(() => {});
        }
      })
      .catch(() => {
        // Final fallback if device forces muted playback
        fg.muted = true;
        fg.play().catch(() => finishIntro());
        setNeedsTap(false);
      });
  };

  return (
    <div
      data-snow-ignore="true"
      className={`fixed inset-0 z-[90] flex items-center justify-center overflow-hidden bg-[#050A12] transition-opacity duration-500 ${
        exiting ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      {/* Blurred, darkened duplicate background filling unused landscape space */}
      <video
        ref={bgRef}
        src={SITE_CONFIG.introVideoUrl}
        muted
        playsInline
        preload="auto"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover blur-2xl brightness-[0.34] saturate-125"
      />

      {/* Subtle cinematic edge lighting vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 48%, rgba(212,175,117,0.1) 0%, rgba(5,10,18,0.48) 64%, rgba(5,10,18,0.86) 100%)',
          boxShadow: 'inset 0 0 110px rgba(120,28,45,0.28)',
        }}
      />

      {/* Foreground crisp aspect-preserving portrait video (ZERO cropping!) */}
      <video
        ref={fgRef}
        src={SITE_CONFIG.introVideoUrl}
        playsInline
        preload="auto"
        disablePictureInPicture
        controlsList="nodownload noplaybackrate noremoteplayback"
        onEnded={finishIntro}
        onError={() => {
          setVideoError(true);
          window.setTimeout(finishIntro, 1200);
        }}
        onClick={() => {
          if (needsTap) handleTapWithSound();
        }}
        className="relative z-10 h-full w-full max-w-full object-contain drop-shadow-[0_24px_80px_rgba(0,0,0,0.82)]"
      />

      {/* Subtle Skip Intro button (upper-right safe area) */}
      <button
        type="button"
        onClick={finishIntro}
        className="fixed right-4 top-[max(0.95rem,env(safe-area-inset-top))] z-[95] inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#D4AF75]/45 bg-[#050A12]/65 px-3.5 text-[11.5px] font-medium tracking-wide text-[#E8D3AA] backdrop-blur-md transition hover:border-[#D4AF75]/85 hover:bg-[#0B1628]/88"
      >
        <span>Skip Intro</span>
        <SkipForward className="h-3.5 w-3.5" />
      </button>

      {/* Elegant One-Tap Entrance Overlay shown ONLY if browser blocks unmuted autoplay */}
      {needsTap && !videoError && (
        <button
          type="button"
          onClick={handleTapWithSound}
          className="fixed inset-0 z-[92] flex flex-col items-center justify-center bg-[#050A12]/48 px-6 text-center backdrop-blur-[3px]"
        >
          <span className="inline-flex h-16 w-16 items-center justify-center rounded-full border border-[#D4AF75]/75 bg-[#781C2D]/90 text-[#F5EFE5] shadow-[0_0_40px_rgba(212,175,117,0.38)] transition hover:scale-105">
            <Volume2 className="h-7 w-7 text-[#E8D3AA]" />
          </span>
          <span className="font-display mt-4 text-[clamp(1.65rem,5vw,2.35rem)] font-medium text-[#F5EFE5] title-cinema-shadow">
            Christmas Unwrapped
          </span>
          <span className="mt-2 inline-flex items-center gap-2 rounded-full border border-[#D4AF75]/55 bg-[#0B1628]/80 px-5 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#E8D3AA]">
            Tap to Enter with Sound
          </span>
        </button>
      )}
    </div>
  );
}
