/**
 * Shrinks TalktoFit's data files for the web.
 *
 *   bun scripts/build-exercise-models.ts <talktofit data folder>
 *
 * Reads clips/, rigs/, equipment/ and skins/ from the source folder and writes
 * public/exercise-models/<version>/. Change EXERCISE_MODELS_URL whenever an existing
 * file changes: phones keep these files for a year. The skin needs ImageMagick (`magick`).
 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { EXERCISE_MODELS_URL, MODEL_CLIP_IDS } from '../src/data/exercise-models';
import { getEquipmentNames, packRig, packRigVariant, stripClip } from '../src/lib/exercise-model-pack';
import { readClip } from '../src/vendor/talktofit-player/asset';

const BASE_RIG = 'body-palm-male';
const source = process.argv[2];
if (!source) throw new Error('Pass the TalktoFit data folder.');
const target = join(import.meta.dirname, '../public', EXERCISE_MODELS_URL);

function read(path: string): ArrayBuffer {
  return new Uint8Array(readFileSync(join(source, path))).buffer;
}

function write(path: string, bytes: Uint8Array) {
  // next.config.ts serves .bin files with Content-Encoding: gzip.
  writeFileSync(join(target, path), path.endsWith('.bin') ? gzipSync(bytes, { level: 9 }) : bytes);
}

function copyJson(path: string) {
  write(path, new Uint8Array(read(path)));
}

rmSync(target, { recursive: true, force: true });
for (const folder of ['clips', 'rigs', 'equipment', 'skins']) {
  mkdirSync(join(target, folder), { recursive: true });
}

copyFileSync(
  join(import.meta.dirname, '../src/vendor/talktofit-player/LICENSE'),
  join(target, 'LICENSE.txt')
);

const rigs = new Set<string>();
const equipment = new Set<string>();
for (const id of MODEL_CLIP_IDS) {
  const bytes = read(`clips/${id}-male.bin`);
  const { header } = readClip(bytes);
  rigs.add(header.rig);
  getEquipmentNames(header).forEach(name => equipment.add(name));
  write(`clips/${id}-male.bin`, stripClip(bytes));
}

const baseHeader = readFileSync(join(source, `rigs/${BASE_RIG}.json`), 'utf8');
const base = packRig(JSON.parse(baseHeader), read(`rigs/${BASE_RIG}.bin`));
write(`rigs/${BASE_RIG}.json`, new TextEncoder().encode(JSON.stringify(base.header)));
write(`rigs/${BASE_RIG}.bin`, base.bytes);
for (const rig of rigs) {
  if (rig === BASE_RIG) continue;
  if (readFileSync(join(source, `rigs/${rig}.json`), 'utf8') !== baseHeader) {
    throw new Error(`${rig} does not share its layout with ${BASE_RIG}`);
  }
  write(`rigs/${rig}.bin`, packRigVariant(base, read(`rigs/${rig}.bin`)));
}

for (const name of equipment) {
  copyJson(`equipment/${name}.json`);
  write(`equipment/${name}.bin`, new Uint8Array(read(`equipment/${name}.bin`)));
}
execFileSync('magick', [
  join(source, 'skins/male.jpg'),
  ...['-resize', '1024x1024', '-quality', '80'],
  join(target, 'skins/male.webp'),
]);
