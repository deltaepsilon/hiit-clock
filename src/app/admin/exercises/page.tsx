'use client';

import {
  Bug,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  Film,
  Image as ImageIcon,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type { AnimationOption } from '@/app/api/ai/exercise-animations/route';
import type { FreeDbMatch } from '@/app/api/exercises/free-db/route';
import { AdminBulkAnimations } from '@/components/admin-bulk-animations';
import { AnimationOptionPicker } from '@/components/animation-option-picker';
import { ExerciseLoopSvg, ImageFlipbook } from '@/components/exercise-guide-card';
import { GenerationDebugModal } from '@/components/generation-debug-modal';
import { useAuth } from '@/core/auth-provider';
import type { ExerciseGuide, ExerciseTriageStatus } from '@/data/exercises';
import type { FkAnimationSpec } from '@/lib/fk-engine';
import type { GenerationDebugBatch } from '@/lib/generation-debug';

interface GeneratedExerciseResult {
  inputName: string;
  status: 'ok' | 'not-exercise' | 'error';
  exercise?: AdminExerciseRow;
  error?: string;
  debug?: GenerationDebugBatch;
}

type AdminExerciseRow = ExerciseGuide & {
  source: 'library' | 'catalog';
  triageStatus: ExerciseTriageStatus;
};

interface AdminListResponse {
  items: AdminExerciseRow[];
  counts: { all: number; pending: number; approved: number; rejected: number };
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
}

type StatusFilter = 'all' | 'pending' | 'approved' | 'rejected';
type SortMode = 'recent' | 'name';

function formatTimestamp(ts?: number): string {
  if (!ts) return 'Built-in';
  try {
    return new Date(ts).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

export default function AdminExercisesPage() {
  const { user } = useAuth();
  const [viewMode, setViewMode] = useState<'table' | 'bulk'>('table');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('pending');
  const [sortMode, setSortMode] = useState<SortMode>('recent');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<AdminListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Edit modal state
  const [editing, setEditing] = useState<AdminExerciseRow | null>(null);
  const [editName, setEditName] = useState('');
  const [editCue, setEditCue] = useState('');
  const [editStepsText, setEditStepsText] = useState('');
  const [editStatus, setEditStatus] = useState<ExerciseTriageStatus>('approved');
  const [editImageFrames, setEditImageFrames] = useState<string[] | undefined>(undefined);
  const [editFkAnimation, setEditFkAnimation] = useState<FkAnimationSpec | undefined>(undefined);
  const [editSvgMarkup, setEditSvgMarkup] = useState<string | undefined>(undefined);
  const [editSvgFrames, setEditSvgFrames] = useState<string[] | undefined>(undefined);
  const [promptHint, setPromptHint] = useState('');
  const [freeDbQuery, setFreeDbQuery] = useState('');
  const [freeDbResults, setFreeDbResults] = useState<FreeDbMatch[]>([]);
  const [freeDbLoading, setFreeDbLoading] = useState(false);
  const [animOptions, setAnimOptions] = useState<AnimationOption[]>([]);
  const [debugBatches, setDebugBatches] = useState<GenerationDebugBatch[]>([]);
  const [animLoading, setAnimLoading] = useState(false);
  const [notesLoading, setNotesLoading] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);

  // Add arbitrary exercise modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [newExerciseNames, setNewExerciseNames] = useState('');
  const [newExerciseHint, setNewExerciseHint] = useState('');
  const [generatingNew, setGeneratingNew] = useState(false);
  const [generatedResults, setGeneratedResults] = useState<GeneratedExerciseResult[]>([]);
  const [standaloneDebug, setStandaloneDebug] = useState<GenerationDebugBatch[] | null>(null);

  const fetchList = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const token = await user.getIdToken();
      const params = new URLSearchParams({
        status: statusFilter,
        sort: sortMode,
        page: String(page),
        pageSize: viewMode === 'bulk' ? '50' : '10',
      });
      if (query.trim()) params.set('q', query.trim());

      const res = await fetch(`/api/admin/exercises?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        setError(err.error || 'Failed to load exercises.');
        return;
      }
      const json = (await res.json()) as AdminListResponse;
      setData(json);
    } catch {
      setError('Network error while loading exercises.');
    } finally {
      setLoading(false);
    }
  }, [user, statusFilter, sortMode, page, query, viewMode]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void fetchList();
    }, 150);
    return () => window.clearTimeout(id);
  }, [fetchList]);

  const searchFreeDb = useCallback(async (q: string) => {
    const clean = q.trim();
    if (!clean) {
      setFreeDbResults([]);
      return;
    }
    setFreeDbLoading(true);
    try {
      const res = await fetch(`/api/exercises/free-db?q=${encodeURIComponent(clean)}&limit=6`);
      if (!res.ok) return;
      const json = (await res.json()) as { results?: FreeDbMatch[] };
      setFreeDbResults(json.results ?? []);
    } catch {
      // Ignore network errors
    } finally {
      setFreeDbLoading(false);
    }
  }, []);

  function openEditor(row: AdminExerciseRow, initialDebug?: GenerationDebugBatch) {
    setEditing(row);
    setEditName(row.displayName);
    setEditCue(row.shortCue);
    setEditStepsText((row.steps ?? []).join('\n'));
    setEditStatus(row.triageStatus);
    setEditImageFrames(row.imageFrames);
    setEditFkAnimation(row.fkAnimation);
    setEditSvgMarkup(row.svgMarkup);
    setEditSvgFrames(row.svgFrames);
    setPromptHint('');
    setFreeDbQuery(row.displayName);
    setAnimOptions([]);
    setDebugBatches(initialDebug ? [initialDebug] : []);
    setError(null);
    void searchFreeDb(row.displayName);
  }

  async function handleGenerateNewExercises() {
    if (!user || generatingNew) return;
    const names = newExerciseNames
      .split('\n')
      .map(line => line.trim())
      .filter(Boolean);
    if (names.length === 0) return;

    setGeneratingNew(true);
    setError(null);
    const token = await user.getIdToken();
    const hint = newExerciseHint.trim() || undefined;

    for (const rawName of names) {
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
            additionalPrompt: hint,
          }),
        });
        const json = (await res.json()) as {
          isExercise?: boolean;
          exercise?: ExerciseGuide;
          error?: string;
          debug?: GenerationDebugBatch;
        };

        if (!res.ok) {
          setGeneratedResults(prev => [
            {
              inputName: rawName,
              status: 'error',
              error: json.error || `HTTP ${res.status}`,
              debug: json.debug,
            },
            ...prev,
          ]);
          continue;
        }

        if (!json.isExercise || !json.exercise) {
          setGeneratedResults(prev => [
            {
              inputName: rawName,
              status: 'not-exercise',
              error: json.error || 'Model classified this input as not a physical exercise.',
              debug: json.debug,
            },
            ...prev,
          ]);
          continue;
        }

        const row: AdminExerciseRow = {
          ...json.exercise,
          source: 'library',
          triageStatus: 'pending',
        };
        setGeneratedResults(prev => [
          {
            inputName: rawName,
            status: 'ok',
            exercise: row,
            debug: json.debug,
          },
          ...prev,
        ]);
      } catch {
        setGeneratedResults(prev => [
          {
            inputName: rawName,
            status: 'error',
            error: 'Network error while generating exercise.',
          },
          ...prev,
        ]);
      }
    }

    setNewExerciseNames('');
    setGeneratingNew(false);
    await fetchList();
  }

  async function handleQuickStatus(row: AdminExerciseRow, nextStatus: ExerciseTriageStatus) {
    if (!user || busySlug) return;
    setBusySlug(row.slug);
    setError(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/admin/exercises', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          exercise: row,
          triageStatus: nextStatus,
        }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        setError(err.error || 'Failed to update status.');
        return;
      }
      await fetchList();
    } finally {
      setBusySlug(null);
    }
  }

  async function handleDelete(row: AdminExerciseRow) {
    if (!user || busySlug) return;
    setBusySlug(row.slug);
    setError(null);
    try {
      const token = await user.getIdToken();
      await fetch(`/api/admin/exercises?slug=${encodeURIComponent(row.slug)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      await fetchList();
    } finally {
      setBusySlug(null);
    }
  }

  async function handleGenerateAnimations() {
    if (!editing || animLoading) return;
    setAnimLoading(true);
    setError(null);
    try {
      const token = user ? await user.getIdToken() : null;
      const steps = editStepsText
        .split('\n')
        .map(s => s.trim())
        .filter(Boolean);
      const res = await fetch('/api/ai/exercise-animations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          name: editName.trim() || editing.displayName,
          shortCue: editCue.trim(),
          steps,
          additionalPrompt: promptHint.trim() || undefined,
          existingCount: animOptions.length,
        }),
      });
      const json = (await res.json()) as {
        options?: AnimationOption[];
        debug?: GenerationDebugBatch;
        error?: string;
      };
      if (json.debug) {
        setDebugBatches(prev => [json.debug!, ...prev]);
      }
      if (!res.ok || !json.options?.length) {
        setError(json.error || 'Could not generate animation options.');
        return;
      }
      setAnimOptions(prev => [...prev, ...json.options!]);
    } catch {
      setError('Network error while generating animations.');
    } finally {
      setAnimLoading(false);
    }
  }

  async function handleRegenerateNotes() {
    if (!editing || notesLoading) return;
    setNotesLoading(true);
    setError(null);
    try {
      const token = user ? await user.getIdToken() : null;
      const res = await fetch('/api/ai/classify-exercise', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          name: editName.trim() || editing.displayName,
          forceRegenerate: true,
          additionalPrompt: promptHint.trim() || undefined,
        }),
      });
      const json = (await res.json()) as {
        isExercise?: boolean;
        exercise?: ExerciseGuide;
        debug?: GenerationDebugBatch;
        error?: string;
      };
      if (json.debug) {
        setDebugBatches(prev => [json.debug!, ...prev]);
      }
      if (!res.ok || !json.isExercise || !json.exercise) {
        setError(json.error || 'Could not regenerate notes.');
        return;
      }
      setEditCue(json.exercise.shortCue || '');
      setEditStepsText((json.exercise.steps ?? []).join('\n'));
    } catch {
      setError('Network error while regenerating notes.');
    } finally {
      setNotesLoading(false);
    }
  }

  async function handleSaveEdit(overrideStatus?: ExerciseTriageStatus) {
    if (!user || !editing || savingEdit) return;
    setSavingEdit(true);
    setError(null);
    try {
      const token = await user.getIdToken();
      const steps = editStepsText
        .split('\n')
        .map(s => s.trim())
        .filter(Boolean);
      const nextStatus = overrideStatus ?? editStatus;
      const updated: ExerciseGuide = {
        ...editing,
        displayName: editName.trim() || editing.displayName,
        shortCue: editCue.trim(),
        steps,
        imageFrames: editImageFrames,
        fkAnimation: editFkAnimation,
        svgMarkup: editSvgMarkup,
        svgFrames: editSvgFrames,
        triageStatus: nextStatus,
      };
      const res = await fetch('/api/admin/exercises', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ exercise: updated, triageStatus: nextStatus }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        setError(err.error || 'Failed to save changes.');
        return;
      }
      setEditing(null);
      await fetchList();
    } finally {
      setSavingEdit(false);
    }
  }

  const counts = data?.counts ?? { all: 0, pending: 0, approved: 0, rejected: 0 };
  const pagination = data?.pagination ?? { page: 1, pageSize: 10, total: 0, totalPages: 1 };

  const filterButtons: Array<{ id: StatusFilter; label: string; count: number }> = [
    { id: 'pending', label: 'Unapproved (Triage)', count: counts.pending },
    { id: 'approved', label: 'Approved', count: counts.approved },
    { id: 'all', label: 'All', count: counts.all },
    { id: 'rejected', label: 'Rejected', count: counts.rejected },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h1
            className="text-3xl font-extrabold uppercase"
            style={{ fontFamily: 'var(--skin-font-display)' }}
          >
            Exercise How-To Triage
          </h1>
          <p className="text-xs opacity-75">
            Newly AI-generated notes and multi-frame SVG animations land in Triage until approved.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex p-0.5"
            style={{
              backgroundColor: 'var(--skin-surface)',
              border: '1.5px solid var(--skin-border)',
              borderRadius: 'var(--skin-radius)',
            }}
          >
            <button
              type="button"
              onClick={() => {
                setViewMode('table');
                setPage(1);
              }}
              className="cursor-pointer px-3 py-1.5 text-xs font-extrabold uppercase"
              style={{
                backgroundColor: viewMode === 'table' ? 'var(--skin-accent)' : 'transparent',
                color: viewMode === 'table' ? 'var(--skin-accent-ink)' : 'var(--skin-ink)',
                borderRadius: 'var(--skin-radius)',
              }}
            >
              Triage Table
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('bulk');
                setPage(1);
              }}
              className="cursor-pointer px-3 py-1.5 text-xs font-extrabold uppercase"
              style={{
                backgroundColor: viewMode === 'bulk' ? 'var(--skin-accent)' : 'transparent',
                color: viewMode === 'bulk' ? 'var(--skin-accent-ink)' : 'var(--skin-ink)',
                borderRadius: 'var(--skin-radius)',
              }}
            >
              Bulk Add / Edit
            </button>
          </div>

          {viewMode === 'table' && (
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold uppercase"
              style={{
                backgroundColor: 'var(--skin-accent)',
                color: 'var(--skin-accent-ink)',
                border: '1.5px solid var(--skin-border)',
                borderRadius: 'var(--skin-radius)',
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Exercise</span>
            </button>
          )}
        </div>
      </div>

      {/* Top Filter + Sort + Search Bar */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 p-3.5"
        style={{
          backgroundColor: 'var(--skin-surface)',
          border: '1.5px solid var(--skin-border)',
          borderRadius: 'var(--skin-radius)',
        }}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {filterButtons.map(btn => {
            const active = statusFilter === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => {
                  setStatusFilter(btn.id);
                  setPage(1);
                }}
                className="cursor-pointer px-3 py-1.5 text-xs font-bold uppercase"
                style={{
                  backgroundColor: active ? 'var(--skin-accent)' : 'var(--skin-bg)',
                  color: active ? 'var(--skin-accent-ink)' : 'var(--skin-ink)',
                  border: '1.5px solid var(--skin-border)',
                  borderRadius: 'var(--skin-radius)',
                }}
              >
                {btn.label} ({btn.count})
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 opacity-60" />
            <input
              type="text"
              value={query}
              onChange={e => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Filter exercises…"
              className="py-1.5 pl-8 pr-3 text-xs outline-none"
              style={{
                backgroundColor: 'var(--skin-bg)',
                color: 'var(--skin-ink)',
                border: '1.5px solid var(--skin-border)',
                borderRadius: 'var(--skin-radius)',
              }}
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setSortMode(prev => (prev === 'recent' ? 'name' : 'recent'));
              setPage(1);
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase"
            style={{
              backgroundColor: 'var(--skin-bg)',
              color: 'var(--skin-ink)',
              border: '1.5px solid var(--skin-border)',
              borderRadius: 'var(--skin-radius)',
            }}
          >
            <Clock className="h-3.5 w-3.5" />
            <span>Sort: {sortMode === 'recent' ? 'Recently Generated' : 'Name (A–Z)'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded border border-red-500/60 bg-red-500/10 px-3 py-2 text-xs font-bold text-red-500">
          {error}
        </div>
      )}

      {viewMode === 'bulk' ? (
        <AdminBulkAnimations
          items={data?.items ?? []}
          onRefresh={fetchList}
          onOpenEditor={openEditor}
        />
      ) : (
        /* Paginated Triage Table */
        <div
          className="overflow-x-auto"
          style={{
            backgroundColor: 'var(--skin-surface)',
            border: '1.5px solid var(--skin-border)',
            borderRadius: 'var(--skin-radius)',
          }}
        >
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr
              className="border-b text-[10px] font-extrabold tracking-wider uppercase opacity-75"
              style={{ borderColor: 'var(--skin-border)' }}
            >
              <th className="p-3">Animation</th>
              <th className="p-3">Exercise</th>
              <th className="p-3">Status</th>
              <th className="p-3">Notes / Cue</th>
              <th className="p-3">Updated</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: 'var(--skin-border)' }}>
            {loading && !data ? (
              <tr>
                <td colSpan={6} className="p-8 text-center opacity-70">
                  Loading exercise library…
                </td>
              </tr>
            ) : (data?.items ?? []).length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center opacity-70">
                  No exercises match this filter.
                </td>
              </tr>
            ) : (
              (data?.items ?? []).map(row => {
                const isBusy = busySlug === row.slug;
                return (
                  <tr key={row.slug} className="align-top">
                    <td className="p-3">
                      <ExerciseLoopSvg
                        style={row.animStyle}
                        imageFrames={row.imageFrames}
                        fkAnimation={row.fkAnimation}
                        svgMarkup={row.svgMarkup}
                        svgFrames={row.svgFrames}
                        size={72}
                      />
                    </td>
                    <td className="p-3">
                      <div className="text-sm font-extrabold uppercase">{row.displayName}</div>
                      <div className="font-mono text-[10px] opacity-65">{row.slug}</div>
                      <div className="mt-1 flex flex-wrap gap-1">
                        <span
                          className="rounded px-1.5 py-0.5 text-[9px] font-bold uppercase"
                          style={{
                            backgroundColor: 'var(--skin-bg)',
                            border: '1px solid var(--skin-border)',
                          }}
                        >
                          {row.source}
                        </span>
                        {row.imageFrames && row.imageFrames.length > 0 ? (
                          <span
                            className="rounded px-1.5 py-0.5 text-[9px] font-bold uppercase"
                            style={{
                              backgroundColor: 'var(--skin-bg)',
                              border: '1px solid var(--skin-border)',
                            }}
                          >
                            Photo Flipbook
                          </span>
                        ) : row.fkAnimation ? (
                          <span
                            className="rounded px-1.5 py-0.5 text-[9px] font-bold uppercase"
                            style={{
                              backgroundColor: 'var(--skin-bg)',
                              border: '1px solid var(--skin-border)',
                            }}
                          >
                            FK
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="p-3">
                      <span
                        className="inline-block rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase"
                        style={{
                          backgroundColor:
                            row.triageStatus === 'approved'
                              ? '#16a34a'
                              : row.triageStatus === 'rejected'
                                ? '#dc2626'
                                : '#d97706',
                          color: '#ffffff',
                        }}
                      >
                        {row.triageStatus === 'pending' ? 'Triage' : row.triageStatus}
                      </span>
                    </td>
                    <td className="max-w-xs p-3">
                      <p className="line-clamp-2 leading-snug">{row.shortCue || '—'}</p>
                      <div className="mt-1 text-[10px] opacity-65">
                        {row.steps.length} step{row.steps.length === 1 ? '' : 's'}
                      </div>
                    </td>
                    <td className="whitespace-nowrap p-3 text-[11px] opacity-75">
                      {formatTimestamp(row.updatedAt)}
                    </td>
                    <td className="relative p-3 align-middle pb-8">
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        {row.triageStatus !== 'approved' ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleQuickStatus(row, 'approved')}
                            className="inline-flex cursor-pointer items-center gap-1 px-2.5 py-1 text-[10px] font-extrabold uppercase disabled:opacity-50"
                            style={{
                              backgroundColor: '#16a34a',
                              color: '#ffffff',
                              borderRadius: 'var(--skin-radius)',
                            }}
                          >
                            <Check className="h-3 w-3" /> Approve
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleQuickStatus(row, 'pending')}
                            className="inline-flex cursor-pointer items-center gap-1 px-2.5 py-1 text-[10px] font-bold uppercase disabled:opacity-50"
                            style={{
                              backgroundColor: 'var(--skin-bg)',
                              border: '1px solid var(--skin-border)',
                              borderRadius: 'var(--skin-radius)',
                            }}
                          >
                            Unapprove
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditor(row)}
                          className="inline-flex cursor-pointer items-center gap-1 px-2.5 py-1 text-[10px] font-bold uppercase"
                          style={{
                            backgroundColor: 'var(--skin-bg)',
                            border: '1px solid var(--skin-border)',
                            borderRadius: 'var(--skin-radius)',
                          }}
                        >
                          <Edit3 className="h-3 w-3" /> Edit
                        </button>
                      </div>
                      {row.source === 'library' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDelete(row)}
                          aria-label={`Delete ${row.displayName}`}
                          title="Delete from library"
                          className="absolute bottom-2 right-3 inline-flex cursor-pointer items-center justify-center p-1 text-red-500/80 hover:bg-red-500/10 hover:text-red-500 disabled:opacity-50"
                          style={{ borderRadius: 'var(--skin-radius)' }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      )}

      {/* Pagination Bar */}
      <div className="flex items-center justify-between text-xs font-bold">
        <span className="opacity-75">
          Showing {data?.items.length ?? 0} of {pagination.total} exercises
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={pagination.page <= 1 || loading}
            onClick={() => setPage(p => Math.max(1, p - 1))}
            className="inline-flex cursor-pointer items-center gap-1 px-3 py-1.5 uppercase disabled:opacity-40"
            style={{
              backgroundColor: 'var(--skin-surface)',
              border: '1.5px solid var(--skin-border)',
              borderRadius: 'var(--skin-radius)',
            }}
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Prev
          </button>
          <span>
            Page {pagination.page} / {pagination.totalPages}
          </span>
          <button
            type="button"
            disabled={pagination.page >= pagination.totalPages || loading}
            onClick={() => setPage(p => Math.min(pagination.totalPages, p + 1))}
            className="inline-flex cursor-pointer items-center gap-1 px-3 py-1.5 uppercase disabled:opacity-40"
            style={{
              backgroundColor: 'var(--skin-surface)',
              border: '1.5px solid var(--skin-border)',
              borderRadius: 'var(--skin-radius)',
            }}
          >
            Next <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Admin Exercise Editor Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/65 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Edit ${editing.displayName}`}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto p-5"
            style={{
              backgroundColor: 'var(--skin-surface)',
              color: 'var(--skin-ink)',
              border: '2px solid var(--skin-border)',
              borderRadius: 'var(--skin-radius)',
              boxShadow: 'var(--skin-shadow)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <h2
                className="text-xl font-extrabold uppercase"
                style={{ fontFamily: 'var(--skin-font-display)' }}
              >
                Edit: {editing.displayName}
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Close editor"
                className="cursor-pointer p-1.5"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-col gap-4 sm:flex-row">
              <div className="flex flex-col items-center gap-2">
                <ExerciseLoopSvg
                  style={editing.animStyle}
                  imageFrames={editImageFrames}
                  fkAnimation={editFkAnimation}
                  svgMarkup={editSvgMarkup}
                  svgFrames={editSvgFrames}
                  size={120}
                />
                <button
                  type="button"
                  disabled={animLoading}
                  onClick={() => void handleGenerateAnimations()}
                  className="inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-[11px] font-extrabold uppercase disabled:opacity-50"
                  style={{
                    backgroundColor: 'var(--skin-bg)',
                    border: '1.5px solid var(--skin-border)',
                    borderRadius: 'var(--skin-radius)',
                  }}
                >
                  {animLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Film className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {animOptions.length > 0 ? '+3 More Options' : '3 Animation Options'}
                  </span>
                </button>
              </div>

              <div className="flex-1 space-y-3">
                <label className="block space-y-1 text-xs font-bold uppercase">
                  <span>Display Name</span>
                  <input
                    type="text"
                    value={editName}
                    onChange={e => setEditName(e.target.value)}
                    className="w-full px-3 py-2 text-sm"
                    style={{
                      backgroundColor: 'var(--skin-bg)',
                      border: '1.5px solid var(--skin-border)',
                      borderRadius: 'var(--skin-radius)',
                    }}
                  />
                </label>

                <label className="block space-y-1 text-xs font-bold uppercase">
                  <span>Short Cue</span>
                  <input
                    type="text"
                    value={editCue}
                    onChange={e => setEditCue(e.target.value)}
                    className="w-full px-3 py-2 text-xs"
                    style={{
                      backgroundColor: 'var(--skin-bg)',
                      border: '1.5px solid var(--skin-border)',
                      borderRadius: 'var(--skin-radius)',
                    }}
                  />
                </label>

                <div className="space-y-1 text-xs font-bold uppercase">
                  <div className="flex items-center justify-between gap-2">
                    <span>Steps (one per line)</span>
                    <button
                      type="button"
                      disabled={notesLoading}
                      onClick={() => void handleRegenerateNotes()}
                      className="inline-flex cursor-pointer items-center gap-1 px-2 py-0.5 text-[10px] font-bold uppercase opacity-80 hover:opacity-100 disabled:opacity-40"
                      style={{
                        backgroundColor: 'var(--skin-bg)',
                        border: '1px solid var(--skin-border)',
                        borderRadius: 'var(--skin-radius)',
                      }}
                    >
                      {notesLoading ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <RefreshCw className="h-3 w-3" />
                      )}
                      <span>Regen Notes</span>
                    </button>
                  </div>
                  <textarea
                    rows={4}
                    value={editStepsText}
                    onChange={e => setEditStepsText(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-normal normal-case"
                    style={{
                      backgroundColor: 'var(--skin-bg)',
                      border: '1.5px solid var(--skin-border)',
                      borderRadius: 'var(--skin-radius)',
                    }}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase">
                  <span>Status:</span>
                  {(['pending', 'approved', 'rejected'] as ExerciseTriageStatus[]).map(st => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setEditStatus(st)}
                      className="cursor-pointer px-2.5 py-1 text-[11px] uppercase"
                      style={{
                        backgroundColor:
                          editStatus === st ? 'var(--skin-accent)' : 'var(--skin-bg)',
                        color: editStatus === st ? 'var(--skin-accent-ink)' : 'var(--skin-ink)',
                        border: '1.5px solid var(--skin-border)',
                        borderRadius: 'var(--skin-radius)',
                      }}
                    >
                      {st === 'pending' ? 'Triage' : st}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block space-y-1 text-xs font-bold uppercase">
                <span>Animation Prompt Hint (Optional)</span>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={promptHint}
                    onChange={e => setPromptHint(e.target.value)}
                    placeholder='e.g. "lying flat on bench, pressing barbell straight up from chest"'
                    className="min-w-0 flex-1 px-3 py-2 text-xs font-normal normal-case"
                    style={{
                      backgroundColor: 'var(--skin-bg)',
                      border: '1.5px solid var(--skin-border)',
                      borderRadius: 'var(--skin-radius)',
                    }}
                  />
                  <button
                    type="button"
                    disabled={animLoading}
                    onClick={() => void handleGenerateAnimations()}
                    className="inline-flex cursor-pointer items-center gap-1.5 px-3.5 py-2 text-[11px] font-extrabold uppercase disabled:opacity-50"
                    style={{
                      backgroundColor: 'var(--skin-accent)',
                      color: 'var(--skin-accent-ink)',
                      border: '1.5px solid var(--skin-border)',
                      borderRadius: 'var(--skin-radius)',
                    }}
                  >
                    {animLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Film className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {animOptions.length > 0 ? '+3 Animations' : 'Generate 3 Animations'}
                    </span>
                  </button>
                </div>
              </label>
            </div>

            <AnimationOptionPicker
              animStyle={editing.animStyle}
              options={animOptions}
              selectedFk={editFkAnimation}
              selectedMarkup={editSvgMarkup}
              selectedFrames={editSvgFrames}
              loading={animLoading}
              onSelect={opt => {
                setEditImageFrames(undefined);
                setEditFkAnimation(opt.fkAnimation);
                setEditSvgMarkup(opt.svgMarkup);
                setEditSvgFrames(opt.svgFrames);
              }}
              onDismiss={id => setAnimOptions(prev => prev.filter(o => o.id !== id))}
              onGenerateMore={() => void handleGenerateAnimations()}
              debugBatches={debugBatches}
            />

            {/* Hybrid Photo Flipbook Picker (free-exercise-db · 876 public-domain exercises) */}
            <div
              className="space-y-2.5 p-3"
              style={{
                backgroundColor: 'var(--skin-bg)',
                border: '1.5px solid var(--skin-border)',
                borderRadius: 'var(--skin-radius)',
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase">
                  <ImageIcon className="h-3.5 w-3.5" style={{ color: 'var(--skin-accent)' }} />
                  <span>Photo Flipbook Library (free-exercise-db)</span>
                </div>
                <form
                  onSubmit={e => {
                    e.preventDefault();
                    void searchFreeDb(freeDbQuery);
                  }}
                  className="flex items-center gap-1.5"
                >
                  <input
                    type="text"
                    value={freeDbQuery}
                    onChange={e => setFreeDbQuery(e.target.value)}
                    placeholder="Search 876 exercises…"
                    className="w-44 px-2 py-1 text-[11px] outline-none"
                    style={{
                      backgroundColor: 'var(--skin-surface)',
                      border: '1px solid var(--skin-border)',
                      borderRadius: 'var(--skin-radius)',
                    }}
                  />
                  <button
                    type="submit"
                    disabled={freeDbLoading}
                    className="cursor-pointer px-2.5 py-1 text-[10px] font-bold uppercase disabled:opacity-50"
                    style={{
                      backgroundColor: 'var(--skin-surface)',
                      border: '1px solid var(--skin-border)',
                      borderRadius: 'var(--skin-radius)',
                    }}
                  >
                    {freeDbLoading ? '…' : 'Search'}
                  </button>
                </form>
              </div>

              {freeDbLoading && freeDbResults.length === 0 ? (
                <p className="py-3 text-center text-[11px] opacity-70">Searching photo library…</p>
              ) : freeDbResults.length === 0 ? (
                <p className="py-2 text-center text-[11px] opacity-65">
                  No photo matches for &ldquo;{freeDbQuery}&rdquo;. Try a shorter search term (e.g.
                  &ldquo;Deadlift&rdquo;, &ldquo;Row&rdquo;, &ldquo;Box Jump&rdquo;).
                </p>
              ) : (
                <div className="grid max-h-48 grid-cols-3 gap-2 overflow-y-auto pr-1">
                  {freeDbResults.map(item => {
                    const isSelected =
                      Boolean(editImageFrames?.length) &&
                      editImageFrames?.[0] === item.imageFrames[0];
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setEditImageFrames(item.imageFrames);
                          setEditFkAnimation(undefined);
                        }}
                        className="relative flex cursor-pointer flex-col items-center gap-1.5 p-2 text-center transition"
                        style={{
                          backgroundColor: 'var(--skin-surface)',
                          border: isSelected
                            ? '2px solid var(--skin-accent)'
                            : '1.5px solid var(--skin-border)',
                          borderRadius: 'var(--skin-radius)',
                        }}
                      >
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
                        <ImageFlipbook frames={item.imageFrames} size={84} alt={item.name} />
                        <span className="line-clamp-2 text-[10px] font-bold leading-tight">
                          {item.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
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
                disabled={savingEdit}
                onClick={() => void handleSaveEdit()}
                className="inline-flex cursor-pointer items-center gap-1.5 px-4 py-2 text-xs font-bold uppercase disabled:opacity-50"
                style={{
                  backgroundColor: 'var(--skin-bg)',
                  border: '1.5px solid var(--skin-border)',
                  borderRadius: 'var(--skin-radius)',
                }}
              >
                <Save className="h-3.5 w-3.5" /> Save
              </button>
              <button
                type="button"
                disabled={savingEdit}
                onClick={() => void handleSaveEdit('approved')}
                className="inline-flex cursor-pointer items-center gap-1.5 px-4 py-2 text-xs font-extrabold uppercase disabled:opacity-50"
                style={{
                  backgroundColor: '#16a34a',
                  color: '#ffffff',
                  borderRadius: 'var(--skin-radius)',
                }}
              >
                {savingEdit ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Check className="h-3.5 w-3.5" />
                )}
                Save &amp; Approve
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Add Arbitrary Exercise Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/65 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Add arbitrary exercise"
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto p-5"
            style={{
              backgroundColor: 'var(--skin-surface)',
              color: 'var(--skin-ink)',
              border: '2px solid var(--skin-border)',
              borderRadius: 'var(--skin-radius)',
              boxShadow: 'var(--skin-shadow)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <h2
                className="text-xl font-extrabold uppercase"
                style={{ fontFamily: 'var(--skin-font-display)' }}
              >
                Add Arbitrary Exercise
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Close add exercise modal"
                className="cursor-pointer p-1.5"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-xs opacity-75">
              Enter one or more exercise names (one per line) to generate notes and animated SVGs
              straight into Triage for testing.
            </p>

            <div className="space-y-3">
              <label className="block space-y-1 text-xs font-bold uppercase">
                <span>Exercise Name(s) — one per line</span>
                <textarea
                  rows={3}
                  value={newExerciseNames}
                  onChange={e => setNewExerciseNames(e.target.value)}
                  placeholder={'Turkish Get-Up\nCossack Squat\nStanding Hamstring Stretch'}
                  className="w-full px-3 py-2 text-xs font-normal normal-case"
                  style={{
                    backgroundColor: 'var(--skin-bg)',
                    border: '1.5px solid var(--skin-border)',
                    borderRadius: 'var(--skin-radius)',
                  }}
                />
              </label>

              <label className="block space-y-1 text-xs font-bold uppercase">
                <span>Additional Generation Description (Optional)</span>
                <input
                  type="text"
                  value={newExerciseHint}
                  onChange={e => setNewExerciseHint(e.target.value)}
                  placeholder='e.g. "side profile, slow controlled tempo"'
                  className="w-full px-3 py-2 text-xs font-normal normal-case"
                  style={{
                    backgroundColor: 'var(--skin-bg)',
                    border: '1.5px solid var(--skin-border)',
                    borderRadius: 'var(--skin-radius)',
                  }}
                />
              </label>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] opacity-70">
                  {generatedResults.length > 0
                    ? `${generatedResults.length} generated this session`
                    : 'Each exercise is saved to Triage automatically.'}
                </span>
                <button
                  type="button"
                  disabled={generatingNew || !newExerciseNames.trim()}
                  onClick={() => void handleGenerateNewExercises()}
                  className="inline-flex cursor-pointer items-center gap-1.5 px-4 py-2 text-xs font-extrabold uppercase disabled:opacity-50"
                  style={{
                    backgroundColor: 'var(--skin-accent)',
                    color: 'var(--skin-accent-ink)',
                    border: '1.5px solid var(--skin-border)',
                    borderRadius: 'var(--skin-radius)',
                  }}
                >
                  {generatingNew ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  <span>{generatingNew ? 'Generating…' : 'Generate & Add to Triage'}</span>
                </button>
              </div>
            </div>

            {generatedResults.length > 0 && (
              <div className="space-y-2 border-t pt-3" style={{ borderColor: 'var(--skin-border)' }}>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider opacity-75">
                    Generated Results
                  </span>
                  <button
                    type="button"
                    onClick={() => setGeneratedResults([])}
                    className="cursor-pointer text-[10px] font-bold uppercase underline opacity-70 hover:opacity-100"
                  >
                    Clear list
                  </button>
                </div>
                <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                  {generatedResults.map((item, idx) => (
                    <div
                      key={`${item.inputName}-${idx}`}
                      className="flex flex-wrap items-center justify-between gap-3 p-2.5 text-xs"
                      style={{
                        backgroundColor: 'var(--skin-bg)',
                        border: '1.5px solid var(--skin-border)',
                        borderRadius: 'var(--skin-radius)',
                      }}
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        {item.exercise && (
                          <ExerciseLoopSvg
                            style={item.exercise.animStyle}
                            svgMarkup={item.exercise.svgMarkup}
                            svgFrames={item.exercise.svgFrames}
                            size={56}
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-extrabold uppercase">
                            {item.exercise?.displayName ?? item.inputName}
                          </div>
                          {item.status === 'ok' && item.exercise ? (
                            <p className="line-clamp-1 text-[11px] opacity-75">
                              {item.exercise.shortCue}
                            </p>
                          ) : (
                            <p className="text-[11px] font-bold text-red-500">{item.error}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {item.debug && (
                          <button
                            type="button"
                            onClick={() => setStandaloneDebug([item.debug!])}
                            className="inline-flex cursor-pointer items-center gap-1 px-2.5 py-1 text-[10px] font-bold uppercase"
                            style={{
                              backgroundColor: 'var(--skin-surface)',
                              border: '1px solid var(--skin-border)',
                              borderRadius: 'var(--skin-radius)',
                            }}
                          >
                            <Bug className="h-3 w-3" /> Debug
                          </button>
                        )}
                        {item.exercise && (
                          <button
                            type="button"
                            onClick={() => {
                              setShowAddModal(false);
                              openEditor(item.exercise!, item.debug);
                            }}
                            className="inline-flex cursor-pointer items-center gap-1 px-2.5 py-1 text-[10px] font-extrabold uppercase"
                            style={{
                              backgroundColor: 'var(--skin-accent)',
                              color: 'var(--skin-accent-ink)',
                              border: '1px solid var(--skin-border)',
                              borderRadius: 'var(--skin-radius)',
                            }}
                          >
                            <Edit3 className="h-3 w-3" /> Edit &amp; Triage
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {standaloneDebug && (
        <GenerationDebugModal
          batches={standaloneDebug}
          onClose={() => setStandaloneDebug(null)}
        />
      )}
    </div>
  );
}
