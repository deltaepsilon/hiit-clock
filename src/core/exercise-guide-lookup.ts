import { getExerciseBySlug, lookupCachedExercise, type ExerciseGuide } from '@/data/exercises';
import type { Period } from './types';

export interface FoundGuide {
  guide: ExerciseGuide;
  status: 'saved' | 'suggested';
}

async function fetchJson<T>(url: string): Promise<T | null> {
  try {
    const response = await fetch(url);
    return response.ok ? ((await response.json()) as T) : null;
  } catch {
    return null;
  }
}

/** Finds the notes for a period in the built-in catalog or the shared library. */
export async function findExerciseGuide({
  name,
  exerciseSlug,
}: Pick<Period, 'name' | 'exerciseSlug'>): Promise<FoundGuide | null> {
  if (exerciseSlug) {
    const builtIn = getExerciseBySlug(exerciseSlug);
    if (builtIn) return { guide: builtIn, status: 'saved' };
    const found = await fetchJson<{ exercise?: ExerciseGuide | null }>(
      `/api/exercises?slug=${encodeURIComponent(exerciseSlug)}`
    );
    return found?.exercise ? { guide: found.exercise, status: 'saved' } : null;
  }

  const found = await fetchJson<{ bestMatch?: ExerciseGuide | null }>(
    `/api/exercises?q=${encodeURIComponent(name)}`
  );
  const guide = found?.bestMatch ?? lookupCachedExercise(name);
  return guide ? { guide, status: 'suggested' } : null;
}
