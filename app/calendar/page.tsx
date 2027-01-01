import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Info } from 'lucide-react';
import { HinduPanchangWidget } from '../components/HinduPanchangWidget';
import { WidgetErrorBoundary } from '../components/WidgetErrorBoundary';
import { NavbarBrand } from '../components/NavbarElements';
import { CitySearchModal } from '../components/CitySearchModal';
import { InstallAppButton } from '../components/InstallAppButton';
import { BackgroundAlertsSetup } from '@/src/components/BackgroundAlertsSetup';
import { Footer } from '@/src/components/Footer';
import { calculatePanchang, LocationCoordinates } from '@/src/lib/vedic-astronomy';
import { generateBreadcrumbSchema } from '@/src/lib/seo-schemas';
import { AdSlot } from '../components/AdSlot';

export const revalidate = 3600; // 1 hour ISR revalidation

const DEFAULT_NCR_LOCATION: LocationCoordinates = {
  name: 'New Delhi',
  country: 'India',
  latitude: 28.6692,
  longitude: 77.4538,
  timezone: 5.5,
  ianaTimezone: 'Asia/Kolkata',
  regionName: 'Delhi NCR',
};

export const metadata: Metadata = {
  title: 'Live Vedic Panchang & Tithi Calendar | Daily Tithi',
  description:
    'Real-time, sunrise-adjusted Vedic Panchang calendar with live Udaya Tithi, Nakshatra, Rahu Kaal, Choghadiya, Panchak status, and city-specific Shubh Muhurat timings.',
  alternates: {
    canonical: 'https://dailytithi.com/calendar',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://dailytithi.com/calendar',
    siteName: 'Daily Tithi',
    title: 'Live Vedic Panchang & Tithi Calendar | Daily Tithi',
    description:
      'Check live sunrise-adjusted Tithi, Nakshatra, Rahu Kaal, Choghadiya, and Shubh Muhurat for any city worldwide.',
    images: [
      {
        url: 'https://dailytithi.com/api/og?title=Live%20Tithi%20Calendar',
        width: 1200,
        height: 630,
        alt: 'Daily Tithi — Live Vedic Panchang Calendar',
        type: 'image/png',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Live Vedic Panchang & Tithi Calendar | Daily Tithi',
    description:
      'Check live sunrise-adjusted Tithi, Nakshatra, Rahu Kaal, Choghadiya, and Shubh Muhurat for any city worldwide.',
    images: ['https://dailytithi.com/api/og?title=Live%20Tithi%20Calendar'],
  },
};

export default function CalendarPage() {
  const now = new Date();
  const initialData = calculatePanchang(now, DEFAULT_NCR_LOCATION);

  const webAppSchema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        '@id': 'https://dailytithi.com/calendar#webapp',
        name: 'Daily Tithi Live Vedic Panchang Calendar',
        url: 'https://dailytithi.com/calendar',
        description:
          'Interactive Vedic Panchang calculator delivering real-time Udaya Tithi, Nakshatra, Rahu Kaal, Choghadiya, and city-specific solar horizon timings.',
        applicationCategory: 'LifestyleApplication',
        operatingSystem: 'Web, Android, iOS',
        browserRequirements: 'Requires JavaScript',
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
        publisher: { '@id': 'https://dailytithi.com/#organization' },
        isPartOf: { '@id': 'https://dailytithi.com/#website' },
      },
    ],
  };

  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: 'About Tithi', url: 'https://dailytithi.com' },
    { name: 'Live Calendar', url: 'https://dailytithi.com/calendar' },
  ]);

  return (
    <div className="min-h-dvh w-full max-w-full bg-[#050811] text-neutral-100 font-sans selection:bg-orange-500/30 selection:text-orange-200 overflow-x-clip touch-pan-y pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(webAppSchema).replace(/</g, '\\u003c'),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbSchema).replace(/</g, '\\u003c'),
        }}
      />

      {/* Ambient cosmic lighting */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10" aria-hidden="true">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[800px] h-[550px] rounded-full bg-[radial-gradient(ellipse_at_center,_rgba(245,158,11,0.18)_0%,_rgba(234,88,12,0.09)_45%,_transparent_70%)]" />
        <div className="absolute top-[350px] -right-32 w-[550px] h-[550px] rounded-full bg-[radial-gradient(circle,_rgba(147,51,234,0.10)_0%,_transparent_70%)]" />
      </div>

      {/* Top Calendar Utility Bar */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-[#070b16]/90 backdrop-blur-xl border-b border-[#162038]">
        <nav
          aria-label="Calendar navigation"
          className="max-w-6xl mx-auto px-2.5 sm:px-6 h-16 flex items-center justify-between gap-2"
        >
          <Link
            href="/calendar"
            className="flex items-center gap-2 sm:gap-3 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-xl"
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-2xl bg-gradient-to-br from-amber-500/20 via-orange-500/15 to-amber-500/10 border border-amber-500/40 flex items-center justify-center text-lg sm:text-xl shrink-0 shadow-[0_0_15px_rgba(245,158,11,0.3)] select-none">
              🕉️
            </div>
            <NavbarBrand />
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Link
              href="/"
              title="About Tithi & Calculation Guide"
              className="inline-flex items-center gap-1 px-2 sm:px-3 py-1.5 min-h-[44px] rounded-full bg-[#11192e] hover:bg-[#16213d] border border-[#233152] hover:border-amber-500/40 text-[11px] sm:text-xs font-semibold text-neutral-200 hover:text-amber-300 transition-colors shrink-0 whitespace-nowrap"
            >
              <Info size={13} className="text-amber-400 shrink-0" aria-hidden="true" />
              <span>About Tithi</span>
            </Link>

            <InstallAppButton className="min-h-[44px]" />

            <CitySearchModal />
          </div>
        </nav>
      </header>

      {/* Pure Interactive Calendar Workspace */}
      <main id="content" className="pt-16 sm:pt-20 pb-10 px-3 sm:px-6 max-w-6xl mx-auto text-center">
        <h1 className="sr-only">
          Live Vedic Panchang &amp; Tithi Calendar — Daily Tithi
        </h1>

        <AdSlot slot="header" />

        <div className="my-2 sm:my-4">
          <WidgetErrorBoundary>
            <HinduPanchangWidget
              initialData={initialData}
              initialLocation={DEFAULT_NCR_LOCATION}
              initialTimestamp={now.getTime()}
              hideHeaderInstallButton
            />
          </WidgetErrorBoundary>
        </div>

        <AdSlot slot="in-feed" categoryName="upcoming life milestone" />

        <div className="my-6 w-full max-w-5xl mx-auto text-left">
          <BackgroundAlertsSetup />
        </div>
      </main>

      <AdSlot slot="sticky-footer" />

      <Footer />
    </div>
  );
}
