import { useCallback, useEffect, useRef } from 'react';

/**
 * Single persistent HTMLAudioElement controller mounted at the application root.
 * - Never plays during the opening intro video (`suspendedForIntro`).
 * - Never plays during a gift meme video (`fadeOutAndPause` / `resumeFromSavedPosition`).
 * - Starts automatically when the opening video finishes & Santa begins arriving (respecting autoplay policy).
 * - Preserves exact playback position across meme interruptions & React transitions.
 * - ZERO visible music controls anywhere in the UI.
 */
export interface BackgroundMusicController {
  attemptStartFromGesture: () => void;
  fadeOutAndPause: () => void;
  resumeFromSavedPosition: () => void;
}

export function useBackgroundMusic(options: {
  pausedForAdmin: boolean;
  suspendedForIntro: boolean;
}): BackgroundMusicController {
  const { pausedForAdmin, suspendedForIntro } = options;
  const configuredUrl = (import.meta.env.VITE_BACKGROUND_MUSIC_URL as string | undefined)?.trim();
  const src = configuredUrl || '/assets/audio/background/last-christmas-loop.mp3';

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const availableRef = useRef(true);
  const pausedForAdminRef = useRef(pausedForAdmin);
  const suspendedForIntroRef = useRef(suspendedForIntro);
  const duckedForMemeRef = useRef(false);
  const savedTimeRef = useRef(0);
  const fadeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    pausedForAdminRef.current = pausedForAdmin;
  }, [pausedForAdmin]);

  useEffect(() => {
    suspendedForIntroRef.current = suspendedForIntro;
  }, [suspendedForIntro]);

  const clearFade = useCallback(() => {
    if (fadeTimerRef.current !== null) {
      window.clearInterval(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
  }, []);

  const canPlayNow = useCallback(() => {
    return (
      availableRef.current &&
      !pausedForAdminRef.current &&
      !suspendedForIntroRef.current &&
      !duckedForMemeRef.current
    );
  }, []);

  const tryPlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !canPlayNow()) return;
    audio.muted = false;
    try {
      audio.volume = 1.0;
    } catch {
      // iOS Safari treats volume as read-only
    }
    if (!audio.paused) return;
    const result = audio.play();
    if (result && typeof result.catch === 'function') {
      result.catch(() => {
        // Autoplay blocked until next trusted gesture
      });
    }
  }, [canPlayNow]);

  const fadeOutAndPause = useCallback(() => {
    duckedForMemeRef.current = true;
    clearFade();
    const audio = audioRef.current;
    if (!audio || audio.paused) return;

    savedTimeRef.current = audio.currentTime || savedTimeRef.current;
    let vol = 1.0;
    try {
      vol = audio.volume;
    } catch {
      audio.pause();
      return;
    }

    const step = Math.max(0.08, vol / 8);
    fadeTimerRef.current = window.setInterval(() => {
      vol = Math.max(0, vol - step);
      try {
        audio.volume = vol;
      } catch {
        clearFade();
        audio.pause();
        return;
      }
      if (vol <= 0.02) {
        clearFade();
        savedTimeRef.current = audio.currentTime || savedTimeRef.current;
        audio.pause();
      }
    }, 40);
  }, [clearFade]);

  const resumeFromSavedPosition = useCallback(() => {
    duckedForMemeRef.current = false;
    clearFade();
    const audio = audioRef.current;
    if (!audio || !canPlayNow()) return;

    try {
      if (savedTimeRef.current > 0 && Number.isFinite(savedTimeRef.current)) {
        audio.currentTime = savedTimeRef.current;
      }
    } catch {
      // Seek may ignore if metadata not yet loaded
    }

    audio.muted = false;
    let targetVol = 0.05;
    try {
      audio.volume = targetVol;
    } catch {
      // Read-only hardware volume
    }

    const res = audio.play();
    if (res && typeof res.catch === 'function') {
      res.catch(() => {});
    }

    fadeTimerRef.current = window.setInterval(() => {
      targetVol = Math.min(1.0, targetVol + 0.12);
      try {
        audio.volume = targetVol;
      } catch {
        clearFade();
        return;
      }
      if (targetVol >= 0.99) {
        clearFade();
      }
    }, 45);
  }, [canPlayNow, clearFade]);

  useEffect(() => {
    try {
      window.localStorage.removeItem('cu_music_muted');
      window.localStorage.removeItem('cu_music_volume');
    } catch {
      // Ignore storage access errors
    }

    const audio = new Audio();
    audio.src = src;
    audio.loop = true;
    audio.preload = 'metadata';
    audio.muted = false;
    try {
      audio.volume = 1.0;
    } catch {
      // Ignore
    }
    audio.setAttribute('playsinline', 'true');
    audioRef.current = audio;

    const onError = () => {
      availableRef.current = false;
    };
    const onCanPlay = () => {
      availableRef.current = true;
      if (canPlayNow() && audio.paused) {
        tryPlay();
      }
    };

    audio.addEventListener('error', onError);
    audio.addEventListener('canplay', onCanPlay);

    if (canPlayNow()) {
      tryPlay();
    }

    const gestureEvents: Array<keyof WindowEventMap> = [
      'pointerdown',
      'click',
      'touchstart',
      'keydown',
    ];
    const onGesture = () => {
      if (canPlayNow() && audio.paused) {
        tryPlay();
      }
    };
    gestureEvents.forEach((ev) => {
      window.addEventListener(ev, onGesture, { passive: true, capture: true });
    });

    return () => {
      clearFade();
      gestureEvents.forEach((ev) => {
        window.removeEventListener(ev, onGesture, { capture: true });
      });
      audio.removeEventListener('error', onError);
      audio.removeEventListener('canplay', onCanPlay);
      audio.pause();
      audio.src = '';
      audioRef.current = null;
    };
  }, [canPlayNow, clearFade, src, tryPlay]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (pausedForAdmin || suspendedForIntro) {
      if (!audio.paused) {
        savedTimeRef.current = audio.currentTime || savedTimeRef.current;
        audio.pause();
      }
    } else if (canPlayNow() && audio.paused) {
      tryPlay();
    }
  }, [canPlayNow, pausedForAdmin, suspendedForIntro, tryPlay]);

  return {
    attemptStartFromGesture: tryPlay,
    fadeOutAndPause,
    resumeFromSavedPosition,
  };
}
