import { NextRequest, NextResponse } from 'next/server';
import { DEFAULT_SKIN, getSkinMeta, isSkinId } from '@/skins/types';

export function GET(request: NextRequest) {
  const param = request.nextUrl.searchParams.get('skin');
  const skinId = isSkinId(param) ? param : DEFAULT_SKIN;
  const meta = getSkinMeta(skinId);

  const manifest = {
    name: 'HIIT Clock',
    short_name: 'HIIT Clock',
    description: 'Free interval timer for HIIT, Tabata, Kettlebell, CrossFit, and custom workouts.',
    start_url: `/dashboard?source=pwa&skin=${skinId}`,
    scope: '/',
    display: 'standalone',
    orientation: 'any',
    background_color: meta.backgroundColor,
    theme_color: meta.themeColor,
    icons: [
      {
        src: meta.icon192,
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any maskable',
      },
      {
        src: meta.icon512,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any maskable',
      },
    ],
  };

  return new NextResponse(JSON.stringify(manifest, null, 2), {
    headers: {
      'Content-Type': 'application/manifest+json; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  });
}
