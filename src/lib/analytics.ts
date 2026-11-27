'use client';

import type { SkinId } from '@/skins/types';

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

export type AnalyticsEvent =
  | 'timer_start'
  | 'timer_complete'
  | 'timer_create'
  | 'timer_share'
  | 'skin_change';

export function trackEvent(event: AnalyticsEvent, params?: Record<string, string | number | boolean>) {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
  window.gtag('event', event, params ?? {});
}

export function setSkinUserProperty(skin: SkinId) {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
  window.gtag('set', 'user_properties', { skin });
}
