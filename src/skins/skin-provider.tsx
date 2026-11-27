'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { setSkinUserProperty, trackEvent } from '@/lib/analytics';
import {
  DEFAULT_SKIN,
  getSkinMeta,
  isSkinId,
  SKIN_CHOSEN_KEY,
  SKIN_STORAGE_KEY,
  type SkinId,
} from './types';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface SkinContextValue {
  skin: SkinId;
  setSkin: (next: SkinId) => void;
  hasChosenSkin: boolean;
  isPickerOpen: boolean;
  openSkinPicker: () => void;
  closeSkinPicker: () => void;
  confirmSkinChoice: (next: SkinId) => void;
  canInstallPwa: boolean;
  promptInstallPwa: () => Promise<void>;
}

const SkinContext = createContext<SkinContextValue>({
  skin: DEFAULT_SKIN,
  setSkin: () => {},
  hasChosenSkin: true,
  isPickerOpen: false,
  openSkinPicker: () => {},
  closeSkinPicker: () => {},
  confirmSkinChoice: () => {},
  canInstallPwa: false,
  promptInstallPwa: async () => {},
});

function syncPwaHeadForSkin(skinId: SkinId) {
  if (typeof document === 'undefined') return;
  const meta = getSkinMeta(skinId);

  const upsertLink = (rel: string, href: string) => {
    let el = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
    if (!el) {
      el = document.createElement('link');
      el.rel = rel;
      document.head.appendChild(el);
    }
    if (el.getAttribute('href') !== href) {
      el.setAttribute('href', href);
    }
  };

  upsertLink('manifest', `/manifest.webmanifest?skin=${skinId}`);
  upsertLink('apple-touch-icon', meta.icon192);
  upsertLink('icon', meta.icon192);

  let themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!themeMeta) {
    themeMeta = document.createElement('meta');
    themeMeta.name = 'theme-color';
    document.head.appendChild(themeMeta);
  }
  themeMeta.content = meta.themeColor;
}

export function SkinProvider({ children }: { children: ReactNode }) {
  const [skin, setSkinState] = useState<SkinId>(DEFAULT_SKIN);
  const [hasChosenSkin, setHasChosenSkin] = useState<boolean>(true);
  const [isPickerOpen, setIsPickerOpen] = useState<boolean>(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = params.get('skin');
    const fromStorage = window.localStorage.getItem(SKIN_STORAGE_KEY);
    const chosen = window.localStorage.getItem(SKIN_CHOSEN_KEY) === '1';

    const initial = isSkinId(fromQuery)
      ? fromQuery
      : isSkinId(fromStorage)
        ? fromStorage
        : DEFAULT_SKIN;

    setSkinState(initial);
    setHasChosenSkin(chosen || Boolean(fromStorage));
    document.documentElement.dataset.skin = initial;
    syncPwaHeadForSkin(initial);
    setSkinUserProperty(initial);

    // Register service worker for PWA installability & offline chime caching
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  const setSkin = useCallback((next: SkinId) => {
    setSkinState(prev => {
      if (prev !== next) {
        trackEvent('skin_change', { from_skin: prev, to_skin: next });
        setSkinUserProperty(next);
      }
      return next;
    });
    document.documentElement.dataset.skin = next;
    syncPwaHeadForSkin(next);
    try {
      window.localStorage.setItem(SKIN_STORAGE_KEY, next);
      window.localStorage.setItem(SKIN_CHOSEN_KEY, '1');
    } catch {
      // Ignore storage quota errors
    }
    setHasChosenSkin(true);
  }, []);

  const openSkinPicker = useCallback(() => setIsPickerOpen(true), []);
  const closeSkinPicker = useCallback(() => setIsPickerOpen(false), []);

  const confirmSkinChoice = useCallback(
    (next: SkinId) => {
      setSkin(next);
      setIsPickerOpen(false);
    },
    [setSkin]
  );

  const promptInstallPwa = useCallback(async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  }, [installPrompt]);

  const value = useMemo(
    () => ({
      skin,
      setSkin,
      hasChosenSkin,
      isPickerOpen,
      openSkinPicker,
      closeSkinPicker,
      confirmSkinChoice,
      canInstallPwa: Boolean(installPrompt),
      promptInstallPwa,
    }),
    [
      skin,
      setSkin,
      hasChosenSkin,
      isPickerOpen,
      openSkinPicker,
      closeSkinPicker,
      confirmSkinChoice,
      installPrompt,
      promptInstallPwa,
    ]
  );

  return <SkinContext.Provider value={value}>{children}</SkinContext.Provider>;
}

export function useSkin(): SkinContextValue {
  return useContext(SkinContext);
}
