'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Sun, Sunrise, Sunset, Clock, Sparkles, ShieldAlert } from 'lucide-react';
import { CITIES, CityData, getCityBySlug } from '@/src/lib/cities';
import { calculatePanchang, LocationCoordinates } from '@/src/lib/vedic-astronomy';
import { formatInTimezone, getPostSunriseReferenceTimestamp } from '@/src/lib/date-utils';
import { SupportedLanguage, translateTerm } from '@/src/lib/i18n/translations';
import { getCulturalCalendarSystem, getLocalizedMasaForDate } from '@/src/lib/i18n/localized-pages';

type EmbedTheme = 'light' | 'dark';
type EmbedLang = 'en' | 'hi' | 'mr' | 'gu';

const EMBED_LABELS: Record<
  EmbedLang,
  {
    udayaTithi: string;
    ends: string;
    sunrise: string;
    sunset: string;
    rahuKaal: string;
    abhijit: string;
    selectCity: string;
    poweredBy: string;
  }
> = {
  en: {
    udayaTithi: 'Udaya Tithi',
    ends: 'Ends',
    sunrise: 'Sunrise',
    sunset: 'Sunset',
    rahuKaal: 'Rahu Kaal',
    abhijit: 'Abhijit Muhurat',
    selectCity: 'Select City',
    poweredBy: 'Live Panchang by DailyTithi.com',
  },
  hi: {
    udayaTithi: 'उदया तिथि',
    ends: 'समाप्ति',
    sunrise: 'सूर्योदय',
    sunset: 'सूर्यास्त',
    rahuKaal: 'राहु काल',
    abhijit: 'अभिजित मुहूर्त',
    selectCity: 'शहर चुनें',
    poweredBy: 'लाइव पंचांग • DailyTithi.com',
  },
  mr: {
    udayaTithi: 'उदया तिथी',
    ends: 'समाप्ती',
    sunrise: 'सूर्योदय',
    sunset: 'सूर्यास्त',
    rahuKaal: 'राहु काळ',
    abhijit: 'अभिजित मुहूर्त',
    selectCity: 'शहर निवडा',
    poweredBy: 'थेट पंचांग • DailyTithi.com',
  },
  gu: {
    udayaTithi: 'ઉદયા તિથિ',
    ends: 'સમાપ્તિ',
    sunrise: 'સૂર્યોદય',
    sunset: 'સૂર્યાસ્ત',
    rahuKaal: 'રાહુ કાળ',
    abhijit: 'અભિજિત મુહૂર્ત',
    selectCity: 'શહેર પસંદ કરો',
    poweredBy: 'લાઇવ પંચાંગ • DailyTithi.com',
  },
};

function sanitizeCityParam(raw: string | null): CityData {
  const cleaned = (raw || '').trim().toLowerCase();
  const matched = getCityBySlug(cleaned);
  return matched || CITIES[0];
}

function sanitizeThemeParam(raw: string | null): EmbedTheme {
  const cleaned = (raw || '').trim().toLowerCase();
  if (cleaned === 'dark') return 'dark';
  return 'light';
}

function sanitizeLangParam(raw: string | null): EmbedLang {
  const cleaned = (raw || '').trim().toLowerCase();
  if (cleaned === 'hi' || cleaned === 'mr' || cleaned === 'gu') {
    return cleaned;
  }
  return 'en';
}

function EmbedWidgetContent() {
  const searchParams = useSearchParams();
  const cityParam = searchParams.get('city');
  const themeParam = searchParams.get('theme');
  const langParam = searchParams.get('lang');

  const [selectedCity, setSelectedCity] = useState<CityData>(() => sanitizeCityParam(cityParam));
  const theme = sanitizeThemeParam(themeParam);
  const lang = sanitizeLangParam(langParam);
  const labels = EMBED_LABELS[lang];
  const isDark = theme === 'dark';

  useEffect(() => {
    setSelectedCity(sanitizeCityParam(cityParam));
  }, [cityParam]);

  const [currentDate, setCurrentDate] = useState<Date>(() =>
    getPostSunriseReferenceTimestamp(selectedCity.ianaTimezone)
  );

  useEffect(() => {
    setCurrentDate(new Date());
    const interval = setInterval(() => {
      setCurrentDate(new Date());
    }, 60_000);
    return () => clearInterval(interval);
  }, []);

  const location: LocationCoordinates = useMemo(
    () => ({
      name: selectedCity.name,
      country: selectedCity.country,
      latitude: selectedCity.latitude,
      longitude: selectedCity.longitude,
      timezone: selectedCity.timezone,
      ianaTimezone: selectedCity.ianaTimezone,
      regionName: selectedCity.state,
    }),
    [selectedCity]
  );

  const panchang = useMemo(
    () => calculatePanchang(currentDate, location, currentDate),
    [currentDate, location]
  );

  const udayaTithi = panchang.udayaTithi || panchang.tithi;
  const translatedTithi =
    translateTerm(udayaTithi.name, lang as SupportedLanguage) || udayaTithi.name;
  const translatedPaksha =
    translateTerm(udayaTithi.paksha, lang as SupportedLanguage) || udayaTithi.paksha;
  const masaInfo = getLocalizedMasaForDate(currentDate, lang as SupportedLanguage, location);
  const calSystem = getCulturalCalendarSystem(lang as SupportedLanguage);

  const rahuWindow = panchang.muhurats?.rahuKaal
    ? `${panchang.muhurats.rahuKaal.start} – ${panchang.muhurats.rahuKaal.end}`
    : '—';
  const abhijitWindow = panchang.muhurats?.abhijitMuhurat
    ? `${panchang.muhurats.abhijitMuhurat.start} – ${panchang.muhurats.abhijitMuhurat.end}`
    : '—';

  const formattedDate = formatInTimezone(currentDate, selectedCity.ianaTimezone, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const surfaceClass = isDark
    ? 'bg-[#090e1a] text-neutral-100 border-amber-500/35 shadow-[0_12px_36px_rgba(0,0,0,0.6)]'
    : 'bg-white text-slate-900 border-amber-500/40 shadow-[0_10px_30px_rgba(15,23,42,0.12)]';

  const subCardClass = isDark
    ? 'bg-[#0f172a] border-white/10 text-neutral-200'
    : 'bg-slate-50 border-slate-200 text-slate-800';

  const mutedText = isDark ? 'text-slate-400' : 'text-slate-600';

  return (
    <main
      aria-label="Daily Tithi Embed Widget"
      className={`w-full max-w-[340px] rounded-2xl border p-3.5 font-sans transition-colors ${surfaceClass}`}
    >
      {/* Top Location & Date Bar */}
      <header className="flex items-center justify-between gap-2 pb-2.5 border-b border-amber-500/20">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" aria-hidden="true" />
          <select
            value={selectedCity.slug}
            onChange={(e) => {
              const c = getCityBySlug(e.target.value);
              if (c) setSelectedCity(c);
            }}
            aria-label={labels.selectCity}
            className={`text-xs font-bold bg-transparent cursor-pointer focus:outline-none truncate ${
              isDark ? 'text-amber-300' : 'text-amber-700'
            }`}
          >
            {CITIES.map((c) => (
              <option
                key={c.slug}
                value={c.slug}
                className={isDark ? 'bg-[#0b1222] text-white' : 'bg-white text-slate-900'}
              >
                📍 {c.name}
              </option>
            ))}
          </select>
        </div>

        <time
          dateTime={currentDate.toISOString().split('T')[0]}
          suppressHydrationWarning
          className={`text-[11px] font-mono shrink-0 ${mutedText}`}
        >
          {formattedDate}
        </time>
      </header>

      {/* Active Udaya Tithi */}
      <section className="py-2.5 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className={`inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider ${mutedText}`}>
            <Sparkles size={11} className="text-amber-500 shrink-0" aria-hidden="true" />
            <span>{labels.udayaTithi}</span>
          </span>
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
              isDark
                ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                : 'bg-amber-50 border-amber-300 text-amber-800'
            }`}
          >
            {masaInfo.localizedMonth} ({calSystem})
          </span>
        </div>

        <div className="flex items-baseline justify-between gap-2">
          <h1
            className={`text-lg font-extrabold leading-tight font-outfit truncate ${
              isDark ? 'text-amber-200' : 'text-slate-900'
            }`}
          >
            {translatedTithi}
          </h1>
          <span className={`text-[11px] font-semibold shrink-0 ${mutedText}`}>
            {translatedPaksha}
          </span>
        </div>

        <div className={`flex items-center gap-1.5 text-[11px] font-mono ${mutedText}`}>
          <Clock size={11} className="text-amber-500 shrink-0" aria-hidden="true" />
          <span>{labels.ends}:</span>
          <strong className={isDark ? 'text-white' : 'text-slate-900'} suppressHydrationWarning>
            {udayaTithi.endTime}
          </strong>
        </div>
      </section>

      {/* Sunrise & Sunset */}
      <section className="grid grid-cols-2 gap-2 mb-2" aria-label="Sunrise and Sunset">
        <div className={`flex items-center gap-2 p-2 rounded-xl border ${subCardClass}`}>
          <Sunrise size={14} className="text-amber-500 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <span className={`text-[10px] block leading-tight ${mutedText}`}>{labels.sunrise}</span>
            <span className="text-xs font-mono font-bold block leading-tight tabular-nums" suppressHydrationWarning>
              {panchang.sunrise}
            </span>
          </div>
        </div>

        <div className={`flex items-center gap-2 p-2 rounded-xl border ${subCardClass}`}>
          <Sunset size={14} className="text-orange-500 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <span className={`text-[10px] block leading-tight ${mutedText}`}>{labels.sunset}</span>
            <span className="text-xs font-mono font-bold block leading-tight tabular-nums" suppressHydrationWarning>
              {panchang.sunset}
            </span>
          </div>
        </div>
      </section>

      {/* Rahu Kaal & Abhijit Muhurat */}
      <section className="space-y-1.5 mb-2.5" aria-label="Daily Muhurats">
        <div
          className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border text-[11px] ${
            isDark
              ? 'bg-rose-950/50 border-rose-500/35 text-rose-200'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <span className="inline-flex items-center gap-1 font-semibold">
            <ShieldAlert size={12} className="text-rose-500 shrink-0" aria-hidden="true" />
            <span>{labels.rahuKaal}</span>
          </span>
          <span className="font-mono font-bold tabular-nums" suppressHydrationWarning>
            {rahuWindow}
          </span>
        </div>

        <div
          className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border text-[11px] ${
            isDark
              ? 'bg-emerald-950/50 border-emerald-500/35 text-emerald-200'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          <span className="inline-flex items-center gap-1 font-semibold">
            <Sun size={12} className="text-emerald-500 shrink-0" aria-hidden="true" />
            <span>{labels.abhijit}</span>
          </span>
          <span className="font-mono font-bold tabular-nums" suppressHydrationWarning>
            {abhijitWindow}
          </span>
        </div>
      </section>

      {/* Attribution Footer */}
      <footer className="pt-2 text-center border-t border-amber-500/20">
        <a
          href="https://dailytithi.com/calendar"
          target="_blank"
          rel="noopener"
          className={`text-[11px] font-semibold hover:underline transition-colors inline-flex items-center gap-1 ${
            isDark ? 'text-amber-300' : 'text-amber-700'
          }`}
        >
          <span>{labels.poweredBy}</span>
        </a>
      </footer>
    </main>
  );
}

export default function EmbedPage() {
  return (
    <Suspense
      fallback={
        <div className="w-[320px] h-[300px] rounded-2xl bg-slate-900/90 border border-amber-500/25 flex items-center justify-center text-xs text-slate-300">
          Loading Daily Tithi...
        </div>
      }
    >
      <EmbedWidgetContent />
    </Suspense>
  );
}
