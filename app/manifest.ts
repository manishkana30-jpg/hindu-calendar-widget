import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Daily Tithi — Live Vedic Panchang Calendar',
    short_name: 'Daily Tithi',
    description:
      'Sunrise-adjusted Vedic Panchang, Tithi, Rahu Kaal, Choghadiya, and Shubh Muhurat calendar.',
    start_url: '/calendar?source=pwa',
    scope: '/',
    id: '/calendar',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#050811',
    theme_color: '#090e1a',
    prefer_related_applications: false,
    icons: [
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    categories: ['utilities', 'lifestyle', 'productivity'],
  };
}
