'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/core/auth-provider';
import { fetchUserTimers, loadLocalTimers } from '@/core/timers-store';
import type { Timer } from '@/core/types';
import { ALL_PRESETS } from '@/data/presets';
import type { PublicWorkoutSummary } from '@/lib/public-search-index';
import { useActiveSkin } from '@/skins/registry';

function summaryToTimer(s: PublicWorkoutSummary): Timer {
  return {
    id: s.id,
    uid: s.uid,
    name: s.name,
    description: s.description,
    tags: s.tags,
    periods: [{ id: 'summary', name: s.name, totalSeconds: Math.max(1, s.totalSeconds - 10), type: 'work' }],
    isSearchable: true,
    lastAccessed: s.lastAccessed,
  };
}

export default function DashboardPage() {
  const skin = useActiveSkin();
  const { user, isGuest } = useAuth();
  const [userTimers, setUserTimers] = useState<Timer[]>([]);
  const [publicResults, setPublicResults] = useState<Timer[] | null>(null);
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

  // Live free-text search across ALL public community workouts + presets via /api/search
  useEffect(() => {
    if (!q) {
      setPublicResults(null);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}&limit=30`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as { results: PublicWorkoutSummary[] };
        setPublicResults((data.results ?? []).map(summaryToTimer));
      } catch {
        // Ignore abort / network errors; local preset filter still works
      }
    }, 180);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [q]);

  const filteredUserTimers = useMemo(() => {
    if (!q) return userTimers;
    return userTimers.filter(
      t =>
        t.name.toLowerCase().includes(q) ||
        t.description?.toLowerCase().includes(q) ||
        t.periods.some(p => p.name.toLowerCase().includes(q))
    );
  }, [userTimers, q]);

  const filteredPresets = useMemo(() => {
    if (q && publicResults !== null) return publicResults;
    if (q) {
      return ALL_PRESETS.filter(
        t =>
          t.name.toLowerCase().includes(q) ||
          t.description?.toLowerCase().includes(q) ||
          t.tags?.some(tag => tag.toLowerCase().includes(q)) ||
          t.periods.some(p => p.name.toLowerCase().includes(q))
      );
    }
    return ALL_PRESETS.slice(0, 20);
  }, [q, publicResults]);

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
