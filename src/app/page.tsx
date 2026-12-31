import type { Metadata } from 'next';
import { LandingScreen } from '@/components/screens/landing-screen';
import { HIIT_FAQS } from '@/data/faqs';
import { ALL_PRESETS, CATEGORIES } from '@/data/presets';
import { buildFaqJsonLd, buildWebAppJsonLd } from '@/lib/json-ld';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

export default function HomePage() {
  const jsonLd = [buildWebAppJsonLd(), buildFaqJsonLd(HIIT_FAQS)];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <LandingScreen categories={CATEGORIES} featuredTimers={ALL_PRESETS.slice(0, 8)} />
    </>
  );
}
