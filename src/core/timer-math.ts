import { correctPeriod } from './period-exercise';
import {
  DEFAULT_PREPARE_PERIOD,
  type CyclePeriod,
  type Period,
  type PlaybackSnapshot,
  type Timer,
  type TimerCycle,
} from './types';

/**
 * Ensures a timer always begins with a prepare period when playing,
 * matching legacy HIIT Clock behavior (default 10s prepare if omitted).
 */
export function normalizePeriodsForPlayback(periods: Period[], includeDefaultPrepare = true): Period[] {
  const clean = (Array.isArray(periods) ? periods : [])
    .filter(p => p && Number(p.totalSeconds) > 0)
    .map((p, idx): Period => ({
      ...p,
      id: p.id || `period-${idx}`,
      name: p.name ?? (p.type === 'rest' ? 'Rest' : p.type === 'prepare' ? 'Prepare' : `Round ${idx + 1}`),
      totalSeconds: Math.max(1, Math.round(Number(p.totalSeconds) || 0)),
      type: p.type === 'rest' ? 'rest' : p.type === 'prepare' ? 'prepare' : 'work',
    }))
    .map(correctPeriod);

  if (clean.length === 0) return [];
  if (includeDefaultPrepare && clean[0]?.type !== 'prepare') {
    return [{ ...DEFAULT_PREPARE_PERIOD }, ...clean];
  }
  return clean;
}

/**
 * Groups flat periods into cycles:
 * - Cycle 0 is the leading prepare period (if present)
 * - Each subsequent `work` period starts a new cycle, with any trailing `rest` periods attached to it.
 */
export function buildTimerCycles(periods: Period[], includeDefaultPrepare = true): TimerCycle[] {
  const normalized = normalizePeriodsForPlayback(periods, includeDefaultPrepare);
  if (normalized.length === 0) return [];

  const cycles: TimerCycle[] = [];
  let cursorSecond = 0;
  let workCycleCounter = 0;

  for (let periodIndex = 0; periodIndex < normalized.length; periodIndex++) {
    const raw = normalized[periodIndex];
    const startSecond = cursorSecond;
    const endSecond = cursorSecond + raw.totalSeconds;
    cursorSecond = endSecond;

    const shouldStartNewCycle =
      cycles.length === 0 ||
      raw.type === 'prepare' ||
      raw.type === 'work' ||
      (cycles[cycles.length - 1]?.isPrepare && raw.type === 'rest');

    if (shouldStartNewCycle) {
      const isPrepare = raw.type === 'prepare';
      const cycleIndex = cycles.length;
      const colorIndex = isPrepare ? -1 : workCycleCounter++ % 6;
      const cyclePeriod: CyclePeriod = {
        ...raw,
        periodIndex,
        cycleIndex,
        startSecond,
        endSecond,
      };
      cycles.push({
        index: cycleIndex,
        colorIndex,
        isPrepare,
        startSecond,
        endSecond,
        totalSeconds: raw.totalSeconds,
        periods: [cyclePeriod],
      });
    } else {
      const current = cycles[cycles.length - 1];
      const cyclePeriod: CyclePeriod = {
        ...raw,
        periodIndex,
        cycleIndex: current.index,
        startSecond,
        endSecond,
      };
      current.periods.push(cyclePeriod);
      current.endSecond = endSecond;
      current.totalSeconds += raw.totalSeconds;
    }
  }

  return cycles;
}

export function calculateTotalSeconds(periods: Period[], includeDefaultPrepare = true): number {
  const normalized = normalizePeriodsForPlayback(periods, includeDefaultPrepare);
  return normalized.reduce((sum, p) => sum + p.totalSeconds, 0);
}

export function getPlaybackSnapshot(cycles: TimerCycle[], rawSecondsElapsed: number): PlaybackSnapshot {
  const flatPeriods = cycles.flatMap(c => c.periods);
  const totalSeconds = cycles.length > 0 ? cycles[cycles.length - 1].endSecond : 0;

  if (totalSeconds === 0 || flatPeriods.length === 0) {
    return {
      secondsElapsed: 0,
      totalSeconds: 0,
      progress: 0,
      isComplete: false,
      cycleIndex: 0,
      cycle: null,
      cycleSecondsElapsed: 0,
      cycleSecondsRemaining: 0,
      cycleProgress: 0,
      periodIndex: 0,
      period: null,
      periodSecondsElapsed: 0,
      periodSecondsRemaining: 0,
      periodProgress: 0,
    };
  }

  const secondsElapsed = Math.max(0, Math.min(rawSecondsElapsed, totalSeconds));
  const isComplete = secondsElapsed >= totalSeconds;

  let activePeriod = flatPeriods[flatPeriods.length - 1];
  if (!isComplete) {
    for (const p of flatPeriods) {
      if (secondsElapsed >= p.startSecond && secondsElapsed < p.endSecond) {
        activePeriod = p;
        break;
      }
    }
  }

  const activeCycle = cycles[activePeriod.cycleIndex] ?? cycles[0];
  const periodSecondsElapsed = isComplete
    ? activePeriod.totalSeconds
    : Math.max(0, secondsElapsed - activePeriod.startSecond);
  const periodSecondsRemaining = Math.max(0, activePeriod.totalSeconds - periodSecondsElapsed);

  const cycleSecondsElapsed = isComplete
    ? activeCycle.totalSeconds
    : Math.max(0, secondsElapsed - activeCycle.startSecond);
  const cycleSecondsRemaining = Math.max(0, activeCycle.totalSeconds - cycleSecondsElapsed);

  return {
    secondsElapsed,
    totalSeconds,
    progress: totalSeconds > 0 ? secondsElapsed / totalSeconds : 0,
    isComplete,
    cycleIndex: activeCycle.index,
    cycle: activeCycle,
    cycleSecondsElapsed,
    cycleSecondsRemaining,
    cycleProgress: activeCycle.totalSeconds > 0 ? cycleSecondsElapsed / activeCycle.totalSeconds : 0,
    periodIndex: activePeriod.periodIndex,
    period: activePeriod,
    periodSecondsElapsed,
    periodSecondsRemaining,
    periodProgress: activePeriod.totalSeconds > 0 ? periodSecondsElapsed / activePeriod.totalSeconds : 0,
  };
}

export function formatTimeMMSS(totalSeconds: number, compact = false): string {
  const safe = Math.max(0, Math.ceil(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const ss = String(seconds).padStart(2, '0');
  if (hours > 0) {
    const mm = String(minutes).padStart(2, '0');
    return `${hours}:${mm}:${ss}`;
  }
  if (compact && minutes === 0) {
    return `:${ss}`;
  }
  const mm = compact ? String(minutes) : String(minutes).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function formatIsoDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  let out = 'PT';
  if (hours > 0) out += `${hours}H`;
  if (minutes > 0) out += `${minutes}M`;
  if (seconds > 0 || out === 'PT') out += `${seconds}S`;
  return out;
}

export function getCycleColorVar(colorIndex: number, isPrepare: boolean): string {
  if (isPrepare || colorIndex < 0) return 'var(--skin-prepare)';
  return `var(--skin-cycle-${colorIndex % 6})`;
}

export function getUpcomingPeriods(cycles: TimerCycle[], currentPeriodIndex: number, count = 3): CyclePeriod[] {
  const flat = cycles.flatMap(c => c.periods);
  return flat.slice(currentPeriodIndex + 1, currentPeriodIndex + 1 + count);
}

export function createEmptyTimer(uid = 'guest'): Timer {
  return {
    id: '',
    uid,
    name: '',
    description: '',
    tags: [],
    periods: [{ ...DEFAULT_PREPARE_PERIOD }],
    isSearchable: false,
  };
}
