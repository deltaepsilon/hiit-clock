import type { Metadata } from 'next';
import {
  Anton,
  Archivo,
  Bricolage_Grotesque,
  Doto,
  IBM_Plex_Mono,
  JetBrains_Mono,
  Oswald,
} from 'next/font/google';
import type { ReactNode } from 'react';
import { GoogleAnalytics } from '@/components/ga4';
import { AppProviders } from '@/components/providers';
import { SITE_URL } from '@/lib/json-ld';
import { DEFAULT_SKIN, SKIN_IDS, SKIN_STORAGE_KEY } from '@/skins/types';
import '@/styles/globals.css';

const oswald = Oswald({ subsets: ['latin'], weight: ['600', '700'], variable: '--font-oswald' });
const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-ibm-plex-mono',
});
const doto = Doto({ subsets: ['latin'], weight: ['700', '900'], variable: '--font-doto' });
const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  weight: ['500', '700', '800'],
  variable: '--font-bricolage',
});
const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['500', '700'],
  variable: '--font-jetbrains-mono',
});
const anton = Anton({ subsets: ['latin'], weight: ['400'], variable: '--font-anton' });
const archivo = Archivo({
  subsets: ['latin'],
  weight: ['500', '700', '900'],
  variable: '--font-archivo',
});

const fontClasses = [
  oswald.variable,
  ibmPlexMono.variable,
  doto.variable,
  bricolage.variable,
  jetbrainsMono.variable,
  anton.variable,
  archivo.variable,
].join(' ');

const skinBootstrapScript = `(function(){try{var v=${JSON.stringify(SKIN_IDS)};var q=new URLSearchParams(location.search).get('skin');var s=q&&v.indexOf(q)!==-1?q:localStorage.getItem(${JSON.stringify(SKIN_STORAGE_KEY)});document.documentElement.dataset.skin=(s&&v.indexOf(s)!==-1)?s:${JSON.stringify(DEFAULT_SKIN)};}catch(e){document.documentElement.dataset.skin=${JSON.stringify(DEFAULT_SKIN)};}})();`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'HIIT Clock — Free Interval Timer for HIIT, Tabata, Kettlebell & Custom Workouts',
    template: '%s — HIIT Clock',
  },
  description:
    'Free, ad-free interval timer for HIIT, Tabata, Kettlebell, CrossFit, Powerlifting, Stronglifts, and custom workouts.',
  alternates: { canonical: '/' },
  icons: { icon: '/images/favicon.ico' },
  openGraph: {
    type: 'website',
    siteName: 'HIIT Clock',
    title: 'HIIT Clock — Free Interval Timer',
    description:
      'Create, customize, and share interval timers for HIIT, Tabata, Kettlebell, CrossFit, and custom workouts.',
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-skin={DEFAULT_SKIN} className={fontClasses} suppressHydrationWarning>
      <head>
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="apple-touch-icon" href="/images/icons/skin-classic-192.png" />
        <meta name="theme-color" content="#3d3b3c" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content="HIIT Clock" />
        <script dangerouslySetInnerHTML={{ __html: skinBootstrapScript }} />
      </head>
      <body>
        <GoogleAnalytics />
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
