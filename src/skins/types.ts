export const SKIN_IDS = ['classic', 'instrument', 'sketchbook', 'riso'] as const;

export type SkinId = (typeof SKIN_IDS)[number];

export const DEFAULT_SKIN: SkinId = 'classic';
export const SKIN_STORAGE_KEY = 'hiit-skin';
export const SKIN_CHOSEN_KEY = 'hiit-skin-chosen';

export interface SkinMeta {
  id: SkinId;
  label: string;
  tagline: string;
  description: string;
  swatchBg: string;
  swatchAccent: string;
  themeColor: string;
  backgroundColor: string;
  previewImage: string;
  icon192: string;
  icon512: string;
}

export const SKINS: readonly SkinMeta[] = [
  {
    id: 'classic',
    label: 'Classic',
    tagline: 'Original 2019 dark stripes',
    description: 'High-contrast charcoal, bold monospace digits, and the iconic rainbow interval bar.',
    swatchBg: '#3d3b3c',
    swatchAccent: '#df2935',
    themeColor: '#3d3b3c',
    backgroundColor: '#3d3b3c',
    previewImage: '/images/skins/classic.png',
    icon192: '/images/icons/skin-classic-192.png',
    icon512: '/images/icons/skin-classic-512.png',
  },
  {
    id: 'instrument',
    label: 'Instrument',
    tagline: 'HC-20 matte hardware unit',
    description: 'Tactile aluminum keycaps, recessed OLED dot-matrix display, and orange LED indicators.',
    swatchBg: '#d7d7d3',
    swatchAccent: '#ff4f00',
    themeColor: '#d7d7d3',
    backgroundColor: '#d7d7d3',
    previewImage: '/images/skins/instrument.png',
    icon192: '/images/icons/skin-instrument-192.png',
    icon512: '/images/icons/skin-instrument-512.png',
  },
  {
    id: 'sketchbook',
    label: 'Sketchbook',
    tagline: 'Retro desktop & zine ink',
    description: 'Warm paper, crisp ink borders with hard shadows, window titlebars, and stopwatch mascot.',
    swatchBg: '#eeefe9',
    swatchAccent: '#f7a501',
    themeColor: '#eeefe9',
    backgroundColor: '#eeefe9',
    previewImage: '/images/skins/sketchbook.png',
    icon192: '/images/icons/skin-sketchbook-192.png',
    icon512: '/images/icons/skin-sketchbook-512.png',
  },
  {
    id: 'riso',
    label: 'Riso',
    tagline: 'Overprinted race poster',
    description: 'Newsprint cream, heavy indigo gridlines, and huge multiply-blended Risograph numerals.',
    swatchBg: '#f3eee2',
    swatchAccent: '#ff48b0',
    themeColor: '#f3eee2',
    backgroundColor: '#f3eee2',
    previewImage: '/images/skins/riso.png',
    icon192: '/images/icons/skin-riso-192.png',
    icon512: '/images/icons/skin-riso-512.png',
  },
] as const;

export function isSkinId(value: unknown): value is SkinId {
  return typeof value === 'string' && (SKIN_IDS as readonly string[]).includes(value);
}

export function getSkinMeta(id: SkinId): SkinMeta {
  return SKINS.find(s => s.id === id) ?? SKINS[0];
}
