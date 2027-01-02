'use client';

import React, { useMemo, useState } from 'react';
import { Calendar, Clock, MapPin, Moon, Sun, Sunrise, Sunset } from 'lucide-react';
import { CITIES, CityData } from '@/src/lib/cities';
import { Festival2027Occurrence, getFestival2027BySlug } from '@/src/lib/festival-2027-data';
import { LocationCoordinates } from '@/src/lib/vedic-astronomy';
import { DownloadIcsButton } from './DownloadIcsButton';

export interface FestivalCityViewerProps {
  slug: string;
  initialFestival: Festival2027Occurrence;
}

function cityToLocation(city: CityData): LocationCoordinates {
  return {
    name: city.name,
    country: city.country,
    latitude: city.latitude,
    longitude: city.longitude,
    timezone: city.timezone,
    ianaTimezone: city.ianaTimezone,
    regionName: city.state,
  };
}

export function FestivalCityViewer({ slug, initialFestival }: FestivalCityViewerProps) {
  const [selectedSlug, setSelectedSlug] = useState<string>('delhi');

  const activeCity = useMemo(() => {
    return CITIES.find((c) => c.slug === selectedSlug) || CITIES[0];
  }, [selectedSlug]);

  const activeFestival = useMemo(() => {
    if (selectedSlug === 'delhi') {
      return initialFestival;
    }
    const loc = cityToLocation(activeCity);
    return getFestival2027BySlug(slug, loc) || initialFestival;
  }, [selectedSlug, activeCity, slug, initialFestival]);

  return (
    <section
      aria-label="City-specific 2027 festival timings"
      className="p-4 sm:p-6 rounded-3xl bg-gradient-to-br from-[#0e1629] via-[#090e1a] to-[#140d04] border border-amber-500/35 shadow-xl space-y-5"
    >
      {/* Top Bar: City Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
        <div className="flex items-center gap-2 text-xs sm:text-sm text-neutral-300">
          <MapPin size={15} className="text-amber-400 shrink-0" aria-hidden="true" />
          <span>
            Computed for{' '}
            <strong className="text-white">
              {activeCity.name}, {activeCity.state || activeCity.country}
            </strong>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="festival-city-select"
            className="text-xs font-semibold text-neutral-300 shrink-0"
          >
            Change City:
          </label>
          <select
            id="festival-city-select"
            name="city"
            value={selectedSlug}
            onChange={(e) => setSelectedSlug(e.target.value)}
            className="px-3 py-2 min-h-[40px] rounded-xl bg-[#070b16] border border-amber-500/35 text-xs sm:text-sm font-semibold text-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-400 cursor-pointer"
          >
            {CITIES.map((city) => (
              <option key={city.slug} value={city.slug} className="bg-[#0b1222] text-white">
                {city.name} ({city.country === 'India' ? city.state : city.country})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Primary Timing Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-left">
        <div className="p-3.5 rounded-2xl bg-[#070b16]/90 border border-amber-500/30 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-400">
            <Calendar size={13} aria-hidden="true" />
            <span>Observed Date</span>
          </div>
          <div className="text-base sm:text-lg font-extrabold text-white font-outfit tabular-nums">
            {activeFestival.dateFormatted}
          </div>
          <div className="text-xs text-neutral-400">
            {activeFestival.purnimantaMonthName} (Purnimanta) • {activeFestival.amantaMonthName} (Amanta)
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-[#070b16]/90 border border-emerald-500/35 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
            <Clock size={13} aria-hidden="true" />
            <span>{activeFestival.muhuratLabel}</span>
          </div>
          <div className="text-sm sm:text-base font-extrabold text-emerald-300 font-mono tabular-nums">
            {activeFestival.muhuratWindow}
          </div>
          <div className="text-[11px] text-neutral-400">Local city horizon time</div>
        </div>

        <div className="p-3.5 rounded-2xl bg-[#070b16]/90 border border-sky-500/30 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-400">
            <Moon size={13} aria-hidden="true" />
            <span>Tithi Span ({activeFestival.tithiName})</span>
          </div>
          <div className="text-xs font-mono text-neutral-200 tabular-nums">
            <div>Begins: {activeFestival.tithiBegins}</div>
            <div>Ends: {activeFestival.tithiEnds}</div>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-[#070b16]/90 border border-orange-500/30 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-orange-400">
            <Sun size={13} aria-hidden="true" />
            <span>Solar &amp; Lunar Horizon</span>
          </div>
          <div className="text-xs font-mono text-neutral-200 tabular-nums space-y-0.5">
            <div className="flex items-center gap-1.5">
              <Sunrise size={12} className="text-amber-400" aria-hidden="true" />
              <span>Sunrise: {activeFestival.sunrise}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Sunset size={12} className="text-orange-400" aria-hidden="true" />
              <span>Sunset: {activeFestival.sunset}</span>
            </div>
            {activeFestival.moonrise && (
              <div className="flex items-center gap-1.5 text-amber-200">
                <Moon size={12} className="text-amber-300" aria-hidden="true" />
                <span>Moonrise: {activeFestival.moonrise}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {activeFestival.notes && (
        <p className="text-xs text-amber-200/90 bg-amber-500/10 border border-amber-500/25 rounded-xl px-3.5 py-2.5">
          {activeFestival.notes}
        </p>
      )}

      <div className="pt-2 flex items-center justify-end">
        <DownloadIcsButton
          events={[
            {
              uid: `festival-${slug}-${activeCity.slug}-${activeFestival.isoDate}`,
              isoDate: activeFestival.isoDate,
              summary: `${activeFestival.shortName} 2027 (${activeCity.name})`,
              description: `${activeFestival.name} in ${activeCity.name}: ${activeFestival.tithiName} (Begins: ${activeFestival.tithiBegins}, Ends: ${activeFestival.tithiEnds}). ${activeFestival.muhuratLabel}: ${activeFestival.muhuratWindow}. Sunrise: ${activeFestival.sunrise}. https://dailytithi.com/festival/${slug}`,
              location: `${activeCity.name}, ${activeCity.country}`,
              url: `https://dailytithi.com/festival/${slug}`,
            },
          ]}
          filename={`dailytithi-${slug}-${activeCity.slug}-2027.ics`}
          calendarName={`${activeFestival.shortName} 2027`}
          label={`Add ${activeFestival.shortName} (.ics)`}
        />
      </div>
    </section>
  );
}
