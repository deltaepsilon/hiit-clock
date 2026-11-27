'use client';

import { BookOpen, ClipboardCheck, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ExerciseGuideCard } from '@/components/exercise-guide-card';
import { SessionLogger } from '@/components/session-logger';
import { createSessionFromTimer, type WorkoutSession } from '@/core/sessions-store';
import { useSettings } from '@/core/settings-provider';
import { fetchTimerById } from '@/core/timers-store';
import { SHARED_USER, type Timer } from '@/core/types';
import { useTimerEngine } from '@/core/use-timer-engine';
import { getExerciseBySlug, lookupCachedExercise } from '@/data/exercises';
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
  const [showGuide, setShowGuide] = useState(false);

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

  const activeGuide = useMemo(() => {
    const p = engine.snapshot.period;
    if (!p || p.type !== 'work') return null;
    return getExerciseBySlug(p.exerciseSlug) ?? lookupCachedExercise(p.name);
  }, [engine.snapshot.period]);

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

  if (!timer) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6 text-sm">
        Loading timer…
      </main>
    );
  }

  const Player = skin.Player;
  return (
    <div className="relative">
      <Player
        timer={timer}
        engine={engine}
        backHref={`/t/${timer.uid}/${timer.id}`}
        onShare={handleShare}
        shareNotice={shareNotice}
      />

      {/* Compact floating quick actions: Movement Guide + Log Workout */}
      <div className="fixed bottom-24 right-3 z-30 flex flex-col gap-2">
        {activeGuide && (
          <button
            type="button"
            onClick={() => setShowGuide(v => !v)}
            className="inline-flex cursor-pointer items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-bold uppercase shadow"
            style={{
              backgroundColor: 'var(--skin-surface)',
              color: 'var(--skin-ink)',
              border: '1.5px solid var(--skin-border)',
              borderRadius: 'var(--skin-radius)',
            }}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Form</span>
          </button>
        )}
        <button
          type="button"
          onClick={() =>
            setLogSession(createSessionFromTimer(timer, engine.snapshot.secondsElapsed))
          }
          className="inline-flex cursor-pointer items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-bold uppercase shadow"
          style={{
            backgroundColor: 'var(--skin-surface)',
            color: 'var(--skin-ink)',
            border: '1.5px solid var(--skin-border)',
            borderRadius: 'var(--skin-radius)',
          }}
        >
          <ClipboardCheck className="h-3.5 w-3.5" />
          <span>Log</span>
        </button>
      </div>

      {/* Movement Guide overlay */}
      {showGuide && activeGuide && (
        <div className="fixed inset-x-3 bottom-24 z-40 mx-auto max-w-md">
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              aria-label="Close guide"
              className="absolute right-2 top-2 z-10 cursor-pointer p-1"
            >
              <X className="h-4 w-4" />
            </button>
            <ExerciseGuideCard exercise={activeGuide} />
          </div>
        </div>
      )}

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
