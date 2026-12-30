'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AnimationOption } from '@/app/api/ai/exercise-animations/route';
import { PlayerHowToPanel, type GuideStatus } from '@/components/player-how-to-panel';
import { SessionLogger } from '@/components/session-logger';
import { useAuth } from '@/core/auth-provider';
import { findExerciseGuide } from '@/core/exercise-guide-lookup';
import { hasExercise } from '@/core/period-exercise';
import { useExerciseVisuals } from '@/core/exercise-visual-store';
import { createSessionFromTimer, type WorkoutSession } from '@/core/sessions-store';
import { useSettings } from '@/core/settings-provider';
import { fetchTimerById } from '@/core/timers-store';
import { SHARED_USER, type Period, type Timer } from '@/core/types';
import { useTimerEngine } from '@/core/use-timer-engine';
import type { ExerciseGuide } from '@/data/exercises';
import { isAdminEmail } from '@/lib/admin-auth';
import { trackEvent } from '@/lib/analytics';
import { preloadExerciseModel } from '@/lib/exercise-model-library';
import { matchExerciseModel, type ExerciseVisual } from '@/lib/exercise-model-match';
import type { GenerationDebugBatch } from '@/lib/generation-debug';
import { useActiveSkin } from '@/skins/registry';

interface ResolvedGuideEntry {
  guide: ExerciseGuide;
  status: GuideStatus;
}

function getGuideKey(period: Period | null, fallback = ''): string {
  return (period?.exerciseSlug || period?.name || fallback).trim().toLowerCase();
}

export function PlayerScreen({
  initialTimer,
  uid,
  timerId,
}: {
  initialTimer: Timer | null;
  uid: string;
  timerId: string;
}) {
  const skin = useActiveSkin();
  const { user } = useAuth();
  const { settings } = useSettings();
  const [timer, setTimer] = useState<Timer | null>(initialTimer);
  const [shareNotice, setShareNotice] = useState<string | null>(null);
  const [logSession, setLogSession] = useState<WorkoutSession | null>(null);
  const [guidesByKey, setGuidesByKey] = useState<Record<string, ResolvedGuideEntry>>({});
  const [lookedUpKeys, setLookedUpKeys] = useState<string[]>([]);
  const requestedGuidesRef = useRef(new Set<string>());
  const [animOptionsByKey, setAnimOptionsByKey] = useState<Record<string, AnimationOption[]>>({});
  const [debugBatchesByKey, setDebugBatchesByKey] = useState<Record<string, GenerationDebugBatch[]>>({});
  const [promptHint, setPromptHint] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [animLoading, setAnimLoading] = useState(false);
  const [savingToLibrary, setSavingToLibrary] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    if (initialTimer) {
      setTimer(initialTimer);
      return;
    }
    let cancelled = false;
    fetchTimerById(uid || SHARED_USER, timerId).then(found => {
      if (!cancelled) setTimer(found);
    });
    return () => {
      cancelled = true;
    };
  }, [initialTimer, uid, timerId]);

  const onStart = useCallback(() => {
    if (timer) trackEvent('timer_start', { timer_id: timer.id, skin: skin.id });
  }, [timer, skin.id]);

  const onComplete = useCallback(() => {
    if (timer) {
      trackEvent('timer_complete', { timer_id: timer.id, skin: skin.id });
      const totalDuration = timer.periods.reduce((s, p) => s + (Number(p.totalSeconds) || 0), 0);
      setLogSession(createSessionFromTimer(timer, totalDuration));
    }
  }, [timer, skin.id]);

  const engine = useTimerEngine({ timer, settings, onStart, onComplete });

  const activePeriod = engine.snapshot.period;
  const activeKey = getGuideKey(activePeriod, timer?.name);
  const activePeriodIndex = engine.snapshot.periodIndex;
  const upcomingWork = useMemo(
    () =>
      engine.cycles
        .flatMap(cycle => cycle.periods)
        .slice(activePeriodIndex)
        .filter(hasExercise),
    [engine.cycles, activePeriodIndex]
  );

  useEffect(() => setAiError(null), [activeKey]);

  // Look up this exercise and the next one once the workout starts, so HOW TO opens without waiting
  const isStarted = engine.playState !== 'stopped' || engine.readoutMode === 'HOWTO';
  useEffect(() => {
    if (!isStarted) return;
    for (const period of upcomingWork.slice(0, 2)) {
      const key = getGuideKey(period);
      if (!key || requestedGuidesRef.current.has(key)) continue;
      requestedGuidesRef.current.add(key);
      void findExerciseGuide(period).then(found => {
        // Notes the user generated in the meantime stay.
        if (found) setGuidesByKey(prev => (prev[key] ? prev : { ...prev, [key]: found }));
        setLookedUpKeys(prev => [...prev, key]);
      });
    }
  }, [isStarted, upcomingWork]);

  const resolvedEntry = guidesByKey[activeKey] ?? null;
  const activeAnimOptions = animOptionsByKey[activeKey] ?? [];

  const { getVisual, chooseVisual } = useExerciseVisuals();
  const visualName = activePeriod?.name || timer?.name || '';
  const guide = resolvedEntry?.guide;
  const modelMatch = useMemo(
    () => matchExerciseModel({ name: visualName, slug: activePeriod?.exerciseSlug, guide }),
    [visualName, activePeriod?.exerciseSlug, guide]
  );
  const visual = getVisual(visualName) ?? modelMatch?.defaultVisual ?? 'stick';
  const handleChooseVisual = useCallback(
    (next: ExerciseVisual) => chooseVisual(visualName, next),
    [chooseVisual, visualName]
  );

  // Fetch this exercise's model, or the next one's during rest, before How To is opened.
  const upcomingClipIds = useMemo(() => {
    const clipIds = upcomingWork.flatMap(p => {
      const match = matchExerciseModel({ name: p.name, slug: p.exerciseSlug });
      const shown = match && (getVisual(p.name) ?? match.defaultVisual) === 'model';
      return shown ? [match.model.clipId] : [];
    });
    return [...new Set(clipIds)].slice(0, 2).join(',');
  }, [upcomingWork, getVisual]);
  useEffect(() => {
    if (!isStarted || !upcomingClipIds) return;
    upcomingClipIds.split(',').forEach(preloadExerciseModel);
  }, [isStarted, upcomingClipIds]);

  const handleAcceptSuggestion = useCallback(() => {
    if (!activeKey || !resolvedEntry) return;
    setGuidesByKey(prev => ({
      ...prev,
      [activeKey]: { ...resolvedEntry, status: 'saved' },
    }));
  }, [activeKey, resolvedEntry]);

  const handleGenerateAiHowTo = useCallback(
    async (forceRegenerate = false) => {
      const targetName = (activePeriod?.name || timer?.name || '').trim();
      if (!targetName || aiLoading) return;
      setAiLoading(true);
      setAiError(null);
      try {
        const res = await fetch('/api/ai/classify-exercise', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: targetName,
            forceRegenerate,
            additionalPrompt: promptHint.trim() || undefined,
          }),
        });
        const data = (await res.json()) as {
          isExercise?: boolean;
          exercise?: ExerciseGuide;
          source?: string;
          error?: string;
          note?: string;
        };
        if (!res.ok) {
          setAiError(data.error || 'Could not generate AI how-to.');
          return;
        }
        if (data.isExercise && data.exercise) {
          setGuidesByKey(prev => {
            // Preserve custom animation if user only regenerated notes
            const existingFk = forceRegenerate ? prev[activeKey]?.guide?.fkAnimation : undefined;
            const existingMarkup = forceRegenerate ? prev[activeKey]?.guide?.svgMarkup : undefined;
            const existingFrames = forceRegenerate ? prev[activeKey]?.guide?.svgFrames : undefined;
            return {
              ...prev,
              [activeKey]: {
                guide: {
                  ...data.exercise!,
                  ...(existingFk ? { fkAnimation: existingFk } : {}),
                  ...(existingMarkup ? { svgMarkup: existingMarkup } : {}),
                  ...(existingFrames ? { svgFrames: existingFrames } : {}),
                },
                status: data.source === 'gemini' ? 'draft' : 'suggested',
              },
            };
          });
        } else {
          setAiError(data.note || `"${targetName}" doesn't look like a specific exercise movement.`);
        }
      } catch {
        setAiError('Network error while generating AI how-to.');
      } finally {
        setAiLoading(false);
      }
    },
    [activePeriod?.name, timer?.name, activeKey, aiLoading, promptHint]
  );

  const handleGenerateAnimations = useCallback(async () => {
    const guide = resolvedEntry?.guide;
    const targetName = (guide?.displayName || activePeriod?.name || timer?.name || '').trim();
    if (!targetName || animLoading) return;
    setAnimLoading(true);
    setAiError(null);
    try {
      const token = user && isAdminEmail(user.email) ? await user.getIdToken() : null;
      const res = await fetch('/api/ai/exercise-animations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          name: targetName,
          shortCue: guide?.shortCue,
          steps: guide?.steps,
          additionalPrompt: promptHint.trim() || undefined,
          existingCount: activeAnimOptions.length,
        }),
      });
      const data = (await res.json()) as {
        options?: AnimationOption[];
        debug?: GenerationDebugBatch;
        error?: string;
      };
      if (data.debug) {
        setDebugBatchesByKey(prev => ({
          ...prev,
          [activeKey]: [data.debug!, ...(prev[activeKey] ?? [])],
        }));
      }
      if (!res.ok || !data.options?.length) {
        setAiError(data.error || 'Could not generate animation options.');
        return;
      }
      setAnimOptionsByKey(prev => ({
        ...prev,
        [activeKey]: [...(prev[activeKey] ?? []), ...data.options!],
      }));
    } catch {
      setAiError('Network error while generating animations.');
    } finally {
      setAnimLoading(false);
    }
  }, [
    user,
    resolvedEntry?.guide,
    activePeriod?.name,
    timer?.name,
    activeAnimOptions.length,
    animLoading,
    activeKey,
    promptHint,
  ]);

  const handleSelectAnimation = useCallback(
    (option: AnimationOption) => {
      if (!activeKey || !resolvedEntry) return;
      setGuidesByKey(prev => ({
        ...prev,
        [activeKey]: {
          guide: {
            ...resolvedEntry.guide,
            fkAnimation: option.fkAnimation,
            svgMarkup: option.svgMarkup,
            svgFrames: option.svgFrames,
          },
          status: 'draft',
        },
      }));
      handleChooseVisual('stick');
    },
    [activeKey, resolvedEntry, handleChooseVisual]
  );

  const handleDismissAnimation = useCallback(
    (optionId: string) => {
      if (!activeKey) return;
      setAnimOptionsByKey(prev => ({
        ...prev,
        [activeKey]: (prev[activeKey] ?? []).filter(o => o.id !== optionId),
      }));
    },
    [activeKey]
  );

  const handleSaveToLibrary = useCallback(async () => {
    if (!resolvedEntry || savingToLibrary) return;
    setSavingToLibrary(true);
    setAiError(null);
    try {
      const res = await fetch('/api/exercises', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ exercise: resolvedEntry.guide }),
      });
      const data = (await res.json()) as { exercise?: ExerciseGuide; error?: string };
      if (!res.ok) {
        setAiError(data.error || 'Could not save to exercise library.');
        return;
      }
      setGuidesByKey(prev => ({
        ...prev,
        [activeKey]: {
          guide: data.exercise ?? resolvedEntry.guide,
          status: 'saved',
        },
      }));
    } catch {
      setAiError('Network error while saving to exercise library.');
    } finally {
      setSavingToLibrary(false);
    }
  }, [resolvedEntry, savingToLibrary, activeKey]);

  const handleShare = useCallback(async () => {
    if (!timer) return;
    const shareUrl = `${window.location.origin}/t/${timer.uid}/${timer.id}`;
    trackEvent('timer_share', { timer_id: timer.id });
    try {
      if (navigator.share) {
        await navigator.share({ title: timer.name, url: shareUrl });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      setShareNotice('Link copied!');
      window.setTimeout(() => setShareNotice(null), 2000);
    } catch {
      setShareNotice(shareUrl);
    }
  }, [timer]);

  const handleOpenLog = useCallback(() => {
    if (!timer) return;
    setLogSession(createSessionFromTimer(timer, engine.snapshot.secondsElapsed));
  }, [timer, engine.snapshot.secondsElapsed]);

  if (!timer) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6 text-sm">
        Loading timer…
      </main>
    );
  }

  const howToContent = (
    <PlayerHowToPanel
      timer={timer}
      activePeriod={activePeriod}
      periodSecondsRemaining={engine.snapshot.periodSecondsRemaining}
      periodProgress={engine.snapshot.periodProgress}
      isComplete={engine.snapshot.isComplete}
      guide={resolvedEntry?.guide ?? null}
      guideStatus={resolvedEntry?.status ?? 'none'}
      isLookingUp={Boolean(activePeriod && hasExercise(activePeriod)) && !resolvedEntry && !lookedUpKeys.includes(activeKey)}
      modelMatch={modelMatch}
      visual={visual}
      onChooseVisual={handleChooseVisual}
      aiLoading={aiLoading}
      savingToLibrary={savingToLibrary}
      aiError={aiError}
      animOptions={activeAnimOptions}
      debugBatches={debugBatchesByKey[activeKey]}
      animLoading={animLoading}
      promptHint={promptHint}
      onPromptHintChange={setPromptHint}
      onAcceptSuggestion={handleAcceptSuggestion}
      onGenerateAi={handleGenerateAiHowTo}
      onSaveToLibrary={handleSaveToLibrary}
      onGenerateAnimations={handleGenerateAnimations}
      onSelectAnimation={handleSelectAnimation}
      onDismissAnimation={handleDismissAnimation}
    />
  );

  const Player = skin.Player;
  return (
    <div className="relative">
      <Player
        timer={timer}
        engine={engine}
        backHref={`/t/${timer.uid}/${timer.id}`}
        onShare={handleShare}
        shareNotice={shareNotice}
        onOpenLog={handleOpenLog}
        howToContent={howToContent}
      />

      {/* Post-workout / On-demand Session Logger modal */}
      {logSession && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/65 p-3"
          role="dialog"
          aria-modal="true"
          aria-label="Log completed workout"
        >
          <div className="w-full max-w-lg">
            <SessionLogger
              initialSession={logSession}
              onClose={() => setLogSession(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
