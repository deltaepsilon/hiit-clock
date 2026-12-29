import { describe, expect, test } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { EXERCISE_MODELS_URL, getExerciseModel } from '@/data/exercise-models';
import { EXERCISE_CATALOG } from '@/data/exercises';
import { readClip, Skin, type RigHeader } from '@/vendor/talktofit-player';
import { Asset } from '@/vendor/talktofit-player/asset';

const DATA_DIR = join(import.meta.dir, '../../public', EXERCISE_MODELS_URL);

function readBytes(path: string): ArrayBuffer {
  return new Uint8Array(readFileSync(join(DATA_DIR, path))).buffer;
}

const modelled = EXERCISE_CATALOG.flatMap(({ slug }) => {
  const model = getExerciseModel(slug);
  return model ? [{ slug, model }] : [];
});

describe('exercise models', () => {
  test('the pilot covers five catalog exercises', () => {
    expect(modelled.map(({ slug }) => slug).sort()).toEqual([
      'air-squat',
      'burpee',
      'kettlebell-swing',
      'mountain-climber',
      'push-up',
    ]);
  });

  test.each(modelled)('$slug has every file it needs and plays', ({ model }) => {
    const clip = readClip(readBytes(`clips/${model.clipId}-male.bin`));
    const { rig, prop, counts } = clip.header;
    const rigHeader = JSON.parse(
      readFileSync(join(DATA_DIR, `rigs/${rig}.json`), 'utf8')
    ) as RigHeader;
    const skin = new Skin(clip, new Asset(rigHeader, readBytes(`rigs/${rig}.bin`)));

    expect(model.muscleShares.length).toBe(counts.length - 1);
    if (prop) expect(existsSync(join(DATA_DIR, `equipment/${prop}.bin`))).toBe(true);
    for (let frame = 0; frame < skin.frames; frame++) {
      skin.pose(frame);
      expect(skin.points.every(Number.isFinite)).toBe(true);
    }
  });
});
