'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  buildTimerCycles,
  getPlaybackSnapshot,
  getUpcomingPeriods,
} from './timer-math';
import { hasExercise } from './period-exercise';
import {
  READOUT_MODES,
  type CyclePeriod,
  type PlaybackSnapshot,
  type PlayState,
  type ReadoutMode,
  type Timer,
  type TimerCycle,
  type UserSettings,
} from './types';
import { useAudioAlerts } from './use-audio-alerts';
import { useMediaSession } from './use-media-session';
import { useWakeLock } from './use-wake-lock';

const FLASH_WINDOW_SECONDS = 3;
const SKIP_SECONDS = 10;

export interface TimerEngine {
  cycles: TimerCycle[];
  snapshot: PlaybackSnapshot;
  upcoming: CyclePeriod[];
  playState: PlayState;
  readoutMode: ReadoutMode;
  /** The modes that apply to the current period. */
  readoutModes: ReadoutMode[];
  isFlashing: boolean;
  mediaSessionEnabled: boolean;
  setMediaSessionEnabled: (enabled: boolean) => void;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  reset: () => void;
  prevPeriod: () => void;
  nextPeriod: () => void;
  skipBackward: () => void;
  skipForward: () => void;
  seekToSecond: (seconds: number) => void;
  cycleReadoutMode: () => void;
  setReadoutMode: (mode: ReadoutMode) => void;
}

interface UseTimerEngineOptions {
  timer: Timer | null;
  settings: UserSettings;
  onStart?: () => void;
  onComplete?: () => void;
}

export function useTimerEngine({
  timer,
  settings,
  onStart,
  onComplete,
}: UseTimerEngineOptions): TimerEngine {
  const cycles = useMemo(() => buildTimerCycles(timer?.periods ?? []), [timer?.periods]);
  const flatPeriods = useMemo(() => cycles.flatMap(c => c.periods), [cycles]);
  const totalSeconds = cycles.length > 0 ? cycles[cycles.length - 1].endSecond : 0;

  const [playState, setPlayState] = useState<PlayState>('stopped');
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [selectedMode, setReadoutModeState] = useState<ReadoutMode>('COUNTDOWN');
  const [mediaSessionEnabled, setMediaSessionEnabled] = useState(false);

  const startedAtMsRef = useRef<number>(0);
  const baseElapsedRef = useRef<number>(0);
  const lastPeriodIdxRef = useRef<number>(0);
  const lastCountdownSecRef = useRef<number>(-1);
  const completedFiredRef = useRef<boolean>(false);

  const { unlock, playChime, playCountdownBeep } = useAudioAlerts();

  const snapshot = useMemo(
    () => getPlaybackSnapshot(cycles, secondsElapsed),
    [cycles, secondsElapsed]
  );

  const upcoming = useMemo(
    () => getUpcomingPeriods(cycles, snapshot.periodIndex, 3),
    [cycles, snapshot.periodIndex]
  );

  // Reset when timer changes
  useEffect(() => {
    setPlayState('stopped');
    setSecondsElapsed(0);
    baseElapsedRef.current = 0;
    lastPeriodIdxRef.current = 0;
    lastCountdownSecRef.current = -1;
    completedFiredRef.current = false;
  }, [timer?.id]);

  // Drift-corrected wall-clock interval while playing
  useEffect(() => {
    if (playState !== 'playing' || totalSeconds === 0) return;

    startedAtMsRef.current = performance.now();
    const id = window.setInterval(() => {
      const deltaSec = (performance.now() - startedAtMsRef.current) / 1000;
      const next = Math.min(totalSeconds, baseElapsedRef.current + deltaSec);
      setSecondsElapsed(next);

      if (next >= totalSeconds) {
        baseElapsedRef.current = totalSeconds;
        setPlayState('stopped');
        if (!completedFiredRef.current) {
          completedFiredRef.current = true;
          if (settings.soundAlertsEnabled) playChime(settings.soundIndex);
          onComplete?.();
        }
      }
    }, 100);

    return () => window.clearInterval(id);
  }, [playState, totalSeconds, settings.soundAlertsEnabled, settings.soundIndex, playChime, onComplete]);

  // Trigger audio cues on period transition & final 3-second countdown
  useEffect(() => {
    if (playState !== 'playing' || !snapshot.period) return;

    if (snapshot.periodIndex !== lastPeriodIdxRef.current) {
      lastPeriodIdxRef.current = snapshot.periodIndex;
      lastCountdownSecRef.current = -1;
      if (settings.soundAlertsEnabled) {
        playChime(settings.soundIndex);
      }
    }

    const remCeil = Math.ceil(snapshot.periodSecondsRemaining);
    if (
      remCeil >= 1 &&
      remCeil <= FLASH_WINDOW_SECONDS &&
      remCeil !== lastCountdownSecRef.current
    ) {
      lastCountdownSecRef.current = remCeil;
      if (settings.soundAlertsEnabled) {
        playCountdownBeep(remCeil === 1);
      }
    }
  }, [
    playState,
    snapshot.period,
    snapshot.periodIndex,
    snapshot.periodSecondsRemaining,
    settings.soundAlertsEnabled,
    settings.soundIndex,
    playChime,
    playCountdownBeep,
  ]);

  const isFlashing =
    playState === 'playing' &&
    settings.flashAlertsEnabled &&
    !snapshot.isComplete &&
    snapshot.periodSecondsRemaining > 0 &&
    snapshot.periodSecondsRemaining <= FLASH_WINDOW_SECONDS;

  const play = useCallback(() => {
    if (totalSeconds === 0) return;
    unlock();
    if (baseElapsedRef.current >= totalSeconds) {
      baseElapsedRef.current = 0;
      setSecondsElapsed(0);
      lastPeriodIdxRef.current = 0;
      completedFiredRef.current = false;
    }
    if (playState === 'stopped' && baseElapsedRef.current === 0) {
      onStart?.();
    }
    setPlayState('playing');
  }, [totalSeconds, unlock, playState, onStart]);

  const pause = useCallback(() => {
    if (playState !== 'playing') return;
    const deltaSec = (performance.now() - startedAtMsRef.current) / 1000;
    const next = Math.min(totalSeconds, baseElapsedRef.current + deltaSec);
    baseElapsedRef.current = next;
    setSecondsElapsed(next);
    setPlayState('paused');
  }, [playState, totalSeconds]);

  const togglePlay = useCallback(() => {
    if (playState === 'playing') pause();
    else play();
  }, [playState, pause, play]);

  const seekToSecond = useCallback(
    (target: number) => {
      const clamped = Math.max(0, Math.min(totalSeconds, target));
      baseElapsedRef.current = clamped;
      startedAtMsRef.current = performance.now();
      setSecondsElapsed(clamped);
      const snap = getPlaybackSnapshot(cycles, clamped);
      lastPeriodIdxRef.current = snap.periodIndex;
      lastCountdownSecRef.current = -1;
      if (totalSeconds > 0 && clamped >= totalSeconds) {
        setPlayState('stopped');
        if (!completedFiredRef.current) {
          completedFiredRef.current = true;
          onComplete?.();
        }
      } else {
        completedFiredRef.current = false;
      }
    },
    [totalSeconds, cycles, onComplete]
  );

  const reset = useCallback(() => {
    setPlayState('stopped');
    seekToSecond(0);
  }, [seekToSecond]);

  const prevPeriod = useCallback(() => {
    if (flatPeriods.length === 0) return;
    const cur = snapshot.period;
    if (!cur) return;
    // If more than 2s into current period, restart current period; otherwise go to previous
    if (snapshot.periodSecondsElapsed > 2) {
      seekToSecond(cur.startSecond);
    } else {
      const prevIdx = Math.max(0, cur.periodIndex - 1);
      seekToSecond(flatPeriods[prevIdx].startSecond);
    }
  }, [flatPeriods, snapshot.period, snapshot.periodSecondsElapsed, seekToSecond]);

  const nextPeriod = useCallback(() => {
    if (flatPeriods.length === 0) return;
    const cur = snapshot.period;
    if (!cur) return;
    const nextIdx = cur.periodIndex + 1;
    if (nextIdx < flatPeriods.length) {
      seekToSecond(flatPeriods[nextIdx].startSecond);
    } else {
      seekToSecond(totalSeconds);
    }
  }, [flatPeriods, snapshot.period, totalSeconds, seekToSecond]);

  const skipBackward = useCallback(() => {
    seekToSecond(secondsElapsed - SKIP_SECONDS);
  }, [secondsElapsed, seekToSecond]);

  const skipForward = useCallback(() => {
    seekToSecond(secondsElapsed + SKIP_SECONDS);
  }, [secondsElapsed, seekToSecond]);

  const isModeAvailable = useCallback(
    (mode: ReadoutMode) => {
      if (mode !== 'HOWTO') return true;
      const { period } = snapshot;
      if (!period || period.type === 'prepare') return false;
      return Boolean(
        hasExercise(period) ||
          timer?.description?.trim() ||
          period.file?.downloadURL ||
          timer?.file?.downloadURL
      );
    },
    [timer?.description, timer?.file?.downloadURL, snapshot.period]
  );
  const readoutModes = useMemo(() => READOUT_MODES.filter(isModeAvailable), [isModeAvailable]);
  // HOW TO stays selected through a rest and comes back with the next exercise.
  const readoutMode = isModeAvailable(selectedMode) ? selectedMode : 'COUNTDOWN';

  const cycleReadoutMode = useCallback(() => {
    setReadoutModeState(prev => {
      const startIdx = READOUT_MODES.indexOf(isModeAvailable(prev) ? prev : 'COUNTDOWN');
      for (let step = 1; step <= READOUT_MODES.length; step++) {
        const candidate = READOUT_MODES[(startIdx + step) % READOUT_MODES.length];
        if (isModeAvailable(candidate)) return candidate;
      }
      return 'COUNTDOWN';
    });
  }, [isModeAvailable]);

  const setReadoutMode = useCallback((mode: ReadoutMode) => {
    setReadoutModeState(mode);
  }, []);

  // Keyboard shortcuts (Space = play/pause, Left/Right = prev/next, R = reset, M = mode)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        prevPeriod();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        nextPeriod();
      } else if (e.key === 'r' || e.key === 'R') {
        reset();
      } else if (e.key === 'm' || e.key === 'M') {
        cycleReadoutMode();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [togglePlay, prevPeriod, nextPeriod, reset, cycleReadoutMode]);

  useWakeLock(playState === 'playing');
  useMediaSession({
    enabled: mediaSessionEnabled,
    title: timer?.name ?? 'HIIT Clock',
    periodName: snapshot.period?.name ?? 'Ready',
    playState,
    onPlay: play,
    onPause: pause,
    onPrev: prevPeriod,
    onNext: nextPeriod,
  });

  return {
    cycles,
    snapshot,
    upcoming,
    playState,
    readoutMode,
    readoutModes,
    isFlashing,
    mediaSessionEnabled,
    setMediaSessionEnabled,
    play,
    pause,
    togglePlay,
    reset,
    prevPeriod,
    nextPeriod,
    skipBackward,
    skipForward,
    seekToSecond,
    cycleReadoutMode,
    setReadoutMode,
  };
}
