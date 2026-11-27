'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { PlayerHowToPanel } from '@/components/player-how-to-panel';
import { SessionLogger } from '@/components/session-logger';
import { createSessionFromTimer, type WorkoutSession } from '@/core/sessions-store';
import { useSettings } from '@/core/settings-provider';
import { fetchTimerById } from '@/core/timers-store';
import { SHARED_USER, type Timer } from '@/core/types';
import { useTimerEngine } from '@/core/use-timer-engine';
import { getExerciseBySlug, lookupCachedExercise, type ExerciseGuide } from '@/data/exercises';
import { trackEvent } from '@/lib/analytics';
import { useActiveSkin } from '@/skins/registry';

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
  const { settings } = useSettings();
  const [timer, setTimer] = useState<Timer | null>(initialTimer);
  const [shareNotice, setShareNotice] = useState<string | null>(null);
  const [logSession, setLogSession] = useState<WorkoutSession | null>(null);
  const [aiGuides, setAiGuides] = useState<Record<string, ExerciseGuide>>({});
  const [aiLoading, setAiLoading] = useState(false);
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
      setLogSession(createSessionFromTimer(timer, timer.periods.reduce((s, p) => s + p.totalSeconds, 0)));
    }
  }, [timer, skin.id]);

  const engine = useTimerEngine({ timer, settings, onStart, onComplete });

  const activePeriod = engine.snapshot.period;
  const activeKey = (activePeriod?.name || timer?.name || '').trim().toLowerCase();

  const activeGuide = useMemo(() => {
    if (!activePeriod) return null;
    if (aiGuides[activeKey]) return aiGuides[activeKey];
    if (activePeriod.type !== 'work') return null;
    return getExerciseBySlug(activePeriod.exerciseSlug) ?? lookupCachedExercise(activePeriod.name);
  }, [activePeriod, activeKey, aiGuides]);

  const handleGenerateAiHowTo = useCallback(async () => {
    const targetName = (activePeriod?.name || timer?.name || '').trim();
    if (!targetName || aiLoading) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/classify-exercise', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: targetName }),
      });
      const data = (await res.json()) as {
        isExercise?: boolean;
        exercise?: ExerciseGuide;
        error?: string;
        note?: string;
      };
      if (!res.ok) {
        setAiError(data.error || 'Could not generate AI how-to.');
        return;
      }
      if (data.isExercise && data.exercise) {
        setAiGuides(prev => ({ ...prev, [activeKey]: data.exercise! }));
      } else {
        setAiError(data.note || `"${targetName}" doesn't look like a specific exercise movement.`);
      }
    } catch {
      setAiError('Network error while generating AI how-to.');
    } finally {
      setAiLoading(false);
    }
  }, [activePeriod?.name, timer?.name, activeKey, aiLoading]);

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
      guide={activeGuide}
      aiLoading={aiLoading}
      aiError={aiError}
      onGenerateAi={handleGenerateAiHowTo}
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
