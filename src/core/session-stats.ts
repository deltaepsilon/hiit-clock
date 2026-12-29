import { getExerciseBySlug } from '@/data/exercises';
import { getExerciseKey } from './session-edits';
import type { SessionPeriodEntry, WorkoutSession } from './sessions-store';

const KG_TO_LB = 2.20462;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export interface ExerciseDay {
  completedAt: number;
  sets: number;
  reps: number;
  /** For example "3×10, 2×8". */
  breakdown: string;
}

export interface ExerciseStats {
  key: string;
  name: string;
  sets: number;
  reps: number;
  bestReps: number;
  heaviest: { weight: number; unit: 'lb' | 'kg' } | null;
  /** Newest first. */
  days: ExerciseDay[];
}

export interface TrainingTotals {
  workouts: number;
  sets: number;
  reps: number;
  seconds: number;
}

export function totalsSince(sessions: WorkoutSession[], since: number): TrainingTotals {
  const recent = sessions.filter(session => session.completedAt >= since);
  const done = recent.flatMap(session => session.entries.filter(entry => entry.status !== 'skipped'));
  return {
    workouts: recent.length,
    sets: done.length,
    reps: done.reduce((sum, entry) => sum + (entry.actualReps ?? 0), 0),
    seconds: recent.reduce((sum, session) => sum + session.totalSecondsElapsed, 0),
  };
}

export function lastWeek(sessions: WorkoutSession[], now = Date.now()): TrainingTotals {
  return totalsSince(sessions, now - WEEK_MS);
}

function describeSet({ actualReps, weight, weightUnit }: SessionPeriodEntry): string {
  if (actualReps === undefined) return '';
  return weight ? `${actualReps} @ ${weight} ${weightUnit}` : String(actualReps);
}

/** Joins equal sets in a row: 10, 10, 10, 8, 8 becomes "3×10, 2×8". */
export function describeSets(entries: SessionPeriodEntry[]): string {
  const runs: Array<{ text: string; count: number }> = [];
  for (const entry of entries) {
    if (entry.status === 'skipped') continue;
    const text = describeSet(entry);
    const last = runs.at(-1);
    if (last?.text === text) last.count++;
    else runs.push({ text, count: 1 });
  }
  return runs
    .map(({ text, count }) => (text ? `${count}×${text}` : `${count} ${count === 1 ? 'set' : 'sets'}`))
    .join(', ');
}

function inPounds(weight: number, unit: 'lb' | 'kg'): number {
  return unit === 'kg' ? weight * KG_TO_LB : weight;
}

/** Groups every logged set by exercise, most recently trained first. */
export function statsByExercise(sessions: WorkoutSession[]): ExerciseStats[] {
  const byKey = new Map<string, ExerciseStats>();
  const newestFirst = [...sessions].sort((a, b) => b.completedAt - a.completedAt);

  for (const session of newestFirst) {
    const entriesByKey = new Map<string, SessionPeriodEntry[]>();
    for (const entry of session.entries) {
      if (entry.status === 'skipped') continue;
      const key = getExerciseKey(entry.periodName, entry.exerciseSlug);
      if (!byKey.has(key)) {
        const name = getExerciseBySlug(key)?.displayName ?? entry.periodName;
        byKey.set(key, { key, name, sets: 0, reps: 0, bestReps: 0, heaviest: null, days: [] });
      }
      entriesByKey.set(key, [...(entriesByKey.get(key) ?? []), entry]);
    }

    for (const [key, entries] of entriesByKey) {
      const stats = byKey.get(key)!;
      const reps = entries.reduce((sum, entry) => sum + (entry.actualReps ?? 0), 0);
      stats.sets += entries.length;
      stats.reps += reps;
      for (const { actualReps = 0, weight, weightUnit } of entries) {
        stats.bestReps = Math.max(stats.bestReps, actualReps);
        const best = stats.heaviest;
        if (weight && (!best || inPounds(weight, weightUnit) > inPounds(best.weight, best.unit))) {
          stats.heaviest = { weight, unit: weightUnit };
        }
      }
      stats.days.push({
        completedAt: session.completedAt,
        sets: entries.length,
        reps,
        breakdown: describeSets(entries),
      });
    }
  }
  return [...byKey.values()];
}
