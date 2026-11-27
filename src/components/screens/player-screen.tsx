'use client';

import { useCallback, useEffect, useState } from 'react';
import { useSettings } from '@/core/settings-provider';
import { fetchTimerById } from '@/core/timers-store';
import { SHARED_USER, type Timer } from '@/core/types';
import { useTimerEngine } from '@/core/use-timer-engine';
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
    if (timer) trackEvent('timer_complete', { timer_id: timer.id, skin: skin.id });
  }, [timer, skin.id]);

  const engine = useTimerEngine({ timer, settings, onStart, onComplete });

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
    <Player
      timer={timer}
      engine={engine}
      backHref={`/t/${timer.uid}/${timer.id}`}
      onShare={handleShare}
      shareNotice={shareNotice}
    />
  );
}
