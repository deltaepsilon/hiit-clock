'use client';

import Link from 'next/link';
import { ArrowLeft, Calendar, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SessionLogger } from '@/components/session-logger';
import { useAuth } from '@/core/auth-provider';
import {
  deleteWorkoutSession,
  fetchUserSessions,
  loadLocalSessions,
  type WorkoutSession,
} from '@/core/sessions-store';
import { formatTimeMMSS } from '@/core/timer-math';

export default function HistoryPage() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [activeSession, setActiveSession] = useState<WorkoutSession | null>(null);

  useEffect(() => {
    const local = loadLocalSessions();
    if (user && !user.isAnonymous) {
      fetchUserSessions(user.uid)
        .then(remote => setSessions(remote.length > 0 ? remote : local))
        .catch(() => setSessions(local));
    } else {
      setSessions(local);
    }
  }, [user]);

  async function handleDelete(id: string) {
    await deleteWorkoutSession({ user, sessionId: id });
    setSessions(prev => prev.filter(s => s.id !== id));
    if (activeSession?.id === id) setActiveSession(null);
  }

  return (
    <div
      className="min-h-screen"
      style={{ backgroundColor: 'var(--skin-bg)', color: 'var(--skin-ink)' }}
    >
      <div className="mx-auto max-w-2xl space-y-5 px-4 pb-20 pt-4">
        <header className="flex items-center justify-between gap-3">
          <Link href="/dashboard" aria-label="Back" className="p-2">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <h1
            className="flex-1 text-2xl font-extrabold uppercase"
            style={{ fontFamily: 'var(--skin-font-display)' }}
          >
            Workout History
          </h1>
          <Link href="/gyms" className="text-xs font-bold underline">
            My Gyms
          </Link>
        </header>

        {activeSession && (
          <SessionLogger
            key={activeSession.id}
            initialSession={activeSession}
            onSaved={updated => {
              setSessions(prev => prev.map(s => (s.id === updated.id ? updated : s)));
              setActiveSession(updated);
            }}
            onClose={() => setActiveSession(null)}
          />
        )}

        {sessions.length === 0 ? (
          <div
            className="p-8 text-center text-sm opacity-75"
            style={{
              backgroundColor: 'var(--skin-surface)',
              border: '1.5px solid var(--skin-border)',
              borderRadius: 'var(--skin-radius)',
            }}
          >
            No completed workouts logged yet. Finish a timer (or tap &ldquo;Log Workout&rdquo; on
            the player) to record reps, weights, and partial sets.
          </div>
        ) : (
          <div className="space-y-2.5">
            {sessions.map(s => {
              const fullCount = s.entries.filter(e => e.status === 'completed').length;
              const partialCount = s.entries.filter(e => e.status === 'partial').length;
              return (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-3 p-3.5"
                  style={{
                    backgroundColor: 'var(--skin-surface)',
                    border:
                      activeSession?.id === s.id
                        ? '2px solid var(--skin-accent)'
                        : '1.5px solid var(--skin-border)',
                    borderRadius: 'var(--skin-radius)',
                    boxShadow: 'var(--skin-shadow)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setActiveSession(s)}
                    className="min-w-0 flex-1 cursor-pointer text-left"
                  >
                    <div className="truncate text-sm font-extrabold">{s.timerName}</div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs opacity-75">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {new Date(s.completedAt).toLocaleDateString()}
                      </span>
                      <span>· {formatTimeMMSS(s.totalSecondsElapsed)}</span>
                      <span>
                        · {fullCount}/{s.entries.length} full
                        {partialCount > 0 ? `, ${partialCount} partial` : ''}
                      </span>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(s.id)}
                    aria-label="Delete session"
                    className="cursor-pointer p-1.5 opacity-65 hover:opacity-100"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
