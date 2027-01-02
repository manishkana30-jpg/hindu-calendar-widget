import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Info, Sparkles } from 'lucide-react';
import { HinduPanchangWidget } from '@/app/components/HinduPanchangWidget';
import { WidgetErrorBoundary } from '@/app/components/WidgetErrorBoundary';
import { InstallAppButton } from '@/app/components/InstallAppButton';
import { CitySearchModal } from '@/app/components/CitySearchModal';
import { Footer } from '@/src/components/Footer';
import { BackgroundAlertsSetup } from '@/src/components/BackgroundAlertsSetup';
import { LanguageProvider } from '@/src/context/LanguageContext';
import { calculatePanchang } from '@/src/lib/vedic-astronomy';
import {
  CANONICAL_DEFAULT_LOCATION,
  fitMetaDescription,
  getPostSunriseServerTimestamp,
} from '@/src/lib/seo-city-helpers';
import { generateBreadcrumbSchema } from '@/src/lib/seo-schemas';
import {
  buildLanguageAlternates,
  isRegionalLang,
  LANG_DISPLAY_META,
  LOCALIZED_CALENDAR_COPY,
  REGIONAL_LANGS,
} from '@/src/lib/i18n/localized-pages';

export const revalidate = 3600;
export const dynamicParams = false;

interface PageProps {
  params: Promise<{ lang: string }>;
}

export async function generateStaticParams() {
  return REGIONAL_LANGS.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang } = await params;
  if (!isRegionalLang(lang)) {
    return { title: 'Calendar Not Found' };
  }

  const copy = LOCALIZED_CALENDAR_COPY[lang];
  const meta = LANG_DISPLAY_META[lang];
  const canonicalUrl = `https://dailytithi.com/${lang}/calendar`;
  const description = fitMetaDescription(copy.metaDescription);

  return {
    title: {
      absolute: copy.seoTitle,
    },
    description,
    alternates: {
      canonical: canonicalUrl,
      languages: buildLanguageAlternates('/calendar'),
    },
    openGraph: {
      type: 'website',
      locale: meta.ogLocale,
      url: canonicalUrl,
      title: copy.seoTitle,
      description,
      siteName: 'Daily Tithi',
      images: [
        {
          url: 'https://dailytithi.com/api/og?city=delhi',
          width: 1200,
          height: 630,
          alt: copy.h1,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: copy.seoTitle,
      description,
      images: ['https://dailytithi.com/api/og?city=delhi'],
    },
  };
}

export default async function LocalizedCalendarPage({ params }: PageProps) {
  const { lang } = await params;
  if (!isRegionalLang(lang)) {
    notFound();
  }

  const copy = LOCALIZED_CALENDAR_COPY[lang];
  const meta = LANG_DISPLAY_META[lang];
  const serverNoon = getPostSunriseServerTimestamp(CANONICAL_DEFAULT_LOCATION.ianaTimezone);
  const initialData = calculatePanchang(serverNoon, CANONICAL_DEFAULT_LOCATION);

  const webAppSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    '@id': `https://dailytithi.com/${lang}/calendar#webapp`,
    name: copy.h1,
    url: `https://dailytithi.com/${lang}/calendar`,
    applicationCategory: 'LifestyleApplication',
    operatingSystem: 'All',
    inLanguage: meta.inLanguage,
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
    { name: copy.homeLabel, url: 'https://dailytithi.com' },
    { name: copy.calendarLabel, url: `https://dailytithi.com/${lang}/calendar` },
  ]);

  return (
    <LanguageProvider defaultLanguage={lang}>
      <div className="min-h-dvh w-full max-w-full bg-[#050811] text-neutral-100 font-sans selection:bg-amber-500/30 selection:text-amber-200 overflow-x-clip touch-pan-y pb-20">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(webAppSchema).replace(/</g, '\\u003c') }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema).replace(/</g, '\\u003c') }}
        />

        <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10" aria-hidden="true">
          <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[800px] h-[550px] rounded-full bg-[radial-gradient(ellipse_at_center,_rgba(245,158,11,0.16)_0%,_rgba(234,88,12,0.08)_45%,_transparent_70%)]" />
        </div>

        <header className="sticky top-0 z-40 bg-[#070b16]/90 backdrop-blur-xl border-b border-[#162038]">
          <nav
            aria-label="Primary utility bar"
            className="max-w-6xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <Link
                href={`/${lang}/calendar`}
                className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500/20 via-orange-500/15 to-amber-500/10 border border-amber-500/40 flex items-center justify-center text-lg shrink-0 shadow-[0_0_15px_rgba(245,158,11,0.25)] select-none"
                aria-label="Daily Tithi"
              >
                🕉️
              </Link>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-sm sm:text-base font-extrabold tracking-tight text-white truncate font-outfit">
                    Daily Tithi
                  </span>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-950/90 border border-emerald-400/50 text-emerald-300 text-[9px] font-mono font-bold select-none shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    <span>LIVE</span>
                  </span>
                </div>
                <span className="text-[10px] text-amber-400/90 font-mono truncate block">
                  {copy.traditionBadge}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {/* Direct Language Switcher */}
              <div className="hidden sm:flex items-center gap-1 px-1.5 py-1 rounded-xl bg-[#0e1629] border border-[#233152] text-[11px] font-semibold">
                <Link
                  href="/calendar"
                  className="px-2 py-1 rounded-lg text-neutral-300 hover:text-white hover:bg-[#16213d] transition-colors"
                >
                  EN
                </Link>
                {REGIONAL_LANGS.map((code) => (
                  <Link
                    key={code}
                    href={`/${code}/calendar`}
                    aria-current={code === lang ? 'page' : undefined}
                    className={`px-2 py-1 rounded-lg transition-colors ${
                      code === lang
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        : 'text-neutral-300 hover:text-white hover:bg-[#16213d]'
                    }`}
                  >
                    {LANG_DISPLAY_META[code].nativeName}
                  </Link>
                ))}
              </div>

              <CitySearchModal />
              <InstallAppButton />

              <Link
                href="/"
                title={copy.aboutTithiCta}
                aria-label={copy.aboutTithiCta}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[40px] rounded-xl bg-[#11192e] hover:bg-[#16213d] border border-[#233152] text-xs font-semibold text-neutral-300 hover:text-amber-300 transition-colors shrink-0"
              >
                <Info size={14} className="text-amber-400 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">{copy.aboutTithiCta}</span>
              </Link>
            </div>
          </nav>
        </header>

        <main className="pt-4 sm:pt-6 pb-8 px-2.5 sm:px-6 max-w-6xl mx-auto">
          <div className="mb-4 text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-300 text-[10px] sm:text-xs font-mono font-semibold mb-2">
              <Sparkles size={12} aria-hidden="true" />
              <span>{copy.traditionBadge}</span>
            </div>
            <h1 className="text-xl sm:text-3xl font-extrabold text-white font-outfit tracking-tight">
              {copy.h1}
            </h1>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">{copy.subtitle}</p>
          </div>

          <WidgetErrorBoundary>
            <HinduPanchangWidget
              initialLocation={CANONICAL_DEFAULT_LOCATION}
              initialData={initialData}
              initialTimestamp={serverNoon.getTime()}
              initialLanguage={lang}
              hideHeaderInstallButton={true}
            />
          </WidgetErrorBoundary>

          <BackgroundAlertsSetup />
        </main>

        <Footer />
      </div>
    </LanguageProvider>
  );
}
