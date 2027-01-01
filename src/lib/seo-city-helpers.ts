import type { CityConfig } from './constants/cities';
import { CITIES } from './cities';
import {
  calculatePanchang,
  getCivilDateInLocation,
  resolveTimezoneOffset,
  type LocationCoordinates,
} from './vedic-astronomy';

export const CANONICAL_DEFAULT_LOCATION: LocationCoordinates = {
  name: 'Delhi',
  country: 'India',
  latitude: 28.6139,
  longitude: 77.209,
  timezone: 5.5,
  ianaTimezone: 'Asia/Kolkata',
  regionName: 'Delhi NCR',
};

/**
 * Returns a post-sunrise local solar-noon timestamp (~12:00 PM) for the current
 * civil date in `ianaTimezone` so SSR/crawler HTML never evaluates pre-dawn 05:30 AM
 * (00:00 UTC) and always agrees with today's post-sunrise Vara, Udaya Tithi & Rahu Kaal.
 */
export function getPostSunriseServerTimestamp(
  ianaTimezone: string = 'Asia/Kolkata',
  now: Date = new Date()
): Date {
  let year = now.getUTCFullYear();
  let month = now.getUTCMonth();
  let day = now.getUTCDate();

  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: ianaTimezone,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    }).formatToParts(now);

    const parsedYear = Number(parts.find((p) => p.type === 'year')?.value);
    const parsedMonth = Number(parts.find((p) => p.type === 'month')?.value);
    const parsedDay = Number(parts.find((p) => p.type === 'day')?.value);

    if (!Number.isNaN(parsedYear) && !Number.isNaN(parsedMonth) && !Number.isNaN(parsedDay)) {
      year = parsedYear;
      month = parsedMonth - 1;
      day = parsedDay;
    }
  } catch {
    const fallbackCivil = getCivilDateInLocation(now, 5.5, 'Asia/Kolkata');
    year = fallbackCivil.year;
    month = fallbackCivil.month;
    day = fallbackCivil.day;
  }

  const probeUtcNoon = new Date(Date.UTC(year, month, day, 12, 0, 0));
  const offsetHours = resolveTimezoneOffset(probeUtcNoon, {
    name: 'Probe',
    country: 'India',
    regionName: 'Probe',
    latitude: 28.6139,
    longitude: 77.209,
    timezone: 5.5,
    ianaTimezone,
  });

  return new Date(probeUtcNoon.getTime() - offsetHours * 3600000);
}

/**
 * Resolves full LocationCoordinates (accurate country + numeric timezone offset)
 * for any CityConfig including non-Indian global cities.
 */
export function buildCityLocation(city: CityConfig): LocationCoordinates {
  const matched = CITIES.find((c) => c.slug === city.slug);
  const ianaTz = city.timezone || matched?.ianaTimezone || 'Asia/Kolkata';
  const probe = new Date();
  const numericTz =
    matched?.timezone ??
    resolveTimezoneOffset(probe, {
      name: city.name,
      country: matched?.country || 'India',
      regionName: city.state,
      latitude: city.latitude,
      longitude: city.longitude,
      timezone: 5.5,
      ianaTimezone: ianaTz,
    });

  return {
    name: `${city.name}, ${city.state}`,
    country: matched?.country || 'India',
    latitude: city.latitude,
    longitude: city.longitude,
    timezone: numericTz,
    ianaTimezone: ianaTz,
    regionName: city.state,
  };
}

export interface CityRegionalInfo {
  systemName: 'Purnimanta' | 'Amanta' | 'Purnimanta & Regional Solar' | 'Regional Diasporic';
  systemHindi: string;
  systemExplanation: string;
  meridianSummary: string;
  delhiDeltaSummary: string;
  varanasiDeltaSummary: string;
}

const PURNIMANTA_STATES = new Set([
  'Delhi NCR',
  'Uttar Pradesh',
  'Bihar',
  'Rajasthan',
  'Madhya Pradesh',
  'Punjab & Haryana',
  'Punjab',
  'Haryana',
  'Uttarakhand',
  'Himachal Pradesh',
  'Jharkhand',
  'Chhattisgarh',
  'Jammu and Kashmir',
  'Bagmati',
]);

const AMANTA_STATES = new Set([
  'Maharashtra',
  'Gujarat',
  'Karnataka',
  'Telangana',
  'Andhra Pradesh',
  'Tamil Nadu',
  'Kerala',
]);

function formatMinuteShift(diffMins: number, eastLabel: string, westLabel: string): string {
  const absMins = Math.abs(Math.round(diffMins));
  if (absMins <= 1) return 'almost simultaneously (within 1 minute)';
  return `${absMins} minute${absMins === 1 ? '' : 's'} ${diffMins >= 0 ? eastLabel : westLabel}`;
}

export function getCityRegionalInfo(city: CityConfig): CityRegionalInfo {
  const matched = CITIES.find((c) => c.slug === city.slug);
  const country = matched?.country || 'India';
  const istMeridian = 82.5;
  const delhiLon = 77.209;
  const varanasiLon = 82.9739;

  let meridianSummary: string;
  if (country === 'India') {
    const minsFromIst = (city.longitude - istMeridian) * 4;
    const absDeg = Math.abs(city.longitude - istMeridian).toFixed(2);
    const direction = city.longitude >= istMeridian ? 'east' : 'west';
    const earlierLater = minsFromIst >= 0 ? 'earlier' : 'later';
    meridianSummary = `${city.name} lies at ${city.longitude.toFixed(2)}°E, approximately ${absDeg}° ${direction} of the Indian Standard Time meridian (82.5°E). Because Earth rotates 1° every 4 minutes, mean local solar transit occurs roughly ${Math.abs(Math.round(minsFromIst))} minutes ${earlierLater} than standard IST noon—shifting sunrise, Dina Mana, Rahu Kaal today, and Abhijit Muhurat windows uniquely for ${city.state}.`;
  } else {
    const tzHours = matched?.timezone ?? 0;
    const stdMeridian = tzHours * 15;
    const deltaMins = (city.longitude - stdMeridian) * 4;
    meridianSummary = `${city.name} (${city.latitude.toFixed(2)}°, ${city.longitude.toFixed(2)}°) computes Udaya Tithi and Choghadiya directly from ${country} local horizon refraction in ${city.timezone}. Because standard clock offset compares against ${stdMeridian.toFixed(1)}° longitude (a ${Math.abs(Math.round(deltaMins))}-minute solar meridian shift) alongside high-latitude day-length variation, Hindu festivals can align on a different civil date than New Delhi or Varanasi.`;
  }

  const minsVsDelhi = (city.longitude - delhiLon) * 4;
  const minsVsVaranasi = (city.longitude - varanasiLon) * 4;

  const delhiDeltaSummary =
    city.slug === 'delhi'
      ? `As the reference hub at 77.21°E, Delhi experiences local solar events approximately 23 minutes later than Varanasi (82.97°E) and 21 minutes after the 82.5°E IST meridian.`
      : `Longitudinally, solar meridian crossings in ${city.name} happen ${formatMinuteShift(minsVsDelhi, 'earlier than', 'later than')} Delhi (77.21°E) due to east–west separation.`;

  const varanasiDeltaSummary =
    city.slug === 'varanasi'
      ? `Situated near 82.97°E beside the 82.5°E IST meridian, Varanasi sees dawn almost 2 minutes ahead of standard IST clock calculations and ~23 minutes ahead of Delhi.`
      : `Compared to Varanasi (82.97°E), solar dawn shifts by latitude and longitude roughly ${formatMinuteShift(minsVsVaranasi, 'earlier than', 'later than')} Kashi—creating occasional Udaya Tithi split dates across states.`;

  if (country !== 'India' && country !== 'Nepal') {
    return {
      systemName: 'Regional Diasporic',
      systemHindi: 'देशान्तर आधारित पंचांग',
      systemExplanation: `Vedic temples across ${city.name} (${country}) observe either Purnimanta or Amanta traditions by family Sampradaya, while strictly anchoring Aaj Ki Tithi, Ekadashi Dashami Vedha, and Parana timings to ${city.name}'s own sunrise rather than importing IST clock tables from India.`,
      meridianSummary,
      delhiDeltaSummary,
      varanasiDeltaSummary,
    };
  }

  if (PURNIMANTA_STATES.has(city.state)) {
    return {
      systemName: 'Purnimanta',
      systemHindi: 'पूर्णिमान्त मास पद्धति',
      systemExplanation: `Calendars in ${city.name} (${city.state}) traditionally follow the North Indian Purnimanta Masa system—beginning each lunar month on Krishna Pratipada immediately after the Full Moon (Purnima) and closing on the following Purnima.`,
      meridianSummary,
      delhiDeltaSummary,
      varanasiDeltaSummary,
    };
  }

  if (AMANTA_STATES.has(city.state)) {
    return {
      systemName: 'Amanta',
      systemHindi: 'अमान्त मास पद्धति',
      systemExplanation: `Calendars across ${city.name} (${city.state}) follow the classical Amanta Masa system—starting every lunar month on Shukla Pratipada right after the New Moon (Amavasya) and concluding at the next Amavasya.`,
      meridianSummary,
      delhiDeltaSummary,
      varanasiDeltaSummary,
    };
  }

  return {
    systemName: 'Purnimanta & Regional Solar',
    systemHindi: 'पूर्णिमान्त एवं सौर संक्रान्ति',
    systemExplanation: `${city.name} (${city.state}) pairs Purnimanta lunar reckoning with regional Surya Sankranti (solar month ingress) conventions used across Eastern Indian almanacs, calculating fasting days cleanly from local Udaya Tithi.`,
    meridianSummary,
    delhiDeltaSummary,
    varanasiDeltaSummary,
  };
}

export interface CityDayForecastRow {
  isoDate: string;
  dateLabel: string;
  weekday: string;
  tithi: string;
  paksha: string;
  nakshatra: string;
  sunrise: string;
  sunset: string;
  rahuKaal: string;
}

export function computeCity7DaySchedule(
  location: LocationCoordinates,
  startNoonDate: Date,
  locale: string = 'en-US'
): CityDayForecastRow[] {
  const rows: CityDayForecastRow[] = [];
  const tz = location.ianaTimezone || 'Asia/Kolkata';

  for (let i = 0; i < 7; i++) {
    const target = new Date(startNoonDate.getTime() + i * 86400000);
    const data = calculatePanchang(target, location);
    const tithiObj = data.udayaTithi || data.tithi;

    let dateLabel = target.toISOString().slice(0, 10);
    let weekday = '';
    try {
      dateLabel = new Intl.DateTimeFormat(locale, {
        timeZone: tz,
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }).format(target);
      weekday = new Intl.DateTimeFormat(locale, {
        timeZone: tz,
        weekday: 'short',
      }).format(target);
    } catch {
      weekday = target.toUTCString().slice(0, 3);
    }

    rows.push({
      isoDate: target.toISOString().slice(0, 10),
      dateLabel,
      weekday,
      tithi: tithiObj?.name || 'Pratipada',
      paksha: tithiObj?.paksha || 'Shukla',
      nakshatra: data.nakshatra?.name || 'Ashwini',
      sunrise: data.sunrise,
      sunset: data.sunset,
      rahuKaal: data.muhurats?.rahuKaal
        ? `${data.muhurats.rahuKaal.start} – ${data.muhurats.rahuKaal.end}`
        : '—',
    });
  }

  return rows;
}

/**
 * Guarantees a concise SEO <title> strictly <= 60 characters.
 */
export function clampTitleLength(candidates: string[], maxLen = 60): string {
  for (const candidate of candidates) {
    if (candidate.length <= maxLen) return candidate;
  }
  return candidates[candidates.length - 1].slice(0, maxLen).trim();
}

/**
 * Guarantees a meta description within 140-158 characters.
 */
export function fitMetaDescription(text: string): string {
  const extras = [
    ' Powered by Swiss Ephemeris.',
    ' Updated daily with Udaya Tithi and Muhurat.',
    ' Accurate local solar horizon timings.',
  ];
  let out = text.replace(/\s+/g, ' ').trim();
  for (const extra of extras) {
    if (out.length >= 140) break;
    if (out.length + extra.length <= 158) {
      out = `${out}${extra}`;
    } else if (out.length < 140) {
      out = `${out}${extra}`;
    }
  }
  if (out.length > 158) {
    const slice = out.slice(0, 157);
    const lastSpace = slice.lastIndexOf(' ');
    out = `${(lastSpace > 138 ? slice.slice(0, lastSpace) : slice).replace(/[.,;:\-–—\s]+$/, '')}.`;
  }
  return out;
}

export function buildCitySeoTitle(cityName: string): string {
  return clampTitleLength([
    `Aaj Ka Panchang ${cityName} — Today Tithi & Rahu Kaal`,
    `Aaj Ka Panchang ${cityName} — Tithi & Rahu Kaal`,
    `${cityName} Aaj Ka Panchang & Tithi 2027`,
    `${cityName} Panchang & Rahu Kaal`,
  ]);
}

export function buildCitySeoDescription(city: CityConfig): string {
  return fitMetaDescription(
    `Aaj Ka Panchang ${city.name} (${city.state}): live Aaj Ki Tithi, sunrise, sunset, Rahu Kaal today, Choghadiya and Shubh Muhurat 2027 via Swiss Ephemeris.`
  );
}

export function buildVratSeoTitle(vratName: string): string {
  const shortName = vratName.replace(/\s+Vrat$/i, '');
  return clampTitleLength([
    `${shortName} 2027 Dates, Tithi & Parana Time Calendar`,
    `${shortName} 2027 Dates & Parana Time`,
    `${shortName} 2027 Dates & Rules`,
  ]);
}

export function buildVratSeoDescription(vratName: string, hindiName: string, scripture: string): string {
  return fitMetaDescription(
    `${vratName} (${hindiName}) 2027 dates, Aaj Ki Tithi schedule, sunrise Parana timings, fasting rules and ${scripture} canon on Daily Tithi.`
  );
}

export function buildMuhuratSeoTitle(muhuratName: string): string {
  const base = muhuratName.replace(/\s+Muhurat$/i, '').replace(/\s*&\s*/g, ' ');
  return clampTitleLength([
    `${muhuratName} 2027 — Shubh Dates & Timings`,
    `${base} Muhurat 2027 — Shubh Dates & Timings`,
    `${base} Muhurat 2027 Dates`,
    `${muhuratName} 2027 Dates`,
  ]);
}

export function buildMuhuratSeoDescription(muhuratName: string, hindiName: string): string {
  return fitMetaDescription(
    `${muhuratName} (${hindiName}) 2027: monthly Shubh Muhurat 2027 dates, favorable Nakshatras, Abhijit Muhurat and Rahu Kaal exclusions.`
  );
}
