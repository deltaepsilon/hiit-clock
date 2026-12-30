'use client';

import { Box, Check, Film, Loader2, PersonStanding, RefreshCw, Save, Sparkles } from 'lucide-react';
import type { AnimationOption } from '@/app/api/ai/exercise-animations/route';
import { AnimationOptionPicker } from '@/components/animation-option-picker';
import { ExerciseGuideCard } from '@/components/exercise-guide-card';
import { hasExercise } from '@/core/period-exercise';
import { formatTimeMMSS } from '@/core/timer-math';
import type { CyclePeriod, Timer } from '@/core/types';
import type { ExerciseGuide } from '@/data/exercises';
import type { ExerciseModelMatch, ExerciseVisual } from '@/lib/exercise-model-match';
import type { GenerationDebugBatch } from '@/lib/generation-debug';

export type GuideStatus = 'none' | 'suggested' | 'draft' | 'saved';

interface PlayerHowToPanelProps {
  timer: Timer;
  activePeriod: CyclePeriod | null;
  periodSecondsRemaining: number;
  periodProgress: number;
  isComplete: boolean;
  guide: ExerciseGuide | null;
  guideStatus: GuideStatus;
  isLookingUp: boolean;
  modelMatch: ExerciseModelMatch | null;
  visual: ExerciseVisual;
  onChooseVisual: (visual: ExerciseVisual) => void;
  aiLoading: boolean;
  savingToLibrary: boolean;
  aiError: string | null;
  animOptions: AnimationOption[];
  debugBatches?: GenerationDebugBatch[];
  animLoading: boolean;
  promptHint: string;
  onPromptHintChange: (value: string) => void;
  onAcceptSuggestion: () => void;
  onGenerateAi: (forceRegenerate?: boolean) => void;
  onSaveToLibrary: () => void;
  onGenerateAnimations: () => void;
  onSelectAnimation: (option: AnimationOption) => void;
  onDismissAnimation: (optionId: string) => void;
}

function ExerciseVisualSwitch({
  match,
  visual,
  onChoose,
}: {
  match: ExerciseModelMatch;
  visual: ExerciseVisual;
  onChoose: (visual: ExerciseVisual) => void;
}) {
  const showsModel = visual === 'model';
  const Icon = showsModel ? PersonStanding : Box;
  let description = showsModel ? '3D animation' : 'Stick figure';
  if (showsModel && !match.isExact) description = `Closest 3D match: ${match.displayName}`;

  return (
    <div
      className="flex items-center justify-between gap-2 px-3 py-2 text-[11px]"
      style={{
        backgroundColor: 'var(--skin-surface)',
        color: 'var(--skin-ink)',
        border: '1.5px solid var(--skin-border)',
        borderRadius: 'var(--skin-radius)',
      }}
    >
      <span className="font-bold">{description}</span>
      <button
        type="button"
        onClick={() => onChoose(showsModel ? 'stick' : 'model')}
        className="inline-flex shrink-0 cursor-pointer items-center gap-1 px-2.5 py-2 text-[10px] font-extrabold uppercase"
        style={{
          backgroundColor: 'var(--skin-bg)',
          color: 'var(--skin-ink)',
          border: '1px solid var(--skin-border)',
          borderRadius: 'var(--skin-radius)',
        }}
      >
        <Icon className="h-3 w-3" />
        {showsModel ? 'Use stick figure' : `Show 3D ${match.displayName}`}
      </button>
    </div>
  );
}

export function PlayerHowToPanel({
  timer,
  activePeriod,
  periodSecondsRemaining,
  periodProgress,
  isComplete,
  guide,
  guideStatus,
  isLookingUp,
  modelMatch,
  visual,
  onChooseVisual,
  aiLoading,
  savingToLibrary,
  aiError,
  animOptions,
  debugBatches,
  animLoading,
  promptHint,
  onPromptHintChange,
  onAcceptSuggestion,
  onGenerateAi,
  onSaveToLibrary,
  onGenerateAnimations,
  onSelectAnimation,
  onDismissAnimation,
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
      {/* Live Countdown Header above the How-To Box */}
      <div
        className="shrink-0 overflow-hidden"
        style={{
          backgroundColor: 'var(--skin-surface)',
          color: 'var(--skin-ink)',
          border: '1.5px solid var(--skin-border)',
          borderRadius: 'var(--skin-radius)',
        }}
      >
        <div className="flex items-baseline justify-between gap-3 px-3 py-2">
          <div className="min-w-0">
            <div className="truncate text-sm font-extrabold uppercase">
              {isComplete ? 'Complete!' : periodName}
            </div>
            <div className="text-[10px] font-bold uppercase opacity-65">
              {activePeriod?.type || 'ready'}
            </div>
          </div>
          <div
            className="shrink-0 font-mono text-3xl leading-none font-black tracking-tight"
            style={{ color: 'var(--skin-accent)' }}
          >
            {formatTimeMMSS(periodSecondsRemaining)}
          </div>
        </div>
        <div className="h-1.5 w-full bg-black/15">
          <div
            className="h-full transition-[width] duration-100"
            style={{
              width: `${periodProgress * 100}%`,
              backgroundColor: 'var(--skin-accent)',
            }}
          />
        </div>
      </div>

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
          {modelMatch && (
            <ExerciseVisualSwitch match={modelMatch} visual={visual} onChoose={onChooseVisual} />
          )}
          {guideStatus === 'suggested' && !modelMatch && (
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
                  Regenerate All
                </button>
              </div>
            </div>
          )}

          <ExerciseGuideCard
            exercise={guide}
            model={visual === 'model' ? modelMatch?.model : null}
            modelName={modelMatch?.displayName}
          />

          {/* Optional extra description to steer AI notes/animation */}
          <input
            type="text"
            value={promptHint}
            onChange={e => onPromptHintChange(e.target.value)}
            placeholder='Optional prompt hint (e.g. "pass kettlebell around waist")'
            className="w-full px-2.5 py-1.5 text-[11px] outline-none"
            style={{
              backgroundColor: 'var(--skin-bg)',
              color: 'var(--skin-ink)',
              border: '1px solid var(--skin-border)',
              borderRadius: 'var(--skin-radius)',
            }}
          />

          {/* Separate controls: regenerate animation (3 options) vs. regenerate notes vs. save */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={animLoading || aiLoading}
                onClick={onGenerateAnimations}
                className="inline-flex cursor-pointer items-center gap-1 px-2.5 py-1.5 text-[10px] font-bold uppercase disabled:opacity-50"
                style={{
                  backgroundColor: 'var(--skin-surface)',
                  color: 'var(--skin-ink)',
                  border: '1.5px solid var(--skin-border)',
                  borderRadius: 'var(--skin-radius)',
                }}
              >
                {animLoading ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Film className="h-3 w-3" />
                )}
                <span>
                  {animOptions.length > 0 ? '+3 Animations' : '3 Animation Options'}
                </span>
              </button>
              <button
                type="button"
                disabled={aiLoading || savingToLibrary}
                onClick={() => onGenerateAi(true)}
                className="inline-flex cursor-pointer items-center gap-1 px-2.5 py-1.5 text-[10px] font-bold uppercase disabled:opacity-50"
                style={{
                  backgroundColor: 'var(--skin-surface)',
                  color: 'var(--skin-ink)',
                  border: '1.5px solid var(--skin-border)',
                  borderRadius: 'var(--skin-radius)',
                }}
              >
                {aiLoading ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <RefreshCw className="h-3 w-3" />
                )}
                <span>Regen Notes</span>
              </button>
            </div>

            {guideStatus === 'draft' && (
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
            )}
          </div>

          <AnimationOptionPicker
            animStyle={guide.animStyle}
            options={animOptions}
            selectedFk={guide.fkAnimation}
            selectedMarkup={guide.svgMarkup}
            selectedFrames={guide.svgFrames}
            loading={animLoading}
            onSelect={onSelectAnimation}
            onDismiss={onDismissAnimation}
            onGenerateMore={onGenerateAnimations}
            debugBatches={debugBatches}
          />
        </div>
      )}

      {isLookingUp && (
        <p className="flex items-center justify-center gap-2 p-4 text-xs font-bold" role="status">
          <Loader2 className="h-4 w-4 animate-spin" /> Looking up {periodName}…
        </p>
      )}

      {!hasAnything && !isLookingUp && (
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
          <input
            type="text"
            value={promptHint}
            onChange={e => onPromptHintChange(e.target.value)}
            placeholder='Optional description (e.g. "standing, circle kettlebell around hips")'
            className="w-full px-2.5 py-1.5 text-[11px] outline-none"
            style={{
              backgroundColor: 'var(--skin-bg)',
              color: 'var(--skin-ink)',
              border: '1px solid var(--skin-border)',
              borderRadius: 'var(--skin-radius)',
            }}
          />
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

      {hasAnything && !guide && !isLookingUp && activePeriod && hasExercise(activePeriod) && (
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
