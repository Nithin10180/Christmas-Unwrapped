import { useCallback, useEffect, useRef, useState } from 'react';

const MUTE_KEY = 'cu_music_muted';
const VOLUME_KEY = 'cu_music_volume';
const DEFAULT_VOLUME = 0.25;

function readInitialMuted(): boolean {
  try {
    return window.localStorage.getItem(MUTE_KEY) === 'true';
  } catch {
    return false;
  }
}

function readInitialVolume(): number {
  try {
    const raw = window.localStorage.getItem(VOLUME_KEY);
    if (raw === null) return DEFAULT_VOLUME;
    const parsed = parseFloat(raw);
    if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 1) return parsed;
  } catch {
    // Ignore storage restriction
  }
  return DEFAULT_VOLUME;
}

export interface BackgroundMusicState {
  available: boolean;
  isPlaying: boolean;
  isMuted: boolean;
  volume: number;
  needsGesture: boolean;
  togglePlay: () => void;
  toggleMute: () => void;
  setVolume: (next: number) => void;
  attemptStartFromGesture: () => void;
}

/**
 * Single persistent HTMLAudioElement controller mounted at the application root.
 * Uses VITE_BACKGROUND_MUSIC_URL when set, otherwise the local user-supplied MP3 path.
 * Fails gracefully if audio is absent in production (zero crashes or broken controls).
 */
export function useBackgroundMusic(pausedForAdmin: boolean): BackgroundMusicState {
  const configuredUrl = (import.meta.env.VITE_BACKGROUND_MUSIC_URL as string | undefined)?.trim();
  const src = configuredUrl || '/assets/audio/background/last-christmas-loop.mp3';

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const userPausedRef = useRef(false);
  const wasPlayingBeforeAdminRef = useRef(false);

  const [available, setAvailable] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState<boolean>(readInitialMuted);
  const [volume, setVolumeState] = useState<number>(readInitialVolume);
  const [needsGesture, setNeedsGesture] = useState(false);

  // Create exactly ONE persistent HTMLAudioElement for the entire app lifetime
  useEffect(() => {
    const audio = new Audio();
    audio.src = src;
    audio.loop = true;
    audio.preload = 'metadata';
    audio.volume = readInitialVolume();
    audio.muted = readInitialMuted();
    audioRef.current = audio;

    const onPlay = () => {
      setIsPlaying(true);
      setNeedsGesture(false);
    };
    const onPause = () => setIsPlaying(false);
    const onError = () => {
      setAvailable(false);
      setIsPlaying(false);
    };
    const onCanPlay = () => setAvailable(true);

    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('error', onError);
    audio.addEventListener('canplay', onCanPlay);

    return () => {
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('error', onError);
      audio.removeEventListener('canplay', onCanPlay);
      audio.pause();
      audio.src = '';
      audioRef.current = null;
    };
  }, [src]);

  // Sync mute & volume preferences
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = isMuted;
    try {
      window.localStorage.setItem(MUTE_KEY, String(isMuted));
    } catch {
      // Ignore storage error
    }
  }, [isMuted]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
    try {
      window.localStorage.setItem(VOLUME_KEY, String(volume));
    } catch {
      // Ignore storage error
    }
  }, [volume]);

  // Pause automatically inside private admin dashboard; resume cleanly on exit if not manually paused
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (pausedForAdmin) {
      wasPlayingBeforeAdminRef.current = !audio.paused;
      audio.pause();
    } else if (wasPlayingBeforeAdminRef.current && !userPausedRef.current && available) {
      wasPlayingBeforeAdminRef.current = false;
      void audio.play().catch(() => setNeedsGesture(true));
    }
  }, [pausedForAdmin, available]);

  // MUST be called synchronously inside a real user gesture (before any await!)
  const attemptStartFromGesture = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !available || userPausedRef.current || pausedForAdmin) return;
    if (!audio.paused) return;
    const p = audio.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        setNeedsGesture(true);
      });
    }
  }, [available, pausedForAdmin]);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !available) return;
    if (audio.paused) {
      userPausedRef.current = false;
      audio.play().catch(() => setNeedsGesture(true));
    } else {
      userPausedRef.current = true;
      audio.pause();
    }
  }, [available]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const setVolume = useCallback((next: number) => {
    const clamped = Math.max(0, Math.min(1, next));
    setVolumeState(clamped);
    if (clamped > 0) setIsMuted(false);
  }, []);

  return {
    available,
    isPlaying,
    isMuted,
    volume,
    needsGesture,
    togglePlay,
    toggleMute,
    setVolume,
    attemptStartFromGesture,
  };
}
