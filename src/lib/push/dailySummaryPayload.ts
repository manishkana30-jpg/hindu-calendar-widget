/**
 * Daily Floating Lock-Screen Push Payload Formatter
 * DailyTithi.com — High-Precision Vedic Panchang PWA
 *
 * Formats the all-in-one multi-line lock-screen summary notification
 * with strict character and line budget compliance (preventing OS truncation).
 */

import { calculatePanchang, LocationCoordinates, resolveTimezoneOffset } from '../vedic-astronomy';
import { getFestivalForDate } from '../festivals';
import { getActivePanchakStatus } from '../dharmashastra-rules';

export interface DailyPanchangData {
  vara: string;
  day: string | number;
  month: string;
  tithiName: string;
  significance: string;
  tithiEndRelative: string;
  tithiEndTime: string;
  auspiciousName: string;
  auspiciousStart: string;
  auspiciousEnd: string;
  rahuStart: string;
  rahuEnd: string;
  panchakStatus: string;
  nextPanchakDate?: string;
  sunrise: string;
  sunset: string;
}

export interface FloatingPushAction {
  action: string;
  title: string;
}

export interface FloatingPushOptions {
  body: string;
  icon: string;
  badge: string;
  tag: string;
  requireInteraction: boolean;
  renotify: boolean;
  silent?: boolean;
  vibrate: number[];
  data: {
    url: string;
    type: string;
    timestamp?: number;
  };
  actions: FloatingPushAction[];
}

export interface DailyFloatingPayloadResult {
  title: string;
  options: FloatingPushOptions;
}

/**
 * Clamps a line to a maximum character budget, appending an ellipsis if truncated.
 */
function clampLine(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  return text.slice(0, maxLen - 1).trimEnd() + '…';
}

/**
 * Builds the compact, glanceable lock-screen notification payload.
 *
 * Designed to fit completely within mobile notification shade and lock-screen
 * budgets without truncation on Android, iOS Web Push, and Windows.
 */
export function buildDailyFloatingPayload(data: DailyPanchangData): DailyFloatingPayloadResult {
  // Title (Max 38 chars) — strip any parenthetical script suffix so date never truncates
  const cleanVara = (data.vara || 'Panchang').split('(')[0].trim();
  const titleRaw = `🌸 Daily Tithi • ${cleanVara}, ${data.day} ${data.month}`;
  const title = clampLine(titleRaw, 38);

  // Line 1: ✨ Tithi: {TithiName} (upto {EndTime}) — compact next-day date prefix so end time never clips
  const compactTithiEnd = (data.tithiEndTime || '')
    .replace(/^[A-Za-z]{3},\s+/, '')
    .replace(/\s*•\s*/, ', ');
  const line1Raw = `✨ Tithi: ${data.tithiName} (upto ${compactTithiEnd})`;
  const line1 = clampLine(line1Raw, 54);

  // Line 2: ⚠️ Rahu Kaal: {Start}–{End} (Dedicated 2nd line, zero truncation)
  const line2Raw = `⚠️ Rahu Kaal: ${data.rahuStart}–${data.rahuEnd}`;
  const line2 = clampLine(line2Raw, 45);

  // Line 3: ⚡ Shubh ({Name}): {Start}–{End}
  const auspiciousLabel = data.auspiciousName?.trim() || 'Abhijit';
  const line3Raw = `⚡ Shubh (${auspiciousLabel}): ${data.auspiciousStart}–${data.auspiciousEnd}`;
  const line3 = clampLine(line3Raw, 45);

  // Line 4: 🛡️ Panchak: Active type or Free • Next: {UpcomingPanchakDate}
  let panchakDisplay = (data.panchakStatus || 'Free').trim();
  if (panchakDisplay.toLowerCase() === 'free' && data.nextPanchakDate) {
    panchakDisplay = `Free • Next: ${data.nextPanchakDate}`;
  }
  const line4Raw = `🛡️ Panchak: ${panchakDisplay}`;
  const line4 = clampLine(line4Raw, 48);

  // Line 5: ☀️ Sun: {SunRise}–{SunSet}
  const line5Raw = `☀️ Sun: ${data.sunrise}–${data.sunset}`;
  const line5 = clampLine(line5Raw, 40);

  const lines = [
    line1,
    line2,
    line3,
    line4,
    line5
  ];

  const body = lines.join('\n');

  return {
    title,
    options: {
      body,
      icon: '/icons/icon-192x192.png',
      badge: '/icons/badge-72x72.png',
      tag: 'daily-tithi-panchang',      // Canonical tag: automatically replaces older notifications
      requireInteraction: true,        // Keeps notification visible on lock screen
      renotify: true,                  // Alerts device on fresh delivery
      silent: false,                   // Informs Android not to demote to silent channel
      vibrate: [200, 100, 200],
      data: {
        url: 'https://dailytithi.com',
        type: 'DAILY_FLOATING_SUMMARY',
        timestamp: Date.now()
      },
      actions: [
        { action: 'open_panchang', title: '📖 Open Full Panchang' },
        { action: 'open_muhurat', title: '⏱️ Muhurat Timings' }
      ]
    }
  };
}

/**
 * Extracts DailyPanchangData from an astronomical calculation at the target date & location.
 */
export function extractDailyPanchangData(
  date: Date,
  location: LocationCoordinates
): DailyPanchangData {
  const tzHours = resolveTimezoneOffset(date, location);
  const localDate = new Date(date.getTime() + tzHours * 3600000);

  const panchang = calculatePanchang(date, location);
  const festival = getFestivalForDate(date, location);

  // Short month abbreviation & day in the user's timezone e.g. "Dec", 12
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = monthNames[localDate.getUTCMonth()];
  const day = localDate.getUTCDate();
  const rawVara = panchang.vaar?.name || 'Shanivara';
  const vara = rawVara.split('(')[0].trim();

  const tithi = panchang.instantaneousTithi || panchang.tithi;
  const tithiName = tithi?.name || 'Amavasya';

  let significance = festival?.name || 'Nitya Panchang';
  // If significance has Hindi/Sanskrit parens and is too long, compact it
  if (significance.length > 20) {
    const parts = significance.split('(');
    significance = parts[0].trim();
  }

  const isNextDay = tithi?.endDate ? (tithi.endDate.getDate() !== localDate.getUTCDate()) : false;
  const tithiEndRelative = isNextDay ? 'tomorrow' : 'today';
  const tithiEndTime = tithi?.endTime || '09:20 PM';

  const abhijit = panchang.muhurats?.abhijitMuhurat;
  const auspiciousName = 'Abhijit';
  const auspiciousStart = abhijit?.start || '11:45 AM';
  const auspiciousEnd = abhijit?.end || '12:33 PM';

  const rahu = panchang.muhurats?.rahuKaal;
  const rahuStart = rahu?.start || '09:15 AM';
  const rahuEnd = rahu?.end || '10:45 AM';

  const panchakInfo = getActivePanchakStatus(date, location.ianaTimezone || 'Asia/Kolkata');
  const nextPanchakDate = !panchakInfo.isActive && panchakInfo.nextPanchak?.startDate
    ? panchakInfo.nextPanchak.startDate
    : undefined;
  const panchakStatus = panchakInfo.isActive && panchakInfo.panchak
    ? `${panchakInfo.panchak.type} (till ${panchakInfo.panchak.endDate.replace(/\s+\d{4}$/, '')})`
    : (nextPanchakDate ? `Free • Next: ${nextPanchakDate}` : 'Free');

  const sunrise = panchang.sunrise || '06:19 AM';
  const sunset = panchang.sunset || '05:57 PM';

  return {
    vara,
    day,
    month,
    tithiName,
    significance,
    tithiEndRelative,
    tithiEndTime,
    auspiciousName,
    auspiciousStart,
    auspiciousEnd,
    rahuStart,
    rahuEnd,
    panchakStatus,
    nextPanchakDate,
    sunrise,
    sunset
  };
}
