import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Calendar, ArrowLeft, ShieldCheck, BookOpen, Sparkles, Clock } from 'lucide-react';
import {
  getAllVratSlugs,
  getVratBySlug,
  getVratUpcomingDates,
} from '@/src/lib/vrat-data';
import { Footer } from '@/src/components/Footer';
import { ScheduleTableRow, ScheduleRowBadge } from '@/app/components/ScheduleRowLiveHighlighter';
import { DownloadIcsButton } from '@/app/components/DownloadIcsButton';
import { generateBreadcrumbSchema } from '@/src/lib/seo-schemas';
import { CANONICAL_DEFAULT_LOCATION, fitMetaDescription } from '@/src/lib/seo-city-helpers';
import { LanguageProvider } from '@/src/context/LanguageContext';
import { translateTerm } from '@/src/lib/i18n/translations';
import {
  buildLanguageAlternates,
  formatRegionalCivilDate,
  getCulturalCalendarSystem,
  getLocalizedMasaForDate,
  getLocalizedVratContent,
  isRegionalLang,
  LANG_DISPLAY_META,
  REGIONAL_LANGS,
  translateRegionalTithi,
} from '@/src/lib/i18n/localized-pages';

export const revalidate = 3600;
export const dynamicParams = false;

interface PageProps {
  params: Promise<{ lang: string; slug: string }>;
}

export async function generateStaticParams() {
  const slugs = getAllVratSlugs();
  const params: Array<{ lang: string; slug: string }> = [];
  for (const lang of REGIONAL_LANGS) {
    for (const slug of slugs) {
      params.push({ lang, slug });
    }
  }
  return params;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isRegionalLang(lang)) {
    return { title: 'Vrat Calendar Not Found' };
  }
  const localized = getLocalizedVratContent(lang, slug);
  const vrat = getVratBySlug(slug);
  if (!localized || !vrat) {
    return { title: 'Vrat Calendar Not Found' };
  }

  const canonicalUrl = `https://dailytithi.com/${lang}/vrat/${slug}`;
  const description = fitMetaDescription(localized.metaDescription);
  const meta = LANG_DISPLAY_META[lang];

  return {
    title: {
      absolute: localized.seoTitle,
    },
    description,
    alternates: {
      canonical: canonicalUrl,
      languages: buildLanguageAlternates(`/vrat/${slug}`),
    },
    openGraph: {
      type: 'website',
      locale: meta.ogLocale,
      url: canonicalUrl,
      title: localized.seoTitle,
      description,
      siteName: 'Daily Tithi',
      images: [
        {
          url: 'https://dailytithi.com/api/og?city=delhi',
          width: 1200,
          height: 630,
          alt: localized.h1,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: localized.seoTitle,
      description,
      images: ['https://dailytithi.com/api/og?city=delhi'],
    },
  };
}

export default async function LocalizedVratPage({ params }: PageProps) {
  const { lang, slug } = await params;
  if (!isRegionalLang(lang)) {
    notFound();
  }
  const vrat = getVratBySlug(slug);
  const localized = getLocalizedVratContent(lang, slug);
  if (!vrat || !localized) {
    notFound();
  }

  const occurrences = getVratUpcomingDates(slug, CANONICAL_DEFAULT_LOCATION, {
    startYear: 2027,
    monthsCount: 12,
  });
  const allIsoDates = occurrences.map((o) => o.isoDate);
  const icsEvents = occurrences.map((item) => ({
    uid: `vrat-${slug}-${lang}-${item.isoDate}`,
    isoDate: item.isoDate,
    summary: `${item.name.replace(/\s*\(2027\)/g, '')} (${item.tithiName})`,
    description: `${localized.name}: ${item.tithiName} (${item.tithiBegins} - ${item.tithiEnds}). Parana/Puja: ${item.paranaTime}. https://dailytithi.com/${lang}/vrat/${slug}`,
    location: 'New Delhi, India (IST)',
    url: `https://dailytithi.com/${lang}/vrat/${slug}`,
  }));
  const culturalSystem = getCulturalCalendarSystem(lang);

  const labels = {
    hi: {
      home: 'होम',
      vratHome: 'व्रत कैलेंडर',
      backCal: 'लाइव कैलेंडर',
      systemTag: 'पूर्णिमान्त पंचांग प्रणाली',
      dateCol: 'दिनांक व वार',
      masaCol: 'चंद्र मास (पूर्णिमान्त)',
      tithiCol: 'तिथि एवं पक्ष',
      spanCol: 'तिथि अवधि',
      paranaCol: 'पारण / पूजा मुहूर्त',
      ruleHeading: 'धर्मशास्त्र एवं निर्णयसिन्धु नियम',
      fastingHeading: 'व्रत एवं पूजा नियम',
      paranaHeading: 'पारण विधि',
      faqHeading: 'अक्सर पूछे जाने वाले प्रश्न',
    },
    mr: {
      home: 'मुख्यपृष्ठ',
      vratHome: 'व्रत कॅलेंडर',
      backCal: 'थेट कॅलेंडर',
      systemTag: 'अमांत मराठी पंचांग प्रणाली',
      dateCol: 'दिनांक व वार',
      masaCol: 'मराठी मास (अमांत)',
      tithiCol: 'तिथी व पक्ष',
      spanCol: 'तिथी कालावधी',
      paranaCol: 'पारणे / पूजा वेळ',
      ruleHeading: 'धर्मशास्त्र व पंचांग नियम',
      fastingHeading: 'व्रत व पूजा विधी',
      paranaHeading: 'पारणे नियम',
      faqHeading: 'वारंवार विचारले जाणारे प्रश्न',
    },
    gu: {
      home: 'હોમ',
      vratHome: 'વ્રત કેલેન્ડર',
      backCal: 'લાઇવ કેલેન્ડર',
      systemTag: 'અમાંત ગુજરાતી પંચાંગ પ્રણાલી',
      dateCol: 'તારીખ અને વાર',
      masaCol: 'ગુજરાતી માસ (અમાંત)',
      tithiCol: 'તિથિ અને પક્ષ',
      spanCol: 'તિથિ સમયગાળો',
      paranaCol: 'પારણા / પૂજા મુહૂર્ત',
      ruleHeading: 'ધર્મશાસ્ત્ર અને પંચાંગ નિયમ',
      fastingHeading: 'વ્રત અને પૂજા નિયમો',
      paranaHeading: 'પારણા વિધિ',
      faqHeading: 'વારંવાર પૂછાતા પ્રશ્નો',
    },
  }[lang];

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: localized.faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };

  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: labels.home, url: 'https://dailytithi.com' },
    { name: localized.name, url: `https://dailytithi.com/${lang}/vrat/${slug}` },
  ]);

  return (
    <LanguageProvider defaultLanguage={lang}>
      <div className="min-h-dvh w-full max-w-full bg-[#050811] text-neutral-100 font-sans selection:bg-amber-500/30 selection:text-amber-200 overflow-x-clip touch-pan-y pb-20">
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
            <Link href={`/${lang}/calendar`} className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-lg shrink-0">
                {vrat.icon}
              </span>
              <span className="font-outfit font-extrabold text-sm sm:text-base text-white truncate">
                {localized.name}
              </span>
            </Link>

            <div className="flex items-center gap-2 shrink-0">
              <div className="hidden sm:flex items-center gap-1 px-1.5 py-1 rounded-xl bg-[#0e1629] border border-[#233152] text-xs font-semibold">
                <Link href={`/vrat/${slug}`} className="px-2 py-1 rounded-lg text-neutral-300 hover:text-white">
                  EN
                </Link>
                {REGIONAL_LANGS.map((code) => (
                  <Link
                    key={code}
                    href={`/${code}/vrat/${slug}`}
                    className={`px-2 py-1 rounded-lg ${
                      code === lang
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        : 'text-neutral-300 hover:text-white'
                    }`}
                  >
                    {LANG_DISPLAY_META[code].nativeName}
                  </Link>
                ))}
              </div>

              <Link
                href={`/${lang}/calendar`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[40px] rounded-xl bg-[#11192e] hover:bg-[#16213d] border border-[#233152] text-xs font-semibold text-neutral-200"
              >
                <ArrowLeft size={13} aria-hidden="true" />
                <span>{labels.backCal}</span>
              </Link>
            </div>
          </nav>
        </header>

        <main className="pt-8 pb-12 px-3 sm:px-6 max-w-5xl mx-auto space-y-8">
          <div className="text-center space-y-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 text-xs font-mono font-semibold">
              <Sparkles size={13} aria-hidden="true" />
              <span>
                {labels.systemTag} ({culturalSystem}) • {localized.deity}
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold text-white font-outfit leading-tight">
              {localized.h1}
            </h1>
            <p className="text-xs sm:text-base text-neutral-300 max-w-3xl mx-auto leading-relaxed">
              {localized.subtitle}
            </p>
          </div>

          {/* 2027 Schedule Table */}
          <div className="p-4 sm:p-6 rounded-3xl bg-[#090e1a]/95 border border-[#1a2542] shadow-xl">
            <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
              <h2 className="text-lg sm:text-2xl font-bold text-white font-outfit flex items-center gap-2">
                <Calendar size={20} className="text-amber-400 shrink-0" aria-hidden="true" />
                <span>{localized.name} (2027)</span>
              </h2>
              <div className="flex items-center gap-2 flex-wrap">
                <DownloadIcsButton
                  events={icsEvents}
                  filename={`dailytithi-${slug}-2027-${lang}.ics`}
                  calendarName={localized.name}
                  label=".ics कैलेंडर (2027)"
                />
                <span className="text-xs font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 rounded-full">
                  {culturalSystem} • IST (New Delhi)
                </span>
              </div>
            </div>

            <div
              tabIndex={0}
              role="region"
              aria-label={localized.h1}
              className="w-full overflow-x-auto rounded-2xl border border-[#1e2d4f] bg-[#070b16]"
            >
              <table className="min-w-[700px] w-full text-left text-xs sm:text-sm border-separate border-spacing-0">
                <caption className="sr-only">{localized.h1}</caption>
                <thead className="bg-[#0e1629] text-neutral-300 font-bold text-xs uppercase font-outfit">
                  <tr>
                    <th scope="col" className="py-3 px-3.5 sticky left-0 z-20 bg-[#0e1629] border-b border-r border-[#1e2d4f]">
                      {labels.dateCol}
                    </th>
                    <th scope="col" className="py-3 px-3.5 border-b border-[#1e2d4f]">
                      {labels.masaCol}
                    </th>
                    <th scope="col" className="py-3 px-3.5 border-b border-[#1e2d4f]">
                      {labels.tithiCol}
                    </th>
                    <th scope="col" className="py-3 px-3.5 border-b border-[#1e2d4f]">
                      {labels.spanCol}
                    </th>
                    <th scope="col" className="py-3 px-3.5 border-b border-[#1e2d4f]">
                      {labels.paranaCol}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#162038] tabular-nums">
                  {occurrences.map((item) => {
                    const fmt = formatRegionalCivilDate(item.isoDate, lang);
                    const midpoint =
                      item.tithiBeginsIso && item.tithiEndsIso
                        ? new Date(
                            (new Date(item.tithiBeginsIso).getTime() +
                              new Date(item.tithiEndsIso).getTime()) /
                              2
                          )
                        : item.date;
                    const masaInfo = getLocalizedMasaForDate(midpoint, lang, CANONICAL_DEFAULT_LOCATION);
                    const localizedTithi = translateRegionalTithi(item.tithiName, lang);
                    return (
                      <ScheduleTableRow key={`${item.isoDate}-${item.name}`} isoDate={item.isoDate} allIsoDates={allIsoDates}>
                        <th
                          scope="row"
                          className="py-3 px-3.5 sticky left-0 z-10 bg-[#090e1a] border-b border-r border-[#162038] whitespace-nowrap font-bold text-white text-left"
                        >
                          <div>
                            {fmt.dateLabel}{' '}
                            <ScheduleRowBadge isoDate={item.isoDate} allIsoDates={allIsoDates} />
                          </div>
                          <div className="text-[11px] font-normal text-amber-400">{fmt.weekday}</div>
                        </th>
                        <td className="py-3 px-3.5 border-b border-[#162038] whitespace-nowrap text-neutral-200">
                          <span className="font-semibold text-amber-200">{masaInfo.localizedMonth}</span>
                          <span className="block text-[11px] text-neutral-400">{masaInfo.systemLabel}</span>
                        </td>
                        <td className="py-3 px-3.5 border-b border-[#162038] whitespace-nowrap">
                          <div className="font-semibold text-white">{localizedTithi}</div>
                          <div className="text-[11px] text-neutral-400">{translateTerm(item.paksha, lang)}</div>
                        </td>
                        <td className="py-3 px-3.5 border-b border-[#162038] whitespace-nowrap font-mono text-xs text-neutral-300">
                          <div>{item.tithiBegins}</div>
                          <div className="text-neutral-400">→ {item.tithiEnds}</div>
                        </td>
                        <td className="py-3 px-3.5 border-b border-[#162038] font-mono text-xs text-emerald-300 font-semibold">
                          <div className="flex items-center gap-1.5">
                            <Clock size={12} className="shrink-0" aria-hidden="true" />
                            <span>{item.paranaTime}</span>
                          </div>
                        </td>
                      </ScheduleTableRow>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Shastra & Vrat Rules */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 rounded-3xl bg-[#0b1224] border border-amber-500/30 space-y-2.5">
              <h2 className="text-base sm:text-lg font-bold text-amber-300 font-outfit flex items-center gap-2">
                <BookOpen size={18} aria-hidden="true" />
                <span>{labels.ruleHeading}</span>
              </h2>
              <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                {localized.shastraRuleSummary}
              </p>
            </div>

            <div className="p-5 rounded-3xl bg-[#0b1224] border border-emerald-500/30 space-y-3">
              <h2 className="text-base sm:text-lg font-bold text-emerald-300 font-outfit flex items-center gap-2">
                <ShieldCheck size={18} aria-hidden="true" />
                <span>{labels.fastingHeading}</span>
              </h2>
              <ul className="space-y-1.5 text-xs sm:text-sm text-neutral-300 list-disc pl-5">
                {localized.fastingRules.map((rule) => (
                  <li key={rule}>{rule}</li>
                ))}
                {localized.paranaRules.map((rule) => (
                  <li key={rule} className="text-emerald-200/90">
                    {rule}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* FAQs */}
          <section className="space-y-3">
            <h2 className="text-lg sm:text-2xl font-bold text-white font-outfit">{labels.faqHeading}</h2>
            <div className="space-y-2.5">
              {localized.faqs.map((faq) => (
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
    </LanguageProvider>
  );
}
