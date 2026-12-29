'use client';

import { useEffect, useState } from 'react';
import { ExerciseModelView } from '@/components/exercise-model-view';
import { FkSkeletonSvg } from '@/components/fk-skeleton-svg';
import { getExerciseModel } from '@/data/exercise-models';
import type { ExerciseGuide } from '@/data/exercises';
import { BUILTIN_FK_BY_STYLE, sanitizeFkSpec, type FkAnimationSpec } from '@/lib/fk-engine';
import { sanitizeAnimatedSvg, sanitizeSvgFrame } from '@/lib/svg-sanitize';

/**
 * 3-frame biomechanical pose sequences (64x64 viewBox) for each movement style:
 * Frame 0: Start -> Frame 1: Mid -> Frame 2: Peak/Bottom
 */
const BUILTIN_FRAMES: Record<ExerciseGuide['animStyle'], readonly [string, string, string]> = {
  squat: [
    // Standing tall
    `<circle cx="32" cy="11" r="4.5" /><path d="M32 16 L32 34 L26 54 M32 34 L38 54" /><path d="M22 24 L32 20 L42 24" /><line x1="12" y1="56" x2="52" y2="56" stroke-width="2" opacity="0.35" />`,
    // Half squat
    `<circle cx="30" cy="18" r="4.5" /><path d="M30 23 L33 38 L22 47 L25 55 M33 38 L42 47 L39 55" /><path d="M18 26 L31 27 L44 26" /><line x1="12" y1="56" x2="52" y2="56" stroke-width="2" opacity="0.35" />`,
    // Full depth squat
    `<circle cx="28" cy="25" r="4.5" /><path d="M29 30 L35 43 L20 46 L24 55 M35 43 L44 46 L40 55" /><path d="M15 30 L30 33 L45 30" /><line x1="12" y1="56" x2="52" y2="56" stroke-width="2" opacity="0.35" />`,
  ],
  push: [
    // High plank top
    `<circle cx="15" cy="26" r="4.5" /><path d="M19 29 L46 38 L55 52" /><path d="M22 31 L20 52" /><line x1="8" y1="54" x2="58" y2="54" stroke-width="2" opacity="0.35" />`,
    // Mid descent
    `<circle cx="14" cy="34" r="4.5" /><path d="M19 36 L46 42 L55 52" /><path d="M22 37 L16 44 L20 52" /><line x1="8" y1="54" x2="58" y2="54" stroke-width="2" opacity="0.35" />`,
    // Bottom push-up
    `<circle cx="14" cy="42" r="4.5" /><path d="M19 44 L46 47 L55 52" /><path d="M22 44 L14 45 L20 52" /><line x1="8" y1="54" x2="58" y2="54" stroke-width="2" opacity="0.35" />`,
  ],
  pull: [
    // Dead hang
    `<line x1="12" y1="9" x2="52" y2="9" stroke-width="3" /><circle cx="32" cy="27" r="4.5" /><path d="M21 9 L25 23 L32 32 L39 23 L43 9" /><path d="M32 32 L32 47 L28 57 M32 47 L36 57" />`,
    // Mid pull
    `<line x1="12" y1="9" x2="52" y2="9" stroke-width="3" /><circle cx="32" cy="20" r="4.5" /><path d="M21 9 L19 20 L32 25 L45 20 L43 9" /><path d="M32 25 L32 41 L27 52 M32 41 L37 52" />`,
    // Chin over bar
    `<line x1="12" y1="9" x2="52" y2="9" stroke-width="3" /><circle cx="32" cy="12" r="4.5" /><path d="M21 9 L17 20 L32 18 L47 20 L43 9" /><path d="M32 18 L32 36 L26 48 M32 36 L38 48" />`,
  ],
  hinge: [
    // Tall lockout
    `<circle cx="32" cy="11" r="4.5" /><path d="M32 16 L32 35 L27 54 M32 35 L37 54" /><path d="M32 22 L28 36" /><circle cx="27" cy="40" r="4" fill="var(--skin-accent)" stroke="none" />`,
    // Hip hinge back
    `<circle cx="22" cy="20" r="4.5" /><path d="M25 24 L37 35 L30 54 M37 35 L43 54" /><path d="M27 27 L20 42" /><circle cx="19" cy="46" r="4" fill="var(--skin-accent)" stroke="none" />`,
    // Kettlebell swing peak
    `<circle cx="33" cy="12" r="4.5" /><path d="M33 17 L32 35 L27 54 M32 35 L38 54" /><path d="M32 21 L16 24" /><circle cx="12" cy="24" r="4" fill="var(--skin-accent)" stroke="none" />`,
  ],
  plank: [
    // Forearm plank neutral
    `<circle cx="14" cy="36" r="4.5" /><path d="M19 38 L46 42 L55 52" /><path d="M22 39 L18 52 L26 52" /><line x1="8" y1="54" x2="58" y2="54" stroke-width="2" opacity="0.35" />`,
    // Core brace highlight
    `<circle cx="14" cy="35" r="4.5" /><path d="M19 37 L46 41 L55 52" /><path d="M22 38 L18 52 L26 52" /><circle cx="33" cy="39" r="3.5" fill="var(--skin-accent)" stroke="none" /><line x1="8" y1="54" x2="58" y2="54" stroke-width="2" opacity="0.35" />`,
    // Slight hollow hold
    `<circle cx="14" cy="36" r="4.5" /><path d="M19 38 Q32 34 46 42 L55 52" /><path d="M22 39 L18 52 L26 52" /><line x1="8" y1="54" x2="58" y2="54" stroke-width="2" opacity="0.35" />`,
  ],
  lunge: [
    // Standing split
    `<circle cx="32" cy="11" r="4.5" /><path d="M32 16 L32 34 L25 54 M32 34 L39 54" /><path d="M24 24 L32 20 L40 24" /><line x1="10" y1="56" x2="54" y2="56" stroke-width="2" opacity="0.35" />`,
    // Stepping forward
    `<circle cx="30" cy="17" r="4.5" /><path d="M30 22 L31 38 L20 46 L21 55 M31 38 L43 46 L47 55" /><path d="M22 28 L30 25 L39 28" /><line x1="10" y1="56" x2="54" y2="56" stroke-width="2" opacity="0.35" />`,
    // Deep lunge
    `<circle cx="30" cy="23" r="4.5" /><path d="M30 28 L31 42 L18 44 L19 55 M31 42 L42 52 L50 53" /><path d="M21 32 L30 30 L39 32" /><line x1="10" y1="56" x2="54" y2="56" stroke-width="2" opacity="0.35" />`,
  ],
  curl: [
    // Arms extended down
    `<circle cx="32" cy="12" r="4.5" /><path d="M32 17 L32 37 L25 55 M32 37 L39 55" /><path d="M32 22 L23 32 L21 43 M32 22 L41 32 L43 43" /><circle cx="21" cy="45" r="3" fill="var(--skin-accent)" stroke="none" /><circle cx="43" cy="45" r="3" fill="var(--skin-accent)" stroke="none" />`,
    // 90-degree mid curl
    `<circle cx="32" cy="12" r="4.5" /><path d="M32 17 L32 37 L25 55 M32 37 L39 55" /><path d="M32 22 L23 32 L15 31 M32 22 L41 32 L49 31" /><circle cx="14" cy="31" r="3" fill="var(--skin-accent)" stroke="none" /><circle cx="50" cy="31" r="3" fill="var(--skin-accent)" stroke="none" />`,
    // Top peak contraction
    `<circle cx="32" cy="12" r="4.5" /><path d="M32 17 L32 37 L25 55 M32 37 L39 55" /><path d="M32 22 L23 32 L20 20 M32 22 L41 32 L44 20" /><circle cx="20" cy="18" r="3" fill="var(--skin-accent)" stroke="none" /><circle cx="44" cy="18" r="3" fill="var(--skin-accent)" stroke="none" />`,
  ],
  cardio: [
    // Neutral athletic stance
    `<circle cx="32" cy="13" r="4.5" /><path d="M32 18 L32 36 L27 54 M32 36 L37 54" /><path d="M24 27 L32 22 L40 27" />`,
    // Jumping jack / high drive open
    `<circle cx="32" cy="10" r="4.5" /><path d="M32 15 L32 33 L18 51 M32 33 L46 51" /><path d="M16 12 L32 20 L48 12" />`,
    // High knee sprint stride
    `<circle cx="32" cy="12" r="4.5" /><path d="M32 17 L32 35 L20 35 L22 48 M32 35 L42 54" /><path d="M19 22 L32 22 L44 30" />`,
  ],
};

export function ImageFlipbook({
  frames,
  size = 92,
  alt = 'Exercise demonstration',
}: {
  frames: string[];
  size?: number;
  alt?: string;
}) {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    setIdx(0);
    if (frames.length <= 1) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const id = window.setInterval(() => {
      setIdx(prev => (prev + 1) % frames.length);
    }, 950);
    return () => window.clearInterval(id);
  }, [frames.length, frames[0]]);

  return (
    <div
      className="relative shrink-0 overflow-hidden rounded-lg bg-[#0f172a]"
      style={{
        width: size,
        height: size,
        border: '1.5px solid var(--skin-border)',
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={frames[idx] ?? frames[0]}
        alt={alt}
        className="h-full w-full object-cover"
        loading="lazy"
      />
      {frames.length > 1 && (
        <div className="absolute bottom-1 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full bg-black/60 px-1.5 py-0.5">
          {frames.map((_, i) => (
            <span
              key={i}
              className="h-1.5 w-1.5 rounded-full"
              style={{
                backgroundColor: i === idx ? '#ffffff' : 'rgba(255,255,255,0.35)',
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function ExerciseLoopSvg({
  style,
  imageFrames,
  fkAnimation,
  svgMarkup,
  svgFrames,
  size = 84,
}: {
  style: ExerciseGuide['animStyle'];
  imageFrames?: string[];
  fkAnimation?: FkAnimationSpec;
  svgMarkup?: string;
  svgFrames?: string[];
  size?: number;
}) {
  const cleanImageFrames = (imageFrames ?? []).filter(u => /^https?:\/\//i.test(u));
  const cleanFk = sanitizeFkSpec(fkAnimation);
  const cleanSmil = sanitizeAnimatedSvg(svgMarkup);
  const customFrames = (svgFrames ?? [])
    .map(sanitizeSvgFrame)
    .filter((f): f is string => Boolean(f));
  const fallbackFk = BUILTIN_FK_BY_STYLE[style] ?? BUILTIN_FK_BY_STYLE.squat;
  const frames: readonly string[] =
    customFrames.length >= 2 ? customFrames : BUILTIN_FRAMES[style] ?? BUILTIN_FRAMES.squat;

  const [frameIndex, setFrameIndex] = useState(0);

  useEffect(() => {
    if (cleanImageFrames.length > 0 || cleanFk || cleanSmil || customFrames.length < 2) return;
    setFrameIndex(0);
    if (frames.length <= 1) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const sequence =
      frames.length === 3 ? [0, 1, 2, 1] : frames.map((_, i) => i);
    let step = 0;
    const id = window.setInterval(() => {
      step = (step + 1) % sequence.length;
      setFrameIndex(sequence[step]);
    }, 620);
    return () => window.clearInterval(id);
  }, [cleanImageFrames.length, cleanFk, cleanSmil, frames.length, style, customFrames.length]);

  // 0. Photo / illustration flipbook (e.g. free-exercise-db)
  if (cleanImageFrames.length > 0) {
    return <ImageFlipbook frames={cleanImageFrames} size={size} />;
  }

  // 1. Primary: deterministic 60fps Forward-Kinematics skeleton
  if (cleanFk) {
    return <FkSkeletonSvg spec={cleanFk} size={size} />;
  }

  // 2. Legacy: standalone SMIL-animated <svg>
  if (cleanSmil) {
    return (
      <div
        className="flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#f8fafc] p-1"
        style={{
          width: size,
          height: size,
          border: '1.5px solid var(--skin-border)',
        }}
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: cleanSmil }}
      />
    );
  }

  // 3. Legacy: custom 3-frame SVG markup
  if (customFrames.length >= 2) {
    const activeMarkup = frames[frameIndex] ?? frames[0];
    return (
      <div
        className="flex shrink-0 flex-col items-center justify-center rounded-lg p-1.5"
        style={{
          width: size,
          height: size + 12,
          backgroundColor: 'var(--skin-bg)',
          border: '1.5px solid var(--skin-border)',
        }}
        aria-hidden="true"
      >
        <svg
          width={size - 14}
          height={size - 14}
          viewBox="0 0 64 64"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          dangerouslySetInnerHTML={{ __html: activeMarkup }}
        />
        <div className="mt-1 flex items-center gap-1">
          {frames.map((_, idx) => (
            <span
              key={idx}
              className="h-1.5 w-1.5 rounded-full transition-opacity"
              style={{
                backgroundColor: idx === frameIndex ? 'var(--skin-accent)' : 'var(--skin-ink-muted)',
                opacity: idx === frameIndex ? 1 : 0.3,
              }}
            />
          ))}
        </div>
      </div>
    );
  }

  // 4. Default: built-in 60fps FK preset for movement style
  return <FkSkeletonSvg spec={fallbackFk} size={size} />;
}

export function ExerciseGuideCard({
  exercise,
  compact = false,
  showModel = false,
}: {
  exercise: ExerciseGuide;
  compact?: boolean;
  /** Use the 3D model when there is one. Each needs a WebGL context, so keep it out of lists. */
  showModel?: boolean;
}) {
  const model = showModel ? getExerciseModel(exercise.slug) : null;
  const loop = (
    <ExerciseLoopSvg
      style={exercise.animStyle}
      imageFrames={exercise.imageFrames}
      fkAnimation={exercise.fkAnimation}
      svgMarkup={exercise.svgMarkup}
      svgFrames={exercise.svgFrames}
      size={92}
    />
  );

  return (
    <div
      className="flex flex-col gap-3 p-3.5 text-left"
      style={{
        backgroundColor: 'var(--skin-surface)',
        color: 'var(--skin-ink)',
        border: '1.5px solid var(--skin-border)',
        borderRadius: 'var(--skin-radius)',
      }}
    >
      {model && <ExerciseModelView model={model} label={exercise.displayName} fallback={loop} />}
      <div className="flex items-start gap-3">
        {!model && loop}
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-sm font-extrabold uppercase">{exercise.displayName}</span>
            <span
              className="rounded px-1.5 py-0.5 text-[10px] font-bold uppercase"
              style={{
                backgroundColor: 'var(--skin-accent)',
                color: 'var(--skin-accent-ink)',
              }}
            >
              {exercise.movementPattern}
            </span>
          </div>
          <p className="text-xs leading-snug" style={{ color: 'var(--skin-ink-muted)' }}>
            {exercise.shortCue}
          </p>
          <div className="flex flex-wrap gap-1 pt-0.5">
            {exercise.primaryMuscles.map(m => (
              <span
                key={m}
                className="rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase"
                style={{
                  backgroundColor: 'var(--skin-bg)',
                  border: '1px solid var(--skin-border)',
                }}
              >
                {m}
              </span>
            ))}
          </div>
        </div>
      </div>

      {!compact && exercise.steps.length > 0 && (
        <ol className="list-decimal space-y-1 pl-4 text-xs" style={{ color: 'var(--skin-ink-muted)' }}>
          {exercise.steps.map(step => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      )}
    </div>
  );
}
