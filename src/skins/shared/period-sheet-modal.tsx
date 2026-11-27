'use client';

import { useEffect, useState } from 'react';
import { Sparkles, Trash2, Upload, X } from 'lucide-react';
import { ExerciseGuideCard } from '@/components/exercise-guide-card';
import { getExerciseBySlug, lookupCachedExercise, type ExerciseGuide } from '@/data/exercises';
import type { Period, PeriodType } from '@/core/types';

interface PeriodSheetModalProps {
  period: Period | null;
  isGuest: boolean;
  onSave: (updated: Period) => void;
  onClose: () => void;
  onUploadImage: (periodId: string, file: File) => void;
  onRemoveImage: (periodId: string) => void;
}

export function PeriodSheetModal({
  period,
  isGuest,
  onSave,
  onClose,
  onUploadImage,
  onRemoveImage,
}: PeriodSheetModalProps) {
  const [name, setName] = useState('');
  const [type, setType] = useState<PeriodType>('work');
  const [minutes, setMinutes] = useState(0);
  const [seconds, setSeconds] = useState(20);
  const [targetReps, setTargetReps] = useState<string>('');
  const [exerciseSlug, setExerciseSlug] = useState<string | undefined>(undefined);
  const [suggestedExercise, setSuggestedExercise] = useState<ExerciseGuide | null>(null);

  useEffect(() => {
    if (!period) return;
    setName(period.name);
    setType(period.type);
    setMinutes(Math.floor(period.totalSeconds / 60));
    setSeconds(period.totalSeconds % 60);
    setTargetReps(period.targetReps ? String(period.targetReps) : '');
    setExerciseSlug(period.exerciseSlug);
  }, [period]);

  // Suggest canonical exercise guide + animation as user types period name
  useEffect(() => {
    if (!period || type !== 'work' || !name.trim()) {
      setSuggestedExercise(null);
      return;
    }
    const localMatch = lookupCachedExercise(name);
    if (localMatch) {
      setSuggestedExercise(localMatch);
      return;
    }
    setSuggestedExercise(null);
  }, [period, name, type]);

  if (!period) return null;

  const totalSeconds = Math.max(1, minutes * 60 + seconds);
  const previewSrc = period.file?.dataUrl || period.file?.downloadURL;
  const attachedGuide = getExerciseBySlug(exerciseSlug);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-black/60 p-3 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label="Edit period"
    >
      <div
        className="w-full max-w-md space-y-4 p-5"
        style={{
          backgroundColor: 'var(--skin-surface)',
          color: 'var(--skin-ink)',
          border: '2px solid var(--skin-border)',
          borderRadius: 'var(--skin-radius)',
          boxShadow: 'var(--skin-shadow)',
        }}
      >
        <div className="flex items-center justify-between">
          <h2
            className="text-xl font-bold uppercase"
            style={{ fontFamily: 'var(--skin-font-display)' }}
          >
            Edit Period
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="cursor-pointer p-1.5"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3">
          <label className="block space-y-1 text-xs font-semibold uppercase">
            <span>Name</span>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder={type === 'rest' ? 'Rest' : 'e.g. Back Squat, Slingshot Clockwise'}
              className="w-full px-3 py-2 text-sm"
              style={{
                backgroundColor: 'var(--skin-bg)',
                color: 'var(--skin-ink)',
                border: '1.5px solid var(--skin-border)',
                borderRadius: 'var(--skin-radius)',
              }}
            />
          </label>

          {/* Opt-in Exercise Guide & Animation suggestion chip */}
          {suggestedExercise && exerciseSlug !== suggestedExercise.slug && (
            <button
              type="button"
              onClick={() => setExerciseSlug(suggestedExercise.slug)}
              className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-xs font-bold"
              style={{
                backgroundColor: 'var(--skin-bg)',
                border: '1.5px dashed var(--skin-accent)',
                borderRadius: 'var(--skin-radius)',
              }}
            >
              <Sparkles className="h-4 w-4 shrink-0" style={{ color: 'var(--skin-accent)' }} />
              <span>
                Attach &ldquo;{suggestedExercise.displayName}&rdquo; movement guide &amp; animation?
              </span>
            </button>
          )}

          {attachedGuide && (
            <div className="space-y-1.5">
              <ExerciseGuideCard exercise={attachedGuide} compact />
              <button
                type="button"
                onClick={() => setExerciseSlug(undefined)}
                className="cursor-pointer text-[11px] underline opacity-75"
              >
                Remove movement guide
              </button>
            </div>
          )}

          <div className="space-y-1 text-xs font-semibold uppercase">
            <span>Type</span>
            <div className="grid grid-cols-3 gap-2">
              {(['work', 'rest', 'prepare'] as PeriodType[]).map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className="cursor-pointer py-2 text-xs font-bold uppercase"
                  style={{
                    backgroundColor: type === t ? 'var(--skin-accent)' : 'var(--skin-bg)',
                    color: type === t ? 'var(--skin-accent-ink)' : 'var(--skin-ink)',
                    border: '1.5px solid var(--skin-border)',
                    borderRadius: 'var(--skin-radius)',
                  }}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <label className="block space-y-1 text-xs font-semibold uppercase">
              <span>Min</span>
              <input
                type="number"
                min={0}
                max={180}
                value={minutes}
                onChange={e => setMinutes(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 text-sm"
                style={{
                  backgroundColor: 'var(--skin-bg)',
                  color: 'var(--skin-ink)',
                  border: '1.5px solid var(--skin-border)',
                  borderRadius: 'var(--skin-radius)',
                  fontFamily: 'var(--skin-font-mono)',
                }}
              />
            </label>
            <label className="block space-y-1 text-xs font-semibold uppercase">
              <span>Sec</span>
              <input
                type="number"
                min={0}
                max={59}
                value={seconds}
                onChange={e => setSeconds(Math.max(0, Math.min(59, Number(e.target.value) || 0)))}
                className="w-full px-3 py-2 text-sm"
                style={{
                  backgroundColor: 'var(--skin-bg)',
                  color: 'var(--skin-ink)',
                  border: '1.5px solid var(--skin-border)',
                  borderRadius: 'var(--skin-radius)',
                  fontFamily: 'var(--skin-font-mono)',
                }}
              />
            </label>
            <label className="block space-y-1 text-xs font-semibold uppercase">
              <span>Target Reps</span>
              <input
                type="number"
                min={0}
                value={targetReps}
                onChange={e => setTargetReps(e.target.value)}
                placeholder="Opt."
                className="w-full px-3 py-2 text-sm"
                style={{
                  backgroundColor: 'var(--skin-bg)',
                  color: 'var(--skin-ink)',
                  border: '1.5px solid var(--skin-border)',
                  borderRadius: 'var(--skin-radius)',
                  fontFamily: 'var(--skin-font-mono)',
                }}
              />
            </label>
          </div>

          <div className="space-y-1.5 text-xs font-semibold uppercase">
            <span>Period Image (Optional)</span>
            {isGuest ? (
              <p className="text-xs normal-case" style={{ color: 'var(--skin-ink-muted)' }}>
                Sign in with Google or email link to upload per-period images.
              </p>
            ) : previewSrc ? (
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewSrc}
                  alt="Period preview"
                  className="h-16 w-16 rounded object-cover"
                />
                <button
                  type="button"
                  onClick={() => onRemoveImage(period.id)}
                  className="inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
                  style={{
                    border: '1.5px solid var(--skin-border)',
                    borderRadius: 'var(--skin-radius)',
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remove
                </button>
              </div>
            ) : (
              <label
                className="flex cursor-pointer items-center justify-center gap-2 border-dashed py-3 text-xs font-semibold"
                style={{
                  border: '1.5px dashed var(--skin-border)',
                  borderRadius: 'var(--skin-radius)',
                }}
              >
                <Upload className="h-4 w-4" />
                <span>Upload Image (WebP)</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={e => {
                    const f = e.target.files?.[0];
                    if (f) onUploadImage(period.id, f);
                  }}
                />
              </label>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer px-4 py-2 text-xs font-bold uppercase"
            style={{
              border: '1.5px solid var(--skin-border)',
              borderRadius: 'var(--skin-radius)',
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() =>
              onSave({
                ...period,
                name: name.trim() || (type === 'rest' ? 'Rest' : type === 'prepare' ? 'Prepare' : 'Work'),
                type,
                totalSeconds,
                targetReps: targetReps ? Number(targetReps) : undefined,
                exerciseSlug,
              })
            }
            className="cursor-pointer px-4 py-2 text-xs font-bold uppercase"
            style={{
              backgroundColor: 'var(--skin-accent)',
              color: 'var(--skin-accent-ink)',
              border: '1.5px solid var(--skin-border)',
              borderRadius: 'var(--skin-radius)',
            }}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
