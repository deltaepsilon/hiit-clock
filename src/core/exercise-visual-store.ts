'use client';

import { useCallback, useEffect, useState } from 'react';
import { normalizeExerciseName } from '@/data/exercises';
import type { ExerciseVisual } from '@/lib/exercise-model-match';

const VISUALS_KEY = 'exercise-visuals';

type VisualChoices = Record<string, ExerciseVisual>;

function readChoices(): VisualChoices {
  try {
    return JSON.parse(window.localStorage.getItem(VISUALS_KEY) ?? '{}') as VisualChoices;
  } catch {
    return {};
  }
}

/** Remembers, on this device, which exercises the user prefers as 3D or as a stick figure. */
export function useExerciseVisuals() {
  const [choices, setChoices] = useState<VisualChoices>({});

  useEffect(() => setChoices(readChoices()), []);

  const getVisual = useCallback(
    (name: string): ExerciseVisual | undefined => choices[normalizeExerciseName(name)],
    [choices]
  );

  const chooseVisual = useCallback((name: string, visual: ExerciseVisual) => {
    const next = { ...readChoices(), [normalizeExerciseName(name)]: visual };
    setChoices(next);
    try {
      window.localStorage.setItem(VISUALS_KEY, JSON.stringify(next));
    } catch {
      // The choice still applies until the page closes.
    }
  }, []);

  return { getVisual, chooseVisual };
}
