import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Calendar, Globe, MapPin } from 'lucide-react';
import { TOP_CITIES, type CityConfig } from '@/src/lib/constants/cities';
import { CITIES } from '@/src/lib/cities';
import { fitMetaDescription } from '@/src/lib/seo-city-helpers';
import { Footer } from '@/src/components/Footer';

export const dynamic = 'force-static';

const DESCRIPTION = fitMetaDescription(
  'Browse Aaj Ka Panchang 2027 across 60+ Indian and global cities: local sunrise Aaj Ki Tithi, Rahu Kaal today, Choghadiya and Shubh Muhurat 2027.'
);

export const metadata: Metadata = {
  title: {
    absolute: 'All Cities Panchang Directory 2027 — Tithi & Rahu Kaal',
  },
  description: DESCRIPTION,
  alternates: {
    canonical: 'https://dailytithi.com/panchang',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://dailytithi.com/panchang',
    siteName: 'Daily Tithi',
    title: 'All Cities Panchang Directory 2027 — Tithi & Rahu Kaal',
    description: DESCRIPTION,
  },
};

type RegionBucket =
  | 'North India'
  | 'West & Central India'
  | 'South & East India'
  | 'Global Diaspora';

const NORTH_STATES = new Set([
  'Delhi NCR',
  'Uttar Pradesh',
  'Uttarakhand',
  'Punjab & Haryana',
  'Punjab',
  'Haryana',
  'Himachal Pradesh',
  'Rajasthan',
  'Jammu and Kashmir',
  'Bihar',
  'Jharkhand',
]);

const WEST_CENTRAL_STATES = new Set([
  'Maharashtra',
  'Gujarat',
  'Madhya Pradesh',
  'Chhattisgarh',
]);

function getBucket(city: CityConfig): RegionBucket {
  const meta = CITIES.find((c) => c.slug === city.slug);
  if (meta && meta.country !== 'India') return 'Global Diaspora';
  if (NORTH_STATES.has(city.state)) return 'North India';
  if (WEST_CENTRAL_STATES.has(city.state)) return 'West & Central India';
  return 'South & East India';
}

export default function AllCitiesPanchangDirectoryPage() {
  const allCities = Object.values(TOP_CITIES);
  const buckets: Record<RegionBucket, CityConfig[]> = {
    'North India': [],
    'West & Central India': [],
    'South & East India': [],
    'Global Diaspora': [],
  };

  for (const city of allCities) {
    buckets[getBucket(city)].push(city);
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': 'https://dailytithi.com/panchang#collection',
        url: 'https://dailytithi.com/panchang',
        name: 'All Cities Vedic Panchang Directory 2027',
        description: DESCRIPTION,
        isPartOf: { '@id': 'https://dailytithi.com/#website' },
        publisher: { '@id': 'https://dailytithi.com/#organization' },
        breadcrumb: { '@id': 'https://dailytithi.com/panchang#breadcrumb' },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': 'https://dailytithi.com/panchang#breadcrumb',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'About Tithi', item: 'https://dailytithi.com' },
          { '@type': 'ListItem', position: 2, name: 'All Cities Panchang', item: 'https://dailytithi.com/panchang' },
        ],
      },
    ],
  };

  const orderedBuckets: RegionBucket[] = [
    'North India',
    'West & Central India',
    'South & East India',
    'Global Diaspora',
  ];

  return (
    <div className="min-h-dvh w-full max-w-full bg-[#050811] text-neutral-100 font-sans overflow-x-clip pb-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      <header className="sticky top-0 z-50 bg-[#070b16]/90 backdrop-blur-xl border-b border-[#162038]">
        <nav aria-label="Primary" className="max-w-5xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-neutral-200 hover:text-amber-300 transition-colors min-h-[44px]"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span>About Tithi</span>
          </Link>

          <Link
            href="/calendar"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 text-xs font-extrabold"
          >
            <Calendar size={14} aria-hidden="true" />
            <span>Open Calendar</span>
          </Link>
        </nav>
      </header>

      <main className="max-w-5xl mx-auto px-3 sm:px-6 py-8 sm:py-12">
        <nav aria-label="Breadcrumb" className="mb-4 text-xs text-neutral-400 flex items-center gap-2">
          <Link href="/" className="hover:text-amber-300">Home</Link>
          <span aria-hidden="true">/</span>
          <span className="text-orange-400 font-semibold" aria-current="page">All Cities Panchang</span>
        </nav>

        <div className="mb-8">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/15 border border-sky-500/30 text-sky-300 text-xs font-semibold mb-3">
            <Globe size={13} aria-hidden="true" />
            <span>{allCities.length} Verified Coordinates</span>
          </div>
          <h1 className="font-outfit text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
            All Cities Aaj Ka Panchang Directory (2027)
          </h1>
          <p className="mt-2.5 text-sm sm:text-base text-neutral-300 max-w-2xl leading-relaxed">
            Select any city below for exact sunrise-adjusted Aaj Ki Tithi, Rahu Kaal today, Dina Mana Choghadiya, and regional Amanta or Purnimanta Panchang timings.
          </p>
        </div>

        <div className="space-y-8">
          {orderedBuckets.map((bucket) => {
            const list = buckets[bucket];
            if (list.length === 0) return null;
            return (
              <section key={bucket} className="p-5 sm:p-7 rounded-3xl bg-[#090e1a]/95 border border-[#1a2542]">
                <h2 className="font-outfit text-lg sm:text-xl font-bold text-amber-300 mb-4 flex items-center justify-between">
                  <span>{bucket}</span>
                  <span className="text-xs font-mono text-neutral-400">{list.length} cities</span>
                </h2>
                <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                  {list.map((city) => (
                    <Link
                      key={city.slug}
                      href={`/panchang/${city.slug}`}
                      prefetch={false}
                      className="p-3 rounded-xl bg-[#0e1629] hover:bg-[#15213d] border border-[#233152] hover:border-amber-500/40 transition-all flex items-start gap-2 min-h-[44px]"
                    >
                      <MapPin size={14} className="text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-white truncate">
                          {city.name} <span className="text-amber-300/85 font-devanagari">({city.hindiName})</span>
                        </div>
                        <div className="text-[11px] text-neutral-400 truncate">{city.state}</div>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </main>

      <Footer />
    </div>
  );
}
