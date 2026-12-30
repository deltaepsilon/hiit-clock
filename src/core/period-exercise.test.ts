import { describe, expect, test } from 'bun:test';
import { correctPeriodType, hasExercise, typeForName } from './period-exercise';
import { createSessionFromTimer } from './sessions-store';
import { buildTimerCycles } from './timer-math';
import type { Period, PeriodType } from './types';

const period = (name: string, type: PeriodType): Period => ({ id: name, name, type, totalSeconds: 20 });

describe('correctPeriodType', () => {
  test.each([
    'Push-up',
    'Mountain climber',
    'JUMPING JACKS',
    'Isometric Hold - SQUAT UP',
    'Tri-cep Dips 3',
    'Forearm plank',
  ])('%s is never a rest', name => {
    expect(correctPeriodType(period(name, 'rest'))).toBe('work');
  });

  test.each([
    'Rest',
    'Rest before burpees',
    'Rest3X10 BURPEES',
    'Re         pressup squat thrust',
    'Next: Bench Dips',
    'Pause - Next: Plank',
    'Prep for Lunges',
    'Prepare to Push Up 10',
    'Get ready for Burpee Build',
    'Set up for box jumps, burpees, curls to press',
    'Transition to Left Lunge',
    'Down for plank',
    'Active recovery',
    'Stretch',
    '20',
    '',
  ])('"%s" stays a rest', name => {
    expect(correctPeriodType(period(name, 'rest'))).toBe('rest');
  });

  test('an attached exercise counts, unless the name says it is a rest', () => {
    const attached = { type: 'rest', exerciseSlug: 'plank' } as const;
    expect(correctPeriodType({ ...attached, name: 'Hold it' })).toBe('work');
    expect(correctPeriodType({ ...attached, name: 'Rest' })).toBe('rest');
  });

  test('prepare has no exercise', () => {
    expect(hasExercise(period('Burpee', 'prepare'))).toBe(false);
  });
});

describe('typeForName', () => {
  test.each([
    ['Push-up', 'rest', false, 'work'],
    ['Bear crawl', 'rest', false, 'work'],
    ['Water break', 'work', false, 'rest'],
    ['', 'rest', false, 'rest'],
    ['Easy walk', 'rest', true, 'rest'],
    ['Push-up', 'rest', true, 'work'],
    ['Push-up', 'prepare', false, 'prepare'],
  ] as const)('"%s" on a %s period (chosen: %p) is %s', (name, current, isChosen, expected) => {
    expect(typeForName(name, current, isChosen)).toBe(expected);
  });
});

test('exercises saved as rest get their own cycle and log line', () => {
  const periods = [period('Air Squat', 'work'), period('Push-up', 'rest'), period('Rest', 'rest')];
  const session = createSessionFromTimer({ id: 't', uid: 'guest', name: 'T', periods }, 60);

  expect(session.entries.map(e => e.periodName)).toEqual(['Air Squat', 'Push-up']);
  expect(buildTimerCycles(periods, false).map(c => c.periods.map(p => p.name))).toEqual([
    ['Air Squat'],
    ['Push-up', 'Rest'],
  ]);
});
