'use client';

import { Check, Loader2, RefreshCw, Save, Sparkles } from 'lucide-react';
import { ExerciseGuideCard } from '@/components/exercise-guide-card';
import type { CyclePeriod, Timer } from '@/core/types';
import type { ExerciseGuide } from '@/data/exercises';

export type GuideStatus = 'none' | 'suggested' | 'draft' | 'saved';

interface PlayerHowToPanelProps {
  timer: Timer;
  activePeriod: CyclePeriod | null;
  guide: ExerciseGuide | null;
  guideStatus: GuideStatus;
  aiLoading: boolean;
  savingToLibrary: boolean;
  aiError: string | null;
  onAcceptSuggestion: () => void;
  onGenerateAi: (forceRegenerate?: boolean) => void;
  onSaveToLibrary: () => void;
}

export function PlayerHowToPanel({
  timer,
  activePeriod,
  guide,
  guideStatus,
  aiLoading,
  savingToLibrary,
  aiError,
  onAcceptSuggestion,
  onGenerateAi,
  onSaveToLibrary,
}: PlayerHowToPanelProps) {
  const activeImage = activePeriod?.file?.downloadURL || timer.file?.downloadURL;
  const userNotes = timer.description?.trim();
  const periodName = activePeriod?.name?.trim() || timer.name;
  const hasAnything = Boolean(activeImage || userNotes || guide);

  return (
    <div
      className="flex max-h-full w-full max-w-md flex-col gap-2.5 overflow-y-auto px-2 py-2 text-left"
      onClick={e => e.stopPropagation()}
    >
      {activeImage && (
        <div className="flex justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={activeImage}
            alt={periodName}
            className="max-h-36 rounded object-contain"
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

      {guide && (
        <div className="space-y-2">
          {guideStatus === 'suggested' && (
            <div
              className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-[11px]"
              style={{
                backgroundColor: 'var(--skin-surface)',
                color: 'var(--skin-ink)',
                border: '1.5px dashed var(--skin-accent)',
                borderRadius: 'var(--skin-radius)',
              }}
            >
              <span className="font-bold">
                Reuse library guide for &ldquo;{guide.displayName}&rdquo;?
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onAcceptSuggestion}
                  className="inline-flex cursor-pointer items-center gap-1 px-2.5 py-1 text-[10px] font-extrabold uppercase"
                  style={{
                    backgroundColor: 'var(--skin-accent)',
                    color: 'var(--skin-accent-ink)',
                    borderRadius: 'var(--skin-radius)',
                  }}
                >
                  <Check className="h-3 w-3" /> Use This
                </button>
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={() => onGenerateAi(true)}
                  className="inline-flex cursor-pointer items-center gap-1 px-2.5 py-1 text-[10px] font-extrabold uppercase disabled:opacity-50"
                  style={{
                    backgroundColor: 'var(--skin-bg)',
                    color: 'var(--skin-ink)',
                    border: '1px solid var(--skin-border)',
                    borderRadius: 'var(--skin-radius)',
                  }}
                >
                  {aiLoading ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3 w-3" />
                  )}
                  Regenerate
                </button>
              </div>
            </div>
          )}

          <ExerciseGuideCard exercise={guide} />

          {guideStatus === 'draft' && (
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                disabled={aiLoading || savingToLibrary}
                onClick={() => onGenerateAi(true)}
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
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                <span>Regenerate</span>
              </button>
              <button
                type="button"
                disabled={aiLoading || savingToLibrary}
                onClick={onSaveToLibrary}
                className="inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-[11px] font-extrabold uppercase shadow disabled:opacity-50"
                style={{
                  backgroundColor: 'var(--skin-accent)',
                  color: 'var(--skin-accent-ink)',
                  border: '1.5px solid var(--skin-border)',
                  borderRadius: 'var(--skin-radius)',
                }}
              >
                {savingToLibrary ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                <span>{savingToLibrary ? 'Saving…' : 'Save to Library'}</span>
              </button>
            </div>
          )}

          {guideStatus === 'saved' && (
            <div className="flex justify-end">
              <button
                type="button"
                disabled={aiLoading}
                onClick={() => onGenerateAi(true)}
                className="inline-flex cursor-pointer items-center gap-1 text-[10px] font-bold uppercase underline opacity-75 hover:opacity-100 disabled:opacity-40"
              >
                {aiLoading ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <RefreshCw className="h-3 w-3" />
                )}
                <span>Regenerate variation</span>
              </button>
            </div>
          )}
        </div>
      )}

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
              Generate AI form notes and a multi-frame SVG animation, then save it to the shared
              exercise library.
            </p>
          </div>
          <button
            type="button"
            disabled={aiLoading}
            onClick={() => onGenerateAi(false)}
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
        </div>
      )}

      {hasAnything && !guide && activePeriod?.type === 'work' && (
        <div className="flex justify-center">
          <button
            type="button"
            disabled={aiLoading}
            onClick={() => onGenerateAi(false)}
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
            <span>{aiLoading ? 'Generating…' : 'Generate AI Notes & Animation'}</span>
          </button>
        </div>
      )}

      {aiError && <p className="text-center text-[11px] font-semibold text-red-500">{aiError}</p>}
    </div>
  );
}
