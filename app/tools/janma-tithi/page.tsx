import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Moon } from 'lucide-react';
import { JanmaTithiCalculator } from '@/app/components/JanmaTithiCalculator';
import { Footer } from '@/src/components/Footer';
import { fitMetaDescription } from '@/src/lib/seo-city-helpers';
import { generateBreadcrumbSchema } from '@/src/lib/seo-schemas';

export const revalidate = 86400;

const TITLE = 'Find Your Janma Tithi & Hindu Birthday Calculator';
const DESCRIPTION = fitMetaDescription(
  'Calculate your exact Vedic Janma Tithi, Janma Nakshatra, Vikram Samvat, Purnimanta/Amanta lunar month, and your next 5 Hindu birthday dates with .ics export.'
);

export const metadata: Metadata = {
  title: {
    absolute: TITLE,
  },
  description: DESCRIPTION,
  alternates: {
    canonical: 'https://dailytithi.com/tools/janma-tithi',
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: 'https://dailytithi.com/tools/janma-tithi',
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

const JANMA_FAQS = [
  {
    question: 'What is a Janma Tithi (Hindu Birthday)?',
    answer:
      'Your Janma Tithi is the exact Vedic lunar phase (one of 30 Tithis across Shukla or Krishna Paksha) and lunar month active at your birth time and place. Celebrating your Hindu birthday honors the return of that same lunar-solar angle each year.',
  },
  {
    question: 'Why does my Hindu birthday date change on the Gregorian calendar every year?',
    answer:
      'Twelve lunar cycles total about 354 days—roughly 11 days shorter than the 365-day solar year—until an Adhika Masa (leap lunar month) realigns the seasons roughly every 2.5 to 3 years.',
  },
  {
    question: 'How does this calculator handle Adhika Masa and Kshaya Tithi birthdays?',
    answer:
      'Following Dharmasindhu Varshavriddhi rules, births in a regular Nija month skip Adhika intercalary months and match the Shuddha month, while Kshaya Tithis that skip sunrise are mapped cleanly to the solar day containing that Tithi.',
  },
];

export default function JanmaTithiPage() {
  const webAppSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    '@id': 'https://dailytithi.com/tools/janma-tithi#webapp',
    name: TITLE,
    url: 'https://dailytithi.com/tools/janma-tithi',
    applicationCategory: 'UtilityApplication',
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

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: JANMA_FAQS.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  };

  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: 'Home', url: 'https://dailytithi.com' },
    { name: 'Calendar', url: 'https://dailytithi.com/calendar' },
    { name: 'Janma Tithi Calculator', url: 'https://dailytithi.com/tools/janma-tithi' },
  ]);

  return (
    <div className="min-h-dvh w-full max-w-full bg-[#050811] text-neutral-100 font-sans selection:bg-amber-500/30 selection:text-amber-200 overflow-x-clip touch-pan-y pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webAppSchema).replace(/</g, '\\u003c') }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema).replace(/</g, '\\u003c') }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema).replace(/</g, '\\u003c') }}
      />

      <header className="sticky top-0 z-40 bg-[#070b16]/90 backdrop-blur-xl border-b border-[#162038]">
        <nav className="max-w-6xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2">
          <Link href="/calendar" className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-lg shrink-0">
              🌙
            </span>
            <div className="min-w-0">
              <span className="font-outfit font-extrabold text-sm sm:text-base text-white truncate block">
                Janma Tithi Calculator
              </span>
              <span className="text-[10px] font-mono text-amber-400 truncate block">
                Hindu Birthday &amp; Nakshatra Tool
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

      <main className="pt-8 pb-12 px-3 sm:px-6 max-w-5xl mx-auto space-y-8">
        <section className="text-center space-y-3 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 text-xs font-mono font-semibold">
            <Moon size={13} aria-hidden="true" />
            <span>Swiss Ephemeris Vedic Birthday Finder</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-extrabold text-white font-outfit leading-tight">
            Janma Tithi Calculator — Find Your Vedic Hindu Birthday
          </h1>
          <p className="text-xs sm:text-base text-neutral-300 leading-relaxed">
            Discover your birth Tithi, Janma Nakshatra (with Pada), Vikram Samvat year, Purnimanta &amp; Amanta Masa, and export your next 5 Hindu birthday dates directly to your calendar.
          </p>
        </section>

        <JanmaTithiCalculator />

        <section className="space-y-3">
          <h2 className="text-lg sm:text-2xl font-bold text-white font-outfit">
            Janma Tithi Calculator FAQs
          </h2>
          <div className="space-y-2.5">
            {JANMA_FAQS.map((faq) => (
              <details
                key={faq.question}
                className="group p-4 rounded-2xl bg-[#090e1a]/90 border border-[#1a2542] open:border-amber-500/40"
              >
                <summary className="font-semibold text-sm sm:text-base text-white cursor-pointer list-none flex items-center justify-between gap-2">
                  <span>{faq.question}</span>
                  <span className="text-amber-400 group-open:rotate-180 transition-transform shrink-0" aria-hidden="true">
                    ▼
                  </span>
                </summary>
                <p className="mt-2.5 text-xs sm:text-sm text-neutral-300 leading-relaxed">{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
