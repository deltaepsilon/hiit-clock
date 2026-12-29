import { getExerciseModel, type ExerciseModel } from '@/data/exercise-models';
import {
  findExercisesNamedIn,
  getExerciseBySlug,
  normalizeExerciseName,
  type ExerciseGuide,
} from '@/data/exercises';

export type ExerciseVisual = 'model' | 'stick';

export interface ExerciseModelMatch {
  model: ExerciseModel;
  displayName: string;
  /** False when the model is only the closest movement we have. */
  isExact: boolean;
  /** What to show until the user picks. */
  defaultVisual: ExerciseVisual;
}

function isNamed(exercise: ExerciseGuide, name: string): boolean {
  const normalized = normalizeExerciseName(name);
  return [exercise.displayName, exercise.slug, ...exercise.aliases].some(
    known => normalizeExerciseName(known) === normalized
  );
}

/** Finds the 3D model for a period, or the closest one for an unusual movement. */
export function matchExerciseModel({
  name,
  slug,
  guide,
}: {
  name: string;
  slug?: string;
  guide?: ExerciseGuide | null;
}): ExerciseModelMatch | null {
  const attached = getExerciseBySlug(slug);
  const attachedModel = attached && getExerciseModel(attached.slug);
  if (attachedModel) {
    return {
      model: attachedModel,
      displayName: attached.displayName,
      isExact: true,
      defaultVisual: 'model',
    };
  }

  const named = findExercisesNamedIn(name);
  const closest = named.find(exercise => getExerciseModel(exercise.slug));
  const model = closest && getExerciseModel(closest.slug);
  if (!model) return null;

  const isExact = !slug && isNamed(closest, name);
  // "Goblet Squat" has a stick figure of its own, which beats a 3D air squat.
  const hasOwnFigure =
    Boolean(slug) ||
    closest !== named[0] ||
    Boolean(guide && guide.slug !== closest.slug && isNamed(guide, name));
  return {
    model,
    displayName: closest.displayName,
    isExact,
    defaultVisual: isExact || !hasOwnFigure ? 'model' : 'stick',
  };
}
