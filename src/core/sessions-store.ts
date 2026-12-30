'use client';

import type { User } from 'firebase/auth';
import { collection, deleteDoc, doc, getDocsFromServer, setDoc } from 'firebase/firestore';
import { getFirebaseClients } from '@/lib/firebase';
import { hasExercise } from './period-exercise';
import type { Timer } from './types';

export type CompletionStatus = 'completed' | 'partial' | 'skipped';

export interface SessionPeriodEntry {
  periodIndex: number;
  periodId: string;
  periodName: string;
  exerciseSlug?: string;
  status: CompletionStatus;
  targetReps?: number;
  actualReps?: number;
  weight?: number;
  weightUnit: 'lb' | 'kg';
  durationSeconds: number;
  notes?: string;
}

export interface WorkoutSession {
  id: string;
  /** The account that saved it. Unset for logs saved without signing in. */
  ownerId?: string;
  timerId: string;
  timerName: string;
  gymId?: string;
  startedAt: number;
  completedAt: number;
  totalSecondsElapsed: number;
  notes?: string;
  entries: SessionPeriodEntry[];
}

const LOCAL_SESSIONS_KEY = 'hiit-sessions';

function readLocalSessions(): Record<string, WorkoutSession> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_SESSIONS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, WorkoutSession>) : {};
  } catch {
    return {};
  }
}

function writeLocalSessions(map: Record<string, WorkoutSession>) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_SESSIONS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function createSessionFromTimer(
  timer: Timer,
  totalSecondsElapsed: number,
  defaultStatus: CompletionStatus = 'completed'
): WorkoutSession {
  const now = Date.now();
  const id =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().slice(0, 12)
      : `sess-${now}`;
  const workPeriods = timer.periods.filter(hasExercise);

  return {
    id,
    timerId: timer.id,
    timerName: timer.name,
    gymId: timer.gymId,
    startedAt: now - Math.round(totalSecondsElapsed * 1000),
    completedAt: now,
    totalSecondsElapsed: Math.round(totalSecondsElapsed),
    entries: workPeriods.map((p, idx) => ({
      periodIndex: idx,
      periodId: p.id || `p-${idx}`,
      periodName: p.name,
      exerciseSlug: p.exerciseSlug,
      status: defaultStatus,
      targetReps: p.targetReps,
      actualReps: defaultStatus === 'completed' ? p.targetReps : undefined,
      weightUnit: 'lb',
      durationSeconds: p.totalSeconds,
    })),
  };
}

/** A log for a workout done without a timer. */
export function createBlankSession(): WorkoutSession {
  const now = Date.now();
  return {
    id: crypto.randomUUID().slice(0, 12),
    timerId: '',
    timerName: 'Workout',
    startedAt: now,
    completedAt: now,
    totalSecondsElapsed: 0,
    entries: [],
  };
}

/** Combines this device's logs with the account's, which win when both have one. */
export function mergeSessions(
  local: WorkoutSession[],
  remote: WorkoutSession[]
): WorkoutSession[] {
  const byId = new Map([...local, ...remote].map(session => [session.id, session]));
  return [...byId.values()].sort((a, b) => b.completedAt - a.completedAt);
}

/** Leaves out logs that another account saved on this device. */
export function visibleSessions(sessions: WorkoutSession[], user: User | null): WorkoutSession[] {
  return sessions
    .filter(s => !s.ownerId || s.ownerId === user?.uid)
    .sort((a, b) => b.completedAt - a.completedAt);
}

export function loadLocalSessions(user: User | null): WorkoutSession[] {
  return visibleSessions(Object.values(readLocalSessions()), user);
}

/** Marks this device's copies of an account's logs as belonging to that account. */
function claimLocalSessions(uid: string, ids: string[]) {
  const local = readLocalSessions();
  const unclaimed = ids.filter(id => local[id] && !local[id].ownerId);
  if (unclaimed.length === 0) return;
  for (const id of unclaimed) local[id] = { ...local[id], ownerId: uid };
  writeLocalSessions(local);
}

export async function fetchUserSessions(uid: string): Promise<WorkoutSession[]> {
  const { db } = getFirebaseClients();
  const snap = await getDocsFromServer(collection(db, 'users', uid, 'sessions'));
  claimLocalSessions(
    uid,
    snap.docs.map(d => d.id)
  );
  return snap.docs
    .map(d => ({ ...(d.data() as WorkoutSession), id: d.id }))
    .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));
}

/** Moves logs saved on this device without signing in to the account that signed in. */
export async function copyGuestSessions(user: User): Promise<void> {
  const getGuestSessions = () => Object.values(readLocalSessions()).filter(s => !s.ownerId);
  if (user.isAnonymous || getGuestSessions().length === 0) return;

  // Claims logs the account already has, so an old copy here can't replace a newer one there.
  await fetchUserSessions(user.uid);

  const { db } = getFirebaseClients();
  const results = await Promise.allSettled(
    getGuestSessions().map(async guest => {
      const session: WorkoutSession = { ...guest, ownerId: user.uid };
      await setDoc(
        doc(db, 'users', user.uid, 'sessions', session.id),
        JSON.parse(JSON.stringify(session))
      );
      claimLocalSessions(user.uid, [session.id]);
    })
  );
  const failed = results.find(r => r.status === 'rejected');
  if (failed) throw failed.reason;
}

export async function saveWorkoutSession({
  user,
  session: edited,
}: {
  user: User | null;
  session: WorkoutSession;
}): Promise<WorkoutSession> {
  const session = user && !user.isAnonymous ? { ...edited, ownerId: user.uid } : edited;
  const local = readLocalSessions();
  local[session.id] = session;
  writeLocalSessions(local);

  if (user && !user.isAnonymous) {
    const { db } = getFirebaseClients();
    await setDoc(
      doc(db, 'users', user.uid, 'sessions', session.id),
      JSON.parse(JSON.stringify(session))
    );
  }
  return session;
}

export async function deleteWorkoutSession({
  user,
  sessionId,
}: {
  user: User | null;
  sessionId: string;
}): Promise<void> {
  const local = readLocalSessions();
  delete local[sessionId];
  writeLocalSessions(local);

  if (user && !user.isAnonymous) {
    const { db } = getFirebaseClients();
    await deleteDoc(doc(db, 'users', user.uid, 'sessions', sessionId));
  }
}
