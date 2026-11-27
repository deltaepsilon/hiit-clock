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

const inkBtn =
  'border-[1.5px] border-[#151515] rounded-[8px] bg-white shadow-[2px_2px_0_#151515] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition cursor-pointer font-bold';
const winBox =
  'border-[1.5px] border-[#151515] rounded-[10px] bg-white shadow-[4px_4px_0_#151515] overflow-hidden';

function WindowBar({ title, bg = '#f7a501', right }: { title: string; bg?: string; right?: string }) {
  return (
    <div
      className="flex items-center gap-1.5 border-b-[1.5px] border-[#151515] px-2.5 py-1.5 text-[11px] font-bold"
      style={{ backgroundColor: bg, fontFamily: 'var(--skin-font-mono)' }}
    >
      <span className="h-2.5 w-2.5 rounded-[3px] border-[1.5px] border-[#151515] bg-white" />
      <span className="h-2.5 w-2.5 rounded-[3px] border-[1.5px] border-[#151515] bg-white" />
      <span className="ml-1">{title}</span>
      {right && <span className="ml-auto">{right}</span>}
    </div>
  );
}

function StopwatchMascot() {
  return (
    <svg
      width="96"
      height="110"
      viewBox="0 0 132 150"
      className="pointer-events-none"
      role="img"
      aria-label="Stopwatch mascot"
    >
      <g fill="none" stroke="#151515" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M44 118 L34 140 M86 118 L98 140" />
        <path d="M26 140 h16 M90 140 h16" />
        <path d="M28 76 L8 66 M104 76 L124 62" />
        <rect x="0" y="58" width="12" height="16" rx="2" fill="#151515" />
        <rect x="118" y="52" width="12" height="16" rx="2" fill="#151515" />
        <rect x="58" y="14" width="16" height="10" rx="2" fill="#f7a501" />
        <path d="M66 14 v-6 M58 8 h16" />
        <circle cx="66" cy="78" r="46" fill="#fff" />
        <path d="M24 60 Q66 44 108 60" stroke="#f54e00" strokeWidth="7" />
        <circle cx="52" cy="76" r="4" fill="#151515" />
        <circle cx="80" cy="76" r="4" fill="#151515" />
        <path d="M54 94 Q66 104 78 94" />
      </g>
    </svg>
  );
}

function SketchbookLanding({ categories, isSignedIn }: LandingViewProps) {
  const { skin, setSkin, openSkinPicker } = useSkin();
  const { syncSkinToProfile } = useAuth();

  return (
    <div className="min-h-screen bg-[#eeefe9] text-[#151515]">
      <div className="mx-auto flex max-w-xl flex-col gap-5 px-4 py-5">
        <header className="flex items-center justify-between gap-2">
          <Link href={isSignedIn ? '/dashboard' : '/login'} className={`${inkBtn} inline-flex items-center gap-2 px-3.5 py-2 text-xs`}>
            <User className="h-4 w-4" />
            <span>{isSignedIn ? 'Dashboard' : 'Login'}</span>
          </Link>
          <SkinBannerButton label="Skin" />
        </header>

        <div className={winBox}>
          <WindowBar title="hiit_clock.app" bg="#f7a501" right="v2.0" />
          <div className="relative flex flex-col gap-3 p-5">
            <span className="self-start -rotate-2 rounded-full border-[1.5px] border-[#151515] bg-[#f54e00] px-3 py-0.5 text-xs font-extrabold text-white">
              FREE · NO ADS
            </span>
            <h1 className="text-5xl leading-none font-extrabold tracking-tight">HIIT Clock</h1>
            <p className="max-w-xs text-sm text-[#555]">
              Interval timers for Tabata, Kettlebell, CrossFit, and custom workouts.
            </p>
            <div className="pt-2">
              <Link
                href="/timer/create"
                className="inline-flex items-center gap-2 rounded-[10px] border-[1.5px] border-[#151515] bg-[#f54e00] px-5 py-3 text-sm font-extrabold text-white shadow-[3px_3px_0_#151515]"
              >
                <Plus className="h-4 w-4" /> Create a Timer
              </Link>
            </div>
            <div className="pointer-events-none absolute bottom-2 right-2 hidden sm:block">
              <StopwatchMascot />
            </div>
          </div>
        </div>

        <div className={winBox}>
          <WindowBar title="search_public.app" bg="#dfe3ff" right="all workouts" />
          <div className="p-3">
            <PublicWorkoutSearch />
          </div>
        </div>

        <div className={winBox}>
          <WindowBar title="appearance.theme" bg="#9b5cff" right="4 skins" />
          <div className="p-3">
            <SkinPickerGallery
              selectedSkin={skin}
              onSelectSkin={next => {
                setSkin(next);
                void syncSkinToProfile(next);
              }}
              onOpenFullScreen={openSkinPicker}
            />
          </div>
        </div>

        <div className={winBox}>
          <WindowBar title="popular_timers/" bg="#dfe3ff" right="8 folders" />
          <div className="divide-y divide-dashed divide-[#999]">
            {categories.map(cat => (
              <Link
                key={cat.slug}
                href={`/browse/${cat.slug}`}
                className="flex items-center gap-3 px-4 py-3 text-sm font-bold hover:bg-[#fff6d9]"
              >
                <span className="text-lg">{cat.emoji}</span>
                <span className="flex-1">{cat.name}</span>
                <ChevronRight className="h-4 w-4" />
              </Link>
            ))}
          </div>
        </div>

        <div className="flex justify-center gap-5 text-xs font-bold">
          <Link href="/dashboard" className="underline">
            Dashboard
          </Link>
          <Link href="/settings" className="underline">
            Settings
          </Link>
          <Link href="/support" className="underline">
            Support
          </Link>
        </div>
      </div>
    </div>
  );
}

function SketchbookBrowse({ category, timers, searchQuery, onSearchChange }: BrowseViewProps) {
  return (
    <div className="min-h-screen bg-[#eeefe9] text-[#151515]">
      <div className="mx-auto flex max-w-xl flex-col gap-4 px-4 pb-24 pt-4">
        <header className="flex items-center gap-2.5">
          <Link href="/" aria-label="Back" className={`${inkBtn} grid h-11 w-11 place-items-center`}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <h1 className="flex-1 text-2xl font-extrabold">{category.name}</h1>
          <Link href="/settings" aria-label="Settings" className={`${inkBtn} grid h-11 w-11 place-items-center rounded-full`}>
            <User className="h-4 w-4" />
          </Link>
        </header>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => onSearchChange(e.target.value)}
            placeholder="Filter presets..."
            className="w-full rounded-[8px] border-[1.5px] border-[#151515] bg-white py-2.5 pl-9 pr-9 text-sm shadow-[2px_2px_0_#151515] outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer p-1"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className={winBox}>
          <WindowBar title={`${category.slug}.list`} bg="#dfe3ff" right={`${timers.length} items`} />
          <div className="divide-y divide-dashed divide-[#999]">
            {timers.map(timer => (
              <Link
                key={timer.id}
                href={`/t/${timer.uid}/${timer.id}`}
                className="flex items-center gap-3 px-4 py-3 text-sm font-bold hover:bg-[#fff6d9]"
              >
                <span
                  className="rounded border border-[#151515] bg-[#eeefe9] px-2 py-0.5 text-xs"
                  style={{ fontFamily: 'var(--skin-font-mono)' }}
                >
                  {formatTimeMMSS(calculateTotalSeconds(timer.periods))}
                </span>
                <span className="flex-1 truncate">{timer.name}</span>
                <ChevronRight className="h-4 w-4" />
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-30">
        <div className="mx-auto flex max-w-xl justify-end px-4">
          <Link
            href="/timer/create"
            aria-label="Create Timer"
            className="pointer-events-auto grid h-14 w-14 place-items-center rounded-2xl border-[1.5px] border-[#151515] bg-[#f54e00] text-white shadow-[4px_4px_0_#151515]"
          >
            <Plus className="h-6 w-6" />
          </Link>
        </div>
      </div>
    </div>
  );
}

function SketchbookLogin(props: LoginViewProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#eeefe9] px-4 py-10 text-[#151515]">
      <div className={`${winBox} w-full max-w-sm`}>
        <WindowBar title="login.app" bg="#f7a501" />
        <div className="space-y-4 p-5">
          <h1 className="text-2xl font-extrabold">Sign in to HIIT Clock</h1>

          <button
            type="button"
            disabled={props.busy}
            onClick={props.onGoogleLogin}
            className={`${inkBtn} flex h-12 w-full items-center justify-center gap-2 text-sm`}
          >
            Continue with Google
          </button>

          <form
            onSubmit={e => {
              e.preventDefault();
              props.onMagicLinkSubmit();
            }}
            className="space-y-2.5 border-t border-dashed border-[#999] pt-4"
          >
            <label className="block text-xs font-bold">
              Email magic link
              <input
                type="email"
                required
                value={props.email}
                onChange={e => props.onEmailChange(e.target.value)}
                placeholder="you@example.com"
                className="mt-1 w-full rounded-[8px] border-[1.5px] border-[#151515] bg-[#eeefe9] px-3 py-2 text-sm outline-none"
              />
            </label>
            <button
              type="submit"
              disabled={props.busy}
              className="h-11 w-full cursor-pointer rounded-[8px] border-[1.5px] border-[#151515] bg-[#f54e00] text-sm font-extrabold text-white shadow-[2px_2px_0_#151515]"
            >
              Send Sign-In Link
            </button>
            <p className="text-xs text-[#555]">
              Used Facebook before? Enter your Facebook email above to keep your saved timers.
            </p>
          </form>

          {props.statusMessage && (
            <div className="rounded border-[1.5px] border-[#151515] bg-[#30a46c] px-3 py-2 text-xs font-bold text-white">
              {props.statusMessage}
            </div>
          )}
          {props.errorMessage && (
            <div className="rounded border-[1.5px] border-[#151515] bg-[#e8407a] px-3 py-2 text-xs font-bold text-white">
              {props.errorMessage}
            </div>
          )}

          <button
            type="button"
            disabled={props.busy}
            onClick={props.onGuestLogin}
            className={`${inkBtn} flex h-11 w-full items-center justify-center bg-[#fff6d9] text-sm`}
          >
            Continue as Guest
          </button>
        </div>
      </div>
    </div>
  );
}

function SketchbookDashboard(props: DashboardViewProps) {
  return (
    <div className="min-h-screen bg-[#eeefe9] text-[#151515]">
      <div className="mx-auto flex max-w-xl flex-col gap-4 px-4 pb-24 pt-4">
        <header className="flex items-center gap-2.5">
          <Link href="/" aria-label="Home" className={`${inkBtn} grid h-11 w-11 place-items-center`}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <h1 className="flex-1 text-2xl font-extrabold">Dashboard</h1>
          <Link href="/settings" aria-label="Settings" className={`${inkBtn} grid h-11 w-11 place-items-center rounded-full`}>
            <User className="h-4 w-4" />
          </Link>
        </header>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" />
          <input
            type="text"
            value={props.searchQuery}
            onChange={e => props.onSearchChange(e.target.value)}
            placeholder="Search timers..."
            className="w-full rounded-[8px] border-[1.5px] border-[#151515] bg-white py-2.5 pl-9 pr-9 text-sm shadow-[2px_2px_0_#151515] outline-none"
          />
          {props.searchQuery && (
            <button
              type="button"
              onClick={() => props.onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer p-1"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {props.userTimers.length > 0 && (
          <div className={winBox}>
            <WindowBar title="my_timers/" bg="#f7a501" right={`${props.userTimers.length}`} />
            <div className="divide-y divide-dashed divide-[#999]">
              {props.userTimers.map(timer => (
                <Link
                  key={`${timer.uid}-${timer.id}`}
                  href={`/t/${timer.uid}/${timer.id}`}
                  className="flex items-center gap-3 px-4 py-3 text-sm font-bold hover:bg-[#fff6d9]"
                >
                  <span style={{ fontFamily: 'var(--skin-font-mono)' }} className="text-xs">
                    {formatTimeMMSS(calculateTotalSeconds(timer.periods))}
                  </span>
                  <span className="flex-1 truncate">{timer.name}</span>
                  <ChevronRight className="h-4 w-4" />
                </Link>
              ))}
            </div>
          </div>
        )}

        <div className={winBox}>
          <WindowBar title="presets/" bg="#dfe3ff" right={`${props.presetTimers.length}`} />
          <div className="divide-y divide-dashed divide-[#999]">
            {props.presetTimers.map(timer => (
              <Link
                key={`${timer.uid}-${timer.id}`}
                href={`/t/${timer.uid}/${timer.id}`}
                className="flex items-center gap-3 px-4 py-3 text-sm font-bold hover:bg-[#fff6d9]"
              >
                <span style={{ fontFamily: 'var(--skin-font-mono)' }} className="text-xs">
                  {formatTimeMMSS(calculateTotalSeconds(timer.periods))}
                </span>
                <span className="flex-1 truncate">{timer.name}</span>
                <ChevronRight className="h-4 w-4" />
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-30">
        <div className="mx-auto flex max-w-xl justify-end px-4">
          <Link
            href="/timer/create"
            aria-label="Create Timer"
            className="pointer-events-auto grid h-14 w-14 place-items-center rounded-2xl border-[1.5px] border-[#151515] bg-[#f54e00] text-white shadow-[4px_4px_0_#151515]"
          >
            <Plus className="h-6 w-6" />
          </Link>
        </div>
      </div>
    </div>
  );
}

function SketchbookDetail(props: DetailViewProps) {
  return (
    <div className="min-h-screen bg-[#eeefe9] text-[#151515]">
      <div className="mx-auto flex max-w-xl flex-col gap-4 px-4 pb-24 pt-4">
        <header className="flex items-center gap-2.5">
          <Link href="/dashboard" aria-label="Back" className={`${inkBtn} grid h-11 w-11 place-items-center`}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-xl font-extrabold">{props.timer.name}</h1>
            <div className="text-[11px] text-[#555]" style={{ fontFamily: 'var(--skin-font-mono)' }}>
              {formatTimeMMSS(props.totalSeconds)} · {props.cycles.length} cycles
            </div>
          </div>
          <button type="button" onClick={props.onShare} aria-label="Share" className={`${inkBtn} grid h-11 w-11 place-items-center`}>
            <Share2 className="h-4 w-4" />
          </button>
        </header>

        {props.shareNotice && (
          <div className="rounded-[8px] border-[1.5px] border-[#151515] bg-[#30a46c] px-3 py-1.5 text-center text-xs font-bold text-white">
            {props.shareNotice}
          </div>
        )}

        <div className="flex gap-3">
          <Link
            href={props.playHref}
            className="flex h-12 flex-1 items-center justify-center gap-2 rounded-[10px] border-[1.5px] border-[#151515] bg-[#f54e00] text-sm font-extrabold text-white shadow-[3px_3px_0_#151515]"
          >
            <Play className="h-4 w-4 fill-current" /> Start Workout
          </Link>
          <Link href={props.editOrCloneHref} className={`${inkBtn} flex h-12 items-center gap-2 px-4 text-sm`}>
            {props.isOwned ? <Edit className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            <span>{props.isOwned ? 'Edit' : 'Clone'}</span>
          </Link>
        </div>

        <div className={winBox}>
          <WindowBar title="intervals.txt" bg="#dfe3ff" />
          <div className="divide-y divide-dashed divide-[#999]">
            {props.cycles.flatMap(c =>
              c.periods.map(p => (
                <div key={p.id} className="flex items-center gap-3 px-3.5 py-2.5">
                  <span
                    className="grid h-7 w-7 shrink-0 place-items-center rounded-[6px] border-[1.5px] border-[#151515] text-xs font-extrabold text-white"
                    style={{
                      backgroundColor:
                        p.type === 'rest'
                          ? '#b9bbb3'
                          : getCycleColorVar(c.colorIndex, c.isPrepare),
                      color: p.type === 'rest' ? '#151515' : '#ffffff',
                    }}
                  >
                    {c.index}
                  </span>
                  <span className="flex-1 truncate text-sm font-bold">{p.name}</span>
                  <span className="text-xs" style={{ fontFamily: 'var(--skin-font-mono)' }}>
                    {formatTimeMMSS(p.totalSeconds)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function SketchbookPlayer({ timer, engine, backHref, onShare, shareNotice }: PlayerViewProps) {
  const { cycles, snapshot, upcoming, playState, readoutMode, isFlashing } = engine;
  const activePeriod = snapshot.period;
  const activeImage = activePeriod?.file?.downloadURL || timer.file?.downloadURL;

  return (
    <div
      className="flex h-dvh w-screen flex-col bg-[#eeefe9] p-3.5 text-[#151515] select-none"
      style={isFlashing ? { backgroundColor: '#f7a501' } : undefined}
    >
      <div className="mx-auto flex h-full w-full max-w-2xl flex-col gap-3">
        <header className="flex items-center gap-2">
          <Link href={backHref} aria-label="Back" className={`${inkBtn} grid h-11 w-11 place-items-center`}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0 flex-1">
            <div className="truncate text-lg leading-tight font-extrabold">{timer.name}</div>
            <div className="text-[11px] text-[#555]" style={{ fontFamily: 'var(--skin-font-mono)' }}>
              cycle {snapshot.cycleIndex + 1} of {cycles.length} ·{' '}
              {formatTimeMMSS(snapshot.secondsElapsed)} / {formatTimeMMSS(snapshot.totalSeconds)}
            </div>
          </div>
          <button
            type="button"
            onClick={() => engine.setMediaSessionEnabled(!engine.mediaSessionEnabled)}
            aria-label="Media session"
            className={`${inkBtn} grid h-11 w-11 place-items-center ${
              engine.mediaSessionEnabled ? '!bg-[#30a46c] text-white' : ''
            }`}
          >
            <Headphones className="h-4 w-4" />
          </button>
          <button type="button" onClick={onShare} aria-label="Share" className={`${inkBtn} grid h-11 w-11 place-items-center`}>
            <Share2 className="h-4 w-4" />
          </button>
        </header>

        {shareNotice && (
          <div className="rounded-[8px] border-[1.5px] border-[#151515] bg-[#30a46c] py-1 text-center text-xs font-bold text-white">
            {shareNotice}
          </div>
        )}

        {/* Segmented progress bar */}
        <div className="flex h-4 gap-0.5 rounded-[6px] border-[1.5px] border-[#151515] bg-white p-0.5">
          {cycles.map(c => (
            <div
              key={c.index}
              className="flex-1 rounded-[2px]"
              style={{
                backgroundColor: getCycleColorVar(c.colorIndex, c.isPrepare),
                opacity:
                  c.index < snapshot.cycleIndex
                    ? 1
                    : c.index === snapshot.cycleIndex
                      ? 0.9
                      : 0.28,
              }}
            />
          ))}
        </div>

        {/* Main countdown window */}
        <div className={winBox}>
          <WindowBar title="countdown.timer" bg="#f7a501" right="tap to switch ↻" />
          <button
            type="button"
            onClick={engine.cycleReadoutMode}
            className="relative flex w-full cursor-pointer flex-col items-start gap-1.5 p-4 text-left"
          >
            <span className="-rotate-2 rounded-full border-[1.5px] border-[#151515] bg-[#f54e00] px-3 py-0.5 text-xs font-extrabold text-white">
              {snapshot.isComplete ? 'DONE!' : activePeriod?.type.toUpperCase() || 'READY'}
            </span>

            {readoutMode === 'IMAGE' ? (
              activeImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={activeImage} alt={activePeriod?.name || timer.name} className="max-h-36 rounded object-contain" />
              ) : (
                <p className="py-6 text-sm font-bold text-[#666]">No image for this period.</p>
              )
            ) : readoutMode === 'DESCRIPTION' ? (
              <p className="py-4 text-sm leading-relaxed">
                {timer.description?.trim() || 'No notes for this timer.'}
              </p>
            ) : (
              <>
                <span className="text-7xl leading-none font-extrabold tracking-tight sm:text-8xl">
                  {readoutMode === 'PERIOD'
                    ? formatTimeMMSS(snapshot.periodSecondsElapsed, true)
                    : readoutMode === 'CYCLE'
                      ? formatTimeMMSS(snapshot.cycleSecondsElapsed, true)
                      : readoutMode === 'TIME'
                        ? formatTimeMMSS(snapshot.secondsElapsed, true)
                        : formatTimeMMSS(snapshot.periodSecondsRemaining, true)}
                </span>
                <span className="max-w-[78%] text-3xl leading-tight font-extrabold tracking-tight sm:text-5xl">
                  {snapshot.isComplete ? 'Workout Complete!' : activePeriod?.name || 'Ready'}
                </span>
              </>
            )}

            <div className="h-3 w-2/3 overflow-hidden rounded-full border-[1.5px] border-[#151515] bg-[#eeefe9]">
              <div
                className="h-full border-r-[1.5px] border-[#151515] bg-[#1d4aff]"
                style={{ width: `${snapshot.periodProgress * 100}%` }}
              />
            </div>

            <div className="pointer-events-none absolute bottom-1 right-1 opacity-90">
              <StopwatchMascot />
            </div>
          </button>

          <div
            className="grid grid-cols-6 border-t-[1.5px] border-[#151515] text-center text-[10px] font-bold"
            style={{ fontFamily: 'var(--skin-font-mono)' }}
          >
            {READOUT_MODES.map((m, idx) => (
              <button
                key={m}
                type="button"
                onClick={() => engine.setReadoutMode(m)}
                className={`cursor-pointer py-1.5 ${idx > 0 ? 'border-l-[1.5px] border-[#151515]' : ''} ${
                  readoutMode === m ? 'bg-[#151515] text-white' : 'bg-white text-[#151515]'
                }`}
              >
                {m === 'COUNTDOWN' ? 'COUNT' : m === 'DESCRIPTION' ? 'NOTE' : m === 'IMAGE' ? 'PIC' : m}
              </button>
            ))}
          </div>
        </div>

        {/* Up next window */}
        <div className={winBox}>
          <WindowBar title="up_next.txt" bg="#dfe3ff" />
          <div className="divide-y divide-dashed divide-[#999]">
            {upcoming.slice(0, 2).map(p => (
              <div key={`${p.periodIndex}-${p.id}`} className="flex items-center gap-2.5 px-3 py-2">
                <span
                  className="grid h-6 w-6 place-items-center rounded-[6px] border-[1.5px] border-[#151515] text-xs font-extrabold"
                  style={{
                    backgroundColor:
                      p.type === 'rest'
                        ? '#b9bbb3'
                        : getCycleColorVar(cycles[p.cycleIndex]?.colorIndex ?? 0, false),
                    color: p.type === 'rest' ? '#151515' : '#ffffff',
                  }}
                >
                  {p.cycleIndex}
                </span>
                <span className="flex-1 truncate text-sm font-bold">{p.name}</span>
                <span className="text-xs" style={{ fontFamily: 'var(--skin-font-mono)' }}>
                  {formatTimeMMSS(p.totalSeconds, true)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Transport */}
        <div className="mt-auto flex items-center justify-center gap-2 pb-1 sm:gap-3">
          <button
            type="button"
            onClick={engine.prevPeriod}
            aria-label="Previous period"
            className="grid h-12 w-12 cursor-pointer place-items-center rounded-[14px] border-[1.5px] border-[#151515] bg-white shadow-[3px_3px_0_#151515]"
          >
            <SkipBack className="h-4 w-4 fill-current sm:h-5 sm:w-5" />
          </button>
          <button
            type="button"
            onClick={engine.skipBackward}
            aria-label="Back 10 seconds"
            className="flex h-12 w-12 cursor-pointer flex-col items-center justify-center rounded-[14px] border-[1.5px] border-[#151515] bg-white shadow-[3px_3px_0_#151515]"
          >
            <RotateCcw className="h-4 w-4" />
            <span className="text-[9px] font-extrabold leading-none">-10s</span>
          </button>
          <button
            type="button"
            onClick={engine.togglePlay}
            onDoubleClick={engine.reset}
            aria-label={playState === 'playing' ? 'Pause' : 'Play'}
            className="flex h-14 w-28 cursor-pointer items-center justify-center gap-1.5 rounded-[18px] border-[1.5px] border-[#151515] bg-[#f54e00] text-sm font-extrabold text-white shadow-[5px_5px_0_#151515] sm:h-16 sm:w-32 sm:text-base"
          >
            {playState === 'playing' ? (
              <>
                <Pause className="h-5 w-5 fill-current" /> Pause
              </>
            ) : (
              <>
                <Play className="h-5 w-5 fill-current" /> Play
              </>
            )}
          </button>
          <button
            type="button"
            onClick={engine.skipForward}
            aria-label="Forward 10 seconds"
            className="flex h-12 w-12 cursor-pointer flex-col items-center justify-center rounded-[14px] border-[1.5px] border-[#151515] bg-white shadow-[3px_3px_0_#151515]"
          >
            <RotateCw className="h-4 w-4" />
            <span className="text-[9px] font-extrabold leading-none">+10s</span>
          </button>
          <button
            type="button"
            onClick={engine.nextPeriod}
            aria-label="Next period"
            className="grid h-12 w-12 cursor-pointer place-items-center rounded-[14px] border-[1.5px] border-[#151515] bg-white shadow-[3px_3px_0_#151515]"
          >
            <SkipForward className="h-4 w-4 fill-current sm:h-5 sm:w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}

function SketchbookBuilder(props: BuilderViewProps) {
  const coverSrc = props.coverFile?.dataUrl || props.coverFile?.downloadURL;

  return (
    <div className="min-h-screen bg-[#eeefe9] text-[#151515]">
      <div className="mx-auto flex max-w-xl flex-col gap-4 px-4 pb-24 pt-4">
        <header className="flex items-center gap-2.5">
          <Link href={props.backHref} aria-label="Back" className={`${inkBtn} grid h-11 w-11 place-items-center`}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <h1 className="flex-1 text-2xl font-extrabold">
            {props.mode === 'edit' ? 'Edit Timer' : 'Create Timer'}
          </h1>
        </header>

        <div className={winBox}>
          <WindowBar title="metadata.json" bg="#f7a501" />
          <div className="space-y-3 p-4">
            <input
              type="text"
              value={props.name}
              onChange={e => props.onNameChange(e.target.value)}
              placeholder="Workout name..."
              className="w-full rounded-[8px] border-[1.5px] border-[#151515] bg-[#eeefe9] px-3 py-2 text-sm font-bold outline-none"
            />
            <textarea
              value={props.description}
              onChange={e => props.onDescriptionChange(e.target.value)}
              placeholder="Notes or description..."
              rows={2}
              className="w-full rounded-[8px] border-[1.5px] border-[#151515] bg-[#eeefe9] px-3 py-2 text-sm outline-none"
            />
            <div className="flex items-center justify-between gap-2">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-bold">
                <input
                  type="checkbox"
                  checked={props.isSearchable}
                  onChange={e => props.onSearchableChange(e.target.checked)}
                />
                <span>Publicly searchable</span>
              </label>
              {!props.isGuest && (
                <label className={`${inkBtn} inline-flex items-center gap-1.5 px-3 py-1.5 text-xs`}>
                  <Upload className="h-3.5 w-3.5" />
                  <span>{coverSrc ? 'Change cover' : 'Cover image'}</span>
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
                <img src={coverSrc} alt="Cover" className="h-14 w-14 rounded border border-[#151515] object-cover" />
                <button type="button" onClick={props.onCoverRemove} className="cursor-pointer text-xs font-bold underline">
                  Remove
                </button>
              </div>
            )}
          </div>
        </div>

        <div className={winBox}>
          <WindowBar title="periods.list" bg="#dfe3ff" right={`${props.periods.length} items`} />
          <div className="divide-y divide-dashed divide-[#999]">
            {props.periods.map((period, idx) => (
              <div key={period.id} className="flex items-center gap-2 px-3 py-2.5">
                {props.isMultiSelect && (
                  <input
                    type="checkbox"
                    checked={props.selectedIds.has(period.id)}
                    onChange={() => props.onToggleSelectId(period.id)}
                  />
                )}
                <button
                  type="button"
                  onClick={() =>
                    props.isMultiSelect ? props.onToggleSelectId(period.id) : props.onEditPeriod(period)
                  }
                  className="flex flex-1 cursor-pointer items-center gap-2.5 text-left"
                >
                  <span
                    className="rounded border border-[#151515] px-2 py-0.5 text-xs font-bold"
                    style={{
                      backgroundColor:
                        period.type === 'prepare'
                          ? '#f7a501'
                          : period.type === 'work'
                            ? '#1d4aff'
                            : '#eeefe9',
                      color: period.type === 'work' ? '#fff' : '#151515',
                      fontFamily: 'var(--skin-font-mono)',
                    }}
                  >
                    {formatTimeMMSS(period.totalSeconds)}
                  </span>
                  <span className="flex-1 truncate text-sm font-bold">{period.name}</span>
                </button>
                <button
                  type="button"
                  onClick={() => props.onAddPeriodAfter(idx)}
                  aria-label="Add period below"
                  className={`${inkBtn} grid h-8 w-8 place-items-center`}
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {props.isMultiSelect && (
          <div className={`${winBox} flex flex-wrap justify-between gap-2 bg-[#fff6d9] p-2.5 text-xs font-bold`}>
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
            <button type="button" onClick={props.onDeleteSelected} className="flex cursor-pointer items-center gap-1 text-[#e8407a]">
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </button>
          </div>
        )}

        <div className="grid grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={props.onDeleteClick}
            className={`${inkBtn} h-11 text-xs ${props.confirmDelete ? '!bg-[#e8407a] text-white' : ''}`}
          >
            {props.confirmDelete ? 'Confirm' : 'Delete'}
          </button>
          <button
            type="button"
            onClick={props.onToggleMultiSelect}
            className={`${inkBtn} flex h-11 items-center justify-center gap-1 text-xs`}
          >
            <ListChecks className="h-4 w-4" /> Toggle
          </button>
          <button
            type="button"
            disabled={Boolean(props.formError) || props.isSaving || !props.isDirty}
            onClick={props.onSave}
            className="h-11 cursor-pointer rounded-[8px] border-[1.5px] border-[#151515] bg-[#f54e00] text-xs font-extrabold text-white shadow-[2px_2px_0_#151515] disabled:opacity-40"
          >
            {props.isSaving ? 'Saving…' : 'Save'}
          </button>
        </div>

        {props.formError && (
          <div className="rounded-[8px] border-[1.5px] border-[#151515] bg-[#fff6d9] px-3 py-2 text-center text-xs font-bold text-[#e8407a]">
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

function SketchbookSettings(props: SettingsViewProps) {
  const { openSkinPicker } = useSkin();
  return (
    <div className="min-h-screen bg-[#eeefe9] text-[#151515]">
      <div className="mx-auto flex max-w-xl flex-col gap-4 px-4 py-4">
        <header className="flex items-center gap-2.5">
          <Link href="/dashboard" aria-label="Back" className={`${inkBtn} grid h-11 w-11 place-items-center`}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <h1 className="flex-1 text-2xl font-extrabold">Settings</h1>
        </header>

        <div className="-rotate-[0.5deg] rounded-[10px] border-[1.5px] border-[#151515] bg-[#fff6d9] p-3.5">
          {props.isGuest ? (
            <div className="space-y-2.5">
              <p className="text-sm">
                <b>You&apos;re a guest.</b> Link your guest session to save timers across devices.
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button type="button" onClick={props.onLinkGoogle} className={`${inkBtn} h-11 text-sm`}>
                  Google
                </button>
                <button type="button" onClick={props.onGoToLogin} className={`${inkBtn} h-11 text-sm`}>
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
                placeholder="Username"
                className="w-full rounded-[8px] border-[1.5px] border-[#151515] bg-white px-3 py-2 text-sm font-bold outline-none"
              />
              <button type="button" onClick={props.onSignOut} className="cursor-pointer text-xs font-bold underline">
                Sign out
              </button>
            </div>
          )}
        </div>

        <div className={winBox}>
          <WindowBar title="alerts.cfg" bg="#f7a501" />
          <div className="divide-y divide-dashed divide-[#999]">
            <button
              type="button"
              role="switch"
              aria-checked={props.settings.soundAlertsEnabled}
              onClick={() => props.onToggleSound(!props.settings.soundAlertsEnabled)}
              className="flex w-full cursor-pointer items-center justify-between px-4 py-3 text-left text-sm font-bold"
            >
              <span>Sound alerts</span>
              <span
                className={`rounded-full border-[1.5px] border-[#151515] px-2.5 py-0.5 text-xs ${
                  props.settings.soundAlertsEnabled ? 'bg-[#30a46c] text-white' : 'bg-[#eeefe9]'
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
              className="flex w-full cursor-pointer items-center justify-between px-4 py-3 text-left text-sm font-bold"
            >
              <span>Flash alerts</span>
              <span
                className={`rounded-full border-[1.5px] border-[#151515] px-2.5 py-0.5 text-xs ${
                  props.settings.flashAlertsEnabled ? 'bg-[#30a46c] text-white' : 'bg-[#eeefe9]'
                }`}
              >
                {props.settings.flashAlertsEnabled ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>
        </div>

        <div className={winBox}>
          <WindowBar title="sounds/" bg="#dfe3ff" right="tap to preview ♪" />
          <div className="divide-y divide-dashed divide-[#999]">
            {SOUNDS.map(s => {
              const active = props.settings.soundIndex === s.index;
              return (
                <button
                  key={s.name}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => props.onSelectSound(s.index)}
                  className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left text-sm font-bold"
                >
                  <span className="grid h-5 w-5 place-items-center rounded-full border-[1.5px] border-[#151515]">
                    {active && <span className="h-2.5 w-2.5 rounded-full bg-[#f54e00]" />}
                  </span>
                  <span>{s.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className={winBox}>
          <WindowBar title="appearance.theme" bg="#9b5cff" />
          <div className="p-3">
            <SkinPickerGallery
              selectedSkin={props.skin}
              onSelectSkin={props.onSelectSkin}
              onOpenFullScreen={openSkinPicker}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function SketchbookSupport({ faqs }: SupportViewProps) {
  return (
    <div className="min-h-screen bg-[#eeefe9] text-[#151515]">
      <div className="mx-auto max-w-xl space-y-4 px-4 py-4">
        <header className="flex items-center gap-2.5">
          <Link href="/dashboard" aria-label="Back" className={`${inkBtn} grid h-11 w-11 place-items-center`}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <h1 className="text-2xl font-extrabold">Support &amp; FAQ</h1>
        </header>
        {faqs.map(faq => (
          <div key={faq.question} className={winBox}>
            <WindowBar title="faq.md" bg="#dfe3ff" />
            <div className="space-y-1.5 p-4">
              <h2 className="text-base font-extrabold">{faq.question}</h2>
              <p className="text-sm text-[#555]">{faq.answer}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export const sketchbookSkin: SkinBundle = {
  id: 'sketchbook',
  Landing: SketchbookLanding,
  Browse: SketchbookBrowse,
  Login: SketchbookLogin,
  Dashboard: SketchbookDashboard,
  Detail: SketchbookDetail,
  Player: SketchbookPlayer,
  Builder: SketchbookBuilder,
  Settings: SketchbookSettings,
  Support: SketchbookSupport,
};
