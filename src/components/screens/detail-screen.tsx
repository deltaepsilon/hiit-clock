'use client';

import Link from 'next/link';
import { Calendar, Dumbbell } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ExerciseGuideCard } from '@/components/exercise-guide-card';
import { useAuth } from '@/core/auth-provider';
import { loadLocalSessions, type WorkoutSession } from '@/core/sessions-store';
import { buildTimerCycles, calculateTotalSeconds } from '@/core/timer-math';
import { fetchTimerById } from '@/core/timers-store';
import { SHARED_USER, type Timer } from '@/core/types';
import { EQUIPMENT_BY_SLUG } from '@/data/equipment';
import { getExerciseBySlug, lookupCachedExercise, type ExerciseGuide } from '@/data/exercises';
import { trackEvent } from '@/lib/analytics';
import { useActiveSkin } from '@/skins/registry';

export function DetailScreen({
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
  const [timer, setTimer] = useState<Timer | null>(initialTimer);
  const [shareNotice, setShareNotice] = useState<string | null>(null);
  const [lastSession, setLastSession] = useState<WorkoutSession | null>(null);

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

  useEffect(() => {
    if (!timer?.id) return;
    const match = loadLocalSessions(user).find(s => s.timerId === timer.id) ?? null;
    setLastSession(match);
  }, [timer?.id, user]);

  const cycles = useMemo(() => buildTimerCycles(timer?.periods ?? []), [timer?.periods]);
  const totalSeconds = useMemo(() => calculateTotalSeconds(timer?.periods ?? []), [timer?.periods]);

  const exerciseGuides = useMemo(() => {
    if (!timer) return [];
    const seen = new Map<string, ExerciseGuide>();
    for (const p of timer.periods) {
      if (p.type !== 'work') continue;
      const g = getExerciseBySlug(p.exerciseSlug) ?? lookupCachedExercise(p.name);
      if (g && !seen.has(g.slug)) seen.set(g.slug, g);
    }
    return Array.from(seen.values());
  }, [timer]);

  const equipmentList = useMemo(() => {
    const set = new Set<string>(timer?.equipmentRequired ?? []);
    for (const g of exerciseGuides) {
      for (const eq of g.equipmentRequired) set.add(eq);
    }
    return Array.from(set);
  }, [timer?.equipmentRequired, exerciseGuides]);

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
      setShareNotice('Link copied to clipboard!');
      window.setTimeout(() => setShareNotice(null), 2500);
    } catch {
      setShareNotice(shareUrl);
    }
  }, [timer]);

  if (!timer) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6 text-sm">
        Timer not found.
      </main>
    );
  }

  const isOwned = Boolean(
    (user && user.uid === timer.uid) || (timer.uid === 'guest' && (!user || user.isAnonymous))
  );
  const Detail = skin.Detail;

  return (
    <div>
      <Detail
        timer={timer}
        cycles={cycles}
        totalSeconds={totalSeconds}
        isOwned={isOwned}
        playHref={`/t/${timer.uid}/${timer.id}/play`}
        editOrCloneHref={`/timer/edit?id=${encodeURIComponent(timer.id)}&userId=${encodeURIComponent(timer.uid)}&isOwned=${isOwned}`}
        onShare={handleShare}
        shareNotice={shareNotice}
      />

      {(equipmentList.length > 0 || lastSession || exerciseGuides.length > 0) && (
        <div
          className="mx-auto max-w-xl space-y-4 px-4 pb-24 pt-2"
          style={{ color: 'var(--skin-ink)' }}
        >
          {equipmentList.length > 0 && (
            <section
              className="space-y-2 p-3.5"
              style={{
                backgroundColor: 'var(--skin-surface)',
                border: '1.5px solid var(--skin-border)',
                borderRadius: 'var(--skin-radius)',
              }}
            >
              <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase">
                <Dumbbell className="h-3.5 w-3.5" />
                <span>Equipment Used</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {equipmentList.map(slug => (
                  <span
                    key={slug}
                    className="rounded px-2 py-0.5 text-[11px] font-semibold"
                    style={{
                      backgroundColor: 'var(--skin-bg)',
                      border: '1px solid var(--skin-border)',
                    }}
                  >
                    {EQUIPMENT_BY_SLUG.get(slug)?.name || slug}
                  </span>
                ))}
              </div>
            </section>
          )}

          {lastSession && (
            <section
              className="flex items-center justify-between gap-3 p-3.5"
              style={{
                backgroundColor: 'var(--skin-surface)',
                border: '1.5px solid var(--skin-border)',
                borderRadius: 'var(--skin-radius)',
              }}
            >
              <div className="space-y-0.5 text-xs">
                <div className="flex items-center gap-1.5 font-extrabold uppercase">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>Last Session · {new Date(lastSession.completedAt).toLocaleDateString()}</span>
                </div>
                <div className="opacity-75">
                  {lastSession.entries.filter(e => e.status === 'completed').length}/
                  {lastSession.entries.length} sets completed
                </div>
              </div>
              <Link href="/history" className="text-xs font-bold underline">
                View / Edit Log
              </Link>
            </section>
          )}

          {exerciseGuides.length > 0 && (
            <section className="space-y-2">
              <h2
                className="text-sm font-extrabold uppercase"
                style={{ fontFamily: 'var(--skin-font-display)' }}
              >
                Movement Guides ({exerciseGuides.length})
              </h2>
              <div className="space-y-2">
                {exerciseGuides.map(guide => (
                  <ExerciseGuideCard key={guide.slug} exercise={guide} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
