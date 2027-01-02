import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, BookOpen, Calendar, CheckCircle2, Sparkles } from 'lucide-react';
import {
  FESTIVAL_2027_DEFINITIONS,
  computeAll2027Festivals,
  getFestival2027BySlug,
} from '@/src/lib/festival-2027-data';
import { FestivalCityViewer } from '@/app/components/FestivalCityViewer';
import { Footer } from '@/src/components/Footer';
import { CANONICAL_DEFAULT_LOCATION, fitMetaDescription } from '@/src/lib/seo-city-helpers';
import { generateBreadcrumbSchema } from '@/src/lib/seo-schemas';

export const revalidate = 3600;
export const dynamicParams = false;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return FESTIVAL_2027_DEFINITIONS.map((f) => ({ slug: f.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const fest = getFestival2027BySlug(slug, CANONICAL_DEFAULT_LOCATION);

  if (!fest) {
    return { title: 'Hindu Festival 2027 Not Found' };
  }

  const canonicalUrl = `https://dailytithi.com/festival/${fest.slug}`;
  const description = fitMetaDescription(fest.metaDescription);

  return {
    title: {
      absolute: fest.seoTitle,
    },
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: 'website',
      locale: 'en_IN',
      url: canonicalUrl,
      title: fest.seoTitle,
      description,
      siteName: 'Daily Tithi',
      images: [
        {
          url: 'https://dailytithi.com/api/og?city=delhi',
          width: 1200,
          height: 630,
          alt: fest.name,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: fest.seoTitle,
      description,
      images: ['https://dailytithi.com/api/og?city=delhi'],
    },
  };
}

export default async function Festival2027DetailPage({ params }: PageProps) {
  const { slug } = await params;
  const fest = getFestival2027BySlug(slug, CANONICAL_DEFAULT_LOCATION);

  if (!fest) {
    notFound();
  }

  const relatedFestivals = computeAll2027Festivals(CANONICAL_DEFAULT_LOCATION)
    .filter((f) => f.slug !== fest.slug)
    .slice(0, 6);

  const eventSchema = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    '@id': `https://dailytithi.com/festival/${fest.slug}#event`,
    name: fest.name,
    description: fitMetaDescription(fest.metaDescription),
    startDate: `${fest.isoDate}T06:00:00+05:30`,
    endDate: `${fest.isoDate}T22:00:00+05:30`,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    eventStatus: 'https://schema.org/EventScheduled',
    location: {
      '@type': 'Place',
      name: 'India & Global Vedic Observers',
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'New Delhi',
        addressCountry: 'IN',
      },
    },
    organizer: {
      '@id': 'https://dailytithi.com/#organization',
    },
  };

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: fest.faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };

  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: 'Home', url: 'https://dailytithi.com' },
    { name: 'Hindu Calendar 2027', url: 'https://dailytithi.com/hindu-calendar-2027' },
    { name: fest.shortName, url: `https://dailytithi.com/festival/${fest.slug}` },
  ]);

  return (
    <div className="min-h-dvh w-full max-w-full bg-[#050811] text-neutral-100 font-sans selection:bg-amber-500/30 selection:text-amber-200 overflow-x-clip touch-pan-y pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(eventSchema).replace(/</g, '\\u003c') }}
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
          <Link href="/hindu-calendar-2027" className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-lg shrink-0">
              {fest.icon}
            </span>
            <div className="min-w-0">
              <span className="font-outfit font-extrabold text-sm sm:text-base text-white truncate block">
                {fest.shortName} 2027
              </span>
              <span className="text-[10px] font-mono text-amber-400 truncate block">
                {fest.hindiName}
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/hindu-calendar-2027"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[40px] rounded-xl bg-[#11192e] hover:bg-[#16213d] border border-[#233152] text-xs font-semibold text-neutral-200"
            >
              <ArrowLeft size={13} aria-hidden="true" />
              <span>All 2027 Festivals</span>
            </Link>
          </div>
        </nav>
      </header>

      <main className="pt-8 pb-12 px-3 sm:px-6 max-w-5xl mx-auto space-y-8">
        {/* Hero */}
        <section className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 text-xs font-mono font-semibold">
            <Sparkles size={13} aria-hidden="true" />
            <span>
              {fest.category} • {fest.hindiName} • {fest.dateFormatted}
            </span>
          </div>

          <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold text-white font-outfit leading-tight">
            {fest.name} Date, Shubh Muhurat &amp; Puja Timings
          </h1>
          <p className="text-xs sm:text-base text-neutral-300 max-w-3xl mx-auto leading-relaxed">
            {fest.tagline}. Calculate exact {fest.shortName} 2027 local sunrise, Tithi start/end times, and {fest.muhuratLabel} for your city.
          </p>
        </section>

        {/* Interactive City Selector + Dynamic Calculation Panel */}
        <FestivalCityViewer slug={fest.slug} initialFestival={fest} />

        {/* Dharma Shastra Rule & Ritual Guide */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-5 rounded-3xl bg-[#0b1224] border border-amber-500/30 space-y-2.5">
            <h2 className="text-base sm:text-lg font-bold text-amber-300 font-outfit flex items-center gap-2">
              <BookOpen size={18} aria-hidden="true" />
              <span>Dharma Shastra &amp; Panchang Authority</span>
            </h2>
            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
              {fest.dharmaShastraRule}
            </p>
          </div>

          <div className="p-5 rounded-3xl bg-[#0b1224] border border-emerald-500/30 space-y-2.5">
            <h2 className="text-base sm:text-lg font-bold text-emerald-300 font-outfit flex items-center gap-2">
              <CheckCircle2 size={18} aria-hidden="true" />
              <span>Puja Vidhi &amp; Observance Steps</span>
            </h2>
            <ul className="space-y-1.5 text-xs sm:text-sm text-neutral-300 list-disc pl-5">
              {fest.ritualSteps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* Cross-Navigation */}
        <section className="p-4 sm:p-5 rounded-3xl bg-[#090e1a] border border-[#1a2542] space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 className="text-base sm:text-lg font-bold text-white font-outfit flex items-center gap-2">
              <Calendar size={17} className="text-amber-400" aria-hidden="true" />
              <span>More 2027 Hindu Festival Guides</span>
            </h2>
            <div className="flex items-center gap-2 text-xs">
              {fest.vratSlugLink && (
                <Link
                  href={`/vrat/${fest.vratSlugLink}`}
                  className="text-emerald-300 hover:underline font-semibold"
                >
                  Full Year {fest.vratSlugLink.replace(/-/g, ' ')} →
                </Link>
              )}
              <Link href="/hindu-calendar-2027" className="text-amber-300 hover:underline font-semibold">
                Full 2027 Calendar →
              </Link>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {relatedFestivals.map((rel) => (
              <Link
                key={rel.slug}
                href={`/festival/${rel.slug}`}
                className="px-3 py-2 min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[#0d1528] hover:bg-[#14203c] border border-[#1e2d4f] text-xs text-neutral-200 hover:text-amber-300 transition-colors"
              >
                <span>{rel.icon}</span>
                <span>{rel.shortName}</span>
                <span className="text-[10px] font-mono text-neutral-400">({rel.isoDate.slice(5)})</span>
              </Link>
            ))}
          </div>
        </section>

        {/* FAQs */}
        <section className="space-y-3">
          <h2 className="text-lg sm:text-2xl font-bold text-white font-outfit">
            {fest.shortName} 2027 Frequently Asked Questions
          </h2>
          <div className="space-y-2.5">
            {fest.faqs.map((faq) => (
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
