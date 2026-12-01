'use client';

import { useEffect, useState } from 'react';
import {
  FK_SEGMENTS,
  sampleFkKeyframe,
  solveFkPose,
  type FkAnimationSpec,
} from '@/lib/fk-engine';

interface FkSkeletonSvgProps {
  spec: FkAnimationSpec;
  size?: number;
}

export function FkSkeletonSvg({ spec, size = 92 }: FkSkeletonSvgProps) {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      setPhase(0.45);
      return;
    }

    let rafId = 0;
    const durationMs = (spec.durationSec ?? 3.2) * 1000;
    const start = performance.now();

    const tick = (now: number) => {
      const u = ((now - start) % durationMs) / durationMs;
      setPhase(u);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [spec]);

  const kf = sampleFkKeyframe(spec, phase);
  const p = solveFkPose(spec, kf);
  const S = FK_SEGMENTS;
  const isFront = spec.view === 'front';
  const showBench =
    spec.equipment === 'bench-barbell' ||
    spec.equipment === 'bench-dumbbells' ||
    spec.equipment === 'bench-bodyweight' ||
    spec.posture === 'seated';
  const isSeatedPulldown = spec.posture === 'seated' && spec.equipment === 'pullup-bar';
  const showBar = (spec.equipment === 'pullup-bar' || spec.posture === 'hanging') && !isSeatedPulldown;
  const showBox = spec.equipment === 'box';

  const isBackBarbell = spec.equipment === 'barbell-back';
  const isFrontBarbell = spec.equipment === 'barbell-front';
  const isHandBarbell = spec.equipment === 'barbell' || spec.equipment === 'bench-barbell';

  // Compute torso-pinned barbell coordinate for back-rack / front-rack exercises
  const torsoDx = p.shoulder.x - p.hip.x;
  const torsoDy = p.shoulder.y - p.hip.y;
  const torsoLen = Math.hypot(torsoDx, torsoDy) || 1;
  // Unit vector pointing forward (+x side of torso) and backward (-x side of torso)
  const fwdX = -torsoDy / torsoLen;
  const fwdY = torsoDx / torsoLen;

  const barbellPos = isBackBarbell
    ? { x: p.shoulder.x - fwdX * 10, y: p.shoulder.y - fwdY * 10 - 2 }
    : isFrontBarbell
      ? { x: p.shoulder.x + fwdX * 10, y: p.shoulder.y + fwdY * 10 - 3 }
      : p.nearHand;

  // For back-rack / front-rack barbells, lock hands onto the racked bar so arms never float away
  const displayNearHand = isBackBarbell || isFrontBarbell ? barbellPos : p.nearHand;
  const displayFarHand = isBackBarbell || isFrontBarbell ? barbellPos : p.farHand;

  // Explicit spineCurve (e.g. Cat-Cow / Superman) or natural rounding on deep standing forward folds
  const explicitCurve = kf.spineCurve ?? 0;
  const foldFlex =
    !isFront && spec.posture === 'standing' && kf.torso > 95
      ? Math.min(1, (kf.torso - 95) / 40) * 14
      : 0;
  const totalCurve = explicitCurve !== 0 ? explicitCurve : foldFlex;
  const spineMidX = (p.hip.x + p.shoulder.x) / 2 - fwdX * totalCurve;
  const spineMidY = (p.hip.y + p.shoulder.y) / 2 - fwdY * totalCurve;

  return (
    <div
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#f8fafc] p-1"
      style={{
        width: size,
        height: size,
        border: '1.5px solid var(--skin-border)',
      }}
      aria-hidden="true"
    >
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 300 300"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Ground Plane */}
        <line x1="16" y1={S.GROUND_Y} x2="284" y2={S.GROUND_Y} stroke="#cbd5e1" strokeWidth="3" />

        {/* Static Apparatus: Pull-Up Bar */}
        {showBar && (
          <g stroke="#475569">
            <line x1="56" y1={S.BAR_Y} x2="244" y2={S.BAR_Y} strokeWidth="6" />
            <line x1="68" y1={S.BAR_Y} x2="68" y2={S.GROUND_Y} strokeWidth="3" opacity="0.3" />
            <line x1="232" y1={S.BAR_Y} x2="232" y2={S.GROUND_Y} strokeWidth="3" opacity="0.3" />
          </g>
        )}

        {/* Static Apparatus: Seated Cable Pulldown Rig */}
        {isSeatedPulldown && (
          <g stroke="#475569">
            <line x1={p.nearHand.x} y1="22" x2={p.nearHand.x} y2={p.nearHand.y} strokeWidth="2.5" strokeDasharray="4 3" />
            <circle cx={p.nearHand.x} cy="22" r="5" fill="#64748b" stroke="none" />
            <line x1={p.nearHand.x - 16} y1={p.nearHand.y} x2={p.nearHand.x + 16} y2={p.nearHand.y} stroke="#0f172a" strokeWidth="6" />
          </g>
        )}

        {/* Static Apparatus: Flat Bench */}
        {showBench && (
          <g>
            <rect
              x="54"
              y={S.BENCH_Y}
              width="162"
              height="14"
              rx="4"
              fill="#cbd5e1"
              stroke="#64748b"
              strokeWidth="2.5"
            />
            <line x1="76" y1={S.BENCH_Y + 14} x2="76" y2={S.GROUND_Y} stroke="#64748b" strokeWidth="5" />
            <line x1="194" y1={S.BENCH_Y + 14} x2="194" y2={S.GROUND_Y} stroke="#64748b" strokeWidth="5" />
          </g>
        )}

        {/* Static Apparatus: Plyo Box */}
        {showBox && (
          <rect
            x="176"
            y="206"
            width="64"
            height={S.GROUND_Y - 206}
            rx="4"
            fill="#e2e8f0"
            stroke="#64748b"
            strokeWidth="3"
          />
        )}

        {/* Far / Background Limbs */}
        <g stroke="#94a3b8" strokeWidth="6">
          <line x1={p.farHipOrigin.x} y1={p.farHipOrigin.y} x2={p.farKnee.x} y2={p.farKnee.y} />
          <line x1={p.farKnee.x} y1={p.farKnee.y} x2={p.farAnkle.x} y2={p.farAnkle.y} />
          <line x1={p.farAnkle.x} y1={p.farAnkle.y} x2={p.farToe.x} y2={p.farToe.y} />
          <line
            x1={p.farShoulderOrigin.x}
            y1={p.farShoulderOrigin.y}
            x2={p.farElbow.x}
            y2={p.farElbow.y}
          />
          <line x1={p.farElbow.x} y1={p.farElbow.y} x2={displayFarHand.x} y2={displayFarHand.y} />
        </g>

        {/* Torso, Shoulders/Hips (Front), Neck, Head */}
        <g stroke="#1e293b" strokeWidth="6.5">
          {isFront && (
            <>
              <line
                x1={p.farShoulderOrigin.x}
                y1={p.farShoulderOrigin.y}
                x2={p.nearShoulderOrigin.x}
                y2={p.nearShoulderOrigin.y}
              />
              <line
                x1={p.farHipOrigin.x}
                y1={p.farHipOrigin.y}
                x2={p.nearHipOrigin.x}
                y2={p.nearHipOrigin.y}
              />
            </>
          )}
          {Math.abs(totalCurve) > 0.5 ? (
            <path
              d={`M ${p.hip.x} ${p.hip.y} Q ${spineMidX} ${spineMidY} ${p.shoulder.x} ${p.shoulder.y}`}
            />
          ) : (
            <line x1={p.hip.x} y1={p.hip.y} x2={p.shoulder.x} y2={p.shoulder.y} />
          )}
          <line x1={p.shoulder.x} y1={p.shoulder.y} x2={p.neck.x} y2={p.neck.y} strokeWidth="5.5" />
          <circle cx={p.head.x} cy={p.head.y} r={S.HEAD_R} fill="#1e293b" stroke="none" />
        </g>

        {/* Near / Foreground Limbs */}
        <g stroke="#1e293b" strokeWidth="6">
          <line x1={p.nearHipOrigin.x} y1={p.nearHipOrigin.y} x2={p.nearKnee.x} y2={p.nearKnee.y} />
          <line x1={p.nearKnee.x} y1={p.nearKnee.y} x2={p.nearAnkle.x} y2={p.nearAnkle.y} />
          <line x1={p.nearAnkle.x} y1={p.nearAnkle.y} x2={p.nearToe.x} y2={p.nearToe.y} />
          <line
            x1={p.nearShoulderOrigin.x}
            y1={p.nearShoulderOrigin.y}
            x2={p.nearElbow.x}
            y2={p.nearElbow.y}
          />
          <line x1={p.nearElbow.x} y1={p.nearElbow.y} x2={displayNearHand.x} y2={displayNearHand.y} />
        </g>

        {/* Pinned Equipment: Barbell (hand-held, back-racked on traps, or front-racked on delts) */}
        {(isHandBarbell || isBackBarbell || isFrontBarbell) &&
          (isFront ? (
            <g>
              <line
                x1={p.farHand.x - 24}
                y1={isBackBarbell || isFrontBarbell ? p.shoulder.y - 4 : p.farHand.y}
                x2={p.nearHand.x + 24}
                y2={isBackBarbell || isFrontBarbell ? p.shoulder.y - 4 : p.nearHand.y}
                stroke="#334155"
                strokeWidth="5"
              />
              <rect
                x={p.farHand.x - 32}
                y={(isBackBarbell || isFrontBarbell ? p.shoulder.y - 4 : p.farHand.y) - 14}
                width="10"
                height="28"
                rx="2"
                fill="#0f172a"
              />
              <rect
                x={p.nearHand.x + 22}
                y={(isBackBarbell || isFrontBarbell ? p.shoulder.y - 4 : p.nearHand.y) - 14}
                width="10"
                height="28"
                rx="2"
                fill="#0f172a"
              />
            </g>
          ) : (
            <g>
              <circle
                cx={barbellPos.x}
                cy={barbellPos.y}
                r="17"
                fill="#e2e8f0"
                fillOpacity="0.85"
                stroke="#334155"
                strokeWidth="4"
              />
              <circle cx={barbellPos.x} cy={barbellPos.y} r="4.5" fill="#0f172a" />
            </g>
          ))}

        {/* Pinned Equipment: Dumbbells */}
        {(spec.equipment === 'dumbbells' || spec.equipment === 'bench-dumbbells') && (
          <g>
            <circle cx={p.farHand.x} cy={p.farHand.y} r="7" fill="#64748b" />
            <circle cx={p.nearHand.x} cy={p.nearHand.y} r="8" fill="#0f172a" stroke="#e2e8f0" strokeWidth="1.5" />
          </g>
        )}

        {/* Pinned Equipment: Kettlebell */}
        {spec.equipment === 'kettlebell' && (
          <g>
            <circle
              cx={p.nearHand.x}
              cy={p.nearHand.y + 4}
              r="5"
              fill="none"
              stroke="#334155"
              strokeWidth="3"
            />
            <circle cx={p.nearHand.x} cy={p.nearHand.y + 15} r="10" fill="#ef4444" stroke="#1e293b" strokeWidth="2.5" />
          </g>
        )}

        {/* Primary Target Joint / Muscle Highlight */}
        <circle
          cx={p.highlightPoint.x}
          cy={p.highlightPoint.y}
          r="9"
          fill="none"
          stroke="#ef4444"
          strokeWidth="2.5"
          strokeDasharray="4 3"
        />
      </svg>
    </div>
  );
}
