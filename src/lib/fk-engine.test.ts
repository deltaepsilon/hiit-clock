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
});
