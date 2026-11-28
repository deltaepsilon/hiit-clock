'use client';

import {
  Bug,
  Check,
  CheckSquare,
  Film,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Square,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { AnimationOption } from '@/app/api/ai/exercise-animations/route';
import { ExerciseLoopSvg } from '@/components/exercise-guide-card';
import { GenerationDebugModal } from '@/components/generation-debug-modal';
import { useAuth } from '@/core/auth-provider';
import type { ExerciseGuide, ExerciseTriageStatus } from '@/data/exercises';
import type { GenerationDebugBatch } from '@/lib/generation-debug';

export type BulkAdminExerciseRow = ExerciseGuide & {
  source: 'library' | 'catalog';
  triageStatus: ExerciseTriageStatus;
};

interface RowDraft {
  prompt: string;
  svgMarkup?: string;
  svgFrames?: string[];
  options: AnimationOption[];
  debugBatches: GenerationDebugBatch[];
  dirty: boolean;
  busy: boolean;
  error?: string;
  savedNotice?: string;
}

interface AdminBulkAnimationsProps {
  items: BulkAdminExerciseRow[];
  onRefresh: () => Promise<void>;
  onOpenEditor: (row: BulkAdminExerciseRow, debug?: GenerationDebugBatch) => void;
}

async function runWithConcurrency<T>(
  tasks: T[],
  limit: number,
  worker: (item: T) => Promise<void>
): Promise<void> {
  let cursor = 0;
  async function next() {
    while (cursor < tasks.length) {
      const idx = cursor++;
      await worker(tasks[idx]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, () => next()));
}

export function AdminBulkAnimations({
  items,
  onRefresh,
  onOpenEditor,
}: AdminBulkAnimationsProps) {
  const { user } = useAuth();
  const [extraRows, setExtraRows] = useState<BulkAdminExerciseRow[]>([]);
  const [drafts, setDrafts] = useState<Record<string, RowDraft>>({});
  const [selectedSlugs, setSelectedSlugs] = useState<Set<string>>(new Set());

  // Bulk Add state
  const [bulkInput, setBulkInput] = useState('');
  const [sharedHint, setSharedHint] = useState('');
  const [bulkAdding, setBulkAdding] = useState(false);
  const [bulkAddProgress, setBulkAddProgress] = useState<{ done: number; total: number } | null>(
    null
  );
  const [bulkAddErrors, setBulkAddErrors] = useState<string[]>([]);

  // Bulk Run state
  const [bulkRunning, setBulkRunning] = useState(false);
  const [bulkProgress, setBulkProgress] = useState<{ done: number; total: number; label: string } | null>(
    null
  );
  const [savingAll, setSavingAll] = useState(false);
  const [debugModalBatches, setDebugModalBatches] = useState<GenerationDebugBatch[] | null>(null);

  // Merge newly generated rows (not yet in `items`) at the top
  const itemSlugs = new Set(items.map(i => i.slug));
  const mergedRows: BulkAdminExerciseRow[] = [
    ...extraRows.filter(r => !itemSlugs.has(r.slug)),
    ...items,
  ];

  // Seed default drafts for any new rows without overwriting existing edits
  useEffect(() => {
    setDrafts(prev => {
      let changed = false;
      const next = { ...prev };
      for (const row of items) {
        if (!next[row.slug]) {
          next[row.slug] = {
            prompt: '',
            svgMarkup: row.svgMarkup,
            svgFrames: row.svgFrames,
            options: [],
            debugBatches: [],
            dirty: false,
            busy: false,
          };
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [items]);

  function getDraft(row: BulkAdminExerciseRow): RowDraft {
    return (
      drafts[row.slug] ?? {
        prompt: '',
        svgMarkup: row.svgMarkup,
        svgFrames: row.svgFrames,
        options: [],
        debugBatches: [],
        dirty: false,
        busy: false,
      }
    );
  }

  function updateDraft(slug: string, patch: Partial<RowDraft> | ((prev: RowDraft) => RowDraft)) {
    setDrafts(prev => {
      const existing = prev[slug] ?? {
        prompt: '',
        options: [],
        debugBatches: [],
        dirty: false,
        busy: false,
      };
      const updated = typeof patch === 'function' ? patch(existing) : { ...existing, ...patch };
      return { ...prev, [slug]: updated };
    });
  }

  function toggleSelect(slug: string) {
    setSelectedSlugs(prev => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  }

  function selectAllVisible() {
    setSelectedSlugs(new Set(mergedRows.map(r => r.slug)));
  }

  function clearSelection() {
    setSelectedSlugs(new Set());
  }

  async function handleBulkAdd() {
    if (!user || bulkAdding) return;
    const lines = bulkInput
      .split('\n')
      .map(line => line.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    setBulkAdding(true);
    setBulkAddErrors([]);
    setBulkAddProgress({ done: 0, total: lines.length });

    const token = await user.getIdToken();
    const globalHint = sharedHint.trim();
    let doneCount = 0;

    await runWithConcurrency(lines, 3, async line => {
      const [rawNamePart, ...promptParts] = line.split('|');
      const rawName = (rawNamePart || '').trim();
      const linePrompt = promptParts.join('|').trim();
      const combinedPrompt = [linePrompt, globalHint].filter(Boolean).join('. ');

      if (!rawName) {
        doneCount++;
        setBulkAddProgress({ done: doneCount, total: lines.length });
        return;
      }

      try {
        const res = await fetch('/api/ai/classify-exercise', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: rawName,
            forceRegenerate: true,
            additionalPrompt: combinedPrompt || undefined,
          }),
        });
        const json = (await res.json()) as {
          isExercise?: boolean;
          exercise?: ExerciseGuide;
          debug?: GenerationDebugBatch;
          error?: string;
        };

        if (!res.ok || !json.isExercise || !json.exercise) {
          setBulkAddErrors(prev => [
            ...prev,
            `${rawName}: ${json.error || 'Classified as not a physical exercise.'}`,
          ]);
        } else {
          const row: BulkAdminExerciseRow = {
            ...json.exercise,
            source: 'library',
            triageStatus: 'pending',
          };
          setExtraRows(prev => [row, ...prev.filter(r => r.slug !== row.slug)]);
          setDrafts(prev => ({
            ...prev,
            [row.slug]: {
              prompt: combinedPrompt,
              svgMarkup: row.svgMarkup,
              svgFrames: row.svgFrames,
              options: row.svgMarkup
                ? [
                    {
                      id: `init-${Date.now()}-${row.slug}`,
                      label: 'Initial',
                      svgMarkup: row.svgMarkup,
                    },
                  ]
                : [],
              debugBatches: json.debug ? [json.debug] : [],
              dirty: false,
              busy: false,
            },
          }));
          setSelectedSlugs(prev => new Set([...prev, row.slug]));
        }
      } catch {
        setBulkAddErrors(prev => [...prev, `${rawName}: Network error`]);
      } finally {
        doneCount++;
        setBulkAddProgress({ done: doneCount, total: lines.length });
      }
    });

    setBulkInput('');
    setBulkAdding(false);
    setBulkAddProgress(null);
    await onRefresh();
  }

  async function regenerateRow(row: BulkAdminExerciseRow, count: 1 | 3, token?: string) {
    if (!user) return;
    const authToken = token || (await user.getIdToken());
    const current = getDraft(row);

    updateDraft(row.slug, { busy: true, error: undefined, savedNotice: undefined });

    try {
      const res = await fetch('/api/ai/exercise-animations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          name: row.displayName,
          shortCue: row.shortCue,
          steps: row.steps,
          additionalPrompt: current.prompt.trim() || undefined,
          existingCount: current.options.length,
          count,
        }),
      });
      const json = (await res.json()) as {
        options?: AnimationOption[];
        debug?: GenerationDebugBatch;
        error?: string;
      };

      updateDraft(row.slug, prev => {
        const nextDebug = json.debug ? [json.debug, ...prev.debugBatches] : prev.debugBatches;
        if (!res.ok || !json.options?.length) {
          return {
            ...prev,
            busy: false,
            debugBatches: nextDebug,
            error: json.error || 'No valid SVG returned.',
          };
        }
        const first = json.options[0];
        return {
          ...prev,
          busy: false,
          error: undefined,
          svgMarkup: first.svgMarkup ?? prev.svgMarkup,
          svgFrames: first.svgFrames ?? undefined,
          options: [...json.options, ...prev.options],
          debugBatches: nextDebug,
          dirty: true,
        };
      });
    } catch {
      updateDraft(row.slug, {
        busy: false,
        error: 'Network error while regenerating.',
      });
    }
  }

  async function handleBulkRegenerate(count: 1 | 3) {
    if (!user || bulkRunning) return;
    const targets = mergedRows.filter(r => selectedSlugs.has(r.slug));
    if (targets.length === 0) return;

    setBulkRunning(true);
    setBulkProgress({
      done: 0,
      total: targets.length,
      label: count === 1 ? 'Regenerating 1 SVG each' : 'Regenerating 3 options each',
    });

    const token = await user.getIdToken();
    let done = 0;
    const concurrency = count === 1 ? 3 : 2;

    await runWithConcurrency(targets, concurrency, async row => {
      await regenerateRow(row, count, token);
      done++;
      setBulkProgress({
        done,
        total: targets.length,
        label: count === 1 ? 'Regenerating 1 SVG each' : 'Regenerating 3 options each',
      });
    });

    setBulkRunning(false);
    setBulkProgress(null);
  }

  async function saveRow(
    row: BulkAdminExerciseRow,
    overrideStatus?: ExerciseTriageStatus,
    token?: string
  ) {
    if (!user) return;
    const authToken = token || (await user.getIdToken());
    const current = getDraft(row);
    const nextStatus = overrideStatus ?? row.triageStatus;

    updateDraft(row.slug, { busy: true, error: undefined, savedNotice: undefined });
    try {
      const updated: ExerciseGuide = {
        ...row,
        svgMarkup: current.svgMarkup,
        svgFrames: current.svgFrames,
        triageStatus: nextStatus,
      };
      const res = await fetch('/api/admin/exercises', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ exercise: updated, triageStatus: nextStatus }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        updateDraft(row.slug, { busy: false, error: err.error || 'Save failed.' });
        return;
      }
      updateDraft(row.slug, {
        busy: false,
        dirty: false,
        savedNotice: nextStatus === 'approved' ? 'Approved' : 'Saved',
      });
    } catch {
      updateDraft(row.slug, { busy: false, error: 'Network error while saving.' });
    }
  }

  async function handleSaveAllDirty(approve: boolean) {
    if (!user || savingAll) return;
    const dirtyRows = mergedRows.filter(r => getDraft(r).dirty);
    if (dirtyRows.length === 0) return;

    setSavingAll(true);
    const token = await user.getIdToken();
    await runWithConcurrency(dirtyRows, 4, async row => {
      await saveRow(row, approve ? 'approved' : undefined, token);
    });
    setSavingAll(false);
    await onRefresh();
  }

  const selectedCount = mergedRows.filter(r => selectedSlugs.has(r.slug)).length;
  const dirtyCount = mergedRows.filter(r => getDraft(r).dirty).length;
  const pendingLineCount = bulkInput
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean).length;

  return (
    <div className="space-y-4">
      {/* Bulk Add Box */}
      <div
        className="space-y-3 p-4"
        style={{
          backgroundColor: 'var(--skin-surface)',
          border: '1.5px solid var(--skin-border)',
          borderRadius: 'var(--skin-radius)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold uppercase">Bulk Add &amp; Generate Exercises</h2>
            <p className="text-[11px] opacity-75">
              One exercise per line. Optionally add a pipe for a per-exercise animation prompt:{' '}
              <code className="font-mono">Exercise Name | side view, slow hinge</code>
            </p>
          </div>
          {bulkAddProgress && (
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Adding {bulkAddProgress.done} / {bulkAddProgress.total}…
            </span>
          )}
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <textarea
            rows={3}
            value={bulkInput}
            onChange={e => setBulkInput(e.target.value)}
            placeholder={
              'Standing Hamstring Stretch | side view, forward fold at waist\nTurkish Get-Up | start lying down, press overhead and stand\nCossack Squat | front view, deep side lunge'
            }
            className="w-full px-3 py-2 text-xs md:col-span-2"
            style={{
              backgroundColor: 'var(--skin-bg)',
              border: '1.5px solid var(--skin-border)',
              borderRadius: 'var(--skin-radius)',
            }}
          />
          <div className="flex flex-col justify-between gap-2">
            <input
              type="text"
              value={sharedHint}
              onChange={e => setSharedHint(e.target.value)}
              placeholder="Optional shared prompt hint for all lines…"
              className="w-full px-3 py-2 text-xs"
              style={{
                backgroundColor: 'var(--skin-bg)',
                border: '1.5px solid var(--skin-border)',
                borderRadius: 'var(--skin-radius)',
              }}
            />
            <button
              type="button"
              disabled={bulkAdding || pendingLineCount === 0}
              onClick={() => void handleBulkAdd()}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 px-4 py-2 text-xs font-extrabold uppercase disabled:opacity-50"
              style={{
                backgroundColor: 'var(--skin-accent)',
                color: 'var(--skin-accent-ink)',
                border: '1.5px solid var(--skin-border)',
                borderRadius: 'var(--skin-radius)',
              }}
            >
              {bulkAdding ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              <span>
                {bulkAdding
                  ? 'Generating…'
                  : `Generate & Add (${pendingLineCount})`}
              </span>
            </button>
          </div>
        </div>

        {bulkAddErrors.length > 0 && (
          <div className="space-y-1 rounded border border-red-500/50 bg-red-500/10 p-2.5 text-[11px] font-bold text-red-500">
            {bulkAddErrors.map((err, i) => (
              <div key={i}>{err}</div>
            ))}
          </div>
        )}
      </div>

      {/* Bulk Action Bar */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 p-3"
        style={{
          backgroundColor: 'var(--skin-surface)',
          border: '1.5px solid var(--skin-border)',
          borderRadius: 'var(--skin-radius)',
        }}
      >
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={selectedCount === mergedRows.length ? clearSelection : selectAllVisible}
            className="inline-flex cursor-pointer items-center gap-1.5 px-2.5 py-1.5 font-bold uppercase"
            style={{
              backgroundColor: 'var(--skin-bg)',
              border: '1.5px solid var(--skin-border)',
              borderRadius: 'var(--skin-radius)',
            }}
          >
            {selectedCount === mergedRows.length && mergedRows.length > 0 ? (
              <CheckSquare className="h-3.5 w-3.5" />
            ) : (
              <Square className="h-3.5 w-3.5" />
            )}
            <span>
              {selectedCount === mergedRows.length && mergedRows.length > 0
                ? 'Deselect All'
                : `Select All (${mergedRows.length})`}
            </span>
          </button>

          <span className="font-bold opacity-75">{selectedCount} selected</span>

          {bulkProgress && (
            <span className="inline-flex items-center gap-1.5 font-extrabold uppercase">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              {bulkProgress.label}: {bulkProgress.done} / {bulkProgress.total}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={bulkRunning || selectedCount === 0}
            onClick={() => void handleBulkRegenerate(1)}
            className="inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold uppercase disabled:opacity-45"
            style={{
              backgroundColor: 'var(--skin-accent)',
              color: 'var(--skin-accent-ink)',
              border: '1.5px solid var(--skin-border)',
              borderRadius: 'var(--skin-radius)',
            }}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Regen 1 SVG ({selectedCount})</span>
          </button>

          <button
            type="button"
            disabled={bulkRunning || selectedCount === 0}
            onClick={() => void handleBulkRegenerate(3)}
            className="inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase disabled:opacity-45"
            style={{
              backgroundColor: 'var(--skin-bg)',
              border: '1.5px solid var(--skin-border)',
              borderRadius: 'var(--skin-radius)',
            }}
          >
            <Film className="h-3.5 w-3.5" />
            <span>Regen 3 Options ({selectedCount})</span>
          </button>

          <button
            type="button"
            disabled={savingAll || dirtyCount === 0}
            onClick={() => void handleSaveAllDirty(false)}
            className="inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase disabled:opacity-45"
            style={{
              backgroundColor: 'var(--skin-bg)',
              border: '1.5px solid var(--skin-border)',
              borderRadius: 'var(--skin-radius)',
            }}
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save Modified ({dirtyCount})</span>
          </button>

          <button
            type="button"
            disabled={savingAll || dirtyCount === 0}
            onClick={() => void handleSaveAllDirty(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold uppercase text-white disabled:opacity-45"
            style={{
              backgroundColor: '#16a34a',
              borderRadius: 'var(--skin-radius)',
            }}
          >
            <Check className="h-3.5 w-3.5" />
            <span>Save &amp; Approve ({dirtyCount})</span>
          </button>
        </div>
      </div>

      {/* Bulk Prompt & Animation Rows */}
      <div className="space-y-2.5">
        {mergedRows.length === 0 ? (
          <div
            className="p-8 text-center text-xs opacity-70"
            style={{
              backgroundColor: 'var(--skin-surface)',
              border: '1.5px solid var(--skin-border)',
              borderRadius: 'var(--skin-radius)',
            }}
          >
            No exercises match the current filter. Use the Bulk Add box above or switch filters.
          </div>
        ) : (
          mergedRows.map(row => {
            const draft = getDraft(row);
            const isSelected = selectedSlugs.has(row.slug);

            return (
              <div
                key={row.slug}
                className="space-y-2.5 p-3.5"
                style={{
                  backgroundColor: 'var(--skin-surface)',
                  border: isSelected
                    ? '2px solid var(--skin-accent)'
                    : '1.5px solid var(--skin-border)',
                  borderRadius: 'var(--skin-radius)',
                }}
              >
                <div className="flex flex-wrap items-start gap-3">
                  {/* Checkbox */}
                  <button
                    type="button"
                    onClick={() => toggleSelect(row.slug)}
                    aria-label={`Select ${row.displayName}`}
                    className="mt-1 cursor-pointer p-1"
                  >
                    {isSelected ? (
                      <CheckSquare className="h-4 w-4" />
                    ) : (
                      <Square className="h-4 w-4 opacity-60" />
                    )}
                  </button>

                  {/* Live SVG Preview */}
                  <div className="relative shrink-0">
                    <ExerciseLoopSvg
                      style={row.animStyle}
                      svgMarkup={draft.svgMarkup}
                      svgFrames={draft.svgFrames}
                      size={78}
                    />
                    {draft.busy && (
                      <div className="absolute inset-0 grid place-items-center rounded bg-black/55 text-white">
                        <Loader2 className="h-5 w-5 animate-spin" />
                      </div>
                    )}
                  </div>

                  {/* Name + Inline Animation Prompt */}
                  <div className="min-w-[240px] flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenEditor(row, draft.debugBatches[0])}
                        className="cursor-pointer text-left text-sm font-extrabold uppercase hover:underline"
                      >
                        {row.displayName}
                      </button>
                      <span
                        className="rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase text-white"
                        style={{
                          backgroundColor:
                            row.triageStatus === 'approved'
                              ? '#16a34a'
                              : row.triageStatus === 'rejected'
                                ? '#dc2626'
                                : '#d97706',
                        }}
                      >
                        {row.triageStatus === 'pending' ? 'Triage' : row.triageStatus}
                      </span>
                      {draft.dirty && (
                        <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-amber-700">
                          Unsaved
                        </span>
                      )}
                      {draft.savedNotice && (
                        <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-emerald-700">
                          {draft.savedNotice}
                        </span>
                      )}
                    </div>

                    <p className="line-clamp-1 text-[11px] opacity-70">{row.shortCue}</p>

                    <textarea
                      rows={2}
                      value={draft.prompt}
                      onChange={e => updateDraft(row.slug, { prompt: e.target.value })}
                      placeholder='Animation prompt override (e.g. "side profile, hinge at hips, reach toward toes")'
                      className="w-full px-2.5 py-1.5 text-xs"
                      style={{
                        backgroundColor: 'var(--skin-bg)',
                        border: '1.5px solid var(--skin-border)',
                        borderRadius: 'var(--skin-radius)',
                      }}
                    />

                    {draft.error && (
                      <p className="text-[11px] font-bold text-red-500">{draft.error}</p>
                    )}
                  </div>

                  {/* Per-Row Actions */}
                  <div className="flex flex-wrap items-center gap-1.5 sm:flex-col sm:items-end">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        disabled={draft.busy}
                        onClick={() => void regenerateRow(row, 1)}
                        className="inline-flex cursor-pointer items-center gap-1 px-2.5 py-1.5 text-[10px] font-extrabold uppercase disabled:opacity-45"
                        style={{
                          backgroundColor: 'var(--skin-bg)',
                          border: '1.5px solid var(--skin-border)',
                          borderRadius: 'var(--skin-radius)',
                        }}
                      >
                        <Sparkles className="h-3 w-3" /> Regen 1
                      </button>
                      <button
                        type="button"
                        disabled={draft.busy}
                        onClick={() => void regenerateRow(row, 3)}
                        className="inline-flex cursor-pointer items-center gap-1 px-2.5 py-1.5 text-[10px] font-bold uppercase disabled:opacity-45"
                        style={{
                          backgroundColor: 'var(--skin-bg)',
                          border: '1.5px solid var(--skin-border)',
                          borderRadius: 'var(--skin-radius)',
                        }}
                      >
                        <Film className="h-3 w-3" /> +3
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {draft.debugBatches.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setDebugModalBatches(draft.debugBatches)}
                          className="inline-flex cursor-pointer items-center gap-1 px-2.5 py-1 text-[10px] font-bold uppercase"
                          style={{
                            backgroundColor: 'var(--skin-bg)',
                            border: '1px solid var(--skin-border)',
                            borderRadius: 'var(--skin-radius)',
                          }}
                        >
                          <Bug className="h-3 w-3" /> Debug
                        </button>
                      )}
                      {draft.dirty && (
                        <button
                          type="button"
                          disabled={draft.busy}
                          onClick={() => void saveRow(row)}
                          className="inline-flex cursor-pointer items-center gap-1 px-2.5 py-1 text-[10px] font-bold uppercase disabled:opacity-45"
                          style={{
                            backgroundColor: 'var(--skin-bg)',
                            border: '1px solid var(--skin-border)',
                            borderRadius: 'var(--skin-radius)',
                          }}
                        >
                          <Save className="h-3 w-3" /> Save
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={draft.busy}
                        onClick={() => void saveRow(row, 'approved').then(() => onRefresh())}
                        className="inline-flex cursor-pointer items-center gap-1 px-2.5 py-1 text-[10px] font-extrabold uppercase text-white disabled:opacity-45"
                        style={{
                          backgroundColor: '#16a34a',
                          borderRadius: 'var(--skin-radius)',
                        }}
                      >
                        <Check className="h-3 w-3" /> Approve
                      </button>
                    </div>
                  </div>
                </div>

                {/* Inline generated option thumbnails when multiple options exist */}
                {draft.options.length > 1 && (
                  <div
                    className="flex flex-wrap items-center gap-2 border-t pt-2.5"
                    style={{ borderColor: 'var(--skin-border)' }}
                  >
                    <span className="text-[10px] font-extrabold uppercase opacity-70">
                      Options ({draft.options.length}):
                    </span>
                    {draft.options.map(opt => {
                      const active = Boolean(opt.svgMarkup && opt.svgMarkup === draft.svgMarkup);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            updateDraft(row.slug, {
                              svgMarkup: opt.svgMarkup,
                              svgFrames: opt.svgFrames,
                              dirty: true,
                            })
                          }
                          className="flex cursor-pointer flex-col items-center gap-1 p-1.5 text-center"
                          style={{
                            backgroundColor: 'var(--skin-bg)',
                            border: active
                              ? '2px solid var(--skin-accent)'
                              : '1px solid var(--skin-border)',
                            borderRadius: 'var(--skin-radius)',
                          }}
                        >
                          <ExerciseLoopSvg
                            style={row.animStyle}
                            svgMarkup={opt.svgMarkup}
                            svgFrames={opt.svgFrames}
                            size={56}
                          />
                          <span className="max-w-[72px] truncate text-[9px] font-bold">
                            {opt.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {debugModalBatches && (
        <GenerationDebugModal
          batches={debugModalBatches}
          onClose={() => setDebugModalBatches(null)}
        />
      )}
    </div>
  );
}
