// Dharmashastra Rules, Panchak Database, Muhurat Database, and Brief Bilingual Determination Engine
import { 
  getJulianDay, 
  getSiderealMoonLongitude, 
  getMonthVedicCalendar,
  LocationCoordinates
} from './vedic-astronomy';
import {
  formatInTimezone,
  getCivilDateInTimezone,
  getCivilWeekdayIndex,
} from './date-utils';

export interface PanchakEntry {
  id: string;
  type: 'Roga Panchak' | 'Raja Panchak' | 'Agni Panchak' | 'Nirdosha Panchak' | 'Chora Panchak' | 'Mrityu Panchak';
  typeHindi: string;
  weekday: string;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  startTimestamp: number;
  endTimestamp: number;
  auspiciousness: 'Auspicious' | 'Neutral' | 'Inauspicious' | 'Severe Caution';
  briefEffects: {
    hindi: string;
    english: string;
  };
  briefRule: {
    hindi: string;
    english: string;
  };
}

export interface FestivalDetail {
  name: string;
  hindiName: string;
  date: string;
  dayOfWeek: string;
  tithi: string;
  paksha: 'Shukla' | 'Krishna';
  category: 'Ekadashi' | 'Pradosh' | 'Purnima' | 'Amavasya' | 'Ganesh Chaturthi' | 'Major Festival' | 'Vrat' | 'Ashtami';
  udayaTime: string;
  startTime: string;
  endTime: string;
  paranaTime?: string;
  briefRule: {
    hindi: string;
    english: string;
  };
  shastraReferences: string[];
}

export interface MuhuratEntry {
  index: number;
  name: string;
  deity: string;
  period: 'Diurnal' | 'Nocturnal';
  nature: 'Highly Auspicious' | 'Auspicious' | 'Moderate' | 'Inauspicious';
  activity: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. ALL 30 VEDIC MUHURATS (15 DAY + 15 NIGHT)
// ─────────────────────────────────────────────────────────────────────────────
export const COMPLETE_MUHURATS_LIST: MuhuratEntry[] = [
  // 15 Day Muhurats
  { index: 1, name: 'Rudra', deity: 'Lord Shiva / Rudra', period: 'Diurnal', nature: 'Inauspicious', activity: 'Avoid auspicious beginnings; good for intense spiritual discipline' },
  { index: 2, name: 'Ahi / Sarpa', deity: 'Serpent Deity / Rahu', period: 'Diurnal', nature: 'Inauspicious', activity: 'Avoid travel & finance; suitable for poison / snake remedies' },
  { index: 3, name: 'Mitra', deity: 'Sun / Mitra', period: 'Diurnal', nature: 'Auspicious', activity: 'Friendship, alliances, commercial agreements, social harmony' },
  { index: 4, name: 'Pitri', deity: 'Ancestral Fathers', period: 'Diurnal', nature: 'Moderate', activity: 'Shraddha karma, tarpana, honoring ancestors, solemn deeds' },
  { index: 5, name: 'Vasu', deity: 'Ashta Vasus', period: 'Diurnal', nature: 'Auspicious', activity: 'Acquisition of wealth, buying gold, cattle, assets' },
  { index: 6, name: 'Varaha / Aapa', deity: 'Varaha / Water Deity', period: 'Diurnal', nature: 'Auspicious', activity: 'Agriculture, digging wells, waterworks, foundational seeds' },
  { index: 7, name: 'Vishvedeva', deity: 'Universal Cosmic Deities', period: 'Diurnal', nature: 'Auspicious', activity: 'Community assemblies, general auspicious ceremonies' },
  { index: 8, name: 'Abhijit', deity: 'Lord Maha Vishnu', period: 'Diurnal', nature: 'Highly Auspicious', activity: 'Supreme victory! Destroys all planetary & timing flaws (Sarva Dosha Hara)' },
  { index: 9, name: 'Satamukhi / Rohina', deity: 'Lord Brahma', period: 'Diurnal', nature: 'Auspicious', activity: 'Art, crafts, engineering, constructing durable buildings' },
  { index: 10, name: 'Vijaya', deity: 'Lord Shiva / Victory', period: 'Diurnal', nature: 'Highly Auspicious', activity: 'Legal battles, political campaigns, conquest, medical victory' },
  { index: 11, name: 'Vahni / Naisrita', deity: 'Agni (Fire)', period: 'Diurnal', nature: 'Moderate', activity: 'Homa, yajna, metallurgy, fire rituals; avoid peace summits' },
  { index: 12, name: 'Varuna / Jammaya', deity: 'Lord Varuna', period: 'Diurnal', nature: 'Auspicious', activity: 'Trade across waters, artistic performances, fluid commerce' },
  { index: 13, name: 'Aryaman / Naktanchara', deity: 'Aryaman Aditya', period: 'Diurnal', nature: 'Auspicious', activity: 'Matrimonial negotiations, contracts, leadership oaths' },
  { index: 14, name: 'Godhuli / Bhaga', deity: 'Bhaga Savitr', period: 'Diurnal', nature: 'Auspicious', activity: 'Sunset twilight; exceptionally potent for Vivaha (marriage) & travel' },
  { index: 15, name: 'Girisha / Saumya', deity: 'Lord Shiva / Mountains', period: 'Diurnal', nature: 'Moderate', activity: 'Quietude, contemplation, sunset Sandhyavandanam' },

  // 15 Night Muhurats
  { index: 16, name: 'Ajapada', deity: 'Aja Ekapada', period: 'Nocturnal', nature: 'Moderate', activity: 'Tantric sadhana, night vigil, occult insight' },
  { index: 17, name: 'Ahirbudhnya', deity: 'Kundalini Serpent / Depths', period: 'Nocturnal', nature: 'Auspicious', activity: 'Deep introspection, occult studies, yogic meditation' },
  { index: 18, name: 'Pushya', deity: 'Brihaspati / Guru', period: 'Nocturnal', nature: 'Auspicious', activity: 'Sacred nocturnal study, writing, philosophical discourse' },
  { index: 19, name: 'Ashwini', deity: 'Ashwini Kumaras', period: 'Nocturnal', nature: 'Auspicious', activity: 'Medical preparations, administering herbs, healing rites' },
  { index: 20, name: 'Yama', deity: 'Lord Yama (Dharmaraja)', period: 'Nocturnal', nature: 'Inauspicious', activity: 'Avoid auspicious initiation; suitable for justice & legal vows' },
  { index: 21, name: 'Agni', deity: 'Hutashana Agni', period: 'Nocturnal', nature: 'Moderate', activity: 'Agni pariksha, refining metals, nocturnal havans' },
  { index: 22, name: 'Vidhatr', deity: 'Dhata / Sustainer', period: 'Nocturnal', nature: 'Auspicious', activity: 'Organizing resources, architecture planning' },
  { index: 23, name: 'Kanda', deity: 'Chandra / Somadeva', period: 'Nocturnal', nature: 'Auspicious', activity: 'Music, poetry, lunar meditation' },
  { index: 24, name: 'Aditi', deity: 'Mother Aditi', period: 'Nocturnal', nature: 'Highly Auspicious', activity: 'Maternal prayers, seeking blessings, nourishment' },
  { index: 25, name: 'Jiva', deity: 'Brihaspati / Wisdom', period: 'Nocturnal', nature: 'Highly Auspicious', activity: 'Vedic study, mantra siddhi, profound contemplation' },
  { index: 26, name: 'Vishnu', deity: 'Lord Narayana', period: 'Nocturnal', nature: 'Highly Auspicious', activity: 'Vishnu Sahasranama, Hari Smaranam, universal peace' },
  { index: 27, name: 'Yumigadya', deity: 'Surya / Luster', period: 'Nocturnal', nature: 'Auspicious', activity: 'Spiritual illumination, clearing confusion' },
  { index: 28, name: 'Brahma Muhurat', deity: 'Parabrahman', period: 'Nocturnal', nature: 'Highly Auspicious', activity: 'Supreme window for awakening, Dhyana, Yoga & high spiritual absorption (2 Ghatis before dawn)' },
  { index: 29, name: 'Samudra', deity: 'Oceanic Cosmic Depths', period: 'Nocturnal', nature: 'Auspicious', activity: 'Bathing before dawn, Pratah Snana, preparing for sunrise' },
  { index: 30, name: 'Savitra', deity: 'Savitr / Dawn Radiance', period: 'Nocturnal', nature: 'Auspicious', activity: 'Gayatri Japa, Suryodaya Arghya preparation' }
];

export interface Active30MuhuratResult extends MuhuratEntry {
  startTime: string;
  endTime: string;
  durationMins: number;
  remainingString: string;
}

export function calculateActive30Muhurat(
  sunriseStr: string,
  sunsetStr: string,
  targetDate: Date = new Date(),
  targetMinutesOverride?: number,
  ianaTimezone: string = 'Asia/Kolkata'
): Active30MuhuratResult | null {
  const parseTimeToMinutes = (t: string) => {
    const parts = t.trim().split(' ');
    const hm = parts[0].split(':');
    let h = parseInt(hm[0], 10);
    const m = parseInt(hm[1], 10);
    const ampm = parts[1]?.toUpperCase();
    if (ampm === 'PM' && h !== 12) h += 12;
    if (ampm === 'AM' && h === 12) h = 0;
    return h * 60 + m;
  };

  const formatMinutesToTime = (totalMin: number) => {
    let normalized = Math.round(totalMin) % 1440;
    if (normalized < 0) normalized += 1440;
    const hours24 = Math.floor(normalized / 60);
    const minutes = normalized % 60;
    const period = hours24 >= 12 ? 'PM' : 'AM';
    const hours12 = hours24 % 12 || 12;
    return `${String(hours12).padStart(2, '0')}:${String(minutes).padStart(2, '0')} ${period}`;
  };

  const sunriseMin = parseTimeToMinutes(sunriseStr);
  const sunsetMin = parseTimeToMinutes(sunsetStr);
  let resolvedMinutes = targetMinutesOverride;
  if (resolvedMinutes === undefined) {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: ianaTimezone,
        hour: 'numeric',
        minute: 'numeric',
        second: 'numeric',
        hour12: false,
      }).formatToParts(targetDate);
      const h = Number(parts.find((p) => p.type === 'hour')?.value ?? targetDate.getHours()) % 24;
      const m = Number(parts.find((p) => p.type === 'minute')?.value ?? targetDate.getMinutes());
      const s = Number(parts.find((p) => p.type === 'second')?.value ?? targetDate.getSeconds());
      resolvedMinutes = h * 60 + m + s / 60;
    } catch {
      resolvedMinutes = targetDate.getHours() * 60 + targetDate.getMinutes() + targetDate.getSeconds() / 60;
    }
  }
  const currentMinutes = resolvedMinutes;

  const dayLengthMin = sunsetMin >= sunriseMin ? sunsetMin - sunriseMin : (sunsetMin + 1440) - sunriseMin;
  const daySlotDuration = dayLengthMin / 15;
  const nightLengthMin = (1440 - sunsetMin) + sunriseMin;
  const nightSlotDuration = nightLengthMin / 15;

  // Diurnal (Day) Slots 1 to 15
  for (let idx = 0; idx < 15; idx++) {
    const sMin = sunriseMin + idx * daySlotDuration;
    const eMin = sMin + daySlotDuration;
    if (currentMinutes >= sMin && currentMinutes < eMin) {
      const m = COMPLETE_MUHURATS_LIST[idx];
      let diff = eMin - currentMinutes;
      const totalSec = Math.max(0, Math.floor(diff * 60));
      const mins = Math.floor(totalSec / 60);
      const secs = totalSec % 60;
      return {
        ...m,
        startTime: formatMinutesToTime(sMin),
        endTime: formatMinutesToTime(eMin),
        durationMins: Math.round(daySlotDuration),
        remainingString: `${mins}m ${secs < 10 ? '0' + secs : secs}s`
      };
    }
  }

  // Nocturnal (Night) Slots 16 to 30
  for (let idx = 0; idx < 15; idx++) {
    const sMin = sunsetMin + idx * nightSlotDuration;
    const eMin = sMin + nightSlotDuration;
    const normS = sMin % 1440;
    const normE = eMin % 1440;
    let isCurrent = false;
    if (normS < normE) {
      isCurrent = currentMinutes >= normS && currentMinutes < normE;
    } else {
      isCurrent = currentMinutes >= normS || currentMinutes < normE;
    }
    if (isCurrent) {
      const m = COMPLETE_MUHURATS_LIST[15 + idx];
      let diff = normE - (currentMinutes % 1440);
      if (diff < 0) diff += 1440;
      const totalSec = Math.max(0, Math.floor(diff * 60));
      const mins = Math.floor(totalSec / 60);
      const secs = totalSec % 60;
      return {
        ...m,
        startTime: formatMinutesToTime(sMin),
        endTime: formatMinutesToTime(eMin),
        durationMins: Math.round(nightSlotDuration),
        remainingString: `${mins}m ${secs < 10 ? '0' + secs : secs}s`
      };
    }
  }

  return null;
}


// ─────────────────────────────────────────────────────────────────────────────
// 2. ASTRONOMICAL DYNAMIC PANCHAK GENERATOR (CALCULATES FOR ANY YEAR)
// ─────────────────────────────────────────────────────────────────────────────
import { getBoundedCache, setBoundedCache } from './cache-utils';

function getMoonSiderealDeg(date: Date): number {
  const jd = getJulianDay(date);
  return getSiderealMoonLongitude(jd);
}

const panchakYearCache = new Map<string, PanchakEntry[]>();

export function generatePanchaksForYear(year: number, ianaTimezone?: string): PanchakEntry[] {
  const tzName = ianaTimezone || 'Asia/Kolkata';
  const cacheKey = `${year}-${tzName}`;
  const cached = getBoundedCache(panchakYearCache, cacheKey);
  if (cached) return cached;

  const panchaks: PanchakEntry[] = [];
  const startOfYearMs = Date.UTC(year, 0, 1, 0, 0, 0);
  const endOfYearMs = Date.UTC(year, 11, 31, 23, 59, 59);

  const PANCHAK_START_DEG = 300.0; // Dhanishta 3rd/4th pada boundary (300° Nirayana longitude / Kumbha ingress)

  // Step across the year in 2-hour increments
  const stepMs = 2 * 3600 * 1000;
  let t = startOfYearMs - 7 * 86400000; // start 7 days prior
  const endMs = endOfYearMs + 7 * 86400000;

  let inPanchak = false;
  let currentStartTs = 0;
  let iterCount = 0;
  const MAX_PANCHAK_ITERS = 6000;

  while (t <= endMs && iterCount++ < MAX_PANCHAK_ITERS) {
    const curDate = new Date(t);
    const deg = getMoonSiderealDeg(curDate);

    // Ingress into Panchak (Moon crossing 300° into Dhanishta 3rd pada / Aquarius)
    if (!inPanchak && deg >= PANCHAK_START_DEG && deg < 360) {
      let low = t - stepMs;
      let high = t;
      for (let i = 0; i < 24; i++) {
        const mid = (low + high) / 2;
        const d = getMoonSiderealDeg(new Date(mid));
        if (d < PANCHAK_START_DEG || d > 350) low = mid;
        else high = mid;
      }
      currentStartTs = (low + high) / 2;
      inPanchak = true;
    } else if (inPanchak && (deg < PANCHAK_START_DEG && deg < 180)) {
      // Egress from Panchak (Moon crossing 0°/360° from Pisces Revati into Aries Ashwini)
      let low = t - stepMs;
      let high = t;
      for (let i = 0; i < 24; i++) {
        const mid = (low + high) / 2;
        const d = getMoonSiderealDeg(new Date(mid));
        if (d >= PANCHAK_START_DEG || d > 350) low = mid;
        else high = mid;
      }
      const endTs = (low + high) / 2;
      inPanchak = false;

      const startDate = new Date(currentStartTs);
      const endDate = new Date(endTs);
      const startCivil = getCivilDateInTimezone(startDate, tzName);
      const endCivil = getCivilDateInTimezone(endDate, tzName);

      if (endCivil.year >= year && startCivil.year <= year) {
        const weekdayNum = getCivilWeekdayIndex(startCivil);
        const weekdayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const weekdayStr = weekdayNames[weekdayNum];

        let type: PanchakEntry['type'] = 'Nirdosha Panchak';
        let typeHindi = 'निर्दोष / शुभ पञ्चक';
        let auspiciousness: PanchakEntry['auspiciousness'] = 'Neutral';
        let briefEffects = {
          hindi: 'मध्यम फलदायी। सामान्य व्यापार व अध्ययन कार्य संभव।',
          english: 'Moderate influence. Standard commercial and routine educational tasks permitted.'
        };
        let briefRule = {
          hindi: 'वसिष्ठ संहिता: बुधवार एवं गुरुवार का पञ्चक दोषरहित माना गया है, केवल ५ मुख्य निषिद्ध कार्य न करें।',
          english: 'Vashistha Samhita: Wednesday and Thursday Panchaks are considered benign, except for the five canonical prohibitions.'
        };

        if (weekdayNum === 0) {
          type = 'Roga Panchak';
          typeHindi = 'रोग पञ्चक';
          auspiciousness = 'Inauspicious';
          briefEffects = { hindi: 'शारीरिक व्याधि, ज्वर एवं मानसिक तनाव का कारण।', english: 'Causes bodily afflictions, fever, and physical discomfort.' };
          briefRule = { hindi: 'बृहत्संहिता: रविवार का पञ्चक रोग-पञ्चक है; ऐच्छिक शल्य चिकित्सा व नए उपचार टालें।', english: 'Brihat Samhita: Sunday Panchak is Roga Panchak; avoid non-urgent surgeries and start Ayurvedic remedies.' };
        } else if (weekdayNum === 1) {
          type = 'Raja Panchak';
          typeHindi = 'राज पञ्चक';
          auspiciousness = 'Auspicious';
          briefEffects = { hindi: 'शासन, सरकारी कार्य एवं सम्पत्ति क्रय हेतु अत्यन्त शुभ।', english: 'Highly auspicious for government work, property registration, and honors.' };
          briefRule = { hindi: 'मुहूर्तचिन्तामणि: सोमवार को शुरू होने वाला पञ्चक राज-पञ्चक कहलाता है जो राजकार्य व सम्पत्ति हेतु शुभ है, किन्तु ५ शास्त्रोक्त निषिद्ध कार्य वर्जित रहते हैं।', english: 'Muhurta Chintamani: Monday-commenced Panchak is Raja Panchak; favorable for statecraft and assets, though canonical prohibitions apply.' };
        } else if (weekdayNum === 2) {
          type = 'Agni Panchak';
          typeHindi = 'अग्नि पञ्चक';
          auspiciousness = 'Inauspicious';
          briefEffects = { hindi: 'अग्निभय, औजार-मशीनरी विवाद एवं वाद-विवाद की सम्भावना।', english: 'Risk of fire accidents, machinery disputes, and sudden volatility.' };
          briefRule = { hindi: 'निर्णयसिन्धु: मंगलवार का पञ्चक अग्नि-पञ्चक है। निर्माण, विद्युत कार्य एवं काष्ठ संचय में सावधानी बरतें।', english: 'Nirnayasindhu: Tuesday-commenced Panchak is Agni Panchak. Extreme caution advised with fire and machinery.' };
        } else if (weekdayNum === 5) {
          type = 'Chora Panchak';
          typeHindi = 'चोर पञ्चक';
          auspiciousness = 'Inauspicious';
          briefEffects = { hindi: 'धनहानि, व्यापारिक घाटा एवं यात्रा में चोरी का भय।', english: 'Susceptibility to monetary loss, speculative deficit, and travel theft.' };
          briefRule = { hindi: 'मुहूर्त गणपति: शुक्रवार का पञ्चक चोर-पञ्चक है; बड़े लेन-देन एवं जोखिम भरे निवेश से बचें।', english: 'Muhurta Ganapati: Friday-started Panchak is Chora Panchak; avoid unsecured loans and speculative trading.' };
        } else if (weekdayNum === 6) {
          type = 'Mrityu Panchak';
          typeHindi = 'मृत्यु पञ्चक';
          auspiciousness = 'Severe Caution';
          briefEffects = { hindi: 'अत्यन्त कष्टकारी, चोट-दुर्घटना एवं संकट की आशंका।', english: 'High risk of fatal crises, accidents, and surgical obstacles.' };
          briefRule = { hindi: 'धर्मसिन्धु: शनिवार का पञ्चक मृत्यु-पञ्चक है। समस्त मांगलिक कार्य वर्जित हैं एवं दाह संस्कार में पञ्च-पुत्तलिका शान्ति अनिवार्य है।', english: 'Dharmasindhu: Saturday Panchak is Mrityu Panchak. Auspicious rites forbidden; Putrika Shanti mandatory.' };
        }

        const formatD = (d: Date) =>
          formatInTimezone(d, tzName, { day: '2-digit', month: 'short', year: 'numeric' }, 'en-GB');
        const formatT = (d: Date) =>
          formatInTimezone(d, tzName, { hour: '2-digit', minute: '2-digit', hour12: true }, 'en-US');

        panchaks.push({
          id: `panchak-${startCivil.isoDate}`,
          type,
          typeHindi,
          weekday: weekdayStr,
          startDate: formatD(startDate),
          startTime: formatT(startDate),
          endDate: formatD(endDate),
          endTime: formatT(endDate),
          startTimestamp: currentStartTs,
          endTimestamp: endTs,
          auspiciousness,
          briefEffects,
          briefRule
        });
      }
    }
    t += stepMs;
  }

  return setBoundedCache(panchakYearCache, cacheKey, panchaks, 32);
}

export function getActivePanchakStatus(currentDate: Date = new Date(), ianaTimezone?: string) {
  const tzName = ianaTimezone || 'Asia/Kolkata';
  const currentTs = currentDate.getTime();
  const year = getCivilDateInTimezone(currentDate, tzName).year;
  
  // Calculate dynamic panchak list for current and next year
  const yearPanchaks = [
    ...generatePanchaksForYear(year, ianaTimezone),
    ...generatePanchaksForYear(year + 1, ianaTimezone)
  ];
  
  // Check if currently inside any Panchak
  const active = yearPanchaks.find(p => currentTs >= p.startTimestamp && currentTs <= p.endTimestamp);
  
  if (active) {
    return {
      isActive: true,
      panchak: active,
      displayTitle: `${active.type} Active`,
      displaySubtitle: `Starts: ${active.startDate} (${active.startTime}) • Ends: ${active.endDate} (${active.endTime})`,
      badgeText: active.auspiciousness === 'Auspicious' ? 'Raj Panchak' : 'Active Panchak',
      badgeColor: active.auspiciousness === 'Auspicious' ? 'emerald' : 'rose'
    };
  }

  // Find next upcoming Panchak
  const upcoming = yearPanchaks.find(p => currentTs < p.startTimestamp);

  return {
    isActive: false,
    panchak: null,
    nextPanchak: upcoming,
    displayTitle: 'No active panchak',
    displaySubtitle: upcoming 
      ? `Next: ${upcoming.type} (${upcoming.startDate}, ${upcoming.startTime} — ${upcoming.endDate}, ${upcoming.endTime})`
      : 'No panchak in progress • Auspicious for general activities',
    badgeText: 'Panchak Free',
    badgeColor: 'emerald'
  };
}

/**
 * Dynamic current-year Panchak schedule computed from ephemeris (never hardcoded).
 */
export function getDynamicPanchakDatabase(year: number = 2027, ianaTimezone: string = 'Asia/Kolkata'): PanchakEntry[] {
  return generatePanchaksForYear(year, ianaTimezone);
}

/**
 * Legacy dynamic reference populated from astronomical Panchak generator.
 */
export const PANCHAK_DATABASE: PanchakEntry[] = generatePanchaksForYear(2027, 'Asia/Kolkata');

/**
 * @deprecated Use getUpcomingFestivalsList / determineFestivalForDate / getVratUpcomingDates instead of static arrays.
 */
export const FESTIVALS_DATABASE: FestivalDetail[] = [];

// ─────────────────────────────────────────────────────────────────────────────
// 4. MONTHLY TITHI CALENDAR GENERATOR (USING HIGH-PRECISION EPHEMERIS)
// ─────────────────────────────────────────────────────────────────────────────
export interface MonthTithiDay {
  dayNumber: number;
  date: Date;
  dateFormatted: string;
  dayOfWeek: string;
  dayOfWeekShort: string;
  tithiName: string;
  pureTithi: string;
  paksha: 'Shukla' | 'Krishna';
  tithiIndex: number;
  tithiEndTime: string;
  isPurnima: boolean;
  isAmavasya: boolean;
  isEkadashi: boolean;
  isToday: boolean;
  nakshatra: string;
  nakshatraDevanagari: string;
  nakshatraLord: string;
  yoga: string;
  karana: string;
  sunrise: string;
  sunset: string;
  isUdayaTithi: boolean;
  festival?: string;
  briefRule: {
    hindi: string;
    english: string;
  };
}

export function generateMonthTithiCalendar(
  year: number,
  month: number,
  lat: number,
  lng: number,
  tz: number,
  locationName: string = 'Current Location'
): MonthTithiDay[] {
  const location: LocationCoordinates = {
    name: locationName,
    country: '',
    latitude: lat,
    longitude: lng,
    timezone: tz,
    regionName: locationName
  };

  const calDays = getMonthVedicCalendar(year, month, location);

  return calDays.map(d => ({
    dayNumber: d.dayNumber,
    date: d.date,
    dateFormatted: d.dateFormatted,
    dayOfWeek: d.dayOfWeek,
    dayOfWeekShort: d.dayOfWeekShort,
    tithiName: d.udayaTithi.name,
    pureTithi: d.udayaTithi.pureName,
    paksha: d.udayaTithi.paksha,
    tithiIndex: d.udayaTithi.index,
    tithiEndTime: d.tithiEndTime,
    isPurnima: d.udayaTithi.isPurnima,
    isAmavasya: d.udayaTithi.isAmavasya,
    isEkadashi: d.udayaTithi.isEkadashi,
    isToday: d.isToday,
    nakshatra: d.nakshatra.name,
    nakshatraDevanagari: d.nakshatra.devanagari,
    nakshatraLord: d.nakshatra.lord,
    yoga: d.yoga.name,
    karana: d.karana.name,
    sunrise: d.sunrise,
    sunset: d.sunset,
    isUdayaTithi: true,
    festival: d.festival,
    briefRule: {
      hindi: 'सूर्यसिद्धान्त: सूर्योदय के समय उपस्थित तिथि (औदयिक तिथि) ही उस सम्पूर्ण दिवस के धार्मिक व नित्य कर्मों हेतु मान्य होती है।',
      english: 'Surya Siddhanta: The Tithi prevailing at local Sunrise (Udaya Tithi) governs all religious rituals and civil duties for the solar day.'
    }
  }));
}
