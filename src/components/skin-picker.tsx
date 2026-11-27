'use client';

import { Check, Download, Maximize2, Palette, X } from 'lucide-react';
import { useAuth } from '@/core/auth-provider';
import { useSkin } from '@/skins/skin-provider';
import { getSkinMeta, SKINS, type SkinId } from '@/skins/types';

interface SkinPickerGalleryProps {
  selectedSkin: SkinId;
  onSelectSkin: (skin: SkinId) => void;
  onOpenFullScreen?: () => void;
  compact?: boolean;
}

export function SkinPickerGallery({
  selectedSkin,
  onSelectSkin,
  onOpenFullScreen,
  compact = false,
}: SkinPickerGalleryProps) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {SKINS.map(s => {
          const active = s.id === selectedSkin;
          return (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onSelectSkin(s.id)}
              className="group flex cursor-pointer flex-col overflow-hidden text-left transition hover:scale-[1.01]"
              style={{
                backgroundColor: 'var(--skin-surface)',
                color: 'var(--skin-ink)',
                border: active
                  ? '2.5px solid var(--skin-accent)'
                  : '1.5px solid var(--skin-border)',
                borderRadius: 'var(--skin-radius)',
                boxShadow: active ? '0 0 0 2px var(--skin-accent)' : 'var(--skin-shadow)',
              }}
            >
              <div className="relative aspect-[9/16] w-full overflow-hidden bg-black/20">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={s.previewImage}
                  alt={`${s.label} skin preview`}
                  className="h-full w-full object-cover object-top"
                  loading="lazy"
                />
                {active && (
                  <span
                    className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full shadow"
                    style={{
                      backgroundColor: 'var(--skin-accent)',
                      color: 'var(--skin-accent-ink)',
                    }}
                  >
                    <Check className="h-3.5 w-3.5 stroke-[3]" />
                  </span>
                )}
              </div>
              <div className="flex flex-col gap-0.5 p-2.5">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-extrabold uppercase">{s.label}</span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={s.icon192}
                    alt=""
                    aria-hidden="true"
                    className="h-4 w-4 rounded-xs object-cover"
                  />
                </div>
                {!compact && (
                  <span
                    className="line-clamp-2 text-[11px] leading-snug"
                    style={{ color: 'var(--skin-ink-muted)' }}
                  >
                    {s.tagline}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {onOpenFullScreen && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onOpenFullScreen}
            className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold underline opacity-85 hover:opacity-100"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <span>Compare full-screen previews</span>
          </button>
        </div>
      )}
    </div>
  );
}

export function SkinBannerButton({ label = 'Choose Skin' }: { label?: string }) {
  const { skin, openSkinPicker, canInstallPwa, promptInstallPwa } = useSkin();
  const meta = getSkinMeta(skin);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={openSkinPicker}
        className="inline-flex cursor-pointer items-center gap-2 px-3 py-1.5 text-xs font-bold transition hover:opacity-90"
        style={{
          backgroundColor: 'var(--skin-surface)',
          color: 'var(--skin-ink)',
          border: '1.5px solid var(--skin-border)',
          borderRadius: 'var(--skin-radius)',
          boxShadow: 'var(--skin-shadow)',
        }}
      >
        <Palette className="h-3.5 w-3.5" />
        <span>
          {label}: {meta.label}
        </span>
      </button>
      {canInstallPwa && (
        <button
          type="button"
          onClick={() => void promptInstallPwa()}
          className="inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs font-bold transition hover:opacity-90"
          style={{
            backgroundColor: 'var(--skin-accent)',
            color: 'var(--skin-accent-ink)',
            border: '1.5px solid var(--skin-border)',
            borderRadius: 'var(--skin-radius)',
          }}
        >
          <Download className="h-3.5 w-3.5" />
          <span>Install App</span>
        </button>
      )}
    </div>
  );
}

export function SkinPickerModal() {
  const { skin, setSkin, isPickerOpen, closeSkinPicker, confirmSkinChoice } = useSkin();
  const { syncSkinToProfile } = useAuth();

  if (!isPickerOpen) return null;

  const activeMeta = getSkinMeta(skin);

  function handlePreviewSelect(next: SkinId) {
    setSkin(next);
    void syncSkinToProfile(next);
  }

  function handleConfirm() {
    confirmSkinChoice(skin);
    void syncSkinToProfile(skin);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Choose your HIIT Clock skin"
      style={{
        backgroundColor: 'var(--skin-bg)',
        color: 'var(--skin-ink)',
      }}
    >
      {/* Fixed Header */}
      <header
        className="shrink-0 border-b px-4 py-4 sm:px-6"
        style={{ borderColor: 'var(--skin-border)' }}
      >
        <div className="mx-auto flex w-full max-w-5xl items-start justify-between gap-4">
          <div className="space-y-1">
            <h2
              className="text-3xl font-extrabold tracking-tight uppercase sm:text-4xl"
              style={{ fontFamily: 'var(--skin-font-display)' }}
            >
              Choose Your Skin
            </h2>
            <p className="text-xs sm:text-sm" style={{ color: 'var(--skin-ink-muted)' }}>
              Every skin has the exact same timer controls and features. Switch anytime in Settings —
              your PWA home-screen icon matches the skin active when you install.
            </p>
          </div>
          <button
            type="button"
            onClick={closeSkinPicker}
            aria-label="Close skin picker"
            className="cursor-pointer p-2"
          >
            <X className="h-6 w-6" />
          </button>
        </div>
      </header>

      {/* Independently Scrollable Body (never bleeds behind footer) */}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6">
        <div className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SKINS.map(s => {
            const active = s.id === skin;
            return (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => handlePreviewSelect(s.id)}
                className="flex cursor-pointer flex-col overflow-hidden text-left transition"
                style={{
                  backgroundColor: 'var(--skin-surface)',
                  color: 'var(--skin-ink)',
                  border: active
                    ? '3px solid var(--skin-accent)'
                    : '1.5px solid var(--skin-border)',
                  borderRadius: 'var(--skin-radius)',
                  boxShadow: active ? '0 0 0 2px var(--skin-accent)' : 'var(--skin-shadow)',
                }}
              >
                <div className="relative aspect-[9/16] w-full overflow-hidden bg-black/20">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={s.previewImage}
                    alt={`${s.label} full screen preview`}
                    className="h-full w-full object-cover object-top"
                  />
                  {active && (
                    <span
                      className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold uppercase shadow"
                      style={{
                        backgroundColor: 'var(--skin-accent)',
                        color: 'var(--skin-accent-ink)',
                      }}
                    >
                      <Check className="h-3.5 w-3.5 stroke-[3]" /> Selected
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col gap-1.5 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-base font-extrabold uppercase">{s.label}</span>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={s.icon192}
                      alt={`${s.label} app icon`}
                      className="h-6 w-6 rounded shadow-xs"
                    />
                  </div>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--skin-ink-muted)' }}>
                    {s.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Pinned Solid Footer */}
      <footer
        className="shrink-0 border-t px-4 py-3.5 sm:px-6"
        style={{ borderColor: 'var(--skin-border)', backgroundColor: 'var(--skin-bg)' }}
      >
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeMeta.icon192}
              alt=""
              aria-hidden="true"
              className="h-9 w-9 rounded-lg shadow"
            />
            <div className="text-left">
              <div className="text-xs font-extrabold uppercase">{activeMeta.label} Skin</div>
              <div className="text-[11px]" style={{ color: 'var(--skin-ink-muted)' }}>
                {activeMeta.tagline}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleConfirm}
            className="cursor-pointer px-6 py-3 text-xs font-extrabold tracking-wider uppercase shadow"
            style={{
              backgroundColor: 'var(--skin-accent)',
              color: 'var(--skin-accent-ink)',
              border: '1.5px solid var(--skin-border)',
              borderRadius: 'var(--skin-radius)',
            }}
          >
            Use {activeMeta.label}
          </button>
        </div>
      </footer>
    </div>
  );
}
