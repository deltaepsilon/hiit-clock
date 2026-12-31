import type { NextConfig } from 'next';
import { EXERCISE_MODELS_URL } from './src/data/exercise-models';

const nextConfig: NextConfig = {
  output: 'standalone',
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'firebasestorage.googleapis.com',
      },
      {
        protocol: 'https',
        hostname: 'storage.googleapis.com',
      },
    ],
  },
  async headers() {
    return [
      ...['/history', '/admin/:path*'].map(source => ({
        source,
        headers: [{ key: 'X-Robots-Tag', value: 'noindex' }],
      })),
      {
        source: `${EXERCISE_MODELS_URL}/:path*`,
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        // scripts/build-exercise-models.ts writes these files already compressed.
        source: `${EXERCISE_MODELS_URL}/:path*.bin`,
        headers: [{ key: 'Content-Encoding', value: 'gzip' }],
      },
    ];
  },
};

export default nextConfig;
