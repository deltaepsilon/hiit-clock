'use client';

import Link from 'next/link';
import { ArrowLeft, ChevronRight, Plus, Search, User, X } from 'lucide-react';
import { PublicWorkoutSearch } from '@/components/public-workout-search';
import { SkinBannerButton, SkinPickerGallery } from '@/components/skin-picker';
import { useAuth } from '@/core/auth-provider';
import { calculateTotalSeconds, formatTimeMMSS } from '@/core/timer-math';
import { useSkin } from '../skin-provider';
import type {
  BrowseViewProps,
  LandingViewProps,
  LoginViewProps,
  SupportViewProps,
} from '../contracts';

export function ClassicLanding({ categories, isSignedIn }: LandingViewProps) {
  const { skin, setSkin, openSkinPicker } = useSkin();
  const { syncSkinToProfile } = useAuth();

  return (
    <div className="min-h-screen bg-[#3d3b3c] text-white">
      <div className="mx-auto max-w-xl">
        <header className="flex items-center justify-between px-4 py-3">
          <Link
            href={isSignedIn ? '/dashboard' : '/login'}
            className="inline-flex items-center gap-2 rounded bg-[#011627] px-4 py-2 text-xs font-semibold tracking-wider text-white uppercase shadow hover:bg-[#2a3c4f]"
          >
            <User className="h-4 w-4" />
            <span>{isSignedIn ? 'Dashboard' : 'Login'}</span>
          </Link>
          <SkinBannerButton label="Skin" />
        </header>

        <main className="flex flex-col items-center px-5 pb-16 pt-6 text-center">
          <h1
            className="text-7xl font-bold tracking-tight uppercase sm:text-8xl"
            style={{ fontFamily: 'var(--skin-font-display)' }}
          >
            HIIT CLOCK
          </h1>

          <p className="mt-3 text-sm text-white/80">
            Free interval timer for HIIT, Tabata, Kettlebell, CrossFit, and custom workouts. No ads.
          </p>

          <div className="mt-7 w-full max-w-xs">
            <Link
              href="/timer/create"
              className="flex w-full items-center justify-center gap-2 rounded bg-[#011627] px-5 py-3 text-xs font-semibold tracking-wider text-white uppercase shadow hover:bg-[#2a3c4f]"
            >
              <Plus className="h-4 w-4" />
              <span>Create A Timer</span>
            </Link>
          </div>

          <section className="mt-8 w-full space-y-2 text-left">
            <h2
              className="text-xl font-bold tracking-wide uppercase"
              style={{ fontFamily: 'var(--skin-font-display)' }}
            >
              Search Public Workouts
            </h2>
            <PublicWorkoutSearch />
          </section>

          <section className="mt-8 w-full space-y-3 text-left">
            <div className="flex items-center justify-between">
              <h2
                className="text-xl font-bold tracking-wide uppercase"
                style={{ fontFamily: 'var(--skin-font-display)' }}
              >
                Choose Your Skin
              </h2>
              <span className="text-[11px] text-white/70">4 visual themes · instant switch</span>
            </div>
            <SkinPickerGallery
              selectedSkin={skin}
              onSelectSkin={next => {
                setSkin(next);
                void syncSkinToProfile(next);
              }}
              onOpenFullScreen={openSkinPicker}
            />
          </section>

          <section className="mt-10 w-full text-left">
            <p className="mb-3 text-center text-sm text-white/90">Browse popular timers 👇</p>
            <ul className="divide-y divide-white/10">
              {categories.map(cat => (
                <li key={cat.slug}>
                  <Link
                    href={`/browse/${cat.slug}`}
                    className="flex items-center gap-3 py-3 text-sm hover:bg-white/5"
                  >
                    <span className="w-6 text-center text-lg" aria-hidden="true">
                      {cat.emoji}
                    </span>
                    <span className="flex-1">{cat.name}</span>
                    <ChevronRight className="h-4 w-4 text-white/70" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-12 w-full space-y-3 border-t border-white/15 pt-8 text-left text-xs leading-relaxed text-white/75">
            <h2
              className="text-center text-xl font-bold tracking-wide text-white uppercase"
              style={{ fontFamily: 'var(--skin-font-display)' }}
            >
              Built for real workouts
            </h2>
            <p>
              Run any preset right away in Guest Mode or sign in with Google or an email link to
              save custom timers, attach exercise photos, and share workouts with friends.
            </p>
            <div className="flex justify-center gap-6 pt-2 text-xs">
              <Link href="/dashboard" className="underline">
                Dashboard
              </Link>
              <Link href="/settings" className="underline">
                Settings
              </Link>
              <Link href="/support" className="underline">
                Support &amp; FAQ
              </Link>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}

export function ClassicBrowse({
  category,
  timers,
  searchQuery,
  onSearchChange,
}: BrowseViewProps) {
  return (
    <div className="min-h-screen bg-[#3d3b3c] text-white">
      <div className="mx-auto max-w-xl">
        <header className="flex items-center justify-between bg-[#3d3b3c] px-4 py-3">
          <Link href="/" aria-label="Back" className="p-2 text-white hover:opacity-80">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <h1
            className="text-2xl font-bold tracking-wide uppercase"
            style={{ fontFamily: 'var(--skin-font-display)' }}
          >
            {category.name}
          </h1>
          <Link href="/settings" aria-label="Settings" className="p-2 text-white hover:opacity-80">
            <User className="h-5 w-5" />
          </Link>
        </header>

        <main className="min-h-[calc(100vh-56px)] bg-white px-4 pb-24 pt-4 text-[#011627]">
        <p className="mb-3 text-xs text-[#3d3b3c]">{category.description}</p>
        <div className="relative mb-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#3d3b3c]" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => onSearchChange(e.target.value)}
            placeholder="Search timers..."
            className="w-full rounded border border-[#3d3b3c] py-2.5 pl-9 pr-9 text-sm text-[#011627] outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer p-1 text-[#3d3b3c]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <ul className="divide-y divide-black/10">
          {timers.map(timer => {
            const total = formatTimeMMSS(calculateTotalSeconds(timer.periods));
            return (
              <li key={timer.id}>
                <Link
                  href={`/t/${timer.uid}/${timer.id}`}
                  className="flex items-center gap-4 py-3 text-sm hover:bg-black/5"
                >
                  <span className="w-16 shrink-0 font-mono text-xs text-[#3d3b3c]">{total}</span>
                  <span className="flex-1 font-medium">{timer.name}</span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[#3d3b3c]" />
                </Link>
              </li>
            );
          })}
          {timers.length === 0 && (
            <li className="py-8 text-center text-sm text-[#3d3b3c]">No matching timers found.</li>
          )}
        </ul>
      </main>
      </div>

      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-30">
        <div className="mx-auto flex max-w-xl justify-end px-4">
          <Link
            href="/timer/create"
            aria-label="Create Timer"
            className="pointer-events-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#df2935] text-white shadow-lg hover:bg-[#a5000f]"
          >
            <Plus className="h-6 w-6" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export function ClassicLogin({
  email,
  onEmailChange,
  onGoogleLogin,
  onMagicLinkSubmit,
  onGuestLogin,
  statusMessage,
  errorMessage,
  busy,
}: LoginViewProps) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#3d3b3c] px-6 py-10 text-white">
      <div className="w-full max-w-xs space-y-6">
        <div className="text-center">
          <Link
            href="/"
            className="text-4xl font-bold tracking-wide uppercase"
            style={{ fontFamily: 'var(--skin-font-display)' }}
          >
            HIIT CLOCK
          </Link>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={onGoogleLogin}
          className="w-full cursor-pointer rounded bg-[#DB4437] px-4 py-3 text-xs font-semibold tracking-wider text-white uppercase shadow hover:opacity-90 disabled:opacity-50"
        >
          Continue with Google
        </button>

        <form
          onSubmit={e => {
            e.preventDefault();
            onMagicLinkSubmit();
          }}
          className="space-y-2.5 border-t border-white/15 pt-5"
        >
          <label className="block text-xs text-white/85">
            Sign in with Email Magic Link
            <input
              type="email"
              required
              value={email}
              onChange={e => onEmailChange(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 w-full rounded bg-white px-3 py-2.5 text-sm text-[#011627] outline-none"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="w-full cursor-pointer rounded bg-[#011627] px-4 py-3 text-xs font-semibold tracking-wider text-white uppercase shadow hover:bg-[#2a3c4f] disabled:opacity-50"
          >
            Send Sign-In Link
          </button>
          <p className="text-[11px] leading-relaxed text-white/75">
            Used Facebook before? Enter your Facebook email above to get a sign-in link and keep
            your saved timers.
          </p>
        </form>

        {statusMessage && (
          <div className="rounded bg-[#109648] px-3 py-2 text-xs text-white">{statusMessage}</div>
        )}
        {errorMessage && (
          <div className="rounded bg-[#a5000f] px-3 py-2 text-xs text-white">{errorMessage}</div>
        )}

        <div className="space-y-2 border-t border-white/15 pt-5 text-center">
          <button
            type="button"
            disabled={busy}
            onClick={onGuestLogin}
            className="w-full cursor-pointer rounded bg-[#2a3c4f] px-4 py-3 text-xs font-semibold tracking-wider text-white uppercase shadow hover:bg-[#011627] disabled:opacity-50"
          >
            Guest Mode
          </button>
          <p className="text-[11px] text-white/70">
            Guests cannot upload images or sync timers across devices.
          </p>
        </div>
      </div>
    </div>
  );
}

export function ClassicSupport({ faqs }: SupportViewProps) {
  return (
    <div className="min-h-screen bg-[#3d3b3c] text-white">
      <div className="mx-auto max-w-xl">
        <header className="flex items-center justify-between px-4 py-3">
          <Link href="/dashboard" aria-label="Back" className="p-2 text-white">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <h1
            className="text-2xl font-bold tracking-wide uppercase"
            style={{ fontFamily: 'var(--skin-font-display)' }}
          >
            Support &amp; FAQ
          </h1>
          <Link href="/settings" aria-label="Settings" className="p-2 text-white">
            <User className="h-5 w-5" />
          </Link>
        </header>

        <main className="space-y-4 px-5 pb-16 pt-4">
          {faqs.map(faq => (
            <article key={faq.question} className="rounded bg-[#2a3c4f] p-4">
              <h2
                className="text-lg font-bold tracking-wide uppercase"
                style={{ fontFamily: 'var(--skin-font-display)' }}
              >
                {faq.question}
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-white/85">{faq.answer}</p>
            </article>
          ))}
        </main>
      </div>
    </div>
  );
}
