import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Calendar, Clock, ShieldCheck, Sparkles } from 'lucide-react';
import {
  get12MonthMuhuratCalendar,
  getAllMuhuratSlugs,
  getMuhuratBySlug,
} from '@/src/lib/muhurat-data';
import { Footer } from '@/src/components/Footer';
import { ScheduleTableRow, ScheduleRowBadge } from '@/app/components/ScheduleRowLiveHighlighter';
import { generateBreadcrumbSchema } from '@/src/lib/seo-schemas';
import { fitMetaDescription } from '@/src/lib/seo-city-helpers';
import { LanguageProvider } from '@/src/context/LanguageContext';
import { translateTerm } from '@/src/lib/i18n/translations';
import {
  buildLanguageAlternates,
  formatRegionalCivilDate,
  getCulturalCalendarSystem,
  getLocalizedMasaForDate,
  getLocalizedMuhuratContent,
  isRegionalLang,
  LANG_DISPLAY_META,
  REGIONAL_LANGS,
  RegionalLang,
  translateRegionalTithi,
} from '@/src/lib/i18n/localized-pages';

export const revalidate = 3600;
export const dynamicParams = false;

interface PageProps {
  params: Promise<{ lang: string; category: string }>;
}

export async function generateStaticParams() {
  const categories = getAllMuhuratSlugs();
  const params: Array<{ lang: string; category: string }> = [];
  for (const lang of REGIONAL_LANGS) {
    for (const category of categories) {
      params.push({ lang, category });
    }
  }
  return params;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang, category } = await params;
  if (!isRegionalLang(lang)) {
    return { title: 'Muhurat Calendar Not Found' };
  }
  const muhurat = getMuhuratBySlug(category);
  const localized = getLocalizedMuhuratContent(lang, category);
  if (!muhurat || !localized) {
    return { title: 'Muhurat Calendar Not Found' };
  }

  const canonicalUrl = `https://dailytithi.com/${lang}/muhurat/${category}`;
  const description = fitMetaDescription(localized.metaDescription);
  const meta = LANG_DISPLAY_META[lang];

  return {
    title: {
      absolute: localized.seoTitle,
    },
    description,
    alternates: {
      canonical: canonicalUrl,
      languages: buildLanguageAlternates(`/muhurat/${category}`),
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

export default async function LocalizedMuhuratPage({ params }: PageProps) {
  const { lang, category } = await params;
  if (!isRegionalLang(lang)) {
    notFound();
  }
  const muhurat = getMuhuratBySlug(category);
  const localized = getLocalizedMuhuratContent(lang, category);
  if (!muhurat || !localized) {
    notFound();
  }

  const months = get12MonthMuhuratCalendar(category, 2027);
  const getDayIso = (year: number, monthNumber: number, dayNumber: number) =>
    `${year}-${String(monthNumber).padStart(2, '0')}-${String(dayNumber).padStart(2, '0')}`;
  const allIsoDates = months.flatMap((m) =>
    m.auspiciousDays.map((d) => getDayIso(m.year, m.monthNumber, d.dayNumber))
  );
  const culturalSystem = getCulturalCalendarSystem(lang);

  const labels = {
    hi: {
      home: 'होम',
      backCal: 'लाइव कैलेंडर',
      systemTag: 'पूर्णिमान्त मुहूर्त पंचांग 2027',
      dateCol: 'दिनांक व वार',
      masaCol: 'चंद्र मास (पूर्णिमान्त)',
      windowCol: 'शुभ मुहूर्त समय',
      tithiCol: 'तिथि व नक्षत्र',
      rahuCol: 'राहु काल (त्याज्य)',
      ruleHeading: 'शास्त्रीय मुहूर्त नियम',
      tithiLabel: 'शुभ तिथियां:',
      avoidLabel: 'त्याज्य समय:',
      noDatesMonth: 'इस माह में प्रमुख शुद्ध मुहूर्त उपलब्ध नहीं हैं (चातुर्मास / अस्त अवधि)।',
      faqHeading: 'अक्सर पूछे जाने वाले प्रश्न',
    },
    mr: {
      home: 'मुख्यपृष्ठ',
      backCal: 'थेट कॅलेंडर',
      systemTag: 'अमांत मराठी मुहूर्त पंचांग 2027',
      dateCol: 'दिनांक व वार',
      masaCol: 'मराठी मास (अमांत)',
      windowCol: 'शुभ मुहूर्त वेळ',
      tithiCol: 'तिथी व नक्षत्र',
      rahuCol: 'राहु काळ (टाळा)',
      ruleHeading: 'शास्त्रीय मुहूर्त नियम',
      tithiLabel: 'शुभ तिथी:',
      avoidLabel: 'वर्ज्य काळ:',
      noDatesMonth: 'या महिन्यात प्रमुख शुद्ध मुहूर्त नाहीत (चातुर्मास / अस्त काळ).',
      faqHeading: 'वारंवार विचारले जाणारे प्रश्न',
    },
    gu: {
      home: 'હોમ',
      backCal: 'લાઇવ કેલેન્ડર',
      systemTag: 'અમાંત ગુજરાતી મુહૂર્ત પંચાંગ 2027',
      dateCol: 'તારીખ અને વાર',
      masaCol: 'ગુજરાતી માસ (અમાંત)',
      windowCol: 'શુભ મુહૂર્ત સમય',
      tithiCol: 'તિથિ અને નક્ષત્ર',
      rahuCol: 'રાહુ કાળ (ટાળો)',
      ruleHeading: 'શાસ્ત્રીય મુહૂર્ત નિયમો',
      tithiLabel: 'શુભ તિથિઓ:',
      avoidLabel: 'વર્જ્ય સમય:',
      noDatesMonth: 'આ મહિનામાં મુખ્ય શુદ્ધ મુહૂર્ત ઉપલબ્ધ નથી (ચાતુર્માસ / અસ્ત સમય).',
      faqHeading: 'વારંવાર પૂછાતા પ્રશ્નો',
    },
  }[lang];

  const GREGG_MONTHS_LOC: Record<RegionalLang, string[]> = {
    hi: ['जनवरी', 'फरवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
    mr: ['जानेवारी', 'फेब्रुवारी', 'मार्च', 'एप्रिल', 'मे', 'जून', 'जुलै', 'ऑगस्ट', 'सप्टेंबर', 'ऑक्टोबर', 'नोव्हेंबर', 'डिसेंबर'],
    gu: ['જાન્યુઆરી', 'ફેબ્રુઆરી', 'માર્ચ', 'એપ્રિલ', 'મે', 'જૂન', 'જુલાઈ', 'ઑગસ્ટ', 'સપ્ટેમ્બર', 'ઑક્ટોબર', 'નવેમ્બર', 'ડિસેમ્બર'],
  };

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
    { name: localized.name, url: `https://dailytithi.com/${lang}/muhurat/${category}` },
  ]);

  return (
    <LanguageProvider defaultLanguage={lang}>
      <div className="min-h-dvh w-full max-w-full bg-[#050811] text-neutral-100 font-sans selection:bg-emerald-500/30 selection:text-emerald-200 overflow-x-clip touch-pan-y pb-20">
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
              <span className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-lg shrink-0">
                {muhurat.icon}
              </span>
              <span className="font-outfit font-extrabold text-sm sm:text-base text-white truncate">
                {localized.name}
              </span>
            </Link>

            <div className="flex items-center gap-2 shrink-0">
              <div className="hidden sm:flex items-center gap-1 px-1.5 py-1 rounded-xl bg-[#0e1629] border border-[#233152] text-xs font-semibold">
                <Link href={`/muhurat/${category}`} className="px-2 py-1 rounded-lg text-neutral-300 hover:text-white">
                  EN
                </Link>
                {REGIONAL_LANGS.map((code) => (
                  <Link
                    key={code}
                    href={`/${code}/muhurat/${category}`}
                    className={`px-2 py-1 rounded-lg ${
                      code === lang
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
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
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-mono font-semibold">
              <Sparkles size={13} aria-hidden="true" />
              <span>
                {labels.systemTag} • {culturalSystem}
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold text-white font-outfit leading-tight">
              {localized.h1}
            </h1>
            <p className="text-xs sm:text-base text-neutral-300 max-w-3xl mx-auto leading-relaxed">
              {localized.subtitle}
            </p>
          </div>

          {/* Scriptural Rules */}
          <section className="p-5 rounded-3xl bg-[#0b1224] border border-emerald-500/30 space-y-2.5">
            <h2 className="text-base sm:text-lg font-bold text-emerald-300 font-outfit flex items-center gap-2">
              <ShieldCheck size={18} aria-hidden="true" />
              <span>{labels.ruleHeading}</span>
            </h2>
            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">{localized.ruleSummary}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs">
              <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-500/20">
                <strong className="text-emerald-300">{labels.tithiLabel}</strong>{' '}
                <span className="text-neutral-200">{localized.favorableTithis}</span>
              </div>
              <div className="p-3 rounded-xl bg-rose-950/30 border border-rose-500/20">
                <strong className="text-rose-300">{labels.avoidLabel}</strong>{' '}
                <span className="text-neutral-200">{localized.avoidances}</span>
              </div>
            </div>
          </section>

          {/* 12-Month Calendar */}
          <div className="space-y-6">
            {months.map((mGroup) => {
              const monthHeading = `${GREGG_MONTHS_LOC[lang][mGroup.monthNumber - 1] || mGroup.monthName} ${mGroup.year}`;
              return (
                <section
                  key={`${mGroup.year}-${mGroup.monthNumber}`}
                  className="p-4 sm:p-6 rounded-3xl bg-[#090e1a]/95 border border-[#1a2542] shadow-xl space-y-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg sm:text-xl font-bold text-white font-outfit flex items-center gap-2">
                      <Calendar size={18} className="text-emerald-400 shrink-0" aria-hidden="true" />
                      <span>{monthHeading}</span>
                    </h2>
                    <span className="text-xs font-mono text-emerald-300 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/30">
                      {mGroup.auspiciousDays.length}
                    </span>
                  </div>

                  {mGroup.auspiciousDays.length === 0 ? (
                    <p className="text-xs sm:text-sm text-neutral-400 italic py-2">{labels.noDatesMonth}</p>
                  ) : (
                    <div
                      tabIndex={0}
                      role="region"
                      aria-label={monthHeading}
                      className="w-full overflow-x-auto rounded-2xl border border-[#1e2d4f] bg-[#070b16]"
                    >
                      <table className="min-w-[680px] w-full text-left text-xs sm:text-sm border-separate border-spacing-0">
                        <caption className="sr-only">{monthHeading}</caption>
                        <thead className="bg-[#0e1629] text-neutral-300 font-bold text-xs uppercase font-outfit">
                          <tr>
                            <th scope="col" className="py-3 px-3.5 sticky left-0 z-20 bg-[#0e1629] border-b border-r border-[#1e2d4f]">
                              {labels.dateCol}
                            </th>
                            <th scope="col" className="py-3 px-3.5 border-b border-[#1e2d4f]">
                              {labels.masaCol}
                            </th>
                            <th scope="col" className="py-3 px-3.5 border-b border-[#1e2d4f]">
                              {labels.windowCol}
                            </th>
                            <th scope="col" className="py-3 px-3.5 border-b border-[#1e2d4f]">
                              {labels.tithiCol}
                            </th>
                            <th scope="col" className="py-3 px-3.5 border-b border-[#1e2d4f]">
                              {labels.rahuCol}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#162038] tabular-nums">
                          {mGroup.auspiciousDays.map((day) => {
                            const dayIso = getDayIso(mGroup.year, mGroup.monthNumber, day.dayNumber);
                            const fmt = formatRegionalCivilDate(dayIso, lang);
                            const masaInfo = getLocalizedMasaForDate(
                              new Date(`${dayIso}T12:00:00+05:30`),
                              lang
                            );
                            const tithiLoc = translateRegionalTithi(day.tithiName, lang);
                            const nakLoc = translateTerm(day.nakshatraName, lang) || day.nakshatraName;
                            return (
                              <ScheduleTableRow key={dayIso} isoDate={dayIso} allIsoDates={allIsoDates}>
                                <th
                                  scope="row"
                                  className="py-3 px-3.5 sticky left-0 z-10 bg-[#090e1a] border-b border-r border-[#162038] whitespace-nowrap font-bold text-white text-left"
                                >
                                  <div>
                                    {fmt.dateLabel}{' '}
                                    <ScheduleRowBadge isoDate={dayIso} allIsoDates={allIsoDates} />
                                  </div>
                                  <div className="text-[11px] font-normal text-amber-400">{fmt.weekday}</div>
                                </th>
                                <td className="py-3 px-3.5 border-b border-[#162038] whitespace-nowrap text-amber-200 font-semibold">
                                  {masaInfo.localizedMonth}
                                </td>
                                <td className="py-3 px-3.5 border-b border-[#162038] font-mono text-xs text-emerald-300 font-semibold">
                                  <div className="flex items-center gap-1.5">
                                    <Clock size={12} className="shrink-0" aria-hidden="true" />
                                    <span>{day.bestTimeWindows}</span>
                                  </div>
                                </td>
                                <td className="py-3 px-3.5 border-b border-[#162038] whitespace-nowrap">
                                  <div className="font-semibold text-white">{tithiLoc}</div>
                                  <div className="text-[11px] text-neutral-400">{nakLoc}</div>
                                </td>
                                <td className="py-3 px-3.5 border-b border-[#162038] whitespace-nowrap font-mono text-xs text-rose-300">
                                  {day.rahuKaal}
                                </td>
                              </ScheduleTableRow>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              );
            })}
          </div>

          <section className="space-y-3">
            <h2 className="text-lg sm:text-2xl font-bold text-white font-outfit">{labels.faqHeading}</h2>
            <div className="space-y-2.5">
              {localized.faqs.map((faq) => (
                <details
                  key={faq.question}
                  className="group p-4 rounded-2xl bg-[#090e1a]/90 border border-[#1a2542] open:border-emerald-500/40"
                >
                  <summary className="font-semibold text-sm sm:text-base text-white cursor-pointer list-none flex items-center justify-between gap-2">
                    <span>{faq.question}</span>
                    <span className="text-emerald-400 group-open:rotate-180 transition-transform shrink-0" aria-hidden="true">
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
