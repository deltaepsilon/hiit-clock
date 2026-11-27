'use client';

import { useEffect } from 'react';
import type { PlayState } from './types';

interface MediaSessionOptions {
  enabled: boolean;
  title: string;
  periodName: string;
  playState: PlayState;
  onPlay: () => void;
  onPause: () => void;
  onPrev: () => void;
  onNext: () => void;
}

export function useMediaSession({
  enabled,
  title,
  periodName,
  playState,
  onPlay,
  onPause,
  onPrev,
  onNext,
}: MediaSessionOptions) {
  useEffect(() => {
    if (!enabled || typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
      return;
    }

    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: periodName || title,
        artist: title || 'HIIT Clock',
        album: 'HIIT Clock',
        artwork: [
          { src: '/images/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/images/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      });
      navigator.mediaSession.playbackState =
        playState === 'playing' ? 'playing' : playState === 'paused' ? 'paused' : 'none';

      navigator.mediaSession.setActionHandler('play', onPlay);
      navigator.mediaSession.setActionHandler('pause', onPause);
      navigator.mediaSession.setActionHandler('previoustrack', onPrev);
      navigator.mediaSession.setActionHandler('nexttrack', onNext);
    } catch {
      // MediaSession not fully supported
    }

    return () => {
      try {
        navigator.mediaSession.setActionHandler('play', null);
        navigator.mediaSession.setActionHandler('pause', null);
        navigator.mediaSession.setActionHandler('previoustrack', null);
        navigator.mediaSession.setActionHandler('nexttrack', null);
      } catch {
        // Ignore cleanup errors
      }
    };
  }, [enabled, title, periodName, playState, onPlay, onPause, onPrev, onNext]);
}
