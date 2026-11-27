'use client';

import Link from 'next/link';
import {
  ArrowLeft,
  ChevronRight,
  ClipboardCheck,
  Copy,
  Edit,
  Headphones,
  Pause,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  Search,
  Share2,
  SkipBack,
  SkipForward,
  User,
  X,
} from 'lucide-react';
import {
  calculateTotalSeconds,
  formatTimeMMSS,
  getCycleColorVar,
} from '@/core/timer-math';
import { READOUT_MODES } from '@/core/types';
import type {
  DashboardViewProps,
  DetailViewProps,
  PlayerViewProps,
} from '../contracts';

export function ClassicDashboard({
  userTimers,
  presetTimers,
  searchQuery,
  onSearchChange,
  isGuest,
  loading,
}: DashboardViewProps) {
  return (
    <div className="min-h-screen bg-[#3d3b3c] text-white">
      <div className="mx-auto max-w-xl">
        <header className="flex items-center justify-between px-4 py-3">
          <Link href="/" aria-label="Home" className="p-2 text-white hover:opacity-80">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <h1
            className="text-2xl font-bold tracking-wide uppercase"
            style={{ fontFamily: 'var(--skin-font-display)' }}
          >
            Dashboard
          </h1>
          <Link href="/settings" aria-label="Settings" className="p-2 text-white hover:opacity-80">
            <User className="h-5 w-5" />
          </Link>
        </header>

        <main className="min-h-[calc(100vh-56px)] bg-white px-4 pb-24 pt-4 text-[#011627]">
        <div className="relative mb-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#3d3b3c]" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => onSearchChange(e.target.value)}
            placeholder="Search"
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

        {loading && <p className="py-4 text-center text-xs text-[#3d3b3c]">Loading timers…</p>}

        {userTimers.length > 0 && (
          <section className="mb-6">
            <h2
              className="mb-2 text-center text-sm font-bold tracking-wider uppercase"
              style={{ fontFamily: 'var(--skin-font-display)' }}
            >
              {isGuest ? 'My Local Timers' : 'My Timers'}
            </h2>
            <ul className="divide-y divide-black/10">
              {userTimers.map(timer => (
                <li key={`${timer.uid}-${timer.id}`}>
                  <Link
                    href={`/t/${timer.uid}/${timer.id}`}
                    className="flex items-center gap-4 py-3 text-sm hover:bg-black/5"
                  >
                    <span className="w-16 shrink-0 font-mono text-xs text-[#3d3b3c]">
                      {formatTimeMMSS(calculateTotalSeconds(timer.periods))}
                    </span>
                    <span className="flex-1 font-medium">{timer.name}</span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-[#3d3b3c]" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section>
          <h2
            className="mb-2 text-center text-sm font-bold tracking-wider uppercase"
            style={{ fontFamily: 'var(--skin-font-display)' }}
          >
            {searchQuery ? 'Search Results' : 'Popular Presets'}
          </h2>
          <ul className="divide-y divide-black/10">
            {presetTimers.map(timer => (
              <li key={`${timer.uid}-${timer.id}`}>
                <Link
                  href={`/t/${timer.uid}/${timer.id}`}
                  className="flex items-center gap-4 py-3 text-sm hover:bg-black/5"
                >
                  <span className="w-16 shrink-0 font-mono text-xs text-[#3d3b3c]">
                    {formatTimeMMSS(calculateTotalSeconds(timer.periods))}
                  </span>
                  <span className="flex-1 font-medium">{timer.name}</span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[#3d3b3c]" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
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

export function ClassicDetail({
  timer,
  cycles,
  totalSeconds,
  isOwned,
  playHref,
  editOrCloneHref,
  onShare,
  shareNotice,
}: DetailViewProps) {
  return (
    <div className="min-h-screen bg-[#3d3b3c] text-white">
      <div className="mx-auto max-w-xl">
        <header className="flex items-center justify-between px-4 py-3">
          <Link href="/dashboard" aria-label="Back" className="p-2 text-white">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <h1
            className="truncate px-2 text-2xl font-bold tracking-wide uppercase"
            style={{ fontFamily: 'var(--skin-font-display)' }}
          >
            {timer.name}
          </h1>
          <Link href="/settings" aria-label="Settings" className="p-2 text-white/80">
            <Headphones className="h-5 w-5" />
          </Link>
        </header>

        <main className="pb-24">
        <div className="grid grid-cols-2 bg-black/20 px-4 py-3 text-center text-sm">
          <div>
            <span className="font-mono font-semibold">{formatTimeMMSS(totalSeconds)}</span>{' '}
            <span className="text-white/75">Total</span>
          </div>
          <div>
            <span className="font-mono font-semibold">{cycles.length}</span>{' '}
            <span className="text-white/75">Cycles</span>
          </div>
        </div>

        {timer.description && (
          <p className="px-5 pt-4 text-xs leading-relaxed text-white/85">{timer.description}</p>
        )}

        {timer.file?.downloadURL && (
          <div className="px-5 pt-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={timer.file.downloadURL}
              alt={`${timer.name} cover`}
              className="mx-auto max-h-56 rounded object-cover"
            />
          </div>
        )}

        <div className="flex items-center justify-center gap-6 py-6">
          <Link
            href={playHref}
            className="inline-flex items-center gap-2.5 rounded-full bg-[#011627] px-7 py-3 text-xs font-semibold tracking-wider text-white uppercase shadow-md hover:bg-[#2a3c4f]"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Start</span>
          </Link>
          <button
            type="button"
            onClick={onShare}
            aria-label="Share timer"
            className="cursor-pointer rounded-full p-2.5 text-white hover:bg-white/10"
          >
            <Share2 className="h-5 w-5" />
          </button>
        </div>

        {shareNotice && (
          <p className="pb-3 text-center text-xs text-[#27fb6b]">{shareNotice}</p>
        )}

        <div className="space-y-1 px-0">
          {cycles.map(cycle => {
            const bg = getCycleColorVar(cycle.colorIndex, cycle.isPrepare);
            return (
              <div key={cycle.index} className="flex items-stretch">
                <div
                  className="flex w-14 shrink-0 items-center justify-center text-xl font-bold text-black/85"
                  style={{
                    backgroundColor: bg,
                    fontFamily: 'var(--skin-font-display)',
                  }}
                >
                  {cycle.index}
                </div>
                <div className="flex-1">
                  {cycle.periods.map(p => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between px-4 py-2 text-sm"
                      style={{
                        backgroundColor: p.type === 'rest' ? 'var(--skin-rest)' : bg,
                        color: '#ffffff',
                      }}
                    >
                      <span className="truncate font-medium">{p.name}</span>
                      <span className="ml-3 shrink-0 font-mono text-xs">
                        {formatTimeMMSS(p.totalSeconds)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </main>
      </div>

      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-30">
        <div className="mx-auto flex max-w-xl justify-end px-4">
          <Link
            href={editOrCloneHref}
            aria-label={isOwned ? 'Edit timer' : 'Clone timer'}
            className="pointer-events-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#011627] text-white shadow-lg hover:bg-[#2a3c4f]"
          >
            {isOwned ? <Edit className="h-5 w-5" /> : <Copy className="h-5 w-5" />}
          </Link>
        </div>
      </div>
    </div>
  );
}

export function ClassicPlayer({
  timer,
  engine,
  backHref,
  onShare,
  shareNotice,
  onOpenLog,
  howToContent,
}: PlayerViewProps) {
  const { cycles, snapshot, upcoming, playState, readoutMode, isFlashing } = engine;
  const activePeriod = snapshot.period;

  return (
    <div
      className="flex h-dvh w-screen justify-center overflow-hidden bg-[#3d3b3c] text-white select-none"
      style={isFlashing ? { backgroundColor: '#ffffff', color: '#011627' } : undefined}
    >
      <div className="flex h-full w-full max-w-2xl flex-col overflow-hidden landscape:flex-row-reverse">
      {/* Main Area */}
      <div className="flex min-h-0 flex-1 flex-col">
        {/* Top bar (hidden in tight mobile landscape) */}
        <header className="flex items-center justify-between px-4 py-2.5 landscape:hidden md:landscape:flex">
          <Link href={backHref} aria-label="Back" className="p-1.5 hover:opacity-80">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <h1
            className="truncate px-2 text-xl font-bold tracking-wide uppercase"
            style={{ fontFamily: 'var(--skin-font-display)' }}
          >
            {timer.name}
          </h1>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => engine.setMediaSessionEnabled(!engine.mediaSessionEnabled)}
              aria-label="Toggle Media Session controls"
              className={`cursor-pointer rounded p-1.5 ${
                engine.mediaSessionEnabled ? 'text-[#27fb6b]' : 'opacity-70 hover:opacity-100'
              }`}
            >
              <Headphones className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={onShare}
              aria-label="Share"
              className="cursor-pointer rounded p-1.5 hover:opacity-80"
            >
              <Share2 className="h-5 w-5" />
            </button>
          </div>
        </header>

        {shareNotice && (
          <div className="bg-[#109648] py-1 text-center text-xs text-white">{shareNotice}</div>
        )}

        {/* Rainbow total progress bar */}
        <div className="relative flex h-10 w-full overflow-hidden bg-black/40 landscape:h-6">
          {cycles.map(c => (
            <div
              key={c.index}
              style={{
                flexGrow: c.totalSeconds,
                backgroundColor: getCycleColorVar(c.colorIndex, c.isPrepare),
              }}
            />
          ))}
          <div
            className="pointer-events-none absolute inset-y-0 left-0 bg-black/70 transition-[width] duration-100"
            style={{ width: `${snapshot.progress * 100}%` }}
          />
        </div>

        {/* Current cycle progress bar */}
        <div className="relative flex h-9 items-center justify-center bg-black/30 font-mono text-xs">
          <div
            className="absolute inset-y-0 left-0 bg-white/15 transition-[width] duration-100"
            style={{ width: `${snapshot.cycleProgress * 100}%` }}
          />
          <span className="relative z-10">
            {formatTimeMMSS(snapshot.cycleSecondsRemaining, true)}
          </span>
        </div>

        {/* Central tap-to-cycle readout or How-To panel */}
        {readoutMode === 'HOWTO' ? (
          <div className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto px-4 py-2">
            {howToContent}
          </div>
        ) : (
          <button
            type="button"
            onClick={engine.cycleReadoutMode}
            className="flex flex-1 cursor-pointer flex-col items-center justify-center px-4 text-center"
          >
            {readoutMode === 'COUNTDOWN' && (
              <>
                <div className="font-mono text-7xl font-medium tracking-tight sm:text-8xl">
                  {formatTimeMMSS(snapshot.periodSecondsRemaining)}
                </div>
                <div
                  className="mt-3 max-w-full px-2 text-4xl leading-tight font-bold tracking-wide uppercase sm:text-6xl"
                  style={{ fontFamily: 'var(--skin-font-display)' }}
                >
                  {snapshot.isComplete ? 'Complete!' : activePeriod?.name || 'Ready'}
                </div>
              </>
            )}
            {readoutMode === 'PERIOD' && (
              <>
                <div className="font-mono text-7xl font-medium">
                  {formatTimeMMSS(snapshot.periodSecondsElapsed)}
                </div>
                <div className="mt-2 text-sm opacity-80">
                  Period · {formatTimeMMSS(activePeriod?.totalSeconds ?? 0)}
                </div>
              </>
            )}
            {readoutMode === 'CYCLE' && (
              <>
                <div className="font-mono text-7xl font-medium">
                  {formatTimeMMSS(snapshot.cycleSecondsElapsed)}
                </div>
                <div className="mt-2 text-sm opacity-80">
                  Cycle {snapshot.cycleIndex + 1}/{cycles.length} ·{' '}
                  {formatTimeMMSS(snapshot.cycle?.totalSeconds ?? 0)}
                </div>
              </>
            )}
            {readoutMode === 'TIME' && (
              <>
                <div className="font-mono text-7xl font-medium">
                  {formatTimeMMSS(snapshot.secondsElapsed)}
                </div>
                <div className="mt-2 text-sm opacity-80">
                  Total · {formatTimeMMSS(snapshot.totalSeconds)}
                </div>
              </>
            )}
          </button>
        )}

        {/* 6-slot mode + Log bar */}
        <div className="grid grid-cols-6 border-y border-white/15 bg-black/30 text-center text-[10px] font-bold tracking-wider uppercase">
          {READOUT_MODES.map((m, idx) => (
            <button
              key={m}
              type="button"
              onClick={() => engine.setReadoutMode(m)}
              className={`cursor-pointer py-2 ${idx > 0 ? 'border-l border-white/15' : ''} ${
                readoutMode === m ? 'bg-[#df2935] text-white' : 'text-white/75 hover:text-white'
              }`}
            >
              {m === 'COUNTDOWN' ? 'COUNT' : m === 'HOWTO' ? 'HOW TO' : m}
            </button>
          ))}
          <button
            type="button"
            onClick={onOpenLog}
            className="flex cursor-pointer items-center justify-center gap-1 border-l border-white/15 py-2 text-white/85 hover:bg-white/10 hover:text-white"
          >
            <ClipboardCheck className="h-3.5 w-3.5 shrink-0" />
            <span>LOG</span>
          </button>
        </div>

        {/* Active + upcoming periods preview */}
        <div className="w-full space-y-0.5">
          {activePeriod && (
            <div className="flex items-stretch">
              <div
                className="flex w-14 shrink-0 items-center justify-center text-lg font-bold text-black/85"
                style={{
                  backgroundColor: getCycleColorVar(
                    snapshot.cycle?.colorIndex ?? -1,
                    snapshot.cycle?.isPrepare ?? true
                  ),
                  fontFamily: 'var(--skin-font-display)',
                }}
              >
                {snapshot.cycleIndex}
              </div>
              <div
                className="flex flex-1 items-center justify-between px-4 py-2 text-sm"
                style={{
                  backgroundColor:
                    activePeriod.type === 'rest'
                      ? 'var(--skin-rest)'
                      : getCycleColorVar(
                          snapshot.cycle?.colorIndex ?? -1,
                          snapshot.cycle?.isPrepare ?? true
                        ),
                  color: '#ffffff',
                }}
              >
                <span className="truncate font-semibold">{activePeriod.name}</span>
                <span className="font-mono text-xs">
                  {formatTimeMMSS(activePeriod.totalSeconds)}
                </span>
              </div>
            </div>
          )}

          {upcoming.slice(0, 2).map(p => {
            const c = cycles[p.cycleIndex];
            const bg = getCycleColorVar(c?.colorIndex ?? 0, c?.isPrepare ?? false);
            return (
              <div key={`${p.periodIndex}-${p.id}`} className="flex items-stretch opacity-90">
                <div
                  className="flex w-14 shrink-0 items-center justify-center text-lg font-bold text-black/85"
                  style={{ backgroundColor: bg, fontFamily: 'var(--skin-font-display)' }}
                >
                  {p.cycleIndex}
                </div>
                <div
                  className="flex flex-1 items-center justify-between px-4 py-1.5 text-sm"
                  style={{
                    backgroundColor: p.type === 'rest' ? 'var(--skin-rest)' : bg,
                    color: '#ffffff',
                  }}
                >
                  <span className="truncate">{p.name}</span>
                  <span className="font-mono text-xs">{formatTimeMMSS(p.totalSeconds)}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Transport Controls (bottom bar in portrait, left vertical rail in landscape) */}
      <div className="flex items-center justify-center gap-5 bg-white py-3 text-[#3d3b3c] sm:gap-8 landscape:w-20 landscape:flex-col landscape:gap-4 landscape:py-0">
        <button
          type="button"
          onClick={engine.prevPeriod}
          aria-label="Previous period"
          className="cursor-pointer p-2 hover:opacity-70"
        >
          <SkipBack className="h-5 w-5 fill-current" />
        </button>
        <button
          type="button"
          onClick={engine.skipBackward}
          aria-label="Back 10 seconds"
          className="flex cursor-pointer flex-col items-center p-1.5 hover:opacity-70"
        >
          <RotateCcw className="h-5 w-5" />
          <span className="mt-0.5 font-mono text-[10px] font-bold leading-none">-10s</span>
        </button>
        <button
          type="button"
          onClick={engine.togglePlay}
          onDoubleClick={engine.reset}
          aria-label={playState === 'playing' ? 'Pause' : 'Play'}
          className="flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-[#df2935] text-white shadow hover:bg-[#a5000f]"
        >
          {playState === 'playing' ? (
            <Pause className="h-6 w-6 fill-current" />
          ) : (
            <Play className="h-6 w-6 translate-x-0.5 fill-current" />
          )}
        </button>
        <button
          type="button"
          onClick={engine.skipForward}
          aria-label="Forward 10 seconds"
          className="flex cursor-pointer flex-col items-center p-1.5 hover:opacity-70"
        >
          <RotateCw className="h-5 w-5" />
          <span className="mt-0.5 font-mono text-[10px] font-bold leading-none">+10s</span>
        </button>
        <button
          type="button"
          onClick={engine.nextPeriod}
          aria-label="Next period"
          className="cursor-pointer p-2 hover:opacity-70"
        >
          <SkipForward className="h-5 w-5 fill-current" />
        </button>
      </div>
      </div>
    </div>
  );
}
