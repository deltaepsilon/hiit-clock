import { describe, expect, test } from 'bun:test';
import { applySessionEdits, newSessionEntry, parseSessionEdits } from './session-edits';
import { describeSets, lastWeek, statsByExercise } from './session-stats';
import type { SessionPeriodEntry, WorkoutSession } from './sessions-store';

function entry(periodName: string, patch: Partial<SessionPeriodEntry> = {}) {
  return newSessionEntry({ periodName, durationSeconds: 100, ...patch });
}

function reps(entries: SessionPeriodEntry[]) {
  return entries.map(({ periodName, actualReps }) => [periodName, actualReps]);
}

const PULL_UPS = {
  type: 'record',
  exercise: 'pullups',
  groups: [{ sets: 3, reps: 10 }, { sets: 2, reps: 8 }],
};

function apply(entries: SessionPeriodEntry[], edits: unknown[], message?: string) {
  return applySessionEdits(entries, parseSessionEdits(edits, entries.length), message);
}

describe('recording an exercise', () => {
  const [a, b] = [10, 8];

  test('splits one period into five sets and shares its time', () => {
    const { entries } = apply([entry('Pull-Ups', { exerciseSlug: 'pull-up' }), entry('Plank')], [PULL_UPS]);
    expect(entries.map(e => [e.periodName, e.actualReps, e.exerciseSlug, e.durationSeconds])).toEqual([
      ['Pull-Ups', a, 'pull-up', 20],
      ['Pull-Ups', a, 'pull-up', 20],
      ['Pull-Ups', a, 'pull-up', 20],
      ['Pull-Ups', b, 'pull-up', 20],
      ['Pull-Ups', b, 'pull-up', 20],
      ['Plank', undefined, undefined, 100],
    ]);
    expect(entries.map(e => e.periodIndex)).toEqual([0, 1, 2, 3, 4, 5]);
  });

  test('fills matching lines between other exercises', () => {
    const log = [entry('Pull-Ups'), entry('Push-Ups'), entry('Pull-Ups'), entry('Push-Ups')];
    expect(reps(apply(log, [PULL_UPS]).entries)).toEqual([
      ['Pull-Ups', a],
      ['Push-Ups', undefined],
      ['Pull-Ups', a],
      ['Pull-Ups', a],
      ['Pull-Ups', b],
      ['Pull-Ups', b],
      ['Push-Ups', undefined],
    ]);
  });

  test('marks planned sets that were not done as skipped', () => {
    const log = Array.from({ length: 6 }, () => entry('Pull-Ups', { targetReps: 10, actualReps: 10 }));
    expect(apply(log, [PULL_UPS]).entries.map(e => [e.status, e.actualReps])).toEqual([
      ...Array(3).fill(['completed', a]),
      ...Array(2).fill(['completed', b]),
      ['skipped', undefined],
    ]);
  });

  test('names unnamed lines, and adds to a log without the exercise', () => {
    const five = [a, a, a, b, b].map(count => ['pullups', count]);
    expect(reps(apply([entry('Work'), entry('Round 2')], [PULL_UPS]).entries)).toEqual(five as never);
    expect(reps(apply([], [PULL_UPS]).entries)).toEqual(five as never);
    expect(reps(apply([entry('Plank')], [PULL_UPS]).entries)).toEqual([['Plank', undefined], ...five] as never);
  });

  test('does not erase an exercise the user did not mention', () => {
    const edits = [PULL_UPS, { type: 'remove', from: 1, to: 2 }];
    const log = [entry('Pull-Ups'), entry('Plank')];
    const guarded = apply(log, edits, 'five sets of pullups');
    expect(guarded.entries.length).toBe(6);
    expect(guarded.kept).toEqual(['Plank']);
    expect(apply(log, edits, 'pullups instead of planks').entries.length).toBe(5);
  });
});

describe('other edits', () => {
  test('use the original numbers', () => {
    const { entries } = apply([entry('A'), entry('B'), entry('C')], [
      { type: 'add', after: 1, groups: [{ sets: 1, exercise: 'Burpee', reps: 5 }] },
      { type: 'remove', from: 2, to: 2 },
      { type: 'update', from: 3, to: 3, changes: { reps: 7, status: 'partial' } },
    ]);
    expect(entries.map(e => [e.periodName, e.actualReps, e.status])).toEqual([
      ['A', undefined, 'completed'],
      ['Burpee', 5, 'completed'],
      ['C', 7, 'partial'],
    ]);
  });

  test('adds sets to an empty log', () => {
    const edits = parseSessionEdits([{ type: 'add', groups: [{ sets: 2, exercise: 'Pull-ups', reps: 8 }] }], 0);
    expect(applySessionEdits([], edits).entries.map(e => [e.exerciseSlug, e.actualReps])).toEqual([
      ['pull-up', 8],
      ['pull-up', 8],
    ]);
  });

  test.each([
    ['numbers past the end', [{ type: 'update', from: 1, to: 9, changes: {} }]],
    ['negative reps', [{ type: 'add', groups: [{ sets: 1, reps: -1 }] }]],
    ['a missing set count', [{ type: 'add', groups: [{ reps: 10 }] }]],
    ['an unknown edit', [{ type: 'erase', from: 1, to: 1 }]],
    ['a record without sets', [{ type: 'record', exercise: 'Pull-Up', groups: [] }]],
    ['something that is not a list', {}],
  ])('rejects %s', (_, edits) => {
    expect(() => parseSessionEdits(edits, 2)).toThrow();
  });
});

describe('session stats', () => {
  const day = 24 * 60 * 60 * 1000;
  const now = 100 * day;
  const sessions: WorkoutSession[] = [
    {
      id: 'old',
      timerId: 't',
      timerName: 'Old',
      startedAt: 0,
      completedAt: now - 20 * day,
      totalSecondsElapsed: 60,
      entries: [entry('pull ups', { actualReps: 12, weight: 10, weightUnit: 'kg' })],
    },
    {
      id: 'new',
      timerId: 't',
      timerName: 'New',
      startedAt: 0,
      completedAt: now - day,
      totalSecondsElapsed: 90,
      entries: [
        entry('Pull-Ups', { actualReps: 10, weight: 20 }),
        entry('Pull-Ups', { actualReps: 10, weight: 20 }),
        entry('Pull-Ups', { actualReps: 8 }),
        entry('Pull-Ups', { actualReps: 99, status: 'skipped' }),
      ],
    },
  ];

  test('groups different spellings and compares kg with lb', () => {
    expect(statsByExercise(sessions)).toEqual([
      {
        key: 'pull-up',
        name: 'Pull-Up',
        sets: 4,
        reps: 40,
        bestReps: 12,
        heaviest: { weight: 10, unit: 'kg' },
        days: [
          { completedAt: now - day, sets: 3, reps: 28, breakdown: '2×10 @ 20 lb, 1×8' },
          { completedAt: now - 20 * day, sets: 1, reps: 12, breakdown: '1×12 @ 10 kg' },
        ],
      },
    ]);
  });

  test('last week leaves out older and skipped sets', () => {
    expect(lastWeek(sessions, now)).toEqual({ workouts: 1, sets: 3, reps: 28, seconds: 90 });
  });

  test('sets without reps are counted', () => {
    expect(describeSets([entry('Plank'), entry('Plank')])).toBe('2 sets');
  });
});
