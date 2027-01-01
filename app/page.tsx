import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Calendar, ArrowRight } from 'lucide-react';
import { AboutTithiHero } from './components/AboutTithiHero';
import { AboutTithiGuideSections } from './components/AboutTithiGuideSections';
import { LanguageDropdown } from './components/LanguageDropdown';
import { NavbarBrand } from './components/NavbarElements';
import { PwaColdStartRedirect } from './components/PwaColdStartRedirect';
import { Footer } from '@/src/components/Footer';
import { ABOUT_TITHI_FAQS } from '@/src/lib/about-tithi-data';

export const dynamic = 'force-static';

export const metadata: Metadata = {
  title: 'About Tithi — Vedic 30-Tithi Guide, Sunrise Rules & Live Panchang | Daily Tithi',
  description:
    'Learn what a Vedic Tithi is, why 12-degree Moon-Sun elongation ends mid-day instead of midnight, explore all 30 Shukla & Krishna Paksha Tithis, and launch the live sunrise-adjusted Panchang calendar.',
  keywords: [
    'What is a Tithi',
    'About Tithi',
    'All 30 Tithis list',
    'Shukla Paksha and Krishna Paksha',
    'Udaya Tithi meaning',
    'Why Tithi changes by city',
    'Ekadashi Parana Dashami Vedha',
    'Daily Tithi',
  ],
  alternates: {
    canonical: 'https://dailytithi.com',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://dailytithi.com',
    siteName: 'Daily Tithi',
    title: 'About Tithi — Complete 30-Tithi Guide & Live Panchang | Daily Tithi',
    description:
      'Master the 12-degree Moon-Sun Tithi calculation, all 30 Tithis, Udaya Tithi sunrise rules, and open the live city Panchang calendar.',
    images: [
      {
        url: 'https://dailytithi.com/images/about-tithi-poster-1x1.png',
        width: 640,
        height: 640,
        alt: 'Daily Tithi real-time sunrise-adjusted Panchang walkthrough preview',
        type: 'image/png',
      },
      {
        url: 'https://dailytithi.com/api/og?title=About%20Tithi',
        width: 1200,
        height: 630,
        alt: 'Daily Tithi — Vedic Tithi Guide & Live Panchang',
        type: 'image/png',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'About Tithi — Complete 30-Tithi Guide & Live Panchang | Daily Tithi',
    description:
      'Understand the 12-degree Moon-Sun Tithi formula, all 30 Tithis, and open the live sunrise-adjusted Panchang calendar.',
    images: ['https://dailytithi.com/api/og?title=About%20Tithi'],
  },
};

export default function AboutTithiHomePage() {
  const posterPath = path.join(process.cwd(), 'public', 'images', 'about-tithi-poster-1x1.png');
  const hasPoster = fs.existsSync(posterPath);

  const jsonLdGraph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': 'https://dailytithi.com/#webpage',
        url: 'https://dailytithi.com',
        name: 'About Tithi — Vedic 30-Tithi Guide, Sunrise Rules & Live Panchang | Daily Tithi',
        description:
          'Authoritative Vedic chronometry guide explaining the 12-degree Moon-Sun Tithi separation, Swiss Ephemeris local sunrise precision, all 30 Shukla and Krishna Paksha Tithis, Udaya Tithi rules, and Ekadashi Parana.',
        inLanguage: ['en', 'hi'],
        isPartOf: { '@id': 'https://dailytithi.com/#website' },
        about: { '@id': 'https://dailytithi.com/calendar#webapp' },
        publisher: { '@id': 'https://dailytithi.com/#organization' },
        primaryImageOfPage: {
          '@type': 'ImageObject',
          url: 'https://dailytithi.com/images/about-tithi-poster-1x1.png',
          width: 640,
          height: 640,
        },
        breadcrumb: { '@id': 'https://dailytithi.com/#breadcrumb' },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': 'https://dailytithi.com/#breadcrumb',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'About Tithi',
            item: 'https://dailytithi.com',
          },
        ],
      },
      {
        '@type': 'FAQPage',
        '@id': 'https://dailytithi.com/#faq',
        inLanguage: 'en',
        isPartOf: { '@id': 'https://dailytithi.com/#webpage' },
        mainEntity: ABOUT_TITHI_FAQS.map((item) => ({
          '@type': 'Question',
          name: item.questionEn,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answerEn,
          },
        })),
      },
    ],
  };

  return (
    <div className="min-h-dvh w-full max-w-full bg-[#050811] text-neutral-100 font-sans selection:bg-orange-500/30 selection:text-orange-200 overflow-x-clip pb-20">
      <PwaColdStartRedirect />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLdGraph).replace(/</g, '\\u003c'),
        }}
      />

      {/* Ambient radial celestial lighting */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10" aria-hidden="true">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[760px] h-[500px] rounded-full bg-[radial-gradient(ellipse_at_center,_rgba(245,158,11,0.16)_0%,_transparent_70%)]" />
        <div className="absolute top-[520px] -right-32 w-[520px] h-[520px] rounded-full bg-[radial-gradient(circle,_rgba(16,185,129,0.08)_0%,_transparent_70%)]" />
      </div>

      {/* Primary Navigation Header */}
      <header className="sticky top-0 z-50 bg-[#070b16]/90 backdrop-blur-xl border-b border-[#162038]">
        <nav
          aria-label="Primary"
          className="max-w-5xl mx-auto px-2.5 sm:px-6 h-16 flex items-center justify-between gap-2"
        >
          <Link
            href="/"
            className="flex items-center gap-2 sm:gap-3 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-xl"
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-2xl bg-gradient-to-br from-amber-500/20 via-orange-500/15 to-amber-500/10 border border-amber-500/40 flex items-center justify-center text-lg sm:text-xl shrink-0 shadow-[0_0_15px_rgba(245,158,11,0.3)] select-none">
              🕉️
            </div>
            <NavbarBrand />
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <LanguageDropdown />
            <Link
              href="/calendar"
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 min-h-[44px] rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 text-[11px] sm:text-xs font-extrabold shadow-[0_4px_15px_rgba(245,158,11,0.28)] transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              <Calendar size={13} className="shrink-0" aria-hidden="true" />
              <span className="hidden min-[380px]:inline">Open Calendar</span>
              <span className="min-[380px]:hidden">Calendar</span>
              <ArrowRight size={13} className="hidden sm:inline shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </nav>
      </header>

      {/* Main About Tithi Guide Content */}
      <main id="content" className="max-w-5xl mx-auto px-3 sm:px-6 py-6 sm:py-10">
        <AboutTithiHero hasPoster={hasPoster} />

        <AboutTithiGuideSections />
      </main>

      <Footer />
    </div>
  );
}
