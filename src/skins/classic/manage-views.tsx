'use client';

import Link from 'next/link';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckSquare,
  Copy,
  ListChecks,
  Plus,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { formatTimeMMSS } from '@/core/timer-math';
import { SOUNDS } from '@/core/types';
import { PeriodSheetModal } from '../shared/period-sheet-modal';
import { SKINS } from '../types';
import type { BuilderViewProps, SettingsViewProps } from '../contracts';

export function ClassicBuilder(props: BuilderViewProps) {
  const coverSrc = props.coverFile?.dataUrl || props.coverFile?.downloadURL;

  return (
    <div className="min-h-screen bg-[#3d3b3c] text-white">
      <header className="flex items-center justify-between px-4 py-3">
        <Link href={props.backHref} aria-label="Back" className="p-2 text-white">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1
          className="text-2xl font-bold tracking-wide uppercase"
          style={{ fontFamily: 'var(--skin-font-display)' }}
        >
          {props.mode === 'edit' ? `Edit ${props.name || 'Timer'}` : 'Create Timer'}
        </h1>
        <Link href="/settings" aria-label="Settings" className="p-2 text-white">
          <User className="h-5 w-5" />
        </Link>
      </header>

      <main className="mx-auto max-w-[500px] space-y-5 px-4 pb-28 pt-2">
        <div className="space-y-3">
          <input
            type="text"
            value={props.name}
            onChange={e => props.onNameChange(e.target.value)}
            placeholder="Name"
            className="w-full rounded bg-white px-3 py-2.5 text-sm text-[#011627] outline-none"
          />
          <textarea
            value={props.description}
            onChange={e => props.onDescriptionChange(e.target.value)}
            placeholder="Description"
            rows={3}
            className="w-full rounded bg-white px-3 py-2.5 text-sm text-[#011627] outline-none"
          />

          {/* Cover image upload */}
          <div className="mx-auto flex h-40 w-44 flex-col items-center justify-center rounded border border-dashed border-white/70 p-3 text-center text-xs">
            {props.isGuest ? (
              <Link href="/login" className="underline">
                Log in to upload cover image
              </Link>
            ) : coverSrc ? (
              <div className="relative h-full w-full">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={coverSrc}
                  alt="Cover preview"
                  className="h-full w-full rounded object-cover"
                />
                <button
                  type="button"
                  onClick={props.onCoverRemove}
                  aria-label="Remove cover image"
                  className="absolute right-1 top-1 cursor-pointer rounded bg-black/70 p-1 text-white"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <label className="flex cursor-pointer flex-col items-center gap-2">
                <Upload className="h-5 w-5" />
                <span>Upload Cover Image</span>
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

          <label className="flex cursor-pointer items-center gap-2.5 text-xs">
            <input
              type="checkbox"
              checked={props.isSearchable}
              onChange={e => props.onSearchableChange(e.target.checked)}
              className="h-4 w-4"
            />
            <span>Publicly Searchable</span>
          </label>
        </div>

        <hr className="border-white/25" />

        {/* Periods list */}
        <div className="space-y-2">
          {props.periods.map((period, idx) => {
            const bg =
              period.type === 'prepare'
                ? '#ffbd00'
                : period.type === 'work'
                  ? '#1d4e89'
                  : 'rgba(0,0,0,0.3)';
            const selected = props.selectedIds.has(period.id);

            return (
              <div key={period.id} className="flex items-stretch overflow-hidden rounded">
                {props.isMultiSelect && (
                  <button
                    type="button"
                    onClick={() => props.onToggleSelectId(period.id)}
                    aria-label={`Select ${period.name}`}
                    className="flex w-10 shrink-0 cursor-pointer items-center justify-center bg-black/30"
                  >
                    <input
                      type="checkbox"
                      readOnly
                      checked={selected}
                      className="pointer-events-none h-4 w-4"
                    />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    props.isMultiSelect
                      ? props.onToggleSelectId(period.id)
                      : props.onEditPeriod(period)
                  }
                  className="flex flex-1 cursor-pointer items-center gap-3 px-3.5 py-3 text-left text-sm"
                  style={{ backgroundColor: bg, color: '#ffffff' }}
                >
                  <span className="font-mono text-xs">{formatTimeMMSS(period.totalSeconds)}</span>
                  <span className="flex-1 truncate font-medium">{period.name}</span>
                  {(period.file?.downloadURL || period.file?.dataUrl) && (
                    <span className="rounded bg-black/30 px-1.5 py-0.5 text-[10px]">IMG</span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => props.onAddPeriodAfter(idx)}
                  aria-label="Add period below"
                  className="flex w-12 shrink-0 cursor-pointer items-center justify-center border-l border-black/30 bg-[#3d3b3c] hover:bg-black/30"
                >
                  <Plus className="h-5 w-5" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Multi-select batch controls */}
        {props.isMultiSelect && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded bg-[#011627] p-2.5 text-xs">
            <button
              type="button"
              onClick={props.onSelectAll}
              className="inline-flex cursor-pointer items-center gap-1 px-2 py-1 hover:bg-white/10"
            >
              <CheckSquare className="h-3.5 w-3.5" /> All
            </button>
            <button
              type="button"
              onClick={() => props.onMoveSelected('up')}
              className="inline-flex cursor-pointer items-center gap-1 px-2 py-1 hover:bg-white/10"
            >
              <ArrowUp className="h-3.5 w-3.5" /> Up
            </button>
            <button
              type="button"
              onClick={() => props.onMoveSelected('down')}
              className="inline-flex cursor-pointer items-center gap-1 px-2 py-1 hover:bg-white/10"
            >
              <ArrowDown className="h-3.5 w-3.5" /> Down
            </button>
            <button
              type="button"
              onClick={props.onDuplicateSelected}
              className="inline-flex cursor-pointer items-center gap-1 px-2 py-1 hover:bg-white/10"
            >
              <Copy className="h-3.5 w-3.5" /> Copy
            </button>
            <button
              type="button"
              onClick={props.onDeleteSelected}
              className="inline-flex cursor-pointer items-center gap-1 px-2 py-1 text-[#ff635f] hover:bg-white/10"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </button>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex items-center justify-between gap-2 pt-2">
          <button
            type="button"
            onClick={props.onDeleteClick}
            className={`cursor-pointer rounded px-4 py-2.5 text-xs font-semibold uppercase ${
              props.confirmDelete ? 'bg-[#a5000f] text-white' : 'text-white/80 hover:bg-white/10'
            }`}
          >
            {props.confirmDelete ? 'Confirm' : 'Delete'}
          </button>

          <button
            type="button"
            onClick={props.onToggleMultiSelect}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded border px-4 py-2.5 text-xs font-semibold uppercase ${
              props.isMultiSelect
                ? 'border-white bg-[#011627] text-white'
                : 'border-white/30 text-white'
            }`}
          >
            <ListChecks className="h-4 w-4" />
            <span>Toggle</span>
          </button>

          <button
            type="button"
            disabled={Boolean(props.formError) || props.isSaving || !props.isDirty}
            onClick={props.onSave}
            className="cursor-pointer rounded bg-[#011627] px-5 py-2.5 text-xs font-semibold text-white uppercase shadow hover:bg-[#2a3c4f] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {props.isSaving ? 'Saving…' : 'Save'}
          </button>
        </div>

        {props.formError && (
          <div className="rounded bg-white px-3 py-2 text-center text-xs font-semibold text-[#a5000f]">
            {props.formError}
          </div>
        )}
      </main>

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

export function ClassicSettings(props: SettingsViewProps) {
  return (
    <div className="min-h-screen bg-[#3d3b3c] text-white">
      <header className="flex items-center justify-between px-4 py-3">
        <Link href="/dashboard" aria-label="Back" className="p-2 text-white">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1
          className="text-2xl font-bold tracking-wide uppercase"
          style={{ fontFamily: 'var(--skin-font-display)' }}
        >
          Settings
        </h1>
        <span className="w-9" />
      </header>

      <main className="mx-auto max-w-[500px] space-y-6 px-5 pb-16 pt-4">
        <section className="space-y-3">
          {props.isGuest ? (
            <div className="space-y-2.5 rounded bg-[#2a3c4f] p-4">
              <p className="text-xs leading-relaxed text-white/90">
                Link your guest session to Google or an email link to save timers across devices.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={props.onLinkGoogle}
                  className="flex-1 cursor-pointer rounded bg-[#011627] px-3 py-2.5 text-xs font-semibold uppercase"
                >
                  Google
                </button>
                <button
                  type="button"
                  onClick={props.onGoToLogin}
                  className="flex-1 cursor-pointer rounded border border-white/40 px-3 py-2.5 text-xs font-semibold uppercase"
                >
                  Email Link
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <label className="block text-xs uppercase text-white/80">
                Username
                <input
                  type="text"
                  value={props.username}
                  onChange={e => props.onUsernameChange(e.target.value)}
                  placeholder="Pick whatever you like!"
                  className="mt-1.5 w-full rounded bg-white px-3 py-2.5 text-sm text-[#011627]"
                />
              </label>
              <button
                type="button"
                onClick={props.onSignOut}
                className="cursor-pointer text-xs text-white/70 underline hover:text-white"
              >
                Sign out
              </button>
            </div>
          )}
        </section>

        <hr className="border-white/15" />

        <section className="space-y-3">
          <label className="flex cursor-pointer items-center justify-between py-1 text-sm">
            <span>Sound Alerts</span>
            <input
              type="checkbox"
              role="switch"
              checked={props.settings.soundAlertsEnabled}
              onChange={e => props.onToggleSound(e.target.checked)}
              className="h-5 w-5 accent-[#df2935]"
            />
          </label>
          <label className="flex cursor-pointer items-center justify-between py-1 text-sm">
            <span>Flash Alerts</span>
            <input
              type="checkbox"
              role="switch"
              checked={props.settings.flashAlertsEnabled}
              onChange={e => props.onToggleFlash(e.target.checked)}
              className="h-5 w-5 accent-[#df2935]"
            />
          </label>
        </section>

        <hr className="border-white/15" />

        <section className="space-y-2">
          <h2
            className="text-lg font-bold tracking-wide uppercase"
            style={{ fontFamily: 'var(--skin-font-display)' }}
          >
            Sound Selection
          </h2>
          <div className="space-y-2">
            {SOUNDS.map(s => (
              <label
                key={s.name}
                className="flex cursor-pointer items-center gap-3 rounded bg-black/20 px-3 py-2.5 text-sm"
              >
                <input
                  type="radio"
                  name="sound"
                  checked={props.settings.soundIndex === s.index}
                  onChange={() => props.onSelectSound(s.index)}
                  className="h-4 w-4 accent-[#df2935]"
                />
                <span>{s.name}</span>
              </label>
            ))}
          </div>
        </section>

        <hr className="border-white/15" />

        <section className="space-y-3">
          <h2
            className="text-lg font-bold tracking-wide uppercase"
            style={{ fontFamily: 'var(--skin-font-display)' }}
          >
            Appearance / Skin
          </h2>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {SKINS.map(s => {
              const active = s.id === props.skin;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => props.onSelectSkin(s.id)}
                  className={`flex cursor-pointer flex-col items-center gap-2 rounded p-3 text-xs font-semibold ${
                    active
                      ? 'bg-[#df2935] text-white ring-2 ring-white'
                      : 'bg-[#2a3c4f] text-white/90 hover:bg-[#011627]'
                  }`}
                >
                  <span
                    className="h-5 w-8 rounded-xs"
                    style={{ backgroundColor: s.swatchBg, border: `2px solid ${s.swatchAccent}` }}
                  />
                  <span>{s.label}</span>
                </button>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
