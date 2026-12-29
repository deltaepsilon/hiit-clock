'use client';

import Link from 'next/link';
import { CheckCircle2, Copy, Loader2, Plus, Send, Sparkles, Trash2, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '@/core/auth-provider';
import { newSessionEntry, renumberEntries } from '@/core/session-edits';
import {
  saveWorkoutSession,
  type CompletionStatus,
  type SessionPeriodEntry,
  type WorkoutSession,
} from '@/core/sessions-store';

export function SessionLogger({
  initialSession,
  isSaved = false,
  onSaved,
  onClose,
}: {
  initialSession: WorkoutSession;
  /** True when editing a log that is already in the history. */
  isSaved?: boolean;
  onSaved?: (session: WorkoutSession) => void;
  onClose?: () => void;
}) {
  const { user } = useAuth();
  const [session, setSession] = useState<WorkoutSession>(initialSession);
  const [undoSession, setUndoSession] = useState<WorkoutSession | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [chatHistory, setChatHistory] = useState<Array<{ role: 'user' | 'model'; text: string }>>(
    []
  );
  const [chatBusy, setChatBusy] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [hasChanges, setHasChanges] = useState(false);

  function changeSession(patch: Partial<WorkoutSession>) {
    setSession(prev => ({ ...prev, ...patch }));
    setSavedNotice(false);
    setHasChanges(true);
  }

  function changeSessionWithUndo(patch: Partial<WorkoutSession>) {
    setUndoSession(session);
    changeSession(patch);
  }

  function updateEntry(index: number, patch: Partial<SessionPeriodEntry>) {
    changeSession({
      entries: session.entries.map((e, i) => (i === index ? { ...e, ...patch } : e)),
    });
  }

  function addSetAfter(index: number) {
    const { periodId: _periodId, notes: _notes, ...copied } = session.entries[index] ?? {};
    changeSessionWithUndo({
      entries: renumberEntries(session.entries.toSpliced(index + 1, 0, newSessionEntry(copied))),
    });
  }

  function removeSet(index: number) {
    changeSessionWithUndo({ entries: renumberEntries(session.entries.toSpliced(index, 1)) });
  }

  function markAllCompleted() {
    changeSessionWithUndo({
      entries: session.entries.map(e => ({
        ...e,
        status: 'completed',
        actualReps: e.actualReps ?? e.targetReps,
      })),
    });
  }

  function handleClose() {
    if (hasChanges && !window.confirm('Close without saving your changes?')) return;
    onClose?.();
  }

  async function handleChatLog() {
    const trimmed = chatInput.trim();
    if (!trimmed || chatBusy) return;
    const nextHistory = [...chatHistory, { role: 'user' as const, text: trimmed }];
    setChatHistory(nextHistory);
    setChatInput('');
    setChatBusy(true);
    setChatError(null);
    try {
      const res = await fetch('/api/ai/workout-log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session, messages: nextHistory }),
      });
      const data = (await res.json()) as {
        assistantMessage?: string;
        sessionNotes?: string;
        updatedEntries?: SessionPeriodEntry[];
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'Log update failed');
      if (data.updatedEntries || data.sessionNotes) {
        changeSessionWithUndo({
          notes: data.sessionNotes ?? session.notes,
          entries: data.updatedEntries ?? session.entries,
        });
      }
      setChatHistory(prev => [
        ...prev,
        { role: 'model', text: data.assistantMessage || 'Updated your workout log.' },
      ]);
    } catch (err) {
      // Give the words back so the user can change them.
      setChatHistory(chatHistory);
      setChatInput(trimmed);
      setChatError(err instanceof Error ? err.message : 'Chat update failed');
    } finally {
      setChatBusy(false);
    }
  }

  async function handleSave() {
    setSaving(true);
    setSaveError(null);
    try {
      const saved = await saveWorkoutSession({ user, session });
      setSavedNotice(true);
      setHasChanges(false);
      onSaved?.(saved);
    } catch {
      setSaveError('Saved on this device only. Try again to save it to your account.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="space-y-4 p-4"
      style={{
        backgroundColor: 'var(--skin-surface)',
        color: 'var(--skin-ink)',
        border: '1.5px solid var(--skin-border)',
        borderRadius: 'var(--skin-radius)',
        boxShadow: 'var(--skin-shadow)',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            className="text-xl font-extrabold uppercase"
            style={{ fontFamily: 'var(--skin-font-display)' }}
          >
            {isSaved ? 'Edit Log' : 'Log Workout'}
          </h2>
          <input
            type="text"
            value={session.timerName}
            onChange={e => changeSession({ timerName: e.target.value })}
            aria-label="Workout name"
            className="w-full border-b bg-transparent py-1 text-sm font-bold outline-none"
            style={{ borderColor: 'var(--skin-border)' }}
          />
          <p className="text-xs opacity-70">
            Tell the coach what you did, or fill in each set below.
          </p>
        </div>
        <button
          type="button"
          onClick={markAllCompleted}
          className="inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase"
          style={{
            backgroundColor: 'var(--skin-bg)',
            border: '1.5px solid var(--skin-border)',
            borderRadius: 'var(--skin-radius)',
          }}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>Mark All Complete</span>
        </button>
      </div>

      {/* Chat log editor */}
      <div
        className="space-y-2 p-3"
        style={{
          backgroundColor: 'var(--skin-bg)',
          border: '1px solid var(--skin-border)',
          borderRadius: 'var(--skin-radius)',
        }}
      >
        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase">
          <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--skin-accent)' }} />
          <span>Log or Fine-Tune via Chat</span>
        </div>
        {chatHistory.length > 0 && (
          <div className="max-h-40 space-y-1 overflow-y-auto text-xs">
            {chatHistory.map((m, i) => (
              <div key={i} className="opacity-85">
                <b>{m.role === 'user' ? 'You:' : 'Coach:'}</b> {m.text}
              </div>
            ))}
          </div>
        )}
        {chatError && <div className="text-xs text-[#df2935]">{chatError}</div>}
        <form
          onSubmit={e => {
            e.preventDefault();
            void handleChatLog();
          }}
          className="flex flex-wrap justify-end gap-2"
        >
          <textarea
            rows={2}
            value={chatInput}
            onChange={e => setChatInput(e.target.value)}
            onKeyDown={e => {
              if (e.key !== 'Enter' || e.shiftKey) return;
              e.preventDefault();
              void handleChatLog();
            }}
            placeholder='e.g. "3 sets of 10 pullups, then 2 sets of 8"'
            aria-label="Describe what you did"
            enterKeyHint="send"
            className="w-full resize-none px-2.5 py-2 text-base outline-none"
            style={{
              backgroundColor: 'var(--skin-surface)',
              color: 'var(--skin-ink)',
              border: '1px solid var(--skin-border)',
              borderRadius: 'var(--skin-radius)',
            }}
          />
          {undoSession && (
            <button
              type="button"
              onClick={() => {
                changeSession(undoSession);
                setUndoSession(null);
              }}
              aria-label="Undo"
              className="cursor-pointer px-2 py-1.5"
              style={{ border: '1px solid var(--skin-border)', borderRadius: 'var(--skin-radius)' }}
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="submit"
            disabled={chatBusy || !chatInput.trim()}
            className="inline-flex cursor-pointer items-center gap-1 px-3 py-1.5 text-xs font-bold uppercase disabled:opacity-40"
            style={{
              backgroundColor: 'var(--skin-accent)',
              color: 'var(--skin-accent-ink)',
              borderRadius: 'var(--skin-radius)',
            }}
          >
            {chatBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            <span>Apply</span>
          </button>
        </form>
      </div>

      {/* Per-period entries */}
      <div className={`space-y-2 ${isSaved ? '' : 'max-h-72 overflow-y-auto pr-1'}`}>
        {session.entries.map((entry, idx) => (
          <div
            key={`${entry.periodId}-${idx}`}
            className="space-y-2 p-2.5 text-xs"
            style={{
              backgroundColor: 'var(--skin-bg)',
              border: '1px solid var(--skin-border)',
              borderRadius: 'var(--skin-radius)',
            }}
          >
            <div className="space-y-1.5">
              <div className="flex items-center gap-1 font-bold">
                #{idx + 1}
                <input
                  type="text"
                  value={entry.periodName}
                  onChange={e => updateEntry(idx, { periodName: e.target.value, exerciseSlug: undefined })}
                  aria-label={`Exercise for set ${idx + 1}`}
                  className="min-w-0 flex-1 bg-transparent font-bold outline-none"
                />
                <button
                  type="button"
                  onClick={() => addSetAfter(idx)}
                  aria-label={`Copy set ${idx + 1}`}
                  className="cursor-pointer p-1.5 opacity-70"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => removeSet(idx)}
                  aria-label={`Remove set ${idx + 1}`}
                  className="cursor-pointer p-1.5 opacity-70"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex gap-1">
                {(['completed', 'partial', 'skipped'] as CompletionStatus[]).map(st => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => updateEntry(idx, { status: st })}
                    className="cursor-pointer rounded px-2 py-0.5 text-[10px] font-bold uppercase"
                    style={{
                      backgroundColor: entry.status === st ? 'var(--skin-accent)' : 'transparent',
                      color: entry.status === st ? 'var(--skin-accent-ink)' : 'var(--skin-ink)',
                      border: '1px solid var(--skin-border)',
                    }}
                  >
                    {st === 'completed' ? 'Full' : st}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                min={0}
                value={entry.actualReps ?? ''}
                onChange={e =>
                  updateEntry(idx, {
                    actualReps: e.target.value === '' ? undefined : Number(e.target.value),
                  })
                }
                placeholder={entry.targetReps ? `Reps (${entry.targetReps})` : 'Reps'}
                className="px-2 py-1 text-xs outline-none"
                style={{
                  backgroundColor: 'var(--skin-surface)',
                  border: '1px solid var(--skin-border)',
                  borderRadius: 'var(--skin-radius)',
                }}
              />
              <div className="flex gap-1">
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  value={entry.weight ?? ''}
                  onChange={e =>
                    updateEntry(idx, {
                      weight: e.target.value === '' ? undefined : Number(e.target.value),
                    })
                  }
                  placeholder="Weight"
                  className="w-full px-2 py-1 text-xs outline-none"
                  style={{
                    backgroundColor: 'var(--skin-surface)',
                    border: '1px solid var(--skin-border)',
                    borderRadius: 'var(--skin-radius)',
                  }}
                />
                <button
                  type="button"
                  onClick={() =>
                    updateEntry(idx, { weightUnit: entry.weightUnit === 'lb' ? 'kg' : 'lb' })
                  }
                  className="cursor-pointer px-1.5 text-[10px] font-bold uppercase"
                  style={{
                    border: '1px solid var(--skin-border)',
                    borderRadius: 'var(--skin-radius)',
                  }}
                >
                  {entry.weightUnit}
                </button>
              </div>
              <input
                type="text"
                value={entry.notes ?? ''}
                onChange={e => updateEntry(idx, { notes: e.target.value })}
                placeholder="Notes"
                className="px-2 py-1 text-xs outline-none"
                style={{
                  backgroundColor: 'var(--skin-surface)',
                  border: '1px solid var(--skin-border)',
                  borderRadius: 'var(--skin-radius)',
                }}
              />
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => addSetAfter(session.entries.length - 1)}
        className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold uppercase"
        style={{ border: '1.5px dashed var(--skin-border)', borderRadius: 'var(--skin-radius)' }}
      >
        <Plus className="h-3.5 w-3.5" /> Add a set
      </button>

      {saveError && <p className="text-xs font-semibold text-[#df2935]">{saveError}</p>}
      <div className="flex items-center justify-between gap-2 pt-1">
        {savedNotice ? (
          <span className="text-xs font-bold text-[#109648]">
            Saved.{' '}
            {!isSaved && (
              <Link href="/history" className="underline">
                Open Workout Log
              </Link>
            )}
          </span>
        ) : (
          <span className="text-[11px] opacity-70">
            {session.entries.length} {session.entries.length === 1 ? 'set' : 'sets'}
            {hasChanges || !isSaved ? ' · Not saved yet' : ''}
          </span>
        )}
        <div className="flex gap-2">
          {onClose && (
            <button
              type="button"
              onClick={handleClose}
              className="cursor-pointer px-4 py-2 text-xs font-bold uppercase"
              style={{ border: '1.5px solid var(--skin-border)', borderRadius: 'var(--skin-radius)' }}
            >
              Close
            </button>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="cursor-pointer px-5 py-2 text-xs font-extrabold uppercase"
            style={{
              backgroundColor: 'var(--skin-accent)',
              color: 'var(--skin-accent-ink)',
              border: '1.5px solid var(--skin-border)',
              borderRadius: 'var(--skin-radius)',
            }}
          >
            {saving ? 'Saving...' : 'Save Log'}
          </button>
        </div>
      </div>
    </div>
  );
}
