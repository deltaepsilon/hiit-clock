import { describe, expect, test } from 'bun:test';
import { hasExercise } from './period-exercise';
import { createSessionFromTimer } from './sessions-store';
import type { Period, PeriodType } from './types';

const period = (name: string, type: PeriodType): Period => ({ id: name, name, type, totalSeconds: 20 });

describe('hasExercise', () => {
  test.each([
    ['Push-up', 'rest', true],
    ['Mountain climber', 'rest', true],
    ['Something new', 'work', true],
    ['Rest', 'rest', false],
    ['Rest before burpees', 'rest', false],
    ['Prepare', 'prepare', false],
    ['Burpee', 'prepare', false],
  ] as const)('%s (%s) is %p', (name, type, expected) => {
    expect(hasExercise(period(name, type))).toBe(expected);
  });

  test('logs exercises saved as rest, and leaves out real rests', () => {
    const periods = [period('Air Squat', 'work'), period('Push-up', 'rest'), period('Rest', 'rest')];
    const session = createSessionFromTimer({ id: 't', uid: 'guest', name: 'T', periods }, 60);
    expect(session.entries.map(e => e.periodName)).toEqual(['Air Squat', 'Push-up']);
  });
});
