'use client';

import type { FaqItem } from '@/data/faqs';
import { useActiveSkin } from '@/skins/registry';

export function SupportScreen({ faqs }: { faqs: readonly FaqItem[] }) {
  const skin = useActiveSkin();
  const Support = skin.Support;
  return <Support faqs={faqs} />;
}
