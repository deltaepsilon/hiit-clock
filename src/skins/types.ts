export const SKIN_IDS = ['classic', 'instrument', 'sketchbook', 'riso'] as const;

export type SkinId = (typeof SKIN_IDS)[number];

export const DEFAULT_SKIN: SkinId = 'classic';
export const SKIN_STORAGE_KEY = 'hiit-skin';

export interface SkinMeta {
  id: SkinId;
  label: string;
  tagline: string;
  swatchBg: string;
  swatchAccent: string;
}

export const SKINS: readonly SkinMeta[] = [
  {
    id: 'classic',
    label: 'Classic',
    tagline: 'Original 2019 high-contrast dark stripes',
    swatchBg: '#3d3b3c',
    swatchAccent: '#df2935',
  },
  {
    id: 'instrument',
    label: 'Instrument',
    tagline: 'HC-20 matte aluminum & OLED hardware unit',
    swatchBg: '#d7d7d3',
    swatchAccent: '#ff4f00',
  },
  {
    id: 'sketchbook',
    label: 'Sketchbook',
    tagline: 'Playful retro desktop & ink-bordered zine',
    swatchBg: '#eeefe9',
    swatchAccent: '#f7a501',
  },
  {
    id: 'riso',
    label: 'Riso',
    tagline: 'Bold overprinted Risograph race poster',
    swatchBg: '#f3eee2',
    swatchAccent: '#ff48b0',
  },
] as const;

export function isSkinId(value: unknown): value is SkinId {
  return typeof value === 'string' && (SKIN_IDS as readonly string[]).includes(value);
}
