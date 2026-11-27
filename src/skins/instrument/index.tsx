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

const keycap =
  'bg-[#f3f3f0] text-[#2a2a28] rounded-[6px] shadow-[0_2px_0_#a9a9a4] active:translate-y-[1px] active:shadow-none transition cursor-pointer';
const screen = 'bg-[#121212] text-[#efefe9] rounded-[10px] shadow-[inset_0_0_0_3px_#2a2a28]';

function SpeakerGrille() {
  return (
    <div
      aria-hidden="true"
      className="h-7 w-36"
      style={{
        backgroundImage: 'radial-gradient(#8f8f8a 1.4px, transparent 1.6px)',
        backgroundSize: '8px 8px',
      }}
    />
  );
}

function InstrumentLanding({ categories, isSignedIn }: LandingViewProps) {
  const { skin, setSkin, openSkinPicker } = useSkin();
  const { syncSkinToProfile } = useAuth();

  return (
    <div className="min-h-screen bg-[#d7d7d3] font-mono text-[#2a2a28]">
      <div className="mx-auto flex max-w-xl flex-col gap-5 px-5 py-5">
        <div className="flex items-center justify-between text-[10px] tracking-wider text-[#4a4a47] uppercase">
          <span>hiit clock</span>
          <span>hc–20 interval unit</span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full bg-[#ff4f00] shadow-[0_0_6px_#ff4f00]" />
            ready
          </span>
        </div>

        <div className="flex items-center justify-between gap-2.5">
          <Link
            href={isSignedIn ? '/dashboard' : '/login'}
            className={`${keycap} flex h-11 flex-1 items-center justify-center gap-2 text-xs font-semibold`}
          >
            <User className="h-4 w-4" />
            <span>{isSignedIn ? 'dashboard' : 'login'}</span>
          </Link>
          <SkinBannerButton label="skin" />
        </div>

        <div className={`${screen} space-y-4 p-6 text-center`}>
          <div className="flex justify-between text-[10px] text-[#9a9a94]">
            <span>model hc-20</span>
            <span>interval timer · 0 ads</span>
          </div>
          <h1
            className="text-5xl font-black tracking-tight text-[#ff4f00] sm:text-6xl"
            style={{ fontFamily: 'var(--skin-font-display)' }}
          >
            HIIT CLOCK
          </h1>
          <p className="text-xs text-[#9a9a94]">
            Precision interval clock for Tabata, Kettlebell, CrossFit, and custom strength blocks.
          </p>
        </div>

        <Link
          href="/timer/create"
          className="flex h-12 items-center justify-center gap-2 rounded-[6px] bg-[#ff4f00] text-xs font-semibold tracking-wider text-[#121212] uppercase shadow-[0_3px_0_#b33700]"
        >
          <Plus className="h-4 w-4" />
          <span>create new timer</span>
        </Link>

        <div className="space-y-2">
          <div className="flex justify-between text-[10px] tracking-wider text-[#4a4a47] uppercase">
            <span>public index</span>
            <span>free-text search</span>
          </div>
          <PublicWorkoutSearch />
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-[10px] tracking-wider text-[#4a4a47] uppercase">
            <span>chassis / skin</span>
            <span>4 visual themes</span>
          </div>
          <SkinPickerGallery
            selectedSkin={skin}
            onSelectSkin={next => {
              setSkin(next);
              void syncSkinToProfile(next);
            }}
            onOpenFullScreen={openSkinPicker}
          />
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-[10px] tracking-wider text-[#4a4a47] uppercase">
            <span>preset banks</span>
            <span>8 categories</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {categories.map(cat => (
              <Link
                key={cat.slug}
                href={`/browse/${cat.slug}`}
                className={`${keycap} flex items-center justify-between px-3.5 py-3 text-xs font-semibold`}
              >
                <span className="flex items-center gap-2">
                  <span>{cat.emoji}</span>
                  <span>{cat.name.toLowerCase()}</span>
                </span>
                <ChevronRight className="h-4 w-4 text-[#4a4a47]" />
              </Link>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between pt-4">
          <SpeakerGrille />
          <div className="flex gap-4 text-[11px] text-[#4a4a47]">
            <Link href="/dashboard" className="underline">
              dashboard
            </Link>
            <Link href="/support" className="underline">
              manual
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function InstrumentBrowse({ category, timers, searchQuery, onSearchChange }: BrowseViewProps) {
  return (
    <div className="min-h-screen bg-[#d7d7d3] font-mono text-[#2a2a28]">
      <div className="mx-auto flex max-w-xl flex-col gap-4 px-5 pb-24 pt-5">
        <div className="flex justify-between text-[10px] text-[#4a4a47]">
          <span>hiit clock</span>
          <span>bank / {category.slug}</span>
        </div>
        <div className="flex gap-2.5">
          <Link href="/" aria-label="Back" className={`${keycap} flex h-11 w-12 items-center justify-center`}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className={`${screen} flex flex-1 items-center justify-center px-3`}>
            <h1
              className="truncate text-2xl font-black uppercase"
              style={{ fontFamily: 'var(--skin-font-display)' }}
            >
              {category.name}
            </h1>
          </div>
          <Link href="/settings" aria-label="Settings" className={`${keycap} flex h-11 w-12 items-center justify-center`}>
            <User className="h-4 w-4" />
          </Link>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4a4a47]" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => onSearchChange(e.target.value)}
            placeholder="filter bank..."
            className="w-full rounded-[6px] bg-[#f3f3f0] py-2.5 pl-9 pr-9 text-xs text-[#2a2a28] shadow-[inset_0_1px_2px_rgba(0,0,0,0.15)] outline-none"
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

        <div className="space-y-2">
          {timers.map(timer => (
            <Link
              key={timer.id}
              href={`/t/${timer.uid}/${timer.id}`}
              className={`${keycap} flex items-center gap-3 px-3.5 py-3 text-xs`}
            >
              <span className="rounded bg-[#121212] px-2 py-0.5 font-semibold text-[#ff4f00]">
                {formatTimeMMSS(calculateTotalSeconds(timer.periods))}
              </span>
              <span className="flex-1 truncate font-semibold">{timer.name}</span>
              <ChevronRight className="h-4 w-4 text-[#4a4a47]" />
            </Link>
          ))}
        </div>
      </div>

      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-30">
        <div className="mx-auto flex max-w-xl justify-end px-5">
          <Link
            href="/timer/create"
            aria-label="Create Timer"
            className="pointer-events-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#ff4f00] text-[#121212] shadow-[0_4px_0_#b33700]"
          >
            <Plus className="h-6 w-6" />
          </Link>
        </div>
      </div>
    </div>
  );
}

function InstrumentLogin(props: LoginViewProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#d7d7d3] px-5 py-10 font-mono text-[#2a2a28]">
      <div className="w-full max-w-sm space-y-4">
        <div className={`${screen} p-5 text-center`}>
          <Link
            href="/"
            className="text-3xl font-black text-[#ff4f00]"
            style={{ fontFamily: 'var(--skin-font-display)' }}
          >
            AUTH / UNIT
          </Link>
          <p className="mt-1 text-[11px] text-[#9a9a94]">sync timers &amp; images to cloud</p>
        </div>

        <button
          type="button"
          disabled={props.busy}
          onClick={props.onGoogleLogin}
          className={`${keycap} flex h-12 w-full items-center justify-center gap-2 text-xs font-semibold`}
        >
          <span className="grid h-5 w-5 place-items-center rounded-full bg-[#2a2a28] text-[10px] text-[#f3f3f0]">
            G
          </span>
          <span>continue with google</span>
        </button>

        <form
          onSubmit={e => {
            e.preventDefault();
            props.onMagicLinkSubmit();
          }}
          className="space-y-2.5 rounded-[8px] bg-[#e7e7e3] p-4"
        >
          <div className="text-[10px] text-[#4a4a47] uppercase">email magic link</div>
          <input
            type="email"
            required
            value={props.email}
            onChange={e => props.onEmailChange(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-[6px] bg-[#f3f3f0] px-3 py-2.5 text-xs outline-none"
          />
          <button
            type="submit"
            disabled={props.busy}
            className="h-11 w-full cursor-pointer rounded-[6px] bg-[#2a2a28] text-xs font-semibold text-[#efefe9] shadow-[0_2px_0_#0d0d0c]"
          >
            send sign-in link
          </button>
          <p className="text-[10px] leading-relaxed text-[#4a4a47]">
            Used Facebook before? Enter your Facebook email to reconnect your saved timers.
          </p>
        </form>

        {props.statusMessage && (
          <div className="rounded bg-[#2fae66] px-3 py-2 text-xs text-white">
            {props.statusMessage}
          </div>
        )}
        {props.errorMessage && (
          <div className="rounded bg-[#ff4f00] px-3 py-2 text-xs text-[#121212]">
            {props.errorMessage}
          </div>
        )}

        <button
          type="button"
          disabled={props.busy}
          onClick={props.onGuestLogin}
          className={`${keycap} flex h-11 w-full items-center justify-center text-xs font-semibold`}
        >
          guest mode (local only)
        </button>
      </div>
    </div>
  );
}

function InstrumentDashboard(props: DashboardViewProps) {
  return (
    <div className="min-h-screen bg-[#d7d7d3] font-mono text-[#2a2a28]">
      <div className="mx-auto flex max-w-xl flex-col gap-4 px-5 pb-24 pt-5">
        <div className="flex justify-between text-[10px] text-[#4a4a47]">
          <span>hiit clock</span>
          <span>memory / {props.isGuest ? 'local' : 'cloud'}</span>
        </div>
        <div className="flex gap-2.5">
          <Link href="/" aria-label="Home" className={`${keycap} flex h-11 w-12 items-center justify-center`}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className={`${screen} flex flex-1 items-center justify-center`}>
            <h1 className="text-2xl font-black" style={{ fontFamily: 'var(--skin-font-display)' }}>
              DASHBOARD
            </h1>
          </div>
          <Link href="/settings" aria-label="Settings" className={`${keycap} flex h-11 w-12 items-center justify-center`}>
            <User className="h-4 w-4" />
          </Link>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4a4a47]" />
          <input
            type="text"
            value={props.searchQuery}
            onChange={e => props.onSearchChange(e.target.value)}
            placeholder="search timers..."
            className="w-full rounded-[6px] bg-[#f3f3f0] py-2.5 pl-9 pr-9 text-xs outline-none"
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
          <div className="space-y-2">
            <div className="text-[10px] text-[#4a4a47] uppercase">saved patches</div>
            {props.userTimers.map(timer => (
              <Link
                key={`${timer.uid}-${timer.id}`}
                href={`/t/${timer.uid}/${timer.id}`}
                className={`${keycap} flex items-center gap-3 px-3.5 py-3 text-xs`}
              >
                <span className="rounded bg-[#121212] px-2 py-0.5 text-[#ff4f00]">
                  {formatTimeMMSS(calculateTotalSeconds(timer.periods))}
                </span>
                <span className="flex-1 truncate font-semibold">{timer.name}</span>
                <ChevronRight className="h-4 w-4 text-[#4a4a47]" />
              </Link>
            ))}
          </div>
        )}

        <div className="space-y-2">
          <div className="text-[10px] text-[#4a4a47] uppercase">factory presets</div>
          {props.presetTimers.map(timer => (
            <Link
              key={`${timer.uid}-${timer.id}`}
              href={`/t/${timer.uid}/${timer.id}`}
              className={`${keycap} flex items-center gap-3 px-3.5 py-3 text-xs`}
            >
              <span className="rounded bg-[#2a2a28] px-2 py-0.5 text-[#efefe9]">
                {formatTimeMMSS(calculateTotalSeconds(timer.periods))}
              </span>
              <span className="flex-1 truncate font-semibold">{timer.name}</span>
              <ChevronRight className="h-4 w-4 text-[#4a4a47]" />
            </Link>
          ))}
        </div>
      </div>

      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-30">
        <div className="mx-auto flex max-w-xl justify-end px-5">
          <Link
            href="/timer/create"
            aria-label="Create Timer"
            className="pointer-events-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#ff4f00] text-[#121212] shadow-[0_4px_0_#b33700]"
          >
            <Plus className="h-6 w-6" />
          </Link>
        </div>
      </div>
    </div>
  );
}

function InstrumentDetail(props: DetailViewProps) {
  return (
    <div className="min-h-screen bg-[#d7d7d3] font-mono text-[#2a2a28]">
      <div className="mx-auto flex max-w-xl flex-col gap-4 px-5 pb-24 pt-5">
        <div className="flex gap-2.5">
          <Link href="/dashboard" aria-label="Back" className={`${keycap} flex h-11 w-12 items-center justify-center`}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className={`${screen} flex flex-1 flex-col items-center justify-center px-3 py-2`}>
            <h1
              className="truncate text-xl font-black uppercase"
              style={{ fontFamily: 'var(--skin-font-display)' }}
            >
              {props.timer.name}
            </h1>
            <span className="text-[10px] text-[#9a9a94]">
              {formatTimeMMSS(props.totalSeconds)} · {props.cycles.length} cycles
            </span>
          </div>
          <button
            type="button"
            onClick={props.onShare}
            aria-label="Share"
            className={`${keycap} flex h-11 w-12 items-center justify-center`}
          >
            <Share2 className="h-4 w-4" />
          </button>
        </div>

        {props.shareNotice && (
          <div className="rounded bg-[#2fae66] px-3 py-1.5 text-center text-xs text-white">
            {props.shareNotice}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <Link
            href={props.playHref}
            className="flex h-12 items-center justify-center gap-2 rounded-[6px] bg-[#ff4f00] text-xs font-semibold text-[#121212] uppercase shadow-[0_3px_0_#b33700]"
          >
            <Play className="h-4 w-4 fill-current" /> start unit
          </Link>
          <Link
            href={props.editOrCloneHref}
            className={`${keycap} flex h-12 items-center justify-center gap-2 text-xs font-semibold uppercase`}
          >
            {props.isOwned ? <Edit className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            <span>{props.isOwned ? 'edit' : 'clone'}</span>
          </Link>
        </div>

        {props.timer.description && (
          <p className="rounded-[8px] bg-[#e7e7e3] p-3 text-xs leading-relaxed">
            {props.timer.description}
          </p>
        )}

        <div className="space-y-1.5">
          {props.cycles.map(c => (
            <div key={c.index} className="space-y-1">
              {c.periods.map(p => (
                <div
                  key={p.id}
                  className="flex items-center gap-2.5 rounded-[6px] bg-[#e7e7e3] px-3 py-2 text-xs"
                >
                  <span
                    className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-[10px] font-semibold text-white"
                    style={{
                      backgroundColor:
                        p.type === 'rest'
                          ? '#6b6b66'
                          : getCycleColorVar(c.colorIndex, c.isPrepare),
                    }}
                  >
                    {String(c.index).padStart(2, '0')}
                  </span>
                  <span className="flex-1 truncate">{p.name}</span>
                  <span className="text-[#4a4a47]">{formatTimeMMSS(p.totalSeconds)}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function InstrumentPlayer({ timer, engine, backHref, onShare, shareNotice }: PlayerViewProps) {
  const { cycles, snapshot, upcoming, playState, readoutMode, isFlashing } = engine;
  const activePeriod = snapshot.period;
  const activeImage = activePeriod?.file?.downloadURL || timer.file?.downloadURL;

  return (
    <div
      className="flex h-dvh w-screen flex-col justify-between bg-[#d7d7d3] p-4 font-mono text-[#2a2a28] select-none"
      style={isFlashing ? { backgroundColor: '#ff4f00' } : undefined}
    >
      <div className="mx-auto flex h-full w-full max-w-2xl flex-col gap-3">
        <div className="flex items-center justify-between text-[10px] tracking-wider text-[#4a4a47]">
          <span>hiit clock</span>
          <span>hc–20 interval unit</span>
          <span className="flex items-center gap-1.5">
            <span
              className={`inline-block h-2 w-2 rounded-full ${
                playState === 'playing' ? 'bg-[#ff4f00] shadow-[0_0_6px_#ff4f00]' : 'bg-[#8f8f8a]'
              }`}
            />
            {playState === 'playing' ? 'run' : playState}
          </span>
        </div>

        {/* Hardware top keycaps */}
        <div className="grid grid-cols-4 gap-2.5">
          <div className="flex flex-col items-center gap-1">
            <Link href={backHref} aria-label="Back" className={`${keycap} flex h-11 w-full items-center justify-center`}>
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <span className="text-[10px] text-[#4a4a47]">back</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={engine.cycleReadoutMode}
              aria-label="Change readout mode"
              className={`${keycap} flex h-11 w-full items-center justify-center text-xs font-semibold`}
            >
              M
            </button>
            <span className="text-[10px] text-[#4a4a47]">mode</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={() => engine.setMediaSessionEnabled(!engine.mediaSessionEnabled)}
              aria-label="Media session"
              className={`${keycap} flex h-11 w-full items-center justify-center ${
                engine.mediaSessionEnabled ? 'text-[#ff4f00]' : ''
              }`}
            >
              <Headphones className="h-4 w-4" />
            </button>
            <span className="text-[10px] text-[#4a4a47]">bt/lock</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={onShare}
              aria-label="Share"
              className={`${keycap} flex h-11 w-full items-center justify-center`}
            >
              <Share2 className="h-4 w-4" />
            </button>
            <span className="text-[10px] text-[#4a4a47]">share</span>
          </div>
        </div>

        {shareNotice && (
          <div className="rounded bg-[#2fae66] py-1 text-center text-[11px] text-white">
            {shareNotice}
          </div>
        )}

        {/* Recessed OLED Screen */}
        <div className={`${screen} flex flex-col gap-2.5 p-3.5`}>
          <div className="flex justify-between text-[10px] text-[#9a9a94]">
            <span className="truncate">{timer.name.toLowerCase()}</span>
            <span>
              cyc {String(snapshot.cycleIndex + 1).padStart(2, '0')}/{String(cycles.length).padStart(2, '0')} ·{' '}
              {formatTimeMMSS(snapshot.secondsElapsed)}/{formatTimeMMSS(snapshot.totalSeconds)}
            </span>
          </div>

          <div className="flex h-3.5 gap-0.5">
            {cycles.map(c => (
              <div
                key={c.index}
                className="flex-1 rounded-[1px]"
                style={{
                  backgroundColor: getCycleColorVar(c.colorIndex, c.isPrepare),
                  opacity:
                    c.index < snapshot.cycleIndex
                      ? 1
                      : c.index === snapshot.cycleIndex
                        ? 0.9
                        : 0.25,
                }}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={engine.cycleReadoutMode}
            className="flex cursor-pointer flex-col items-center py-3 text-center"
          >
            {readoutMode === 'IMAGE' ? (
              activeImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={activeImage} alt={activePeriod?.name || timer.name} className="max-h-32 rounded object-contain" />
              ) : (
                <p className="py-6 text-xs text-[#9a9a94]">no image attached</p>
              )
            ) : readoutMode === 'DESCRIPTION' ? (
              <p className="max-w-md py-4 text-xs text-[#efefe9]">
                {timer.description?.trim() || 'no notes for this timer'}
              </p>
            ) : (
              <span
                className="text-7xl leading-none font-black tracking-tight text-[#ff4f00] sm:text-8xl"
                style={{ fontFamily: 'var(--skin-font-display)' }}
              >
                {readoutMode === 'PERIOD'
                  ? formatTimeMMSS(snapshot.periodSecondsElapsed)
                  : readoutMode === 'CYCLE'
                    ? formatTimeMMSS(snapshot.cycleSecondsElapsed)
                    : readoutMode === 'TIME'
                      ? formatTimeMMSS(snapshot.secondsElapsed)
                      : formatTimeMMSS(snapshot.periodSecondsRemaining)}
              </span>
            )}
          </button>

          <div className="flex flex-col gap-1">
            <div className="flex items-baseline justify-between gap-2">
              <span
                className="text-3xl leading-tight font-black text-[#efefe9] uppercase sm:text-5xl"
                style={{ fontFamily: 'var(--skin-font-display)' }}
              >
                {snapshot.isComplete ? 'DONE' : activePeriod?.name || 'READY'}
              </span>
              <span className="shrink-0 rounded bg-[#2a2a28] px-2 py-0.5 text-[10px] text-[#ff4f00] uppercase">
                {activePeriod?.type || 'ready'}
              </span>
            </div>
            {upcoming[0] && (
              <span className="truncate text-[11px] text-[#9a9a94]">
                next: {upcoming[0].name} ({formatTimeMMSS(upcoming[0].totalSeconds)})
              </span>
            )}
          </div>

          <div className="h-1 overflow-hidden rounded bg-[#2e2e2c]">
            <div
              className="h-full bg-[#f5c400] transition-[width] duration-100"
              style={{ width: `${snapshot.periodProgress * 100}%` }}
            />
          </div>

          <div className="grid grid-cols-6 gap-1 text-center text-[10px]">
            {READOUT_MODES.map(m => (
              <button
                key={m}
                type="button"
                onClick={() => engine.setReadoutMode(m)}
                className={`cursor-pointer rounded-[2px] py-0.5 uppercase ${
                  readoutMode === m ? 'bg-[#efefe9] font-semibold text-[#121212]' : 'text-[#8a8a84]'
                }`}
              >
                {m.slice(0, 3)}
              </button>
            ))}
          </div>
        </div>

        {/* Queue */}
        <div className="space-y-1.5">
          {upcoming.slice(0, 2).map(p => (
            <div
              key={`${p.periodIndex}-${p.id}`}
              className="flex items-center gap-2.5 rounded-[6px] bg-[#e7e7e3] px-3 py-2 text-xs"
            >
              <span
                className="grid h-5 w-5 place-items-center rounded-full text-[10px] font-semibold text-white"
                style={{
                  backgroundColor:
                    p.type === 'rest'
                      ? '#6b6b66'
                      : getCycleColorVar(cycles[p.cycleIndex]?.colorIndex ?? 0, false),
                }}
              >
                {String(p.cycleIndex).padStart(2, '0')}
              </span>
              <span className="flex-1 truncate">{p.name}</span>
              <span>{formatTimeMMSS(p.totalSeconds)}</span>
            </div>
          ))}
        </div>

        {/* Circular Hardware Transport */}
        <div className="mt-auto flex items-center justify-between gap-2 py-2 sm:justify-around">
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={engine.prevPeriod}
              aria-label="Previous period"
              className="grid h-11 w-11 cursor-pointer place-items-center rounded-full bg-[#2a2a28] text-[#efefe9] shadow-[0_3px_0_#0d0d0c] sm:h-12 sm:w-12"
            >
              <SkipBack className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
            <span className="text-[10px] text-[#4a4a47]">prev</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={engine.skipBackward}
              aria-label="Back 10 seconds"
              className="grid h-11 w-11 cursor-pointer place-items-center rounded-full bg-[#2a2a28] text-[#efefe9] shadow-[0_3px_0_#0d0d0c] sm:h-12 sm:w-12"
            >
              <RotateCcw className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
            <span className="text-[10px] text-[#4a4a47]">-10s</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={engine.togglePlay}
              onDoubleClick={engine.reset}
              aria-label={playState === 'playing' ? 'Pause' : 'Play'}
              className="grid h-20 w-20 cursor-pointer place-items-center rounded-full bg-[#ff4f00] text-[#121212] shadow-[0_4px_0_#b33700,inset_0_0_0_8px_rgba(255,255,255,0.12)] sm:h-24 sm:w-24"
            >
              {playState === 'playing' ? (
                <Pause className="h-7 w-7 fill-current sm:h-8 sm:w-8" />
              ) : (
                <Play className="h-7 w-7 translate-x-0.5 fill-current sm:h-8 sm:w-8" />
              )}
            </button>
            <span className="text-[10px] text-[#4a4a47]">play / dbl=reset</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={engine.skipForward}
              aria-label="Forward 10 seconds"
              className="grid h-11 w-11 cursor-pointer place-items-center rounded-full bg-[#2a2a28] text-[#efefe9] shadow-[0_3px_0_#0d0d0c] sm:h-12 sm:w-12"
            >
              <RotateCw className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
            <span className="text-[10px] text-[#4a4a47]">+10s</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={engine.nextPeriod}
              aria-label="Next period"
              className="grid h-11 w-11 cursor-pointer place-items-center rounded-full bg-[#2a2a28] text-[#efefe9] shadow-[0_3px_0_#0d0d0c] sm:h-12 sm:w-12"
            >
              <SkipForward className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
            <span className="text-[10px] text-[#4a4a47]">next</span>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <SpeakerGrille />
          <span className="text-[10px] text-[#4a4a47]">hc–20</span>
        </div>
      </div>
    </div>
  );
}

function InstrumentBuilder(props: BuilderViewProps) {
  const coverSrc = props.coverFile?.dataUrl || props.coverFile?.downloadURL;

  return (
    <div className="min-h-screen bg-[#d7d7d3] font-mono text-[#2a2a28]">
      <div className="mx-auto flex max-w-xl flex-col gap-4 px-5 pb-24 pt-5">
        <div className="flex gap-2.5">
          <Link href={props.backHref} aria-label="Back" className={`${keycap} flex h-11 w-12 items-center justify-center`}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className={`${screen} flex flex-1 items-center justify-center`}>
            <h1 className="text-xl font-black uppercase" style={{ fontFamily: 'var(--skin-font-display)' }}>
              {props.mode === 'edit' ? 'EDIT PATCH' : 'NEW PATCH'}
            </h1>
          </div>
        </div>

        <div className="space-y-3 rounded-[8px] bg-[#e7e7e3] p-4">
          <input
            type="text"
            value={props.name}
            onChange={e => props.onNameChange(e.target.value)}
            placeholder="patch name..."
            className="w-full rounded-[6px] bg-[#f3f3f0] px-3 py-2 text-xs outline-none"
          />
          <textarea
            value={props.description}
            onChange={e => props.onDescriptionChange(e.target.value)}
            placeholder="notes / description..."
            rows={2}
            className="w-full rounded-[6px] bg-[#f3f3f0] px-3 py-2 text-xs outline-none"
          />
          <div className="flex items-center justify-between gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={props.isSearchable}
                onChange={e => props.onSearchableChange(e.target.checked)}
              />
              <span>publicly searchable</span>
            </label>
            {!props.isGuest && (
              <label className={`${keycap} inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px]`}>
                <Upload className="h-3.5 w-3.5" />
                <span>{coverSrc ? 'change img' : 'cover img'}</span>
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
              <img src={coverSrc} alt="Cover" className="h-14 w-14 rounded object-cover" />
              <button type="button" onClick={props.onCoverRemove} className="cursor-pointer text-xs underline">
                remove cover
              </button>
            </div>
          )}
        </div>

        <div className="space-y-2">
          {props.periods.map((period, idx) => (
            <div key={period.id} className="flex items-stretch gap-2">
              {props.isMultiSelect && (
                <button
                  type="button"
                  onClick={() => props.onToggleSelectId(period.id)}
                  className={`${keycap} flex w-10 items-center justify-center`}
                >
                  <input type="checkbox" readOnly checked={props.selectedIds.has(period.id)} />
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  props.isMultiSelect ? props.onToggleSelectId(period.id) : props.onEditPeriod(period)
                }
                className={`${keycap} flex flex-1 items-center gap-3 px-3 py-2.5 text-left text-xs`}
              >
                <span
                  className="h-3 w-3 rounded-full"
                  style={{
                    backgroundColor:
                      period.type === 'prepare'
                        ? '#f5c400'
                        : period.type === 'work'
                          ? '#ff4f00'
                          : '#6b6b66',
                  }}
                />
                <span className="font-semibold">{formatTimeMMSS(period.totalSeconds)}</span>
                <span className="flex-1 truncate">{period.name}</span>
              </button>
              <button
                type="button"
                onClick={() => props.onAddPeriodAfter(idx)}
                aria-label="Add period below"
                className={`${keycap} flex w-10 items-center justify-center`}
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        {props.isMultiSelect && (
          <div className={`${screen} flex flex-wrap justify-between gap-2 p-2.5 text-[11px]`}>
            <button type="button" onClick={props.onSelectAll} className="flex cursor-pointer items-center gap-1">
              <CheckSquare className="h-3.5 w-3.5" /> all
            </button>
            <button type="button" onClick={() => props.onMoveSelected('up')} className="flex cursor-pointer items-center gap-1">
              <ArrowUp className="h-3.5 w-3.5" /> up
            </button>
            <button type="button" onClick={() => props.onMoveSelected('down')} className="flex cursor-pointer items-center gap-1">
              <ArrowDown className="h-3.5 w-3.5" /> dn
            </button>
            <button type="button" onClick={props.onDuplicateSelected} className="flex cursor-pointer items-center gap-1">
              <Copy className="h-3.5 w-3.5" /> dup
            </button>
            <button type="button" onClick={props.onDeleteSelected} className="flex cursor-pointer items-center gap-1 text-[#ff4f00]">
              <Trash2 className="h-3.5 w-3.5" /> del
            </button>
          </div>
        )}

        <div className="grid grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={props.onDeleteClick}
            className={`${keycap} h-11 text-xs font-semibold ${props.confirmDelete ? '!bg-[#ff4f00] !text-[#121212]' : ''}`}
          >
            {props.confirmDelete ? 'confirm' : 'delete'}
          </button>
          <button
            type="button"
            onClick={props.onToggleMultiSelect}
            className={`${keycap} flex h-11 items-center justify-center gap-1 text-xs font-semibold`}
          >
            <ListChecks className="h-4 w-4" /> select
          </button>
          <button
            type="button"
            disabled={Boolean(props.formError) || props.isSaving || !props.isDirty}
            onClick={props.onSave}
            className="h-11 cursor-pointer rounded-[6px] bg-[#ff4f00] text-xs font-semibold text-[#121212] shadow-[0_2px_0_#b33700] disabled:opacity-40"
          >
            {props.isSaving ? 'saving…' : 'save'}
          </button>
        </div>

        {props.formError && (
          <div className="rounded bg-[#121212] px-3 py-2 text-center text-xs text-[#ff4f00]">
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

function InstrumentSettings(props: SettingsViewProps) {
  const { openSkinPicker } = useSkin();
  return (
    <div className="min-h-screen bg-[#d7d7d3] font-mono text-[#2a2a28]">
      <div className="mx-auto flex max-w-xl flex-col gap-4 px-5 py-5">
        <div className="flex justify-between text-[10px] text-[#4a4a47]">
          <span>hiit clock</span>
          <span>sys / settings</span>
        </div>
        <div className="flex gap-2.5">
          <Link href="/dashboard" aria-label="Back" className={`${keycap} flex h-11 w-12 items-center justify-center`}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className={`${screen} flex flex-1 items-center justify-center`}>
            <h1 className="text-2xl font-black" style={{ fontFamily: 'var(--skin-font-display)' }}>
              SETTINGS
            </h1>
          </div>
        </div>

        <div className="space-y-2.5 rounded-[8px] bg-[#e7e7e3] p-3.5">
          <div className="flex justify-between text-[10px] text-[#4a4a47]">
            <span>account</span>
            <span>{props.isGuest ? 'guest session' : 'signed in'}</span>
          </div>
          {props.isGuest ? (
            <>
              <p className="text-xs">Link your guest session to save timers across devices.</p>
              <div className="grid grid-cols-2 gap-2.5">
                <button type="button" onClick={props.onLinkGoogle} className={`${keycap} h-11 text-xs font-semibold`}>
                  google
                </button>
                <button type="button" onClick={props.onGoToLogin} className={`${keycap} h-11 text-xs font-semibold`}>
                  email link
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-2">
              <input
                type="text"
                value={props.username}
                onChange={e => props.onUsernameChange(e.target.value)}
                placeholder="username"
                className="w-full rounded-[6px] bg-[#f3f3f0] px-3 py-2 text-xs outline-none"
              />
              <button type="button" onClick={props.onSignOut} className="cursor-pointer text-[11px] underline">
                sign out
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            role="switch"
            aria-checked={props.settings.soundAlertsEnabled}
            onClick={() => props.onToggleSound(!props.settings.soundAlertsEnabled)}
            className={`${keycap} flex h-20 flex-col items-center justify-center gap-2 text-xs`}
          >
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                props.settings.soundAlertsEnabled ? 'bg-[#ff4f00] shadow-[0_0_6px_#ff4f00]' : 'bg-[#a9a9a4]'
              }`}
            />
            <span>sound · {props.settings.soundAlertsEnabled ? 'on' : 'off'}</span>
          </button>
          <button
            type="button"
            role="switch"
            aria-checked={props.settings.flashAlertsEnabled}
            onClick={() => props.onToggleFlash(!props.settings.flashAlertsEnabled)}
            className={`${keycap} flex h-20 flex-col items-center justify-center gap-2 text-xs`}
          >
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                props.settings.flashAlertsEnabled ? 'bg-[#ff4f00] shadow-[0_0_6px_#ff4f00]' : 'bg-[#a9a9a4]'
              }`}
            />
            <span>flash · {props.settings.flashAlertsEnabled ? 'on' : 'off'}</span>
          </button>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-[10px] text-[#4a4a47]">
            <span>sound selection</span>
            <span>tap to preview</span>
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            {SOUNDS.map(s => {
              const active = props.settings.soundIndex === s.index;
              return (
                <button
                  key={s.name}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => props.onSelectSound(s.index)}
                  className={`${keycap} flex h-16 flex-col items-center justify-center gap-1.5 text-xs`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      active ? 'bg-[#ff4f00] shadow-[0_0_6px_#ff4f00]' : 'bg-[#a9a9a4]'
                    }`}
                  />
                  <span>{s.name.toLowerCase()}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-[10px] text-[#4a4a47]">
            <span>appearance / skin</span>
            <span>saved to account</span>
          </div>
          <SkinPickerGallery
            selectedSkin={props.skin}
            onSelectSkin={props.onSelectSkin}
            onOpenFullScreen={openSkinPicker}
          />
        </div>

        <div className="pt-4">
          <SpeakerGrille />
        </div>
      </div>
    </div>
  );
}

function InstrumentSupport({ faqs }: SupportViewProps) {
  return (
    <div className="min-h-screen bg-[#d7d7d3] font-mono text-[#2a2a28]">
      <div className="mx-auto max-w-xl space-y-4 px-5 py-5">
        <div className="flex gap-2.5">
          <Link href="/dashboard" aria-label="Back" className={`${keycap} flex h-11 w-12 items-center justify-center`}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className={`${screen} flex flex-1 items-center justify-center`}>
            <h1 className="text-2xl font-black" style={{ fontFamily: 'var(--skin-font-display)' }}>
              MANUAL
            </h1>
          </div>
        </div>
        {faqs.map(faq => (
          <article key={faq.question} className="space-y-1.5 rounded-[8px] bg-[#e7e7e3] p-4">
            <h2 className="text-xs font-semibold uppercase">{faq.question}</h2>
            <p className="text-xs leading-relaxed text-[#4a4a47]">{faq.answer}</p>
          </article>
        ))}
      </div>
    </div>
  );
}

export const instrumentSkin: SkinBundle = {
  id: 'instrument',
  Landing: InstrumentLanding,
  Browse: InstrumentBrowse,
  Login: InstrumentLogin,
  Dashboard: InstrumentDashboard,
  Detail: InstrumentDetail,
  Player: InstrumentPlayer,
  Builder: InstrumentBuilder,
  Settings: InstrumentSettings,
  Support: InstrumentSupport,
};
