import { addCivilDays } from './date-utils';

export interface IcsCalendarEvent {
  uid: string;
  isoDate: string; // YYYY-MM-DD
  summary: string;
  description: string;
  location?: string;
  url?: string;
}

const utf8Encoder = new TextEncoder();

/**
 * Escapes special characters per RFC 5545 Section 3.3.11.
 */
export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n/g, '\\n')
    .replace(/\r/g, '\\n')
    .replace(/\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

/**
 * Folds an iCalendar content line so no line exceeds 75 UTF-8 octets
 * without splitting multi-byte Unicode scalar values.
 */
export function foldIcsLine(line: string, maxOctets: number = 75): string {
  if (utf8Encoder.encode(line).length <= maxOctets) {
    return line;
  }

  const lines: string[] = [];
  let current = '';
  let currentBytes = 0;

  for (const ch of line) {
    const chBytes = utf8Encoder.encode(ch).length;
    if (currentBytes + chBytes > maxOctets) {
      lines.push(current);
      // Continuation lines begin with a single space octet
      current = ` ${ch}`;
      currentBytes = 1 + chBytes;
    } else {
      current += ch;
      currentBytes += chBytes;
    }
  }

  if (current.length > 0) {
    lines.push(current);
  }

  return lines.join('\r\n');
}

function formatUtcTimestampCompact(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  const hh = String(date.getUTCHours()).padStart(2, '0');
  const mm = String(date.getUTCMinutes()).padStart(2, '0');
  const ss = String(date.getUTCSeconds()).padStart(2, '0');
  return `${y}${m}${d}T${hh}${mm}${ss}Z`;
}

function formatCompactCivilDate(isoDate: string): string {
  return isoDate.replace(/-/g, '');
}

function sanitizeUidPart(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

/**
 * Generates an RFC 5545 compliant VCALENDAR document with CRLF line endings
 * and UTF-8 octet-safe <=75 byte line folding.
 */
export function generateIcsCalendar(
  events: IcsCalendarEvent[],
  calendarName: string = 'Daily Tithi Vedic Panchang 2027',
  dtstampOverride?: Date
): string {
  const dtstamp = formatUtcTimestampCompact(dtstampOverride || new Date());

  const headerLines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Daily Tithi//Vedic Panchang 2027//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    foldIcsLine(`X-WR-CALNAME:${escapeIcsText(calendarName)}`),
  ];

  const eventLines: string[] = [];

  for (const evt of events) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(evt.isoDate)) continue;
    const nextCivil = addCivilDays(evt.isoDate, 1).isoDate;
    const safeUid = `${sanitizeUidPart(evt.uid)}@dailytithi.com`;

    const rawEvent = [
      'BEGIN:VEVENT',
      foldIcsLine(`UID:${safeUid}`),
      `DTSTAMP:${dtstamp}`,
      `DTSTART;VALUE=DATE:${formatCompactCivilDate(evt.isoDate)}`,
      `DTEND;VALUE=DATE:${formatCompactCivilDate(nextCivil)}`,
      foldIcsLine(`SUMMARY:${escapeIcsText(evt.summary)}`),
      foldIcsLine(`DESCRIPTION:${escapeIcsText(evt.description)}`),
      ...(evt.location ? [foldIcsLine(`LOCATION:${escapeIcsText(evt.location)}`)] : []),
      ...(evt.url ? [foldIcsLine(`URL:${evt.url}`)] : []),
      'TRANSP:TRANSPARENT',
      'END:VEVENT',
    ];

    eventLines.push(...rawEvent);
  }

  return [...headerLines, ...eventLines, 'END:VCALENDAR', ''].join('\r\n');
}
