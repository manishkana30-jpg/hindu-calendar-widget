import {
  HINDU_MONTHS,
  LocationCoordinates,
  NAKSHATRAS,
  TITHIS,
  getJulianDay,
  getLunarMonthDetails,
  getSamvatDetails,
  getSiderealMoonLongitude,
  resolveTimezoneOffset,
  calculateSunTimes,
} from './vedic-astronomy';
import {
  addCivilDays,
  formatInTimezone,
  formatShortDateInTimezone,
  formatTime12hInTimezone,
  getCanonicalNoonTimestamp,
  getTodayInTimezone,
  isValidCivilDate,
} from './date-utils';
import {
  findTithiBoundaries,
  getTithiAtTimestamp,
  getTithiIndexAtTimestamp,
  getTithiOverlapWithWindow,
} from './tithi-transitions';
import { IcsCalendarEvent } from './ics-generator';
import { CANONICAL_DEFAULT_LOCATION } from './seo-city-helpers';

export const MIN_JANMA_YEAR = 1920;
export const MAX_JANMA_YEAR = 2035;

export interface JanmaTithiInput {
  birthDateIso: string; // YYYY-MM-DD
  birthTime24: string; // HH:mm
  location: LocationCoordinates;
}

export interface UpcomingHinduBirthday {
  gregorianYear: number;
  isoDate: string;
  dateFormatted: string;
  weekday: string;
  vikramSamvat: number;
  tithiName: string;
  lunarMonthPurnimanta: string;
  lunarMonthAmanta: string;
  tithiBegins: string;
  tithiEnds: string;
  sunrise: string;
  observanceNote: string;
}

export interface JanmaTithiResult {
  birthDateIso: string;
  birthTime24: string;
  birthDisplayFormatted: string;
  cityName: string;
  tithiIndex: number;
  tithiName: string;
  paksha: 'Shukla' | 'Krishna';
  nakshatraName: string;
  nakshatraPada: number;
  amantaMonth: string;
  purnimantaMonth: string;
  isBirthAdhikaMasa: boolean;
  vikramSamvatBirth: number;
  shakaSamvatBirth: number;
  samvatsaraName: string;
  sunriseOnBirthDay: string;
  sunsetOnBirthDay: string;
  tithiBeginsOnBirth: string;
  tithiEndsOnBirth: string;
  upcomingBirthdays: UpcomingHinduBirthday[];
  icsEvents: IcsCalendarEvent[];
}

function getTzParts(date: Date, timeZone: string): Record<string, string> {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const map: Record<string, string> = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== 'literal') map[part.type] = part.value;
  }
  return map;
}

/**
 * Converts a local civil YYYY-MM-DD and HH:mm in an IANA timezone into an exact UTC Date
 * without depending on the host/browser timezone.
 */
export function localDateTimeToUtcDate(
  isoDate: string,
  time24: string,
  ianaTimezone: string = 'Asia/Kolkata'
): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  const [hh, mm] = (time24 || '12:00').split(':').map(Number);
  const safeHour = Number.isFinite(hh) && hh >= 0 && hh <= 23 ? hh : 12;
  const safeMin = Number.isFinite(mm) && mm >= 0 && mm <= 59 ? mm : 0;

  let guessMs = Date.UTC(y, m - 1, d, safeHour, safeMin, 0);
  const targetMs = Date.UTC(y, m - 1, d, safeHour, safeMin, 0);

  for (let i = 0; i < 3; i++) {
    try {
      const parts = getTzParts(new Date(guessMs), ianaTimezone);
      const renderedHr = parts.hour === '24' ? 0 : Number(parts.hour);
      const renderedMs = Date.UTC(
        Number(parts.year),
        Number(parts.month) - 1,
        Number(parts.day),
        renderedHr,
        Number(parts.minute),
        Number(parts.second)
      );
      const delta = targetMs - renderedMs;
      if (Math.abs(delta) < 1000) break;
      guessMs += delta;
    } catch {
      // Fallback UTC+05:30 if host lacks timezone rule
      guessMs = targetMs - 5.5 * 3600_000;
      break;
    }
  }

  return new Date(guessMs);
}

/**
 * Computes lunar month safely even within 1.5 days of Amavasya (New Moon),
 * preventing New Moon self-bracketing from falsely flagging normal days as Adhika.
 */
function getSafeLunarMonthForTithi(instantMs: number, tithiIndex: number) {
  const probeMs =
    tithiIndex <= 3
      ? instantMs + 6 * 86400_000
      : tithiIndex >= 28
      ? instantMs - 6 * 86400_000
      : instantMs;
  return getLunarMonthDetails(new Date(probeMs));
}

function stripAdhikaPrefix(monthName: string): string {
  return monthName.replace(/^Adhika\s+/i, '').trim();
}

/**
 * Calculates Janma Tithi, Janma Nakshatra, Vikram Samvat, Amanta/Purnimanta month,
 * and the next 5 upcoming Hindu birthdays (properly handling Adhika Masa & Kshaya Tithi).
 */
export function calculateJanmaTithi(
  input: JanmaTithiInput,
  referenceFromIso?: string
): JanmaTithiResult {
  const [yStr, mStr, dStr] = (input.birthDateIso || '').split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);

  if (!isValidCivilDate(y, m, d) || y < MIN_JANMA_YEAR || y > MAX_JANMA_YEAR) {
    throw new Error(
      `Birth date must be a valid calendar date between ${MIN_JANMA_YEAR}-01-01 and ${MAX_JANMA_YEAR}-12-31.`
    );
  }

  const location = input.location || CANONICAL_DEFAULT_LOCATION;
  const tzName = location.ianaTimezone || 'Asia/Kolkata';
  const safeTime = /^\d{2}:\d{2}$/.test(input.birthTime24) ? input.birthTime24 : '12:00';
  const birthInstant = localDateTimeToUtcDate(input.birthDateIso, safeTime, tzName);
  const tzOffset = resolveTimezoneOffset(birthInstant, location);

  const sunOnBirth = calculateSunTimes(
    birthInstant,
    location.latitude,
    location.longitude,
    tzOffset,
    location.elevation ?? 0,
    tzName
  );

  const birthTithi = getTithiAtTimestamp(birthInstant.getTime(), location);
  const tObj = TITHIS[(birthTithi.index - 1) % 30];
  const birthBounds = findTithiBoundaries(birthTithi.index, birthInstant.getTime());
  const lunarBirth = getSafeLunarMonthForTithi(birthInstant.getTime(), birthTithi.index);
  const samvatBirth = getSamvatDetails(sunOnBirth.sunriseDate, tzName, tzOffset);

  // Compute exact Sidereal Nakshatra & Pada at birth instant
  const jdBirth = getJulianDay(birthInstant);
  const sidMoon = getSiderealMoonLongitude(jdBirth);
  const nakSpanDeg = 360 / 27;
  const nakIdx = Math.floor(sidMoon / nakSpanDeg) % 27;
  const remDeg = sidMoon - nakIdx * nakSpanDeg;
  const pada = Math.min(4, Math.floor(remDeg / (nakSpanDeg / 4)) + 1);
  const nakshatraName = NAKSHATRAS[nakIdx]?.name || 'Ashwini';

  // Target lunar identification for matching future Hindu birthdays
  const targetBaseAmanta = stripAdhikaPrefix(lunarBirth.amantaMonth);
  const targetTithiIdx = birthTithi.index;
  const todayIso = referenceFromIso || getTodayInTimezone(tzName, tzOffset).isoDate;
  const [todayYear] = todayIso.split('-').map(Number);

  // Bounded forward scan across up to 8 years from max(todayYear, birthYear + 1) to collect 5 birthdays
  const startSearchIso =
    input.birthDateIso >= todayIso
      ? addCivilDays(input.birthDateIso, 200).isoDate
      : todayIso;

  const upcomingBirthdays: UpcomingHinduBirthday[] = [];
  const maxDaysScan = 3000; // ~8.2 years, bounded O(1) guard handles Adhika Masa skips cleanly

  // Coarse step by ~1 day near same lunar month: evaluate Amanta month roughly every day,
  // checking fast lunar month probe only when elongation / day approaches target
  let cursorIso = startSearchIso;
  let lastMatchedYearMonthKey = '';

  for (let dayOffset = 0; dayOffset < maxDaysScan && upcomingBirthdays.length < 5; dayOffset++) {
    if (dayOffset > 0) {
      cursorIso = addCivilDays(cursorIso, 1).isoDate;
    }

    const [cy, cm, cd] = cursorIso.split('-').map(Number);
    const noonProbe = getCanonicalNoonTimestamp({ year: cy, month: cm, day: cd }, tzName, tzOffset);
    const sunDay = calculateSunTimes(
      noonProbe,
      location.latitude,
      location.longitude,
      tzOffset,
      location.elevation ?? 0,
      tzName
    );
    const nextNoon = addCivilDays(cursorIso, 1);
    const nextSun = calculateSunTimes(
      getCanonicalNoonTimestamp(nextNoon, tzName, tzOffset),
      location.latitude,
      location.longitude,
      tzOffset,
      location.elevation ?? 0,
      tzName
    );

    const srTithi = getTithiIndexAtTimestamp(sunDay.sunriseDate.getTime());
    const nextSrTithi = getTithiIndexAtTimestamp(nextSun.sunriseDate.getTime());

    // Fast filter before evaluating full lunar month
    let isCandidateDay = srTithi === targetTithiIdx;
    let isKshayaFallback = false;

    if (!isCandidateDay && srTithi !== nextSrTithi) {
      // Check if target Tithi occurred strictly between today sunrise and tomorrow sunrise (Kshaya Tithi)
      const prevExpected = targetTithiIdx === 1 ? 30 : targetTithiIdx - 1;
      const nextExpected = targetTithiIdx === 30 ? 1 : targetTithiIdx + 1;
      if (srTithi === prevExpected && nextSrTithi === nextExpected) {
        const ov = getTithiOverlapWithWindow(
          targetTithiIdx,
          sunDay.sunriseDate,
          sunDay.sunsetDate
        );
        if (ov.overlaps || ov.overlapMinutes === 0) {
          isCandidateDay = true;
          isKshayaFallback = true;
        }
      }
    }

    if (!isCandidateDay) continue;

    // Check lunar month at Paksha midpoint
    const lunarToday = getSafeLunarMonthForTithi(noonProbe.getTime(), targetTithiIdx);
    const todayBaseAmanta = stripAdhikaPrefix(lunarToday.amantaMonth);

    if (todayBaseAmanta !== targetBaseAmanta) continue;

    // Adhika Masa Dharmashastra Rule:
    // If born in a Nija (normal) month, prefer Nija month unless only an Adhika match exists;
    // wait to see if Nija follows when hitting an Adhika year!
    if (!lunarBirth.isAdhika && lunarToday.isAdhika) {
      continue;
    }

    // Prevent double-counting a Vriddhi Tithi spanning two sunrises or emitting Adhika+Nija duplicate in the same lunar cycle
    const lunationKey = `${cy}-${HINDU_MONTHS.indexOf(todayBaseAmanta)}`;
    if (lunationKey === lastMatchedYearMonthKey) continue;
    lastMatchedYearMonthKey = lunationKey;

    const bounds = findTithiBoundaries(targetTithiIdx, noonProbe.getTime());
    const samvatDay = getSamvatDetails(sunDay.sunriseDate, tzName, tzOffset);

    let observanceNote = 'Observed at Udaya Tithi (Sunrise)';
    if (isKshayaFallback) {
      observanceNote = 'Kshaya Tithi alignment (Tithi begins after sunrise and ends before next sunrise)';
    } else if (lunarBirth.isAdhika && lunarToday.isAdhika) {
      observanceNote = 'Exact Adhika Masa Janma Tithi alignment';
    } else if (lunarToday.isAdhika) {
      observanceNote = 'Observed during Adhika Masa';
    }

    upcomingBirthdays.push({
      gregorianYear: cy,
      isoDate: cursorIso,
      dateFormatted: formatInTimezone(noonProbe, tzName, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      weekday: formatInTimezone(noonProbe, tzName, { weekday: 'long' }),
      vikramSamvat: samvatDay.vikramSamvat,
      tithiName: tObj ? `${tObj.paksha} ${tObj.pureName}` : birthTithi.name,
      lunarMonthPurnimanta: lunarToday.purnimantaMonth,
      lunarMonthAmanta: lunarToday.amantaMonth,
      tithiBegins: formatShortDateInTimezone(bounds.begins, tzName),
      tithiEnds: formatShortDateInTimezone(bounds.ends, tzName),
      sunrise: formatTime12hInTimezone(sunDay.sunriseDate, tzName),
      observanceNote,
    });
  }

  const birthNoon = getCanonicalNoonTimestamp({ year: y, month: m, day: d }, tzName, tzOffset);
  const birthDisplayFormatted = `${formatInTimezone(birthNoon, tzName, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })} at ${formatTime12hInTimezone(birthInstant, tzName)}`;

  const icsEvents: IcsCalendarEvent[] = upcomingBirthdays.map((b) => ({
    uid: `janma-tithi-${input.birthDateIso}-${b.isoDate}`,
    isoDate: b.isoDate,
    summary: `Hindu Birthday (${b.tithiName} • ${b.lunarMonthPurnimanta})`,
    description: `Janma Tithi celebration for birth date ${input.birthDateIso}. Tithi: ${b.tithiName} (Begins: ${b.tithiBegins}, Ends: ${b.tithiEnds}). Sunrise: ${b.sunrise}. Vikram Samvat ${b.vikramSamvat}. Calculated by https://dailytithi.com/tools/janma-tithi`,
    location: `${location.name}`,
    url: 'https://dailytithi.com/tools/janma-tithi',
  }));

  return {
    birthDateIso: input.birthDateIso,
    birthTime24: safeTime,
    birthDisplayFormatted,
    cityName: location.name,
    tithiIndex: birthTithi.index,
    tithiName: tObj ? `${tObj.paksha} ${tObj.pureName}` : birthTithi.name,
    paksha: birthTithi.paksha,
    nakshatraName,
    nakshatraPada: pada,
    amantaMonth: lunarBirth.amantaMonth,
    purnimantaMonth: lunarBirth.purnimantaMonth,
    isBirthAdhikaMasa: lunarBirth.isAdhika,
    vikramSamvatBirth: samvatBirth.vikramSamvat,
    shakaSamvatBirth: samvatBirth.shakaSamvat,
    samvatsaraName: samvatBirth.samvatsaraName,
    sunriseOnBirthDay: formatTime12hInTimezone(sunOnBirth.sunriseDate, tzName),
    sunsetOnBirthDay: formatTime12hInTimezone(sunOnBirth.sunsetDate, tzName),
    tithiBeginsOnBirth: formatShortDateInTimezone(birthBounds.begins, tzName),
    tithiEndsOnBirth: formatShortDateInTimezone(birthBounds.ends, tzName),
    upcomingBirthdays,
    icsEvents,
  };
}
