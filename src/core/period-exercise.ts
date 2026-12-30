import { findExercisesNamedIn } from '@/data/exercises';
import type { Period } from './types';

/** True for "Push-up", false for "Rest" and "Rest before burpees". */
export function namesExercise(name: string): boolean {
  return !/\b(rest|recover\w*|break)\b/i.test(name) && findExercisesNamedIn(name).length > 0;
}

/** Older timers can have exercises saved as rest, because the editor alternates the two. */
export function hasExercise({
  type,
  name,
  exerciseSlug,
}: Pick<Period, 'type' | 'name' | 'exerciseSlug'>): boolean {
  if (type === 'prepare') return false;
  return type === 'work' || Boolean(exerciseSlug) || namesExercise(name);
}
