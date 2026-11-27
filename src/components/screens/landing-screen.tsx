'use client';

import { useAuth } from '@/core/auth-provider';
import type { Timer } from '@/core/types';
import type { CategoryMeta } from '@/data/presets';
import { useActiveSkin } from '@/skins/registry';

export function LandingScreen({
  categories,
  featuredTimers,
}: {
  categories: readonly CategoryMeta[];
  featuredTimers: Timer[];
}) {
  const skin = useActiveSkin();
  const { user } = useAuth();
  const Landing = skin.Landing;
  return (
    <Landing
      categories={categories}
      featuredTimers={featuredTimers}
      isSignedIn={Boolean(user)}
    />
  );
}
