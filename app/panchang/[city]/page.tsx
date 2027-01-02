import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MapPin, Compass, Sun, Moon, ArrowLeft, Clock, ShieldAlert, Calendar } from 'lucide-react';
import { TOP_CITIES, getCityConfig } from '@/src/lib/constants/cities';
import { calculatePanchang } from '@/src/lib/vedic-astronomy';
import {
  buildCityLocation,
  buildCitySeoDescription,
  buildCitySeoTitle,
  computeCity7DaySchedule,
  getCityRegionalInfo,
  getPostSunriseServerTimestamp,
} from '@/src/lib/seo-city-helpers';
import { HinduPanchangWidget } from '@/app/components/HinduPanchangWidget';
import { WidgetErrorBoundary } from '@/app/components/WidgetErrorBoundary';
import { Footer } from '@/src/components/Footer';
import { CitySearchModal } from '@/app/components/CitySearchModal';
import { generateBreadcrumbSchema } from '@/src/lib/seo-schemas';

// ── Next.js 15 Incremental Static Regeneration (ISR) ──
export const revalidate = 3600;
export const dynamicParams = true;

interface PageProps {
  params: Promise<{ city: string }>;
}

export async function generateStaticParams() {
  return Object.keys(TOP_CITIES).map((slug) => ({
    city: slug,
  }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { city: citySlug } = await params;
  const city = getCityConfig(citySlug);

  if (!city) {
    return {
      title: 'City Panchang Not Found',
      description: 'The requested city coordinates could not be located in our Vedic database.',
    };
  }

  const title = buildCitySeoTitle(city.name);
  const description = buildCitySeoDescription(city);
  const canonicalUrl = `https://dailytithi.com/panchang/${city.slug}`;
  const ogImageUrl = `https://dailytithi.com/api/og?city=${city.slug}`;

  return {
    title: {
      absolute: title,
    },
    description,
    keywords: [
      `Aaj Ka Panchang ${city.name}`,
      `Aaj Ki Tithi ${city.name}`,
      `Rahu Kaal today ${city.name}`,
      `Abhijit Muhurat ${city.name}`,
      `Shubh Muhurat 2027 ${city.name}`,
      `${city.name} Sunrise Sunset`,
      `${city.hindiName} पंचांग`,
    ],
    alternates: {
      canonical: canonicalUrl,
      languages: {
        en: `https://dailytithi.com/panchang/${city.slug}`,
        hi: `https://dailytithi.com/hi/panchang/${city.slug}`,
        mr: `https://dailytithi.com/mr/panchang/${city.slug}`,
        gu: `https://dailytithi.com/gu/panchang/${city.slug}`,
        'x-default': `https://dailytithi.com/panchang/${city.slug}`,
      },
    },
    openGraph: {
      type: 'website',
      locale: 'en_US',
      url: canonicalUrl,
      title,
      description,
      siteName: 'Daily Tithi',
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `${city.name} Aaj Ka Panchang & Rahu Kaal Preview Card`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function CityPanchangPage({ params }: PageProps) {
  const { city: citySlug } = await params;
  const city = getCityConfig(citySlug);

  if (!city) {
    notFound();
  }

  const cityLocation = buildCityLocation(city);
  const serverNoon = getPostSunriseServerTimestamp(cityLocation.ianaTimezone);
  const panchang = calculatePanchang(serverNoon, cityLocation);
  const forecast7Days = computeCity7DaySchedule(cityLocation, serverNoon, 'en-US');
  const regionalInfo = getCityRegionalInfo(city);

  const formattedDate = serverNoon.toLocaleDateString('en-US', {
    timeZone: cityLocation.ianaTimezone || 'Asia/Kolkata',
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const popularCities = Object.values(TOP_CITIES)
    .filter((c) => c.slug !== city.slug)
    .slice(0, 12);

  const udayaName = panchang.udayaTithi?.name || panchang.tithi.name;
  const udayaPaksha = panchang.udayaTithi?.paksha || panchang.tithi.paksha;
  const udayaEnd = panchang.udayaTithi?.endTime || panchang.tithi.endTime;
  const rahuStart = panchang.muhurats?.rahuKaal?.start || '09:00 AM';
  const rahuEnd = panchang.muhurats?.rahuKaal?.end || '10:30 AM';
  const abhijitStart = panchang.muhurats?.abhijitMuhurat?.start || '11:45 AM';
  const abhijitEnd = panchang.muhurats?.abhijitMuhurat?.end || '12:35 PM';

  const cityFaqs = [
    {
      q: `What is today's Tithi in ${city.name}?`,
      a: `Today (${formattedDate}) in ${city.name}, Aaj Ki Tithi at sunrise (Udaya Tithi) is ${udayaName} in ${udayaPaksha} Paksha, ending around ${udayaEnd}.`,
    },
    {
      q: `What time is Rahu Kaal in ${city.name} today?`,
      a: `Rahu Kaal today in ${city.name} runs from ${rahuStart} to ${rahuEnd}, derived directly from ${city.name}'s local sunrise (${panchang.sunrise}) and sunset (${panchang.sunset}).`,
    },
    {
      q: `What is sunrise and Abhijit Muhurat time in ${city.name}?`,
      a: `Sunrise in ${city.name} is at ${panchang.sunrise} (sunset at ${panchang.sunset}), placing today's auspicious Abhijit Muhurat window between ${abhijitStart} and ${abhijitEnd}.`,
    },
  ];

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: cityFaqs.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  };

  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: 'Home', url: 'https://dailytithi.com' },
    { name: 'All Cities Panchang', url: 'https://dailytithi.com/panchang' },
    { name: city.name, url: `https://dailytithi.com/panchang/${city.slug}` },
  ]);

  return (
    <div className="min-h-dvh w-full max-w-full bg-[#050811] text-neutral-100 font-sans selection:bg-orange-500/30 selection:text-orange-200 overflow-x-clip touch-pan-y pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema).replace(/</g, '\\u003c') }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema).replace(/</g, '\\u003c') }}
      />

      {/* Ambient radial lighting */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10" aria-hidden="true">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[800px] h-[550px] rounded-full bg-[radial-gradient(ellipse_at_center,_rgba(245,158,11,0.18)_0%,_rgba(234,88,12,0.09)_45%,_transparent_70%)]" />
        <div className="absolute top-[350px] -right-32 w-[600px] h-[600px] rounded-full bg-[radial-gradient(circle,_rgba(147,51,234,0.10)_0%,_transparent_70%)]" />
      </div>

      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-[#070b16]/90 backdrop-blur-xl border-b border-[#162038]">
        <nav className="max-w-6xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Link
              href="/calendar"
              className="w-9 h-9 rounded-2xl bg-gradient-to-br from-amber-500/20 via-orange-500/15 to-amber-500/10 border border-amber-500/40 flex items-center justify-center text-xl shrink-0 shadow-[0_0_15px_rgba(245,158,11,0.3)] select-none"
            >
              🕉️
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-xs sm:text-base font-extrabold tracking-tight text-white block leading-snug truncate">
                  {city.name} ({city.hindiName}) Panchang
                </span>
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-950/90 border border-emerald-400/50 text-emerald-300 text-[9px] font-mono font-bold select-none shrink-0">
                  <span className="relative flex h-1.5 w-1.5 shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-400" />
                  </span>
                  <span>LIVE</span>
                </span>
              </div>
              <span className="text-[9px] sm:text-[10px] text-orange-400 font-mono tracking-wider uppercase block truncate">
                {city.state}, {cityLocation.country} • Vedic Astrometry
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <CitySearchModal />
            <Link
              href="/calendar"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] rounded-full bg-[#11192e] hover:bg-[#16213d] border border-[#233152] text-xs font-semibold text-neutral-300 hover:text-white transition-colors shrink-0"
            >
              <ArrowLeft size={13} aria-hidden="true" />
              <span className="hidden sm:inline">Live Calendar</span>
            </Link>
          </div>
        </nav>
      </header>

      {/* Main Content */}
      <main className="pt-20 sm:pt-24 pb-12 sm:pb-16 px-3 sm:px-6 max-w-6xl mx-auto text-center">
        <nav aria-label="Breadcrumb" className="mb-4 text-xs text-neutral-400 flex items-center justify-center gap-2">
          <Link href="/" className="hover:text-amber-300">Home</Link>
          <span aria-hidden="true">/</span>
          <Link href="/panchang" className="hover:text-amber-300">Panchang</Link>
          <span aria-hidden="true">/</span>
          <span className="text-orange-400 font-semibold">{city.name}</span>
        </nav>

        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-orange-500/15 via-amber-500/10 to-orange-500/15 border border-orange-500/30 text-orange-300 text-[11px] sm:text-xs font-bold mb-3 backdrop-blur-md">
          <MapPin size={13} className="text-amber-400 shrink-0" aria-hidden="true" />
          <span>{city.name} ({city.hindiName}), {city.state} • {city.latitude.toFixed(2)}°N, {city.longitude.toFixed(2)}°E</span>
        </div>

        <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-white mb-2 leading-tight font-outfit">
          Today&apos;s Tithi &amp; Aaj Ka Panchang in {city.name}{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-amber-300 to-amber-500 font-devanagari">
            ({city.hindiName})
          </span>
        </h1>

        <p className="text-xs sm:text-sm md:text-base text-neutral-300 max-w-2xl mx-auto mb-4 leading-relaxed px-2">
          Post-sunrise Vedic timings for {city.name}, {city.state} on {formattedDate}: live Aaj Ki Tithi ({udayaName}), Rahu Kaal today ({rahuStart} – {rahuEnd}), Abhijit Muhurat, and Dina Mana Choghadiya.
        </p>

        {/* Live Widget anchored at post-sunrise server timestamp to avoid 05:30 AM contradictions */}
        <div className="my-4 sm:my-6">
          <WidgetErrorBoundary>
            <HinduPanchangWidget
              initialCity={city}
              initialLocation={cityLocation}
              initialData={panchang}
              initialTimestamp={serverNoon.getTime()}
              isCityPage={true}
              initialLanguage="en"
            />
          </WidgetErrorBoundary>
        </div>

        {/* City-Specific Meridian & Regional Calendar Tradition */}
        <section className="mt-8 text-left max-w-5xl mx-auto p-4 sm:p-7 rounded-3xl bg-gradient-to-br from-[#11192e]/90 via-[#090e1a]/95 to-[#11192e]/90 border border-[#1e2d4d] shadow-xl backdrop-blur-md space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-500/20 border border-amber-500/35 flex items-center justify-center text-amber-400 shrink-0">
              <Compass size={20} aria-hidden="true" />
            </div>
            <div>
              <span className="text-xs font-mono text-amber-400 tracking-wider uppercase font-semibold">
                {regionalInfo.systemName} Tradition • {city.timezone}
              </span>
              <h2 className="text-[clamp(1.15rem,4vw,1.65rem)] font-bold text-white leading-snug font-outfit">
                Why {city.name} ({city.hindiName}) Sunrise &amp; Panchang Timings Shift
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-4 text-xs font-mono">
            <div className="p-3.5 rounded-xl bg-gradient-to-br from-[#1c1202]/90 to-[#120a02]/90 border border-amber-500/35">
              <div className="flex items-center gap-1.5 text-amber-400 mb-1">
                <Sun size={14} aria-hidden="true" />
                <span className="font-bold">Local Sunrise</span>
              </div>
              <span className="text-base font-bold text-amber-100 whitespace-nowrap tabular-nums">{panchang.sunrise}</span>
            </div>

            <div className="p-3.5 rounded-xl bg-gradient-to-br from-[#1a0818]/90 to-[#120614]/90 border border-purple-500/35">
              <div className="flex items-center gap-1.5 text-purple-400 mb-1">
                <Moon size={14} aria-hidden="true" />
                <span className="font-bold">Local Sunset</span>
              </div>
              <span className="text-base font-bold text-purple-100 whitespace-nowrap tabular-nums">{panchang.sunset}</span>
            </div>

            <div className="p-3.5 rounded-xl bg-gradient-to-br from-[#1a0509]/90 to-[#120306]/90 border border-rose-500/35">
              <div className="flex items-center gap-1.5 text-rose-400 mb-1">
                <ShieldAlert size={14} aria-hidden="true" />
                <span className="font-bold">Rahu Kaal Today</span>
              </div>
              <span className="text-base font-bold text-rose-300 whitespace-nowrap tabular-nums">
                {rahuStart} – {rahuEnd}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-gradient-to-br from-[#021810]/90 to-[#02100b]/90 border border-emerald-500/35">
              <div className="flex items-center gap-1.5 text-emerald-400 mb-1">
                <Clock size={14} aria-hidden="true" />
                <span className="font-bold">Abhijit Muhurat</span>
              </div>
              <span className="text-base font-bold text-emerald-300 whitespace-nowrap tabular-nums">
                {abhijitStart} – {abhijitEnd}
              </span>
            </div>
          </div>

          <div className="space-y-3 text-xs sm:text-sm text-neutral-300 leading-relaxed">
            <p>{regionalInfo.meridianSummary}</p>
            <p>
              <strong>Regional Meridian Comparison:</strong> {regionalInfo.delhiDeltaSummary} {regionalInfo.varanasiDeltaSummary}
            </p>
            <p>
              <strong>{regionalInfo.systemName} Calendar Convention ({regionalInfo.systemHindi}):</strong> {regionalInfo.systemExplanation}
            </p>
          </div>
        </section>

        {/* City-Specific 7-Day Tithi & Rahu Kaal Table */}
        <section className="mt-8 text-left max-w-5xl mx-auto p-4 sm:p-7 rounded-3xl bg-[#090e1a]/95 border border-[#1a2542] shadow-xl">
          <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
            <div className="flex items-center gap-2.5">
              <Calendar size={20} className="text-amber-400 shrink-0" aria-hidden="true" />
              <h2 className="font-outfit text-lg sm:text-2xl font-bold text-white">
                7-Day {city.name} Aaj Ki Tithi &amp; Rahu Kaal Schedule
              </h2>
            </div>
            <span className="text-xs font-mono text-amber-300 bg-amber-500/10 px-2.5 py-1 rounded-full border border-amber-500/25">
              Shubh Muhurat 2027 Ready
            </span>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-label={`7-day Tithi and Rahu Kaal schedule for ${city.name}`}
            className="relative w-full overflow-x-auto overscroll-x-contain [touch-action:pan-x_pan-y] rounded-2xl border border-[#1e2d4f] bg-[#070b16]"
          >
            <table className="min-w-[640px] w-full text-left text-xs sm:text-sm border-separate border-spacing-0">
              <caption className="sr-only">
                Upcoming 7 days of sunrise-adjusted Udaya Tithi, Nakshatra, Sunrise, Sunset, and Rahu Kaal timings calculated specifically for {city.name}.
              </caption>
              <thead className="bg-[#0e1629] text-neutral-300 font-bold text-[10px] sm:text-xs uppercase tracking-wider font-outfit">
                <tr>
                  <th scope="col" className="py-3 px-3.5 sticky left-0 z-20 bg-[#0e1629] border-b border-r border-[#1e2d4f]">Date</th>
                  <th scope="col" className="py-3 px-3.5 border-b border-[#1e2d4f]">Udaya Tithi</th>
                  <th scope="col" className="py-3 px-3.5 border-b border-[#1e2d4f]">Nakshatra</th>
                  <th scope="col" className="py-3 px-3.5 border-b border-[#1e2d4f]">Sunrise / Sunset</th>
                  <th scope="col" className="py-3 px-3.5 border-b border-[#1e2d4f]">Rahu Kaal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#162038] tabular-nums">
                {forecast7Days.map((row) => (
                  <tr key={row.isoDate} className="hover:bg-[#10182d] transition-colors">
                    <th scope="row" className="py-2.5 px-3.5 sticky left-0 z-10 bg-[#090e1a] border-b border-r border-[#162038] whitespace-nowrap font-bold text-white text-left">
                      <span>{row.dateLabel}</span>{' '}
                      <span className="text-amber-400 font-normal">({row.weekday})</span>
                    </th>
                    <td className="py-2.5 px-3.5 border-b border-[#162038] whitespace-nowrap text-amber-200 font-semibold">
                      {row.paksha} {row.tithi}
                    </td>
                    <td className="py-2.5 px-3.5 border-b border-[#162038] whitespace-nowrap text-neutral-200">
                      {row.nakshatra}
                    </td>
                    <td className="py-2.5 px-3.5 border-b border-[#162038] whitespace-nowrap font-mono text-xs text-neutral-300">
                      {row.sunrise} / {row.sunset}
                    </td>
                    <td className="py-2.5 px-3.5 border-b border-[#162038] whitespace-nowrap font-mono text-xs text-rose-300 font-semibold">
                      {row.rahuKaal}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 pt-3 border-t border-[#162038] flex flex-wrap items-center gap-3 text-xs text-neutral-300">
            <Link href="/" className="text-amber-300 hover:text-amber-200 font-semibold hover:underline underline-offset-4">
              How Tithi &amp; Panchang Are Calculated (About Tithi)
            </Link>
            <span aria-hidden="true" className="text-neutral-600">•</span>
            <Link href="/calendar" className="text-emerald-300 hover:text-emerald-200 font-semibold hover:underline underline-offset-4">
              Open Interactive Live Calendar
            </Link>
            <span aria-hidden="true" className="text-neutral-600">•</span>
            <Link href="/panchang" className="text-sky-300 hover:text-sky-200 font-semibold hover:underline underline-offset-4">
              Browse All {Object.keys(TOP_CITIES).length} Cities Directory
            </Link>
          </div>
        </section>

        {/* City-Specific 3 FAQs */}
        <section className="mt-8 text-left max-w-5xl mx-auto">
          <h2 className="text-[clamp(1.15rem,4vw,1.65rem)] font-bold text-white mb-4 font-outfit">
            {city.name} ({city.hindiName}) Panchang FAQs
          </h2>
          <div className="space-y-3">
            {cityFaqs.map((faq) => (
              <details key={faq.q} className="group p-4 rounded-2xl bg-[#090e1a]/90 border border-[#1a2542] open:border-amber-500/40 shadow-sm">
                <summary className="font-semibold text-white text-sm sm:text-base cursor-pointer list-none flex items-center justify-between gap-2">
                  <span>{faq.q}</span>
                  <span className="text-amber-400 group-open:rotate-180 transition-transform shrink-0" aria-hidden="true">▼</span>
                </summary>
                <p className="mt-3 text-xs sm:text-sm text-neutral-300 leading-relaxed">{faq.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Curated City Internal Linking (12 Popular Cities + Directory Link) */}
        <section className="mt-8 text-left max-w-5xl mx-auto p-4 sm:p-6 rounded-3xl bg-[#07132b]/80 border border-sky-500/30">
          <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
            <h2 className="text-base sm:text-lg font-bold text-white font-outfit">
              Major Cities Panchang
            </h2>
            <Link href="/panchang" className="text-xs font-semibold text-sky-300 hover:underline underline-offset-4">
              View All {Object.keys(TOP_CITIES).length} Cities →
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {popularCities.map((c) => (
              <Link
                key={c.slug}
                href={`/panchang/${c.slug}`}
                prefetch={false}
                className="px-3 py-2 min-h-[44px] flex items-center rounded-xl bg-[#0a1838]/70 hover:bg-[#122554] border border-sky-500/25 hover:border-sky-400/60 text-xs text-neutral-200 hover:text-sky-200 transition-all"
              >
                📍 {c.name} ({c.hindiName})
              </Link>
            ))}
          </div>
        </section>
      </main>

      <Footer cityName={city.name} />
    </div>
  );
}
