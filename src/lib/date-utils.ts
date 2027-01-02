/**
 * Timezone-Safe Civil Date & Explicit Intl Formatting Core
 *
 * Eliminates JS host-timezone leaks (.getDate(), .setHours(), new Date(y, m, d))
 * and unintended month-end rollovers (e.g. Feb 30 -> Mar 2).
 */

import { getBoundedCache, setBoundedCache } from './cache-utils';

export interface CivilDate {
  year: number;
  month: number; // 1-indexed Gregorian month (1..12)
  day: number;   // 1-indexed day of month (1..31)
  isoDate: string; // 'YYYY-MM-DD'
}

const pad2 = (n: number): string => String(n).padStart(2, '0');

const intlFormatterCache = new Map<string, Intl.DateTimeFormat>();

function getCachedFormatter(
  locale: string,
  options: Intl.DateTimeFormatOptions
): Intl.DateTimeFormat {
  const key = `${locale}|${JSON.stringify(options)}`;
  let fmt = getBoundedCache(intlFormatterCache, key);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat(locale, options);
    setBoundedCache(intlFormatterCache, key, fmt, 256);
  }
  return fmt;
}

/**
 * Returns the exact number of days in a Gregorian month (1..12).
 */
export function daysInCivilMonth(year: number, month: number): number {
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    throw new RangeError(`Invalid calendar year/month: ${year}-${month}`);
  }
  return new Date(Date.UTC(year, month, 0, 12, 0, 0)).getUTCDate();
}

/**
 * Validates that (year, month 1..12, day) forms an authentic Gregorian date with zero rollover.
 */
export function isValidCivilDate(year: number, month: number, day: number): boolean {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return false;
  }
  if (year < 1800 || year > 2500 || month < 1 || month > 12 || day < 1) {
    return false;
  }
  return day <= daysInCivilMonth(year, month);
}

/**
 * Formats (year, month 1..12, day) into strict 'YYYY-MM-DD' after validating bounds.
 */
export function formatISODate(civil: { year: number; month: number; day: number }): string {
  if (!isValidCivilDate(civil.year, civil.month, civil.day)) {
    throw new RangeError(`Invalid civil date: ${civil.year}-${civil.month}-${civil.day}`);
  }
  return `${String(civil.year).padStart(4, '0')}-${pad2(civil.month)}-${pad2(civil.day)}`;
}

/**
 * Creates a validated CivilDate object from (year, month 1..12, day).
 */
export function makeCivilDate(year: number, month: number, day: number): CivilDate {
  return {
    year,
    month,
    day,
    isoDate: formatISODate({ year, month, day }),
  };
}

/**
 * Strictly parses an ISO 'YYYY-MM-DD' date string without Date rollover bugs.
 */
export function parseISODate(iso: string): CivilDate {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) {
    throw new Error(`Invalid ISO date format (expected YYYY-MM-DD): "${iso}"`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return makeCivilDate(year, month, day);
}

/**
 * Resolves the UTC offset in hours (e.g. +5.5, -4, +1) for a specific Date instant and IANA timezone.
 */
export function getTimezoneOffsetHours(
  date: Date,
  timeZone?: string,
  fallbackOffsetHours: number = 5.5
): number {
  if (!timeZone) return fallbackOffsetHours;
  try {
    const formatter = getCachedFormatter('en-US', {
      timeZone,
      timeZoneName: 'shortOffset',
    });
    const parts = formatter.formatToParts(date);
    const tzPart = parts.find((p) => p.type === 'timeZoneName');
    if (tzPart) {
      const val = tzPart.value;
      if (val === 'GMT' || val === 'UTC') return 0;
      const match = val.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
      if (match) {
        const sign = match[1] === '+' ? 1 : -1;
        const hours = parseInt(match[2], 10);
        const minutes = match[3] ? parseInt(match[3], 10) : 0;
        return sign * (hours + minutes / 60);
      }
    }
  } catch {
    // Fall back to numeric offset if Intl throws on an unknown zone
  }
  return fallbackOffsetHours;
}

/**
 * Extracts the observer's Gregorian civil date strictly in `timeZone`.
 */
export function getCivilDateInTimezone(
  date: Date,
  timeZone: string = 'Asia/Kolkata',
  fallbackOffsetHours: number = 5.5
): CivilDate {
  if (timeZone) {
    try {
      const parts = getCachedFormatter('en-US', {
        timeZone,
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
      }).formatToParts(date);

      const year = Number(parts.find((p) => p.type === 'year')?.value);
      const month = Number(parts.find((p) => p.type === 'month')?.value);
      const day = Number(parts.find((p) => p.type === 'day')?.value);

      if (isValidCivilDate(year, month, day)) {
        return makeCivilDate(year, month, day);
      }
    } catch {
      // Fall through to numeric offset
    }
  }

  const shifted = new Date(date.getTime() + fallbackOffsetHours * 3600000);
  return makeCivilDate(
    shifted.getUTCFullYear(),
    shifted.getUTCMonth() + 1,
    shifted.getUTCDate()
  );
}

/**
 * Returns the 'YYYY-MM-DD' string for a Date instant strictly in `timeZone`.
 */
export function formatISODateInTimezone(
  date: Date,
  timeZone: string = 'Asia/Kolkata',
  fallbackOffsetHours: number = 5.5
): string {
  return getCivilDateInTimezone(date, timeZone, fallbackOffsetHours).isoDate;
}

/**
 * Returns today's validated CivilDate in the target IANA timezone.
 */
export function getTodayInTimezone(
  timeZone: string = 'Asia/Kolkata',
  fallbackOffsetHours: number = 5.5
): CivilDate {
  return getCivilDateInTimezone(new Date(), timeZone, fallbackOffsetHours);
}

/**
 * Adds or subtracts whole civil days without host-timezone or DST drift.
 */
export function addCivilDays(
  dateOrIso: string | Pick<CivilDate, 'year' | 'month' | 'day'>,
  deltaDays: number
): CivilDate {
  const base = typeof dateOrIso === 'string' ? parseISODate(dateOrIso) : makeCivilDate(dateOrIso.year, dateOrIso.month, dateOrIso.day);
  const utc = new Date(Date.UTC(base.year, base.month - 1, base.day + deltaDays, 12, 0, 0));
  return makeCivilDate(utc.getUTCFullYear(), utc.getUTCMonth() + 1, utc.getUTCDate());
}

/**
 * Returns day-of-week index (0 = Sunday .. 6 = Saturday) purely from Gregorian civil date.
 */
export function getCivilWeekdayIndex(
  dateOrIso: string | Pick<CivilDate, 'year' | 'month' | 'day'>
): number {
  const base = typeof dateOrIso === 'string' ? parseISODate(dateOrIso) : dateOrIso;
  return new Date(Date.UTC(base.year, base.month - 1, base.day, 12, 0, 0)).getUTCDay();
}

/**
 * Builds the exact UTC Date instant corresponding to local wall-clock time (hour:minute:second)
 * on the specified civil date inside `timeZone` (with 1-pass DST offset refinement).
 */
export function getTimestampForCivilTime(
  dateOrIso: string | Pick<CivilDate, 'year' | 'month' | 'day'>,
  hour: number,
  minute: number = 0,
  second: number = 0,
  timeZone: string = 'Asia/Kolkata',
  fallbackOffsetHours: number = 5.5
): Date {
  const civil = typeof dateOrIso === 'string' ? parseISODate(dateOrIso) : dateOrIso;
  const approxUtcMs =
    Date.UTC(civil.year, civil.month - 1, civil.day, hour, minute, second) -
    fallbackOffsetHours * 3600000;
  const firstOffset = getTimezoneOffsetHours(new Date(approxUtcMs), timeZone, fallbackOffsetHours);
  const refinedUtcMs =
    Date.UTC(civil.year, civil.month - 1, civil.day, hour, minute, second) -
    firstOffset * 3600000;
  const secondOffset = getTimezoneOffsetHours(new Date(refinedUtcMs), timeZone, firstOffset);
  if (secondOffset !== firstOffset) {
    return new Date(
      Date.UTC(civil.year, civil.month - 1, civil.day, hour, minute, second) -
        secondOffset * 3600000
    );
  }
  return new Date(refinedUtcMs);
}

/**
 * Canonical post-sunrise SSR reference instant: 12:00:00 local solar/wall noon
 * in the target observer timezone. Ensures SSR widgets and SSR tables never evaluate pre-dawn 05:30 AM.
 */
export function getCanonicalNoonTimestamp(
  dateOrIso: string | Pick<CivilDate, 'year' | 'month' | 'day'>,
  timeZone: string = 'Asia/Kolkata',
  fallbackOffsetHours: number = 5.5
): Date {
  return getTimestampForCivilTime(dateOrIso, 12, 0, 0, timeZone, fallbackOffsetHours);
}

/**
 * Returns today's canonical post-sunrise noon instant in `timeZone`.
 */
export function getPostSunriseReferenceTimestamp(
  timeZone: string = 'Asia/Kolkata',
  now: Date = new Date(),
  fallbackOffsetHours: number = 5.5
): Date {
  const civilToday = getCivilDateInTimezone(now, timeZone, fallbackOffsetHours);
  return getCanonicalNoonTimestamp(civilToday, timeZone, fallbackOffsetHours);
}

/**
 * Formats a Date with explicit `timeZone` using Intl.DateTimeFormat.
 */
export function formatInTimezone(
  date: Date,
  timeZone: string,
  options: Intl.DateTimeFormatOptions,
  locale: string = 'en-US'
): string {
  try {
    return getCachedFormatter(locale, { ...options, timeZone }).format(date);
  } catch {
    return getCachedFormatter(locale, { ...options, timeZone: 'UTC' }).format(date);
  }
}

/**
 * Formats an instant as strict 12-hour `hh:mm AM/PM` in `timeZone`.
 */
export function formatTime12hInTimezone(
  date: Date,
  timeZone: string = 'Asia/Kolkata',
  fallbackOffsetHours: number = 5.5
): string {
  try {
    const parts = getCachedFormatter('en-US', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).formatToParts(date);
    const hour = parts.find((p) => p.type === 'hour')?.value;
    const minute = parts.find((p) => p.type === 'minute')?.value;
    const dayPeriod = parts.find((p) => p.type === 'dayPeriod')?.value?.toUpperCase();
    if (hour && minute && dayPeriod) {
      return `${hour.padStart(2, '0')}:${minute.padStart(2, '0')} ${dayPeriod}`;
    }
  } catch {
    // Fall back to numeric offset formatting
  }
  const shifted = new Date(date.getTime() + fallbackOffsetHours * 3600000);
  const h24 = shifted.getUTCHours();
  const m = shifted.getUTCMinutes();
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${pad2(h12)}:${pad2(m)} ${period}`;
}

/**
 * Formats a Date instant as short readable date (e.g. `Jan 3, 2027`) in `timeZone`.
 */
export function formatShortDateInTimezone(
  date: Date,
  timeZone: string = 'Asia/Kolkata',
  locale: string = 'en-US'
): string {
  return formatInTimezone(
    date,
    timeZone,
    { month: 'short', day: 'numeric', year: 'numeric' },
    locale
  );
}

/**
 * Formats a Date instant's weekday (`Sunday` / `Sun`) in `timeZone`.
 */
export function formatWeekdayInTimezone(
  date: Date,
  timeZone: string = 'Asia/Kolkata',
  style: 'long' | 'short' = 'long',
  locale: string = 'en-US'
): string {
  return formatInTimezone(date, timeZone, { weekday: style }, locale);
}

/**
 * Formats a timestamp relative to `baseIsoDate` (`07:12 AM` if same civil day, else `Jan 4, 07:12 AM`).
 */
export function formatDateTimeRelativeInTimezone(
  date: Date,
  timeZone: string = 'Asia/Kolkata',
  baseIsoDate?: string,
  fallbackOffsetHours: number = 5.5
): string {
  const iso = formatISODateInTimezone(date, timeZone, fallbackOffsetHours);
  const timeStr = formatTime12hInTimezone(date, timeZone, fallbackOffsetHours);
  if (baseIsoDate && iso === baseIsoDate) {
    return timeStr;
  }
  const md = formatInTimezone(date, timeZone, { month: 'short', day: 'numeric' }, 'en-US');
  return `${md}, ${timeStr}`;
}

/**
 * Formats a [start, end] time window cleanly in `timeZone`.
 * If `end` lands on a different day and crosses noon or base date context matters, optionally annotates date.
 */
export function formatWindowInTimezone(
  start: Date,
  end: Date,
  timeZone: string = 'Asia/Kolkata',
  fallbackOffsetHours: number = 5.5
): string {
  const sTime = formatTime12hInTimezone(start, timeZone, fallbackOffsetHours);
  const eTime = formatTime12hInTimezone(end, timeZone, fallbackOffsetHours);
  return `${sTime} – ${eTime}`;
}
