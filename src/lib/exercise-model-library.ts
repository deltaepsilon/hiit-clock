import { EXERCISE_MODELS_URL } from '@/data/exercise-models';
import { getEquipmentNames, unpackRig, type PackedRigHeader } from '@/lib/exercise-model-pack';
import {
  Asset,
  Library,
  readClip,
  type ClipHeader,
  type RigHeader,
  type Sex,
} from '@/vendor/talktofit-player/asset';

const BASE_RIG = 'body-palm-male';

async function fetchOk(url: string): Promise<Response> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} for ${url}`);
  return response;
}

async function fetchBytes(url: string): Promise<ArrayBuffer> {
  return (await fetchOk(url)).arrayBuffer();
}

/** Reads the files written by scripts/build-exercise-models.ts and keeps them for the next player. */
class ExerciseModelLibrary extends Library {
  private readonly loads = new Map<string, Promise<unknown>>();

  override clip(id: string, sex: Sex): Promise<Asset<ClipHeader>> {
    const url = `${this.base}/clips/${id}-${sex}.bin`;
    return this.once(url, async () => readClip(await fetchBytes(url)));
  }

  override rig(name: string): Promise<Asset<RigHeader>> {
    return this.once(`rig ${name}`, async () => {
      const [{ header, bytes }, changes] = await Promise.all([
        this.baseRig(),
        name === BASE_RIG ? undefined : fetchBytes(`${this.base}/rigs/${name}.bin`),
      ]);
      return new Asset<RigHeader>(header, unpackRig(header, bytes, changes));
    });
  }

  override skin(sex: Sex): string {
    return `${this.base}/skins/${sex}.webp`;
  }

  async preload(clipId: string): Promise<void> {
    const loadSkin = this.once('skin', () => fetchBytes(this.skin('male')));
    const { header } = await this.clip(clipId, 'male');
    const equipment = getEquipmentNames(header).map(name => this.equipment(name));
    await Promise.all([loadSkin, this.rig(header.rig), ...equipment]);
  }

  private baseRig() {
    return this.once('base rig', async () => {
      const [header, bytes] = await Promise.all([
        fetchOk(`${this.base}/rigs/${BASE_RIG}.json`).then(r => r.json() as Promise<PackedRigHeader>),
        fetchBytes(`${this.base}/rigs/${BASE_RIG}.bin`),
      ]);
      return { header, bytes };
    });
  }

  private once<T>(key: string, load: () => Promise<T>): Promise<T> {
    const existing = this.loads.get(key) as Promise<T> | undefined;
    if (existing) return existing;
    const started = load();
    this.loads.set(key, started);
    // A failed download may be tried again.
    started.catch(() => this.loads.delete(key));
    return started;
  }
}

export const exerciseModelLibrary = new ExerciseModelLibrary(EXERCISE_MODELS_URL);

/** Downloads a model and the player ahead of time. A failure is retried when the model is shown. */
export function preloadExerciseModel(clipId: string) {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (connection?.saveData) return;
  void Promise.all([exerciseModelLibrary.preload(clipId), import('@/vendor/talktofit-player')]).catch(
    () => {}
  );
}
