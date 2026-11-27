'use client';

import type { ExerciseGuide } from '@/data/exercises';

function ExerciseLoopSvg({ style }: { style: ExerciseGuide['animStyle'] }) {
  // Clean 2-pose CSS-animated vector figure showing the biomechanical range of motion
  const keyframe =
    style === 'squat' || style === 'lunge'
      ? 'animate-bounce'
      : style === 'push' || style === 'plank'
        ? 'animate-pulse'
        : 'animate-bounce';

  return (
    <div
      className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg"
      style={{
        backgroundColor: 'var(--skin-bg)',
        border: '1.5px solid var(--skin-border)',
      }}
      aria-hidden="true"
    >
      <svg
        width="56"
        height="56"
        viewBox="0 0 64 64"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={keyframe}
      >
        {style === 'plank' || style === 'push' ? (
          <>
            <circle cx="14" cy="36" r="5" />
            <path d="M19 38 L46 42 L56 48" />
            <path d="M22 40 L20 52 M46 42 L54 52" />
            <line x1="8" y1="54" x2="58" y2="54" strokeWidth="2" opacity="0.4" />
          </>
        ) : style === 'pull' ? (
          <>
            <line x1="12" y1="10" x2="52" y2="10" strokeWidth="3" />
            <circle cx="32" cy="24" r="5" />
            <path d="M20 10 L24 24 L32 30 L40 24 L44 10" />
            <path d="M32 30 L32 46 L26 56 M32 46 L38 56" />
          </>
        ) : style === 'hinge' ? (
          <>
            <circle cx="24" cy="20" r="5" />
            <path d="M26 25 L36 36 L30 54 M36 36 L44 54" />
            <path d="M28 28 L18 42" />
            <circle cx="16" cy="46" r="4" fill="var(--skin-accent)" stroke="none" />
          </>
        ) : style === 'curl' ? (
          <>
            <circle cx="32" cy="14" r="5" />
            <path d="M32 19 L32 38 L24 56 M32 38 L40 56" />
            <path d="M32 24 L22 32 L18 22 M32 24 L42 32 L46 22" />
            <circle cx="18" cy="20" r="3" fill="var(--skin-accent)" stroke="none" />
            <circle cx="46" cy="20" r="3" fill="var(--skin-accent)" stroke="none" />
          </>
        ) : (
          <>
            <circle cx="32" cy="14" r="5" />
            <path d="M32 19 L32 36 L22 46 L24 56 M32 36 L42 46 L40 56" />
            <path d="M20 26 L32 22 L44 26" />
          </>
        )}
      </svg>
    </div>
  );
}

export function ExerciseGuideCard({
  exercise,
  compact = false,
}: {
  exercise: ExerciseGuide;
  compact?: boolean;
}) {
  return (
    <div
      className="flex flex-col gap-3 p-3.5 text-left"
      style={{
        backgroundColor: 'var(--skin-surface)',
        color: 'var(--skin-ink)',
        border: '1.5px solid var(--skin-border)',
        borderRadius: 'var(--skin-radius)',
      }}
    >
      <div className="flex items-start gap-3">
        <ExerciseLoopSvg style={exercise.animStyle} />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-sm font-extrabold uppercase">{exercise.displayName}</span>
            <span
              className="rounded px-1.5 py-0.5 text-[10px] font-bold uppercase"
              style={{
                backgroundColor: 'var(--skin-accent)',
                color: 'var(--skin-accent-ink)',
              }}
            >
              {exercise.movementPattern}
            </span>
          </div>
          <p className="text-xs leading-snug" style={{ color: 'var(--skin-ink-muted)' }}>
            {exercise.shortCue}
          </p>
          <div className="flex flex-wrap gap-1 pt-0.5">
            {exercise.primaryMuscles.map(m => (
              <span
                key={m}
                className="rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase"
                style={{
                  backgroundColor: 'var(--skin-bg)',
                  border: '1px solid var(--skin-border)',
                }}
              >
                {m}
              </span>
            ))}
          </div>
        </div>
      </div>

      {!compact && exercise.steps.length > 0 && (
        <ol className="list-decimal space-y-1 pl-4 text-xs" style={{ color: 'var(--skin-ink-muted)' }}>
          {exercise.steps.map(step => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      )}
    </div>
  );
}
