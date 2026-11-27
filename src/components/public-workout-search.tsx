'use client';

import Link from 'next/link';
import { ChevronRight, Loader2, Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatTimeMMSS } from '@/core/timer-math';
import type { PublicWorkoutSummary } from '@/lib/public-search-index';

export function PublicWorkoutSearch({
  placeholder = 'Search all public workouts (e.g. tabata, burpees, kettlebell)...',
}: {
  placeholder?: string;
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PublicWorkoutSummary[]>([]);
  const [totalIndexed, setTotalIndexed] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(trimmed)}&limit=12`,
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const data = (await res.json()) as {
          results: PublicWorkoutSummary[];
          totalIndexed: number;
        };
        setResults(data.results ?? []);
        setTotalIndexed(data.totalIndexed ?? null);
      } catch {
        // Ignore abort / offline
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  return (
    <div className="w-full space-y-2 text-left">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-65"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder={placeholder}
          aria-label="Search public workouts"
          className="w-full py-2.5 pl-9 pr-9 text-sm outline-none"
          style={{
            backgroundColor: 'var(--skin-surface)',
            color: 'var(--skin-ink)',
            border: '1.5px solid var(--skin-border)',
            borderRadius: 'var(--skin-radius)',
            boxShadow: 'var(--skin-shadow)',
          }}
        />
        {loading ? (
          <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin opacity-65" />
        ) : query ? (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer p-1 opacity-75 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {query.trim().length > 0 && (
        <div
          className="overflow-hidden"
          style={{
            backgroundColor: 'var(--skin-surface)',
            color: 'var(--skin-ink)',
            border: '1.5px solid var(--skin-border)',
            borderRadius: 'var(--skin-radius)',
            boxShadow: 'var(--skin-shadow)',
          }}
        >
          <div
            className="flex items-center justify-between border-b px-3 py-1.5 text-[11px] font-semibold uppercase"
            style={{
              borderColor: 'var(--skin-border)',
              color: 'var(--skin-ink-muted)',
              fontFamily: 'var(--skin-font-mono)',
            }}
          >
            <span>
              {loading
                ? 'Searching...'
                : `${results.length} match${results.length === 1 ? '' : 'es'}`}
            </span>
            {totalIndexed !== null && <span>{totalIndexed.toLocaleString()} public timers</span>}
          </div>

          {results.length === 0 && !loading ? (
            <div
              className="px-4 py-5 text-center text-xs"
              style={{ color: 'var(--skin-ink-muted)' }}
            >
              No public workouts matched &ldquo;{query.trim()}&rdquo;.
            </div>
          ) : (
            <ul className="divide-y" style={{ borderColor: 'var(--skin-border)' }}>
              {results.map(item => (
                <li key={`${item.uid}/${item.id}`}>
                  <Link
                    href={`/t/${item.uid}/${item.id}`}
                    className="flex items-center gap-3 px-3.5 py-2.5 text-sm hover:opacity-85"
                  >
                    <span
                      className="w-14 shrink-0 text-xs font-semibold"
                      style={{
                        fontFamily: 'var(--skin-font-mono)',
                        color: 'var(--skin-ink-muted)',
                      }}
                    >
                      {formatTimeMMSS(item.totalSeconds)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold">{item.name}</div>
                      {item.description && (
                        <div
                          className="truncate text-[11px]"
                          style={{ color: 'var(--skin-ink-muted)' }}
                        >
                          {item.description}
                        </div>
                      )}
                    </div>
                    {item.isPreset && (
                      <span
                        className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase"
                        style={{
                          backgroundColor: 'var(--skin-accent)',
                          color: 'var(--skin-accent-ink)',
                        }}
                      >
                        Preset
                      </span>
                    )}
                    <ChevronRight className="h-4 w-4 shrink-0 opacity-60" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
