'use client';

import { useSkin } from '@/skins/skin-provider';
import { SKINS } from '@/skins/types';

export default function HomePage() {
  const { skin, setSkin } = useSkin();

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-8 px-6 py-12 text-center">
      <div className="space-y-3">
        <h1
          className="text-6xl font-bold tracking-tight uppercase"
          style={{ fontFamily: 'var(--skin-font-display)' }}
        >
          HIIT CLOCK
        </h1>
        <p className="text-sm" style={{ color: 'var(--skin-ink-muted)' }}>
          Phase 0 scaffold online · Next.js 16 + Firebase App Hosting + 4-Skin Engine
        </p>
      </div>

      <section className="w-full space-y-3">
        <div
          className="text-xs font-semibold tracking-wider uppercase"
          style={{ color: 'var(--skin-ink-muted)', fontFamily: 'var(--skin-font-mono)' }}
        >
          Active Skin: {skin}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {SKINS.map(s => {
            const active = s.id === skin;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSkin(s.id)}
                className="flex cursor-pointer flex-col items-center gap-2 p-3 text-sm font-semibold transition"
                style={{
                  backgroundColor: active ? 'var(--skin-accent)' : 'var(--skin-surface)',
                  color: active ? 'var(--skin-accent-ink)' : 'var(--skin-ink)',
                  border: '1.5px solid var(--skin-border)',
                  borderRadius: 'var(--skin-radius)',
                  boxShadow: 'var(--skin-shadow)',
                }}
              >
                <span
                  className="h-5 w-8 rounded-xs"
                  style={{
                    backgroundColor: s.swatchBg,
                    border: `2px solid ${s.swatchAccent}`,
                  }}
                />
                <span>{s.label}</span>
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
}
