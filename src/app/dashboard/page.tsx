'use client';

import Link from 'next/link';
import { ChevronRight, Download, Dumbbell, History, Palette, ShieldCheck } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/core/auth-provider';
import { fetchUserGyms, loadLocalGyms, type UserGym } from '@/core/gyms-store';
import { fetchUserTimers, loadLocalTimers } from '@/core/timers-store';
import type { Timer } from '@/core/types';
import { checkGymCompatibility } from '@/data/equipment';
import { ALL_PRESETS } from '@/data/presets';
import { isAdminEmail } from '@/lib/admin-auth';
import type { PublicWorkoutSummary } from '@/lib/public-search-index';
import { useActiveSkin } from '@/skins/registry';
import { useSkin } from '@/skins/skin-provider';

function summaryToTimer(s: PublicWorkoutSummary): Timer {
  return {
    id: s.id,
    uid: s.uid,
    name: s.name || 'Untitled Timer',
    description: s.description,
    tags: s.tags,
    periods: [
      {
        id: 'summary',
        name: s.name || 'Work',
        totalSeconds: Math.max(1, (s.totalSeconds || 10) - 10),
        type: 'work',
      },
    ],
    isSearchable: true,
    lastAccessed: s.lastAccessed,
  };
}

function timerMatchesQuery(t: Timer, q: string): boolean {
  if ((t.name || '').toLowerCase().includes(q)) return true;
  if ((t.description || '').toLowerCase().includes(q)) return true;
  if (Array.isArray(t.tags) && t.tags.some(tag => (tag || '').toLowerCase().includes(q))) {
    return true;
  }
  if (
    Array.isArray(t.periods) &&
    t.periods.some(p => (p?.name || '').toLowerCase().includes(q))
  ) {
    return true;
  }
  return false;
}

export default function DashboardPage() {
  const activeSkin = useActiveSkin();
  const { openSkinPicker, canInstallPwa, promptInstallPwa } = useSkin();
  const { user, isGuest } = useAuth();
  const [userTimers, setUserTimers] = useState<Timer[]>([]);
  const [gyms, setGyms] = useState<UserGym[]>([]);
  const [selectedGymId, setSelectedGymId] = useState<string>('');
  const [publicResults, setPublicResults] = useState<Timer[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const local = loadLocalTimers();
    const localGyms = loadLocalGyms();
    setGyms(localGyms);

    if (user && !user.isAnonymous) {
      Promise.all([fetchUserTimers(user.uid), fetchUserGyms(user.uid)])
        .then(([remoteTimers, remoteGyms]) => {
          if (cancelled) return;
          const byId = new Map<string, Timer>();
          for (const t of remoteTimers) byId.set(t.id, t);
          for (const t of local) if (!byId.has(t.id)) byId.set(t.id, t);
          setUserTimers(Array.from(byId.values()));
          if (remoteGyms.length > 0) setGyms(remoteGyms);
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
  const activeGym = gyms.find(g => g.id === selectedGymId) ?? null;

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
        const data = (await res.json()) as { results?: PublicWorkoutSummary[] };
        setPublicResults((data.results ?? []).map(summaryToTimer));
      } catch {
        // Ignore abort / offline
      }
    }, 180);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [q]);

  const filteredUserTimers = useMemo(() => {
    return userTimers.filter(t => {
      if (activeGym) {
        const byGymId = t.gymId === activeGym.id;
        const byCompat =
          !t.gymId &&
          checkGymCompatibility(t.equipmentRequired ?? [], activeGym.equipment).compatible;
        if (!byGymId && !byCompat) return false;
      }
      if (!q) return true;
      return timerMatchesQuery(t, q);
    });
  }, [userTimers, activeGym, q]);

  const filteredPresets = useMemo(() => {
    const source =
      q && publicResults !== null
        ? publicResults
        : q
          ? ALL_PRESETS.filter(t => timerMatchesQuery(t, q))
          : ALL_PRESETS.slice(0, 20);

    if (!activeGym) return source;
    return source.filter(
      t => checkGymCompatibility(t.equipmentRequired ?? [], activeGym.equipment).compatible
    );
  }, [q, publicResults, activeGym]);

  const Dashboard = activeSkin.Dashboard;
  return (
    <div>
      {/* Compact Top Bar: Gym Filter + Discrete Skin / Gyms links */}
      <div
        className="mx-auto flex max-w-xl flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs"
        style={{ color: 'var(--skin-ink)' }}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedGymId('')}
            className="cursor-pointer px-2.5 py-1 font-bold"
            style={{
              backgroundColor: !selectedGymId ? 'var(--skin-accent)' : 'var(--skin-surface)',
              color: !selectedGymId ? 'var(--skin-accent-ink)' : 'var(--skin-ink)',
              border: '1px solid var(--skin-border)',
              borderRadius: 'var(--skin-radius)',
            }}
          >
            All Gyms
          </button>
          {gyms.map(g => (
            <button
              key={g.id}
              type="button"
              onClick={() => setSelectedGymId(g.id)}
              className="cursor-pointer px-2.5 py-1 font-bold"
              style={{
                backgroundColor:
                  selectedGymId === g.id ? 'var(--skin-accent)' : 'var(--skin-surface)',
                color: selectedGymId === g.id ? 'var(--skin-accent-ink)' : 'var(--skin-ink)',
                border: '1px solid var(--skin-border)',
                borderRadius: 'var(--skin-radius)',
              }}
            >
              {g.name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 font-bold">
          {isAdminEmail(user?.email) && (
            <Link href="/admin" className="inline-flex items-center gap-1 underline">
              <ShieldCheck className="h-3.5 w-3.5" /> Admin
            </Link>
          )}
          <button
            type="button"
            onClick={openSkinPicker}
            className="inline-flex cursor-pointer items-center gap-1 underline"
          >
            <Palette className="h-3.5 w-3.5" /> Skin
          </button>
          <Link href="/gyms" className="inline-flex items-center gap-1 underline">
            <Dumbbell className="h-3.5 w-3.5" /> Gyms
          </Link>
          {canInstallPwa && (
            <button
              type="button"
              onClick={() => void promptInstallPwa()}
              className="inline-flex cursor-pointer items-center gap-1 underline"
            >
              <Download className="h-3.5 w-3.5" /> Install
            </button>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-xl px-4 pb-2">
        <Link
          href="/history"
          className="flex items-center gap-2.5 px-3.5 py-3 text-sm font-extrabold"
          style={{
            backgroundColor: 'var(--skin-surface)',
            color: 'var(--skin-ink)',
            border: '1.5px solid var(--skin-border)',
            borderRadius: 'var(--skin-radius)',
          }}
        >
          <History className="h-4 w-4" style={{ color: 'var(--skin-accent)' }} />
          <span className="flex-1 whitespace-nowrap">Workout Log</span>
          <span className="text-xs font-semibold opacity-70">Edit and progress</span>
          <ChevronRight className="h-4 w-4 opacity-70" />
        </Link>
      </div>

      <Dashboard
        userTimers={filteredUserTimers}
        presetTimers={filteredPresets}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        isGuest={isGuest}
        loading={loading}
      />
    </div>
  );
}
