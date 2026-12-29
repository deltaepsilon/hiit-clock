'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { ExerciseModel } from '@/data/exercise-models';
import { exerciseModelLibrary } from '@/lib/exercise-model-library';
import type { ExercisePlayer } from '@/vendor/talktofit-player';

interface ExerciseModelViewProps {
  model: ExerciseModel;
  label: string;
  /** Shown while the model loads, and kept if it cannot be shown. */
  fallback: ReactNode;
}

function stopPropagation(event: Event) {
  event.stopPropagation();
}

export function ExerciseModelView({ model, label, fallback }: ExerciseModelViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [player, setPlayer] = useState<ExercisePlayer | null>(null);
  const [shownModel, setShownModel] = useState<ExerciseModel | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // A disposed WebGL canvas cannot be reused, so every mount gets its own.
    const canvas = document.createElement('canvas');
    canvas.className = 'h-full w-full';
    container.append(canvas);
    // The player zooms on wheel, which would trap scrolling inside the how-to panel.
    container.addEventListener('wheel', stopPropagation, { capture: true });

    let cancelled = false;
    let created: ExercisePlayer | null = null;

    async function createPlayer() {
      try {
        const { ExercisePlayer } = await import('@/vendor/talktofit-player');
        if (cancelled) return;
        created = new ExercisePlayer(canvas, { library: exerciseModelLibrary });
        // Horizontal drags turn the body and vertical drags scroll the page.
        canvas.style.touchAction = 'pan-y';
        setPlayer(created);
      } catch (error) {
        console.warn('3D exercise player unavailable', error);
      }
    }
    void createPlayer();

    return () => {
      cancelled = true;
      created?.dispose();
      // Browsers cap live WebGL contexts, and rest periods unmount this view repeatedly.
      if (created) canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
      container.removeEventListener('wheel', stopPropagation, { capture: true });
      canvas.remove();
      setPlayer(null);
      setShownModel(null);
    };
  }, []);

  useEffect(() => {
    if (!player) return;
    const activePlayer = player;
    let cancelled = false;

    async function loadModel() {
      try {
        const loaded = await activePlayer.load(model.clipId, 'male', model.muscleShares);
        if (!loaded || cancelled) return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) activePlayer.pause();
        setShownModel(model);
      } catch (error) {
        if (!cancelled) console.warn(`3D exercise "${model.clipId}" failed to load`, error);
      }
    }
    void loadModel();

    return () => {
      cancelled = true;
    };
  }, [player, model]);

  const ready = shownModel === model;

  return (
    <div
      className="relative h-64 w-full overflow-hidden"
      style={{
        backgroundColor: '#f1f5f9',
        border: '1.5px solid var(--skin-border)',
        borderRadius: 'var(--skin-radius)',
      }}
      role="img"
      aria-label={`3D demonstration of ${label}`}
    >
      <div
        ref={containerRef}
        className="absolute inset-0"
        style={{ visibility: ready ? 'visible' : 'hidden' }}
      />
      {!ready && <div className="absolute inset-0 flex items-center justify-center">{fallback}</div>}
    </div>
  );
}
