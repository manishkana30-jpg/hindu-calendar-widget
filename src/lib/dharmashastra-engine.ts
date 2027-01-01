// Dharmashastra Kala Vyapti & Astronomical Festival Determination Engine
// Based on Nirnayasindhu, Dharmasindhu, and Surya Siddhanta principles

import {
  LocationCoordinates,
  calculateSunTimes,
  calculateMoonTimes,
  getJulianDay,
  getElongationAngle,
  getSunLongitude,
  getLahiriAyanamsha,
  normalizeDeg,
  resolveTimezoneOffset,
  HINDU_MONTHS
} from './vedic-astronomy';
import {
  addCivilDays,
  getCanonicalNoonTimestamp,
  getCivilDateInTimezone,
  getCivilWeekdayIndex,
} from './date-utils';

export type DiurnalKala = 'Pratah' | 'Sangava' | 'Madhyahna' | 'Aparahna' | 'Sayahna';
export type KalaType = 
  | DiurnalKala
  | 'Pradosha'
  | 'Nishita'
  | 'Arunodaya'
  | 'Udaya'
  | 'Ratri'
  | 'Chandrodaya';

export interface KalaTimeSpan {
  kala: KalaType;
  start: Date;
  end: Date;
  durationMinutes: number;
}

export interface DayKalaSchedule {
  date: Date;
  sunrise: Date;
  sunset: Date;
  nextSunrise: Date;
  dayLengthMinutes: number;
  nightLengthMinutes: number;
  // 5 Dina Mana divisions
  pratah: KalaTimeSpan;
  sangava: KalaTimeSpan;
  madhyahna: KalaTimeSpan;
  aparahna: KalaTimeSpan;
  sayahna: KalaTimeSpan;
  // Specialized Canonical Kalas
  pradosha: KalaTimeSpan;
  nishita: KalaTimeSpan;
  arunodaya: KalaTimeSpan; // Pre-dawn period before today's sunrise (4 Ghatikas / 96 min proportionally)
  nextArunodaya: KalaTimeSpan; // Pre-dawn period before next sunrise
}

export type Sampradaya = 'smarta' | 'vaishnava';

export interface DharmashastraEngineOptions {
  sampradaya?: Sampradaya;
}

export interface TithiSpanAtDate {
  tithiIndex: number; // 1 to 30
  startUtc: Date;
  endUtc: Date;
}

export interface KalaVyaptiResult {
  tithiIndex: number;
  kala: KalaType;
  overlaps: boolean;
  overlapDurationMinutes: number;
  fractionOfKala: number; // 0 to 1
  isFullyContained: boolean;
}

export interface EkadashiInfo {
  name: string;
  hindiName: string;
  description: string;
}

export const EKADASHI_DATABASE: Record<number, { shukla: EkadashiInfo; krishna: EkadashiInfo }> = {
  0: { // Chaitra
    shukla: { name: 'Kamada Ekadashi', hindiName: 'कामदा एकादशी', description: 'Fulfiller of all pure desires & sins destroyer' },
    krishna: { name: 'Papmochani Ekadashi', hindiName: 'पापमोचिनी एकादशी', description: 'Absolver of karmic sins & inner cleanser' }
  },
  1: { // Vaishakha
    shukla: { name: 'Mohini Ekadashi', hindiName: 'मोहिनी एकादशी', description: 'Lord Vishnu Mohini avatar worship & illusion dissolver' },
    krishna: { name: 'Varuthini Ekadashi', hindiName: 'वरूथिनी एकादशी', description: 'Armor of spiritual protection & auspicious bliss' }
  },
  2: { // Jyeshtha
    shukla: { name: 'Nirjala Ekadashi', hindiName: 'निर्जला एकादशी', description: 'Supreme waterless fast equal to all 24 Ekadashis' },
    krishna: { name: 'Apara Ekadashi', hindiName: 'अपरा एकादशी', description: 'Bestower of boundless wealth & supreme fame' }
  },
  3: { // Ashadha
    shukla: { name: 'Devshayani Ekadashi', hindiName: 'देवशयनी एकादशी', description: 'Chaturmas begins & Lord Vishnu enters cosmic slumber' },
    krishna: { name: 'Yogini Ekadashi', hindiName: 'योगिनी एकादशी', description: 'Curer of ailments & liberator from curses' }
  },
  4: { // Shravana
    shukla: { name: 'Shravana Putrada Ekadashi', hindiName: 'श्रावण पुत्रदा एकादशी', description: 'Bestower of noble progeny & generational peace' },
    krishna: { name: 'Kamika Ekadashi', hindiName: 'कामिका एकादशी', description: 'Equal to performing Ashwamedha Yajna' }
  },
  5: { // Bhadrapada
    shukla: { name: 'Parivartini Ekadashi', hindiName: 'परिवर्तिनी एकादशी', description: 'Lord Vishnu turns on His side in cosmic sleep' },
    krishna: { name: 'Aja Ekadashi', hindiName: 'अजा एकादशी', description: 'Raja Harishchandra penance & redemption' }
  },
  6: { // Ashwina
    shukla: { name: 'Papankusha Ekadashi', hindiName: 'पापांकुशा एकादशी', description: 'Restrains sinful tendencies like a divine goad' },
    krishna: { name: 'Indira Ekadashi', hindiName: 'इन्दिरा एकादशी', description: 'Elevates ancestors (Pitris) directly to Vaikuntha' }
  },
  7: { // Kartika
    shukla: { name: 'Devutthana Ekadashi', hindiName: 'देवउठनी एकादशी', description: 'Lord Vishnu awakens & Chaturmas conclusion' },
    krishna: { name: 'Rama Ekadashi', hindiName: 'रमा एकादशी', description: 'Maha Lakshmi grace & eradication of dire distress' }
  },
  8: { // Margashirsha
    shukla: { name: 'Mokshada Ekadashi', hindiName: 'मोक्षदा एकादशी', description: 'Conferrer of supreme Moksha & Gita advent' },
    krishna: { name: 'Utpanna Ekadashi', hindiName: 'उत्पन्ना एकादशी', description: 'Advent of Ekadashi Devi from Lord Vishnu' }
  },
  9: { // Pausha
    shukla: { name: 'Pausha Putrada Ekadashi', hindiName: 'पौष पुत्रदा एकादशी', description: 'Blessings of virtuous lineage & prosperity' },
    krishna: { name: 'Saphala Ekadashi', hindiName: 'सफला एकादशी', description: 'Crowns all virtuous endeavors with fruitful success' }
  },
  10: { // Magha
    shukla: { name: 'Jaya Ekadashi', hindiName: 'जया एकादशी', description: 'Liberates souls from ghostly & lower realms' },
    krishna: { name: 'Shattila Ekadashi', hindiName: 'षट्तिला एकादशी', description: 'Sixfold sacred sesamum charity & inner purity' }
  },
  11: { // Phalguna
    shukla: { name: 'Amalaki Ekadashi', hindiName: 'आमलकी एकादशी', description: 'Veneration of sacred Amla tree & Lord Parashurama' },
    krishna: { name: 'Vijaya Ekadashi', hindiName: 'विजया एकादशी', description: 'Bestower of supreme triumph in complex obstacles' }
  }
};

export interface AstrometricDayCoordinates {
  date: Date;
  udayaTithiIndex: number; // 1 to 30
  amantaMonthIndex: number; // 0 to 11
  purnimantaMonthIndex: number; // 0 to 11
  amantaMonthName: string;
  purnimantaMonthName: string;
  isAdhika: boolean;
  suryaRashiIndex: number; // 0 to 11 (0=Mesha, 9=Makara)
  sunSiderealDeg: number;
  sunriseDate: Date;
  dayOfWeek: number; // 0 = Sunday, 1 = Monday, etc.
}

export function getAstrometricCoordinatesForDate(
  targetDate: Date,
  location: LocationCoordinates
): AstrometricDayCoordinates {
  const currentTz = resolveTimezoneOffset(targetDate, location);
  const tzName = location.ianaTimezone || 'Asia/Kolkata';
  const civil = getCivilDateInTimezone(targetDate, tzName, currentTz);
  const sunTimes = calculateSunTimes(targetDate, location.latitude, location.longitude, currentTz, location.elevation ?? 0, tzName);

  // Udaya Tithi at local Sunrise
  const sunriseJd = getJulianDay(sunTimes.sunriseDate);
  const sunriseElongation = getElongationAngle(sunriseJd);
  const udayaTithiIndex = Math.floor(sunriseElongation / 12) + 1; // 1 to 30

  // Solar sidereal longitude & Rashi
  const ayanamsha = getLahiriAyanamsha(sunriseJd);
  const sunSidereal = normalizeDeg(getSunLongitude(sunriseJd) - ayanamsha);
  const suryaRashiIndex = Math.floor(sunSidereal / 30);

  // Helper: High-precision Newton-Raphson solver for New Moon instant (Elongation = 0 deg)
  const solveNewMoon = (approxJd: number): number => {
    let jd = approxJd;
    for (let i = 0; i < 4; i++) {
      let el = getElongationAngle(jd);
      if (el > 180) el -= 360;
      jd -= el / 12.190749; // Mean synodic motion: ~12.190749 deg/day
    }
    return jd;
  };

  // Preceding New Moon: start at approximate lunar age
  const daysSincePrev = (sunriseElongation / 360) * 29.53059;
  const prevNmJd = solveNewMoon(sunriseJd - daysSincePrev);

  // Next New Moon: start at approximate remaining days in lunation
  const daysUntilNext = ((360 - sunriseElongation) / 360) * 29.53059;
  const nextNmJd = solveNewMoon(sunriseJd + daysUntilNext);

  const sLon1 = normalizeDeg(getSunLongitude(prevNmJd) - getLahiriAyanamsha(prevNmJd));
  const sLon2 = normalizeDeg(getSunLongitude(nextNmJd) - getLahiriAyanamsha(nextNmJd));
  const r1 = Math.floor(sLon1 / 30);
  const r2 = Math.floor(sLon2 / 30);
  const isAdhika = r1 === r2;

  // Canonical Masa name: derived from the solar ingress (Sankranti) occurring during this lunation.
  // When Sun enters Mesha (Rashi 0), the month is Chaitra (Index 0).
  // (Siddhanta Shiromani: "मेषादिस्थे सवितरि यो यो मासः प्रपूर्यते चान्द्रः। चैत्राद्यः स विज्ञेयः")
  const amantaMonthIndex = r2 % 12;
  const isKrishnaPaksha = sunriseElongation >= 180;
  const purnimantaMonthIndex = isKrishnaPaksha ? (amantaMonthIndex + 1) % 12 : amantaMonthIndex;

  const baseAmanta = HINDU_MONTHS[amantaMonthIndex].split(' ')[0];
  const basePurnimanta = HINDU_MONTHS[purnimantaMonthIndex].split(' ')[0];

  return {
    date: targetDate,
    udayaTithiIndex,
    amantaMonthIndex,
    purnimantaMonthIndex,
    amantaMonthName: baseAmanta,
    purnimantaMonthName: basePurnimanta,
    isAdhika,
    suryaRashiIndex,
    sunSiderealDeg: sunSidereal,
    sunriseDate: sunTimes.sunriseDate,
    dayOfWeek: getCivilWeekdayIndex(civil)
  };
}

export interface VedicFestivalDefinitionRef {
  id: string;
  name: string;
  shortName: string;
  hindiName: string;
  description: string;
  icon: string;
  category: 'Major Festival' | 'Vrat' | 'Jayanti' | 'Ekadashi' | 'Pradosh' | 'Purnima' | 'Amavasya' | 'Ashtami';
  isMajor: boolean;
  priority: number;
  tithiIndex?: number | number[];
  amantaMonthIndex?: number | number[];
  purnimantaMonthIndex?: number | number[];
  kalaRequirement?: KalaType;
  isSolar?: boolean;
  solarRashiIndex?: number;
  briefRule?: {
    hindi: string;
    english: string;
  };
  shastraReferences?: string[];
}

export interface ActiveFestivalResult {
  name: string;
  shortName: string;
  hindiName: string;
  description: string;
  icon: string;
  category: string;
  isMajor: boolean;
  badge?: string;
  briefRule?: {
    hindi: string;
    english: string;
  };
  shastraReferences?: string[];
}

/**
 * Calculates the exact Kala boundaries for a given civil date and geographic location.
 * Implements:
 * 1. Dina Mana (Daytime) 5-fold equal division:
 *    - Pratah: 1st 1/5th
 *    - Sangava: 2nd 1/5th
 *    - Madhyahna: 3rd 1/5th (Midday)
 *    - Aparahna: 4th 1/5th (Afternoon)
 *    - Sayahna: 5th 1/5th (Late afternoon / sunset approach)
 * 2. Pradosha: Post-sunset period (first 2 Muhurats = 2/15th of night ~ 72 to 144 minutes)
 * 3. Nishita: 8th Muhurat of the night (centered at true midnight)
 * 4. Arunodaya: 4 Ghatikas (2 Muhurats = 96 min proportionally) immediately prior to Sunrise
 */
export function calculateDailyKalas(
  targetDate: Date,
  location: LocationCoordinates
): DayKalaSchedule {
  const currentTz = resolveTimezoneOffset(targetDate, location);
  const tzName = location.ianaTimezone || 'Asia/Kolkata';
  const civil = getCivilDateInTimezone(targetDate, tzName, currentTz);
  const sunToday = calculateSunTimes(targetDate, location.latitude, location.longitude, currentTz, location.elevation ?? 0, tzName);

  // Next day's sunrise to compute exact night length and nocturnal Muhurats
  const nextDate = getCanonicalNoonTimestamp(addCivilDays(civil, 1), tzName, currentTz);
  const nextTz = resolveTimezoneOffset(nextDate, location);
  const sunTomorrow = calculateSunTimes(nextDate, location.latitude, location.longitude, nextTz, location.elevation ?? 0, tzName);

  const sunrise = sunToday.sunriseDate;
  const sunset = sunToday.sunsetDate;
  const nextSunrise = sunTomorrow.sunriseDate;

  const dayDurationMs = sunset.getTime() - sunrise.getTime();
  const dayLengthMinutes = dayDurationMs / 60000;
  const fifthOfDayMs = dayDurationMs / 5;

  // 1. Five Diurnal Kalas (Dina Mana 5 parts)
  const pratahStart = new Date(sunrise.getTime());
  const pratahEnd = new Date(sunrise.getTime() + fifthOfDayMs);

  const sangavaStart = new Date(pratahEnd.getTime());
  const sangavaEnd = new Date(sunrise.getTime() + 2 * fifthOfDayMs);

  const madhyahnaStart = new Date(sangavaEnd.getTime());
  const madhyahnaEnd = new Date(sunrise.getTime() + 3 * fifthOfDayMs);

  const aparahnaStart = new Date(madhyahnaEnd.getTime());
  const aparahnaEnd = new Date(sunrise.getTime() + 4 * fifthOfDayMs);

  const sayahnaStart = new Date(aparahnaEnd.getTime());
  const sayahnaEnd = new Date(sunset.getTime());

  // 2. Nocturnal divisions
  const nightDurationMs = nextSunrise.getTime() - sunset.getTime();
  const nightLengthMinutes = nightDurationMs / 60000;
  const nightMuhuratMs = nightDurationMs / 15; // Each of the 15 night Muhurats

  // Pradosha: First 2 Muhurats (2/15th of night length) after sunset
  const pradoshaStart = new Date(sunset.getTime());
  const pradoshaEnd = new Date(sunset.getTime() + 2 * nightMuhuratMs);

  // Nishita: The 8th Muhurat of the night (out of 15 Muhurats), centered at midnight
  const nishitaStart = new Date(sunset.getTime() + 7 * nightMuhuratMs);
  const nishitaEnd = new Date(sunset.getTime() + 8 * nightMuhuratMs);

  // Arunodaya: 4 Ghatikas (2 Muhurats = 96 minutes proportionally) before Sunrise
  const prevDate = getCanonicalNoonTimestamp(addCivilDays(civil, -1), tzName, currentTz);
  const prevTz = resolveTimezoneOffset(prevDate, location);
  const sunYesterday = calculateSunTimes(prevDate, location.latitude, location.longitude, prevTz, location.elevation ?? 0, tzName);
  const prevNightDurationMs = sunrise.getTime() - sunYesterday.sunsetDate.getTime();
  const prevNightMuhuratMs = prevNightDurationMs / 15;

  const arunodayaTodayStart = new Date(sunrise.getTime() - 2 * prevNightMuhuratMs);
  const arunodayaTodayEnd = new Date(sunrise.getTime());

  // Tomorrow's sunrise Arunodaya
  const nextArunodayaStart = new Date(nextSunrise.getTime() - 2 * nightMuhuratMs);
  const nextArunodayaEnd = new Date(nextSunrise.getTime());

  const toSpan = (k: KalaType, s: Date, e: Date): KalaTimeSpan => ({
    kala: k,
    start: s,
    end: e,
    durationMinutes: (e.getTime() - s.getTime()) / 60000
  });

  return {
    date: targetDate,
    sunrise,
    sunset,
    nextSunrise,
    dayLengthMinutes,
    nightLengthMinutes,
    pratah: toSpan('Pratah', pratahStart, pratahEnd),
    sangava: toSpan('Sangava', sangavaStart, sangavaEnd),
    madhyahna: toSpan('Madhyahna', madhyahnaStart, madhyahnaEnd),
    aparahna: toSpan('Aparahna', aparahnaStart, aparahnaEnd),
    sayahna: toSpan('Sayahna', sayahnaStart, sayahnaEnd),
    pradosha: toSpan('Pradosha', pradoshaStart, pradoshaEnd),
    nishita: toSpan('Nishita', nishitaStart, nishitaEnd),
    arunodaya: toSpan('Arunodaya', arunodayaTodayStart, arunodayaTodayEnd),
    nextArunodaya: toSpan('Arunodaya', nextArunodayaStart, nextArunodayaEnd)
  };
}

/**
 * Returns the corresponding KalaTimeSpan from a DayKalaSchedule
 */
export function getKalaSpan(kalas: DayKalaSchedule, kalaType?: KalaType): KalaTimeSpan {
  switch (kalaType) {
    case 'Pratah': return kalas.pratah;
    case 'Sangava': return kalas.sangava;
    case 'Madhyahna': return kalas.madhyahna;
    case 'Aparahna': return kalas.aparahna;
    case 'Sayahna': return kalas.sayahna;
    case 'Pradosha': return kalas.pradosha;
    case 'Nishita': return kalas.nishita;
    case 'Arunodaya': return kalas.arunodaya;
    case 'Ratri': return {
      kala: 'Ratri',
      start: kalas.sunset,
      end: kalas.nextSunrise,
      durationMinutes: kalas.nightLengthMinutes
    };
    case 'Chandrodaya': return {
      kala: 'Chandrodaya',
      start: new Date(kalas.sunset.getTime() + 60 * 60000),
      end: new Date(kalas.sunset.getTime() + 180 * 60000),
      durationMinutes: 120
    };
    case 'Udaya':
    default:
      return {
        kala: 'Udaya',
        start: new Date(kalas.sunrise.getTime() - 15 * 60000),
        end: new Date(kalas.sunrise.getTime() + 15 * 60000),
        durationMinutes: 30
      };
  }
}

/**
 * Returns the exact Tithi index (1..30) active at a given moment in UTC.
 */
export function getTithiAtTimestamp(timeUtc: Date): number {
  const jd = getJulianDay(timeUtc);
  const elongation = getElongationAngle(jd);
  return Math.floor(elongation / 12) + 1;
}

/**
 * High-precision root finder for Tithi boundary (crossing targetDeg) in a given time window.
 */
export function findTithiTransition(
  startTime: Date,
  endTime: Date,
  targetTithi: number
): Date | null {
  const targetDeg = ((targetTithi - 1) * 12) % 360;
  const tLow = startTime.getTime();
  const tHigh = endTime.getTime();
  const stepMs = 5 * 60 * 1000;

  let prevAngle = getElongationAngle(getJulianDay(new Date(tLow)));
  let bStart = -1;
  let bEnd = -1;

  for (let t = tLow + stepMs; t <= tHigh; t += stepMs) {
    const curAngle = getElongationAngle(getJulianDay(new Date(t)));
    let crossed = false;
    if (targetDeg === 0) {
      if (prevAngle > 340 && curAngle < 20) crossed = true;
    } else {
      if (prevAngle < targetDeg && curAngle >= targetDeg) crossed = true;
    }

    if (crossed) {
      bStart = t - stepMs;
      bEnd = t;
      break;
    }
    prevAngle = curAngle;
  }

  if (bStart === -1) return null;

  for (let i = 0; i < 16; i++) {
    const mid = (bStart + bEnd) / 2;
    const midAngle = getElongationAngle(getJulianDay(new Date(mid)));
    let diff = midAngle - targetDeg;
    if (diff > 180) diff -= 360;
    else if (diff < -180) diff += 360;

    if (diff < 0) {
      bStart = mid;
    } else {
      bEnd = mid;
    }
  }

  return new Date((bStart + bEnd) / 2);
}

/**
 * Checks how much a specific Tithi overlaps with a given Kala interval [start, end].
 */
export function calculateKalaVyapti(
  targetTithi: number,
  kalaSpan: KalaTimeSpan
): KalaVyaptiResult {
  const startMs = kalaSpan.start.getTime();
  const endMs = kalaSpan.end.getTime();
  const totalDurationMin = Math.max(1, (endMs - startMs) / 60000);

  const sampleCount = 10;
  let activeMatches = 0;

  for (let i = 0; i <= sampleCount; i++) {
    const t = new Date(startMs + (i / sampleCount) * (endMs - startMs));
    const tithi = getTithiAtTimestamp(t);
    if (tithi === targetTithi) {
      activeMatches++;
    }
  }

  const fraction = activeMatches / (sampleCount + 1);
  const overlapMin = fraction * totalDurationMin;
  const overlaps = fraction > 0;
  const isFullyContained = fraction >= 0.95;

  return {
    tithiIndex: targetTithi,
    kala: kalaSpan.kala,
    overlaps,
    overlapDurationMinutes: Math.round(overlapMin),
    fractionOfKala: Number(fraction.toFixed(3)),
    isFullyContained
  };
}

/**
 * Tithi Vyapti evaluation across two successive days.
 * Implements Dharmashastra Yugma Vakya & Purvaviddha / Paraviddha rules:
 * - If only Day 1 has Vyapti with the required Kala -> Day 1
 * - If only Day 2 has Vyapti with the required Kala -> Day 2
 * - If both days have Vyapti:
 *    1. Day with significantly greater Kala coverage wins
 *    2. If equal / within 10%, apply Nirnayasindhu Yugma Vakya: pick the first day (Day 1).
 */
export function resolveFestivalDay(
  day1Kala: KalaTimeSpan,
  day2Kala: KalaTimeSpan,
  targetTithi: number
): { chosenDay: 1 | 2; vyaptiDay1: KalaVyaptiResult; vyaptiDay2: KalaVyaptiResult; reason: string } {
  const v1 = calculateKalaVyapti(targetTithi, day1Kala);
  const v2 = calculateKalaVyapti(targetTithi, day2Kala);

  if (v1.overlaps && !v2.overlaps) {
    return { chosenDay: 1, vyaptiDay1: v1, vyaptiDay2: v2, reason: `Exclusive Kala Vyapti on Day 1 (${v1.overlapDurationMinutes} min)` };
  }
  if (!v1.overlaps && v2.overlaps) {
    return { chosenDay: 2, vyaptiDay1: v1, vyaptiDay2: v2, reason: `Exclusive Kala Vyapti on Day 2 (${v2.overlapDurationMinutes} min)` };
  }
  if (v1.overlaps && v2.overlaps) {
    if (v1.fractionOfKala - v2.fractionOfKala > 0.1) {
      return { chosenDay: 1, vyaptiDay1: v1, vyaptiDay2: v2, reason: `Greater Kala Vyapti on Day 1 (${v1.overlapDurationMinutes}m vs ${v2.overlapDurationMinutes}m)` };
    }
    if (v2.fractionOfKala - v1.fractionOfKala > 0.1) {
      return { chosenDay: 2, vyaptiDay1: v1, vyaptiDay2: v2, reason: `Greater Kala Vyapti on Day 2 (${v2.overlapDurationMinutes}m vs ${v1.overlapDurationMinutes}m)` };
    }
    // Yugma Vakya tie-breaker: Pick Day 1
    return { chosenDay: 1, vyaptiDay1: v1, vyaptiDay2: v2, reason: `Both days have Kala Vyapti; resolved to Day 1 via Yugma Vakya / Purva precedence` };
  }

  return { chosenDay: 1, vyaptiDay1: v1, vyaptiDay2: v2, reason: `Defaulted to Day 1` };
}

/**
 * Vaishnava vs Smarta Ekadashi Evaluator:
 * In Vaishnava Dharmashastra (Hari Bhakti Vilasa, Padma Purana):
 * - If Dashami (Tithi 10 in Shukla, Tithi 25 in Krishna) touches the Arunodaya period (pre-dawn, approx. 96m before sunrise)
 *   of the Ekadashi day, the Ekadashi is termed "Dashami-Viddha" (contaminated by Dashami).
 * - A Dashami-Viddha Ekadashi is strictly avoided by Vaishnavas; the Vrat is observed on the following day (Dwadashi),
 *   termed "Maha-Dwadashi" or "Vaishnava Ekadashi".
 * - Smartas observe Shuddha Ekadashi on the sunrise day unless Dashami extends past Arunodaya.
 */
export function evaluateEkadashi(
  date: Date,
  location: LocationCoordinates,
  sampradaya: Sampradaya = 'smarta'
): {
  isEkadashiDay: boolean;
  isDashamiViddha: boolean;
  isVaishnavaPushed: boolean;
  activeTithiAtSunrise: number;
  reason: string;
} {
  const kalas = calculateDailyKalas(date, location);
  const tzName = location.ianaTimezone || 'Asia/Kolkata';
  const tzHours = resolveTimezoneOffset(date, location);
  const civil = getCivilDateInTimezone(date, tzName, tzHours);
  const sunriseTithi = getTithiAtTimestamp(kalas.sunrise);

  // Target Ekadashi indices: Shukla Ekadashi = 11, Krishna Ekadashi = 26
  const isCandidateToday = sunriseTithi === 11 || sunriseTithi === 26;

  // Check if yesterday was Dashami-Viddha pushed to today (Dwadashi)
  const prevDate = getCanonicalNoonTimestamp(addCivilDays(civil, -1), tzName, tzHours);
  const prevKalas = calculateDailyKalas(prevDate, location);
  const prevSunriseTithi = getTithiAtTimestamp(prevKalas.sunrise);

  // Check Dashami in yesterday's Arunodaya (to detect if yesterday was abandoned per Nirnayasindhu)
  const prevArunodayaStart = getTithiAtTimestamp(prevKalas.arunodaya.start);
  const prevArunodayaEnd = getTithiAtTimestamp(prevKalas.arunodaya.end);
  const prevTouchedDashami = 
    (prevSunriseTithi === 11 && (prevArunodayaStart === 10 || prevArunodayaEnd === 10)) ||
    (prevSunriseTithi === 26 && (prevArunodayaStart === 25 || prevArunodayaEnd === 25));

  // Check Dashami in today's Arunodaya
  const arunodayaTithiStart = getTithiAtTimestamp(kalas.arunodaya.start);
  const arunodayaTithiEnd = getTithiAtTimestamp(kalas.arunodaya.end);
  const touchesDashamiToday = 
    (isCandidateToday && sunriseTithi === 11 && (arunodayaTithiStart === 10 || arunodayaTithiEnd === 10)) ||
    (isCandidateToday && sunriseTithi === 26 && (arunodayaTithiStart === 25 || arunodayaTithiEnd === 25));

  if (isCandidateToday) {
    // Check if tomorrow is also Ekadashi at sunrise (Vriddhi Ekadashi)
    const nextDate = getCanonicalNoonTimestamp(addCivilDays(civil, 1), tzName, tzHours);
    const nextKalas = calculateDailyKalas(nextDate, location);
    const nextSunriseTithi = getTithiAtTimestamp(nextKalas.sunrise);
    const isNextAlsoEkadashi = nextSunriseTithi === 11 || nextSunriseTithi === 26;

    // Check if yesterday was also Ekadashi at sunrise
    const isPrevAlsoEkadashi = prevSunriseTithi === 11 || prevSunriseTithi === 26;

    if (touchesDashamiToday) {
      // If tomorrow is ALSO Ekadashi at sunrise (Shuddha Ekadashi), then per Nirnayasindhu:
      // "शुद्धाधिक्ये तु पूर्वविद्धायास्त्याग एव" - The preceding Dashami-viddha day is completely abandoned by both Smartas and Vaishnavas!
      if (isNextAlsoEkadashi) {
        return {
          isEkadashiDay: false,
          isDashamiViddha: true,
          isVaishnavaPushed: true,
          activeTithiAtSunrise: sunriseTithi,
          reason: 'Dashami touches Arunodaya (Dashami-Viddha) and tomorrow has Shuddha Ekadashi; today is abandoned per Nirnayasindhu.'
        };
      }

      if (sampradaya === 'vaishnava') {
        return {
          isEkadashiDay: false,
          isDashamiViddha: true,
          isVaishnavaPushed: true,
          activeTithiAtSunrise: sunriseTithi,
          reason: 'Dashami touches Arunodaya (Dashami-Viddha); Vrat deferred to Dwadashi for Vaishnavas.'
        };
      } else {
        return {
          isEkadashiDay: true,
          isDashamiViddha: true,
          isVaishnavaPushed: false,
          activeTithiAtSunrise: sunriseTithi,
          reason: 'Dashami touches Arunodaya (Dashami-Viddha); observed today per Smarta tradition as tomorrow has no Ekadashi.'
        };
      }
    }

    // Two-day Ekadashi at Sunrise (Vriddhi Ekadashi):
    // If yesterday was also Ekadashi:
    // If yesterday was Dashami-Viddha and today is Shuddha, yesterday was abandoned per Nirnayasindhu:
    // "शुद्धाधिक्ये तु पूर्वविद्धायास्त्याग एव" -> Today is the pure Shuddha fasting day for BOTH Smartas and Vaishnavas!
    if (isPrevAlsoEkadashi) {
      if (prevTouchedDashami) {
        return {
          isEkadashiDay: true,
          isDashamiViddha: false,
          isVaishnavaPushed: false,
          activeTithiAtSunrise: sunriseTithi,
          reason: 'Preceding day was Dashami-Viddha and abandoned per Nirnayasindhu; Shuddha Ekadashi fast is observed today.'
        };
      }

      if (sampradaya === 'smarta') {
        return {
          isEkadashiDay: false,
          isDashamiViddha: false,
          isVaishnavaPushed: false,
          activeTithiAtSunrise: sunriseTithi,
          reason: 'Second day of Vriddhi Ekadashi; Smarta fast was observed on Day 1 (today is Parana).'
        };
      } else {
        return {
          isEkadashiDay: true,
          isDashamiViddha: false,
          isVaishnavaPushed: true,
          activeTithiAtSunrise: sunriseTithi,
          reason: 'Second day of Vriddhi Ekadashi; Vaishnavas observe fast today on Day 2.'
        };
      }
    }

    // If today is Day 1 of Vriddhi Ekadashi and tomorrow is also Ekadashi:
    // Smarta observes today (Day 1); Vaishnava observes tomorrow (Day 2).
    if (isNextAlsoEkadashi) {
      if (sampradaya === 'vaishnava') {
        return {
          isEkadashiDay: false,
          isDashamiViddha: false,
          isVaishnavaPushed: true,
          activeTithiAtSunrise: sunriseTithi,
          reason: 'First day of Vriddhi Ekadashi; Vaishnavas observe fast on Day 2.'
        };
      } else {
        return {
          isEkadashiDay: true,
          isDashamiViddha: false,
          isVaishnavaPushed: false,
          activeTithiAtSunrise: sunriseTithi,
          reason: 'First day of Vriddhi Ekadashi; Smartas observe fast today on Day 1.'
        };
      }
    }

    return {
      isEkadashiDay: true,
      isDashamiViddha: false,
      isVaishnavaPushed: false,
      activeTithiAtSunrise: sunriseTithi,
      reason: 'Shuddha Ekadashi free from Dashami contamination.'
    };
  }

  // If today is Dwadashi (12 or 27) and yesterday was Dashami-Viddha, Vaishnavas fast today
  if (sunriseTithi === 12 || sunriseTithi === 27) {
    const prevArunodayaStart = getTithiAtTimestamp(prevKalas.arunodaya.start);
    const prevArunodayaEnd = getTithiAtTimestamp(prevKalas.arunodaya.end);
    const prevTouchedDashami =
      (prevSunriseTithi === 11 && (prevArunodayaStart === 10 || prevArunodayaEnd === 10)) ||
      (prevSunriseTithi === 26 && (prevArunodayaStart === 25 || prevArunodayaEnd === 25));

    if (prevTouchedDashami && sampradaya === 'vaishnava') {
      return {
        isEkadashiDay: true,
        isDashamiViddha: true,
        isVaishnavaPushed: true,
        activeTithiAtSunrise: sunriseTithi,
        reason: 'Vaishnava Ekadashi observed on Dwadashi due to previous day Dashami-Viddha.'
      };
    }
  }

  return {
    isEkadashiDay: false,
    isDashamiViddha: false,
    isVaishnavaPushed: false,
    activeTithiAtSunrise: sunriseTithi,
    reason: 'Not an Ekadashi fasting day.'
  };
}

/**
 * Principal Festival Determination Engine per Dharmashastra Kala Vyapti Rules.
 * 
 * Determines the canonical festival or Vrat for any given date by:
 * 1. Evaluating Solar Mahaparvas (e.g. Makar Sankranti ingress)
 * 2. Evaluating Kala Vyapti for major festivals (Janmashtami in Nishita, Diwali in Pradosha, Ram Navami in Madhyahna, etc.)
 * 3. Handling Tithi anomalies (Kshaya / Vriddhi) & two-day ties via Yugma Vakya
 * 4. Resolving Smarta vs. Vaishnava Ekadashis (Dashami-Viddha Arunodaya rules)
 * 5. Pradosha Vrat (Trayodashi in Pradosha Kala)
 * 6. Canonical Purnima / Amavasya / Chaturthi Vrats
 */
export function determineFestivalForDate(
  targetDate: Date,
  location: LocationCoordinates,
  options?: DharmashastraEngineOptions,
  festivalsList: VedicFestivalDefinitionRef[] = []
): ActiveFestivalResult {
  const coords = getAstrometricCoordinatesForDate(targetDate, location);
  const kalas = calculateDailyKalas(targetDate, location);
  const { udayaTithiIndex, amantaMonthIndex, purnimantaMonthIndex, suryaRashiIndex, isAdhika, dayOfWeek } = coords;

  const tzName = location.ianaTimezone || 'Asia/Kolkata';
  const tzHours = resolveTimezoneOffset(targetDate, location);
  const civil = getCivilDateInTimezone(targetDate, tzName, tzHours);

  // 1. Solar Festivals Check (e.g. Makar Sankranti)
  const prevDate = getCanonicalNoonTimestamp(addCivilDays(civil, -1), tzName, tzHours);
  const prevTz = resolveTimezoneOffset(prevDate, location);
  const prevSun = calculateSunTimes(prevDate, location.latitude, location.longitude, prevTz, location.elevation ?? 0, tzName);
  const prevSunriseJd = getJulianDay(prevSun.sunriseDate);
  const prevSunSidereal = normalizeDeg(getSunLongitude(prevSunriseJd) - getLahiriAyanamsha(prevSunriseJd));

  // Makar Sankranti occurs when the sidereal Sun crosses into Makara (Rashi 9, >= 270.0°)
  const isMakarIngressToday = civil.month === 1 && (prevSunSidereal < 270.0 && coords.sunSiderealDeg >= 270.0);
  if (suryaRashiIndex === 9 && isMakarIngressToday) {
    const solFest = festivalsList.find(f => f.isSolar && f.solarRashiIndex === 9);
    if (solFest) {
      return {
        name: solFest.name,
        shortName: solFest.shortName,
        hindiName: solFest.hindiName,
        description: solFest.description,
        icon: solFest.icon,
        category: solFest.category,
        isMajor: true,
        badge: 'Solar Mahaparva',
        briefRule: solFest.briefRule,
        shastraReferences: solFest.shastraReferences
      };
    }
  }

  interface CandidateMatch {
    name: string;
    shortName: string;
    hindiName: string;
    description: string;
    icon: string;
    category: string;
    isMajor: boolean;
    priority: number;
    badge?: string;
    briefRule?: {
      hindi: string;
      english: string;
    };
    shastraReferences?: string[];
  }

  const candidates: CandidateMatch[] = [];

  // Evaluate Ekadashi early so festival matching strictly respects Ekadashi determinations
  const ekadashiEval = evaluateEkadashi(targetDate, location, options?.sampradaya || 'smarta');

  // 2. Major Festivals Match via Kala Vyapti
  for (const fest of festivalsList) {
    if (fest.isSolar) continue;

    // Per Nirnayasindhu: Annual festivals, Jayantis, and Naimittika rites are prohibited in Adhika Masa;
    // they must be celebrated only in Nija Masa.
    if (coords.isAdhika) continue;

    // Ekadashi festivals (or Gita Jayanti tied to Mokshada Ekadashi) must strictly adhere to evaluateEkadashi
    if (fest.category === 'Ekadashi' || fest.id === 'gita-jayanti') {
      if (!ekadashiEval.isEkadashiDay) continue;
    }

    // Month Check
    let monthMatches = false;
    if (fest.amantaMonthIndex !== undefined) {
      const am = Array.isArray(fest.amantaMonthIndex) ? fest.amantaMonthIndex : [fest.amantaMonthIndex];
      if (am.includes(amantaMonthIndex)) monthMatches = true;
    }
    if (fest.purnimantaMonthIndex !== undefined) {
      const pm = Array.isArray(fest.purnimantaMonthIndex) ? fest.purnimantaMonthIndex : [fest.purnimantaMonthIndex];
      if (pm.includes(purnimantaMonthIndex)) monthMatches = true;
    }
    if (!monthMatches) continue;

    const targetTithis = Array.isArray(fest.tithiIndex)
      ? fest.tithiIndex
      : (fest.tithiIndex !== undefined ? [fest.tithiIndex] : []);

    if (targetTithis.length === 0) continue;

    // Canonical Handler: Raksha Bandhan (Nirnayasindhu Bhadra & Udaya Purnima precedence)
    if (fest.id === 'raksha-bandhan') {
      const nextDate = getCanonicalNoonTimestamp(addCivilDays(civil, 1), tzName, tzHours);
      const nextCoords = getAstrometricCoordinatesForDate(nextDate, location);
      
      // If tomorrow has Udaya Purnima, Nirnayasindhu mandates observing Raksha Bandhan tomorrow (Day 2)
      // to avoid Bhadra and adhere to pure Udaya-Vyapini Purnima.
      if (nextCoords.udayaTithiIndex === 15) {
        continue;
      }

      if (udayaTithiIndex === 15 || calculateKalaVyapti(15, getKalaSpan(kalas, 'Aparahna')).overlaps) {
        candidates.push({
          name: fest.name,
          shortName: fest.shortName,
          hindiName: fest.hindiName,
          description: fest.description,
          icon: fest.icon,
          category: fest.category,
          isMajor: fest.isMajor,
          priority: fest.priority,
          badge: 'Major Festival',
          briefRule: fest.briefRule,
          shastraReferences: fest.shastraReferences
        });
        continue;
      }
    }

    // Canonical Handler: Rangwali Holi / Dhulandi (Bhavishya Purana: celebrated on morning after Holika Dahan)
    if (fest.id === 'holi') {
      const prevDate = getCanonicalNoonTimestamp(addCivilDays(civil, -1), tzName, tzHours);
      const prevKalas = calculateDailyKalas(prevDate, location);
      const prevPradoshaPurnima = calculateKalaVyapti(15, prevKalas.pradosha).overlaps;
      const prevCoords = getAstrometricCoordinatesForDate(prevDate, location);
      const wasYesterdayHolikaDahan = prevPradoshaPurnima && (prevCoords.amantaMonthIndex === 11 || prevCoords.purnimantaMonthIndex === 11);

      if (wasYesterdayHolikaDahan) {
        candidates.push({
          name: fest.name,
          shortName: fest.shortName,
          hindiName: fest.hindiName,
          description: fest.description,
          icon: fest.icon,
          category: fest.category,
          isMajor: fest.isMajor,
          priority: fest.priority,
          badge: 'Major Festival',
          briefRule: fest.briefRule,
          shastraReferences: fest.shastraReferences
        });
      }
      continue;
    }

    // Canonical Handler: Karwa Chauth (Dharmasindhu Chandrodaya / Moonrise Vyapti)
    if (fest.id === 'karwa-chauth') {
      const tz = resolveTimezoneOffset(targetDate, location);
      const moonTimes = calculateMoonTimes(targetDate, location.latitude, location.longitude, tz, tzName);
      const moonriseTithi = moonTimes.moonriseDate ? getTithiAtTimestamp(moonTimes.moonriseDate) : null;

      let isKarwaToday = moonriseTithi === 19;
      // If at Moonrise today it was not Chaturthi (starts after Moonrise), then observe on Day 2 (Udaya Chaturthi):
      if (!isKarwaToday && udayaTithiIndex === 19) {
        const prevDate = getCanonicalNoonTimestamp(addCivilDays(civil, -1), tzName, tz);
        const prevMoonTimes = calculateMoonTimes(prevDate, location.latitude, location.longitude, tz, tzName);
        const prevMoonriseTithi = prevMoonTimes.moonriseDate ? getTithiAtTimestamp(prevMoonTimes.moonriseDate) : null;
        if (prevMoonriseTithi !== 19) {
          isKarwaToday = true;
        }
      }

      if (isKarwaToday) {
        candidates.push({
          name: fest.name,
          shortName: fest.shortName,
          hindiName: fest.hindiName,
          description: fest.description,
          icon: fest.icon,
          category: fest.category,
          isMajor: fest.isMajor,
          priority: fest.priority,
          badge: 'Major Festival',
          briefRule: fest.briefRule,
          shastraReferences: fest.shastraReferences
        });
        continue;
      }
    }

    // Kala Vyapti Evaluation
    if (fest.kalaRequirement && fest.kalaRequirement !== 'Udaya') {
      const reqKala = getKalaSpan(kalas, fest.kalaRequirement);
      let matchedTithi: number | null = null;
      let matchedVyapti: KalaVyaptiResult | null = null;

      for (const t of targetTithis) {
        const v = calculateKalaVyapti(t, reqKala);
        if (v.overlaps) {
          matchedTithi = t;
          matchedVyapti = v;
          break;
        }
      }

      if (matchedTithi !== null && matchedVyapti) {
        let isSelectedDay = true;

        // Two-Day Tie Breaking via Yugma Vakya:
        // Check if next day also overlaps with required Kala
        const nextDate = getCanonicalNoonTimestamp(addCivilDays(civil, 1), tzName, tzHours);
        const nextKalas = calculateDailyKalas(nextDate, location);
        const nextKalaSpan = getKalaSpan(nextKalas, fest.kalaRequirement);
        const nextVyapti = calculateKalaVyapti(matchedTithi, nextKalaSpan);

        if (nextVyapti.overlaps) {
          const res = resolveFestivalDay(reqKala, nextKalaSpan, matchedTithi);
          if (res.chosenDay === 2) {
            isSelectedDay = false; // Next day has superior Kala Vyapti
          }
        } else {
          // Check if previous day overlapped
          const prevDate = getCanonicalNoonTimestamp(addCivilDays(civil, -1), tzName, tzHours);
          const prevKalas = calculateDailyKalas(prevDate, location);
          const prevKalaSpan = getKalaSpan(prevKalas, fest.kalaRequirement);
          const prevVyapti = calculateKalaVyapti(matchedTithi, prevKalaSpan);

          if (prevVyapti.overlaps) {
            const res = resolveFestivalDay(prevKalaSpan, reqKala, matchedTithi);
            if (res.chosenDay === 1) {
              isSelectedDay = false; // Previous day had superior Kala Vyapti
            }
          }
        }

        if (isSelectedDay) {
          candidates.push({
            name: fest.name,
            shortName: fest.shortName,
            hindiName: fest.hindiName,
            description: fest.description,
            icon: fest.icon,
            category: fest.category,
            isMajor: fest.isMajor,
            priority: fest.priority,
            badge: 'Major Festival',
            briefRule: fest.briefRule,
            shastraReferences: fest.shastraReferences
          });
        }
      }
    } else {
      // Udaya Tithi fallback for non-Kala festivals
      if (targetTithis.includes(udayaTithiIndex)) {
        candidates.push({
          name: fest.name,
          shortName: fest.shortName,
          hindiName: fest.hindiName,
          description: fest.description,
          icon: fest.icon,
          category: fest.category,
          isMajor: fest.isMajor,
          priority: fest.priority,
          badge: 'Major Festival',
          briefRule: fest.briefRule,
          shastraReferences: fest.shastraReferences
        });
      }
    }
  }

  // 3. Ekadashi Evaluation (Smarta vs Vaishnava configurable with Dashami-Viddha check)
  if (ekadashiEval.isEkadashiDay && !candidates.some(c => c.category === 'Ekadashi')) {
    const isShukla = udayaTithiIndex === 11 || (ekadashiEval.isVaishnavaPushed && udayaTithiIndex === 12);
    const targetMonthIdx = isShukla ? amantaMonthIndex : purnimantaMonthIndex;
    const monthData = EKADASHI_DATABASE[targetMonthIdx] || EKADASHI_DATABASE[0];
    const ekadashi = isShukla ? monthData.shukla : monthData.krishna;
    const ekadashiTitle = isAdhika
      ? (isShukla ? 'Padmini Ekadashi Vrat (पद्मिनी एकादशी)' : 'Parama Ekadashi Vrat (परमा एकादशी)')
      : `${ekadashi.name} (${ekadashi.hindiName})`;

    const badge = ekadashiEval.isVaishnavaPushed
      ? 'Vaishnava Ekadashi'
      : (ekadashiEval.isDashamiViddha ? 'Smarta Ekadashi' : 'Shuddha Ekadashi');

    const hindiRule = ekadashiEval.isVaishnavaPushed
      ? 'हरिभक्तिविलास: पूर्व दिन अरुणोदय काल में दशमी स्पर्श होने से दशमी-विद्धा एकादशी त्याज्य है; द्वादशी को महाद्वादशी व्रत का पालन करें।'
      : (ekadashiEval.isDashamiViddha
          ? 'निर्णयसिन्धु: अरुणोदय काल में दशमी का किञ्चित् स्पर्श होने पर भी स्मार्त परम्परा में औदयिक एकादशी के दिन ही व्रत मान्य है।'
          : 'निर्णयसिन्धु: दशमी-विद्धा एकादशी त्याज्य है; केवल शुद्ध सूर्योदय-व्यापिनी एकादशी ही उपवास हेतु ग्राह्य है तथा द्वादशी में पारणा करें।');

    const englishRule = ekadashiEval.isVaishnavaPushed
      ? 'Hari Bhakti Vilasa: Ekadashi touched by Dashami in Arunodaya is avoided by Vaishnavas; observed on Dwadashi.'
      : (ekadashiEval.isDashamiViddha
          ? 'Nirnayasindhu: Observed today under Smarta rules despite Dashami touch in pre-dawn Arunodaya.'
          : 'Nirnayasindhu: Only pure Sunrise-prevalent (Udaya-Vyapini) Ekadashi free from Dashami contamination is valid for fasting.');

    candidates.push({
      name: ekadashiTitle,
      shortName: isAdhika ? (isShukla ? 'Padmini Ekadashi' : 'Parama Ekadashi') : ekadashi.name,
      hindiName: isAdhika ? (isShukla ? 'पद्मिनी एकादशी' : 'परमा एकादशी') : ekadashi.hindiName,
      description: isAdhika ? 'Sacred Purushottama Adhika Masa Ekadashi' : ekadashi.description,
      icon: '🪷',
      category: 'Ekadashi',
      isMajor: true,
      priority: 92,
      badge,
      briefRule: {
        hindi: hindiRule,
        english: englishRule
      },
      shastraReferences: ['Padma Purana', 'Nirnayasindhu', 'Hari Bhakti Vilasa']
    });
  }

  // 4. Pradosha Vrat Detection (Shukla Trayodashi = 13, Krishna Trayodashi = 28 during Pradosha Kala)
  const pradoshaVyapti13 = calculateKalaVyapti(13, kalas.pradosha);
  const pradoshaVyapti28 = calculateKalaVyapti(28, kalas.pradosha);
  const isPradoshaActive = pradoshaVyapti13.overlaps || pradoshaVyapti28.overlaps || udayaTithiIndex === 13 || udayaTithiIndex === 28;

  if (isPradoshaActive && (udayaTithiIndex === 13 || udayaTithiIndex === 28 || pradoshaVyapti13.overlaps || pradoshaVyapti28.overlaps)) {
    const isShukla = pradoshaVyapti13.overlaps || udayaTithiIndex === 13;
    const weekdayNames = ['Ravi', 'Som', 'Bhauma', 'Budha', 'Guru', 'Shukra', 'Shani'];
    const weekdayHindi = ['रवि', 'सोम', 'भौम', 'बुध', 'गुरु', 'शुक्र', 'शनि'];
    const prefix = weekdayNames[dayOfWeek] || '';
    const prefixH = weekdayHindi[dayOfWeek] || '';
    const pradoshName = `${prefix} Pradosh Vrat (${prefixH} प्रदोष व्रत)`;

    candidates.push({
      name: pradoshName,
      shortName: `${prefix} Pradosh`,
      hindiName: `${prefixH} प्रदोष व्रत`,
      description: `${isShukla ? 'Shukla' : 'Krishna'} Paksha twilight worship of Lord Shiva & Parvati`,
      icon: '🔱',
      category: 'Pradosh',
      isMajor: false,
      priority: 75,
      badge: 'Pradosh Vrat',
      briefRule: {
        hindi: 'धर्मसिन्धु: त्रयोदशी तिथि यदि सूर्यास्त के समय (प्रदोष काल) में विद्यमान हो तो वह प्रदोष व्रत हेतु सर्वश्रेष्ठ है।',
        english: 'Dharmasindhu: Pradosha Vrata is determined strictly by the presence of Trayodashi Tithi during sunset twilight.'
      },
      shastraReferences: ['Dharmasindhu', 'Skanda Purana']
    });
  }

  // 5. Purnima (15) & Amavasya (30)
  if (udayaTithiIndex === 15) {
    const monthName = HINDU_MONTHS[amantaMonthIndex].split(' ')[0];
    candidates.push({
      name: `${monthName} Purnima (पूर्णिमा व्रत)`,
      shortName: `${monthName} Purnima`,
      hindiName: `${monthName} पूर्णिमा`,
      description: 'Shri Satyanarayan Puja, sacred lunar snana & charity',
      icon: '🌕',
      category: 'Purnima',
      isMajor: false,
      priority: 70,
      badge: 'Purnima Snana',
      briefRule: {
        hindi: 'निर्णयसिन्धु: पूर्णिमा के दिन प्रातः तीर्थ स्नान, सत्यनारायण कथा एवं चन्द्रमा को अर्घ्य देने से समस्त पाप नष्ट होते हैं।',
        english: 'Nirnayasindhu: Holy morning river bath and Satyanarayan Puja on Purnima brings divine blessings and peace.'
      },
      shastraReferences: ['Nirnayasindhu', 'Skanda Purana']
    });
  }

  if (udayaTithiIndex === 30) {
    const monthName = HINDU_MONTHS[amantaMonthIndex].split(' ')[0];
    const isSomvati = dayOfWeek === 1;
    const title = isSomvati
      ? 'Somvati Amavasya (सोमवती अमावस्या)'
      : `${monthName} Amavasya (दर्श अमावस्या)`;

    candidates.push({
      name: title,
      shortName: isSomvati ? 'Somvati Amavasya' : `${monthName} Amavasya`,
      hindiName: isSomvati ? 'सोमवती अमावस्या' : `${monthName} अमावस्या`,
      description: isSomvati
        ? 'Supreme Monday New Moon, Ashwattha (Peepal) Pradakshina & Pitri Tarpana'
        : 'Pitri Tarpana, ancestral peace, charity & meditation',
      icon: '🌑',
      category: 'Amavasya',
      isMajor: isSomvati,
      priority: isSomvati ? 80 : 65,
      badge: isSomvati ? 'Somvati Mahaparva' : 'Pitri Tarpana',
      briefRule: {
        hindi: 'धर्मसिन्धु: अमावस्या के दिन पितरों के निमित्त तर्पण, श्राद्ध एवं दान करने से पितृदोष की शान्ति होती है।',
        english: 'Dharmasindhu: Offering water tarpana and charity to ancestors on Amavasya pleases the Pitris and removes hurdles.'
      },
      shastraReferences: ['Dharmasindhu', 'Garuda Purana']
    });
  }

  // 6. Vinayaka Chaturthi (4) & Sankashti Chaturthi (19)
  if (udayaTithiIndex === 4) {
    candidates.push({
      name: 'Vinayaka Chaturthi (विनायक चतुर्थी)',
      shortName: 'Vinayaka Chaturthi',
      hindiName: 'विनायक चतुर्थी',
      description: 'Lord Ganesha sacred fast, modak arpan & midday puja',
      icon: '🌺',
      category: 'Vrat',
      isMajor: false,
      priority: 60,
      badge: 'Ganesh Vrat',
      briefRule: {
        hindi: 'गणेश पुराण: शुक्ल पक्ष की चतुर्थी को मध्याह्न में भगवान विनायक की आराधना से समस्त कार्य निर्विघ्न सिद्ध होते हैं।',
        english: 'Ganesha Purana: Midday worship of Lord Vinayaka on Shukla Chaturthi removes obstacles from all undertakings.'
      },
      shastraReferences: ['Ganesha Purana', 'Dharmasindhu']
    });
  }

  if (udayaTithiIndex === 19) {
    const hasMajorChaturthi = candidates.some(c => c.shortName === 'Karwa Chauth' || c.shortName === 'Ganesh Chaturthi');
    if (!hasMajorChaturthi) {
      candidates.push({
        name: 'Sankashti Chaturthi (संकष्टी चतुर्थी)',
        shortName: 'Sankashti Chaturthi',
        hindiName: 'संकष्टी चतुर्थी',
        description: 'Moonrise Ganesha arghya & crisis alleviation vow',
        icon: '🌙',
        category: 'Vrat',
        isMajor: false,
        priority: 60,
        badge: 'Ganesh Vrat',
        briefRule: {
          hindi: 'भविष्य पुराण: कृष्ण पक्ष की चतुर्थी को दिनभर उपवास रहकर चन्द्रोदय के समय चन्द्रमा व श्रीगणेश को अर्घ्य देकर पारण करें।',
          english: 'Bhavishya Purana: Fasting until moonrise and offering arghya to Chandra and Ganesha dispels severe distress.'
        },
        shastraReferences: ['Bhavishya Purana', 'Vratraj']
      });
    }
  }

  // 7. Ashtami Vrats (Shukla Ashtami = 8, Krishna Ashtami = 23)
  if (udayaTithiIndex === 8) {
    const hasMajorAshtami = candidates.some(c => c.isMajor || c.name.includes('Ashtami'));
    if (!hasMajorAshtami) {
      if (dayOfWeek === 3) { // Wednesday = Budhashtami
        candidates.push({
          name: 'Budhashtami Vrat (बुधाष्टमी व्रत)',
          shortName: 'Budhashtami',
          hindiName: 'बुधाष्टमी व्रत',
          description: 'Auspicious Shukla Ashtami on Wednesday, eradicating sins across lifetimes',
          icon: '🔱',
          category: 'Ashtami',
          isMajor: true,
          priority: 76,
          badge: 'Budhashtami Mahavrat',
          briefRule: {
            hindi: 'भविष्य पुराण: बुधवार को पड़ने वाली शुक्ल पक्ष की अष्टमी ‘बुधाष्टमी’ कहलाती है; इस दिन शिव-पार्वती पूजन व उपवास कोटि पापों का क्षय करता है।',
            english: 'Bhavishya Purana: Shukla Ashtami falling on Wednesday is sacred Budhashtami; observing this fast cleanses severe karmic transgressions.'
          },
          shastraReferences: ['Bhavishya Purana', 'Dharmasindhu', 'Vratraj']
        });
      } else {
        candidates.push({
          name: 'Masik Durgashtami (मासिक दुर्गाष्टमी)',
          shortName: 'Masik Durgashtami',
          hindiName: 'मासिक दुर्गाष्टमी',
          description: 'Monthly sacred fast of Maa Durga, Ashta Matrikas & obstacle elimination',
          icon: '🔱',
          category: 'Ashtami',
          isMajor: false,
          priority: 72,
          badge: 'Durga Ashtami Vrat',
          briefRule: {
            hindi: 'देवी पुराण: प्रत्येक माह की शुक्ल अष्टमी को भगवती दुर्गा के निमित्त उपवास व मन्त्र जप करने से शत्रुबाधा व विपत्तियों का नाश होता है।',
            english: 'Devi Purana: Monthly fast on Shukla Ashtami dedicated to Maa Durga protects from afflictions and bestows divine courage.'
          },
          shastraReferences: ['Devi Purana', 'Dharmasindhu', 'Vratraj']
        });
      }
    }
  }

  if (udayaTithiIndex === 23) {
    const hasMajorKalashtami = candidates.some(c => c.isMajor || c.name.includes('Janmashtami') || c.name.includes('Ashtami'));
    if (!hasMajorKalashtami) {
      candidates.push({
        name: 'Masik Kalashtami (मासिक कालाष्टमी)',
        shortName: 'Masik Kalashtami',
        hindiName: 'मासिक कालाष्टमी (भैरवाष्टमी)',
        description: 'Monthly sacred fast of Lord Kalabhairav, fear dispelling & obstacle removal',
        icon: '🔱',
        category: 'Ashtami',
        isMajor: false,
        priority: 72,
        badge: 'Bhairav Kalashtami',
        briefRule: {
          hindi: 'रुद्रयामल तन्त्र: प्रत्येक माह की कृष्ण अष्टमी को कालभैरव के निमित्त उपवास व दीपदान करने से समस्त भय, ग्रहपीड़ा एवं अकाल मृत्यु का निवारण होता है।',
          english: 'Rudra Yamala: Monthly fast on Krishna Ashtami dedicated to Lord Kalabhairav dispels phobias, negative energies, and untimely hardships.'
        },
        shastraReferences: ['Rudra Yamala', 'Dharmasindhu', 'Skanda Purana']
      });
    }
  }

  // 8. Masik Shivaratri (Krishna Chaturdashi = 29)
  if (udayaTithiIndex === 29) {
    const hasMajorShivaratri = candidates.some(c => c.shortName === 'Maha Shivaratri' || c.shortName === 'Chhoti Diwali');
    if (!hasMajorShivaratri) {
      candidates.push({
        name: 'Masik Shivaratri (मासिक शिवरात्रि)',
        shortName: 'Masik Shivaratri',
        hindiName: 'मासिक शिवरात्रि व्रत',
        description: 'Monthly sacred vigil & fast of Lord Shiva for peace, health & liberation',
        icon: '🔱',
        category: 'Vrat',
        isMajor: false,
        priority: 76,
        badge: 'Shiva Vrat',
        briefRule: {
          hindi: 'शिव पुराण: प्रत्येक माह के कृष्ण पक्ष की चतुर्दशी (निशीथ व्यापिनी) को मासिक शिवरात्रि का व्रत रखने से जीवन के समस्त पापों का संहार होता है।',
          english: 'Shiva Purana: Monthly Shivaratri observed on Nishita-prevalent Krishna Chaturdashi brings profound inner peace and destroys accumulated karmas.'
        },
        shastraReferences: ['Shiva Purana', 'Nirnayasindhu', 'Dharmasindhu']
      });
    }
  }

  // 9. Skanda Sashti (Shukla Shashthi = 6)
  if (udayaTithiIndex === 6) {
    const hasMajorSashti = candidates.some(c => c.shortName === 'Chhath Puja');
    if (!hasMajorSashti) {
      candidates.push({
        name: 'Skanda Sashti (स्कन्द षष्ठी)',
        shortName: 'Skanda Sashti',
        hindiName: 'मासिक स्कन्द षष्ठी (कार्तिकेय पूजन)',
        description: 'Monthly worship of Lord Kartikeya (Murugan) for victory, health & valor',
        icon: '🦚',
        category: 'Vrat',
        isMajor: false,
        priority: 65,
        badge: 'Skanda Vrat',
        briefRule: {
          hindi: 'स्कन्द पुराण: शुक्ल षष्ठी को भगवान कार्तिकेय की उपासना से पराक्रम, संतान सुख एवं रोग-शोक से मुक्ति प्राप्त होती है।',
          english: 'Skanda Purana: Worshipping Lord Skanda on Shukla Shashthi grants valor, progeny welfare, and protection from illnesses.'
        },
        shastraReferences: ['Skanda Purana', 'Dharmasindhu']
      });
    }
  }

  // 10. Bhanu Saptami (Shukla Saptami = 7 on Sunday)
  if (udayaTithiIndex === 7 && dayOfWeek === 0) {
    candidates.push({
      name: 'Bhanu Saptami (भानु सप्तमी)',
      shortName: 'Bhanu Saptami',
      hindiName: 'भानु सप्तमी (सूर्य सप्तमी महापर्व)',
      description: 'Sacred Sunday Shukla Saptami, Surya Arghya & cure of chronic ailments',
      icon: '☀️',
      category: 'Major Festival',
      isMajor: true,
      priority: 82,
      badge: 'Surya Mahaparva',
      briefRule: {
        hindi: 'भविष्य पुराण: रविवार युक्त शुक्ल सप्तमी ‘भानु सप्तमी’ कहलाती है; इसमें सूर्य अर्घ्य व आदित्य हृदय स्तोत्र पाठ से असाध्य रोगों की निवृत्ति होती है।',
        english: 'Bhavishya Purana: Shukla Saptami falling on Sunday is Bhanu Saptami; offering arghya to Surya cures ailments and grants radiant health.'
      },
      shastraReferences: ['Bhavishya Purana', 'Dharmasindhu']
    });
  }

  // Return highest priority match
  if (candidates.length > 0) {
    candidates.sort((a, b) => b.priority - a.priority);
    const best = candidates[0];
    return {
      name: best.name,
      shortName: best.shortName,
      hindiName: best.hindiName,
      description: best.description,
      icon: best.icon,
      category: best.category,
      isMajor: best.isMajor,
      badge: best.badge,
      briefRule: best.briefRule,
      shastraReferences: best.shastraReferences
    };
  }

  // 7. Canonical Daily Tithi Observance (Muhurta Chintamani, Nirnayasindhu, Dharmasindhu)
  const tithiRule = CANONICAL_TITHI_RULES[udayaTithiIndex] || DEFAULT_TITHI_RULE;

  return {
    name: 'Nitya Panchang (नित्य पञ्चाङ्ग)',
    shortName: 'Nitya Panchang',
    hindiName: `नित्य पञ्चाङ्ग (${tithiRule.hindiName})`,
    description: `${tithiRule.observance} • Presided by ${tithiRule.presidingDeity}`,
    icon: '🕉️',
    category: 'Vrat',
    isMajor: false,
    badge: `${tithiRule.pureName} Observance`,
    briefRule: tithiRule.briefRule,
    shastraReferences: tithiRule.shastraReferences
  };
}

export interface CanonicalTithiRule {
  tithiIndex: number;
  pureName: string;
  hindiName: string;
  presidingDeity: string;
  observance: string;
  briefRule: {
    hindi: string;
    english: string;
  };
  shastraReferences: string[];
}

export const DEFAULT_TITHI_RULE: CanonicalTithiRule = {
  tithiIndex: 0,
  pureName: 'Udaya Tithi',
  hindiName: 'औदयिक तिथि',
  presidingDeity: 'Surya Narayana',
  observance: 'Daily Sandhya, Sankalpa & religious duty',
  briefRule: {
    hindi: 'सूर्यसिद्धान्त: सूर्योदय के समय उपस्थित औदयिक तिथि ही उस सम्पूर्ण दिवस के धार्मिक व नित्य कर्मों हेतु मान्य होती है।',
    english: 'Surya Siddhanta: The Udaya Tithi prevailing at local Sunrise governs all religious observances and civil duties.'
  },
  shastraReferences: ['Surya Siddhanta', 'Nirnayasindhu']
};

export const CANONICAL_TITHI_RULES: Record<number, CanonicalTithiRule> = {
  // Shukla Paksha (1 - 15)
  1: {
    tithiIndex: 1,
    pureName: 'Pratipada',
    hindiName: 'शुक्ल प्रतिपदा',
    presidingDeity: 'Agni (अग्निदेव)',
    observance: 'Homa, sacred beginnings & vital energy vows',
    briefRule: {
      hindi: 'मुहूर्तचिन्तामणि: प्रतिपदा के स्वामी अग्निदेव हैं; इस दिन हवन, नूतन आरम्भ व अग्नि पूजन से तेज और उत्साह की वृद्धि होती है।',
      english: 'Muhurta Chintamani: Pratipada is governed by Lord Agni; auspicious for Homa, beginning noble ventures, and vitality-enhancing vows.'
    },
    shastraReferences: ['Muhurta Chintamani', 'Nirnayasindhu']
  },
  2: {
    tithiIndex: 2,
    pureName: 'Dwitiya',
    hindiName: 'शुक्ल द्वितीया',
    presidingDeity: 'Lord Brahma & Ashwini Kumaras (ब्रह्मा व अश्विनीकुमार)',
    observance: 'Learning, foundations & harmonious relations',
    briefRule: {
      hindi: 'निर्णयसिन्धु: द्वितीया के अधिपति ब्रह्मा जी हैं; इस दिन विद्यारम्भ, शिलान्यास व सौहार्द सम्बन्धी शुभ कर्म विहित हैं।',
      english: 'Nirnayasindhu: Dwitiya is ruled by Lord Brahma; auspicious for commencing learning, foundations, and cultivating harmonious ties.'
    },
    shastraReferences: ['Nirnayasindhu', 'Dharmasindhu']
  },
  3: {
    tithiIndex: 3,
    pureName: 'Tritiya',
    hindiName: 'शुक्ल तृतीया',
    presidingDeity: 'Mata Gauri (माँ गौरी)',
    observance: 'Gauri Puja, soubhagya & marital harmony',
    briefRule: {
      hindi: 'धर्मसिन्धु: तृतीया की अधिष्ठात्री माता गौरी हैं; इस दिन गौरी पूजन, सौभाग्य संवर्धन एवं दाम्पत्य कल्याण हेतु व्रत उत्तम है।',
      english: 'Dharmasindhu: Tritiya is ruled by Mata Gauri; worshipping Gauri today brings marital bliss, beauty, and domestic harmony.'
    },
    shastraReferences: ['Dharmasindhu', 'Skanda Purana']
  },
  4: {
    tithiIndex: 4,
    pureName: 'Chaturthi',
    hindiName: 'विनायक चतुर्थी',
    presidingDeity: 'Lord Ganesha (विघ्नहर्ता श्रीगणेश)',
    observance: 'Vinayaka Chaturthi Vrat & obstacle removal',
    briefRule: {
      hindi: 'गणेश पुराण: शुक्ल चतुर्थी के स्वामी भगवान विनायक हैं; मध्याह्न में मोदक व दूर्वा से श्रीगणेश पूजन समस्त विघ्नों को हरता है।',
      english: 'Ganesha Purana: Governed by Lord Vinayaka; midday worship with Durva grass and Modaks dissolves obstacles in all ventures.'
    },
    shastraReferences: ['Ganesha Purana', 'Dharmasindhu']
  },
  5: {
    tithiIndex: 5,
    pureName: 'Panchami',
    hindiName: 'शुक्ल पञ्चमी',
    presidingDeity: 'Naga Devatas & Saraswati (नाग देव व सरस्वती)',
    observance: 'Wisdom acquisition, Saraswati Puja & protection',
    briefRule: {
      hindi: 'स्कन्द पुराण: पञ्चमी के अधिष्ठाता नाग देवता व देवी सरस्वती हैं; इस दिन विद्या अध्ययन, नाग पूजन व ज्ञान संवर्धन श्रेयस्कर है।',
      english: 'Skanda Purana: Ruled by the Nagas and Saraswati; auspicious for learning, intellect cultivation, and protection from afflictions.'
    },
    shastraReferences: ['Skanda Purana', 'Bhavishya Purana']
  },
  6: {
    tithiIndex: 6,
    pureName: 'Shashthi',
    hindiName: 'शुक्ल षष्ठी',
    presidingDeity: 'Lord Kartikeya (भगवान कार्तिकेय)',
    observance: 'Skanda worship, progeny health & valor',
    briefRule: {
      hindi: 'स्कन्द पुराण: षष्ठी के स्वामी भगवान कार्तिकेय हैं; संतान सुख, शौर्य, निरोगी काया एवं विजय प्राप्ति हेतु स्कन्द पूजन उत्तम है।',
      english: 'Skanda Purana: Ruled by Lord Skanda; worshipping Kartikeya brings valor, protection of progeny, and triumph over obstacles.'
    },
    shastraReferences: ['Skanda Purana', 'Dharmasindhu']
  },
  7: {
    tithiIndex: 7,
    pureName: 'Saptami',
    hindiName: 'शुक्ल सप्तमी',
    presidingDeity: 'Lord Surya (भगवान सूर्यनारायण)',
    observance: 'Surya Arghya, Aditya Hridayam & cure of ailments',
    briefRule: {
      hindi: 'भविष्य पुराण: सप्तमी के अधिष्ठाता भगवान सूर्य हैं; प्रातः तांबे के पात्र से सूर्य अर्घ्य व आदित्य हृदय स्तोत्र पाठ आरोग्यप्रद है।',
      english: 'Bhavishya Purana: Presided by Lord Surya; offering early morning Arghya and Aditya Hridaya recitation cures ailments and grants vigor.'
    },
    shastraReferences: ['Bhavishya Purana', 'Dharmasindhu']
  },
  8: {
    tithiIndex: 8,
    pureName: 'Ashtami',
    hindiName: 'मासिक दुर्गाष्टमी',
    presidingDeity: 'Maa Durga (भगवती दुर्गा)',
    observance: 'Durgashtami fast, Saptashati & Kanya Puja',
    briefRule: {
      hindi: 'देवी पुराण: शुक्ल अष्टमी भगवती दुर्गा को समर्पित है; इस दिन दुर्गा सप्तशती पाठ, मन्त्र जप एवं कन्या पूजन से संकटों का नाश होता है।',
      english: 'Devi Purana: Governed by Maa Durga; fast, recitation of Durga Saptashati, and Kanya Puja dispel deep-rooted adversities.'
    },
    shastraReferences: ['Devi Purana', 'Nirnayasindhu']
  },
  9: {
    tithiIndex: 9,
    pureName: 'Navami',
    hindiName: 'शुक्ल नवमी',
    presidingDeity: 'Maa Durga & Sri Rama (माँ दुर्गा व श्रीराम)',
    observance: 'Aparajita Puja, charity & sacred vows',
    briefRule: {
      hindi: 'निर्णयसिन्धु: नवमी की अधिष्ठात्री माता दुर्गा हैं; इस दिन अपराजिता पूजन, सत्संग व दान करने से मनोवांछित फल की सिद्धि होती है।',
      english: 'Nirnayasindhu: Presided by Maa Durga; Aparajita worship, noble charity, and holy recitations grant fulfillment of righteous desires.'
    },
    shastraReferences: ['Nirnayasindhu', 'Dharmasindhu']
  },
  10: {
    tithiIndex: 10,
    pureName: 'Dashami',
    hindiName: 'शुक्ल दशमी',
    presidingDeity: 'Dharmaraja Yama & Digpalas (धर्मराज यम व दिक्पाल)',
    observance: 'Dharmic rites, truthfulness & peace rituals',
    briefRule: {
      hindi: 'धर्मसिन्धु: दशमी के स्वामी धर्मराज यम व दिक्पाल हैं; इस दिन धर्म कार्यों का अनुष्ठान, विजय यात्रा व शांति अनुष्ठान शुभ होते हैं।',
      english: 'Dharmasindhu: Governed by Dharmaraja Yama and the 8 Guardian Deities; ideal for righteous deeds, peace rituals, and success.'
    },
    shastraReferences: ['Dharmasindhu', 'Muhurta Chintamani']
  },
  11: {
    tithiIndex: 11,
    pureName: 'Ekadashi',
    hindiName: 'शुक्ल एकादशी',
    presidingDeity: 'Lord Vishnu (भगवान श्रीहरि विष्णु)',
    observance: 'Ekadashi fast, Harinaam Japa & spiritual liberation',
    briefRule: {
      hindi: 'पद्म पुराण: एकादशी श्रीहरि विष्णु की प्रिय तिथि है; निर्जल/फलाहार उपवास व हरिनाम संकीर्तन से पापों की मुक्ति व मोक्ष सिद्धि होती है।',
      english: 'Padma Purana: The supreme fast of Lord Vishnu; observing Ekadashi with prayer and devotional remembrance grants liberation.'
    },
    shastraReferences: ['Padma Purana', 'Nirnayasindhu']
  },
  12: {
    tithiIndex: 12,
    pureName: 'Dwadashi',
    hindiName: 'शुक्ल द्वादशी',
    presidingDeity: 'Lord Vishnu & Tulsi (भगवान विष्णु व तुलसी)',
    observance: 'Parana after Hari Vasara, Tulsi Aradhana & cow service',
    briefRule: {
      hindi: 'हरिभक्तिविलास: द्वादशी को हरिवासर उपरान्त पारण, तुलसी पूजन व गौ-सेवा करने से एकादशी व्रत का सम्पूर्ण फल प्राप्त होता है।',
      english: 'Hari Bhakti Vilasa: Observing Parana after Hari Vasara, Tulsi Aradhana, and cow-service sanctifies and completes the holy vow.'
    },
    shastraReferences: ['Hari Bhakti Vilasa', 'Dharmasindhu']
  },
  13: {
    tithiIndex: 13,
    pureName: 'Trayodashi',
    hindiName: 'प्रदोष व्रत',
    presidingDeity: 'Kamadeva & Lord Shiva (कामदेव व भगवान शिव)',
    observance: 'Twilight Pradosha worship & Shiva Abhisheka',
    briefRule: {
      hindi: 'स्कन्द पुराण: त्रयोदशी के प्रदोष काल में भगवान शिव-पार्वती का पंचामृत अभिषेक व प्रदोष व्रत सर्वकल्याणकारी एवं विघ्ननाशक है।',
      english: 'Skanda Purana: Twilight Pradosha worship and Panchamrita Abhisheka of Shiva-Parvati on Trayodashi removes afflictions.'
    },
    shastraReferences: ['Skanda Purana', 'Dharmasindhu']
  },
  14: {
    tithiIndex: 14,
    pureName: 'Chaturdashi',
    hindiName: 'शुक्ल चतुर्दशी',
    presidingDeity: 'Lord Shiva (भगवान शिव)',
    observance: 'Rudrabhisheka, Shiva worship & evening deepdaan',
    briefRule: {
      hindi: 'शिव पुराण: शुक्ल चतुर्दशी देवाधिदेव महादेव को अर्पित है; इस दिन रुद्राभिषेक, शिव चालीसा पाठ व दीपदान से अभय और शांति मिलती है।',
      english: 'Shiva Purana: Dedicated to Lord Shiva; Rudrabhisheka and evening deepdaan bestow peace, protection, and spiritual upliftment.'
    },
    shastraReferences: ['Shiva Purana', 'Nirnayasindhu']
  },
  15: {
    tithiIndex: 15,
    pureName: 'Purnima',
    hindiName: 'पूर्णिमा',
    presidingDeity: 'Chandra & Satyanarayan (चन्द्रमा व श्रीसत्यनारायण)',
    observance: 'Sacred river bath, Satyanarayan Katha & Chandra Arghya',
    briefRule: {
      hindi: 'स्कन्द पुराण: पूर्णिमा को तीर्थ स्नान, श्रीसत्यनारायण व्रत कथा व चन्द्रमा को अर्घ्य देने से घर में सुख, शांति व समृद्धि बढ़ती है।',
      english: 'Skanda Purana: Holy river bath, Satyanarayan Katha, and Chandra Arghya on Purnima usher in peace and enduring affluence.'
    },
    shastraReferences: ['Skanda Purana', 'Nirnayasindhu']
  },

  // Krishna Paksha (16 - 30)
  16: {
    tithiIndex: 16,
    pureName: 'Pratipada',
    hindiName: 'कृष्ण प्रतिपदा',
    presidingDeity: 'Agni (अग्निदेव)',
    observance: 'Evening lamp offering & vitality preservation',
    briefRule: {
      hindi: 'मुहूर्तचिन्तामणि: कृष्ण प्रतिपदा के स्वामी अग्निदेव हैं; इस दिन सायं दीपदान व शान्ति पाठ से आन्तरिक ऊर्जा और तेज की रक्षा होती है।',
      english: 'Muhurta Chintamani: Ruled by Lord Agni; evening lamp offering and peaceful reflections preserve inner vigor and vitality.'
    },
    shastraReferences: ['Muhurta Chintamani', 'Dharmasindhu']
  },
  17: {
    tithiIndex: 17,
    pureName: 'Dwitiya',
    hindiName: 'कृष्ण द्वितीया',
    presidingDeity: 'Lord Brahma (ब्रह्मा जी)',
    observance: 'Scriptural contemplation & intellect purification',
    briefRule: {
      hindi: 'निर्णयसिन्धु: कृष्ण द्वितीया को ब्रह्मदेव की आराधना एवं धार्मिक ग्रन्थों का अध्ययन बुद्धि व विवेक को निर्मल करता है।',
      english: 'Nirnayasindhu: Governed by Lord Brahma; contemplation and sacred scriptural study on Dwitiya purifies the intellect.'
    },
    shastraReferences: ['Nirnayasindhu', 'Dharmasindhu']
  },
  18: {
    tithiIndex: 18,
    pureName: 'Tritiya',
    hindiName: 'कृष्ण तृतीया',
    presidingDeity: 'Mata Gauri (माता गौरी)',
    observance: 'Family happiness, health & Gauri prayer',
    briefRule: {
      hindi: 'धर्मसिन्धु: कृष्ण तृतीया माता गौरी को प्रिय है; इस दिन गौरी पूजन से पारिवारिक सुख, शांति व आरोग्य लाभ होता है।',
      english: 'Dharmasindhu: Sacred to Mata Gauri; prayer and devotional offering today foster family happiness and good health.'
    },
    shastraReferences: ['Dharmasindhu', 'Skanda Purana']
  },
  19: {
    tithiIndex: 19,
    pureName: 'Chaturthi',
    hindiName: 'संकष्टी चतुर्थी',
    presidingDeity: 'Lord Ganesha (संकटमोचन गणेश)',
    observance: 'Sankashti Ganesha Vrat & Moonrise Arghya',
    briefRule: {
      hindi: 'भविष्य पुराण: कृष्ण चतुर्थी को संकटनाशन गणेश व्रत व चन्द्रोदय के समय अर्घ्य देने से बड़े से बड़े संकटों का निवारण होता है।',
      english: 'Bhavishya Purana: Fasting for Lord Ganesha on Krishna Chaturthi and offering Chandra Arghya alleviates deep hardships.'
    },
    shastraReferences: ['Bhavishya Purana', 'Vratraj']
  },
  20: {
    tithiIndex: 20,
    pureName: 'Panchami',
    hindiName: 'कृष्ण पञ्चमी',
    presidingDeity: 'Naga Devatas (नाग देवता)',
    observance: 'Appeasing ancestral debts & fear dispelling',
    briefRule: {
      hindi: 'स्कन्द पुराण: कृष्ण पञ्चमी नाग देवों की कृपा प्राप्ति हेतु उत्तम है; इस दिन कच्चा दूध व पुष्प अर्पण से भय बाधा दूर होती है।',
      english: 'Skanda Purana: Dedicated to Naga deities; milk and floral offerings appease subtle debts and dispel hidden fears.'
    },
    shastraReferences: ['Skanda Purana', 'Garuda Purana']
  },
  21: {
    tithiIndex: 21,
    pureName: 'Shashthi',
    hindiName: 'कृष्ण षष्ठी',
    presidingDeity: 'Lord Kartikeya (भगवान कार्तिकेय)',
    observance: 'Anxiety dispelling & building inner fortitude',
    briefRule: {
      hindi: 'स्कन्द पुराण: कृष्ण षष्ठी को कार्तिकेय पूजन व मन्त्र जप से शत्रुभय समाप्त होता है तथा आत्मबल व पराक्रम बढ़ता है।',
      english: 'Skanda Purana: Worshipping Kartikeya on Krishna Shashthi destroys anxiety and bolsters inner fortitude and courage.'
    },
    shastraReferences: ['Skanda Purana', 'Dharmasindhu']
  },
  22: {
    tithiIndex: 22,
    pureName: 'Saptami',
    hindiName: 'कृष्ण सप्तमी',
    presidingDeity: 'Lord Surya (भगवान सूर्य)',
    observance: 'Surya water offering & nourishing eye health',
    briefRule: {
      hindi: 'भविष्य पुराण: कृष्ण सप्तमी को भगवान सूर्य को तांबे के पात्र से जल अर्पण करने से नेत्र ज्योति व आरोग्यता की वृद्धि होती है।',
      english: 'Bhavishya Purana: Offering water to Lord Surya on Krishna Saptami nourishes vitality and sustains healthy eyesight.'
    },
    shastraReferences: ['Bhavishya Purana', 'Nirnayasindhu']
  },
  23: {
    tithiIndex: 23,
    pureName: 'Ashtami',
    hindiName: 'मासिक कालाष्टमी',
    presidingDeity: 'Lord Kalabhairav (भगवान कालभैरव)',
    observance: 'Kalashtami fast, lamp offering & fear dispelling',
    briefRule: {
      hindi: 'रुद्रयामल: कृष्ण अष्टमी (कालाष्टमी) को भगवान कालभैरव के निमित्त सरसों के तेल का दीपदान व उपासना अकाल भय का नाश करती है।',
      english: 'Rudra Yamala: Krishna Ashtami (Kalashtami) dedicated to Kalabhairav; lighting mustard oil lamps dispels untimely fears.'
    },
    shastraReferences: ['Rudra Yamala', 'Dharmasindhu']
  },
  24: {
    tithiIndex: 24,
    pureName: 'Navami',
    hindiName: 'कृष्ण नवमी',
    presidingDeity: 'Maa Durga (माँ दुर्गा)',
    observance: 'Peace meditation & inner spiritual resilience',
    briefRule: {
      hindi: 'निर्णयसिन्धु: कृष्ण नवमी को देवी दुर्गा का ध्यान व अर्चन करने से मन का संताप दूर होता है तथा सकारात्मक ऊर्जा मिलती है।',
      english: 'Nirnayasindhu: Meditating upon Maa Durga on Krishna Navami clears mental distress and instills calm positivity.'
    },
    shastraReferences: ['Nirnayasindhu', 'Devi Purana']
  },
  25: {
    tithiIndex: 25,
    pureName: 'Dashami',
    hindiName: 'कृष्ण दशमी',
    presidingDeity: 'Dharmaraja Yama (धर्मराज यम)',
    observance: 'Righteous conduct & ancestral remembrance',
    briefRule: {
      hindi: 'धर्मसिन्धु: कृष्ण दशमी को धर्मराज यम व पितरों का स्मरण करते हुए सत्यनिष्ठ आचरण से जीवन में धर्म व मर्यादा सुदृढ़ होती है।',
      english: 'Dharmasindhu: Dedicated to Dharmaraja Yama; adhering to truthfulness and righteous conduct brings enduring grace.'
    },
    shastraReferences: ['Dharmasindhu', 'Muhurta Chintamani']
  },
  26: {
    tithiIndex: 26,
    pureName: 'Ekadashi',
    hindiName: 'कृष्ण एकादशी',
    presidingDeity: 'Lord Vishnu (भगवान श्रीहरि)',
    observance: 'Sacred Krishna Ekadashi fast & mental tranquility',
    briefRule: {
      hindi: 'पद्म पुराण: कृष्ण एकादशी का व्रत समस्त प्रकार के मानसिक व शारीरिक क्लेशों को नष्ट कर भगवान विष्णु का अनुग्रह दिलाता है।',
      english: 'Padma Purana: The sacred fast of Krishna Ekadashi purifies body and mind and attracts Lord Vishnu\'s divine grace.'
    },
    shastraReferences: ['Padma Purana', 'Nirnayasindhu']
  },
  27: {
    tithiIndex: 27,
    pureName: 'Dwadashi',
    hindiName: 'कृष्ण द्वादशी',
    presidingDeity: 'Lord Vishnu (भगवान विष्णु)',
    observance: 'Parana charity & concluding sacred vow',
    briefRule: {
      hindi: 'हरिभक्तिविलास: कृष्ण द्वादशी को पारण के पश्चात अन्न-जल का दान एवं साधु सेवा से व्रत की पूर्ण प्रतिष्ठा होती है।',
      english: 'Hari Bhakti Vilasa: Food and water charity following Krishna Dwadashi Parana completes the sacred spiritual discipline.'
    },
    shastraReferences: ['Hari Bhakti Vilasa', 'Dharmasindhu']
  },
  28: {
    tithiIndex: 28,
    pureName: 'Trayodashi',
    hindiName: 'प्रदोष व्रत',
    presidingDeity: 'Lord Shiva (भगवान शिव)',
    observance: 'Twilight Pradosha Shiva worship & poverty dispelling',
    briefRule: {
      hindi: 'धर्मसिन्धु: कृष्ण त्रयोदशी के प्रदोष काल में शिव आराधना व रुद्राभिषेक से दारिद्र्य का नाश एवं दीर्घायु की प्राप्ति होती है।',
      english: 'Dharmasindhu: Twilight Pradosha worship of Shiva on Krishna Trayodashi destroys poverty and grants longevity.'
    },
    shastraReferences: ['Dharmasindhu', 'Skanda Purana']
  },
  29: {
    tithiIndex: 29,
    pureName: 'Chaturdashi',
    hindiName: 'मासिक शिवरात्रि',
    presidingDeity: 'Lord Shiva (भगवान शिव)',
    observance: 'Masik Shivaratri vigil, Japa & inner liberation',
    briefRule: {
      hindi: 'शिव पुराण: कृष्ण चतुर्दशी (मासिक शिवरात्रि) को निशीथ काल में "ॐ नमः शिवाय" जप व शिव पूजन से समस्त पाप भस्म हो जाते हैं।',
      english: 'Shiva Purana: Nishita midnight Shivaratri worship on Krishna Chaturdashi washes away karmas and brings liberation.'
    },
    shastraReferences: ['Shiva Purana', 'Nirnayasindhu']
  },
  30: {
    tithiIndex: 30,
    pureName: 'Amavasya',
    hindiName: 'दर्श अमावस्या',
    presidingDeity: 'Pitridevatas (पितृगण व अर्यमा)',
    observance: 'Pitri Tarpana, ancestral peace & charitable food',
    briefRule: {
      hindi: 'गरुड़ पुराण: दर्श अमावस्या को पितरों हेतु तिलाञ्जलि तर्पण, धूप-दीप व असहायों को अन्न दान से पितृदोष दूर होकर कुल में शांति होती है।',
      english: 'Garuda Purana: Water-sesame Tarpana and food charity for ancestors on Amavasya appeases Pitris and blesses the lineage.'
    },
    shastraReferences: ['Garuda Purana', 'Dharmasindhu']
  }
};
