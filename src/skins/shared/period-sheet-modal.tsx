'use client';

import { useEffect, useState } from 'react';
import { Check, Film, Loader2, RefreshCw, Save, Sparkles, Trash2, Upload, X } from 'lucide-react';
import type { AnimationOption } from '@/app/api/ai/exercise-animations/route';
import { AnimationOptionPicker } from '@/components/animation-option-picker';
import { ExerciseGuideCard } from '@/components/exercise-guide-card';
import { useAuth } from '@/core/auth-provider';
import { namesExercise, namesRest, typeForName } from '@/core/period-exercise';
import { getExerciseBySlug, lookupCachedExercise, type ExerciseGuide } from '@/data/exercises';
import type { Period, PeriodType } from '@/core/types';
import { isAdminEmail } from '@/lib/admin-auth';
import type { GenerationDebugBatch } from '@/lib/generation-debug';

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
  const { user } = useAuth();
  const [name, setName] = useState('');
  const [type, setType] = useState<PeriodType>('work');
  const [hasPickedType, setHasPickedType] = useState(false);
  const [minutes, setMinutes] = useState(0);
  const [seconds, setSeconds] = useState(20);
  const [targetReps, setTargetReps] = useState<string>('');
  const [exerciseSlug, setExerciseSlug] = useState<string | undefined>(undefined);
  const [attachedGuide, setAttachedGuide] = useState<ExerciseGuide | null>(null);
  const [suggestedExercise, setSuggestedExercise] = useState<ExerciseGuide | null>(null);
  const [aiDraft, setAiDraft] = useState<ExerciseGuide | null>(null);
  const [promptHint, setPromptHint] = useState('');
  const [animOptions, setAnimOptions] = useState<AnimationOption[]>([]);
  const [debugBatches, setDebugBatches] = useState<GenerationDebugBatch[]>([]);
  const [animLoading, setAnimLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [savingLibrary, setSavingLibrary] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    if (!period) return;
    setName(period.name);
    setType(period.type);
    // A type that doesn't follow from the name was chosen on purpose.
    setHasPickedType(typeForName(period.name, period.type, false) !== period.type);
    setMinutes(Math.floor(period.totalSeconds / 60));
    setSeconds(period.totalSeconds % 60);
    setTargetReps(period.targetReps ? String(period.targetReps) : '');
    setExerciseSlug(period.exerciseSlug);
    setAiDraft(null);
    setPromptHint('');
    setAnimOptions([]);
    setDebugBatches([]);
    setAiError(null);
  }, [period]);

  // Load attached guide from local catalog or shared Firestore library
  useEffect(() => {
    if (!exerciseSlug) {
      setAttachedGuide(null);
      return;
    }
    const local = getExerciseBySlug(exerciseSlug);
    if (local) {
      setAttachedGuide(local);
      return;
    }
    let cancelled = false;
    fetch(`/api/exercises?slug=${encodeURIComponent(exerciseSlug)}`)
      .then(r => (r.ok ? r.json() : null))
      .then((data: { exercise?: ExerciseGuide | null } | null) => {
        if (!cancelled) setAttachedGuide(data?.exercise ?? null);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [exerciseSlug]);

  // Search local catalog + shared Firestore library for similar exercises as user types
  useEffect(() => {
    if (!period || type !== 'work' || !name.trim()) {
      setSuggestedExercise(null);
      return;
    }
    const localMatch = lookupCachedExercise(name);
    if (localMatch) setSuggestedExercise(localMatch);

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/exercises?q=${encodeURIComponent(name.trim())}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as { bestMatch?: ExerciseGuide | null };
        setSuggestedExercise(data.bestMatch ?? localMatch ?? null);
      } catch {
        // Ignore abort / offline
      }
    }, 280);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [period, name, type]);

  if (!period) return null;

  const totalSeconds = Math.max(1, minutes * 60 + seconds);
  const previewSrc = period.file?.dataUrl || period.file?.downloadURL;

  function handleNameChange(next: string) {
    setName(next);
    setType(typeForName(next, type, hasPickedType));
  }

  function handlePickType(next: PeriodType) {
    setType(next);
    setHasPickedType(true);
    // An exercise can't be a rest, so choosing rest replaces it.
    if (next === 'rest' && !namesRest(name)) {
      if (namesExercise(name)) setName('Rest');
      setExerciseSlug(undefined);
    }
  }

  async function handleGenerateAi(forceRegenerate: boolean) {
    if (!name.trim() || aiLoading) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/classify-exercise', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          forceRegenerate,
          additionalPrompt: promptHint.trim() || undefined,
        }),
      });
      const data = (await res.json()) as {
        isExercise?: boolean;
        exercise?: ExerciseGuide;
        error?: string;
        note?: string;
      };
      if (!res.ok) {
        setAiError(data.error || 'Could not generate AI notes & animation.');
        return;
      }
      if (data.isExercise && data.exercise) {
        setAiDraft(data.exercise);
      } else {
        setAiError(data.note || `"${name.trim()}" doesn't look like a specific exercise.`);
      }
    } catch {
      setAiError('Network error while generating AI notes & animation.');
    } finally {
      setAiLoading(false);
    }
  }

  async function handleSaveDraftAndAttach() {
    if (!aiDraft || savingLibrary) return;
    setSavingLibrary(true);
    setAiError(null);
    try {
      const res = await fetch('/api/exercises', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ exercise: aiDraft }),
      });
      const data = (await res.json()) as { exercise?: ExerciseGuide; error?: string };
      if (!res.ok) {
        setAiError(data.error || 'Failed to save to exercise library.');
        return;
      }
      const saved = data.exercise ?? aiDraft;
      setExerciseSlug(saved.slug);
      setAttachedGuide(saved);
      setAiDraft(null);
      setAnimOptions([]);
    } catch {
      setAiError('Network error while saving to library.');
    } finally {
      setSavingLibrary(false);
    }
  }

  async function handleGenerateAnimations() {
    const active = aiDraft ?? attachedGuide ?? suggestedExercise;
    const targetName = (active?.displayName || name).trim();
    if (!targetName || animLoading) return;
    setAnimLoading(true);
    setAiError(null);
    try {
      const token = user && isAdminEmail(user.email) ? await user.getIdToken() : null;
      const res = await fetch('/api/ai/exercise-animations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          name: targetName,
          shortCue: active?.shortCue,
          steps: active?.steps,
          additionalPrompt: promptHint.trim() || undefined,
          existingCount: animOptions.length,
        }),
      });
      const data = (await res.json()) as {
        options?: AnimationOption[];
        debug?: GenerationDebugBatch;
        error?: string;
      };
      if (data.debug) {
        setDebugBatches(prev => [data.debug!, ...prev]);
      }
      if (!res.ok || !data.options?.length) {
        setAiError(data.error || 'Could not generate animation options.');
        return;
      }
      setAnimOptions(prev => [...prev, ...data.options!]);
    } catch {
      setAiError('Network error while generating animations.');
    } finally {
      setAnimLoading(false);
    }
  }

  function handleSelectAnimation(option: AnimationOption) {
    const base = aiDraft ?? attachedGuide ?? suggestedExercise;
    if (!base) return;
    setAiDraft({
      ...base,
      fkAnimation: option.fkAnimation,
      svgMarkup: option.svgMarkup,
      svgFrames: option.svgFrames,
    });
  }

  function handleDismissAnimation(optionId: string) {
    setAnimOptions(prev => prev.filter(o => o.id !== optionId));
  }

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
              onChange={e => handleNameChange(e.target.value)}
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

          {/* Optional extra description to guide AI notes & animation */}
          {type === 'work' && name.trim().length > 1 && (
            <input
              type="text"
              value={promptHint}
              onChange={e => setPromptHint(e.target.value)}
              placeholder='Optional AI description (e.g. "pass kettlebell around waist")'
              className="w-full px-3 py-1.5 text-xs"
              style={{
                backgroundColor: 'var(--skin-bg)',
                color: 'var(--skin-ink)',
                border: '1px solid var(--skin-border)',
                borderRadius: 'var(--skin-radius)',
              }}
            />
          )}

          {/* Reuse existing library guide OR generate fresh AI notes & multi-frame SVG */}
          {type === 'work' && !aiDraft && suggestedExercise && exerciseSlug !== suggestedExercise.slug && (
            <div
              className="space-y-2 p-2.5"
              style={{
                backgroundColor: 'var(--skin-bg)',
                border: '1.5px dashed var(--skin-accent)',
                borderRadius: 'var(--skin-radius)',
              }}
            >
              <div className="flex items-center gap-1.5 text-[11px] font-bold">
                <Sparkles className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--skin-accent)' }} />
                <span>
                  Found &ldquo;{suggestedExercise.displayName}&rdquo; in library — reuse notes &amp;
                  animation?
                </span>
              </div>
              <ExerciseGuideCard exercise={suggestedExercise} compact />
              <div className="flex flex-wrap justify-end gap-1.5">
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={() => void handleGenerateAi(true)}
                  className="inline-flex cursor-pointer items-center gap-1 px-2.5 py-1 text-[10px] font-bold uppercase disabled:opacity-50"
                  style={{
                    border: '1px solid var(--skin-border)',
                    borderRadius: 'var(--skin-radius)',
                  }}
                >
                  {aiLoading ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3 w-3" />
                  )}
                  Generate Different
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExerciseSlug(suggestedExercise.slug);
                    setAttachedGuide(suggestedExercise);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 px-2.5 py-1 text-[10px] font-extrabold uppercase"
                  style={{
                    backgroundColor: 'var(--skin-accent)',
                    color: 'var(--skin-accent-ink)',
                    borderRadius: 'var(--skin-radius)',
                  }}
                >
                  <Check className="h-3 w-3" /> Reuse This
                </button>
              </div>
            </div>
          )}

          {type === 'work' && !aiDraft && !attachedGuide && !suggestedExercise && name.trim().length > 1 && (
            <button
              type="button"
              disabled={aiLoading}
              onClick={() => void handleGenerateAi(false)}
              className="flex w-full cursor-pointer items-center justify-center gap-2 px-3 py-2 text-xs font-bold uppercase disabled:opacity-50"
              style={{
                backgroundColor: 'var(--skin-bg)',
                border: '1.5px dashed var(--skin-border)',
                borderRadius: 'var(--skin-radius)',
              }}
            >
              {aiLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--skin-accent)' }} />
              )}
              <span>
                {aiLoading ? 'Generating AI How-To…' : 'Generate AI Notes & Animation'}
              </span>
            </button>
          )}

          {aiDraft && (
            <div className="space-y-2">
              <ExerciseGuideCard exercise={aiDraft} compact />
              <div className="flex flex-wrap justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    disabled={animLoading || aiLoading}
                    onClick={() => void handleGenerateAnimations()}
                    className="inline-flex cursor-pointer items-center gap-1 px-2.5 py-1 text-[10px] font-bold uppercase disabled:opacity-50"
                    style={{
                      border: '1px solid var(--skin-border)',
                      borderRadius: 'var(--skin-radius)',
                    }}
                  >
                    {animLoading ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Film className="h-3 w-3" />
                    )}
                    {animOptions.length > 0 ? '+3 Animations' : '3 Animations'}
                  </button>
                  <button
                    type="button"
                    disabled={aiLoading || savingLibrary}
                    onClick={() => void handleGenerateAi(true)}
                    className="inline-flex cursor-pointer items-center gap-1 px-2.5 py-1 text-[10px] font-bold uppercase disabled:opacity-50"
                    style={{
                      border: '1px solid var(--skin-border)',
                      borderRadius: 'var(--skin-radius)',
                    }}
                  >
                    {aiLoading ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <RefreshCw className="h-3 w-3" />
                    )}
                    Regen Notes
                  </button>
                </div>
                <button
                  type="button"
                  disabled={aiLoading || savingLibrary}
                  onClick={() => void handleSaveDraftAndAttach()}
                  className="inline-flex cursor-pointer items-center gap-1 px-2.5 py-1 text-[10px] font-extrabold uppercase disabled:opacity-50"
                  style={{
                    backgroundColor: 'var(--skin-accent)',
                    color: 'var(--skin-accent-ink)',
                    borderRadius: 'var(--skin-radius)',
                  }}
                >
                  {savingLibrary ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Save className="h-3 w-3" />
                  )}
                  {savingLibrary ? 'Saving…' : 'Save & Attach'}
                </button>
              </div>
              <AnimationOptionPicker
                animStyle={aiDraft.animStyle}
                options={animOptions}
                selectedFk={aiDraft.fkAnimation}
                selectedMarkup={aiDraft.svgMarkup}
                selectedFrames={aiDraft.svgFrames}
                loading={animLoading}
                onSelect={handleSelectAnimation}
                onDismiss={handleDismissAnimation}
                onGenerateMore={() => void handleGenerateAnimations()}
                debugBatches={debugBatches}
              />
            </div>
          )}

          {!aiDraft && attachedGuide && (
            <div className="space-y-2">
              <ExerciseGuideCard exercise={attachedGuide} compact />
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    setExerciseSlug(undefined);
                    setAttachedGuide(null);
                    setAnimOptions([]);
                  }}
                  className="cursor-pointer underline opacity-75"
                >
                  Remove guide
                </button>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={animLoading}
                    onClick={() => void handleGenerateAnimations()}
                    className="inline-flex cursor-pointer items-center gap-1 underline opacity-75 disabled:opacity-40"
                  >
                    {animLoading ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Film className="h-3 w-3" />
                    )}
                    3 Animations
                  </button>
                  <button
                    type="button"
                    disabled={aiLoading}
                    onClick={() => void handleGenerateAi(true)}
                    className="inline-flex cursor-pointer items-center gap-1 underline opacity-75 disabled:opacity-40"
                  >
                    {aiLoading ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <RefreshCw className="h-3 w-3" />
                    )}
                    Regen Notes
                  </button>
                </div>
              </div>
              <AnimationOptionPicker
                animStyle={attachedGuide.animStyle}
                options={animOptions}
                selectedFk={attachedGuide.fkAnimation}
                selectedMarkup={attachedGuide.svgMarkup}
                selectedFrames={attachedGuide.svgFrames}
                loading={animLoading}
                onSelect={handleSelectAnimation}
                onDismiss={handleDismissAnimation}
                onGenerateMore={() => void handleGenerateAnimations()}
                debugBatches={debugBatches}
              />
            </div>
          )}

          {aiError && <p className="text-[11px] font-semibold text-red-500">{aiError}</p>}

          <div className="space-y-1 text-xs font-semibold uppercase">
            <span>Type</span>
            <div className="grid grid-cols-3 gap-2">
              {(['work', 'rest', 'prepare'] as PeriodType[]).map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => handlePickType(t)}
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
