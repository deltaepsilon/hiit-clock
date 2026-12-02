export type FkPosture = 'standing' | 'supine' | 'prone' | 'seated' | 'hanging' | 'inverted';
export type FkView = 'side' | 'front';
export type FkEquipment =
  | 'none'
  | 'barbell'
  | 'barbell-back'
  | 'barbell-front'
  | 'dumbbells'
  | 'kettlebell'
  | 'pullup-bar'
  | 'bench-barbell'
  | 'bench-dumbbells'
  | 'bench-bodyweight'
  | 'box';

export type FkHighlightJoint = 'shoulder' | 'elbow' | 'hip' | 'knee' | 'ankle' | 'torso';

export interface FkKeyframe {
  /** Torso angle in degrees:
   *  Side view: 0 = upright, +90 = flat horizontal forward (prone/hinged right), -90 = flat horizontal supine (head left).
   *  Front view: lateral tilt (-35..+35, usually 0).
   */
  torso: number;
  /** Thigh angle from straight down in degrees:
   *  Side view: 0 = straight down, +90 = horizontal forward (+x), -45 = behind (-x).
   *  Front view: leg abduction angle (0 = straight down, 45 = wide).
   */
  nearHip: number;
  farHip: number;
  /** Knee flexion in degrees (>= 0): 0 = straight leg, 90 = right angle, 135 = deep squat. */
  nearKnee: number;
  farKnee: number;
  /** Upper arm angle from straight down in degrees:
   *  Side view: 0 = hanging down, +90 = straight forward (+x), +180 = straight overhead, -45 = behind.
   *  Front view: arm abduction from sides (0 = down, 90 = T-pose, 175 = overhead).
   */
  nearShoulder: number;
  farShoulder: number;
  /** Elbow flexion in degrees (>= 0): 0 = straight arm, 90 = 90° bend, 145 = tight rack/curl. */
  nearElbow: number;
  farElbow: number;
  /** Optional lateral elbow flare (abduction out to the sides in side-view, 0..80°).
   *  Foreshortens upper arm in 2D side-view so Bench Press / Push-Up bars travel straight down to the chest.
   */
  nearShoulderFlare?: number;
  farShoulderFlare?: number;
  /** Optional vertical jump lift above ground (0..75px) for Box Jump / Jump Squat / Jump Lunge. */
  jumpY?: number;
  /** Optional horizontal translation offset (-70..+70px) for Box Jump / Step-Up / Skater. */
  shiftX?: number;
  /** Optional spine curvature (-25..+25px) for Cat-Cow / Superman / Forward Fold. */
  spineCurve?: number;
  /** Optional heel lift (0..18px) keeping toes on ground for Calf Raises. */
  heelLift?: number;
}

export interface FkAnimationSpec {
  posture: FkPosture;
  view: FkView;
  equipment: FkEquipment;
  durationSec?: number;
  peakHold?: number;
  highlightJoint?: FkHighlightJoint;
  keyframes: FkKeyframe[];
}

export interface Point2D {
  x: number;
  y: number;
}

export interface SolvedFkPose {
  head: Point2D;
  neck: Point2D;
  shoulder: Point2D;
  hip: Point2D;
  nearShoulderOrigin: Point2D;
  farShoulderOrigin: Point2D;
  nearHipOrigin: Point2D;
  farHipOrigin: Point2D;
  nearElbow: Point2D;
  nearHand: Point2D;
  farElbow: Point2D;
  farHand: Point2D;
  nearKnee: Point2D;
  nearAnkle: Point2D;
  nearToe: Point2D;
  farKnee: Point2D;
  farAnkle: Point2D;
  farToe: Point2D;
  highlightPoint: Point2D;
}

// Rigid anatomical segment lengths (in 300x300 viewBox units)
export const FK_SEGMENTS = {
  HEAD_R: 14,
  NECK: 11,
  TORSO: 64,
  UPPER_ARM: 34,
  FOREARM: 32,
  THIGH: 48,
  SHIN: 48,
  FOOT: 18,
  SHOULDER_HALF_W: 20, // front view
  HIP_HALF_W: 13, // front view
  GROUND_Y: 256,
  BENCH_Y: 198,
  BAR_Y: 46,
} as const;

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function num(v: unknown, fallback: number): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

const VALID_POSTURES = new Set<FkPosture>([
  'standing',
  'supine',
  'prone',
  'seated',
  'hanging',
  'inverted',
]);
const VALID_VIEWS = new Set<FkView>(['side', 'front']);
const VALID_EQUIPMENT = new Set<FkEquipment>([
  'none',
  'barbell',
  'barbell-back',
  'barbell-front',
  'dumbbells',
  'kettlebell',
  'pullup-bar',
  'bench-barbell',
  'bench-dumbbells',
  'bench-bodyweight',
  'box',
]);
const VALID_HIGHLIGHTS = new Set<FkHighlightJoint>([
  'shoulder',
  'elbow',
  'hip',
  'knee',
  'ankle',
  'torso',
]);

/** Validates & normalizes an untrusted FK spec (e.g. from Gemini or Firestore). */
export function sanitizeFkSpec(raw: unknown): FkAnimationSpec | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.keyframes) || obj.keyframes.length < 2) return null;

  const posture: FkPosture = VALID_POSTURES.has(obj.posture as FkPosture)
    ? (obj.posture as FkPosture)
    : 'standing';
  const view: FkView = VALID_VIEWS.has(obj.view as FkView) ? (obj.view as FkView) : 'side';
  const equipment: FkEquipment = VALID_EQUIPMENT.has(obj.equipment as FkEquipment)
    ? (obj.equipment as FkEquipment)
    : 'none';
  const highlightJoint: FkHighlightJoint = VALID_HIGHLIGHTS.has(
    obj.highlightJoint as FkHighlightJoint
  )
    ? (obj.highlightJoint as FkHighlightJoint)
    : 'hip';

  const keyframes: FkKeyframe[] = obj.keyframes.slice(0, 5).map(kf => {
    const k = (kf && typeof kf === 'object' ? kf : {}) as Record<string, unknown>;
    const nearHip = clamp(num(k.nearHip, 0), -135, 185);
    const nearKnee = clamp(num(k.nearKnee, 0), 0, 150);
    const nearShoulder = clamp(num(k.nearShoulder, 0), -180, 220);
    const nearElbow = clamp(num(k.nearElbow, 0), 0, 170);
    const nearShoulderFlare = clamp(num(k.nearShoulderFlare, 0), 0, 80);
    const jumpY = clamp(num(k.jumpY, 0), 0, 75);
    const shiftX = clamp(num(k.shiftX, 0), -70, 70);
    const spineCurve = clamp(num(k.spineCurve, 0), -25, 25);
    const heelLift = clamp(num(k.heelLift, 0), 0, 18);
    return {
      torso: clamp(num(k.torso, 0), -130, 195),
      nearHip,
      farHip: clamp(num(k.farHip, nearHip), -135, 185),
      nearKnee,
      farKnee: clamp(num(k.farKnee, nearKnee), 0, 150),
      nearShoulder,
      farShoulder: clamp(num(k.farShoulder, nearShoulder), -180, 220),
      nearElbow,
      farElbow: clamp(num(k.farElbow, nearElbow), 0, 170),
      ...(nearShoulderFlare > 0 || num(k.farShoulderFlare, 0) > 0
        ? {
            nearShoulderFlare,
            farShoulderFlare: clamp(num(k.farShoulderFlare, nearShoulderFlare), 0, 80),
          }
        : {}),
      ...(jumpY > 0 ? { jumpY } : {}),
      ...(shiftX !== 0 ? { shiftX } : {}),
      ...(spineCurve !== 0 ? { spineCurve } : {}),
      ...(heelLift > 0 ? { heelLift } : {}),
    };
  });

  if (keyframes.length < 2) return null;

  return {
    posture,
    view,
    equipment,
    durationSec: clamp(num(obj.durationSec, 3.2), 1.4, 7.0),
    peakHold: clamp(num(obj.peakHold, 0.14), 0, 0.35),
    highlightJoint,
    keyframes,
  };
}

/** Interpolates keyframes smoothly over normalized cycle phase `u` in [0, 1):
 *  0 -> peak -> hold -> 0 (ping-pong with cubic easing).
 */
export function sampleFkKeyframe(spec: FkAnimationSpec, u: number): FkKeyframe {
  const kfs = spec.keyframes;
  if (kfs.length === 1) return kfs[0];

  const hold = clamp(spec.peakHold ?? 0.14, 0, 0.35);
  const halfMove = (1 - hold) / 2;
  const wrapped = ((u % 1) + 1) % 1;

  // Map cycle phase [0,1) -> forward progress `p` in [0, 1]
  let p = 0;
  if (wrapped < halfMove) {
    p = easeInOutCubic(wrapped / halfMove);
  } else if (wrapped < halfMove + hold) {
    p = 1;
  } else {
    p = 1 - easeInOutCubic((wrapped - halfMove - hold) / halfMove);
  }

  const maxIdx = kfs.length - 1;
  const scaled = p * maxIdx;
  const idxA = Math.min(maxIdx, Math.floor(scaled));
  const idxB = Math.min(maxIdx, idxA + 1);
  const localT = scaled - idxA;
  const a = kfs[idxA];
  const b = kfs[idxB];

  return {
    torso: lerp(a.torso, b.torso, localT),
    nearHip: lerp(a.nearHip, b.nearHip, localT),
    farHip: lerp(a.farHip, b.farHip, localT),
    nearKnee: lerp(a.nearKnee, b.nearKnee, localT),
    farKnee: lerp(a.farKnee, b.farKnee, localT),
    nearShoulder: lerp(a.nearShoulder, b.nearShoulder, localT),
    farShoulder: lerp(a.farShoulder, b.farShoulder, localT),
    nearElbow: lerp(a.nearElbow, b.nearElbow, localT),
    farElbow: lerp(a.farElbow, b.farElbow, localT),
    nearShoulderFlare: lerp(a.nearShoulderFlare ?? 0, b.nearShoulderFlare ?? 0, localT),
    farShoulderFlare: lerp(a.farShoulderFlare ?? 0, b.farShoulderFlare ?? 0, localT),
    jumpY: lerp(a.jumpY ?? 0, b.jumpY ?? 0, localT),
    shiftX: lerp(a.shiftX ?? 0, b.shiftX ?? 0, localT),
    spineCurve: lerp(a.spineCurve ?? 0, b.spineCurve ?? 0, localT),
    heelLift: lerp(a.heelLift ?? 0, b.heelLift ?? 0, localT),
  };
}

function translatePose(pose: SolvedFkPose, dx: number, dy: number): SolvedFkPose {
  const move = (p: Point2D): Point2D => ({ x: p.x + dx, y: p.y + dy });
  return {
    head: move(pose.head),
    neck: move(pose.neck),
    shoulder: move(pose.shoulder),
    hip: move(pose.hip),
    nearShoulderOrigin: move(pose.nearShoulderOrigin),
    farShoulderOrigin: move(pose.farShoulderOrigin),
    nearHipOrigin: move(pose.nearHipOrigin),
    farHipOrigin: move(pose.farHipOrigin),
    nearElbow: move(pose.nearElbow),
    nearHand: move(pose.nearHand),
    farElbow: move(pose.farElbow),
    farHand: move(pose.farHand),
    nearKnee: move(pose.nearKnee),
    nearAnkle: move(pose.nearAnkle),
    nearToe: move(pose.nearToe),
    farKnee: move(pose.farKnee),
    farAnkle: move(pose.farAnkle),
    farToe: move(pose.farToe),
    highlightPoint: move(pose.highlightPoint),
  };
}

/**
 * Pure deterministic Forward-Kinematics solver.
 * Guarantees exact constant segment lengths and posture-accurate support contact.
 */
export function solveFkPose(spec: FkAnimationSpec, kf: FkKeyframe): SolvedFkPose {
  const S = FK_SEGMENTS;
  const hip: Point2D = { x: 0, y: 0 };

  if (spec.view === 'front') {
    const shiftX = clamp(kf.shiftX ?? 0, -70, 70);
    const liftY = clamp(kf.jumpY ?? 0, 0, 75);

    // Front-view supine (mat view from feet, e.g. Windshield Wipers):
    // Torso/shoulders/head/T-arms rest on the floor while straight legs extend UPWARD and sweep left-to-right.
    if (spec.posture === 'supine') {
      const tRad = degToRad(kf.torso);
      const matTorso = 28;
      const shoulder: Point2D = {
        x: hip.x + Math.sin(tRad) * matTorso,
        y: hip.y - Math.cos(tRad) * matTorso,
      };
      const neck: Point2D = {
        x: shoulder.x + Math.sin(tRad) * 7,
        y: shoulder.y - Math.cos(tRad) * 7,
      };
      const head: Point2D = {
        x: neck.x + Math.sin(tRad) * S.HEAD_R,
        y: neck.y - Math.cos(tRad) * S.HEAD_R,
      };

      const nearShoulderOrigin: Point2D = { x: shoulder.x + S.SHOULDER_HALF_W, y: shoulder.y };
      const farShoulderOrigin: Point2D = { x: shoulder.x - S.SHOULDER_HALF_W, y: shoulder.y };
      const nearHipOrigin: Point2D = { x: hip.x + 8, y: hip.y };
      const farHipOrigin: Point2D = { x: hip.x - 8, y: hip.y };

      const rArmRad = degToRad(kf.nearShoulder);
      const nearElbow: Point2D = {
        x: nearShoulderOrigin.x + Math.sin(rArmRad) * S.UPPER_ARM,
        y: nearShoulderOrigin.y + Math.cos(rArmRad) * S.UPPER_ARM,
      };
      const rForeRad = rArmRad + degToRad(kf.nearElbow);
      const nearHand: Point2D = {
        x: nearElbow.x + Math.sin(rForeRad) * S.FOREARM,
        y: nearElbow.y + Math.cos(rForeRad) * S.FOREARM,
      };

      const lArmRad = degToRad(kf.farShoulder);
      const farElbow: Point2D = {
        x: farShoulderOrigin.x - Math.sin(lArmRad) * S.UPPER_ARM,
        y: farShoulderOrigin.y + Math.cos(lArmRad) * S.UPPER_ARM,
      };
      const lForeRad = lArmRad + degToRad(kf.farElbow);
      const farHand: Point2D = {
        x: farElbow.x - Math.sin(lForeRad) * S.FOREARM,
        y: farElbow.y + Math.cos(lForeRad) * S.FOREARM,
      };

      // Straight legs extend UPWARD from hip and sweep side-to-side
      const rLegRad = degToRad(kf.nearHip);
      const nearKnee: Point2D = {
        x: nearHipOrigin.x + Math.sin(rLegRad) * S.THIGH,
        y: nearHipOrigin.y - Math.cos(rLegRad) * S.THIGH,
      };
      const nearAnkle: Point2D = {
        x: nearKnee.x + Math.sin(rLegRad) * S.SHIN,
        y: nearKnee.y - Math.cos(rLegRad) * S.SHIN,
      };
      const nearToe: Point2D = { x: nearAnkle.x + 8, y: nearAnkle.y - 4 };

      const lLegRad = degToRad(kf.farHip);
      const farKnee: Point2D = {
        x: farHipOrigin.x - Math.sin(lLegRad) * S.THIGH,
        y: farHipOrigin.y - Math.cos(lLegRad) * S.THIGH,
      };
      const farAnkle: Point2D = {
        x: farKnee.x - Math.sin(lLegRad) * S.SHIN,
        y: farKnee.y - Math.cos(lLegRad) * S.SHIN,
      };
      const farToe: Point2D = { x: farAnkle.x - 8, y: farAnkle.y - 4 };

      const highlightPoint = pickHighlight(spec.highlightJoint, {
        shoulder,
        elbow: nearElbow,
        hip,
        knee: nearKnee,
        ankle: nearAnkle,
        torso: { x: (shoulder.x + hip.x) / 2, y: (shoulder.y + hip.y) / 2 },
      });

      const rawSupine: SolvedFkPose = {
        head,
        neck,
        shoulder,
        hip,
        nearShoulderOrigin,
        farShoulderOrigin,
        nearHipOrigin,
        farHipOrigin,
        nearElbow,
        nearHand,
        farElbow,
        farHand,
        nearKnee,
        nearAnkle,
        nearToe,
        farKnee,
        farAnkle,
        farToe,
        highlightPoint,
      };
      return translatePose(rawSupine, 150 - hip.x + shiftX, S.GROUND_Y - 8 - hip.y);
    }

    const tRad = degToRad(kf.torso);
    const shoulder: Point2D = {
      x: hip.x + Math.sin(tRad) * S.TORSO,
      y: hip.y - Math.cos(tRad) * S.TORSO,
    };
    const neck: Point2D = {
      x: shoulder.x + Math.sin(tRad) * S.NECK,
      y: shoulder.y - Math.cos(tRad) * S.NECK,
    };
    const head: Point2D = {
      x: neck.x + Math.sin(tRad) * S.HEAD_R,
      y: neck.y - Math.cos(tRad) * S.HEAD_R,
    };

    const nearShoulderOrigin: Point2D = { x: shoulder.x + S.SHOULDER_HALF_W, y: shoulder.y };
    const farShoulderOrigin: Point2D = { x: shoulder.x - S.SHOULDER_HALF_W, y: shoulder.y };
    const nearHipOrigin: Point2D = { x: hip.x + S.HIP_HALF_W, y: hip.y };
    const farHipOrigin: Point2D = { x: hip.x - S.HIP_HALF_W, y: hip.y };

    // Right arm (near) abducts to +x; Left arm (far) mirrors to -x
    const rArmRad = degToRad(kf.nearShoulder);
    const nearElbow: Point2D = {
      x: nearShoulderOrigin.x + Math.sin(rArmRad) * S.UPPER_ARM,
      y: nearShoulderOrigin.y + Math.cos(rArmRad) * S.UPPER_ARM,
    };
    const rForeRad = rArmRad + degToRad(kf.nearElbow);
    const nearHand: Point2D = {
      x: nearElbow.x + Math.sin(rForeRad) * S.FOREARM,
      y: nearElbow.y + Math.cos(rForeRad) * S.FOREARM,
    };

    const lArmRad = degToRad(kf.farShoulder);
    const farElbow: Point2D = {
      x: farShoulderOrigin.x - Math.sin(lArmRad) * S.UPPER_ARM,
      y: farShoulderOrigin.y + Math.cos(lArmRad) * S.UPPER_ARM,
    };
    const lForeRad = lArmRad + degToRad(kf.farElbow);
    const farHand: Point2D = {
      x: farElbow.x - Math.sin(lForeRad) * S.FOREARM,
      y: farElbow.y + Math.cos(lForeRad) * S.FOREARM,
    };

    // Legs in front view:
    // - Straight leg (knee ~0°): true straight diagonal line along hip angle (ideal for Side Lunge)
    // - Bent leg (knee -> 95°+): thigh foreshortens to horizontal while shin smoothly aligns vertical (ideal for Sumo Squat / Lunges)
    const rLegRad = degToRad(kf.nearHip);
    const rBend = clamp(kf.nearKnee / 95, 0, 1);
    const rThighY = Math.cos(degToRad(Math.min(kf.nearKnee, 115)));
    const nearKnee: Point2D = {
      x: nearHipOrigin.x + Math.sin(rLegRad) * S.THIGH,
      y: nearHipOrigin.y + Math.cos(rLegRad) * S.THIGH * rThighY,
    };
    const rShinAngle = rLegRad * (1 - rBend);
    const nearAnkle: Point2D = {
      x: nearKnee.x + Math.sin(rShinAngle) * S.SHIN,
      y: nearKnee.y + Math.cos(rShinAngle) * S.SHIN,
    };
    const nearToe: Point2D = { x: nearAnkle.x + 10, y: nearAnkle.y };

    const lLegRad = degToRad(kf.farHip);
    const lBend = clamp(kf.farKnee / 95, 0, 1);
    const lThighY = Math.cos(degToRad(Math.min(kf.farKnee, 115)));
    const farKnee: Point2D = {
      x: farHipOrigin.x - Math.sin(lLegRad) * S.THIGH,
      y: farHipOrigin.y + Math.cos(lLegRad) * S.THIGH * lThighY,
    };
    const lShinAngle = lLegRad * (1 - lBend);
    const farAnkle: Point2D = {
      x: farKnee.x - Math.sin(lShinAngle) * S.SHIN,
      y: farKnee.y + Math.cos(lShinAngle) * S.SHIN,
    };
    const farToe: Point2D = { x: farAnkle.x - 10, y: farAnkle.y };

    const highlightPoint = pickHighlight(spec.highlightJoint, {
      shoulder,
      elbow: nearElbow,
      hip,
      knee: nearKnee,
      ankle: nearAnkle,
      torso: { x: (shoulder.x + hip.x) / 2, y: (shoulder.y + hip.y) / 2 },
    });

    const raw: SolvedFkPose = {
      head,
      neck,
      shoulder,
      hip,
      nearShoulderOrigin,
      farShoulderOrigin,
      nearHipOrigin,
      farHipOrigin,
      nearElbow,
      nearHand,
      farElbow,
      farHand,
      nearKnee,
      nearAnkle,
      nearToe,
      farKnee,
      farAnkle,
      farToe,
      highlightPoint,
    };

    if (spec.posture === 'hanging') {
      const avgHandY = (nearHand.y + farHand.y) / 2;
      const avgHandX = (nearHand.x + farHand.x) / 2;
      return translatePose(raw, 150 - avgHandX + shiftX, S.BAR_Y - avgHandY);
    }

    const lowestY = Math.max(nearAnkle.y, farAnkle.y);
    return translatePose(raw, 150 - hip.x + shiftX, S.GROUND_Y - lowestY - liftY);
  }

  // === SIDE VIEW (facing right +x) ===
  const tRad = degToRad(kf.torso);
  const shoulder: Point2D = {
    x: hip.x + Math.sin(tRad) * S.TORSO,
    y: hip.y - Math.cos(tRad) * S.TORSO,
  };
  const neck: Point2D = {
    x: shoulder.x + Math.sin(tRad) * S.NECK,
    y: shoulder.y - Math.cos(tRad) * S.NECK,
  };
  const head: Point2D = {
    x: neck.x + Math.sin(tRad) * S.HEAD_R,
    y: neck.y - Math.cos(tRad) * S.HEAD_R,
  };

  // Near & far arms (with optional lateral elbow flare foreshortening for Bench Press / Push-Ups)
  const nArmLen = S.UPPER_ARM * Math.cos(degToRad(clamp(kf.nearShoulderFlare ?? 0, 0, 80)));
  const nArmRad = degToRad(kf.nearShoulder);
  const nearElbow: Point2D = {
    x: shoulder.x + Math.sin(nArmRad) * nArmLen,
    y: shoulder.y + Math.cos(nArmRad) * nArmLen,
  };
  const nForeRad = nArmRad + degToRad(kf.nearElbow);
  const nearHand: Point2D = {
    x: nearElbow.x + Math.sin(nForeRad) * S.FOREARM,
    y: nearElbow.y + Math.cos(nForeRad) * S.FOREARM,
  };

  const fArmLen = S.UPPER_ARM * Math.cos(degToRad(clamp(kf.farShoulderFlare ?? 0, 0, 80)));
  const fArmRad = degToRad(kf.farShoulder);
  const farElbow: Point2D = {
    x: shoulder.x + Math.sin(fArmRad) * fArmLen,
    y: shoulder.y + Math.cos(fArmRad) * fArmLen,
  };
  const fForeRad = fArmRad + degToRad(kf.farElbow);
  const farHand: Point2D = {
    x: farElbow.x + Math.sin(fForeRad) * S.FOREARM,
    y: farElbow.y + Math.cos(fForeRad) * S.FOREARM,
  };

  // Near & far legs (knee bends anatomically backward: shinAngle = hipAngle - kneeFlex)
  const nHipRad = degToRad(kf.nearHip);
  const nearKnee: Point2D = {
    x: hip.x + Math.sin(nHipRad) * S.THIGH,
    y: hip.y + Math.cos(nHipRad) * S.THIGH,
  };
  const nShinRad = nHipRad - degToRad(kf.nearKnee);
  const nearAnkle: Point2D = {
    x: nearKnee.x + Math.sin(nShinRad) * S.SHIN,
    y: nearKnee.y + Math.cos(nShinRad) * S.SHIN,
  };
  const heelLift = clamp(kf.heelLift ?? 0, 0, 18);
  const nearToe: Point2D =
    spec.posture === 'prone'
      ? { x: nearAnkle.x - 4, y: nearAnkle.y + 12 }
      : spec.posture === 'supine'
        ? {
            x: nearAnkle.x + Math.cos(nShinRad) * 14,
            y: nearAnkle.y - Math.sin(nShinRad) * 14,
          }
        : { x: nearAnkle.x + S.FOOT, y: nearAnkle.y + heelLift };

  const fHipRad = degToRad(kf.farHip);
  const farKnee: Point2D = {
    x: hip.x + Math.sin(fHipRad) * S.THIGH,
    y: hip.y + Math.cos(fHipRad) * S.THIGH,
  };
  const fShinRad = fHipRad - degToRad(kf.farKnee);
  const farAnkle: Point2D = {
    x: farKnee.x + Math.sin(fShinRad) * S.SHIN,
    y: farKnee.y + Math.cos(fShinRad) * S.SHIN,
  };
  const farToe: Point2D =
    spec.posture === 'prone'
      ? { x: farAnkle.x - 4, y: farAnkle.y + 12 }
      : spec.posture === 'supine'
        ? {
            x: farAnkle.x + Math.cos(fShinRad) * 14,
            y: farAnkle.y - Math.sin(fShinRad) * 14,
          }
        : { x: farAnkle.x + S.FOOT, y: farAnkle.y + heelLift };

  const highlightPoint = pickHighlight(spec.highlightJoint, {
    shoulder,
    elbow: nearElbow,
    hip,
    knee: nearKnee,
    ankle: nearAnkle,
    torso: { x: (shoulder.x + hip.x) / 2, y: (shoulder.y + hip.y) / 2 },
  });

  const raw: SolvedFkPose = {
    head,
    neck,
    shoulder,
    hip,
    nearShoulderOrigin: shoulder,
    farShoulderOrigin: shoulder,
    nearHipOrigin: hip,
    farHipOrigin: hip,
    nearElbow,
    nearHand,
    farElbow,
    farHand,
    nearKnee,
    nearAnkle,
    nearToe,
    farKnee,
    farAnkle,
    farToe,
    highlightPoint,
  };

  // === Posture Anchoring ===
  const shiftX = clamp(kf.shiftX ?? 0, -70, 70);

  if (spec.posture === 'hanging') {
    // Lock hands directly onto the overhead pull-up bar
    return translatePose(raw, 150 - nearHand.x + shiftX, S.BAR_Y - nearHand.y);
  }

  if (spec.posture === 'inverted') {
    // Lock hands directly onto the floor (Handstand / HSPU)
    const handY = Math.max(nearHand.y, farHand.y);
    return translatePose(raw, 150 - nearHand.x + shiftX, S.GROUND_Y - handY);
  }

  if (spec.posture === 'supine') {
    const usesBench =
      spec.equipment === 'bench-barbell' ||
      spec.equipment === 'bench-dumbbells' ||
      spec.equipment === 'bench-bodyweight';
    const supportY = usesBench ? S.BENCH_Y - 5 : S.GROUND_Y - 5;
    const anchorY = usesBench
      ? Math.max(shoulder.y, hip.y)
      : Math.max(shoulder.y, hip.y, nearAnkle.y, farAnkle.y);
    const midTorsoX = (shoulder.x + hip.x) / 2;
    return translatePose(raw, 138 - midTorsoX + shiftX, supportY - anchorY);
  }

  if (spec.posture === 'seated') {
    return translatePose(raw, 142 - hip.x + shiftX, S.BENCH_Y - 4 - hip.y);
  }

  if (spec.posture === 'prone') {
    const lowestY = Math.max(
      hip.y,
      shoulder.y,
      nearHand.y,
      farHand.y,
      nearKnee.y,
      farKnee.y,
      nearAnkle.y,
      farAnkle.y,
      nearToe.y,
      farToe.y
    );
    const minX = Math.min(head.x, nearHand.x, nearAnkle.x, farAnkle.x);
    const maxX = Math.max(head.x, nearHand.x, nearAnkle.x, farAnkle.x);
    const midX = (minX + maxX) / 2;
    return translatePose(raw, 150 - midX + shiftX, S.GROUND_Y - lowestY);
  }

  // Default: 'standing' — lock lowest foot/toe flush on GROUND_Y (minus optional jumpY lift)
  const lowestFootY = Math.max(nearAnkle.y, farAnkle.y, nearToe.y, farToe.y);
  const anchorX = (nearAnkle.x + farAnkle.x) / 2;
  const liftY = clamp(kf.jumpY ?? 0, 0, 75);
  return translatePose(raw, 148 - anchorX + shiftX, S.GROUND_Y - lowestFootY - liftY);
}

function pickHighlight(
  joint: FkHighlightJoint | undefined,
  pts: Record<FkHighlightJoint, Point2D>
): Point2D {
  return pts[joint ?? 'hip'] ?? pts.hip;
}

/** Curated, mathematically verified FK presets for common movement patterns. */
export const BUILTIN_FK_BY_STYLE: Record<string, FkAnimationSpec> = {
  squat: {
    posture: 'standing',
    view: 'side',
    equipment: 'none',
    durationSec: 3.2,
    peakHold: 0.16,
    highlightJoint: 'knee',
    keyframes: [
      {
        torso: 4,
        nearHip: 4,
        farHip: 0,
        nearKnee: 6,
        farKnee: 4,
        nearShoulder: 18,
        farShoulder: 14,
        nearElbow: 10,
        farElbow: 10,
      },
      {
        torso: 24,
        nearHip: 76,
        farHip: 72,
        nearKnee: 112,
        farKnee: 108,
        nearShoulder: 85,
        farShoulder: 80,
        nearElbow: 8,
        farElbow: 8,
      },
    ],
  },
  push: {
    posture: 'prone',
    view: 'side',
    equipment: 'none',
    durationSec: 2.8,
    peakHold: 0.14,
    highlightJoint: 'shoulder',
    keyframes: [
      {
        torso: 72,
        nearHip: -74,
        farHip: -70,
        nearKnee: 4,
        farKnee: 4,
        nearShoulder: 4,
        farShoulder: 0,
        nearElbow: 4,
        farElbow: 4,
      },
      {
        torso: 85,
        nearHip: -86,
        farHip: -82,
        nearKnee: 4,
        farKnee: 4,
        nearShoulder: -48,
        farShoulder: -44,
        nearElbow: 95,
        farElbow: 92,
      },
    ],
  },
  pull: {
    posture: 'hanging',
    view: 'side',
    equipment: 'pullup-bar',
    durationSec: 3.0,
    peakHold: 0.16,
    highlightJoint: 'shoulder',
    keyframes: [
      {
        torso: 4,
        nearHip: -6,
        farHip: -10,
        nearKnee: 24,
        farKnee: 28,
        nearShoulder: 175,
        farShoulder: 172,
        nearElbow: 8,
        farElbow: 8,
      },
      {
        torso: 10,
        nearHip: -4,
        farHip: -8,
        nearKnee: 32,
        farKnee: 36,
        nearShoulder: 36,
        farShoulder: 32,
        nearElbow: 132,
        farElbow: 130,
      },
    ],
  },
  hinge: {
    posture: 'standing',
    view: 'side',
    equipment: 'kettlebell',
    durationSec: 2.6,
    peakHold: 0.12,
    highlightJoint: 'hip',
    keyframes: [
      {
        torso: 62,
        nearHip: 34,
        farHip: 30,
        nearKnee: 32,
        farKnee: 30,
        nearShoulder: -16,
        farShoulder: -20,
        nearElbow: 6,
        farElbow: 6,
      },
      {
        torso: 4,
        nearHip: 4,
        farHip: 0,
        nearKnee: 6,
        farKnee: 4,
        nearShoulder: 86,
        farShoulder: 82,
        nearElbow: 6,
        farElbow: 6,
      },
    ],
  },
  lunge: {
    posture: 'standing',
    view: 'side',
    equipment: 'none',
    durationSec: 3.2,
    peakHold: 0.16,
    highlightJoint: 'knee',
    keyframes: [
      {
        torso: 4,
        nearHip: 20,
        farHip: -18,
        nearKnee: 10,
        farKnee: 12,
        nearShoulder: 8,
        farShoulder: -8,
        nearElbow: 20,
        farElbow: 20,
      },
      {
        torso: 8,
        nearHip: 84,
        farHip: -18,
        nearKnee: 90,
        farKnee: 84,
        nearShoulder: 16,
        farShoulder: -12,
        nearElbow: 30,
        farElbow: 30,
      },
    ],
  },
  curl: {
    posture: 'standing',
    view: 'side',
    equipment: 'dumbbells',
    durationSec: 2.8,
    peakHold: 0.14,
    highlightJoint: 'elbow',
    keyframes: [
      {
        torso: 2,
        nearHip: 2,
        farHip: -2,
        nearKnee: 4,
        farKnee: 4,
        nearShoulder: 4,
        farShoulder: 0,
        nearElbow: 10,
        farElbow: 10,
      },
      {
        torso: 2,
        nearHip: 2,
        farHip: -2,
        nearKnee: 4,
        farKnee: 4,
        nearShoulder: 12,
        farShoulder: 8,
        nearElbow: 132,
        farElbow: 130,
      },
    ],
  },
  plank: {
    posture: 'prone',
    view: 'side',
    equipment: 'none',
    durationSec: 3.4,
    peakHold: 0.25,
    highlightJoint: 'torso',
    keyframes: [
      {
        torso: 82,
        nearHip: -84,
        farHip: -80,
        nearKnee: 4,
        farKnee: 4,
        nearShoulder: 2,
        farShoulder: -2,
        nearElbow: 88,
        farElbow: 88,
      },
      {
        torso: 80,
        nearHip: -82,
        farHip: -78,
        nearKnee: 4,
        farKnee: 4,
        nearShoulder: 4,
        farShoulder: 0,
        nearElbow: 88,
        farElbow: 88,
      },
    ],
  },
  cardio: {
    posture: 'standing',
    view: 'front',
    equipment: 'none',
    durationSec: 1.8,
    peakHold: 0.08,
    highlightJoint: 'shoulder',
    keyframes: [
      {
        torso: 0,
        nearHip: 6,
        farHip: 6,
        nearKnee: 6,
        farKnee: 6,
        nearShoulder: 10,
        farShoulder: 10,
        nearElbow: 8,
        farElbow: 8,
      },
      {
        torso: 0,
        nearHip: 28,
        farHip: 28,
        nearKnee: 12,
        farKnee: 12,
        nearShoulder: 160,
        farShoulder: 160,
        nearElbow: 14,
        farElbow: 14,
      },
    ],
  },
};
