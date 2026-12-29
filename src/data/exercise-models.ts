/** Phones keep these files for a year, so give changed files a new folder. */
export const EXERCISE_MODELS_URL = '/exercise-models/v2.2.4-web1';

export interface ExerciseModel {
  clipId: string;
  /** Tint strength per muscle, in the order of the clip's muscle groups. */
  muscleShares: number[];
}

/** Keyed by slug because Firestore library entries can replace the built-in guides. */
const MODEL_BY_SLUG = new Map<string, ExerciseModel>([
  ['air-squat', { clipId: 'bodyweight-squat', muscleShares: [1, 0.85, 0.5, 0.35] }],
  ['push-up', { clipId: 'push-up', muscleShares: [1, 0.8, 0.7, 0.4] }],
  ['burpee', { clipId: 'burpee', muscleShares: [1, 0.8, 0.7, 0.7, 0.6, 0.7, 0.4] }],
  ['mountain-climber', { clipId: 'mountain-climber', muscleShares: [1, 0.8, 0.5, 0.4] }],
  ['kettlebell-swing', { clipId: 'kettlebell-swing', muscleShares: [1, 0.95, 0.6, 0.5, 0.4, 0.4] }],
]);

export const MODEL_CLIP_IDS = [...MODEL_BY_SLUG.values()].map(({ clipId }) => clipId);

export function getExerciseModel(slug: string): ExerciseModel | null {
  return MODEL_BY_SLUG.get(slug) ?? null;
}
