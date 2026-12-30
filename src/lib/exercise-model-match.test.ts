import { describe, expect, test } from 'bun:test';
import { getExerciseBySlug, lookupCachedExercise } from '@/data/exercises';
import { matchExerciseModel } from '@/lib/exercise-model-match';

function summarize(input: Parameters<typeof matchExerciseModel>[0]) {
  const match = matchExerciseModel(input);
  return match && [match.displayName, match.isExact, match.defaultVisual];
}

describe('matchExerciseModel', () => {
  test.each([
    ['Air Squat', ['Air Squat', true, 'model']],
    ['2. Push-Ups', ['Push-Up', true, 'model']],
    ['KB Swings', ['Kettlebell Swing', true, 'model']],
    ['Frog hop burpees', ['Burpee', false, 'model']],
    ['Wall squat with a twist', ['Air Squat', false, 'model']],
    ['Goblet Squat', ['Goblet Squat', true, 'model']],
    ['3x10 Back Squat', ['Back Squat', false, 'model']],
    ['Chin-ups', ['Pull-Up', true, 'model']],
    ['Kettlebell slingshot', null],
    ['Slingshot into squat', ['Air Squat', false, 'stick']],
    ['Bear crawl', null],
    ['', null],
  ])('%s', (name, expected) => {
    expect(summarize({ name })).toEqual(expected as never);
  });

  test('an attached exercise wins over the period name', () => {
    expect(summarize({ name: 'Round 1', slug: 'burpee' })).toEqual(['Burpee', true, 'model']);
    expect(summarize({ name: 'Squats', slug: 'kettlebell-slingshot' })).toEqual(['Air Squat', false, 'stick']);
  });

  test('a library figure made for this exact movement is shown first', () => {
    const guide = {
      ...getExerciseBySlug('air-squat')!,
      slug: 'bulgarian-split-squat',
      displayName: 'Bulgarian Split Squat',
      aliases: [],
    };
    expect(summarize({ name: 'Bulgarian Split Squat', guide })).toEqual(['Air Squat', false, 'stick']);
  });
});

test('lookupCachedExercise prefers the longest name', () => {
  expect(lookupCachedExercise('3x10 Back Squat')?.slug).toBe('back-squat');
});
