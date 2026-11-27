export type EquipmentZone =
  | 'bodyweight'
  | 'free-weights'
  | 'functional'
  | 'cables-racks'
  | 'machines'
  | 'cardio';

export interface EquipmentItem {
  slug: string;
  name: string;
  zone: EquipmentZone;
}

export const EQUIPMENT_ZONES: ReadonlyArray<{ id: EquipmentZone; label: string }> = [
  { id: 'bodyweight', label: 'Bodyweight & Floor' },
  { id: 'free-weights', label: 'Free Weights' },
  { id: 'functional', label: 'Functional & Turf' },
  { id: 'cables-racks', label: 'Cables & Racks' },
  { id: 'machines', label: 'Strength Machines' },
  { id: 'cardio', label: 'Cardio' },
] as const;

export const EQUIPMENT_CATALOG: readonly EquipmentItem[] = [
  // Bodyweight & Floor
  { slug: 'pull-up-bar', name: 'Pull-Up Bar', zone: 'bodyweight' },
  { slug: 'dip-station', name: 'Dip Station', zone: 'bodyweight' },
  { slug: 'plyo-box', name: 'Plyo Box', zone: 'bodyweight' },
  { slug: 'jump-rope', name: 'Jump Rope', zone: 'bodyweight' },
  { slug: 'resistance-bands', name: 'Resistance Bands', zone: 'bodyweight' },
  { slug: 'trx', name: 'TRX / Suspension Trainer', zone: 'bodyweight' },
  { slug: 'ab-mat', name: 'Exercise Mat', zone: 'bodyweight' },
  { slug: 'foam-roller', name: 'Foam Roller', zone: 'bodyweight' },

  // Free Weights
  { slug: 'dumbbells', name: 'Dumbbells', zone: 'free-weights' },
  { slug: 'kettlebells', name: 'Kettlebells', zone: 'free-weights' },
  { slug: 'barbell', name: 'Olympic Barbell', zone: 'free-weights' },
  { slug: 'ez-curl-bar', name: 'EZ Curl Bar', zone: 'free-weights' },
  { slug: 'bumper-plates', name: 'Bumper Plates', zone: 'free-weights' },
  { slug: 'squat-rack', name: 'Squat / Power Rack', zone: 'free-weights' },
  { slug: 'flat-bench', name: 'Flat Bench', zone: 'free-weights' },
  { slug: 'adjustable-bench', name: 'Adjustable Bench', zone: 'free-weights' },
  { slug: 'medicine-ball', name: 'Medicine Ball', zone: 'free-weights' },
  { slug: 'slam-ball', name: 'Slam Ball', zone: 'free-weights' },

  // Functional & Turf
  { slug: 'turf', name: 'Turf Lane', zone: 'functional' },
  { slug: 'weight-sled', name: 'Weight Sled / Prowler', zone: 'functional' },
  { slug: 'battle-ropes', name: 'Battle Ropes', zone: 'functional' },
  { slug: 'sandbag', name: 'Sandbag', zone: 'functional' },
  { slug: 'farmers-handles', name: 'Farmers Walk Handles', zone: 'functional' },

  // Cables & Racks
  { slug: 'cable-machine', name: 'Cable Crossover / Functional Trainer', zone: 'cables-racks' },
  { slug: 'lat-pulldown', name: 'Lat Pulldown', zone: 'cables-racks' },
  { slug: 'seated-cable-row', name: 'Seated Cable Row', zone: 'cables-racks' },
  { slug: 'smith-machine', name: 'Smith Machine', zone: 'cables-racks' },
  { slug: 'assisted-pullup-dip', name: 'Assisted Pull-Up / Dip', zone: 'cables-racks' },

  // Strength Machines
  { slug: 'leg-press', name: 'Leg Press', zone: 'machines' },
  { slug: 'hack-squat', name: 'Hack Squat', zone: 'machines' },
  { slug: 'leg-extension', name: 'Leg Extension', zone: 'machines' },
  { slug: 'leg-curl', name: 'Leg Curl', zone: 'machines' },
  { slug: 'chest-press-machine', name: 'Chest Press Machine', zone: 'machines' },
  { slug: 'shoulder-press-machine', name: 'Shoulder Press Machine', zone: 'machines' },
  { slug: 'pec-deck', name: 'Pec Deck / Rear Delt', zone: 'machines' },
  { slug: 'hip-abductor-adductor', name: 'Hip Abductor / Adductor', zone: 'machines' },
  { slug: 'glute-drive', name: 'Glute Drive / Hip Thrust Machine', zone: 'machines' },
  { slug: 'calf-raise-machine', name: 'Calf Raise Machine', zone: 'machines' },
  { slug: 'bicep-curl-machine', name: 'Bicep Curl Machine', zone: 'machines' },
  { slug: 'tricep-extension-machine', name: 'Tricep Extension Machine', zone: 'machines' },

  // Cardio
  { slug: 'treadmill', name: 'Treadmill', zone: 'cardio' },
  { slug: 'rower', name: 'Rowing Machine (Concept2)', zone: 'cardio' },
  { slug: 'air-bike', name: 'Assault / Air Bike', zone: 'cardio' },
  { slug: 'ski-erg', name: 'SkiErg', zone: 'cardio' },
  { slug: 'spin-bike', name: 'Spin / Stationary Bike', zone: 'cardio' },
  { slug: 'stair-climber', name: 'Stair Climber', zone: 'cardio' },
  { slug: 'elliptical', name: 'Elliptical', zone: 'cardio' },
] as const;

export const EQUIPMENT_BY_SLUG = new Map<string, EquipmentItem>(
  EQUIPMENT_CATALOG.map(item => [item.slug, item])
);

export function checkGymCompatibility(
  requiredEquipment: string[],
  gymEquipment: string[]
): { compatible: boolean; missing: string[] } {
  if (requiredEquipment.length === 0) return { compatible: true, missing: [] };
  const available = new Set(gymEquipment);
  const missing = requiredEquipment.filter(eq => !available.has(eq));
  return { compatible: missing.length === 0, missing };
}
