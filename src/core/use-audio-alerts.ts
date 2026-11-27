'use client';

import { useCallback, useRef } from 'react';
import { SOUNDS } from './types';

export function useAudioAlerts() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);

  const unlock = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      if (!ctxRef.current) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) ctxRef.current = new AudioCtx();
      }
      if (ctxRef.current?.state === 'suspended') {
        void ctxRef.current.resume();
      }
    } catch {
      // Ignore audio unlock errors
    }
  }, []);

  const playChime = useCallback((soundIndex = 0) => {
    if (typeof window === 'undefined') return;
    const sound = SOUNDS[soundIndex] ?? SOUNDS[0];
    try {
      if (!audioRef.current) {
        audioRef.current = new Audio(sound.src);
      } else if (!audioRef.current.src.endsWith(sound.src)) {
        audioRef.current.src = sound.src;
      }
      audioRef.current.currentTime = 0;
      void audioRef.current.play().catch(() => {});
    } catch {
      // Ignore playback errors in restricted contexts
    }
  }, []);

  const playCountdownBeep = useCallback((finalBeep = false) => {
    if (typeof window === 'undefined') return;
    try {
      if (!ctxRef.current) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) ctxRef.current = new AudioCtx();
      }
      const ctx = ctxRef.current;
      if (!ctx) return;
      if (ctx.state === 'suspended') void ctx.resume();

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = finalBeep ? 880 : 520;
      gain.gain.setValueAtTime(0.14, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (finalBeep ? 0.18 : 0.09));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + (finalBeep ? 0.18 : 0.09));
    } catch {
      // Ignore Web Audio errors
    }
  }, []);

  return { unlock, playChime, playCountdownBeep };
}
