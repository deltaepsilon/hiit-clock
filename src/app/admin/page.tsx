'use client';

import Link from 'next/link';
import { ChevronRight, Film } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '@/core/auth-provider';

interface TriageCounts {
  all: number;
  pending: number;
  approved: number;
  rejected: number;
}

export default function AdminOverviewPage() {
  const { user } = useAuth();
  const [counts, setCounts] = useState<TriageCounts | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    user
      .getIdToken()
      .then(token =>
        fetch('/api/admin/exercises?page=1&pageSize=1', {
          headers: { Authorization: `Bearer ${token}` },
        })
      )
      .then(r => (r.ok ? r.json() : null))
      .then((data: { counts?: TriageCounts } | null) => {
        if (!cancelled && data?.counts) setCounts(data.counts);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user]);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1
          className="text-3xl font-extrabold uppercase"
          style={{ fontFamily: 'var(--skin-font-display)' }}
        >
          Admin Console
        </h1>
        <p className="text-xs opacity-75">
          Signed in as {user?.email}. Choose a management tool below.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link
          href="/admin/exercises"
          className="flex flex-col justify-between gap-4 p-5 transition hover:opacity-95"
          style={{
            backgroundColor: 'var(--skin-surface)',
            border: '2px solid var(--skin-border)',
            borderRadius: 'var(--skin-radius)',
            boxShadow: 'var(--skin-shadow)',
          }}
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Film className="h-6 w-6" style={{ color: 'var(--skin-accent)' }} />
              <ChevronRight className="h-5 w-5 opacity-60" />
            </div>
            <h2 className="text-lg font-extrabold uppercase">Exercise How-To Triage</h2>
            <p className="text-xs leading-relaxed opacity-75">
              Review, edit, regenerate, and approve AI-generated exercise notes and multi-frame SVG
              animations across all users.
            </p>
          </div>

          {counts && (
            <div className="grid grid-cols-3 gap-2 pt-2 text-center text-[11px] font-bold">
              <div
                className="p-2"
                style={{
                  backgroundColor: 'var(--skin-bg)',
                  border: '1px solid var(--skin-border)',
                  borderRadius: 'var(--skin-radius)',
                }}
              >
                <div className="text-base font-extrabold" style={{ color: 'var(--skin-accent)' }}>
                  {counts.pending}
                </div>
                <div className="opacity-70">Triage</div>
              </div>
              <div
                className="p-2"
                style={{
                  backgroundColor: 'var(--skin-bg)',
                  border: '1px solid var(--skin-border)',
                  borderRadius: 'var(--skin-radius)',
                }}
              >
                <div className="text-base font-extrabold">{counts.approved}</div>
                <div className="opacity-70">Approved</div>
              </div>
              <div
                className="p-2"
                style={{
                  backgroundColor: 'var(--skin-bg)',
                  border: '1px solid var(--skin-border)',
                  borderRadius: 'var(--skin-radius)',
                }}
              >
                <div className="text-base font-extrabold">{counts.all}</div>
                <div className="opacity-70">Total</div>
              </div>
            </div>
          )}
        </Link>
      </div>
    </div>
  );
}
