import { useCallback, useEffect, useRef } from 'react';

const THEME = '/assets/audio/background/christmas-theme.mp3';

export interface BackgroundMusicController {
  attemptStartFromGesture: () => void;
  fadeOutAndPause: (whenPaused: () => void) => void;
  resumeFromSavedPosition: () => void;
}

export function useBackgroundMusic({ pausedForAdmin, suspendedForIntro }: {
  pausedForAdmin: boolean;
  suspendedForIntro: boolean;
}): BackgroundMusicController {
  const player = useRef<HTMLAudioElement | null>(null);
  const suspended = useRef(pausedForAdmin || suspendedForIntro);
  const meme = useRef(false);
  const timer = useRef<number | undefined>(undefined);

  const cancelFade = useCallback(() => {
    window.clearInterval(timer.current);
    timer.current = undefined;
  }, []);

  const fade = useCallback((audio: HTMLAudioElement, target: number, done?: () => void) => {
    cancelFade();
    const from = audio.volume;
    const start = performance.now();
    timer.current = window.setInterval(() => {
      const progress = Math.min(1, (performance.now() - start) / 200);
      try {
        audio.volume = from + (target - from) * progress;
      } catch {
        // Mobile platforms can restrict volume changes.
      }
      if (progress >= 1) {
        cancelFade();
        done?.();
      }
    }, 20);
  }, [cancelFade]);

  const play = useCallback(() => {
    const audio = player.current;
    if (!audio || suspended.current || meme.current || !audio.paused) return;
    try { audio.volume = 0.05; } catch { /* Device volume only */ }
    // Call play synchronously so that a user gesture can unlock audio.
    void audio.play().then(() => {
      if (audio === player.current && !meme.current && !suspended.current) fade(audio, 1);
    }).catch(() => { /* Retry on the next permitted gesture. */ });
  }, [fade]);

  const fadeOutAndPause = useCallback((whenPaused: () => void) => {
    meme.current = true;
    const audio = player.current;
    if (!audio || audio.paused) return whenPaused();
    fade(audio, 0, () => {
      // Native pause retains the exact playhead, including across loop boundaries.
      audio.pause();
      whenPaused();
    });
  }, [fade]);

  const resumeFromSavedPosition = useCallback(() => {
    if (!meme.current) return;
    meme.current = false;
    cancelFade();
    const audio = player.current;
    if (audio && !audio.paused && !suspended.current) fade(audio, 1);
    else play();
  }, [cancelFade, fade, play]);

  useEffect(() => {
    const audio = new Audio();
    audio.loop = true;
    audio.preload = 'metadata';
    audio.src = THEME;
    player.current = audio;
    const events = ['pointerdown', 'click', 'touchend', 'keydown'];
    events.forEach(event => window.addEventListener(event, play, { capture: true, passive: true }));
    return () => {
      events.forEach(event => window.removeEventListener(event, play, true));
      cancelFade();
      player.current = null;
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    };
  }, [cancelFade, play]);

  useEffect(() => {
    suspended.current = pausedForAdmin || suspendedForIntro;
    if (suspended.current) {
      if (!meme.current) cancelFade();
      player.current?.pause();
    } else play();
  }, [pausedForAdmin, suspendedForIntro, cancelFade, play]);

  return { attemptStartFromGesture: play, fadeOutAndPause, resumeFromSavedPosition };
}
