import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BrowseScreen } from '@/components/screens/browse-screen';
import {
  CATEGORIES,
  getCategoryMeta,
  getPresetsByCategory,
  type CategorySlug,
} from '@/data/presets';
import { buildCategoryJsonLd } from '@/lib/json-ld';

export function generateStaticParams() {
  return CATEGORIES.map(c => ({ category: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  const meta = getCategoryMeta(category);
  if (!meta) return { title: 'Browse Timers' };
  return {
    title: `${meta.name} Timers`,
    description: meta.description,
    alternates: { canonical: `/browse/${meta.slug}` },
  };
}

export default async function BrowseCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const meta = getCategoryMeta(category);
  if (!meta) notFound();

  const timers = getPresetsByCategory(meta.slug as CategorySlug);
  const jsonLd = buildCategoryJsonLd(meta, timers);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <BrowseScreen category={meta} timers={timers} />
    </>
  );
}
