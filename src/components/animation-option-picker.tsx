'use client';

import { Check, Loader2, Plus } from 'lucide-react';
import type { AnimationOption } from '@/app/api/ai/exercise-animations/route';
import { ExerciseLoopSvg } from '@/components/exercise-guide-card';
import type { ExerciseGuide } from '@/data/exercises';

interface AnimationOptionPickerProps {
  animStyle: ExerciseGuide['animStyle'];
  options: AnimationOption[];
  selectedFrames?: string[];
  loading: boolean;
  onSelect: (option: AnimationOption) => void;
  onGenerateMore: () => void;
}

export function AnimationOptionPicker({
  animStyle,
  options,
  selectedFrames,
  loading,
  onSelect,
  onGenerateMore,
}: AnimationOptionPickerProps) {
  if (options.length === 0) return null;

  const selectedKey = selectedFrames?.join('||') ?? '';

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
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-extrabold tracking-wider uppercase opacity-80">
          Pick an animation ({options.length})
        </span>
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

      <div className="grid grid-cols-3 gap-2">
        {options.map(opt => {
          const isSelected = selectedKey === opt.svgFrames.join('||');
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onSelect(opt)}
              className="relative flex cursor-pointer flex-col items-center gap-1.5 p-2 text-center transition"
              style={{
                backgroundColor: 'var(--skin-bg)',
                border: isSelected
                  ? '2px solid var(--skin-accent)'
                  : '1.5px solid var(--skin-border)',
                borderRadius: 'var(--skin-radius)',
              }}
            >
              {isSelected && (
                <span
                  className="absolute right-1 top-1 grid h-4 w-4 place-items-center rounded-full"
                  style={{
                    backgroundColor: 'var(--skin-accent)',
                    color: 'var(--skin-accent-ink)',
                  }}
                >
                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                </span>
              )}
              <ExerciseLoopSvg style={animStyle} svgFrames={opt.svgFrames} size={64} />
              <span className="line-clamp-1 text-[10px] font-bold leading-tight">
                {opt.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
