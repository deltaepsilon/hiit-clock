'use client';

import { Loader2, Sparkles } from 'lucide-react';
import { ExerciseGuideCard } from '@/components/exercise-guide-card';
import type { CyclePeriod, Timer } from '@/core/types';
import type { ExerciseGuide } from '@/data/exercises';

interface PlayerHowToPanelProps {
  timer: Timer;
  activePeriod: CyclePeriod | null;
  guide: ExerciseGuide | null;
  aiLoading: boolean;
  aiError: string | null;
  onGenerateAi: () => void;
}

export function PlayerHowToPanel({
  timer,
  activePeriod,
  guide,
  aiLoading,
  aiError,
  onGenerateAi,
}: PlayerHowToPanelProps) {
  const activeImage = activePeriod?.file?.downloadURL || timer.file?.downloadURL;
  const userNotes = timer.description?.trim();
  const periodName = activePeriod?.name?.trim() || timer.name;
  const hasAnything = Boolean(activeImage || userNotes || guide);

  return (
    <div
      className="flex max-h-full w-full max-w-md flex-col gap-3 overflow-y-auto px-2 py-2 text-left"
      onClick={e => e.stopPropagation()}
    >
      {activeImage && (
        <div className="flex justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={activeImage}
            alt={periodName}
            className="max-h-40 rounded object-contain"
          />
        </div>
      )}

      {userNotes && (
        <div
          className="rounded p-3 text-xs leading-relaxed"
          style={{
            backgroundColor: 'var(--skin-surface)',
            color: 'var(--skin-ink)',
            border: '1.5px solid var(--skin-border)',
            borderRadius: 'var(--skin-radius)',
          }}
        >
          <div className="mb-1 text-[10px] font-extrabold tracking-wider uppercase opacity-70">
            Timer Notes
          </div>
          <p>{userNotes}</p>
        </div>
      )}

      {guide && <ExerciseGuideCard exercise={guide} />}

      {!hasAnything && (
        <div
          className="flex flex-col items-center gap-3 p-4 text-center"
          style={{
            backgroundColor: 'var(--skin-surface)',
            color: 'var(--skin-ink)',
            border: '1.5px solid var(--skin-border)',
            borderRadius: 'var(--skin-radius)',
          }}
        >
          <div className="space-y-1">
            <div className="text-xs font-extrabold uppercase">
              No How-To for &ldquo;{periodName}&rdquo; yet
            </div>
            <p className="text-[11px] leading-snug" style={{ color: 'var(--skin-ink-muted)' }}>
              Generate AI form cues and a looping movement illustration for this interval.
            </p>
          </div>
          <button
            type="button"
            disabled={aiLoading}
            onClick={onGenerateAi}
            className="inline-flex cursor-pointer items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold uppercase shadow disabled:opacity-50"
            style={{
              backgroundColor: 'var(--skin-accent)',
              color: 'var(--skin-accent-ink)',
              border: '1.5px solid var(--skin-border)',
              borderRadius: 'var(--skin-radius)',
            }}
          >
            {aiLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>{aiLoading ? 'Generating…' : 'Generate AI Notes & Animation'}</span>
          </button>
          {aiError && <p className="text-[11px] font-semibold text-red-500">{aiError}</p>}
        </div>
      )}

      {hasAnything && !guide && activePeriod?.type === 'work' && (
        <div className="flex flex-col items-center gap-1.5">
          <button
            type="button"
            disabled={aiLoading}
            onClick={onGenerateAi}
            className="inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold uppercase disabled:opacity-50"
            style={{
              backgroundColor: 'var(--skin-surface)',
              color: 'var(--skin-ink)',
              border: '1.5px solid var(--skin-border)',
              borderRadius: 'var(--skin-radius)',
            }}
          >
            {aiLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>{aiLoading ? 'Generating…' : 'Add AI Form Cues & Animation'}</span>
          </button>
          {aiError && <p className="text-[11px] font-semibold text-red-500">{aiError}</p>}
        </div>
      )}
    </div>
  );
}
