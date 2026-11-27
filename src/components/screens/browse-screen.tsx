'use client';

import { useMemo, useState } from 'react';
import type { Timer } from '@/core/types';
import type { CategoryMeta } from '@/data/presets';
import { useActiveSkin } from '@/skins/registry';

export function BrowseScreen({
  category,
  timers,
}: {
  category: CategoryMeta;
  timers: Timer[];
}) {
  const skin = useActiveSkin();
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return timers;
    return timers.filter(
      t =>
        t.name.toLowerCase().includes(q) ||
        t.description?.toLowerCase().includes(q) ||
        t.tags?.some(tag => tag.toLowerCase().includes(q))
    );
  }, [timers, searchQuery]);

  const Browse = skin.Browse;
  return (
    <Browse
      category={category}
      timers={filtered}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
    />
  );
}
