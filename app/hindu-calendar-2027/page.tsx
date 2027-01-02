import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Calendar, ArrowLeft, Sparkles, Compass } from 'lucide-react';
import {
  computeAll2027Festivals,
  computeHinduCalendar2027Months,
} from '@/src/lib/festival-2027-data';
import { Calendar2027JumpBar } from '@/app/components/Calendar2027JumpBar';
import { ScheduleRowBadge } from '@/app/components/ScheduleRowLiveHighlighter';
import { DownloadIcsButton } from '@/app/components/DownloadIcsButton';
import { Footer } from '@/src/components/Footer';
import { fitMetaDescription, CANONICAL_DEFAULT_LOCATION } from '@/src/lib/seo-city-helpers';
import { generateBreadcrumbSchema } from '@/src/lib/seo-schemas';

export const revalidate = 3600;

const CALENDAR_2027_TITLE = 'Hindu Calendar 2027 — Festivals, Ekadashi & Vrat Dates';
const CALENDAR_2027_DESC = fitMetaDescription(
  'Complete Hindu Calendar 2027 (Vikram Samvat 2083–2084) with sunrise-adjusted Ekadashi, Pradosh, Purnima, Amavasya, Holi, Navratri, and Diwali dates.'
);

export const metadata: Metadata = {
  title: {
    absolute: CALENDAR_2027_TITLE,
  },
  description: CALENDAR_2027_DESC,
  alternates: {
    canonical: 'https://dailytithi.com/hindu-calendar-2027',
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: 'https://dailytithi.com/hindu-calendar-2027',
    title: CALENDAR_2027_TITLE,
    description: CALENDAR_2027_DESC,
    siteName: 'Daily Tithi',
    images: [
      {
        url: 'https://dailytithi.com/api/og?city=delhi',
        width: 1200,
        height: 630,
        alt: 'Hindu Calendar 2027 Festivals & Vrat Schedule',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: CALENDAR_2027_TITLE,
    description: CALENDAR_2027_DESC,
    images: ['https://dailytithi.com/api/og?city=delhi'],
  },
};

const KIND_BADGE: Record<string, { label: string; cls: string }> = {
  festival: {
    label: 'Festival',
    cls: 'bg-orange-500/20 text-orange-200 border-orange-500/40',
  },
  ekadashi: {
    label: 'Ekadashi',
    cls: 'bg-emerald-500/20 text-emerald-200 border-emerald-500/40',
  },
  pradosh: {
    label: 'Pradosh',
    cls: 'bg-purple-500/20 text-purple-200 border-purple-500/40',
  },
  purnima: {
    label: 'Purnima',
    cls: 'bg-amber-500/20 text-amber-200 border-amber-500/40',
  },
  amavasya: {
    label: 'Amavasya',
    cls: 'bg-slate-700/40 text-slate-200 border-slate-500/40',
  },
  sankashti: {
    label: 'Sankashti',
    cls: 'bg-rose-500/20 text-rose-200 border-rose-500/40',
  },
  shivaratri: {
    label: 'Shivaratri',
    cls: 'bg-indigo-500/20 text-indigo-200 border-indigo-500/40',
  },
};

const CALENDAR_2027_FAQS = [
  {
    question: 'How are the Hindu Calendar 2027 festival and Vrat dates calculated?',
    answer:
      'Every 2027 date on this page is computed dynamically using Jean Meeus topocentric solar and lunar ephemeris longitudes with Lahiri Ayanamsha and Dharma Shastra rules (Udaya Tithi, Arunodaya Dashami Vedha, Pradosh, Nishita, and Moonrise Chandrodaya) anchored to New Delhi (28.61°N, 77.21°E, IST).',
  },
  {
    question: 'Does a festival date stay identical in North and West/South India?',
    answer:
      'The underlying solar-lunar Tithi occurs at the exact same cosmic instant, but Amanta (Maharashtra, Gujarat, South India) and Purnimanta (North India) assign different lunar month names during Krishna Paksha, and city sunrise shifts can occasionally shift local observance.',
  },
  {
    question: 'Where can I check timings adjusted specifically for Mumbai, Bengaluru, or my city?',
    answer:
      'Click any festival card to open its city-interactive festival page, or open the Live Calendar widget to switch between 63+ cities or use offline GPS detection.',
  },
];

export default function HinduCalendar2027Page() {
  const months = computeHinduCalendar2027Months(CANONICAL_DEFAULT_LOCATION);
  const majorFestivals = computeAll2027Festivals(CANONICAL_DEFAULT_LOCATION);
  const allIsoDates = Array.from(
    new Set(months.flatMap((m) => m.items.map((item) => item.isoDate)))
  ).sort();
  const calendarIcsEvents = months.flatMap((m) =>
    m.items.map((item) => ({
      uid: `hindu-cal-2027-${item.id}`,
      isoDate: item.isoDate,
      summary: `${item.name} (${item.tithiName})`,
      description: `${item.name} • ${item.tithiName} • ${item.timingLabel} • https://dailytithi.com${item.href}`,
      location: 'New Delhi, India (IST)',
      url: `https://dailytithi.com${item.href}`,
    }))
  );

  const webPageSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': 'https://dailytithi.com/hindu-calendar-2027#webpage',
    url: 'https://dailytithi.com/hindu-calendar-2027',
    name: CALENDAR_2027_TITLE,
    description: CALENDAR_2027_DESC,
    isPartOf: { '@id': 'https://dailytithi.com/#website' },
    publisher: { '@id': 'https://dailytithi.com/#organization' },
  };

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: CALENDAR_2027_FAQS.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  };

  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: 'Home', url: 'https://dailytithi.com' },
    { name: 'Calendar', url: 'https://dailytithi.com/calendar' },
    { name: 'Hindu Calendar 2027', url: 'https://dailytithi.com/hindu-calendar-2027' },
  ]);

  return (
    <div className="min-h-dvh w-full max-w-full bg-[#050811] text-neutral-100 font-sans selection:bg-amber-500/30 selection:text-amber-200 overflow-x-clip touch-pan-y pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageSchema).replace(/</g, '\\u003c') }}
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
              📅
            </span>
            <div className="min-w-0">
              <span className="font-outfit font-extrabold text-sm sm:text-base text-white truncate block">
                Hindu Calendar 2027
              </span>
              <span className="text-[10px] font-mono text-amber-400 truncate block">
                Vikram Samvat 2083 – 2084 • Daily Tithi
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/calendar"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[40px] rounded-xl bg-[#11192e] hover:bg-[#16213d] border border-[#233152] text-xs font-semibold text-neutral-200"
            >
              <ArrowLeft size={13} aria-hidden="true" />
              <span>Live Calendar</span>
            </Link>
          </div>
        </nav>
      </header>

      <main className="pt-8 pb-12 px-3 sm:px-6 max-w-6xl mx-auto space-y-8">
        {/* Hero */}
        <section className="text-center space-y-3 max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 text-xs font-mono font-semibold">
            <Sparkles size={13} aria-hidden="true" />
            <span>Astronomical 2027 Almanac • New Delhi IST Horizon</span>
          </div>

          <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold text-white font-outfit leading-tight">
            Hindu Calendar 2027 — All Festivals, Ekadashi, Pradosh &amp; Vrat Dates
          </h1>
          <p className="text-xs sm:text-base text-neutral-300 leading-relaxed">
            Browse every major 2027 Hindu festival, Ekadashi, Pradosh, Purnima, Amavasya, and Sankashti Chaturthi month-by-month with sunrise-adjusted Dharma Shastra timings.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <Link
              href="/calendar"
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-gradient-to-r from-amber-400 via-orange-400 to-amber-500 text-slate-950 text-xs sm:text-sm font-extrabold shadow-lg"
            >
              <Calendar size={15} aria-hidden="true" />
              <span>Open Live Daily Panchang</span>
            </Link>
            <Link
              href="/muhurat/vivah-muhurat"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#11192e] hover:bg-[#172340] border border-[#233152] text-xs sm:text-sm font-semibold text-neutral-200"
            >
              <Compass size={15} className="text-emerald-400" aria-hidden="true" />
              <span>Shubh Muhurat 2027</span>
            </Link>
            <DownloadIcsButton
              events={calendarIcsEvents}
              filename="dailytithi-hindu-calendar-2027.ics"
              calendarName="Daily Tithi Hindu Calendar 2027"
              label="Add 2027 Schedule to Calendar (.ics)"
            />
          </div>
        </section>

        {/* Jump to Month Nav */}
        <Calendar2027JumpBar />

        {/* Quick Highlights Grid of 25 Dedicated Festival Pages */}
        <section aria-labelledby="major-2027-festivals-heading" className="space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 id="major-2027-festivals-heading" className="text-lg sm:text-2xl font-bold text-white font-outfit">
              Top 25 Major Hindu Festivals &amp; Ekadashis in 2027
            </h2>
            <span className="text-xs font-mono text-amber-300">{majorFestivals.length} Dedicated Guides</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {majorFestivals.map((fest) => (
              <Link
                key={fest.slug}
                href={`/festival/${fest.slug}`}
                prefetch={false}
                className="p-4 rounded-2xl bg-[#090e1a] hover:bg-[#0e1629] border border-[#1a2542] hover:border-amber-500/45 transition-all flex items-start gap-3 group"
              >
                <span className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-xl shrink-0">
                  {fest.icon}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-outfit font-bold text-sm text-white group-hover:text-amber-300 truncate">
                      {fest.shortName}
                    </h3>
                    <span className="text-[11px] font-mono text-amber-300 shrink-0 tabular-nums">
                      {fest.isoDate}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-400 truncate mt-0.5">
                    {fest.dateFormatted} • {fest.tithiName}
                  </p>
                  <p className="text-[11px] text-emerald-300/90 font-mono truncate mt-1">
                    {fest.muhuratLabel}: {fest.muhuratWindow}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Month-by-Month Sections */}
        <div className="space-y-6">
          {months.map((month) => (
            <section
              key={month.monthNumber}
              id={`month-2027-${String(month.monthNumber).padStart(2, '0')}`}
              className="scroll-mt-36 p-4 sm:p-6 rounded-3xl bg-[#090e1a]/95 border border-[#1a2542] shadow-xl space-y-4"
            >
              <div className="flex items-center justify-between gap-3 flex-wrap pb-3 border-b border-[#162038]">
                <div>
                  <h2 className="text-lg sm:text-2xl font-extrabold text-white font-outfit">
                    {month.monthName} 2027 Hindu Calendar
                  </h2>
                  <p className="text-xs text-amber-300/90 font-mono">{month.hindiMonthHint} Masa</p>
                </div>
                <span className="text-xs font-mono text-neutral-300 bg-[#0e1629] border border-[#1e2d4f] px-3 py-1 rounded-full">
                  {month.items.length} Observances
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {month.items.map((item) => {
                  const badge = KIND_BADGE[item.kind] || KIND_BADGE.festival;
                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      prefetch={false}
                      className="p-3 rounded-2xl bg-[#070b16] hover:bg-[#0d1528] border border-[#162038] hover:border-amber-500/40 transition-colors flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-xl bg-[#0e1629] border border-[#1e2d4f] flex flex-col items-center justify-center shrink-0 tabular-nums">
                          <span className="text-sm font-extrabold text-white leading-none">
                            {String(item.dayNumber).padStart(2, '0')}
                          </span>
                          <span className="text-[10px] font-mono text-amber-400 mt-0.5 uppercase">
                            {item.weekdayShort}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span aria-hidden="true">{item.icon}</span>
                            <span className="font-semibold text-sm text-white truncate">{item.name}</span>
                            <ScheduleRowBadge isoDate={item.isoDate} allIsoDates={allIsoDates} />
                          </div>
                          <div className="text-xs text-neutral-400 truncate mt-0.5">
                            {item.tithiName} • <span className="text-neutral-300">{item.timingLabel}</span>
                          </div>
                        </div>
                      </div>

                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        {/* Cross Links to Dedicated Hubs */}
        <section className="p-5 rounded-3xl bg-[#07132b]/80 border border-sky-500/30 space-y-3">
          <h2 className="text-base sm:text-lg font-bold text-white font-outfit">
            Explore Dedicated Vrat &amp; Shubh Muhurat 2027 Hubs
          </h2>
          <div className="flex flex-wrap gap-2 text-xs">
            {[
              { href: '/vrat/ekadashi-vrat', label: 'Ekadashi 2027 Dates' },
              { href: '/vrat/pradosh-vrat', label: 'Pradosh Vrat 2027' },
              { href: '/vrat/sankashti-chaturthi', label: 'Sankashti Chaturthi 2027' },
              { href: '/vrat/purnima-vrat', label: 'Purnima 2027' },
              { href: '/vrat/amavasya', label: 'Amavasya 2027' },
              { href: '/vrat/masik-shivaratri', label: 'Masik Shivaratri 2027' },
              { href: '/muhurat/griha-pravesh', label: 'Griha Pravesh Muhurat 2027' },
              { href: '/muhurat/vivah-muhurat', label: 'Vivah Muhurat 2027' },
              { href: '/muhurat/vehicle-purchase', label: 'Vehicle Purchase Muhurat' },
            ].map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="px-3 py-2 min-h-[40px] inline-flex items-center rounded-xl bg-[#0a1838]/80 hover:bg-[#122554] border border-sky-500/25 text-neutral-200 hover:text-amber-300 transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </section>

        {/* FAQs */}
        <section className="space-y-3">
          <h2 className="text-lg sm:text-2xl font-bold text-white font-outfit">
            Hindu Calendar 2027 FAQs
          </h2>
          <div className="space-y-2.5">
            {CALENDAR_2027_FAQS.map((faq) => (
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
