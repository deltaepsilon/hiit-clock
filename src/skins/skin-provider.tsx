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
import { DEFAULT_SKIN, isSkinId, SKIN_STORAGE_KEY, type SkinId } from './types';

interface SkinContextValue {
  skin: SkinId;
  setSkin: (next: SkinId) => void;
}

const SkinContext = createContext<SkinContextValue>({
  skin: DEFAULT_SKIN,
  setSkin: () => {},
});

export function SkinProvider({ children }: { children: ReactNode }) {
  const [skin, setSkinState] = useState<SkinId>(DEFAULT_SKIN);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = params.get('skin');
    const fromStorage = window.localStorage.getItem(SKIN_STORAGE_KEY);
    const initial = isSkinId(fromQuery)
      ? fromQuery
      : isSkinId(fromStorage)
        ? fromStorage
        : DEFAULT_SKIN;
    setSkinState(initial);
    document.documentElement.dataset.skin = initial;
  }, []);

  const setSkin = useCallback((next: SkinId) => {
    setSkinState(next);
    document.documentElement.dataset.skin = next;
    try {
      window.localStorage.setItem(SKIN_STORAGE_KEY, next);
    } catch {
      // Ignore storage quota / private mode errors
    }
  }, []);

  const value = useMemo(() => ({ skin, setSkin }), [skin, setSkin]);
  return <SkinContext.Provider value={value}>{children}</SkinContext.Provider>;
}

export function useSkin(): SkinContextValue {
  return useContext(SkinContext);
}
