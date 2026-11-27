import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/json-ld';

const DISALLOWED = ['/dashboard', '/settings', '/login', '/timer/create', '/timer/edit', '/api/'];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: DISALLOWED },
      { userAgent: 'Googlebot', allow: '/', disallow: DISALLOWED },
      { userAgent: 'GPTBot', allow: '/', disallow: DISALLOWED },
      { userAgent: 'OAI-SearchBot', allow: '/', disallow: DISALLOWED },
      { userAgent: 'ClaudeBot', allow: '/', disallow: DISALLOWED },
      { userAgent: 'PerplexityBot', allow: '/', disallow: DISALLOWED },
      { userAgent: 'Applebot-Extended', allow: '/', disallow: DISALLOWED },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
