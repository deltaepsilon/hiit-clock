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
  ['back-squat', { clipId: 'barbell-squat', muscleShares: [1, 0.9, 0.5, 0.4, 0.35] }],
  ['goblet-squat', { clipId: 'kettlebell-goblet-squat', muscleShares: [1, 0.85, 0.5, 0.35] }],
  ['jump-squat', { clipId: 'jump-squats', muscleShares: [1, 0.9, 0.8, 0.5, 0.3] }],
  ['high-knees', { clipId: 'high-knees-running', muscleShares: [1, 0.9, 0.8, 0.5, 0.5] }],
  ['jumping-jacks', { clipId: 'jumping-jack', muscleShares: [1, 0.8, 0.6, 0.6, 0.5] }],
  ['plank', { clipId: 'front-plank-on-elbows', muscleShares: [1, 0.4, 0.3, 0.3] }],
  ['side-plank', { clipId: 'elbow-side-plank', muscleShares: [1, 0.9, 0.4, 0.5] }],
  ['pull-up', { clipId: 'pull-ups', muscleShares: [1, 0.8, 0.7, 0.4, 0.5, 0.3] }],
  ['bicep-curl', { clipId: 'dumbbell-curl', muscleShares: [1, 0.5] }],
  ['lunge', { clipId: 'forward-lunge', muscleShares: [1, 0.9, 0.45, 0.4, 0.3] }],
  ['russian-twist', { clipId: 'bodyweight-russian-twist', muscleShares: [1, 0.9, 0.4] }],
  ['glute-bridge', { clipId: 'glute-bridge', muscleShares: [1, 0.7, 0.3, 0.3] }],
  ['tricep-dips', { clipId: 'bench-dips', muscleShares: [1, 0.6, 0.4] }],
  ['calf-raise', { clipId: 'kettlebell-calf-raise', muscleShares: [1] }],
  ['sled-push', { clipId: 'sled-push-pull', muscleShares: [1, 0.9, 0.8, 0.6, 0.5, 0.4] }],
  ['jump-rope', { clipId: 'jump-rope', muscleShares: [1, 0.5, 0.5, 0.3] }],
]);

export const MODEL_CLIP_IDS = [...MODEL_BY_SLUG.values()].map(({ clipId }) => clipId);

export function getExerciseModel(slug: string): ExerciseModel | null {
  return MODEL_BY_SLUG.get(slug) ?? null;
}
