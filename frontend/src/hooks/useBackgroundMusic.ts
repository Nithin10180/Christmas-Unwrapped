import { useCallback, useEffect, useRef } from 'react';

/**
 * Single persistent HTMLAudioElement controller mounted at the application root.
 * Phase 4 behaviour:
 * - Enabled by default at volume 1.0, unmuted, native looping true.
 * - Ignores any legacy localStorage mute/volume keys.
 * - Zero visible music controls anywhere in the UI.
 * - Attempts playback immediately on load; if blocked by browser autoplay policy,
 *   attaches trusted global gesture listeners (pointerdown, click, touchstart, keydown)
 *   so the VERY first permitted interaction (background, snow, input, button) starts playback
 *   synchronously without waiting for form submission.
 * - Never restarts across React screen transitions or Enter Again.
 * - Gracefully handles missing audio files with zero crashes or console noise.
 */
export function useBackgroundMusic(pausedForAdmin: boolean): { attemptStartFromGesture: () => void } {
  const configuredUrl = (import.meta.env.VITE_BACKGROUND_MUSIC_URL as string | undefined)?.trim();
  const src = configuredUrl || '/assets/audio/background/last-christmas-loop.mp3';

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const availableRef = useRef(true);
  const pausedForAdminRef = useRef(pausedForAdmin);

  useEffect(() => {
    pausedForAdminRef.current = pausedForAdmin;
  }, [pausedForAdmin]);

  const tryPlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !availableRef.current || pausedForAdminRef.current) return;
    audio.muted = false;
    try {
      audio.volume = 1.0;
    } catch {
      // iOS Safari treats hardware volume as read-only — safely ignore
    }
    if (!audio.paused) return;
    const result = audio.play();
    if (result && typeof result.catch === 'function') {
      result.catch(() => {
        // Autoplay blocked until next trusted gesture — keep listeners armed
      });
    }
  }, []);

  useEffect(() => {
    // Remove obsolete mute/volume preferences so default playback is always active
    try {
      window.localStorage.removeItem('cu_music_muted');
      window.localStorage.removeItem('cu_music_volume');
    } catch {
      // Ignore storage access errors
    }

    const audio = new Audio();
    audio.src = src;
    audio.loop = true;
    audio.preload = 'auto';
    audio.muted = false;
    try {
      audio.volume = 1.0;
    } catch {
      // Ignore read-only volume
    }
    audio.setAttribute('playsinline', 'true');
    audioRef.current = audio;

    const onError = () => {
      availableRef.current = false;
    };
    const onCanPlay = () => {
      availableRef.current = true;
      if (!pausedForAdminRef.current && audio.paused) {
        tryPlay();
      }
    };

    audio.addEventListener('error', onError);
    audio.addEventListener('canplay', onCanPlay);

    // 1) Attempt immediate autoplay on load
    tryPlay();

    // 2) Keep global trusted gesture listeners active until playback succeeds (and retry if needed)
    const gestureEvents: Array<keyof WindowEventMap> = [
      'pointerdown',
      'click',
      'touchstart',
      'keydown',
    ];
    const onGesture = () => {
      if (!availableRef.current || pausedForAdminRef.current) return;
      if (audio.paused) {
        tryPlay();
      }
    };
    gestureEvents.forEach((ev) => {
      window.addEventListener(ev, onGesture, { passive: true, capture: true });
    });

    return () => {
      gestureEvents.forEach((ev) => {
        window.removeEventListener(ev, onGesture, { capture: true });
      });
      audio.removeEventListener('error', onError);
      audio.removeEventListener('canplay', onCanPlay);
      audio.pause();
      audio.src = '';
      audioRef.current = null;
    };
  }, [src, tryPlay]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (pausedForAdmin) {
      audio.pause();
    } else if (availableRef.current && audio.paused) {
      tryPlay();
    }
  }, [pausedForAdmin, tryPlay]);

  return { attemptStartFromGesture: tryPlay };
}
