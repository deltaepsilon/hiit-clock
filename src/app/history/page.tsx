'use client';

import Link from 'next/link';
import { ArrowLeft, Calendar, Pencil, Plus, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ExerciseProgress } from '@/components/exercise-progress';
import { SessionLogger } from '@/components/session-logger';
import { useAuth } from '@/core/auth-provider';
import { lastWeek, statsByExercise } from '@/core/session-stats';
import {
  createBlankSession,
  deleteWorkoutSession,
  fetchUserSessions,
  loadLocalSessions,
  mergeSessions,
  type WorkoutSession,
} from '@/core/sessions-store';
import { formatTimeMMSS } from '@/core/timer-math';

type Tab = 'workouts' | 'exercises';

const CARD = {
  backgroundColor: 'var(--skin-surface)',
  border: '1.5px solid var(--skin-border)',
  borderRadius: 'var(--skin-radius)',
};

function describeSession({ entries, totalSecondsElapsed }: WorkoutSession): string {
  const done = entries.filter(e => e.status !== 'skipped').length;
  const partial = entries.filter(e => e.status === 'partial').length;
  return [
    totalSecondsElapsed > 0 && formatTimeMMSS(totalSecondsElapsed),
    `${done}/${entries.length} sets`,
    partial > 0 && `${partial} partial`,
  ]
    .filter(Boolean)
    .join(' · ');
}

export default function HistoryPage() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newSession, setNewSession] = useState<WorkoutSession | null>(null);
  const [tab, setTab] = useState<Tab>('workouts');
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const local = loadLocalSessions(user);
    setSessions(local);
    setLoadFailed(false);
    if (user && !user.isAnonymous) {
      fetchUserSessions(user.uid)
        .then(remote => {
          if (!cancelled) setSessions(mergeSessions(local, remote));
        })
        .catch(() => {
          if (!cancelled) setLoadFailed(true);
        });
    }
    return () => {
      cancelled = true;
    };
  }, [user]);

  const week = useMemo(() => lastWeek(sessions), [sessions]);
  const exerciseStats = useMemo(() => statsByExercise(sessions), [sessions]);

  async function handleDelete(session: WorkoutSession) {
    if (!window.confirm(`Delete the log for "${session.timerName}"?`)) return;
    await deleteWorkoutSession({ user, sessionId: session.id });
    setSessions(prev => prev.filter(s => s.id !== session.id));
  }

  function handleSaved(saved: WorkoutSession) {
    setSessions(prev => mergeSessions(prev, [saved]));
  }

  return (
    <div
      className="min-h-screen"
      style={{ backgroundColor: 'var(--skin-bg)', color: 'var(--skin-ink)' }}
    >
      <div className="mx-auto max-w-2xl space-y-4 px-4 pb-20 pt-4">
        <header className="flex items-center justify-between gap-3">
          <Link href="/dashboard" aria-label="Back" className="p-2">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <h1
            className="flex-1 text-2xl font-extrabold uppercase"
            style={{ fontFamily: 'var(--skin-font-display)' }}
          >
            Workout Log
          </h1>
          <button
            type="button"
            onClick={() => setNewSession(createBlankSession())}
            disabled={Boolean(newSession)}
            className="inline-flex cursor-pointer items-center gap-1 px-3 py-2 text-xs font-extrabold uppercase disabled:opacity-40"
            style={{
              backgroundColor: 'var(--skin-accent)',
              color: 'var(--skin-accent-ink)',
              borderRadius: 'var(--skin-radius)',
            }}
          >
            <Plus className="h-3.5 w-3.5" /> Log a workout
          </button>
        </header>

        {loadFailed && (
          <p className="text-xs font-semibold text-[#df2935]">
            Could not load your account&rsquo;s logs. Showing the ones on this device.
          </p>
        )}

        {newSession && (
          <SessionLogger
            initialSession={newSession}
            onSaved={saved => {
              handleSaved(saved);
              setNewSession(null);
            }}
            onClose={() => setNewSession(null)}
          />
        )}

        {sessions.length === 0 ? (
          !newSession && (
            <div className="p-8 text-center text-sm opacity-75" style={CARD}>
              No workouts logged yet. Finish a timer, tap LOG while one is playing, or use
              &ldquo;Log a workout&rdquo; above.
            </div>
          )
        ) : (
          <>
            <section className="p-3.5" style={CARD}>
              <h2 className="mb-2 text-[11px] font-extrabold uppercase opacity-75">Last 7 days</h2>
              <dl className="grid grid-cols-4 gap-2 text-center">
                {[
                  ['Workouts', week.workouts],
                  ['Sets', week.sets],
                  ['Reps', week.reps],
                  ['Minutes', Math.round(week.seconds / 60)],
                ].map(([label, value]) => (
                  <div key={label} className="flex flex-col-reverse">
                    <dt className="text-[11px] opacity-75">{label}</dt>
                    <dd className="font-mono text-xl font-black">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <div className="grid grid-cols-2 gap-2" role="tablist">
              {(['workouts', 'exercises'] as const).map(name => (
                <button
                  key={name}
                  type="button"
                  role="tab"
                  aria-selected={tab === name}
                  onClick={() => setTab(name)}
                  className="cursor-pointer py-2.5 text-xs font-extrabold uppercase"
                  style={{
                    ...CARD,
                    backgroundColor: tab === name ? 'var(--skin-accent)' : 'var(--skin-surface)',
                    color: tab === name ? 'var(--skin-accent-ink)' : 'var(--skin-ink)',
                  }}
                >
                  {name === 'workouts' ? 'By workout' : 'By exercise'}
                </button>
              ))}
            </div>

            {tab === 'exercises' && <ExerciseProgress stats={exerciseStats} />}

            {tab === 'workouts' && (
              <div className="space-y-2.5">
                {sessions.map(session =>
                  editingId === session.id ? (
                    <SessionLogger
                      key={session.id}
                      initialSession={session}
                      isSaved
                      onSaved={handleSaved}
                      onClose={() => setEditingId(null)}
                    />
                  ) : (
                    <div
                      key={session.id}
                      className="flex items-center justify-between gap-2 p-3.5"
                      style={CARD}
                    >
                      <button
                        type="button"
                        onClick={() => setEditingId(session.id)}
                        className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-extrabold">
                            {session.timerName}
                          </span>
                          <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs opacity-75">
                            <Calendar className="h-3 w-3" />
                            {new Date(session.completedAt).toLocaleDateString()} ·{' '}
                            {describeSession(session)}
                          </span>
                        </span>
                        <Pencil className="h-4 w-4 shrink-0 opacity-65" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(session)}
                        aria-label={`Delete ${session.timerName}`}
                        className="cursor-pointer p-1.5 opacity-65 hover:opacity-100"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
