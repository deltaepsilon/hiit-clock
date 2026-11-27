import { calculateTotalSeconds, formatIsoDuration } from '@/core/timer-math';
import type { Timer } from '@/core/types';
import type { CategoryMeta } from '@/data/presets';

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.hiitclock.com').replace(/\/$/, '');

export function buildWebAppJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'HIIT Clock',
    url: SITE_URL,
    applicationCategory: 'HealthApplication',
    operatingSystem: 'Web, iOS, Android, macOS, Windows',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    description:
      'Free interval timer for HIIT, Tabata, Kettlebell, CrossFit, Powerlifting, Stronglifts, and custom workouts with audio chimes, flash alerts, and shareable timers.',
  };
}

export function buildCategoryJsonLd(category: CategoryMeta, timers: Timer[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `${category.name} Timers — HIIT Clock`,
    description: category.description,
    url: `${SITE_URL}/browse/${category.slug}`,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: timers.length,
      itemListElement: timers.slice(0, 50).map((t, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: t.name,
        url: `${SITE_URL}/t/${t.uid}/${t.id}`,
      })),
    },
  };
}

export function buildTimerJsonLd(timer: Timer) {
  const totalSeconds = calculateTotalSeconds(timer.periods);
  const url = `${SITE_URL}/t/${timer.uid}/${timer.id}`;

  return [
    {
      '@context': 'https://schema.org',
      '@type': 'HowTo',
      name: timer.name,
      description:
        timer.description ||
        `${timer.name} interval timer with ${timer.periods.length} periods.`,
      totalTime: formatIsoDuration(totalSeconds),
      url,
      step: timer.periods.map((p, idx) => ({
        '@type': 'HowToStep',
        position: idx + 1,
        name: p.name || (p.type === 'rest' ? 'Rest' : `Work ${idx + 1}`),
        text: `${p.type.toUpperCase()} for ${p.totalSeconds} seconds`,
      })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'HIIT Clock', item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: timer.name, item: url },
      ],
    },
  ];
}

export function buildFaqJsonLd(faqs: ReadonlyArray<{ question: string; answer: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(faq => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}
