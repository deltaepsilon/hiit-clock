'use client';

import Link from 'next/link';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckSquare,
  ChevronRight,
  Copy,
  Edit,
  Headphones,
  ListChecks,
  Pause,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  Search,
  Share2,
  SkipBack,
  SkipForward,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import { PublicWorkoutSearch } from '@/components/public-workout-search';
import { SkinBannerButton, SkinPickerGallery } from '@/components/skin-picker';
import { useAuth } from '@/core/auth-provider';
import { calculateTotalSeconds, formatTimeMMSS, getCycleColorVar } from '@/core/timer-math';
import { READOUT_MODES, SOUNDS } from '@/core/types';
import { PeriodSheetModal } from '../shared/period-sheet-modal';
import { useSkin } from '../skin-provider';
import type {
  BrowseViewProps,
  BuilderViewProps,
  DashboardViewProps,
  DetailViewProps,
  LandingViewProps,
  LoginViewProps,
  PlayerViewProps,
  SettingsViewProps,
  SkinBundle,
  SupportViewProps,
} from '../contracts';

function RisoLanding({ categories, isSignedIn }: LandingViewProps) {
  const { skin, setSkin, openSkinPicker } = useSkin();
  const { syncSkinToProfile } = useAuth();

  return (
    <div className="min-h-screen bg-[#f3eee2] text-[#1b1b3a]">
      <div className="mx-auto max-w-xl border-x-[3px] border-[#1b1b3a]">
        <header className="flex h-14 items-stretch border-b-[3px] border-[#1b1b3a]">
          <Link
            href={isSignedIn ? '/dashboard' : '/login'}
            className="flex items-center gap-2 border-r-[3px] border-[#1b1b3a] px-4 text-xs font-black tracking-wider uppercase hover:bg-[#ffe800]"
          >
            <User className="h-4 w-4" />
            <span>{isSignedIn ? 'Dashboard' : 'Login'}</span>
          </Link>
          <div className="flex flex-1 items-center justify-end px-3">
            <SkinBannerButton label="Skin" />
          </div>
        </header>

        <section className="relative overflow-hidden border-b-[3px] border-[#1b1b3a] px-5 py-8">
          <div className="text-[11px] font-bold tracking-widest uppercase">
            FREE INTERVAL TIMER · NO ADS
          </div>
          <h1
            className="mt-1 text-7xl leading-none uppercase sm:text-8xl"
            style={{ fontFamily: 'var(--skin-font-display)' }}
          >
            <span className="text-[#0078bf]">HIIT</span>{' '}
            <span className="text-[#ff48b0]">CLOCK</span>
          </h1>
          <p className="mt-3 max-w-sm text-sm font-medium">
            Built for Tabata, Kettlebell, CrossFit, Powerlifting, and custom workouts.
          </p>
          <div className="mt-5">
            <Link
              href="/timer/create"
              className="inline-flex items-center gap-2 border-[3px] border-[#1b1b3a] bg-[#ff48b0] px-6 py-3 text-xl uppercase"
              style={{ fontFamily: 'var(--skin-font-display)' }}
            >
              <Plus className="h-5 w-5" /> Create A Timer
            </Link>
          </div>
        </section>

        <div className="flex items-baseline justify-between bg-[#1b1b3a] px-4 py-2 text-[#f3eee2]">
          <span className="text-xl uppercase" style={{ fontFamily: 'var(--skin-font-display)' }}>
            SEARCH PUBLIC WORKOUTS
          </span>
          <span className="text-[11px] font-bold tracking-wider uppercase">all timers</span>
        </div>
        <div className="border-b-[3px] border-[#1b1b3a] p-4">
          <PublicWorkoutSearch />
        </div>

        <div className="flex items-baseline justify-between bg-[#1b1b3a] px-4 py-2 text-[#f3eee2]">
          <span className="text-xl uppercase" style={{ fontFamily: 'var(--skin-font-display)' }}>
            CHOOSE YOUR SKIN
          </span>
          <span className="text-[11px] font-bold tracking-wider uppercase">4 visual themes</span>
        </div>
        <div className="border-b-[3px] border-[#1b1b3a] p-4">
          <SkinPickerGallery
            selectedSkin={skin}
            onSelectSkin={next => {
              setSkin(next);
              void syncSkinToProfile(next);
            }}
            onOpenFullScreen={openSkinPicker}
          />
        </div>

        <div className="flex items-baseline justify-between bg-[#1b1b3a] px-4 py-2 text-[#f3eee2]">
          <span className="text-xl uppercase" style={{ fontFamily: 'var(--skin-font-display)' }}>
            POPULAR HEATS
          </span>
          <span className="text-[11px] font-bold tracking-wider uppercase">8 categories</span>
        </div>

        <div className="divide-y-[1.5px] divide-[#1b1b3a]">
          {categories.map(cat => (
            <Link
              key={cat.slug}
              href={`/browse/${cat.slug}`}
              className="flex items-center gap-3 px-4 py-3.5 text-lg font-black uppercase hover:bg-[#ffe800]"
            >
              <span>{cat.emoji}</span>
              <span className="flex-1">{cat.name}</span>
              <ChevronRight className="h-5 w-5" />
            </Link>
          ))}
        </div>

        <footer className="flex justify-center gap-6 border-t-[3px] border-[#1b1b3a] py-5 text-xs font-black tracking-wider uppercase">
          <Link href="/dashboard" className="underline">
            Dashboard
          </Link>
          <Link href="/settings" className="underline">
            Settings
          </Link>
          <Link href="/support" className="underline">
            Support
          </Link>
        </footer>
      </div>
    </div>
  );
}

function RisoBrowse({ category, timers, searchQuery, onSearchChange }: BrowseViewProps) {
  return (
    <div className="min-h-screen bg-[#f3eee2] text-[#1b1b3a]">
      <div className="mx-auto min-h-screen max-w-xl border-x-[3px] border-[#1b1b3a] pb-24">
        <header className="flex h-14 items-stretch border-y-[3px] border-[#1b1b3a]">
          <Link href="/" aria-label="Back" className="grid w-14 place-items-center border-r-[3px] border-[#1b1b3a]">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <h1
            className="flex flex-1 items-center px-3 text-3xl uppercase"
            style={{ fontFamily: 'var(--skin-font-display)' }}
          >
            {category.name}
          </h1>
          <Link href="/settings" aria-label="Settings" className="grid w-14 place-items-center border-l-[3px] border-[#1b1b3a]">
            <User className="h-5 w-5" />
          </Link>
        </header>

        <div className="relative border-b-[3px] border-[#1b1b3a]">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => onSearchChange(e.target.value)}
            placeholder="SEARCH TIMERS..."
            className="w-full bg-transparent py-3 pl-10 pr-10 text-sm font-bold uppercase outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="divide-y-[1.5px] divide-[#1b1b3a]">
          {timers.map(timer => (
            <Link
              key={timer.id}
              href={`/t/${timer.uid}/${timer.id}`}
              className="flex items-baseline gap-3 px-4 py-3 hover:bg-[#ffe800]"
            >
              <span className="w-16 text-xl" style={{ fontFamily: 'var(--skin-font-display)' }}>
                {formatTimeMMSS(calculateTotalSeconds(timer.periods))}
              </span>
              <span className="flex-1 text-lg font-black uppercase">{timer.name}</span>
              <ChevronRight className="h-5 w-5 self-center" />
            </Link>
          ))}
        </div>
      </div>

      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-30">
        <div className="mx-auto flex max-w-xl justify-end px-4">
          <Link
            href="/timer/create"
            aria-label="Create Timer"
            className="pointer-events-auto grid h-14 w-14 place-items-center border-[3px] border-[#1b1b3a] bg-[#ff48b0] text-[#1b1b3a]"
          >
            <Plus className="h-6 w-6" />
          </Link>
        </div>
      </div>
    </div>
  );
}

function RisoLogin(props: LoginViewProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f3eee2] px-4 py-10 text-[#1b1b3a]">
      <div className="w-full max-w-sm border-[3px] border-[#1b1b3a]">
        <div className="bg-[#1b1b3a] px-4 py-3 text-[#f3eee2]">
          <Link href="/" className="text-3xl uppercase" style={{ fontFamily: 'var(--skin-font-display)' }}>
            HIIT CLOCK · LOGIN
          </Link>
        </div>
        <div className="space-y-4 p-5">
          <button
            type="button"
            disabled={props.busy}
            onClick={props.onGoogleLogin}
            className="h-12 w-full cursor-pointer border-[3px] border-[#1b1b3a] bg-[#ffe800] text-lg font-black uppercase"
          >
            G · Continue with Google
          </button>

          <form
            onSubmit={e => {
              e.preventDefault();
              props.onMagicLinkSubmit();
            }}
            className="space-y-2.5 border-t-[3px] border-[#1b1b3a] pt-4"
          >
            <input
              type="email"
              required
              value={props.email}
              onChange={e => props.onEmailChange(e.target.value)}
              placeholder="YOU@EXAMPLE.COM"
              className="w-full border-[3px] border-[#1b1b3a] bg-transparent px-3 py-2.5 text-sm font-bold outline-none"
            />
            <button
              type="submit"
              disabled={props.busy}
              className="h-12 w-full cursor-pointer border-[3px] border-[#1b1b3a] bg-[#ff48b0] text-xl uppercase"
              style={{ fontFamily: 'var(--skin-font-display)' }}
            >
              SEND SIGN-IN LINK
            </button>
            <p className="text-xs font-medium">
              Used Facebook before? Enter your Facebook email above to recover your saved timers.
            </p>
          </form>

          {props.statusMessage && (
            <div className="border-[3px] border-[#1b1b3a] bg-[#00a95c] px-3 py-2 text-xs font-bold text-[#f3eee2]">
              {props.statusMessage}
            </div>
          )}
          {props.errorMessage && (
            <div className="border-[3px] border-[#1b1b3a] bg-[#ff6c2f] px-3 py-2 text-xs font-bold text-[#1b1b3a]">
              {props.errorMessage}
            </div>
          )}

          <button
            type="button"
            disabled={props.busy}
            onClick={props.onGuestLogin}
            className="h-11 w-full cursor-pointer border-[3px] border-[#1b1b3a] text-sm font-black uppercase hover:bg-[#ffe800]"
          >
            Race as Guest
          </button>
        </div>
      </div>
    </div>
  );
}

function RisoDashboard(props: DashboardViewProps) {
  return (
    <div className="min-h-screen bg-[#f3eee2] text-[#1b1b3a]">
      <div className="mx-auto min-h-screen max-w-xl border-x-[3px] border-[#1b1b3a] pb-24">
        <header className="flex h-14 items-stretch border-y-[3px] border-[#1b1b3a]">
          <Link href="/" aria-label="Home" className="grid w-14 place-items-center border-r-[3px] border-[#1b1b3a]">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <h1
            className="flex flex-1 items-center px-3 text-3xl uppercase"
            style={{ fontFamily: 'var(--skin-font-display)' }}
          >
            DASHBOARD
          </h1>
          <Link href="/settings" aria-label="Settings" className="grid w-14 place-items-center border-l-[3px] border-[#1b1b3a]">
            <User className="h-5 w-5" />
          </Link>
        </header>

        <div className="relative border-b-[3px] border-[#1b1b3a]">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2" />
          <input
            type="text"
            value={props.searchQuery}
            onChange={e => props.onSearchChange(e.target.value)}
            placeholder="SEARCH..."
            className="w-full bg-transparent py-3 pl-10 pr-10 text-sm font-bold uppercase outline-none"
          />
          {props.searchQuery && (
            <button
              type="button"
              onClick={() => props.onSearchChange('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {props.userTimers.length > 0 && (
          <>
            <div className="bg-[#1b1b3a] px-4 py-1.5 text-lg text-[#f3eee2] uppercase" style={{ fontFamily: 'var(--skin-font-display)' }}>
              MY TIMERS
            </div>
            <div className="divide-y-[1.5px] divide-[#1b1b3a]">
              {props.userTimers.map(timer => (
                <Link
                  key={`${timer.uid}-${timer.id}`}
                  href={`/t/${timer.uid}/${timer.id}`}
                  className="flex items-baseline gap-3 px-4 py-3 hover:bg-[#ffe800]"
                >
                  <span className="w-16 text-xl" style={{ fontFamily: 'var(--skin-font-display)' }}>
                    {formatTimeMMSS(calculateTotalSeconds(timer.periods))}
                  </span>
                  <span className="flex-1 text-lg font-black uppercase">{timer.name}</span>
                  <ChevronRight className="h-5 w-5 self-center" />
                </Link>
              ))}
            </div>
          </>
        )}

        <div className="bg-[#1b1b3a] px-4 py-1.5 text-lg text-[#f3eee2] uppercase" style={{ fontFamily: 'var(--skin-font-display)' }}>
          PRESETS
        </div>
        <div className="divide-y-[1.5px] divide-[#1b1b3a]">
          {props.presetTimers.map(timer => (
            <Link
              key={`${timer.uid}-${timer.id}`}
              href={`/t/${timer.uid}/${timer.id}`}
              className="flex items-baseline gap-3 px-4 py-3 hover:bg-[#ffe800]"
            >
              <span className="w-16 text-xl" style={{ fontFamily: 'var(--skin-font-display)' }}>
                {formatTimeMMSS(calculateTotalSeconds(timer.periods))}
              </span>
              <span className="flex-1 text-lg font-black uppercase">{timer.name}</span>
              <ChevronRight className="h-5 w-5 self-center" />
            </Link>
          ))}
        </div>
      </div>

      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-30">
        <div className="mx-auto flex max-w-xl justify-end px-4">
          <Link
            href="/timer/create"
            aria-label="Create Timer"
            className="pointer-events-auto grid h-14 w-14 place-items-center border-[3px] border-[#1b1b3a] bg-[#ff48b0] text-[#1b1b3a]"
          >
            <Plus className="h-6 w-6" />
          </Link>
        </div>
      </div>
    </div>
  );
}

function RisoDetail(props: DetailViewProps) {
  return (
    <div className="min-h-screen bg-[#f3eee2] text-[#1b1b3a]">
      <div className="mx-auto min-h-screen max-w-xl border-x-[3px] border-[#1b1b3a] pb-16">
        <header className="flex h-14 items-stretch border-b-[3px] border-[#1b1b3a]">
          <Link href="/dashboard" aria-label="Back" className="grid w-14 place-items-center border-r-[3px] border-[#1b1b3a]">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div className="flex min-w-0 flex-1 flex-col justify-center px-3">
            <h1 className="truncate text-xl font-black uppercase">{props.timer.name}</h1>
            <span className="text-[10px] font-bold tracking-wider uppercase">
              {formatTimeMMSS(props.totalSeconds)} — {props.cycles.length} HEATS
            </span>
          </div>
          <button
            type="button"
            onClick={props.onShare}
            aria-label="Share"
            className="grid w-14 cursor-pointer place-items-center border-l-[3px] border-[#1b1b3a]"
          >
            <Share2 className="h-5 w-5" />
          </button>
        </header>

        {props.shareNotice && (
          <div className="border-b-[3px] border-[#1b1b3a] bg-[#00a95c] py-1.5 text-center text-xs font-black text-[#f3eee2] uppercase">
            {props.shareNotice}
          </div>
        )}

        <div className="grid grid-cols-2 border-b-[3px] border-[#1b1b3a]">
          <Link
            href={props.playHref}
            className="flex h-14 items-center justify-center gap-2 border-r-[3px] border-[#1b1b3a] bg-[#ff48b0] text-2xl uppercase"
            style={{ fontFamily: 'var(--skin-font-display)' }}
          >
            <Play className="h-5 w-5 fill-current" /> START
          </Link>
          <Link
            href={props.editOrCloneHref}
            className="flex h-14 items-center justify-center gap-2 bg-[#ffe800] text-2xl uppercase"
            style={{ fontFamily: 'var(--skin-font-display)' }}
          >
            {props.isOwned ? <Edit className="h-5 w-5" /> : <Copy className="h-5 w-5" />}
            <span>{props.isOwned ? 'EDIT' : 'CLONE'}</span>
          </Link>
        </div>

        <div className="divide-y-[1.5px] divide-[#1b1b3a]">
          {props.cycles.flatMap(c =>
            c.periods.map(p => (
              <div key={p.id} className="flex items-baseline gap-3 px-4 py-2.5">
                <span
                  className="w-8 text-lg font-black"
                  style={{ color: p.type === 'rest' ? '#1b1b3a' : '#0078bf' }}
                >
                  {String(c.index).padStart(2, '0')}
                </span>
                <span className="flex-1 text-lg font-black uppercase">{p.name}</span>
                <span className="text-xl" style={{ fontFamily: 'var(--skin-font-display)' }}>
                  {formatTimeMMSS(p.totalSeconds)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function RisoPlayer({ timer, engine, backHref, onShare, shareNotice }: PlayerViewProps) {
  const { cycles, snapshot, upcoming, playState, readoutMode, isFlashing } = engine;
  const activePeriod = snapshot.period;
  const activeImage = activePeriod?.file?.downloadURL || timer.file?.downloadURL;

  const primaryDigits =
    readoutMode === 'PERIOD'
      ? String(Math.floor(snapshot.periodSecondsElapsed))
      : readoutMode === 'CYCLE'
        ? String(Math.floor(snapshot.cycleSecondsElapsed))
        : readoutMode === 'TIME'
          ? String(Math.floor(snapshot.secondsElapsed))
          : String(Math.max(0, Math.ceil(snapshot.periodSecondsRemaining)));

  return (
    <div
      className="flex h-dvh w-screen flex-col overflow-hidden bg-[#f3eee2] text-[#1b1b3a] select-none"
      style={isFlashing ? { backgroundColor: '#ffe800' } : undefined}
    >
      <div className="mx-auto flex h-full w-full max-w-2xl flex-col border-x-[3px] border-[#1b1b3a]">
        <header className="flex items-stretch border-b-[3px] border-[#1b1b3a]">
          <Link href={backHref} aria-label="Back" className="grid w-13 place-items-center border-r-[3px] border-[#1b1b3a]">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div className="min-w-0 flex-1 px-3 py-2">
            <div className="truncate text-lg leading-none font-black uppercase">{timer.name}</div>
            <div className="text-[10px] font-bold tracking-wider uppercase">
              Heat {String(snapshot.cycleIndex + 1).padStart(2, '0')} of{' '}
              {String(cycles.length).padStart(2, '0')} — {formatTimeMMSS(snapshot.secondsElapsed)} /{' '}
              {formatTimeMMSS(snapshot.totalSeconds)}
            </div>
          </div>
          <button
            type="button"
            onClick={() => engine.setMediaSessionEnabled(!engine.mediaSessionEnabled)}
            aria-label="Media session"
            className={`grid w-12 cursor-pointer place-items-center border-l-[3px] border-[#1b1b3a] ${
              engine.mediaSessionEnabled ? 'bg-[#ffe800]' : ''
            }`}
          >
            <Headphones className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onShare}
            aria-label="Share"
            className="grid w-12 cursor-pointer place-items-center border-l-[3px] border-[#1b1b3a]"
          >
            <Share2 className="h-4 w-4" />
          </button>
        </header>

        {shareNotice && (
          <div className="border-b-[3px] border-[#1b1b3a] bg-[#00a95c] py-1 text-center text-[11px] font-black text-[#f3eee2] uppercase">
            {shareNotice}
          </div>
        )}

        {/* Poster elevation progress bars */}
        <div className="flex h-7 items-end gap-0.5 px-3 pt-2">
          {cycles.map(c => (
            <div
              key={c.index}
              className="flex-1"
              style={{
                height: c.index === snapshot.cycleIndex ? '20px' : c.index % 2 ? '14px' : '10px',
                backgroundColor: getCycleColorVar(c.colorIndex, c.isPrepare),
                opacity: c.index <= snapshot.cycleIndex ? 1 : 0.3,
              }}
            />
          ))}
        </div>
        <div className="flex gap-0.5 px-3 pt-0.5" aria-hidden="true">
          {cycles.map(c => (
            <div
              key={c.index}
              className="flex flex-1 justify-center text-[10px] leading-none font-black"
            >
              {c.index === snapshot.cycleIndex ? '▲' : ''}
            </div>
          ))}
        </div>
        <div className="flex justify-between px-3 text-[9px] font-bold tracking-wider opacity-70">
          <span>START</span>
          <span>FINISH</span>
        </div>

        {/* Giant Overprinted Multiply Numerals */}
        <button
          type="button"
          onClick={engine.cycleReadoutMode}
          className="relative flex flex-1 cursor-pointer items-center justify-center overflow-hidden px-3"
        >
          {readoutMode === 'IMAGE' ? (
            activeImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={activeImage} alt={activePeriod?.name || timer.name} className="max-h-52 object-contain" />
            ) : (
              <p className="text-sm font-black uppercase opacity-60">No image for this period</p>
            )
          ) : readoutMode === 'DESCRIPTION' ? (
            <p className="max-w-md text-sm font-bold">
              {timer.description?.trim() || 'No notes for this timer.'}
            </p>
          ) : (
            <div className="relative flex items-center justify-center">
              <span
                aria-hidden="true"
                className="text-[180px] leading-none text-[#0078bf] mix-blend-multiply sm:text-[230px]"
                style={{ fontFamily: 'var(--skin-font-display)', transform: 'translate(-5px, -4px)' }}
              >
                {primaryDigits}
              </span>
              <span
                className="absolute text-[180px] leading-none text-[#ff48b0] mix-blend-multiply sm:text-[230px]"
                style={{ fontFamily: 'var(--skin-font-display)', transform: 'translate(5px, 4px)' }}
              >
                {primaryDigits}
              </span>
            </div>
          )}

          <div className="absolute right-3 top-3 text-right">
            <div className="text-2xl leading-none" style={{ fontFamily: 'var(--skin-font-display)' }}>
              {formatTimeMMSS(snapshot.periodSecondsRemaining, true)}
            </div>
            <div className="text-[10px] font-bold tracking-widest">LEFT</div>
          </div>
        </button>

        {/* Indigo banner — prominent active period name */}
        <div className="flex items-center justify-between gap-2 bg-[#1b1b3a] px-3 py-2 text-[#f3eee2]">
          <span
            className="text-4xl leading-none uppercase sm:text-5xl"
            style={{ fontFamily: 'var(--skin-font-display)' }}
          >
            {snapshot.isComplete ? 'FINISH!' : activePeriod?.name || 'READY'}
          </span>
          <span className="shrink-0 bg-[#ffe800] px-2 py-0.5 text-xs font-black text-[#1b1b3a] uppercase">
            {activePeriod?.type || 'ready'}
          </span>
        </div>
        <div className="h-2 bg-[#e2dccd]">
          <div className="h-full bg-[#ffe800]" style={{ width: `${snapshot.periodProgress * 100}%` }} />
        </div>

        {/* 6-mode bar */}
        <div className="grid grid-cols-6 border-b-[3px] border-[#1b1b3a] text-center text-[10px] font-black">
          {READOUT_MODES.map((m, idx) => (
            <button
              key={m}
              type="button"
              onClick={() => engine.setReadoutMode(m)}
              className={`cursor-pointer py-1.5 ${idx > 0 ? 'border-l-[1.5px] border-[#1b1b3a]' : ''} ${
                readoutMode === m ? 'bg-[#ff48b0] text-[#1b1b3a]' : ''
              }`}
            >
              {m === 'COUNTDOWN' ? 'COUNT' : m === 'DESCRIPTION' ? 'NOTES' : m}
            </button>
          ))}
        </div>

        {/* Up next */}
        <div className="divide-y-[1.5px] divide-[#1b1b3a] px-3">
          {upcoming.slice(0, 2).map((p, idx) => (
            <div key={`${p.periodIndex}-${p.id}`} className="flex items-baseline gap-3 py-1.5">
              <span className="w-11 text-[10px] font-black tracking-wider">
                {idx === 0 ? 'NEXT' : 'THEN'}
              </span>
              <span
                className="flex-1 truncate text-xl font-black uppercase"
                style={{ color: idx === 1 ? '#0078bf' : '#1b1b3a' }}
              >
                {p.name}
              </span>
              <span className="text-xl" style={{ fontFamily: 'var(--skin-font-display)' }}>
                {formatTimeMMSS(p.totalSeconds, true)}
              </span>
            </div>
          ))}
        </div>

        {/* Full-bleed poster transport */}
        <div className="grid h-20 grid-cols-[0.85fr_0.85fr_1.6fr_0.85fr_0.85fr] border-t-[3px] border-[#1b1b3a]">
          <button
            type="button"
            onClick={engine.prevPeriod}
            aria-label="Previous period"
            className="flex cursor-pointer flex-col items-center justify-center gap-0.5 border-r-[1.5px] border-[#1b1b3a] text-[10px] font-black tracking-wider hover:bg-[#ffe800]"
          >
            <SkipBack className="h-5 w-5 fill-current" />
            BACK
          </button>
          <button
            type="button"
            onClick={engine.skipBackward}
            aria-label="Back 10 seconds"
            className="flex cursor-pointer flex-col items-center justify-center gap-0.5 text-[10px] font-black tracking-wider hover:bg-[#ffe800]"
          >
            <RotateCcw className="h-5 w-5" />
            -10S
          </button>
          <button
            type="button"
            onClick={engine.togglePlay}
            onDoubleClick={engine.reset}
            aria-label={playState === 'playing' ? 'Pause' : 'Play'}
            className="flex cursor-pointer items-center justify-center gap-2 border-x-[3px] border-[#1b1b3a] bg-[#ff48b0] text-2xl uppercase sm:text-3xl"
            style={{ fontFamily: 'var(--skin-font-display)' }}
          >
            {playState === 'playing' ? (
              <>
                <Pause className="h-6 w-6 fill-current" /> PAUSE
              </>
            ) : (
              <>
                <Play className="h-6 w-6 fill-current" /> GO!
              </>
            )}
          </button>
          <button
            type="button"
            onClick={engine.skipForward}
            aria-label="Forward 10 seconds"
            className="flex cursor-pointer flex-col items-center justify-center gap-0.5 border-r-[1.5px] border-[#1b1b3a] text-[10px] font-black tracking-wider hover:bg-[#ffe800]"
          >
            <RotateCw className="h-5 w-5" />
            +10S
          </button>
          <button
            type="button"
            onClick={engine.nextPeriod}
            aria-label="Next period"
            className="flex cursor-pointer flex-col items-center justify-center gap-0.5 text-[10px] font-black tracking-wider hover:bg-[#ffe800]"
          >
            <SkipForward className="h-5 w-5 fill-current" />
            SKIP
          </button>
        </div>
      </div>
    </div>
  );
}

function RisoBuilder(props: BuilderViewProps) {
  const coverSrc = props.coverFile?.dataUrl || props.coverFile?.downloadURL;

  return (
    <div className="min-h-screen bg-[#f3eee2] text-[#1b1b3a]">
      <div className="mx-auto min-h-screen max-w-xl border-x-[3px] border-[#1b1b3a] pb-24">
        <header className="flex h-14 items-stretch border-y-[3px] border-[#1b1b3a]">
          <Link href={props.backHref} aria-label="Back" className="grid w-14 place-items-center border-r-[3px] border-[#1b1b3a]">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <h1
            className="flex flex-1 items-center px-3 text-3xl uppercase"
            style={{ fontFamily: 'var(--skin-font-display)' }}
          >
            {props.mode === 'edit' ? 'EDIT HEAT' : 'CREATE HEAT'}
          </h1>
        </header>

        <div className="space-y-3 border-b-[3px] border-[#1b1b3a] p-4">
          <input
            type="text"
            value={props.name}
            onChange={e => props.onNameChange(e.target.value)}
            placeholder="WORKOUT TITLE"
            className="w-full border-[3px] border-[#1b1b3a] bg-transparent px-3 py-2 text-sm font-black uppercase outline-none"
          />
          <textarea
            value={props.description}
            onChange={e => props.onDescriptionChange(e.target.value)}
            placeholder="Notes / Description"
            rows={2}
            className="w-full border-[3px] border-[#1b1b3a] bg-transparent px-3 py-2 text-sm outline-none"
          />
          <div className="flex items-center justify-between gap-2">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-black uppercase">
              <input
                type="checkbox"
                checked={props.isSearchable}
                onChange={e => props.onSearchableChange(e.target.checked)}
              />
              <span>Publicly searchable</span>
            </label>
            {!props.isGuest && (
              <label className="inline-flex cursor-pointer items-center gap-1.5 border-[3px] border-[#1b1b3a] bg-[#ffe800] px-3 py-1 text-xs font-black uppercase">
                <Upload className="h-3.5 w-3.5" />
                <span>{coverSrc ? 'Change img' : 'Cover img'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={e => {
                    const f = e.target.files?.[0];
                    if (f) props.onCoverUpload(f);
                  }}
                />
              </label>
            )}
          </div>
          {coverSrc && (
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={coverSrc} alt="Cover" className="h-14 w-14 border-2 border-[#1b1b3a] object-cover" />
              <button type="button" onClick={props.onCoverRemove} className="cursor-pointer text-xs font-black uppercase underline">
                Remove
              </button>
            </div>
          )}
        </div>

        <div className="divide-y-[1.5px] divide-[#1b1b3a]">
          {props.periods.map((period, idx) => (
            <div key={period.id} className="flex items-stretch">
              {props.isMultiSelect && (
                <button
                  type="button"
                  onClick={() => props.onToggleSelectId(period.id)}
                  className="grid w-11 place-items-center border-r-[1.5px] border-[#1b1b3a]"
                >
                  <input type="checkbox" readOnly checked={props.selectedIds.has(period.id)} />
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  props.isMultiSelect ? props.onToggleSelectId(period.id) : props.onEditPeriod(period)
                }
                className="flex flex-1 cursor-pointer items-baseline gap-3 px-4 py-3 text-left hover:bg-[#ffe800]"
              >
                <span className="text-xl" style={{ fontFamily: 'var(--skin-font-display)' }}>
                  {formatTimeMMSS(period.totalSeconds)}
                </span>
                <span className="flex-1 truncate text-base font-black uppercase">{period.name}</span>
              </button>
              <button
                type="button"
                onClick={() => props.onAddPeriodAfter(idx)}
                aria-label="Add period below"
                className="grid w-12 cursor-pointer place-items-center border-l-[1.5px] border-[#1b1b3a] hover:bg-[#ff48b0]"
              >
                <Plus className="h-5 w-5" />
              </button>
            </div>
          ))}
        </div>

        {props.isMultiSelect && (
          <div className="flex flex-wrap justify-between gap-2 border-y-[3px] border-[#1b1b3a] bg-[#ffe800] p-2.5 text-xs font-black uppercase">
            <button type="button" onClick={props.onSelectAll} className="flex cursor-pointer items-center gap-1">
              <CheckSquare className="h-3.5 w-3.5" /> All
            </button>
            <button type="button" onClick={() => props.onMoveSelected('up')} className="flex cursor-pointer items-center gap-1">
              <ArrowUp className="h-3.5 w-3.5" /> Up
            </button>
            <button type="button" onClick={() => props.onMoveSelected('down')} className="flex cursor-pointer items-center gap-1">
              <ArrowDown className="h-3.5 w-3.5" /> Down
            </button>
            <button type="button" onClick={props.onDuplicateSelected} className="flex cursor-pointer items-center gap-1">
              <Copy className="h-3.5 w-3.5" /> Copy
            </button>
            <button type="button" onClick={props.onDeleteSelected} className="flex cursor-pointer items-center gap-1">
              <Trash2 className="h-3.5 w-3.5" /> Del
            </button>
          </div>
        )}

        <div className="grid grid-cols-3 border-y-[3px] border-[#1b1b3a]">
          <button
            type="button"
            onClick={props.onDeleteClick}
            className={`h-13 cursor-pointer border-r-[3px] border-[#1b1b3a] text-sm font-black uppercase ${
              props.confirmDelete ? 'bg-[#ff6c2f]' : ''
            }`}
          >
            {props.confirmDelete ? 'Confirm' : 'Delete'}
          </button>
          <button
            type="button"
            onClick={props.onToggleMultiSelect}
            className="flex h-13 cursor-pointer items-center justify-center gap-1 border-r-[3px] border-[#1b1b3a] text-sm font-black uppercase"
          >
            <ListChecks className="h-4 w-4" /> Toggle
          </button>
          <button
            type="button"
            disabled={Boolean(props.formError) || props.isSaving || !props.isDirty}
            onClick={props.onSave}
            className="h-13 cursor-pointer bg-[#ff48b0] text-2xl uppercase disabled:opacity-40"
            style={{ fontFamily: 'var(--skin-font-display)' }}
          >
            {props.isSaving ? 'SAVING' : 'SAVE'}
          </button>
        </div>

        {props.formError && (
          <div className="bg-[#1b1b3a] px-4 py-2 text-center text-xs font-bold text-[#ffe800] uppercase">
            {props.formError}
          </div>
        )}
      </div>

      <PeriodSheetModal
        period={props.editingPeriod}
        isGuest={props.isGuest}
        onSave={props.onSavePeriodEdit}
        onClose={props.onClosePeriodSheet}
        onUploadImage={props.onPeriodImageUpload}
        onRemoveImage={props.onPeriodImageRemove}
      />
    </div>
  );
}

function RisoSettings(props: SettingsViewProps) {
  const { openSkinPicker } = useSkin();
  return (
    <div className="min-h-screen bg-[#f3eee2] text-[#1b1b3a]">
      <div className="mx-auto min-h-screen max-w-xl border-x-[3px] border-[#1b1b3a]">
        <header className="flex h-14 items-stretch border-b-[3px] border-[#1b1b3a]">
          <Link href="/dashboard" aria-label="Back" className="grid w-14 place-items-center border-r-[3px] border-[#1b1b3a]">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <h1
            className="flex flex-1 items-center px-3 text-3xl uppercase"
            style={{ fontFamily: 'var(--skin-font-display)' }}
          >
            SETTINGS
          </h1>
        </header>

        <div className="border-b-[3px] border-[#1b1b3a] bg-[#ffe800] p-4">
          {props.isGuest ? (
            <div className="space-y-2.5">
              <p className="text-sm font-medium">
                <b>Racing as a guest.</b> Link your session to save timers across devices.
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={props.onLinkGoogle}
                  className="h-11 cursor-pointer border-[3px] border-[#1b1b3a] bg-[#f3eee2] text-sm font-black uppercase"
                >
                  G · Google
                </button>
                <button
                  type="button"
                  onClick={props.onGoToLogin}
                  className="h-11 cursor-pointer border-[3px] border-[#1b1b3a] bg-[#f3eee2] text-sm font-black uppercase"
                >
                  Email link
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <input
                type="text"
                value={props.username}
                onChange={e => props.onUsernameChange(e.target.value)}
                placeholder="USERNAME"
                className="w-full border-[3px] border-[#1b1b3a] bg-[#f3eee2] px-3 py-2 text-sm font-black uppercase outline-none"
              />
              <button type="button" onClick={props.onSignOut} className="cursor-pointer text-xs font-black uppercase underline">
                Sign out
              </button>
            </div>
          )}
        </div>

        <div className="bg-[#1b1b3a] px-4 py-1.5 text-lg text-[#f3eee2] uppercase" style={{ fontFamily: 'var(--skin-font-display)' }}>
          ALERTS
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={props.settings.soundAlertsEnabled}
          onClick={() => props.onToggleSound(!props.settings.soundAlertsEnabled)}
          className="flex w-full cursor-pointer items-center justify-between border-b-[1.5px] border-[#1b1b3a] px-4 py-3 text-lg font-black uppercase"
        >
          <span>Sound alerts</span>
          <span
            className={`border-[3px] border-[#1b1b3a] px-2.5 py-0.5 text-xs ${
              props.settings.soundAlertsEnabled ? 'bg-[#ff48b0]' : ''
            }`}
          >
            {props.settings.soundAlertsEnabled ? 'ON' : 'OFF'}
          </span>
        </button>
        <button
          type="button"
          role="switch"
          aria-checked={props.settings.flashAlertsEnabled}
          onClick={() => props.onToggleFlash(!props.settings.flashAlertsEnabled)}
          className="flex w-full cursor-pointer items-center justify-between border-b-[1.5px] border-[#1b1b3a] px-4 py-3 text-lg font-black uppercase"
        >
          <span>Flash alerts</span>
          <span
            className={`border-[3px] border-[#1b1b3a] px-2.5 py-0.5 text-xs ${
              props.settings.flashAlertsEnabled ? 'bg-[#ff48b0]' : ''
            }`}
          >
            {props.settings.flashAlertsEnabled ? 'ON' : 'OFF'}
          </span>
        </button>

        <div className="flex items-baseline justify-between bg-[#1b1b3a] px-4 py-1.5 text-[#f3eee2]">
          <span className="text-lg uppercase" style={{ fontFamily: 'var(--skin-font-display)' }}>
            SOUND
          </span>
          <span className="text-[11px] font-bold tracking-wider uppercase">Tap to preview</span>
        </div>
        {SOUNDS.map(s => {
          const active = props.settings.soundIndex === s.index;
          return (
            <button
              key={s.name}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => props.onSelectSound(s.index)}
              className="flex w-full cursor-pointer items-center gap-3 border-b-[1.5px] border-[#1b1b3a] px-4 py-3 text-lg font-black uppercase"
            >
              <span
                className={`h-5 w-5 border-[3px] border-[#1b1b3a] ${active ? 'bg-[#ff48b0]' : ''}`}
              />
              <span>{s.name}</span>
            </button>
          );
        })}

        <div className="flex items-baseline justify-between bg-[#1b1b3a] px-4 py-1.5 text-[#f3eee2]">
          <span className="text-lg uppercase" style={{ fontFamily: 'var(--skin-font-display)' }}>
            APPEARANCE
          </span>
          <span className="text-[11px] font-bold tracking-wider uppercase">Skin</span>
        </div>
        <div className="p-4">
          <SkinPickerGallery
            selectedSkin={props.skin}
            onSelectSkin={props.onSelectSkin}
            onOpenFullScreen={openSkinPicker}
          />
        </div>
      </div>
    </div>
  );
}

function RisoSupport({ faqs }: SupportViewProps) {
  return (
    <div className="min-h-screen bg-[#f3eee2] text-[#1b1b3a]">
      <div className="mx-auto min-h-screen max-w-xl border-x-[3px] border-[#1b1b3a]">
        <header className="flex h-14 items-stretch border-b-[3px] border-[#1b1b3a]">
          <Link href="/dashboard" aria-label="Back" className="grid w-14 place-items-center border-r-[3px] border-[#1b1b3a]">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <h1
            className="flex flex-1 items-center px-3 text-3xl uppercase"
            style={{ fontFamily: 'var(--skin-font-display)' }}
          >
            SUPPORT &amp; FAQ
          </h1>
        </header>
        <div className="divide-y-[3px] divide-[#1b1b3a]">
          {faqs.map(faq => (
            <article key={faq.question} className="space-y-1.5 p-4">
              <h2 className="text-lg font-black uppercase">{faq.question}</h2>
              <p className="text-sm font-medium">{faq.answer}</p>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

export const risoSkin: SkinBundle = {
  id: 'riso',
  Landing: RisoLanding,
  Browse: RisoBrowse,
  Login: RisoLogin,
  Dashboard: RisoDashboard,
  Detail: RisoDetail,
  Player: RisoPlayer,
  Builder: RisoBuilder,
  Settings: RisoSettings,
  Support: RisoSupport,
};
