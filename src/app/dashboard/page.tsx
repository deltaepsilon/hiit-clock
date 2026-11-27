'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/core/auth-provider';
import { fetchUserTimers, loadLocalTimers } from '@/core/timers-store';
import type { Timer } from '@/core/types';
import { ALL_PRESETS } from '@/data/presets';
import { useActiveSkin } from '@/skins/registry';

export default function DashboardPage() {
  const skin = useActiveSkin();
  const { user, isGuest } = useAuth();
  const [userTimers, setUserTimers] = useState<Timer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const local = loadLocalTimers();
    if (user && !user.isAnonymous) {
      fetchUserTimers(user.uid)
        .then(remote => {
          if (!cancelled) {
            const byId = new Map<string, Timer>();
            for (const t of remote) byId.set(t.id, t);
            for (const t of local) if (!byId.has(t.id)) byId.set(t.id, t);
            setUserTimers(Array.from(byId.values()));
          }
        })
        .catch(() => {
          if (!cancelled) setUserTimers(local);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    } else {
      setUserTimers(local);
      setLoading(false);
    }
    return () => {
      cancelled = true;
    };
  }, [user]);

  const q = searchQuery.trim().toLowerCase();

  const filteredUserTimers = useMemo(() => {
    if (!q) return userTimers;
    return userTimers.filter(
      t => t.name.toLowerCase().includes(q) || t.description?.toLowerCase().includes(q)
    );
  }, [userTimers, q]);

  const filteredPresets = useMemo(() => {
    const list = q
      ? ALL_PRESETS.filter(
          t =>
            t.name.toLowerCase().includes(q) ||
            t.description?.toLowerCase().includes(q) ||
            t.tags?.some(tag => tag.toLowerCase().includes(q))
        )
      : ALL_PRESETS.slice(0, 20);
    return list;
  }, [q]);

  const Dashboard = skin.Dashboard;
  return (
    <Dashboard
      userTimers={filteredUserTimers}
      presetTimers={filteredPresets}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      isGuest={isGuest}
      loading={loading}
    />
  );
}
