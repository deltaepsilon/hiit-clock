export interface GymTemplate {
  id: string;
  name: string;
  category: 'commercial' | 'home' | 'travel';
  summary: string;
  equipment: string[];
  notes?: string;
}

export const GYM_TEMPLATES: readonly GymTemplate[] = [
  {
    id: 'vasa-fitness',
    name: 'VASA Fitness',
    category: 'commercial',
    summary: 'Full free weights, squat racks, functional turf + weight sleds, cables, machines, and cardio.',
    equipment: [
      'pull-up-bar', 'dip-station', 'plyo-box', 'jump-rope', 'resistance-bands', 'trx', 'ab-mat',
      'dumbbells', 'kettlebells', 'barbell', 'ez-curl-bar', 'bumper-plates', 'squat-rack',
      'flat-bench', 'adjustable-bench', 'medicine-ball', 'slam-ball',
      'turf', 'weight-sled', 'battle-ropes',
      'cable-machine', 'lat-pulldown', 'seated-cable-row', 'smith-machine', 'assisted-pullup-dip',
      'leg-press', 'hack-squat', 'leg-extension', 'leg-curl', 'chest-press-machine',
      'shoulder-press-machine', 'pec-deck', 'hip-abductor-adductor', 'glute-drive',
      'calf-raise-machine', 'bicep-curl-machine', 'tricep-extension-machine',
      'treadmill', 'rower', 'spin-bike', 'stair-climber', 'elliptical',
    ],
  },
  {
    id: 'life-time',
    name: 'Life Time',
    category: 'commercial',
    summary: 'Athletic club with Olympic platforms, Concept2 rowers/SkiErgs, turf sleds, and full machines.',
    equipment: [
      'pull-up-bar', 'dip-station', 'plyo-box', 'jump-rope', 'resistance-bands', 'trx', 'ab-mat', 'foam-roller',
      'dumbbells', 'kettlebells', 'barbell', 'ez-curl-bar', 'bumper-plates', 'squat-rack',
      'flat-bench', 'adjustable-bench', 'medicine-ball', 'slam-ball',
      'turf', 'weight-sled', 'battle-ropes', 'sandbag', 'farmers-handles',
      'cable-machine', 'lat-pulldown', 'seated-cable-row', 'smith-machine', 'assisted-pullup-dip',
      'leg-press', 'hack-squat', 'leg-extension', 'leg-curl', 'chest-press-machine',
      'shoulder-press-machine', 'pec-deck', 'hip-abductor-adductor', 'glute-drive',
      'calf-raise-machine', 'bicep-curl-machine', 'tricep-extension-machine',
      'treadmill', 'rower', 'air-bike', 'ski-erg', 'spin-bike', 'stair-climber', 'elliptical',
    ],
  },
  {
    id: 'planet-fitness',
    name: 'Planet Fitness',
    category: 'commercial',
    summary: 'Smith machines, selectorized circuit, dumbbells up to 75 lb, cables, and cardio (no free squat racks/barbells).',
    notes: 'Dumbbells typically cap at 75 lb; no Olympic squat racks or free barbells.',
    equipment: [
      'ab-mat', 'resistance-bands', 'trx',
      'dumbbells', 'ez-curl-bar', 'adjustable-bench', 'flat-bench', 'medicine-ball',
      'cable-machine', 'lat-pulldown', 'seated-cable-row', 'smith-machine', 'assisted-pullup-dip',
      'leg-press', 'leg-extension', 'leg-curl', 'chest-press-machine',
      'shoulder-press-machine', 'pec-deck', 'hip-abductor-adductor', 'calf-raise-machine',
      'bicep-curl-machine', 'tricep-extension-machine',
      'treadmill', 'spin-bike', 'stair-climber', 'elliptical',
    ],
  },
  {
    id: 'la-fitness',
    name: 'LA Fitness',
    category: 'commercial',
    summary: 'Traditional commercial gym with Olympic racks, benches, dumbbells to 100+ lb, cables, and machines.',
    equipment: [
      'pull-up-bar', 'dip-station', 'ab-mat', 'resistance-bands',
      'dumbbells', 'kettlebells', 'barbell', 'ez-curl-bar', 'squat-rack',
      'flat-bench', 'adjustable-bench', 'medicine-ball',
      'cable-machine', 'lat-pulldown', 'seated-cable-row', 'smith-machine', 'assisted-pullup-dip',
      'leg-press', 'hack-squat', 'leg-extension', 'leg-curl', 'chest-press-machine',
      'shoulder-press-machine', 'pec-deck', 'hip-abductor-adductor', 'calf-raise-machine',
      'treadmill', 'spin-bike', 'stair-climber', 'elliptical',
    ],
  },
  {
    id: 'crossfit-box',
    name: 'CrossFit Box',
    category: 'commercial',
    summary: 'Olympic barbells, bumper plates, rigs, kettlebells, plyo boxes, Concept2 rowers, and Assault bikes.',
    equipment: [
      'pull-up-bar', 'dip-station', 'plyo-box', 'jump-rope', 'resistance-bands', 'ab-mat',
      'dumbbells', 'kettlebells', 'barbell', 'bumper-plates', 'squat-rack', 'medicine-ball', 'slam-ball',
      'turf', 'weight-sled', 'sandbag', 'rower', 'air-bike', 'ski-erg',
    ],
  },
  {
    id: 'hotel-gym',
    name: 'Hotel Gym',
    category: 'travel',
    summary: 'Dumbbells up to 50 lb, adjustable bench, exercise mat, and cardio machines.',
    notes: 'Dumbbells usually cap at 50 lb.',
    equipment: ['ab-mat', 'dumbbells', 'adjustable-bench', 'treadmill', 'elliptical', 'spin-bike'],
  },
  {
    id: 'apartment-fitness',
    name: 'Apartment Fitness Center',
    category: 'travel',
    summary: 'Dumbbells, adjustable bench, single cable trainer, pull-up bar, and cardio.',
    equipment: [
      'pull-up-bar', 'ab-mat', 'resistance-bands', 'dumbbells', 'kettlebells',
      'adjustable-bench', 'cable-machine', 'treadmill', 'spin-bike', 'elliptical',
    ],
  },
  {
    id: 'home-garage',
    name: 'Home / Garage Gym',
    category: 'home',
    summary: 'Power rack, barbell, dumbbells, kettlebells, pull-up bar, and bench.',
    equipment: [
      'pull-up-bar', 'ab-mat', 'jump-rope', 'resistance-bands',
      'dumbbells', 'kettlebells', 'barbell', 'bumper-plates', 'squat-rack', 'adjustable-bench',
    ],
  },
  {
    id: 'bodyweight-only',
    name: 'Bodyweight Only',
    category: 'home',
    summary: 'No equipment required — train anywhere.',
    equipment: ['ab-mat'],
  },
] as const;

export function getGymTemplateById(id: string): GymTemplate | undefined {
  return GYM_TEMPLATES.find(t => t.id === id);
}
