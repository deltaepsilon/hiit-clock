import crossfitRaw from './presets/crossfit.json';
import fitnessBlenderRaw from './presets/fitnessblender.json';
import flexibilityRaw from './presets/flexibility.json';
import kettlebellRaw from './presets/kettlebell.json';
import powerliftingRaw from './presets/powerlifting.json';
import strongliftsRaw from './presets/stronglifts.json';
import tabataRaw from './presets/tabata.json';
import { SHARED_USER, type Period, type Timer } from '@/core/types';

export type CategorySlug =
  | 'kettlebell'
  | 'flexibility'
  | 'fitness-blender'
  | 'crossfit'
  | 'powerlifting'
  | 'stronglifts'
  | 'tabata'
  | 'custom';

export interface CategoryMeta {
  slug: CategorySlug;
  name: string;
  emoji: string;
  description: string;
}

export const CATEGORIES: readonly CategoryMeta[] = [
  {
    slug: 'kettlebell',
    name: 'Kettlebell',
    emoji: '🏋️',
    description: 'Kettlebell conditioning intervals, complexes, and swing timers.',
  },
  {
    slug: 'flexibility',
    name: 'Flexibility',
    emoji: '🧘',
    description: 'Timed mobility holds, splits progressions, and stretching routines.',
  },
  {
    slug: 'fitness-blender',
    name: 'Fitness Blender',
    emoji: '🔥',
    description: 'HIIT and strength interval timers inspired by Fitness Blender workouts.',
  },
  {
    slug: 'crossfit',
    name: 'CrossFit',
    emoji: '🏋',
    description: 'EMOM, AMRAP, and WOD interval timers built for CrossFit sessions.',
  },
  {
    slug: 'powerlifting',
    name: 'Powerlifting',
    emoji: '⚡',
    description: 'Heavy set and rest timers for squat, bench, and deadlift blocks.',
  },
  {
    slug: 'stronglifts',
    name: 'Stronglifts',
    emoji: '💪',
    description: '5x5 rest timers calibrated for StrongLifts progression.',
  },
  {
    slug: 'tabata',
    name: 'Tabata',
    emoji: '⏰',
    description: 'Classic 20/10, 20/40, 30/30, and 60/30 Tabata interval clocks.',
  },
  {
    slug: 'custom',
    name: 'Custom',
    emoji: '✏️',
    description: 'Browse all preset timers or build your own interval workout from scratch.',
  },
] as const;

interface RawPreset {
  __id?: string;
  id?: string;
  uid?: string;
  name?: string;
  description?: string;
  tags?: string[];
  periods?: Array<{
    id?: string;
    name?: string;
    totalSeconds?: number;
    type?: string;
  }>;
}

function hydrateRaw(rawList: RawPreset[], category: CategorySlug): Timer[] {
  return rawList.map((item, idx) => {
    const id = item.__id || item.id || `${category}-${idx + 1}`;
    const periods: Period[] = (item.periods ?? []).map((p, pIdx) => ({
      id: p.id || `${id}-p-${pIdx}`,
      name: p.name || (p.type === 'rest' ? 'Rest' : `Round ${pIdx + 1}`),
      totalSeconds: Math.max(1, Math.round(Number(p.totalSeconds) || 20)),
      type: p.type === 'rest' ? 'rest' : p.type === 'prepare' ? 'prepare' : 'work',
    }));
    return {
      id,
      uid: item.uid || SHARED_USER,
      name: item.name || 'Untitled Timer',
      description: item.description?.trim() || undefined,
      tags: item.tags ?? [category],
      periods,
      isSearchable: true,
    };
  });
}

const BY_CATEGORY: Record<CategorySlug, Timer[]> = {
  crossfit: hydrateRaw(crossfitRaw as RawPreset[], 'crossfit'),
  'fitness-blender': hydrateRaw(fitnessBlenderRaw as RawPreset[], 'fitness-blender'),
  flexibility: hydrateRaw(flexibilityRaw as RawPreset[], 'flexibility'),
  kettlebell: hydrateRaw(kettlebellRaw as RawPreset[], 'kettlebell'),
  powerlifting: hydrateRaw(powerliftingRaw as RawPreset[], 'powerlifting'),
  stronglifts: hydrateRaw(strongliftsRaw as RawPreset[], 'stronglifts'),
  tabata: hydrateRaw(tabataRaw as RawPreset[], 'tabata'),
  custom: [],
};

const ALL_PRESETS_MAP = new Map<string, Timer>();
for (const slug of Object.keys(BY_CATEGORY) as CategorySlug[]) {
  for (const timer of BY_CATEGORY[slug]) {
    if (!ALL_PRESETS_MAP.has(timer.id)) {
      ALL_PRESETS_MAP.set(timer.id, timer);
    }
  }
}

export const ALL_PRESETS: Timer[] = Array.from(ALL_PRESETS_MAP.values());
BY_CATEGORY.custom = ALL_PRESETS;

export function getCategoryMeta(slug: string): CategoryMeta | undefined {
  return CATEGORIES.find(c => c.slug === slug);
}

export function getPresetsByCategory(slug: CategorySlug): Timer[] {
  return BY_CATEGORY[slug] ?? [];
}

export function getPresetById(id: string): Timer | undefined {
  return ALL_PRESETS_MAP.get(id);
}
