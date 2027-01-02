import type { MetadataRoute } from 'next';
import { TOP_CITIES } from '@/src/lib/constants/cities';
import { CITIES } from '@/src/lib/cities';
import { VRAT_DEFINITIONS } from '@/src/lib/vrat-data';
import { MUHURAT_CATEGORIES } from '@/src/lib/muhurat-data';
import { FESTIVAL_2027_DEFINITIONS } from '@/src/lib/festival-2027-data';

const METRO_SLUGS = new Set(CITIES.filter((c) => c.isMetro).map((c) => c.slug));

export const revalidate = 3600;

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://dailytithi.com';
  const currentDate = new Date().toISOString();

  const staticUrls: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified: currentDate,
      changeFrequency: 'weekly',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/calendar`,
      lastModified: currentDate,
      changeFrequency: 'hourly',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/panchang`,
      lastModified: currentDate,
      changeFrequency: 'daily',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${baseUrl}/privacy-policy`,
      lastModified: currentDate,
      changeFrequency: 'yearly',
      priority: 0.4,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: currentDate,
      changeFrequency: 'yearly',
      priority: 0.4,
    },
  ];

  // Dedicated Vrat & Festival Hubs (0.9 priority)
  const vratUrls: MetadataRoute.Sitemap = Object.values(VRAT_DEFINITIONS).map((vrat) => ({
    url: `${baseUrl}/vrat/${vrat.slug}`,
    lastModified: currentDate,
    changeFrequency: 'daily',
    priority: 0.9,
  }));

  // Dedicated Shubh Muhurat Hubs (0.9 priority)
  const muhuratUrls: MetadataRoute.Sitemap = Object.values(MUHURAT_CATEGORIES).map((muhurat) => ({
    url: `${baseUrl}/muhurat/${muhurat.slug}`,
    lastModified: currentDate,
    changeFrequency: 'weekly',
    priority: 0.9,
  }));

  // Canonical City Pages (0.8 for top metro cities, 0.7 for remaining cities)
  const cityUrls: MetadataRoute.Sitemap = Object.keys(TOP_CITIES).map((slug) => ({
    url: `${baseUrl}/panchang/${slug}`,
    lastModified: currentDate,
    changeFrequency: 'hourly',
    priority: METRO_SLUGS.has(slug) ? 0.8 : 0.7,
  }));

  // Regional City Pages (Hindi, Marathi, Gujarati) at 0.7
  const regionalCityUrls: MetadataRoute.Sitemap = ['hi', 'mr', 'gu'].flatMap((lang) =>
    Object.keys(TOP_CITIES).map((slug) => ({
      url: `${baseUrl}/${lang}/panchang/${slug}`,
      lastModified: currentDate,
      changeFrequency: 'hourly' as const,
      priority: 0.7,
    }))
  );

  const regionalCoreUrls: MetadataRoute.Sitemap = ['hi', 'mr', 'gu'].flatMap((lang) => {
    const entries: MetadataRoute.Sitemap = [
      {
        url: `${baseUrl}/${lang}/calendar`,
        lastModified: currentDate,
        changeFrequency: 'daily',
        priority: 0.9,
      },
      ...Object.values(VRAT_DEFINITIONS).map((vrat) => ({
        url: `${baseUrl}/${lang}/vrat/${vrat.slug}`,
        lastModified: currentDate,
        changeFrequency: 'weekly' as const,
        priority: 0.8,
      })),
      ...Object.values(MUHURAT_CATEGORIES).map((muhurat) => ({
        url: `${baseUrl}/${lang}/muhurat/${muhurat.slug}`,
        lastModified: currentDate,
        changeFrequency: 'monthly' as const,
        priority: 0.8,
      })),
    ];
    return entries;
  });

  const festivalUrls: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/hindu-calendar-2027`,
      lastModified: currentDate,
      changeFrequency: 'weekly',
      priority: 0.95,
    },
    {
      url: `${baseUrl}/tools/janma-tithi`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/widget`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    ...FESTIVAL_2027_DEFINITIONS.map((fest) => ({
      url: `${baseUrl}/festival/${fest.slug}`,
      lastModified: currentDate,
      changeFrequency: 'weekly' as const,
      priority: 0.9,
    })),
  ];

  return [
    ...staticUrls,
    ...vratUrls,
    ...muhuratUrls,
    ...festivalUrls,
    ...cityUrls,
    ...regionalCityUrls,
    ...regionalCoreUrls,
  ];
}
