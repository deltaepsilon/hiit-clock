import { describe, expect, test } from 'bun:test';
import { checkGymCompatibility } from '@/data/equipment';
import { lookupCachedExercise } from '@/data/exercises';
import { getGymTemplateById } from '@/data/gym-templates';

describe('exercises & gym compatibility', () => {
  test('lookupCachedExercise matches exact names, synonyms, and substrings', () => {
    expect(lookupCachedExercise('back squat')?.slug).toBe('back-squat');
    expect(lookupCachedExercise('pushups')?.slug).toBe('push-up');
    expect(lookupCachedExercise('Slingshot Clockwise')?.slug).toBe('kettlebell-slingshot');
    expect(lookupCachedExercise('подтягиваний')?.slug).toBe('pull-up');
    expect(lookupCachedExercise('Random Non Exercise')).toBeNull();
  });

  test('checkGymCompatibility validates commercial gym baselines accurately', () => {
    const vasa = getGymTemplateById('vasa-fitness')!;
    const planet = getGymTemplateById('planet-fitness')!;

    // Sled push works at VASA, not at Planet Fitness
    expect(checkGymCompatibility(['weight-sled', 'turf'], vasa.equipment).compatible).toBe(true);
    const pfSled = checkGymCompatibility(['weight-sled', 'turf'], planet.equipment);
    expect(pfSled.compatible).toBe(false);
    expect(pfSled.missing).toEqual(['weight-sled', 'turf']);

    // Bodyweight always compatible
    expect(checkGymCompatibility([], planet.equipment).compatible).toBe(true);
  });
});
