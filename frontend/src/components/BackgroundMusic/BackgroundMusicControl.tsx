import { useState } from 'react';
import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import type { BackgroundMusicState } from '../../hooks/useBackgroundMusic';

interface BackgroundMusicControlProps {
  music: BackgroundMusicState;
  offsetForProfile?: boolean;
}

/**
 * Compact dark-navy + champagne-gold floating background audio control.
 * Hides gracefully when the audio file is unavailable in production.
 */
export function BackgroundMusicControl({
  music,
  offsetForProfile = true,
}: BackgroundMusicControlProps) {
  const [showSlider, setShowSlider] = useState(false);

  if (!music.available) return null;

  return (
    <div
      data-snow-ignore="true"
      onMouseEnter={() => setShowSlider(true)}
      onMouseLeave={() => setShowSlider(false)}
      className={`fixed top-4 z-[60] flex items-center gap-1.5 rounded-full border border-[#D4AF75]/50 bg-[#0B1628]/90 px-2 py-1 text-[#F0DCAC] shadow-lg backdrop-blur-md transition safe-pt sm:top-5 ${
        offsetForProfile ? 'right-[112px] sm:right-[138px]' : 'right-4 sm:right-6'
      }`}
      role="region"
      aria-label="Background music controls"
    >
      <button
        type="button"
        onClick={music.togglePlay}
        aria-label={music.isPlaying ? 'Pause background music' : 'Play background music'}
        title={music.isPlaying ? 'Pause music' : 'Play music'}
        className="flex h-7 w-7 items-center justify-center rounded-full text-[#E8D3AA] transition hover:bg-[#D4AF75]/18 focus:outline-none focus:ring-1 focus:ring-[#D4AF75]"
      >
        {music.isPlaying ? (
          <Pause className="h-3.5 w-3.5" />
        ) : (
          <Play className="h-3.5 w-3.5 translate-x-[0.5px]" />
        )}
      </button>

      {/* Subtle CSS equalizer when actively playing */}
      {music.isPlaying && !music.isMuted && (
        <span aria-hidden="true" className="flex h-3 items-end gap-[2px] px-0.5">
          <span className="h-2 w-[2px] animate-[pulse_0.9s_ease-in-out_infinite] rounded-full bg-[#D4AF75]" />
          <span className="h-3 w-[2px] animate-[pulse_0.7s_ease-in-out_0.2s_infinite] rounded-full bg-[#E8D3AA]" />
          <span className="h-1.5 w-[2px] animate-[pulse_1.0s_ease-in-out_0.4s_infinite] rounded-full bg-[#D4AF75]" />
        </span>
      )}

      <button
        type="button"
        onClick={music.toggleMute}
        aria-label={music.isMuted ? 'Unmute background music' : 'Mute background music'}
        title={music.isMuted ? 'Unmute' : 'Mute'}
        className="flex h-7 w-7 items-center justify-center rounded-full text-[#E8D3AA]/85 transition hover:bg-[#D4AF75]/18 focus:outline-none focus:ring-1 focus:ring-[#D4AF75]"
      >
        {music.isMuted || music.volume === 0 ? (
          <VolumeX className="h-3.5 w-3.5 text-[#D4AF75]/75" />
        ) : (
          <Volume2 className="h-3.5 w-3.5" />
        )}
      </button>

      {/* Desktop compact volume slider revealed on hover/focus */}
      {showSlider && (
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={music.isMuted ? 0 : music.volume}
          onChange={(e) => music.setVolume(parseFloat(e.target.value))}
          aria-label="Background music volume"
          className="hidden h-1 w-14 cursor-pointer appearance-none rounded-full bg-[#D4AF75]/30 accent-[#D4AF75] sm:block"
        />
      )}
    </div>
  );
}
