import type { FkAnimationSpec } from '@/lib/fk-engine';

export type MovementPattern =
  | 'push'
  | 'pull'
  | 'hinge'
  | 'squat'
  | 'lunge'
  | 'carry'
  | 'rotation'
  | 'cardio'
  | 'isometric';

export type BodyRegion =
  | 'upper-body'
  | 'lower-body'
  | 'core'
  | 'posterior-chain'
  | 'full-body';

export type MuscleGroup =
  | 'chest'
  | 'upper-back'
  | 'lats'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves'
  | 'abs'
  | 'obliques'
  | 'lower-back';

export type ExerciseTriageStatus = 'pending' | 'approved' | 'rejected';

export interface ExerciseGuide {
  slug: string;
  displayName: string;
  aliases: string[];
  movementPattern: MovementPattern;
  bodyRegions: BodyRegion[];
  primaryMuscles: MuscleGroup[];
  secondaryMuscles: MuscleGroup[];
  equipmentRequired: string[];
  shortCue: string;
  steps: string[];
  commonMistakes: string[];
  animStyle: 'squat' | 'push' | 'hinge' | 'plank' | 'cardio' | 'pull' | 'lunge' | 'curl';
  /** Optional 2-frame photo/illustration flipbook URLs (e.g. from free-exercise-db). */
  imageFrames?: string[];
  /** Deterministic Forward-Kinematics (FK) joint-angle animation spec. */
  fkAnimation?: FkAnimationSpec;
  /** Standalone SMIL-animated <svg viewBox="0 0 300 300"> markup for legacy entries. */
  svgMarkup?: string;
  /** Optional legacy 2-4 custom 64x64 SVG inner-markup pose frames. */
  svgFrames?: string[];
  /** Triage state for admin review of generated animations & notes. */
  triageStatus?: ExerciseTriageStatus;
  /** Timestamp when first created in the shared exercise library. */
  createdAt?: number;
  /** Timestamp when saved/updated in the shared exercise library. */
  updatedAt?: number;
}

export const EXERCISE_CATALOG: readonly ExerciseGuide[] = [
  {
    slug: 'air-squat',
    displayName: 'Air Squat',
    aliases: ['squat', 'squats', 'air squats', 'bodyweight squat', 'bodyweight squats'],
    movementPattern: 'squat',
    bodyRegions: ['lower-body'],
    primaryMuscles: ['quads', 'glutes'],
    secondaryMuscles: ['hamstrings', 'abs'],
    equipmentRequired: [],
    shortCue: 'Chest tall, sit hips back and down until thighs are parallel, drive through mid-foot.',
    steps: [
      'Stand with feet shoulder-width apart and toes slightly turned out.',
      'Brace your core and push your hips back as you bend your knees.',
      'Lower until hips reach knee height while keeping heels flat.',
      'Drive through your feet to stand tall and squeeze glutes at the top.',
    ],
    commonMistakes: ['Knees caving inward', 'Heels lifting off the floor', 'Rounding lower back'],
    animStyle: 'squat',
  },
  {
    slug: 'back-squat',
    displayName: 'Back Squat',
    aliases: ['barbell squat', 'barbell back squat', 'back squats'],
    movementPattern: 'squat',
    bodyRegions: ['lower-body', 'posterior-chain'],
    primaryMuscles: ['quads', 'glutes'],
    secondaryMuscles: ['hamstrings', 'lower-back', 'abs'],
    equipmentRequired: ['barbell', 'squat-rack'],
    shortCue: 'Rest bar across upper traps, brace hard, descend with control, drive straight up.',
    steps: [
      'Set the barbell across your upper traps/rear delts and unrack cleanly.',
      'Take a deep breath into your belly and brace your core.',
      'Sit down between your hips until thighs are at least parallel to the floor.',
      'Drive upward maintaining an upright torso and steady knee tracking.',
    ],
    commonMistakes: ['Dropping chest forward out of the hole', 'Partial depth', 'Loose upper back'],
    animStyle: 'squat',
  },
  {
    slug: 'goblet-squat',
    displayName: 'Goblet Squat',
    aliases: ['goblet squats', 'kb goblet squat', 'db goblet squat'],
    movementPattern: 'squat',
    bodyRegions: ['lower-body'],
    primaryMuscles: ['quads', 'glutes'],
    secondaryMuscles: ['abs', 'upper-back'],
    equipmentRequired: ['kettlebells'],
    shortCue: 'Hold weight tight at chest, elbows down, sit deep between knees.',
    steps: [
      'Hold a kettlebell or dumbbell vertically against your chest.',
      'Keep elbows tucked and chest proud as you squat down.',
      'Touch elbows inside knees at the bottom, then stand tall.',
    ],
    commonMistakes: ['Letting weight pull torso forward', 'Shrugging shoulders'],
    animStyle: 'squat',
  },
  {
    slug: 'jump-squat',
    displayName: 'Jump Squat',
    aliases: ['squat jumps', 'jump squats', 'squat jump'],
    movementPattern: 'squat',
    bodyRegions: ['lower-body'],
    primaryMuscles: ['quads', 'glutes', 'calves'],
    secondaryMuscles: ['hamstrings'],
    equipmentRequired: [],
    shortCue: 'Drop into a crisp squat, explode straight up, land softly on mid-foot.',
    steps: [
      'Lower into a controlled quarter-to-parallel squat.',
      'Swing arms back and drive explosively off the floor.',
      'Land softly with knees slightly bent and absorb into the next rep.',
    ],
    commonMistakes: ['Stiff-legged landings', 'Knees knocking together'],
    animStyle: 'squat',
  },
  {
    slug: 'push-up',
    displayName: 'Push-Up',
    aliases: ['push ups', 'pushups', 'pushup', 'push-ups'],
    movementPattern: 'push',
    bodyRegions: ['upper-body', 'core'],
    primaryMuscles: ['chest', 'triceps'],
    secondaryMuscles: ['shoulders', 'abs'],
    equipmentRequired: [],
    shortCue: 'Straight line head to heels, elbows at ~45°, chest to floor, press clean.',
    steps: [
      'Place hands slightly wider than shoulder-width in a rigid plank.',
      'Lower your chest toward the floor with elbows angled ~45° from ribs.',
      'Press through palms to full arm extension without sagging hips.',
    ],
    commonMistakes: ['Flaring elbows to 90°', 'Sagging lower back', 'Half reps'],
    animStyle: 'push',
  },
  {
    slug: 'burpee',
    displayName: 'Burpee',
    aliases: ['burpees'],
    movementPattern: 'cardio',
    bodyRegions: ['full-body'],
    primaryMuscles: ['quads', 'chest', 'shoulders'],
    secondaryMuscles: ['glutes', 'abs', 'triceps'],
    equipmentRequired: [],
    shortCue: 'Hands down, jump back to plank, chest down, pop feet in, jump tall.',
    steps: [
      'Drop hands to the floor just outside your feet.',
      'Jump or step feet back into a plank and lower chest to the floor.',
      'Press up, snap feet forward, and jump vertically with hands overhead.',
    ],
    commonMistakes: ['Worming lower back off the floor', 'Skipping full hip extension at top'],
    animStyle: 'cardio',
  },
  {
    slug: 'high-knees',
    displayName: 'High Knees',
    aliases: ['high knee', 'high knees run'],
    movementPattern: 'cardio',
    bodyRegions: ['lower-body', 'core'],
    primaryMuscles: ['quads', 'calves', 'abs'],
    secondaryMuscles: ['glutes'],
    equipmentRequired: [],
    shortCue: 'Drive knees to hip height on the balls of your feet, pump arms fast.',
    steps: [
      'Run in place driving alternating knees up to waist height.',
      'Stay light on the balls of your feet and keep torso tall.',
      'Pump bent arms in rhythm to keep cadence crisp.',
    ],
    commonMistakes: ['Leaning backward', 'Landing heavy on heels'],
    animStyle: 'cardio',
  },
  {
    slug: 'jumping-jacks',
    displayName: 'Jumping Jacks',
    aliases: ['jumping jack', 'star jumps'],
    movementPattern: 'cardio',
    bodyRegions: ['full-body'],
    primaryMuscles: ['calves', 'shoulders'],
    secondaryMuscles: ['quads', 'glutes'],
    equipmentRequired: [],
    shortCue: 'Light bounce on balls of feet, full overhead clap, steady breathing.',
    steps: [
      'Start standing tall with feet together and arms at your sides.',
      'Jump feet wider than hips while sweeping arms overhead.',
      'Jump back to start in one smooth, rhythmic motion.',
    ],
    commonMistakes: ['Half-raising arms', 'Stiff knees on landing'],
    animStyle: 'cardio',
  },
  {
    slug: 'mountain-climber',
    displayName: 'Mountain Climbers',
    aliases: ['mountain climbers', 'mountain climber'],
    movementPattern: 'cardio',
    bodyRegions: ['core', 'full-body'],
    primaryMuscles: ['abs', 'shoulders'],
    secondaryMuscles: ['quads', 'triceps'],
    equipmentRequired: [],
    shortCue: 'Strong high plank, hips level, drive knees rapidly toward chest.',
    steps: [
      'Start in a solid high plank with shoulders stacked over wrists.',
      'Drive one knee toward your chest without piking your hips.',
      'Quickly switch legs while maintaining a tight core.',
    ],
    commonMistakes: ['Hips bouncing high in the air', 'Shoulders drifting behind hands'],
    animStyle: 'plank',
  },
  {
    slug: 'plank',
    displayName: 'Plank',
    aliases: ['elbow plank', 'forearm plank', 'front plank', 'high plank'],
    movementPattern: 'isometric',
    bodyRegions: ['core'],
    primaryMuscles: ['abs'],
    secondaryMuscles: ['shoulders', 'glutes', 'lower-back'],
    equipmentRequired: [],
    shortCue: 'Elbows under shoulders, glutes squeezed, ribs tucked, straight rigid line.',
    steps: [
      'Rest on forearms with elbows directly beneath shoulders.',
      'Squeeze glutes and quads while pulling belly button slightly inward.',
      'Hold a straight line from ears to ankles and breathe steadily.',
    ],
    commonMistakes: ['Hips sagging toward floor', 'Holding breath', 'Piking hips too high'],
    animStyle: 'plank',
  },
  {
    slug: 'side-plank',
    displayName: 'Side Plank',
    aliases: ['side planks', 'left side plank', 'right side plank'],
    movementPattern: 'isometric',
    bodyRegions: ['core'],
    primaryMuscles: ['obliques', 'abs'],
    secondaryMuscles: ['shoulders', 'glutes'],
    equipmentRequired: [],
    shortCue: 'Elbow under shoulder, lift hips high, stack shoulders and feet.',
    steps: [
      'Prop yourself on one forearm with elbow directly beneath shoulder.',
      'Lift hips off the floor so your body forms a straight diagonal line.',
      'Hold without letting hips dip or rotate forward.',
    ],
    commonMistakes: ['Letting bottom hip sink', 'Rolling chest toward the floor'],
    animStyle: 'plank',
  },
  {
    slug: 'kettlebell-swing',
    displayName: 'Kettlebell Swing',
    aliases: ['swings', 'kb swing', 'kb swings', 'kettlebell swings', 'russian swing'],
    movementPattern: 'hinge',
    bodyRegions: ['posterior-chain', 'full-body'],
    primaryMuscles: ['glutes', 'hamstrings'],
    secondaryMuscles: ['lower-back', 'abs', 'forearms'],
    equipmentRequired: ['kettlebells'],
    shortCue: 'Hinge at hips (not a squat), snap hips hard to float bell to chest height.',
    steps: [
      'Hike the kettlebell back high between your thighs with a flat back.',
      'Snap hips forward explosively, locking knees and squeezing glutes.',
      'Let the bell float to chest height with relaxed arms, then hinge again.',
    ],
    commonMistakes: ['Squatting instead of hinging', 'Lifting bell with shoulders', 'Rounding back'],
    animStyle: 'hinge',
  },
  {
    slug: 'kettlebell-slingshot',
    displayName: 'Kettlebell Slingshot',
    aliases: ['slingshot', 'slingshot clockwise', 'slingshot counter-clockwise', 'around the world'],
    movementPattern: 'rotation',
    bodyRegions: ['core', 'upper-body'],
    primaryMuscles: ['abs', 'obliques', 'forearms'],
    secondaryMuscles: ['shoulders', 'glutes'],
    equipmentRequired: ['kettlebells'],
    shortCue: 'Stand tall, brace core, pass kettlebell smoothly around hips without swaying.',
    steps: [
      'Stand tall with feet hip-width apart and glutes lightly engaged.',
      'Pass the kettlebell hand-to-hand in front of and behind your hips.',
      'Keep your torso rock-steady against the rotational momentum.',
    ],
    commonMistakes: ['Hips swaying side-to-side', 'Shrugging shoulders'],
    animStyle: 'hinge',
  },
  {
    slug: 'pull-up',
    displayName: 'Pull-Up',
    aliases: ['pull ups', 'pullups', 'chin up', 'chin ups', 'подтягиваний'],
    movementPattern: 'pull',
    bodyRegions: ['upper-body', 'posterior-chain'],
    primaryMuscles: ['lats', 'upper-back', 'biceps'],
    secondaryMuscles: ['forearms', 'abs'],
    equipmentRequired: ['pull-up-bar'],
    shortCue: 'Dead hang, pull elbows down toward ribs, chin over bar, lower with control.',
    steps: [
      'Grip the bar slightly wider than shoulders in a full dead hang.',
      'Depress shoulder blades and pull chest toward the bar.',
      'Clear chin over the bar and lower smoothly to full extension.',
    ],
    commonMistakes: ['Kipping/swinging legs', 'Half-range reps', 'Shrugging at top'],
    animStyle: 'pull',
  },
  {
    slug: 'bicep-curl',
    displayName: 'Bicep Curls',
    aliases: ['curls', 'bicep curl', 'dumbbell curls', 'db curls', 'hammer curls'],
    movementPattern: 'pull',
    bodyRegions: ['upper-body'],
    primaryMuscles: ['biceps'],
    secondaryMuscles: ['forearms'],
    equipmentRequired: ['dumbbells'],
    shortCue: 'Pin elbows to ribs, curl smoothly to shoulders, lower slowly without swinging.',
    steps: [
      'Stand tall holding dumbbells at your sides with palms facing forward.',
      'Keep elbows tucked at your sides and curl weights toward shoulders.',
      'Squeeze biceps at the top and lower with a 2-second controlled descent.',
    ],
    commonMistakes: ['Swinging torso for momentum', 'Elbows drifting forward'],
    animStyle: 'curl',
  },
  {
    slug: 'lunge',
    displayName: 'Lunges',
    aliases: ['lunge', 'forward lunge', 'reverse lunge', 'walking lunges', 'lunge jumps', 'jumping lunges'],
    movementPattern: 'lunge',
    bodyRegions: ['lower-body'],
    primaryMuscles: ['quads', 'glutes'],
    secondaryMuscles: ['hamstrings', 'calves', 'abs'],
    equipmentRequired: [],
    shortCue: 'Long controlled stride, drop back knee softly toward floor, drive through front heel.',
    steps: [
      'Step forward or backward keeping your torso upright.',
      'Lower until both knees reach roughly 90 degrees.',
      'Drive through your front foot to return to standing.',
    ],
    commonMistakes: ['Front knee collapsing inward', 'Slamming back knee into floor'],
    animStyle: 'lunge',
  },
  {
    slug: 'russian-twist',
    displayName: 'Russian Twists',
    aliases: ['russian twists', 'russian twist'],
    movementPattern: 'rotation',
    bodyRegions: ['core'],
    primaryMuscles: ['obliques', 'abs'],
    secondaryMuscles: [],
    equipmentRequired: [],
    shortCue: 'Lean back slightly with flat spine, rotate ribcage side-to-side with control.',
    steps: [
      'Sit with knees bent, heels down (or lifted), leaning back ~45°.',
      'Brace core and rotate torso smoothly from left to right.',
      'Move your shoulders with your hands rather than just tapping arms.',
    ],
    commonMistakes: ['Rounding lower back', 'Moving only arms without rotating torso'],
    animStyle: 'plank',
  },
  {
    slug: 'glute-bridge',
    displayName: 'Glute Bridge',
    aliases: ['one leg glute bridge', 'glute bridges', 'hip thrust', 'hip bridge'],
    movementPattern: 'hinge',
    bodyRegions: ['lower-body', 'posterior-chain'],
    primaryMuscles: ['glutes', 'hamstrings'],
    secondaryMuscles: ['lower-back', 'abs'],
    equipmentRequired: [],
    shortCue: 'Drive through heels, squeeze glutes to full hip lock without overarching back.',
    steps: [
      'Lie on your back with knees bent and feet planted hip-width apart.',
      'Drive through heels to lift hips until knees, hips, and shoulders align.',
      'Pause 1 second at the top squeezing glutes, then lower with control.',
    ],
    commonMistakes: ['Overarching lower back at top', 'Pushing through toes'],
    animStyle: 'hinge',
  },
  {
    slug: 'tricep-dips',
    displayName: 'Tricep Dips',
    aliases: ['dips', 'bench dips', 'tricep dip'],
    movementPattern: 'push',
    bodyRegions: ['upper-body'],
    primaryMuscles: ['triceps'],
    secondaryMuscles: ['chest', 'shoulders'],
    equipmentRequired: ['flat-bench'],
    shortCue: 'Keep back close to bench/bars, elbows tracking straight back, press to lockout.',
    steps: [
      'Grip edge of a bench or parallel bars with shoulders packed down.',
      'Lower until upper arms are roughly parallel to the floor.',
      'Press smoothly back up to straight arms.',
    ],
    commonMistakes: ['Shrugging shoulders toward ears', 'Dropping too deep with rounded shoulders'],
    animStyle: 'push',
  },
  {
    slug: 'sled-push',
    displayName: 'Sled Push',
    aliases: ['prowler push', 'weight sled', 'sled pushes', 'turf sled'],
    movementPattern: 'push',
    bodyRegions: ['lower-body', 'full-body'],
    primaryMuscles: ['quads', 'glutes', 'calves'],
    secondaryMuscles: ['abs', 'shoulders'],
    equipmentRequired: ['weight-sled', 'turf'],
    shortCue: 'Lean in at ~45°, arms locked or tucked, drive powerfully through balls of feet.',
    steps: [
      'Grip sled handles with a strong forward lean and neutral spine.',
      'Take powerful, rhythmic piston-like strides driving knees forward.',
      'Keep core braced so force transfers straight into the sled.',
    ],
    commonMistakes: ['Standing too upright', 'Overstriding'],
    animStyle: 'lunge',
  },
  {
    slug: 'calf-raise',
    displayName: 'Calf Raises',
    aliases: ['calf raises', 'standing calf raise', 'calf raise'],
    movementPattern: 'push',
    bodyRegions: ['lower-body'],
    primaryMuscles: ['calves'],
    secondaryMuscles: [],
    equipmentRequired: [],
    shortCue: 'Full stretch at bottom, press high onto big toe, pause 1 second at top.',
    steps: [
      'Stand with balls of feet on the floor or a raised edge.',
      'Press up onto your toes as high as possible and pause.',
      'Lower heels slowly to a full stretch before the next rep.',
    ],
    commonMistakes: ['Bouncing rapidly at bottom', 'Rolling onto outer edges of feet'],
    animStyle: 'squat',
  },
  {
    slug: 'jump-rope',
    displayName: 'Jump Rope',
    aliases: ['skipping', 'double unders', 'single unders'],
    movementPattern: 'cardio',
    bodyRegions: ['lower-body', 'full-body'],
    primaryMuscles: ['calves'],
    secondaryMuscles: ['quads', 'shoulders', 'forearms'],
    equipmentRequired: ['jump-rope'],
    shortCue: 'Elbows tucked, spin from wrists, small light hops on balls of feet.',
    steps: [
      'Hold handles lightly with elbows close to your ribs.',
      'Turn the rope with small wrist circles and hop just 1–2 inches.',
      'Land softly on the balls of your feet with relaxed knees.',
    ],
    commonMistakes: ['Swinging entire arms', 'Jumping too high / donkey kicking'],
    animStyle: 'cardio',
  },
];

const EXERCISE_BY_SLUG = new Map<string, ExerciseGuide>();
const ALIAS_MAP = new Map<string, ExerciseGuide>();

export function normalizeExerciseName(input: string): string {
  return input
    .toLowerCase()
    .replace(/^\d+[\.\)\-:\s]+/, '')
    .replace(/[-_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

for (const ex of EXERCISE_CATALOG) {
  EXERCISE_BY_SLUG.set(ex.slug, ex);
  ALIAS_MAP.set(normalizeExerciseName(ex.displayName), ex);
  ALIAS_MAP.set(normalizeExerciseName(ex.slug.replace(/-/g, ' ')), ex);
  for (const alias of ex.aliases) {
    ALIAS_MAP.set(normalizeExerciseName(alias), ex);
  }
}

export function getExerciseBySlug(slug?: string | null): ExerciseGuide | null {
  if (!slug) return null;
  return EXERCISE_BY_SLUG.get(slug) ?? null;
}

/** Exercises whose name appears in phrases like "3x10 Back Squat", longest name first. */
export function findExercisesNamedIn(rawName: string): ExerciseGuide[] {
  const name = normalizeExerciseName(rawName);
  const named = [...ALIAS_MAP]
    .filter(([alias]) => alias === name || (alias.length >= 4 && name.includes(alias)))
    .sort(([a], [b]) => b.length - a.length)
    .map(([, exercise]) => exercise);
  return [...new Set(named)];
}

export function lookupCachedExercise(rawName: string): ExerciseGuide | null {
  return findExercisesNamedIn(rawName)[0] ?? null;
}
