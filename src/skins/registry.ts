'use client';

import { useEffect, useState } from 'react';
import { classicSkin } from './classic';
import type { SkinBundle } from './contracts';
import { useSkin } from './skin-provider';
import type { SkinId } from './types';

const cache: Partial<Record<SkinId, SkinBundle>> = {
  classic: classicSkin,
};

async function loadSkinBundle(id: SkinId): Promise<SkinBundle> {
  if (cache[id]) return cache[id]!;
  if (id === 'instrument') {
    const mod = await import('./instrument');
    cache.instrument = mod.instrumentSkin;
    return mod.instrumentSkin;
  }
  if (id === 'sketchbook') {
    const mod = await import('./sketchbook');
    cache.sketchbook = mod.sketchbookSkin;
    return mod.sketchbookSkin;
  }
  if (id === 'riso') {
    const mod = await import('./riso');
    cache.riso = mod.risoSkin;
    return mod.risoSkin;
  }
  return classicSkin;
}

export function useActiveSkin(): SkinBundle {
  const { skin } = useSkin();
  const [bundle, setBundle] = useState<SkinBundle>(() => cache[skin] ?? classicSkin);

  useEffect(() => {
    let cancelled = false;
    if (cache[skin]) {
      setBundle(cache[skin]!);
      return;
    }
    loadSkinBundle(skin).then(loaded => {
      if (!cancelled) setBundle(loaded);
    });
    return () => {
      cancelled = true;
    };
  }, [skin]);

  return bundle;
}
