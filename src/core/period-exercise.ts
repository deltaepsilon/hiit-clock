import { findExercisesNamedIn } from '@/data/exercises';
import type { Period, PeriodType } from './types';

/** How people name their rests, including "Next: Lunges", "Prep for squats" and "Rest3x10 burpees". */
const REST_NAME =
  /(?<!\p{L})(?:rest|res?(?!\p{L})|recover|break|paus|pauz|next|prep|(?:get )?ready|transition|switch|change|rotate|set ?up for|down for|water|descans|repos|riposo|ruhe|przerw|pihen|počit|отдых)/iu;

/** True for names that say it is a rest, and for blank or number-only names. */
export function namesRest(name: string): boolean {
  return !/\p{L}/u.test(name) || REST_NAME.test(name);
}

/** True for "Push-up", false for "Rest" and "Next: push-ups". */
export function namesExercise(name: string): boolean {
  return !namesRest(name) && findExercisesNamedIn(name).length > 0;
}

type TypedPeriod = Pick<Period, 'type' | 'name' | 'exerciseSlug'>;

/** An exercise is always work. Older timers have some saved as rest. */
export function correctPeriodType({ type, name, exerciseSlug }: TypedPeriod): PeriodType {
  if (type !== 'rest') return type;
  const isExercise = namesExercise(name) || (Boolean(exerciseSlug) && !namesRest(name));
  return isExercise ? 'work' : 'rest';
}

export function correctPeriod<T extends TypedPeriod>(period: T): T {
  const type = correctPeriodType(period);
  return type === period.type ? period : { ...period, type };
}

export function hasExercise(period: TypedPeriod): boolean {
  return correctPeriodType(period) === 'work';
}

/** The type to show while someone names a period, unless they chose one themselves. */
export function typeForName(name: string, current: PeriodType, isChosen: boolean): PeriodType {
  if (current === 'prepare' || !name.trim()) return current;
  if (namesExercise(name)) return 'work';
  if (isChosen) return current;
  return namesRest(name) ? 'rest' : 'work';
}
