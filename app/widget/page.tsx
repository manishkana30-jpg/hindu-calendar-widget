import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Code2 } from 'lucide-react';
import { WidgetBuilderClient } from '@/app/components/WidgetBuilderClient';
import { Footer } from '@/src/components/Footer';
import { fitMetaDescription } from '@/src/lib/seo-city-helpers';
import { generateBreadcrumbSchema } from '@/src/lib/seo-schemas';

export const revalidate = 86400;

const TITLE = 'Free Hindu Panchang Embed Widget for Temples & Blogs';
const DESCRIPTION = fitMetaDescription(
  'Generate a free responsive iframe Panchang widget showing live sunrise-adjusted Tithi, Sunrise/Sunset, Rahu Kaal, and Abhijit Muhurat in 4 languages for any website.'
);

export const metadata: Metadata = {
  title: {
    absolute: TITLE,
  },
  description: DESCRIPTION,
  alternates: {
    canonical: 'https://dailytithi.com/widget',
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: 'https://dailytithi.com/widget',
    title: TITLE,
    description: DESCRIPTION,
    siteName: 'Daily Tithi',
    images: [
      {
        url: 'https://dailytithi.com/api/og?city=delhi',
        width: 1200,
        height: 630,
        alt: TITLE,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
    images: ['https://dailytithi.com/api/og?city=delhi'],
  },
};

export default function WidgetBuilderPage() {
  const webAppSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    '@id': 'https://dailytithi.com/widget#webapp',
    name: TITLE,
    url: 'https://dailytithi.com/widget',
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'All',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'INR',
    },
    publisher: {
      '@id': 'https://dailytithi.com/#organization',
    },
  };

  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: 'Home', url: 'https://dailytithi.com' },
    { name: 'Calendar', url: 'https://dailytithi.com/calendar' },
    { name: 'Embed Widget', url: 'https://dailytithi.com/widget' },
  ]);

  return (
    <div className="min-h-dvh w-full max-w-full bg-[#050811] text-neutral-100 font-sans selection:bg-amber-500/30 selection:text-amber-200 overflow-x-clip touch-pan-y pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webAppSchema).replace(/</g, '\\u003c') }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema).replace(/</g, '\\u003c') }}
      />

      <header className="sticky top-0 z-40 bg-[#070b16]/90 backdrop-blur-xl border-b border-[#162038]">
        <nav className="max-w-6xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2">
          <Link href="/calendar" className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-lg shrink-0">
              🕉️
            </span>
            <div className="min-w-0">
              <span className="font-outfit font-extrabold text-sm sm:text-base text-white truncate block">
                Embed Panchang Widget
              </span>
              <span className="text-[10px] font-mono text-amber-400 truncate block">
                For Mandir, Astrology &amp; Community Websites
              </span>
            </div>
          </Link>

          <Link
            href="/calendar"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[40px] rounded-xl bg-[#11192e] hover:bg-[#16213d] border border-[#233152] text-xs font-semibold text-neutral-200"
          >
            <ArrowLeft size={13} aria-hidden="true" />
            <span>Live Calendar</span>
          </Link>
        </nav>
      </header>

      <main className="pt-8 pb-12 px-3 sm:px-6 max-w-6xl mx-auto space-y-8">
        <section className="text-center space-y-3 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 text-xs font-mono font-semibold">
            <Code2 size={13} aria-hidden="true" />
            <span>Zero API Keys • Lightweight Iframe Embed</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-extrabold text-white font-outfit leading-tight">
            Embed Live Vedic Panchang Widget on Your Website
          </h1>
          <p className="text-xs sm:text-base text-neutral-300 leading-relaxed">
            Pick your temple or city horizon, choose Light or Dark theme, select English, Hindi, Marathi, or Gujarati, and paste one iframe snippet.
          </p>
        </section>

        <WidgetBuilderClient />
      </main>

      <Footer />
    </div>
  );
}
