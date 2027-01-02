/**
 * Comprehensive Pre-Push Audit & Verification Suite for DailyTithi Growth Suite
 * Run:
 *   .\node_modules\.bin\tsx.cmd --tsconfig tsconfig.json scripts/verify-growth-suite.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  computeAll2027Festivals,
  computeHinduCalendar2027Months,
  FESTIVAL_2027_DEFINITIONS,
} from '../src/lib/festival-2027-data';
import {
  buildLanguageAlternates,
  getCulturalCalendarSystem,
  getLocalizedMasaForDate,
  getLocalizedMuhuratContent,
  getLocalizedVratContent,
  REGIONAL_LANGS,
} from '../src/lib/i18n/localized-pages';
import { generateIcsCalendar } from '../src/lib/ics-generator';
import { calculateJanmaTithi } from '../src/lib/janma-tithi';
import { getAllVratSlugs } from '../src/lib/vrat-data';
import { getAllMuhuratSlugs } from '../src/lib/muhurat-data';
import { isValidCivilDate } from '../src/lib/date-utils';
import { CANONICAL_DEFAULT_LOCATION, fitMetaDescription } from '../src/lib/seo-city-helpers';
import { LocationCoordinates } from '../src/lib/vedic-astronomy';

const MUMBAI: LocationCoordinates = {
  name: 'Mumbai',
  country: 'India',
  latitude: 19.076,
  longitude: 72.8777,
  timezone: 5.5,
  ianaTimezone: 'Asia/Kolkata',
  regionName: 'Maharashtra',
};

const NEW_YORK: LocationCoordinates = {
  name: 'New York',
  country: 'United States',
  latitude: 40.7128,
  longitude: -74.006,
  timezone: -5,
  ianaTimezone: 'America/New_York',
  regionName: 'New York',
};

function main() {
  let assertions = 0;
  const check = (cond: boolean, msg: string) => {
    assertions++;
    assert.ok(cond, msg);
  };

  console.log('=== 1. REGIONAL LOCALIZATION & CULTURAL CALENDAR CHECKS ===');
  check(getCulturalCalendarSystem('hi') === 'Purnimanta', 'Hindi must use Purnimanta');
  check(getCulturalCalendarSystem('mr') === 'Amanta', 'Marathi must use Amanta');
  check(getCulturalCalendarSystem('gu') === 'Amanta', 'Gujarati must use Amanta');

  // Kartika Krishna Paksha (between Sharad Purnima & Diwali): Hindi = Kartika (Purnimanta), MR/GU = Ashwina (Amanta)
  const krishnaDate = new Date('2027-10-25T12:00:00+05:30');
  const masaHi = getLocalizedMasaForDate(krishnaDate, 'hi', CANONICAL_DEFAULT_LOCATION);
  const masaMr = getLocalizedMasaForDate(krishnaDate, 'mr', CANONICAL_DEFAULT_LOCATION);
  const masaGu = getLocalizedMasaForDate(krishnaDate, 'gu', CANONICAL_DEFAULT_LOCATION);
  console.log(`  2027-10-25 Lunar Months -> HI: ${masaHi.rawEnglishMonth} (${masaHi.localizedMonth}) | MR: ${masaMr.rawEnglishMonth} (${masaMr.localizedMonth}) | GU: ${masaGu.rawEnglishMonth} (${masaGu.localizedMonth})`);
  check(
    masaHi.rawEnglishMonth.startsWith('Kartika') &&
      masaHi.localizedMonth === 'कार्तिक' &&
      masaHi.system === 'Purnimanta',
    'Hindi 2027-10-25 must be Kartika Purnimanta'
  );
  check(
    masaMr.rawEnglishMonth.startsWith('Ashwina') &&
      masaMr.localizedMonth === 'अश्विन' &&
      masaMr.system === 'Amanta',
    'Marathi 2027-10-25 must be Ashwina Amanta'
  );
  check(
    masaGu.rawEnglishMonth.startsWith('Ashwina') &&
      masaGu.localizedMonth === 'આસો' &&
      masaGu.system === 'Amanta',
    'Gujarati 2027-10-25 must be Ashwina Amanta'
  );

  for (const lang of REGIONAL_LANGS) {
    for (const vSlug of getAllVratSlugs()) {
      const vc = getLocalizedVratContent(lang, vSlug);
      check(Boolean(vc), `Missing localized vrat copy: ${lang}/${vSlug}`);
      check(vc!.seoTitle.length <= 65, `${lang}/${vSlug} title too long (${vc!.seoTitle.length})`);
      const fittedDesc = fitMetaDescription(vc!.metaDescription);
      check(fittedDesc.length >= 135 && fittedDesc.length <= 160, `${lang}/${vSlug} desc out of bounds: ${fittedDesc.length}`);
    }
    for (const mSlug of getAllMuhuratSlugs()) {
      const mc = getLocalizedMuhuratContent(lang, mSlug);
      check(Boolean(mc), `Missing localized muhurat copy: ${lang}/${mSlug}`);
      check(mc!.seoTitle.length <= 65, `${lang}/${mSlug} title too long (${mc!.seoTitle.length})`);
    }
  }
  const alt = buildLanguageAlternates('/calendar');
  check(alt.en === 'https://dailytithi.com/calendar' && alt.hi.endsWith('/hi/calendar') && alt.mr.endsWith('/mr/calendar') && alt.gu.endsWith('/gu/calendar') && alt['x-default'] === alt.en, 'Alternates check failed');

  console.log('\n=== 2. 2027 HINDU CALENDAR & 25 DEDICATED FESTIVALS ===');
  const festsDelhi = computeAll2027Festivals(CANONICAL_DEFAULT_LOCATION);
  const festsMumbai = computeAll2027Festivals(MUMBAI);
  const festsNy = computeAll2027Festivals(NEW_YORK);
  check(festsDelhi.length === 25, `Expected 25 festivals in Delhi, got ${festsDelhi.length}`);
  check(festsMumbai.length === 25, `Expected 25 festivals in Mumbai, got ${festsMumbai.length}`);
  check(festsNy.length === 25, `Expected 25 festivals in New York, got ${festsNy.length}`);

  for (const f of festsDelhi) {
    const [y, m, d] = f.isoDate.split('-').map(Number);
    check(y === 2027 && isValidCivilDate(y, m, d), `Invalid festival date ${f.slug}: ${f.isoDate}`);
    check(f.seoTitle.length <= 60, `Festival SEO title > 60 chars (${f.seoTitle.length}): ${f.seoTitle}`);
    const desc = fitMetaDescription(f.metaDescription);
    check(desc.length >= 135 && desc.length <= 160, `Festival desc invalid len (${desc.length}) for ${f.slug}`);
    check(Boolean(f.tithiBegins && f.tithiEnds && f.muhuratWindow), `Missing timing windows on ${f.slug}`);
  }
  check(FESTIVAL_2027_DEFINITIONS.length === 25, 'Expected 25 festival definitions');
  const kcDelhi = festsDelhi.find((f) => f.slug === 'karwa-chauth')!;
  const kcMumbai = festsMumbai.find((f) => f.slug === 'karwa-chauth')!;
  check(kcDelhi.moonrise !== kcMumbai.moonrise, `Karwa Chauth moonrise must differ between Delhi (${kcDelhi.moonrise}) and Mumbai (${kcMumbai.moonrise})`);

  const calMonths = computeHinduCalendar2027Months(CANONICAL_DEFAULT_LOCATION);
  check(calMonths.length === 12, 'Must have 12 calendar months');
  for (const m of calMonths) {
    check(m.items.length >= 4, `Month ${m.monthName} expected >=4 events, got ${m.items.length}`);
  }

  console.log('\n=== 3. RFC 5545 .ICS COMPLIANCE & UTF-8 BYTE FOLDING ===');
  const icsRaw = generateIcsCalendar(
    [
      {
        uid: 'diwali-2027-utf8-test',
        isoDate: '2027-10-29',
        summary: 'दीपावली — लक्ष्मी पूजा, चौपडा पूजन; शुभ मुहूर्त 2027 (अमांत आश्विन)',
        description:
          'Deepavali festival note with commas, semicolons; backslashes \\ and newlines\nParana & Pradosh Kaal: 05:38 PM – 07:21 PM IST • https://dailytithi.com/festival/diwali',
        location: 'New Delhi, India',
        url: 'https://dailytithi.com/festival/diwali',
      },
    ],
    'Daily Tithi 2027 Unicode Test',
    new Date('2027-01-02T00:00:00Z')
  );

  // Verify CRLF line endings strictly (no bare \n without preceding \r)
  const withoutCrlf = icsRaw.replace(/\r\n/g, '');
  check(!withoutCrlf.includes('\n') && !withoutCrlf.includes('\r'), 'ICS must strictly use CRLF (\\r\\n) only');
  check(icsRaw.startsWith('BEGIN:VCALENDAR\r\n'), 'ICS must start with BEGIN:VCALENDAR');
  check(icsRaw.endsWith('END:VCALENDAR\r\n'), 'ICS must end with END:VCALENDAR\\r\\n');
  check(icsRaw.includes('DTSTART;VALUE=DATE:20271029\r\n'), 'ICS missing DTSTART');
  check(icsRaw.includes('DTEND;VALUE=DATE:20271030\r\n'), 'ICS missing DTEND (+1 civil day)');

  const icsLines = icsRaw.split('\r\n').filter((l) => l.length > 0);
  const encoder = new TextEncoder();
  for (const line of icsLines) {
    const byteLen = encoder.encode(line).length;
    check(byteLen <= 75, `RFC 5545 line exceeded 75 octets (${byteLen} bytes): ${line}`);
  }
  const unfolded = icsRaw.replace(/\r\n /g, '');
  check(unfolded.includes('दीपावली — लक्ष्मी पूजा\\, चौपडा पूजन\\; शुभ मुहूर्त 2027'), 'Unfolding corrupted multi-byte Unicode characters or escaping');

  console.log('\n=== 4. JANMA TITHI HISTORICAL & ADHIKA/KSHAYA EDGE CASES ===');
  const janmaCases = [
    { birthDateIso: '1977-10-30', birthTime24: '09:15', label: '1977 Historical' },
    { birthDateIso: '1995-08-15', birthTime24: '08:30', label: '1995 Krishna/Shravana' },
    { birthDateIso: '2004-02-29', birthTime24: '14:20', label: '2004 Leap Day' },
    { birthDateIso: '2020-09-25', birthTime24: '11:00', label: '2020 Adhika Ashwina' },
  ];

  for (const jc of janmaCases) {
    const res = calculateJanmaTithi(
      { birthDateIso: jc.birthDateIso, birthTime24: jc.birthTime24, location: CANONICAL_DEFAULT_LOCATION },
      '2027-01-01'
    );
    check(res.tithiIndex >= 1 && res.tithiIndex <= 30, `${jc.label}: invalid tithiIndex`);
    check(res.nakshatraName.length > 0 && res.nakshatraPada >= 1 && res.nakshatraPada <= 4, `${jc.label}: invalid nakshatra`);
    check(res.upcomingBirthdays.length === 5, `${jc.label}: expected 5 upcoming birthdays, got ${res.upcomingBirthdays.length}`);
    for (let i = 0; i < res.upcomingBirthdays.length; i++) {
      const ub = res.upcomingBirthdays[i];
      check(ub.isoDate >= '2027-01-01', `${jc.label}: birthday ${ub.isoDate} before ref date`);
      if (i > 0) {
        check(ub.isoDate > res.upcomingBirthdays[i - 1].isoDate, `${jc.label}: birthdays not ascending`);
      }
    }
    console.log(
      `  ${jc.label.padEnd(22)} -> ${res.tithiName} | ${res.nakshatraName} P${res.nakshatraPada} | Purn:${res.purnimantaMonth} | Next5: ${res.upcomingBirthdays.map((b) => b.isoDate).join(', ')}`
    );
  }

  // Adhika Ashwina check specifically on 2020-09-25
  const adhikaCase = calculateJanmaTithi(
    { birthDateIso: '2020-09-25', birthTime24: '11:00', location: CANONICAL_DEFAULT_LOCATION },
    '2027-01-01'
  );
  check(adhikaCase.isBirthAdhikaMasa === true, '2020-09-25 must be detected as Adhika Ashwina');

  assert.throws(
    () => calculateJanmaTithi({ birthDateIso: '2027-02-30', birthTime24: '10:00', location: CANONICAL_DEFAULT_LOCATION }),
    'Must reject Feb 30'
  );
  assert.throws(
    () => calculateJanmaTithi({ birthDateIso: '1905-01-01', birthTime24: '10:00', location: CANONICAL_DEFAULT_LOCATION }),
    'Must reject year below 1920 bound'
  );
  assertions += 2;

  console.log('\n=== 5. NEXT.CONFIG EMBED FRAMING & ICON ASSET CHECKS ===');
  const nextConfigText = fs.readFileSync(path.join(process.cwd(), 'next.config.js'), 'utf8');
  check(nextConfigText.includes("frame-ancestors *"), 'next.config.js must permit frame-ancestors * on /embed');
  for (const iconPath of ['public/icons/icon-192.png', 'public/icons/icon-512.png', 'public/icons/icon-maskable-512.png', 'public/icons/apple-touch-icon.png']) {
    check(fs.existsSync(path.join(process.cwd(), iconPath)), `Missing required PWA icon: ${iconPath}`);
  }
  check(fs.existsSync(path.join(process.cwd(), 'docs/play-store-twa.md')), 'Missing TWA guide docs/play-store-twa.md');

  console.log(`\nALL GROWTH SUITE VERIFICATIONS PASSED (${assertions} assertions).`);
}

main();
