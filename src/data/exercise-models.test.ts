import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { EXERCISE_MODELS_URL, getExerciseModel } from '@/data/exercise-models';
import { EXERCISE_CATALOG } from '@/data/exercises';
import { getEquipmentNames, packRig, packRigVariant, unpackRig, type PackedRigHeader } from '@/lib/exercise-model-pack';
import { Asset, readClip, Skin, type RigHeader } from '@/vendor/talktofit-player';

const DATA_DIR = join(import.meta.dir, '../../public', EXERCISE_MODELS_URL);
const BASE_RIG = 'body-palm-male';

function readBytes(path: string): ArrayBuffer {
  return new Uint8Array(gunzipSync(readFileSync(join(DATA_DIR, path)))).buffer;
}

function readRig(name: string) {
  const header = JSON.parse(
    readFileSync(join(DATA_DIR, `rigs/${BASE_RIG}.json`), 'utf8')
  ) as PackedRigHeader;
  const changes = name === BASE_RIG ? undefined : readBytes(`rigs/${name}.bin`);
  return new Asset<RigHeader>(header, unpackRig(header, readBytes(`rigs/${BASE_RIG}.bin`), changes));
}

const modelled = EXERCISE_CATALOG.flatMap(({ slug }) => {
  const model = getExerciseModel(slug);
  return model ? [{ slug, model }] : [];
});

describe('exercise models', () => {
  test('cover every catalog exercise except the slingshot', () => {
    const missing = EXERCISE_CATALOG.filter(({ slug }) => !getExerciseModel(slug));
    expect(missing.map(({ slug }) => slug)).toEqual(['kettlebell-slingshot']);
  });

  test.each(modelled)('$slug has every file it needs and plays', ({ model }) => {
    const clip = readClip(readBytes(`clips/${model.clipId}-male.bin`));
    const { rig, counts, paths } = clip.header;
    const skin = new Skin(clip, readRig(rig));

    expect(Object.keys(paths)).toEqual(['good']);
    expect(model.muscleShares.length).toBe(counts.length - 1);
    for (const name of getEquipmentNames(clip.header)) {
      expect(readBytes(`equipment/${name}.bin`).byteLength).toBeGreaterThan(0);
    }
    for (let frame = 0; frame < skin.frames; frame++) {
      skin.pose(frame);
      expect(skin.points.every(Number.isFinite)).toBe(true);
    }
  });
});

describe('rig packing', () => {
  const header: RigHeader = {
    layout: { spans: [0, 4], bind: [4, 32] },
    joints: ['pelvis'],
    counts: [],
    colors: [],
  };

  function rigBytes(bind: number[]): ArrayBuffer {
    const bytes = new ArrayBuffer(36);
    new Uint8Array(bytes).set([1, 1, 0, 0]);
    new Float32Array(bytes, 4).set(bind);
    return bytes;
  }

  function maxDifference(a: ArrayBuffer, b: ArrayBuffer): number {
    const left = new Float32Array(a, 4);
    const right = new Float32Array(b, 4);
    return Math.max(...left.map((v, i) => Math.abs(v - right[i])));
  }

  test('a base rig and a variant both come back within 0.1 mm', () => {
    const palm = rigBytes([0.5, -1.7, 0.2, 1, 0.1, 0.2, -0.3, 0.25]);
    const grip = rigBytes([0.5, -1.7, 0.2, 1, 0.4, -0.2, 0.3, 0.75]);
    const packed = packRig(header, palm);
    const changes = packRigVariant(packed, grip);
    const base = packed.bytes.slice().buffer;

    expect(changes.byteLength).toBe(10);
    expect(maxDifference(unpackRig(packed.header, base), palm)).toBeLessThan(0.0001);
    expect(
      maxDifference(unpackRig(packed.header, base, changes.slice().buffer), grip)
    ).toBeLessThan(0.0001);
  });
});
