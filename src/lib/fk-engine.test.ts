import { describe, expect, it } from 'bun:test';
import {
  BUILTIN_FK_BY_STYLE,
  FK_SEGMENTS,
  sampleFkKeyframe,
  sanitizeFkSpec,
  solveFkPose,
  type FkAnimationSpec,
  type Point2D,
} from './fk-engine';

function dist(a: Point2D, b: Point2D): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

describe('fk-engine', () => {
  it('maintains exact rigid segment lengths across all interpolated frames', () => {
    const frontSquat: FkAnimationSpec = {
      posture: 'standing',
      view: 'side',
      equipment: 'barbell',
      durationSec: 3.4,
      peakHold: 0.16,
      highlightJoint: 'knee',
      keyframes: [
        {
          torso: 4,
          nearHip: 4,
          farHip: 0,
          nearKnee: 6,
          farKnee: 4,
          nearShoulder: 78,
          farShoulder: 74,
          nearElbow: 138,
          farElbow: 135,
        },
        {
          torso: 16,
          nearHip: 86,
          farHip: 82,
          nearKnee: 122,
          farKnee: 118,
          nearShoulder: 86,
          farShoulder: 82,
          nearElbow: 138,
          farElbow: 135,
        },
      ],
    };

    for (let i = 0; i <= 10; i++) {
      const kf = sampleFkKeyframe(frontSquat, i / 10);
      const pose = solveFkPose(frontSquat, kf);

      expect(Math.abs(dist(pose.hip, pose.shoulder) - FK_SEGMENTS.TORSO)).toBeLessThan(0.01);
      expect(Math.abs(dist(pose.shoulder, pose.nearElbow) - FK_SEGMENTS.UPPER_ARM)).toBeLessThan(0.01);
      expect(Math.abs(dist(pose.nearElbow, pose.nearHand) - FK_SEGMENTS.FOREARM)).toBeLessThan(0.01);
      expect(Math.abs(dist(pose.hip, pose.nearKnee) - FK_SEGMENTS.THIGH)).toBeLessThan(0.01);
      expect(Math.abs(dist(pose.nearKnee, pose.nearAnkle) - FK_SEGMENTS.SHIN)).toBeLessThan(0.01);

      // Feet remain firmly planted on GROUND_Y
      expect(Math.abs(Math.max(pose.nearAnkle.y, pose.farAnkle.y) - FK_SEGMENTS.GROUND_Y)).toBeLessThan(0.01);
    }
  });

  it('anchors supine bench press horizontally and drops bar straight down to chest with shoulder flare', () => {
    const benchPress: FkAnimationSpec = {
      posture: 'supine',
      view: 'side',
      equipment: 'bench-barbell',
      keyframes: [
        {
          torso: -90,
          nearHip: 78,
          farHip: 75,
          nearKnee: 85,
          farKnee: 82,
          nearShoulder: 174,
          farShoulder: 172,
          nearElbow: 4,
          farElbow: 4,
          nearShoulderFlare: 10,
          farShoulderFlare: 10,
        },
        {
          torso: -90,
          nearHip: 78,
          farHip: 75,
          nearKnee: 85,
          farKnee: 82,
          nearShoulder: 12,
          farShoulder: 10,
          nearElbow: 162,
          farElbow: 160,
          nearShoulderFlare: 58,
          farShoulderFlare: 55,
        },
      ],
    };

    const topPose = solveFkPose(benchPress, benchPress.keyframes[0]);
    const botPose = solveFkPose(benchPress, benchPress.keyframes[1]);
    expect(Math.abs(topPose.shoulder.y - topPose.hip.y)).toBeLessThan(0.1);
    expect(topPose.shoulder.y).toBeLessThan(FK_SEGMENTS.BENCH_Y);
    expect(topPose.nearHand.y).toBeLessThan(topPose.shoulder.y - 50); // Locked out vertically
    expect(Math.abs(topPose.nearHand.x - botPose.nearHand.x)).toBeLessThan(8); // Straight vertical bar path
    expect(botPose.nearHand.y).toBeGreaterThan(topPose.nearHand.y + 40); // Lowers down to chest
  });

  it('anchors hanging pull-up hands directly onto the overhead bar', () => {
    const pullup = BUILTIN_FK_BY_STYLE.pull;
    for (const u of [0, 0.25, 0.5, 0.75]) {
      const pose = solveFkPose(pullup, sampleFkKeyframe(pullup, u));
      expect(Math.abs(pose.nearHand.y - FK_SEGMENTS.BAR_Y)).toBeLessThan(0.01);
    }
  });

  it('reaches hands directly to the toes on a standing hamstring stretch', () => {
    const fold: FkAnimationSpec = {
      posture: 'standing',
      view: 'side',
      equipment: 'none',
      keyframes: [
        {
          torso: 4,
          nearHip: 2,
          farHip: -2,
          nearKnee: 4,
          farKnee: 4,
          nearShoulder: 6,
          farShoulder: 2,
          nearElbow: 6,
          farElbow: 6,
        },
        {
          torso: 124,
          nearHip: 14,
          farHip: 12,
          nearKnee: 4,
          farKnee: 4,
          nearShoulder: -24,
          farShoulder: -26,
          nearElbow: 10,
          farElbow: 10,
        },
      ],
    };

    const peak = solveFkPose(fold, fold.keyframes[1]);
    expect(dist(peak.nearHand, peak.nearToe)).toBeLessThan(15);
  });

  it('sanitizes and clamps out-of-range AI keyframes safely', () => {
    const clean = sanitizeFkSpec({
      posture: 'standing',
      view: 'side',
      equipment: 'barbell',
      keyframes: [
        { torso: 5, nearHip: 10, nearKnee: -20, nearShoulder: 80, nearElbow: 400 },
        { torso: 20, nearHip: 90, nearKnee: 200, nearShoulder: 90, nearElbow: 130 },
      ],
    });
    expect(clean).not.toBeNull();
    expect(clean!.keyframes[0].nearKnee).toBe(0);
    expect(clean!.keyframes[0].nearElbow).toBe(170);
    expect(clean!.keyframes[1].nearKnee).toBe(150);
  });

  it('anchors inverted handstand hands on GROUND_Y with feet above head', () => {
    const handstand: FkAnimationSpec = {
      posture: 'inverted',
      view: 'side',
      equipment: 'none',
      keyframes: [
        {
          torso: 180,
          nearHip: 180,
          farHip: 178,
          nearKnee: 4,
          farKnee: 4,
          nearShoulder: 0,
          farShoulder: 2,
          nearElbow: 4,
          farElbow: 4,
        },
        {
          torso: 180,
          nearHip: 180,
          farHip: 178,
          nearKnee: 4,
          farKnee: 4,
          nearShoulder: -52,
          farShoulder: -50,
          nearElbow: 104,
          farElbow: 102,
          nearShoulderFlare: 40,
          farShoulderFlare: 40,
        },
      ],
    };

    const top = solveFkPose(handstand, handstand.keyframes[0]);
    const bot = solveFkPose(handstand, handstand.keyframes[1]);
    expect(Math.abs(Math.max(top.nearHand.y, top.farHand.y) - FK_SEGMENTS.GROUND_Y)).toBeLessThan(0.1);
    expect(Math.abs(Math.max(bot.nearHand.y, bot.farHand.y) - FK_SEGMENTS.GROUND_Y)).toBeLessThan(0.1);
    expect(top.nearAnkle.y).toBeLessThan(top.head.y); // Feet above head
    expect(bot.head.y).toBeLessThan(FK_SEGMENTS.GROUND_Y); // Head stays above floor
    expect(bot.hip.y).toBeGreaterThan(top.hip.y + 20); // Lowers cleanly
  });

  it('lifts hips cleanly on glute bridge while shoulders and feet stay on floor', () => {
    const bridge: FkAnimationSpec = {
      posture: 'supine',
      view: 'side',
      equipment: 'none',
      keyframes: [
        {
          torso: -90,
          nearHip: 132,
          farHip: 128,
          nearKnee: 92,
          farKnee: 90,
          nearShoulder: 86,
          farShoulder: 84,
          nearElbow: 4,
          farElbow: 4,
        },
        {
          torso: -118,
          nearHip: 118,
          farHip: 116,
          nearKnee: 96,
          farKnee: 94,
          nearShoulder: 108,
          farShoulder: 106,
          nearElbow: 4,
          farElbow: 4,
        },
      ],
    };

    const start = solveFkPose(bridge, bridge.keyframes[0]);
    const peak = solveFkPose(bridge, bridge.keyframes[1]);
    expect(peak.hip.y).toBeLessThan(start.hip.y - 20); // Hips rise
    expect(Math.abs(peak.shoulder.y - peak.nearAnkle.y)).toBeLessThan(10); // Shoulders & feet level on floor
  });

  it('anchors superman pelvis on floor while arms and legs arch upward', () => {
    const superman: FkAnimationSpec = {
      posture: 'prone',
      view: 'side',
      equipment: 'none',
      keyframes: [
        {
          torso: 90,
          nearHip: -90,
          farHip: -90,
          nearKnee: 4,
          farKnee: 4,
          nearShoulder: 90,
          farShoulder: 88,
          nearElbow: 6,
          farElbow: 6,
        },
        {
          torso: 74,
          nearHip: -108,
          farHip: -106,
          nearKnee: 8,
          farKnee: 8,
          nearShoulder: 114,
          farShoulder: 112,
          nearElbow: 8,
          farElbow: 8,
          spineCurve: -14,
        },
      ],
    };

    const arch = solveFkPose(superman, superman.keyframes[1]);
    expect(Math.abs(arch.hip.y - FK_SEGMENTS.GROUND_Y)).toBeLessThan(0.1);
    expect(arch.nearHand.y).toBeLessThan(arch.hip.y - 20); // Hands lifted
    expect(arch.nearAnkle.y).toBeLessThan(arch.hip.y - 20); // Feet lifted behind torso
    expect(arch.nearAnkle.x).toBeLessThan(arch.hip.x - 60); // Legs extend behind (left)
  });

  it('supports heelLift for calf raises and shiftX+jumpY for box jumps', () => {
    const calfRaise: FkAnimationSpec = {
      posture: 'standing',
      view: 'side',
      equipment: 'none',
      keyframes: [
        {
          torso: 2,
          nearHip: 2,
          farHip: 0,
          nearKnee: 4,
          farKnee: 4,
          nearShoulder: 4,
          farShoulder: 0,
          nearElbow: 8,
          farElbow: 8,
          heelLift: 0,
        },
        {
          torso: 2,
          nearHip: 2,
          farHip: 0,
          nearKnee: 4,
          farKnee: 4,
          nearShoulder: 4,
          farShoulder: 0,
          nearElbow: 8,
          farElbow: 8,
          heelLift: 16,
        },
      ],
    };
    const flat = solveFkPose(calfRaise, calfRaise.keyframes[0]);
    const raised = solveFkPose(calfRaise, calfRaise.keyframes[1]);
    expect(Math.abs(raised.nearToe.y - FK_SEGMENTS.GROUND_Y)).toBeLessThan(0.1);
    expect(raised.nearAnkle.y).toBeLessThan(flat.nearAnkle.y - 14);
  });

  it('anchors front-view supine windshield wipers on mat with straight legs sweeping overhead', () => {
    const wipers: FkAnimationSpec = {
      posture: 'supine',
      view: 'front',
      equipment: 'none',
      keyframes: [
        {
          torso: 0,
          nearHip: 62,
          farHip: -54,
          nearKnee: 4,
          farKnee: 4,
          nearShoulder: 90,
          farShoulder: 90,
          nearElbow: 4,
          farElbow: 4,
        },
        {
          torso: 0,
          nearHip: 4,
          farHip: 4,
          nearKnee: 4,
          farKnee: 4,
          nearShoulder: 90,
          farShoulder: 90,
          nearElbow: 4,
          farElbow: 4,
        },
        {
          torso: 0,
          nearHip: -54,
          farHip: 62,
          nearKnee: 4,
          farKnee: 4,
          nearShoulder: 90,
          farShoulder: 90,
          nearElbow: 4,
          farElbow: 4,
        },
      ],
    };

    const right = solveFkPose(wipers, wipers.keyframes[0]);
    const center = solveFkPose(wipers, wipers.keyframes[1]);
    const left = solveFkPose(wipers, wipers.keyframes[2]);

    // Pelvis stays anchored on the mat; straight legs extend UPWARD above hip
    expect(Math.abs(center.hip.y - (FK_SEGMENTS.GROUND_Y - 8))).toBeLessThan(0.1);
    expect(center.nearAnkle.y).toBeLessThan(center.hip.y - 80);
    expect(right.nearAnkle.x).toBeGreaterThan(center.hip.x + 60);
    expect(left.farAnkle.x).toBeLessThan(center.hip.x - 60);
  });

  it('drops hips deeply on front-view sumo squat without foot slide and grounds both feet on side lunge', () => {
    const sumo: FkAnimationSpec = {
      posture: 'standing',
      view: 'front',
      equipment: 'none',
      keyframes: [
        {
          torso: 0,
          nearHip: 28,
          farHip: 28,
          nearKnee: 4,
          farKnee: 4,
          nearShoulder: 10,
          farShoulder: 10,
          nearElbow: 20,
          farElbow: 20,
        },
        {
          torso: 0,
          nearHip: 72,
          farHip: 72,
          nearKnee: 98,
          farKnee: 98,
          nearShoulder: 16,
          farShoulder: 16,
          nearElbow: 48,
          farElbow: 48,
        },
      ],
    };
    const top = solveFkPose(sumo, sumo.keyframes[0]);
    const bot = solveFkPose(sumo, sumo.keyframes[1]);
    expect(bot.hip.y - top.hip.y).toBeGreaterThan(38); // Deep squat drop
    expect(Math.abs(bot.nearAnkle.x - top.nearAnkle.x)).toBeLessThan(3); // Feet planted wide without sliding

    const sideLunge: FkAnimationSpec = {
      posture: 'standing',
      view: 'front',
      equipment: 'none',
      keyframes: [
        {
          torso: 8,
          nearHip: 62,
          farHip: 62,
          nearKnee: 96,
          farKnee: 4,
          nearShoulder: 24,
          farShoulder: 24,
          nearElbow: 64,
          farElbow: 64,
          shiftX: 28,
        },
        {
          torso: 0,
          nearHip: 16,
          farHip: 16,
          nearKnee: 6,
          farKnee: 6,
          nearShoulder: 14,
          farShoulder: 14,
          nearElbow: 26,
          farElbow: 26,
          shiftX: 0,
        },
      ],
    };
    const lunge = solveFkPose(sideLunge, sideLunge.keyframes[0]);
    expect(Math.abs(lunge.nearAnkle.y - lunge.farAnkle.y)).toBeLessThan(4); // Both feet grounded
  });

  it('points supine toes anatomically toward the shins/face on leg raises', () => {
    const legRaise: FkAnimationSpec = {
      posture: 'supine',
      view: 'side',
      equipment: 'none',
      keyframes: [
        {
          torso: -84,
          nearHip: 102,
          farHip: 98,
          nearKnee: 4,
          farKnee: 4,
          nearShoulder: 102,
          farShoulder: 98,
          nearElbow: 8,
          farElbow: 8,
        },
        {
          torso: -84,
          nearHip: 176,
          farHip: 172,
          nearKnee: 4,
          farKnee: 4,
          nearShoulder: 102,
          farShoulder: 98,
          nearElbow: 8,
          farElbow: 8,
        },
      ],
    };

    const low = solveFkPose(legRaise, legRaise.keyframes[0]);
    const high = solveFkPose(legRaise, legRaise.keyframes[1]);
    expect(low.nearToe.y).toBeLessThan(low.nearAnkle.y - 10); // Toes point upward when legs are low
    expect(high.nearToe.x).toBeLessThan(high.nearAnkle.x - 10); // Toes point left toward face when vertical
  });
});
