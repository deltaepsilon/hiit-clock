'use client';

import { CheckCircle2, Loader2, Send, Sparkles, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '@/core/auth-provider';
import {
  saveWorkoutSession,
  type CompletionStatus,
  type SessionPeriodEntry,
  type WorkoutSession,
} from '@/core/sessions-store';

export function SessionLogger({
  initialSession,
  onSaved,
  onClose,
}: {
  initialSession: WorkoutSession;
  onSaved?: (session: WorkoutSession) => void;
  onClose?: () => void;
}) {
  const { user } = useAuth();
  const [session, setSession] = useState<WorkoutSession>(initialSession);
  const [undoEntries, setUndoEntries] = useState<SessionPeriodEntry[] | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [chatHistory, setChatHistory] = useState<Array<{ role: 'user' | 'model'; text: string }>>(
    []
  );
  const [chatBusy, setChatBusy] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  function updateEntry(index: number, patch: Partial<SessionPeriodEntry>) {
    setSession(prev => ({
      ...prev,
      entries: prev.entries.map((e, i) => (i === index ? { ...e, ...patch } : e)),
    }));
    setSavedNotice(false);
  }

  function markAllCompleted() {
    setUndoEntries(session.entries);
    setSession(prev => ({
      ...prev,
      entries: prev.entries.map(e => ({
        ...e,
        status: 'completed',
        actualReps: e.actualReps ?? e.targetReps,
      })),
    }));
    setSavedNotice(false);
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
      if (Array.isArray(data.updatedEntries)) {
        setUndoEntries(session.entries);
        setSession(prev => ({
          ...prev,
          notes: data.sessionNotes ?? prev.notes,
          entries: data.updatedEntries!,
        }));
      }
      setChatHistory(prev => [
        ...prev,
        { role: 'model', text: data.assistantMessage || 'Updated your workout log.' },
      ]);
      setSavedNotice(false);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Chat update failed');
    } finally {
      setChatBusy(false);
    }
  }

  async function handleSave() {
    setSaving(true);
    try {
      const saved = await saveWorkoutSession({ user, session });
      setSavedNotice(true);
      onSaved?.(saved);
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
            Log Workout: {session.timerName}
          </h2>
          <p className="text-xs opacity-70">
            Mark each set full, partial, or skipped — or describe what you did in chat.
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
          <div className="max-h-28 space-y-1 overflow-y-auto text-xs">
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
          className="flex gap-2"
        >
          <input
            type="text"
            value={chatInput}
            onChange={e => setChatInput(e.target.value)}
            placeholder='e.g. "Last 3 sets were only 2 pullups" or "all at 10lbs, set 4 partial 3 reps at 5lbs"'
            className="flex-1 px-2.5 py-1.5 text-xs outline-none"
            style={{
              backgroundColor: 'var(--skin-surface)',
              color: 'var(--skin-ink)',
              border: '1px solid var(--skin-border)',
              borderRadius: 'var(--skin-radius)',
            }}
          />
          {undoEntries && (
            <button
              type="button"
              onClick={() => {
                setSession(prev => ({ ...prev, entries: undoEntries }));
                setUndoEntries(null);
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
      <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold">
                #{idx + 1} {entry.periodName}
              </span>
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

      <div className="flex items-center justify-between gap-2 pt-1">
        {savedNotice ? (
          <span className="text-xs font-bold text-[#109648]">Session saved to History!</span>
        ) : (
          <span className="text-[11px] opacity-70">{session.entries.length} work sets</span>
        )}
        <div className="flex gap-2">
          {onClose && (
            <button
              type="button"
              onClick={onClose}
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
