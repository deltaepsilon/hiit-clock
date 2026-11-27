'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/core/auth-provider';
import { buildTimerCycles, calculateTotalSeconds } from '@/core/timer-math';
import { fetchTimerById } from '@/core/timers-store';
import { SHARED_USER, type Timer } from '@/core/types';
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

  const cycles = useMemo(() => buildTimerCycles(timer?.periods ?? []), [timer?.periods]);
  const totalSeconds = useMemo(() => calculateTotalSeconds(timer?.periods ?? []), [timer?.periods]);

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
  );
}
