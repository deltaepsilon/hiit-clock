'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowLeft, Film, LayoutDashboard, ShieldCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { useAuth } from '@/core/auth-provider';
import { isAdminEmail } from '@/lib/admin-auth';

export const ADMIN_PAGES = [
  {
    href: '/admin',
    label: 'Overview',
    icon: LayoutDashboard,
    exact: true,
  },
  {
    href: '/admin/exercises',
    label: 'Exercise How-To Triage',
    icon: Film,
    exact: false,
  },
] as const;

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const pathname = usePathname();

  if (loading) {
    return (
      <main
        className="flex min-h-screen items-center justify-center p-6 text-sm"
        style={{ backgroundColor: 'var(--skin-bg)', color: 'var(--skin-ink)' }}
      >
        Checking admin access…
      </main>
    );
  }

  if (!user || !isAdminEmail(user.email)) {
    return (
      <main
        className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center"
        style={{ backgroundColor: 'var(--skin-bg)', color: 'var(--skin-ink)' }}
      >
        <ShieldCheck className="h-10 w-10 opacity-60" />
        <div className="space-y-1">
          <h1 className="text-xl font-extrabold uppercase">Admin Access Required</h1>
          <p className="text-xs opacity-75">
            Sign in with an authorized admin account to manage HIIT Clock content.
          </p>
        </div>
        <Link
          href="/dashboard"
          className="px-4 py-2 text-xs font-bold uppercase"
          style={{
            backgroundColor: 'var(--skin-accent)',
            color: 'var(--skin-accent-ink)',
            border: '1.5px solid var(--skin-border)',
            borderRadius: 'var(--skin-radius)',
          }}
        >
          Back to Dashboard
        </Link>
      </main>
    );
  }

  return (
    <div
      className="min-h-screen"
      style={{ backgroundColor: 'var(--skin-bg)', color: 'var(--skin-ink)' }}
    >
      <header
        className="border-b px-4 py-3"
        style={{
          backgroundColor: 'var(--skin-surface)',
          borderColor: 'var(--skin-border)',
        }}
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              aria-label="Back to Dashboard"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold uppercase"
              style={{
                backgroundColor: 'var(--skin-bg)',
                border: '1.5px solid var(--skin-border)',
                borderRadius: 'var(--skin-radius)',
              }}
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Dashboard
            </Link>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5" style={{ color: 'var(--skin-accent)' }} />
              <span
                className="text-lg font-extrabold tracking-wide uppercase"
                style={{ fontFamily: 'var(--skin-font-display)' }}
              >
                HIIT Clock Admin
              </span>
            </div>
          </div>

          <nav className="flex flex-wrap items-center gap-2" aria-label="Admin sections">
            {ADMIN_PAGES.map(item => {
              const active = item.exact
                ? pathname === item.href
                : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase"
                  style={{
                    backgroundColor: active ? 'var(--skin-accent)' : 'var(--skin-bg)',
                    color: active ? 'var(--skin-accent-ink)' : 'var(--skin-ink)',
                    border: '1.5px solid var(--skin-border)',
                    borderRadius: 'var(--skin-radius)',
                  }}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
