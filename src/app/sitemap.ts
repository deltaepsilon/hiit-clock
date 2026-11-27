import type { MetadataRoute } from 'next';
import { ALL_PRESETS, CATEGORIES } from '@/data/presets';
import { SITE_URL } from '@/lib/json-ld';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: 'weekly', priority: 1.0 },
    { url: `${SITE_URL}/support`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
  ];

  const categoryRoutes: MetadataRoute.Sitemap = CATEGORIES.map(cat => ({
    url: `${SITE_URL}/browse/${cat.slug}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  const presetRoutes: MetadataRoute.Sitemap = ALL_PRESETS.map(timer => ({
    url: `${SITE_URL}/t/${timer.uid}/${timer.id}`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority: 0.7,
  }));

  return [...staticRoutes, ...categoryRoutes, ...presetRoutes];
}
