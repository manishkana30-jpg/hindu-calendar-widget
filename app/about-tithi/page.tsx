import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { AboutTithiHero } from '@/app/components/AboutTithiHero';
import { AboutTithiGuideSections } from '@/app/components/AboutTithiGuideSections';
import { LanguageDropdown } from '@/app/components/LanguageDropdown';
import { CitySearchModal } from '@/app/components/CitySearchModal';
import { Footer } from '@/src/components/Footer';
import { ABOUT_TITHI_FAQS } from '@/src/lib/about-tithi-data';

export const dynamic = 'force-static';

export const metadata: Metadata = {
  title: 'What Is a Tithi? Complete 30-Tithi Vedic Guide & Sunrise Rules | Daily Tithi',
  description:
    'Learn what a Vedic Tithi is, why 12-degree Moon-Sun elongation ends mid-day instead of midnight, explore all 30 Shukla & Krishna Paksha Tithis, and understand Udaya Tithi sunrise rules.',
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
    canonical: 'https://dailytithi.com/about-tithi',
  },
  openGraph: {
    type: 'article',
    locale: 'en_US',
    url: 'https://dailytithi.com/about-tithi',
    siteName: 'Daily Tithi',
    title: 'What Is a Tithi? Complete 30-Tithi Vedic Guide & Sunrise Rules',
    description:
      'Learn what a Vedic Tithi is, explore all 30 Shukla and Krishna Paksha Tithis, and understand Udaya Tithi, Dashami Vedha, and city-specific Rahu Kaal shifts.',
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
        alt: 'About Tithi — Complete 30-Tithi Guide & Dharma Shastra Rules',
        type: 'image/png',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'What Is a Tithi? Complete 30-Tithi Vedic Guide & Sunrise Rules',
    description:
      'Master the 12-degree Moon-Sun Tithi formula, all 30 Tithis, and Udaya Tithi sunrise determination rules across global cities.',
    images: ['https://dailytithi.com/api/og?title=About%20Tithi'],
  },
};

export default function AboutTithiPage() {
  const posterPath = path.join(process.cwd(), 'public', 'images', 'about-tithi-poster-1x1.png');
  const hasPoster = fs.existsSync(posterPath);

  const jsonLdGraph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': 'https://dailytithi.com/about-tithi#webpage',
        url: 'https://dailytithi.com/about-tithi',
        name: 'What Is a Tithi? Complete 30-Tithi Vedic Guide & Sunrise Rules | Daily Tithi',
        description:
          'Authoritative Vedic chronometry guide explaining the 12-degree Moon-Sun Tithi separation, all 30 Shukla and Krishna Paksha Tithis, Udaya Tithi sunrise rules, Dashami Vedha, and Ekadashi Parana.',
        inLanguage: ['en', 'hi'],
        isPartOf: { '@id': 'https://dailytithi.com/#website' },
        about: { '@id': 'https://dailytithi.com/#webapp' },
        publisher: { '@id': 'https://dailytithi.com/#organization' },
        primaryImageOfPage: {
          '@type': 'ImageObject',
          url: 'https://dailytithi.com/images/about-tithi-poster-1x1.png',
          width: 640,
          height: 640,
        },
        breadcrumb: { '@id': 'https://dailytithi.com/about-tithi#breadcrumb' },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': 'https://dailytithi.com/about-tithi#breadcrumb',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: 'https://dailytithi.com',
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'About Tithi',
            item: 'https://dailytithi.com/about-tithi',
          },
        ],
      },
      {
        '@type': 'FAQPage',
        '@id': 'https://dailytithi.com/about-tithi#faq',
        inLanguage: 'en',
        isPartOf: { '@id': 'https://dailytithi.com/about-tithi#webpage' },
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
    <div className="min-h-dvh w-full max-w-full bg-[#050811] text-neutral-100 font-sans selection:bg-orange-500/30 selection:text-orange-200 overflow-x-clip pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLdGraph).replace(/</g, '\\u003c'),
        }}
      />

      {/* Ambient radial celestial lighting */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10" aria-hidden="true">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[720px] h-[480px] rounded-full bg-[radial-gradient(ellipse_at_center,_rgba(245,158,11,0.16)_0%,_transparent_70%)]" />
        <div className="absolute top-[520px] -right-32 w-[520px] h-[520px] rounded-full bg-[radial-gradient(circle,_rgba(16,185,129,0.08)_0%,_transparent_70%)]" />
      </div>

      {/* Primary Top Header */}
      <header className="sticky top-0 z-50 bg-[#070b16]/90 backdrop-blur-xl border-b border-[#162038]">
        <nav
          aria-label="Primary"
          className="max-w-5xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-3"
        >
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 py-2 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold text-neutral-200 hover:text-amber-300 transition-colors shrink-0"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span className="truncate">Back to Daily Tithi</span>
          </Link>

          <div className="flex items-center gap-2 shrink-0">
            <LanguageDropdown />
            <CitySearchModal />
          </div>
        </nav>
      </header>

      {/* Main Content */}
      <main id="content" className="max-w-5xl mx-auto px-3 sm:px-6 py-8 sm:py-12">
        <nav
          aria-label="Breadcrumb"
          className="mb-4 text-xs text-neutral-400 flex items-center gap-2"
        >
          <Link href="/" className="hover:text-amber-300 transition-colors">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-orange-400 font-semibold" aria-current="page">
            About Tithi
          </span>
        </nav>

        <AboutTithiHero hasPoster={hasPoster} />

        <AboutTithiGuideSections />
      </main>

      <Footer />
    </div>
  );
}
