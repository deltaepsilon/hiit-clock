import { readClip, type ClipHeader, type RigHeader } from '@/vendor/talktofit-player/asset';

/**
 * TalktoFit stores a rig's `bind` section, the last and largest one, as 32-bit floats:
 * x, y, z and weight for every bone that moves a point. 16 bits keep it within 0.1 mm.
 */
export interface PackedRigHeader extends RigHeader {
  /** Metres for the largest 16-bit position. */
  bindScale: number;
}

export interface PackedRig {
  header: PackedRigHeader;
  bytes: Uint8Array;
}

const MOST = 32767;
/** An index and four values, 16 bits each. */
const CHANGE_LENGTH = 5;

function bindOffset(header: RigHeader): number {
  const [offset, size] = header.layout.bind;
  const isLast = Object.values(header.layout).every(([start]) => start <= offset);
  if (!isLast || size % 16) throw new Error('Unexpected rig layout');
  return offset;
}

function quantize(bind: Float32Array, scale: number): Int16Array {
  return Int16Array.from(bind, (value, i) =>
    Math.max(-MOST, Math.min(MOST, Math.round((value / (i % 4 === 3 ? 1 : scale)) * MOST)))
  );
}

export function packRig(header: RigHeader, bytes: ArrayBuffer): PackedRig {
  const offset = bindOffset(header);
  const bind = new Float32Array(bytes, offset, header.layout.bind[1] / 4);
  // A little room, because the other hand poses are packed with the same scale.
  const bindScale = 1.1 * bind.reduce((most, v, i) => (i % 4 === 3 ? most : Math.max(most, Math.abs(v))), 0);
  const packed = new Uint8Array(offset + bind.length * 2);
  packed.set(new Uint8Array(bytes, 0, offset));
  packed.set(new Uint8Array(quantize(bind, bindScale).buffer), offset);
  return { header: { ...header, bindScale }, bytes: packed };
}

/** The bones of another hand pose that differ from the base rig. */
export function packRigVariant(base: PackedRig, bytes: ArrayBuffer): Uint8Array {
  const { header } = base;
  const offset = bindOffset(header);
  const original = new Uint8Array(bytes, 0, offset);
  if (original.some((byte, i) => byte !== base.bytes[i])) {
    throw new Error('The rigs differ outside their bones');
  }
  const bind = new Float32Array(bytes, offset, header.layout.bind[1] / 4);
  if (bind.some((v, i) => i % 4 !== 3 && Math.abs(v) > header.bindScale)) {
    throw new Error('The base rig scale is too small for this rig');
  }
  const from = new Int16Array(base.bytes.slice(offset).buffer);
  const to = quantize(bind, header.bindScale);
  const changes: number[] = [];
  for (let i = 0; i < to.length; i += 4) {
    const values = to.subarray(i, i + 4);
    if (values.some((v, c) => v !== from[i + c])) changes.push(i / 4, ...values);
  }
  return new Uint8Array(new Uint16Array(changes).buffer);
}

/** Rebuilds the bytes TalktoFit's player expects. */
export function unpackRig(
  header: PackedRigHeader,
  packed: ArrayBuffer,
  changes?: ArrayBuffer
): ArrayBuffer {
  const offset = bindOffset(header);
  const values = new Int16Array(packed.slice(offset));
  if (values.length !== header.layout.bind[1] / 4) throw new Error('Damaged rig');
  if (changes) {
    const list = new Int16Array(changes);
    const indices = new Uint16Array(changes);
    for (let i = 0; i < list.length; i += CHANGE_LENGTH) {
      values.set(list.subarray(i + 1, i + CHANGE_LENGTH), 4 * indices[i]);
    }
  }
  const bytes = new ArrayBuffer(offset + values.length * 4);
  new Uint8Array(bytes).set(new Uint8Array(packed, 0, offset));
  const bind = new Float32Array(bytes, offset);
  for (let i = 0; i < values.length; i++) {
    bind[i] = (values[i] / MOST) * (i % 4 === 3 ? 1 : header.bindScale);
  }
  return bytes;
}

/** Everything a clip needs from equipment/: what is held, and what stands still. */
export function getEquipmentNames({ prop, stationary, pieces = [], rigid = [] }: ClipHeader): string[] {
  const names = [prop, stationary, ...pieces.map(([name]) => name), ...rigid];
  return [...new Set(names.filter(name => name !== undefined))];
}

/** Drops the "common mistake" versions of a clip, which HiiT Clock does not show. */
export function stripClip(bytes: ArrayBuffer): Uint8Array {
  const { header } = readClip(bytes);
  const start = new DataView(bytes).getUint32(4, true);
  const goodPath = header.paths.good;
  const mistakes = new Set([
    ...Object.entries(header.paths).filter(([mode]) => mode !== 'good').map(([, key]) => key),
    ...Object.values(header.timings ?? {}),
    ...(header.offsets ?? []),
  ]);
  mistakes.delete(goodPath);
  const suffixes = ['', 'Bar', 'Parts', 'Rigid', 'Ramp'];
  const dropped = new Set([...mistakes].flatMap(key => suffixes.map(suffix => key + suffix)));

  const layout: ClipHeader['layout'] = {};
  const sections: Array<[offset: number, data: Uint8Array]> = [];
  let size = 0;
  for (const [key, [offset, length]] of Object.entries(header.layout)) {
    if (dropped.has(key)) continue;
    layout[key] = [size, length];
    sections.push([size, new Uint8Array(bytes, start + offset, length)]);
    size = Math.ceil((size + length) / 4) * 4;
  }

  const { guides: _guides, offsets: _offsets, timings: _timings, overheadSwitch: _switch, ...kept } = header;
  const json = new TextEncoder().encode(
    JSON.stringify({ ...kept, paths: { good: goodPath }, layout })
  );
  const payload = Math.ceil((8 + json.length) / 16) * 16;
  const stripped = new Uint8Array(payload + size).fill(0x20, 8, payload);
  const view = new DataView(stripped.buffer);
  view.setUint32(0, 0x54544631);
  view.setUint32(4, payload, true);
  stripped.set(json, 8);
  for (const [offset, data] of sections) stripped.set(data, payload + offset);
  return stripped;
}
