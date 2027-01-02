/**
 * Semantic Vedic Tithi Helpers, Sub-Minute Bisection Transition Engine,
 * Real Local Moonrise Wrapper, and Shared Daily Astronomical Timeline Cache.
 */

import {
  getJulianDay,
  getElongationAngle,
  getSunLongitude,
  getLahiriAyanamsha,
  normalizeDeg,
  calculateTithiIndexFromElongation,
  calculateTithiProgressFromElongation,
  calculateSunTimesWithRefraction,
} from './ephemeris';
import {
  calculateMoonTimes,
  LocationCoordinates,
  TITHIS,
  HINDU_MONTHS,
} from './vedic-astronomy';
import {
  CivilDate,
  addCivilDays,
  getCivilWeekdayIndex,
  getCanonicalNoonTimestamp,
  getTimezoneOffsetHours,
  makeCivilDate,
} from './date-utils';

export const TITHI_INDEX = {
  SHUKLA_PRATIPADA: 1,
  SHUKLA_DASHAMI: 10,
  SHUKLA_EKADASHI: 11,
  SHUKLA_DWADASHI: 12,
  SHUKLA_TRAYODASHI: 13,
  SHUKLA_PURNIMA: 15,
  KRISHNA_PRATIPADA: 16,
  KRISHNA_CHATURTHI: 19,
  KRISHNA_ASHTAMI: 23,
  KRISHNA_DASHAMI: 25,
  KRISHNA_EKADASHI: 26,
  KRISHNA_DWADASHI: 27,
  KRISHNA_TRAYODASHI: 28,
  KRISHNA_CHATURDASHI: 29,
  KRISHNA_AMAVASYA: 30,
} as const;

export interface TithiSnapshot {
  index: number; // 1..30
  name: string;
  pureName: string;
  paksha: 'Shukla' | 'Krishna';
  elongationDeg: number;
  progressPercent: number;
}

export interface TithiBoundaries {
  tithiIndex: number; // 1..30
  begins: Date;
  ends: Date;
}

export interface DailyAstronomyRecord {
  civil: CivilDate;
  weekdayIndex: number; // 0 = Sun .. 6 = Sat
  noonTs: Date;
  sunrise: Date;
  sunset: Date;
  nextSunrise: Date;
  madhyahnaEnd: Date;
  aparahnaStart: Date;
  aparahnaEnd: Date;
  arunodayaStart: Date;
  arunodayaEnd: Date;
  pradoshaStart: Date;
  pradoshaEnd: Date;
  nishitaStart: Date;
  nishitaEnd: Date;
  sunriseTithi: number; // 1..30
  arunodayaStartTithi: number; // 1..30
  aparahnaStartTithi: number; // 1..30
  aparahnaEndTithi: number; // 1..30
  amantaMonthIndex: number; // 0..11 (0 = Chaitra .. 11 = Phalguna)
  purnimantaMonthIndex: number; // 0..11
  amantaMonthName: string;
  purnimantaMonthName: string;
  isAdhika: boolean;
  /** Lazily computed Moonrise/Moonset for this civil date in observer timezone. */
  getMoonTimes: () => { moonriseDate: Date | null; moonsetDate: Date | null; moonriseLabel: string };
}

/**
 * Signed angular difference (a - b) mapped strictly to (-180, 180].
 */
export function signedDegDiff(a: number, b: number): number {
  let d = (a - b) % 360;
  if (d > 180) d -= 360;
  if (d <= -180) d += 360;
  return d;
}

/**
 * Returns the instantaneous Tithi index (1..30) at any timestamp.
 */
export function getTithiIndexAtTimestamp(
  ts: Date | number,
  _coords?: LocationCoordinates
): number {
  const ms = typeof ts === 'number' ? ts : ts.getTime();
  const jd = ms / 86400000 + 2440587.5;
  return calculateTithiIndexFromElongation(getElongationAngle(jd));
}

/**
 * Returns structured instantaneous Tithi metadata at any timestamp (global lunar elongation).
 */
export function getTithiAtTimestamp(
  ts: Date | number,
  _coords?: LocationCoordinates
): TithiSnapshot {
  const ms = typeof ts === 'number' ? ts : ts.getTime();
  const jd = ms / 86400000 + 2440587.5;
  const elongationDeg = getElongationAngle(jd);
  const index = calculateTithiIndexFromElongation(elongationDeg);
  const tithiObj = TITHIS[(index - 1) % 30];
  return {
    index,
    name: tithiObj.name,
    pureName: tithiObj.pureName,
    paksha: tithiObj.paksha,
    elongationDeg,
    progressPercent: Number(calculateTithiProgressFromElongation(elongationDeg).toFixed(2)),
  };
}

export function isShuklaEkadashi(tithiIndex: number): boolean {
  return tithiIndex === TITHI_INDEX.SHUKLA_EKADASHI;
}

export function isKrishnaEkadashi(tithiIndex: number): boolean {
  return tithiIndex === TITHI_INDEX.KRISHNA_EKADASHI;
}

export function isEkadashi(tithiIndex: number): boolean {
  return tithiIndex === TITHI_INDEX.SHUKLA_EKADASHI || tithiIndex === TITHI_INDEX.KRISHNA_EKADASHI;
}

export function isTrayodashi(tithiIndex: number): boolean {
  return tithiIndex === TITHI_INDEX.SHUKLA_TRAYODASHI || tithiIndex === TITHI_INDEX.KRISHNA_TRAYODASHI;
}

export function isKrishnaChaturdashi(tithiIndex: number): boolean {
  return tithiIndex === TITHI_INDEX.KRISHNA_CHATURDASHI;
}

export function isAmavasya(tithiIndex: number): boolean {
  return tithiIndex === TITHI_INDEX.KRISHNA_AMAVASYA;
}

export function isPurnima(tithiIndex: number): boolean {
  return tithiIndex === TITHI_INDEX.SHUKLA_PURNIMA;
}

export function isKrishnaChaturthi(tithiIndex: number): boolean {
  return tithiIndex === TITHI_INDEX.KRISHNA_CHATURTHI;
}

/**
 * Resolves the exact timestamp where lunar-solar elongation crosses `targetDeg`
 * near `approxMs` using a fast 1-step linear estimate followed by narrow bracketing
 * and 14 bisection steps (~2-second accuracy in ~14 ephemeris evaluations).
 */
export function solveElongationCrossing(targetDeg: number, approxMs: number): Date {
  const normTarget = normalizeDeg(targetDeg);
  const elAtMs = (ms: number) => getElongationAngle(ms / 86400000 + 2440587.5);

  const el0 = elAtMs(approxMs);
  // Estimate shift in ms using mean synodic elongation speed (12.190749 deg/day)
  let guessMs = approxMs + (signedDegDiff(normTarget, el0) / 12.190749) * 86400000;
  // Refine linear estimate once (accounts for anomalistic lunar velocity variations)
  const el1 = elAtMs(guessMs);
  guessMs += (signedDegDiff(normTarget, el1) / 12.190749) * 86400000;

  // Build narrow valid bracket around guessMs (half-width starts at 1h, expands only if needed)
  let halfStep = 3600 * 1000; // 1 hour
  let lo = guessMs - halfStep;
  let hi = guessMs + halfStep;

  for (let expand = 0; expand < 6; expand++) {
    const dLo = signedDegDiff(elAtMs(lo), normTarget);
    const dHi = signedDegDiff(elAtMs(hi), normTarget);
    if (dLo <= 0 && dHi >= 0) {
      break;
    }
    halfStep *= 2;
    lo = guessMs - halfStep;
    hi = guessMs + halfStep;
  }

  // 14 bisection iterations -> (7200s / 2^14) = 0.44s precision (well under 60s)
  for (let i = 0; i < 14; i++) {
    const mid = (lo + hi) / 2;
    if (signedDegDiff(elAtMs(mid), normTarget) < 0) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  return new Date(Math.round((lo + hi) / 2));
}

/**
 * Resolves both exact `begins` and `ends` timestamps (to <= 60s precision) for `tithiNumber` (1..30)
 * occurring near `approxTs`.
 */
export function findTithiBoundaries(
  tithiNumber: number,
  approxTs: Date | number
): TithiBoundaries {
  const clamped = Math.min(30, Math.max(1, Math.round(tithiNumber)));
  const anchorMs = typeof approxTs === 'number' ? approxTs : approxTs.getTime();
  const startDeg = ((clamped - 1) * 12) % 360;
  const endDeg = (clamped * 12) % 360;

  // Snap anchorMs inside target Tithi's center (midpoint angle = (clamped - 0.5)*12)
  const centerDeg = ((clamped - 0.5) * 12) % 360;
  const currentEl = getElongationAngle(anchorMs / 86400000 + 2440587.5);
  const centerApproxMs =
    anchorMs + (signedDegDiff(centerDeg, currentEl) / 12.190749) * 86400000;

  const begins = solveElongationCrossing(startDeg, centerApproxMs - 11.5 * 3600 * 1000);
  const ends = solveElongationCrossing(endDeg, centerApproxMs + 11.5 * 3600 * 1000);

  return {
    tithiIndex: clamped,
    begins,
    ends,
  };
}

/**
 * Checks whether a specific Tithi (1..30) is active anywhere inside [windowStart, windowEnd],
 * and returns the overlap duration in minutes alongside start/end presence.
 */
export function getTithiOverlapWithWindow(
  targetTithis: number | number[],
  windowStart: Date,
  windowEnd: Date
): { overlaps: boolean; matchedTithi: number | null; overlapMinutes: number; fraction: number } {
  const targets = Array.isArray(targetTithis) ? targetTithis : [targetTithis];
  const sMs = windowStart.getTime();
  const eMs = windowEnd.getTime();
  const spanMs = Math.max(60000, eMs - sMs);

  // Sample 8 equal sub-intervals (9 sample points) for micro-fast overlap fraction
  const steps = 8;
  const counts = new Map<number, number>();
  for (let i = 0; i <= steps; i++) {
    const t = sMs + (i / steps) * spanMs;
    const tithi = getTithiIndexAtTimestamp(t);
    if (targets.includes(tithi)) {
      counts.set(tithi, (counts.get(tithi) || 0) + 1);
    }
  }

  let bestTithi: number | null = null;
  let bestCount = 0;
  for (const [tithi, count] of counts.entries()) {
    if (count > bestCount) {
      bestCount = count;
      bestTithi = tithi;
    }
  }

  if (bestTithi === null || bestCount === 0) {
    return { overlaps: false, matchedTithi: null, overlapMinutes: 0, fraction: 0 };
  }

  const fraction = bestCount / (steps + 1);
  return {
    overlaps: true,
    matchedTithi: bestTithi,
    overlapMinutes: Math.round(fraction * (spanMs / 60000)),
    fraction,
  };
}

/**
 * Computes exact Moonrise/Moonset for a validated civil date and observer location
 * using topocentric horizon-crossing bisection.
 */
export function getLocalMoonTimesForCivilDate(
  civil: CivilDate,
  location: LocationCoordinates
): { moonriseDate: Date | null; moonsetDate: Date | null; moonriseLabel: string } {
  const tzName = location.ianaTimezone || 'Asia/Kolkata';
  const noon = getCanonicalNoonTimestamp(civil, tzName, location.timezone);
  const offsetHours = getTimezoneOffsetHours(noon, tzName, location.timezone);
  const moonRes = calculateMoonTimes(noon, location.latitude, location.longitude, offsetHours, tzName);
  return {
    moonriseDate: moonRes.moonriseDate || null,
    moonsetDate: moonRes.moonsetDate || null,
    moonriseLabel: moonRes.moonrise,
  };
}

interface NewMoonPoint {
  jd: number;
  sunSiderealDeg: number;
  rashiIndex: number;
}

import { getBoundedCache, setBoundedCache } from './cache-utils';

/**
 * Pre-solves every New Moon (Amavasya) spanning [startJd - 40, endJd + 40] once per lunation.
 */
function buildNewMoonTable(startJd: number, endJd: number): NewMoonPoint[] {
  const table: NewMoonPoint[] = [];
  let cursorJd = startJd - 35;

  // Locate first New Moon near cursorJd
  const el0 = getElongationAngle(cursorJd);
  cursorJd += signedDegDiff(0, el0) / 12.190749;

  let moonIter = 0;
  const MAX_MOON_ITERS = 60;

  while (cursorJd <= endJd + 40 && moonIter++ < MAX_MOON_ITERS) {
    const exactMs = solveElongationCrossing(0, (cursorJd - 2440587.5) * 86400000).getTime();
    const nmJd = exactMs / 86400000 + 2440587.5;
    const sunSid = normalizeDeg(getSunLongitude(nmJd) - getLahiriAyanamsha(nmJd));
    table.push({
      jd: nmJd,
      sunSiderealDeg: sunSid,
      rashiIndex: Math.floor(sunSid / 30),
    });
    cursorJd = nmJd + 29.530589;
  }

  return table;
}

const dailyTimelineCache = new Map<string, DailyAstronomyRecord[]>();
const MAX_TIMELINE_CACHE_ENTRIES = 24;

function getCityCacheKey(location: LocationCoordinates): string {
  const tz = location.ianaTimezone || `UTC${location.timezone}`;
  const elev = location.elevation ?? 0;
  return `${location.latitude.toFixed(4)}_${location.longitude.toFixed(4)}_${elev}_${tz}`;
}

/**
 * Computes and caches daily astrometry records across `[startDate .. +totalDays]`
 * keyed by `(cityKey, startDate.isoDate, totalDays)` so all recurring Vrats share one fast pass.
 */
export function getDailyAstronomyTimeline(
  startYear: number,
  monthsCount: number = 15,
  location: LocationCoordinates
): DailyAstronomyRecord[] {
  const startCivil = makeCivilDate(startYear, 1, 1);
  // Compute total civil days covering startYear-01-01 through startYear + monthsCount months
  const endMonthTotal = startYear * 12 + monthsCount;
  const endYear = Math.floor((endMonthTotal - 1) / 12);
  const endMonth = ((endMonthTotal - 1) % 12) + 1;
  const endCivil = makeCivilDate(endYear, endMonth, 28);
  const approxTotalDays = Math.round(
    (Date.UTC(endCivil.year, endCivil.month - 1, 28) -
      Date.UTC(startCivil.year, startCivil.month - 1, 1)) /
      86400000
  ) + 5;

  const cityKey = getCityCacheKey(location);
  const cacheKey = `${cityKey}:${startYear}:${monthsCount}`;
  const existing = dailyTimelineCache.get(cacheKey);
  if (existing) {
    return existing;
  }

  const tzName = location.ianaTimezone || 'Asia/Kolkata';
  const elev = location.elevation ?? 0;

  // Compute day[-1] .. day[approxTotalDays + 1] solar horizon once per day
  const rawSolar: Array<{
    civil: CivilDate;
    noonTs: Date;
    tzOffset: number;
    sunrise: Date;
    sunset: Date;
    dayDurationMs: number;
  }> = [];

  for (let offset = -1; offset <= approxTotalDays + 1; offset++) {
    const civil = addCivilDays(startCivil, offset);
    const noonTs = getCanonicalNoonTimestamp(civil, tzName, location.timezone);
    const tzOffset = getTimezoneOffsetHours(noonTs, tzName, location.timezone);
    // Construct a civil-anchored UTC representation passed via JS Date for calculateSunTimesWithRefraction
    // Note: calculateSunTimesWithRefraction extracts year/month/day via Date methods ONLY if we pass a
    // clean UTC/local matching Date, so compute via direct Gregorian year/month/day formula instead!
    const solar = computeSunTimesForCivilDate(civil, location.latitude, location.longitude, tzOffset, elev);
    rawSolar.push({
      civil,
      noonTs,
      tzOffset,
      sunrise: solar.sunriseDate,
      sunset: solar.sunsetDate,
      dayDurationMs: solar.sunsetDate.getTime() - solar.sunriseDate.getTime(),
    });
  }

  const firstJd = getJulianDay(rawSolar[1].sunrise);
  const lastJd = getJulianDay(rawSolar[rawSolar.length - 2].sunrise);
  const newMoons = buildNewMoonTable(firstJd, lastJd);
  let nmCursor = 0;

  const records: DailyAstronomyRecord[] = [];
  const moonCache = new Map<string, { moonriseDate: Date | null; moonsetDate: Date | null; moonriseLabel: string }>();

  for (let idx = 1; idx < rawSolar.length - 1; idx++) {
    const prev = rawSolar[idx - 1];
    const curr = rawSolar[idx];
    const next = rawSolar[idx + 1];

    const nightDurationMs = next.sunrise.getTime() - curr.sunset.getTime();
    const nightMuhuratMs = nightDurationMs / 15;
    const prevNightDurationMs = curr.sunrise.getTime() - prev.sunset.getTime();
    const prevNightMuhuratMs = prevNightDurationMs / 15;
    const fifthDayMs = curr.dayDurationMs / 5;

    const arunodayaStart = new Date(curr.sunrise.getTime() - 2 * prevNightMuhuratMs);
    const arunodayaEnd = curr.sunrise;
    const madhyahnaEnd = new Date(curr.sunrise.getTime() + 3 * fifthDayMs);
    const aparahnaStart = madhyahnaEnd;
    const aparahnaEnd = new Date(curr.sunrise.getTime() + 4 * fifthDayMs);
    const pradoshaStart = curr.sunset;
    const pradoshaEnd = new Date(curr.sunset.getTime() + 2 * nightMuhuratMs);
    const nishitaStart = new Date(curr.sunset.getTime() + 7 * nightMuhuratMs);
    const nishitaEnd = new Date(curr.sunset.getTime() + 8 * nightMuhuratMs);

    const sunriseJd = getJulianDay(curr.sunrise);
    const sunriseEl = getElongationAngle(sunriseJd);
    const sunriseTithi = calculateTithiIndexFromElongation(sunriseEl);
    const arunodayaStartTithi = getTithiIndexAtTimestamp(arunodayaStart);
    const aparahnaStartTithi = getTithiIndexAtTimestamp(aparahnaStart);
    const aparahnaEndTithi = getTithiIndexAtTimestamp(aparahnaEnd);

    // Advance enclosing New Moon pointer
    let nmIter = 0;
    while (nmCursor + 1 < newMoons.length && newMoons[nmCursor + 1].jd <= sunriseJd && nmIter++ < newMoons.length) {
      nmCursor++;
    }
    const prevNm = newMoons[nmCursor];
    const nextNm = newMoons[Math.min(newMoons.length - 1, nmCursor + 1)];

    const isAdhika = prevNm.rashiIndex === nextNm.rashiIndex;
    const amantaMonthIndex = nextNm.rashiIndex % 12;
    const isKrishnaPaksha = sunriseEl >= 180;
    const purnimantaMonthIndex = isKrishnaPaksha
      ? (amantaMonthIndex + 1) % 12
      : amantaMonthIndex;

    const civilRef = curr.civil;
    records.push({
      civil: civilRef,
      weekdayIndex: getCivilWeekdayIndex(civilRef),
      noonTs: curr.noonTs,
      sunrise: curr.sunrise,
      sunset: curr.sunset,
      nextSunrise: next.sunrise,
      madhyahnaEnd,
      aparahnaStart,
      aparahnaEnd,
      arunodayaStart,
      arunodayaEnd,
      pradoshaStart,
      pradoshaEnd,
      nishitaStart,
      nishitaEnd,
      sunriseTithi,
      arunodayaStartTithi,
      aparahnaStartTithi,
      aparahnaEndTithi,
      amantaMonthIndex,
      purnimantaMonthIndex,
      amantaMonthName: HINDU_MONTHS[amantaMonthIndex].split(' ')[0],
      purnimantaMonthName: HINDU_MONTHS[purnimantaMonthIndex].split(' ')[0],
      isAdhika,
      getMoonTimes: () => {
        const hit = getBoundedCache(moonCache, civilRef.isoDate);
        if (hit) return hit;
        const computed = getLocalMoonTimesForCivilDate(civilRef, location);
        return setBoundedCache(moonCache, civilRef.isoDate, computed, 128);
      },
    });
  }

  return setBoundedCache(dailyTimelineCache, cacheKey, records, MAX_TIMELINE_CACHE_ENTRIES);
}

/**
 * Computes topocentric sunrise/sunset purely from validated CivilDate components,
 * immune to host OS timezone mismatches in Date.getDate().
 */
function computeSunTimesForCivilDate(
  civil: CivilDate,
  lat: number,
  lng: number,
  tzHours: number,
  elevationMeters: number = 0
) {
  // Pass a Date whose host-local Y/M/D isn't trusted? Note calculateSunTimesWithRefraction
  // uses targetDate.getFullYear/Month/Date — bypass that risk completely by computing directly from Date.UTC!
  const fakeLocal = new Date(civil.year, civil.month - 1, civil.day, 12, 0, 0);
  // Double-check if fakeLocal matches civil even in edge DST cases; fallback pure formula if needed:
  if (
    fakeLocal.getFullYear() === civil.year &&
    fakeLocal.getMonth() === civil.month - 1 &&
    fakeLocal.getDate() === civil.day
  ) {
    return calculateSunTimesWithRefraction(fakeLocal, lat, lng, tzHours, elevationMeters);
  }

  // Fallback for hypothetical non-matching host environments
  const baseUtcMs = Date.UTC(civil.year, civil.month - 1, civil.day, 12 - tzHours, 0, 0);
  return calculateSunTimesWithRefraction(new Date(baseUtcMs), lat, lng, tzHours, elevationMeters);
}
