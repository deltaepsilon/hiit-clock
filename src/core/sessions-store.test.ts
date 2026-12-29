import { describe, expect, test } from 'bun:test';
import type { User } from 'firebase/auth';
import { visibleSessions, type WorkoutSession } from './sessions-store';

const log = (id: string, completedAt: number, ownerId?: string): WorkoutSession => ({
  id,
  ownerId,
  timerId: 'deleted-timer',
  timerName: 'Workout',
  startedAt: completedAt,
  completedAt,
  totalSecondsElapsed: 0,
  entries: [],
});

describe('visibleSessions', () => {
  const guest = log('guest', 1);
  const mine = log('mine', 2, 'me');
  const theirs = log('theirs', 3, 'them');

  test('shows an account its own logs and the ones saved without signing in', () => {
    expect(visibleSessions([guest, mine, theirs], { uid: 'me' } as User)).toEqual([mine, guest]);
  });

  test('hides every account’s logs once signed out', () => {
    expect(visibleSessions([guest, mine, theirs], null)).toEqual([guest]);
  });
});
