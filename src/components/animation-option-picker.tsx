'use client';

import { Bug, Check, Loader2, Plus, X } from 'lucide-react';
import { useState } from 'react';
import type { AnimationOption } from '@/app/api/ai/exercise-animations/route';
import { ExerciseLoopSvg } from '@/components/exercise-guide-card';
import { GenerationDebugModal } from '@/components/generation-debug-modal';
import { useAuth } from '@/core/auth-provider';
import type { ExerciseGuide } from '@/data/exercises';
import { isAdminEmail } from '@/lib/admin-auth';
import type { FkAnimationSpec } from '@/lib/fk-engine';
import type { GenerationDebugBatch } from '@/lib/generation-debug';

interface AnimationOptionPickerProps {
  animStyle: ExerciseGuide['animStyle'];
  options: AnimationOption[];
  selectedFk?: FkAnimationSpec;
  selectedMarkup?: string;
  selectedFrames?: string[];
  loading: boolean;
  onSelect: (option: AnimationOption) => void;
  onDismiss: (optionId: string) => void;
  onGenerateMore: () => void;
  debugBatches?: GenerationDebugBatch[];
}

export function AnimationOptionPicker({
  animStyle,
  options,
  selectedFk,
  selectedMarkup,
  selectedFrames,
  loading,
  onSelect,
  onDismiss,
  onGenerateMore,
  debugBatches,
}: AnimationOptionPickerProps) {
  const { user } = useAuth();
  const [showDebug, setShowDebug] = useState(false);

  const isAdmin = isAdminEmail(user?.email);
  const hasDebug = Boolean(isAdmin && debugBatches && debugBatches.length > 0);

  if (options.length === 0 && !hasDebug) return null;

  const selectedFkKey = selectedFk ? JSON.stringify(selectedFk) : '';
  const selectedFramesKey = selectedFrames?.join('||') ?? '';

  return (
    <div
      className="space-y-2 p-2.5"
      style={{
        backgroundColor: 'var(--skin-surface)',
        color: 'var(--skin-ink)',
        border: '1.5px solid var(--skin-border)',
        borderRadius: 'var(--skin-radius)',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[10px] font-extrabold tracking-wider uppercase opacity-80">
          Pick an animation ({options.length})
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {hasDebug && (
            <button
              type="button"
              onClick={() => setShowDebug(true)}
              className="inline-flex cursor-pointer items-center gap-1 px-2 py-1 text-[10px] font-extrabold uppercase"
              style={{
                backgroundColor: 'var(--skin-bg)',
                color: 'var(--skin-ink)',
                border: '1px solid var(--skin-border)',
                borderRadius: 'var(--skin-radius)',
              }}
            >
              <Bug className="h-3 w-3" />
              <span>Debug Generation</span>
            </button>
          )}
          <button
            type="button"
            disabled={loading}
            onClick={onGenerateMore}
            className="inline-flex cursor-pointer items-center gap-1 px-2 py-1 text-[10px] font-extrabold uppercase disabled:opacity-50"
            style={{
              backgroundColor: 'var(--skin-bg)',
              color: 'var(--skin-ink)',
              border: '1px solid var(--skin-border)',
              borderRadius: 'var(--skin-radius)',
            }}
          >
            {loading ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Plus className="h-3 w-3" />
            )}
            <span>{loading ? 'Adding…' : '3 More Options'}</span>
          </button>
        </div>
      </div>

      {/* Scrollable multi-row grid (shows ~1.3 rows, scrolls smoothly when > 3 options) */}
      {options.length > 0 && (
        <div className="grid max-h-44 grid-cols-3 gap-2 overflow-y-auto pr-1">
          {options.map(opt => {
            const isSelected = Boolean(
              (opt.fkAnimation && selectedFkKey && JSON.stringify(opt.fkAnimation) === selectedFkKey) ||
                (opt.svgMarkup && selectedMarkup && opt.svgMarkup === selectedMarkup) ||
                (opt.svgFrames?.length && selectedFramesKey === opt.svgFrames.join('||'))
            );
            return (
              <div
                key={opt.id}
                className="relative flex flex-col items-center gap-1.5 p-2 text-center transition"
                style={{
                  backgroundColor: 'var(--skin-bg)',
                  border: isSelected
                    ? '2px solid var(--skin-accent)'
                    : '1.5px solid var(--skin-border)',
                  borderRadius: 'var(--skin-radius)',
                }}
              >
                {/* Dismiss bad animation button */}
                <button
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    onDismiss(opt.id);
                  }}
                  aria-label={`Dismiss ${opt.label}`}
                  title="Dismiss animation"
                  className="absolute left-1 top-1 z-10 grid h-5 w-5 cursor-pointer place-items-center rounded-full bg-black/70 text-white hover:bg-red-600"
                >
                  <X className="h-3 w-3" />
                </button>

                {isSelected && (
                  <span
                    className="absolute right-1 top-1 z-10 grid h-4 w-4 place-items-center rounded-full"
                    style={{
                      backgroundColor: 'var(--skin-accent)',
                      color: 'var(--skin-accent-ink)',
                    }}
                  >
                    <Check className="h-2.5 w-2.5 stroke-[3]" />
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => onSelect(opt)}
                  className="flex w-full cursor-pointer flex-col items-center gap-1.5"
                >
                  <ExerciseLoopSvg
                    style={animStyle}
                    fkAnimation={opt.fkAnimation}
                    svgMarkup={opt.svgMarkup}
                    svgFrames={opt.svgFrames}
                    size={84}
                  />
                  <span className="line-clamp-1 text-[10px] font-bold leading-tight">
                    {opt.label}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {showDebug && debugBatches && (
        <GenerationDebugModal batches={debugBatches} onClose={() => setShowDebug(false)} />
      )}
    </div>
  );
}
