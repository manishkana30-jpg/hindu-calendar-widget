'use client';

import React, { useId, useMemo, useState } from 'react';
import { Calendar, Clock, MapPin, Moon, Sparkles, Sun } from 'lucide-react';
import { CITIES, CityData } from '@/src/lib/cities';
import { LocationCoordinates } from '@/src/lib/vedic-astronomy';
import {
  calculateJanmaTithi,
  JanmaTithiResult,
  MAX_JANMA_YEAR,
  MIN_JANMA_YEAR,
} from '@/src/lib/janma-tithi';
import { DownloadIcsButton } from './DownloadIcsButton';

function cityToLoc(c: CityData): LocationCoordinates {
  return {
    name: c.name,
    country: c.country,
    latitude: c.latitude,
    longitude: c.longitude,
    timezone: c.timezone,
    ianaTimezone: c.ianaTimezone,
    regionName: c.state,
  };
}

function validateDateInput(value: string): string | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return 'Enter a valid birth date (YYYY-MM-DD).';
  }
  const [y, m, d] = value.split('-').map(Number);
  if (y < MIN_JANMA_YEAR || y > MAX_JANMA_YEAR) {
    return `Enter a year between ${MIN_JANMA_YEAR} and ${MAX_JANMA_YEAR} for ephemeris accuracy.`;
  }
  const test = new Date(Date.UTC(y, m - 1, d));
  if (
    test.getUTCFullYear() !== y ||
    test.getUTCMonth() + 1 !== m ||
    test.getUTCDate() !== d
  ) {
    return 'Please enter a valid calendar day (e.g., Feb 29 only in leap years).';
  }
  return null;
}

export function JanmaTithiCalculator() {
  const formTitleId = useId();
  const dateHintId = useId();
  const dateErrorId = useId();

  const [birthDateIso, setBirthDateIso] = useState<string>('1995-08-15');
  const [birthTime24, setBirthTime24] = useState<string>('08:30');
  const [citySlug, setCitySlug] = useState<string>('delhi');
  const [locationMode, setLocationMode] = useState<'city' | 'custom'>('city');
  const [customLat, setCustomLat] = useState<string>('28.6139');
  const [customLng, setCustomLng] = useState<string>('77.2090');

  const [dateTouched, setDateTouched] = useState<boolean>(false);
  const [submittedInput, setSubmittedInput] = useState<{
    birthDateIso: string;
    birthTime24: string;
    location: LocationCoordinates;
  }>(() => ({
    birthDateIso: '1995-08-15',
    birthTime24: '08:30',
    location: cityToLoc(CITIES[0]),
  }));

  const dateError = dateTouched ? validateDateInput(birthDateIso) : null;

  const resolvedFormLocation = useMemo<LocationCoordinates>(() => {
    if (locationMode === 'custom') {
      const lat = Number(customLat);
      const lng = Number(customLng);
      const validLat = Number.isFinite(lat) && lat >= -65 && lat <= 65 ? lat : 28.6139;
      const validLng = Number.isFinite(lng) && lng >= -180 && lng <= 180 ? lng : 77.209;
      let tzName = 'Asia/Kolkata';
      try {
        tzName = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
      } catch {
        tzName = 'Asia/Kolkata';
      }
      return {
        name: `${validLat.toFixed(2)}°, ${validLng.toFixed(2)}°`,
        country: 'Custom',
        latitude: validLat,
        longitude: validLng,
        timezone: -new Date().getTimezoneOffset() / 60,
        ianaTimezone: tzName,
        regionName: 'Custom Coordinates',
      };
    }
    const found = CITIES.find((c) => c.slug === citySlug) || CITIES[0];
    return cityToLoc(found);
  }, [locationMode, citySlug, customLat, customLng]);

  const result = useMemo<{ data?: JanmaTithiResult; error?: string }>(() => {
    try {
      const computed = calculateJanmaTithi(submittedInput, '2027-01-01');
      return { data: computed };
    } catch (err: unknown) {
      return {
        error: err instanceof Error ? err.message : 'Unable to calculate Janma Tithi.',
      };
    }
  }, [submittedInput]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setDateTouched(true);
    const errMsg = validateDateInput(birthDateIso);
    if (errMsg) return;

    setSubmittedInput({
      birthDateIso,
      birthTime24: birthTime24 || '12:00',
      location: resolvedFormLocation,
    });
  };

  return (
    <div className="space-y-8">
      {/* Input Form */}
      <form
        onSubmit={handleSubmit}
        noValidate
        aria-labelledby={formTitleId}
        className="p-4 sm:p-6 rounded-3xl bg-gradient-to-br from-[#0e1629] via-[#090e1a] to-[#140d04] border border-amber-500/35 shadow-xl space-y-5"
      >
        <div className="flex items-center justify-between gap-2 flex-wrap border-b border-white/10 pb-3">
          <h2 id={formTitleId} className="text-lg sm:text-xl font-bold text-white font-outfit flex items-center gap-2">
            <Sparkles size={18} className="text-amber-400" aria-hidden="true" />
            <span>Enter Your Birth Details</span>
          </h2>
          <span className="text-xs font-mono text-amber-300/90">
            Supported Range: {MIN_JANMA_YEAR} – {MAX_JANMA_YEAR}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Birth Date */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="janma-birth-date" className="text-xs font-semibold text-neutral-200">
              Gregorian Birth Date <span aria-hidden="true" className="text-amber-400">*</span>
            </label>
            <span id={dateHintId} className="text-[11px] text-neutral-400">
              Valid years: {MIN_JANMA_YEAR}–{MAX_JANMA_YEAR}
            </span>
            <input
              id="janma-birth-date"
              name="birthDate"
              type="date"
              required
              min={`${MIN_JANMA_YEAR}-01-01`}
              max={`${MAX_JANMA_YEAR}-12-31`}
              value={birthDateIso}
              onChange={(e) => setBirthDateIso(e.target.value)}
              onBlur={() => setDateTouched(true)}
              aria-describedby={dateError ? `${dateHintId} ${dateErrorId}` : dateHintId}
              aria-invalid={dateError ? 'true' : 'false'}
              className="w-full px-3 py-2.5 min-h-[44px] rounded-xl bg-[#070b16] border border-[#233152] focus:border-amber-400 text-sm text-white focus:outline-none focus:ring-2 focus:ring-amber-400/50"
            />
            {dateError && (
              <div id={dateErrorId} role="alert" className="text-xs text-rose-300 flex items-center gap-1">
                <span role="img" aria-label="Error">❌</span>
                <span>{dateError}</span>
              </div>
            )}
          </div>

          {/* Birth Time */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="janma-birth-time" className="text-xs font-semibold text-neutral-200">
              Local Birth Time
            </label>
            <span className="text-[11px] text-neutral-400">24-hour / local clock</span>
            <input
              id="janma-birth-time"
              name="birthTime"
              type="time"
              value={birthTime24}
              onChange={(e) => setBirthTime24(e.target.value)}
              className="w-full px-3 py-2.5 min-h-[44px] rounded-xl bg-[#070b16] border border-[#233152] focus:border-amber-400 text-sm text-white focus:outline-none focus:ring-2 focus:ring-amber-400/50"
            />
          </div>

          {/* Birth Location Mode */}
          <fieldset className="flex flex-col gap-1.5">
            <legend className="text-xs font-semibold text-neutral-200">Location Method</legend>
            <span className="text-[11px] text-neutral-400">City preset or coordinates</span>
            <div className="flex items-center gap-3 min-h-[44px]">
              <label className="inline-flex items-center gap-1.5 text-xs text-neutral-200 cursor-pointer">
                <input
                  type="radio"
                  name="locationMode"
                  value="city"
                  checked={locationMode === 'city'}
                  onChange={() => setLocationMode('city')}
                  className="accent-amber-400"
                />
                <span>City List</span>
              </label>
              <label className="inline-flex items-center gap-1.5 text-xs text-neutral-200 cursor-pointer">
                <input
                  type="radio"
                  name="locationMode"
                  value="custom"
                  checked={locationMode === 'custom'}
                  onChange={() => setLocationMode('custom')}
                  className="accent-amber-400"
                />
                <span>Lat / Lng</span>
              </label>
            </div>
          </fieldset>

          {/* City Select or Lat/Lng */}
          {locationMode === 'city' ? (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="janma-birth-city" className="text-xs font-semibold text-neutral-200">
                Birth City
              </label>
              <span className="text-[11px] text-neutral-400">Adjusts sunrise &amp; timezone</span>
              <select
                id="janma-birth-city"
                name="birthCity"
                value={citySlug}
                onChange={(e) => setCitySlug(e.target.value)}
                className="w-full px-3 py-2.5 min-h-[44px] rounded-xl bg-[#070b16] border border-[#233152] focus:border-amber-400 text-sm text-white focus:outline-none focus:ring-2 focus:ring-amber-400/50"
              >
                {CITIES.map((c) => (
                  <option key={c.slug} value={c.slug} className="bg-[#0b1222] text-white">
                    {c.name} ({c.country === 'India' ? c.state : c.country})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="janma-lat" className="text-xs font-semibold text-neutral-200">
                  Latitude
                </label>
                <span className="text-[11px] text-neutral-400">-65 to 65</span>
                <input
                  id="janma-lat"
                  name="latitude"
                  type="number"
                  step="0.01"
                  min="-65"
                  max="65"
                  value={customLat}
                  onChange={(e) => setCustomLat(e.target.value)}
                  className="w-full px-2.5 py-2.5 min-h-[44px] rounded-xl bg-[#070b16] border border-[#233152] text-sm text-white"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="janma-lng" className="text-xs font-semibold text-neutral-200">
                  Longitude
                </label>
                <span className="text-[11px] text-neutral-400">-180 to 180</span>
                <input
                  id="janma-lng"
                  name="longitude"
                  type="number"
                  step="0.01"
                  min="-180"
                  max="180"
                  value={customLng}
                  onChange={(e) => setCustomLng(e.target.value)}
                  className="w-full px-2.5 py-2.5 min-h-[44px] rounded-xl bg-[#070b16] border border-[#233152] text-sm text-white"
                />
              </div>
            </div>
          )}
        </div>

        <div className="pt-1 flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-xl bg-gradient-to-r from-amber-400 via-orange-400 to-amber-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 text-sm font-extrabold shadow-lg transition-all cursor-pointer active:scale-[0.98]"
          >
            <Moon size={16} aria-hidden="true" />
            <span>Calculate Janma Tithi</span>
          </button>
        </div>
      </form>

      {/* Output Summary */}
      {result.error ? (
        <div role="alert" className="p-4 rounded-2xl bg-rose-950/50 border border-rose-500/40 text-rose-200 text-sm">
          {result.error}
        </div>
      ) : result.data ? (
        <div className="space-y-6">
          {/* Core Birth Panchang Grid */}
          <section
            aria-label="Calculated Birth Panchang Details"
            className="p-4 sm:p-6 rounded-3xl bg-[#090e1a] border border-[#1e2d4f] shadow-xl space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#162038]">
              <div>
                <span className="text-xs font-mono text-amber-400 uppercase tracking-wider">
                  Astronomical Birth Snapshot
                </span>
                <h3 className="text-lg sm:text-2xl font-extrabold text-white font-outfit">
                  {result.data.birthDisplayFormatted}
                </h3>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-mono text-neutral-300 bg-[#0e1629] px-3 py-1.5 rounded-xl border border-[#1e2d4f]">
                <MapPin size={13} className="text-amber-400" aria-hidden="true" />
                <span>{result.data.cityName}</span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-2xl bg-[#0e1629] border border-amber-500/35">
                <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                  Janma Tithi
                </div>
                <div className="text-lg font-extrabold text-white font-outfit mt-1">
                  {result.data.tithiName}
                </div>
                <div className="text-[11px] font-mono text-neutral-400 mt-1">
                  {result.data.tithiBeginsOnBirth} → {result.data.tithiEndsOnBirth}
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#0e1629] border border-sky-500/35">
                <div className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
                  Janma Nakshatra
                </div>
                <div className="text-lg font-extrabold text-white font-outfit mt-1">
                  {result.data.nakshatraName}
                </div>
                <div className="text-xs text-sky-200 mt-1">
                  Pada {result.data.nakshatraPada}
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#0e1629] border border-emerald-500/35">
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                  Vedic Lunar Month
                </div>
                <div className="text-sm font-bold text-white mt-1">
                  Purnimanta: <span className="text-amber-200">{result.data.purnimantaMonth}</span>
                </div>
                <div className="text-sm font-bold text-white mt-0.5">
                  Amanta: <span className="text-emerald-300">{result.data.amantaMonth}</span>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#0e1629] border border-purple-500/35">
                <div className="text-[11px] font-bold uppercase tracking-wider text-purple-300">
                  Vikram Samvat Year
                </div>
                <div className="text-lg font-extrabold text-white font-outfit mt-1">
                  VS {result.data.vikramSamvatBirth}
                </div>
                <div className="text-xs text-neutral-300 mt-1 flex items-center gap-1.5">
                  <Sun size={12} className="text-amber-400" aria-hidden="true" />
                  <span>
                    {result.data.sunriseOnBirthDay} / {result.data.sunsetOnBirthDay}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Next 5 Hindu Birthdays Table + ICS Export */}
          <section className="p-4 sm:p-6 rounded-3xl bg-[#090e1a] border border-[#1a2542] shadow-xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg sm:text-xl font-bold text-white font-outfit flex items-center gap-2">
                  <Calendar size={19} className="text-amber-400" aria-hidden="true" />
                  <span>Next 5 Upcoming Hindu Birthdays (Varshavriddhi)</span>
                </h3>
                <p className="text-xs text-neutral-400 mt-0.5">
                  Accounts for Adhika Masa and Kshaya Tithi rules using sunrise alignment.
                </p>
              </div>
              <DownloadIcsButton
                events={result.data.icsEvents}
                filename={`dailytithi-hindu-birthdays-${result.data.birthDateIso}.ics`}
                calendarName={`Hindu Birthdays (${result.data.tithiName})`}
                label="Export 5 Hindu Birthdays (.ics)"
              />
            </div>

            <div
              tabIndex={0}
              role="region"
              aria-label="Next 5 Hindu Birthdays table"
              className="w-full overflow-x-auto rounded-2xl border border-[#1e2d4f] bg-[#070b16]"
            >
              <table className="min-w-[680px] w-full text-left text-xs sm:text-sm border-separate border-spacing-0">
                <caption className="sr-only">
                  Next 5 Gregorian dates matching your Vedic Janma Tithi and Lunar Month.
                </caption>
                <thead className="bg-[#0e1629] text-neutral-300 font-bold text-xs uppercase font-outfit">
                  <tr>
                    <th scope="col" className="py-3 px-3.5 border-b border-[#1e2d4f]">Gregorian Date</th>
                    <th scope="col" className="py-3 px-3.5 border-b border-[#1e2d4f]">Lunar Month</th>
                    <th scope="col" className="py-3 px-3.5 border-b border-[#1e2d4f]">Tithi Window</th>
                    <th scope="col" className="py-3 px-3.5 border-b border-[#1e2d4f]">Samvat &amp; Sunrise</th>
                    <th scope="col" className="py-3 px-3.5 border-b border-[#1e2d4f]">Shastra Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#162038] tabular-nums">
                  {result.data.upcomingBirthdays.map((b) => (
                    <tr key={b.isoDate} className="hover:bg-[#10182d]">
                      <th scope="row" className="py-3 px-3.5 font-bold text-white whitespace-nowrap text-left">
                        <div>{b.dateFormatted}</div>
                        <div className="text-[11px] font-normal text-amber-400">{b.isoDate}</div>
                      </th>
                      <td className="py-3 px-3.5 whitespace-nowrap">
                        <div className="font-semibold text-amber-200">{b.lunarMonthPurnimanta} (Purnimanta)</div>
                        <div className="text-[11px] text-neutral-400">{b.lunarMonthAmanta} (Amanta)</div>
                      </td>
                      <td className="py-3 px-3.5 whitespace-nowrap font-mono text-xs text-neutral-200">
                        <div className="font-semibold text-emerald-300">{b.tithiName}</div>
                        <div className="flex items-center gap-1 text-neutral-400">
                          <Clock size={11} aria-hidden="true" />
                          <span>
                            {b.tithiBegins} → {b.tithiEnds}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3.5 whitespace-nowrap font-mono text-xs text-neutral-300">
                        <div>VS {b.vikramSamvat}</div>
                        <div className="text-amber-300">Sunrise: {b.sunrise}</div>
                      </td>
                      <td className="py-3 px-3.5 text-xs text-neutral-300">{b.observanceNote}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}
