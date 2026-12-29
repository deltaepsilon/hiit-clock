'use client';

import { ChevronDown } from 'lucide-react';
import type { ExerciseStats } from '@/core/session-stats';

const DAYS_SHOWN = 12;

function summarize({ sets, reps, bestReps, heaviest }: ExerciseStats): string {
  return [
    `${sets} ${sets === 1 ? 'set' : 'sets'}`,
    reps > 0 && `${reps} reps`,
    bestReps > 0 && `best set ${bestReps}`,
    heaviest && `heaviest ${heaviest.weight} ${heaviest.unit}`,
  ]
    .filter(Boolean)
    .join(' · ');
}

export function ExerciseProgress({ stats }: { stats: ExerciseStats[] }) {
  return (
    <div className="space-y-2.5">
      {stats.map(exercise => {
        const days = exercise.days.slice(0, DAYS_SHOWN);
        const usesReps = exercise.reps > 0;
        const amount = (day: ExerciseStats['days'][number]) => (usesReps ? day.reps : day.sets);
        const most = Math.max(...days.map(amount), 1);
        return (
          <details
            key={exercise.key}
            className="group p-3.5"
            style={{
              backgroundColor: 'var(--skin-surface)',
              border: '1.5px solid var(--skin-border)',
              borderRadius: 'var(--skin-radius)',
            }}
          >
            <summary className="flex cursor-pointer list-none items-center gap-2">
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-extrabold">{exercise.name}</div>
                <div className="text-xs opacity-75">{summarize(exercise)}</div>
              </div>
              <ChevronDown className="h-4 w-4 shrink-0 opacity-70 transition-transform group-open:rotate-180" />
            </summary>
            <ul className="mt-3 space-y-2.5 text-xs">
              {days.map((day, i) => (
                <li key={`${day.completedAt}-${i}`} className="space-y-1">
                  <div className="flex justify-between gap-3">
                    <span className="font-bold">{new Date(day.completedAt).toLocaleDateString()}</span>
                    <span className="text-right opacity-85">{day.breakdown}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div
                      className="h-2"
                      style={{
                        width: `${(amount(day) / most) * 75}%`,
                        minWidth: 2,
                        backgroundColor: 'var(--skin-accent)',
                        borderRadius: 'var(--skin-radius)',
                      }}
                    />
                    <span className="font-mono text-[11px]">
                      {amount(day)} {usesReps ? 'reps' : 'sets'}
                    </span>
                  </div>
                </li>
              ))}
              {exercise.days.length > DAYS_SHOWN && (
                <li className="opacity-70">Showing the last {DAYS_SHOWN} workouts.</li>
              )}
            </ul>
          </details>
        );
      })}
    </div>
  );
}
