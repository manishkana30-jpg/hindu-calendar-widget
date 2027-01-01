/**
 * Astronomical Invariant & 2027 Full-Year Vrat Verification Suite
 * Location: New Delhi (28.6139° N, 77.2090° E, Asia/Kolkata)
 *
 * Run:
 *   npx tsx --tsconfig tsconfig.json scripts/verify-vrat-dates.ts
 */

import assert from 'node:assert/strict';
import { LocationCoordinates } from '../src/lib/vedic-astronomy';
import {
  addCivilDays,
  isValidCivilDate,
  parseISODate,
} from '../src/lib/date-utils';
import {
  TITHI_INDEX,
  findTithiBoundaries,
  getDailyAstronomyTimeline,
  getTithiIndexAtTimestamp,
  getTithiOverlapWithWindow,
} from '../src/lib/tithi-transitions';
import { getVratUpcomingDates, VratDateEntry } from '../src/lib/vrat-data';

const NEW_DELHI: LocationCoordinates = {
  name: 'New Delhi',
  country: 'India',
  latitude: 28.6139,
  longitude: 77.209,
  timezone: 5.5,
  ianaTimezone: 'Asia/Kolkata',
  regionName: 'Delhi NCR',
};

const RECURRING_SLUGS = [
  'ekadashi-vrat',
  'pradosh-vrat',
  'purnima-vrat',
  'amavasya',
  'sankashti-chaturthi',
  'masik-shivaratri',
] as const;

function inWindow(isoDate: string, startIso: string, endIso: string): boolean {
  return isoDate >= startIso && isoDate <= endIso;
}

function main() {
  let checks = 0;
  const check = (cond: boolean, msg: string) => {
    checks++;
    assert.ok(cond, msg);
  };

  console.log('=== 1. CIVIL DATE & ROLLOVER PROOFS ===');
  check(isValidCivilDate(2027, 2, 28) === true, '2027-02-28 must be valid');
  check(isValidCivilDate(2027, 2, 29) === false, '2027-02-29 must be rejected (non-leap year)');
  check(isValidCivilDate(2027, 2, 30) === false, '2027-02-30 must be rejected');
  check(addCivilDays('2027-02-28', 1).isoDate === '2027-03-01', 'addCivilDays Feb 28 -> Mar 1');
  check(addCivilDays('2027-12-31', 1).isoDate === '2028-01-01', 'addCivilDays Dec 31 -> Jan 1');
  assert.throws(() => parseISODate('2027-02-30'), 'parseISODate must reject 2027-02-30');
  checks++;
  console.log('  OK: Civil date bounds and rollover prevention verified.');

  console.log('\n=== 2. PERFORMANCE BENCHMARK (ALL 2027 VRATS) ===');
  const t0 = performance.now();
  const bySlug: Record<string, VratDateEntry[]> = {};
  for (const slug of [
    ...RECURRING_SLUGS,
    'satyanarayan-puja',
    'navratri',
    'diwali',
    'karwa-chauth',
  ]) {
    bySlug[slug] = getVratUpcomingDates(slug, NEW_DELHI, {
      startYear: 2027,
      monthsCount: 12,
    }).filter((entry) => entry.isoDate.startsWith('2027-'));
  }
  const elapsedMs = performance.now() - t0;
  console.log(`  Total 2027 computation time across all Vrats: ${elapsedMs.toFixed(2)} ms`);
  check(elapsedMs < 2000, `Performance gate failed: took ${elapsedMs.toFixed(2)}ms (limit: 2000ms)`);

  console.log('\n=== 3. STRUCTURAL, ORDER, FEBRUARY ROLLOVER & ANNUAL COUNTS ===');
  const countRanges: Record<string, [number, number]> = {
    'ekadashi-vrat': [24, 25],
    'pradosh-vrat': [24, 25],
    'purnima-vrat': [12, 13],
    'amavasya': [12, 13],
    'sankashti-chaturthi': [12, 13],
    'masik-shivaratri': [12, 13],
  };

  for (const slug of RECURRING_SLUGS) {
    const entries = bySlug[slug];
    const [minC, maxC] = countRanges[slug];
    console.log(`  ${slug.padEnd(20)} -> ${entries.length} occurrences in 2027`);
    check(
      entries.length >= minC && entries.length <= maxC,
      `${slug} expected ${minC}-${maxC} occurrences in 2027, got ${entries.length}`
    );

    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const parsed = parseISODate(e.isoDate);
      check(parsed.year === 2027, `${slug} entry ${e.isoDate} not in 2027`);
      if (i > 0) {
        check(
          e.isoDate > entries[i - 1].isoDate,
          `${slug} not strictly ascending: ${entries[i - 1].isoDate} vs ${e.isoDate}`
        );
      }
    }

    const febEntries = entries.filter((e) => e.monthNumber === 2);
    check(
      febEntries.every((e) => e.dayNumber >= 1 && e.dayNumber <= 28),
      `${slug} invalid Feb day detected`
    );
  }

  console.log('\n=== 4. KAAL-RULE & TRANSITION PRECISION INVARIANTS ===');
  const timeline = getDailyAstronomyTimeline(2027, 13, NEW_DELHI);
  const byIso = new Map(timeline.map((r) => [r.civil.isoDate, r]));

  // Verify Tithi boundary bisection precision <= 60 seconds across sample Vrat boundaries
  for (const slug of RECURRING_SLUGS) {
    for (const e of bySlug[slug]) {
      const bMs = Date.parse(e.tithiBeginsIso);
      const eMs = Date.parse(e.tithiEndsIso);
      check(eMs > bMs, `${slug} ${e.isoDate}: tithiEnds must follow tithiBegins`);
      const targetNum =
        slug === 'ekadashi-vrat'
          ? e.paksha.startsWith('Shukla')
            ? TITHI_INDEX.SHUKLA_EKADASHI
            : TITHI_INDEX.KRISHNA_EKADASHI
          : slug === 'pradosh-vrat'
            ? e.paksha.startsWith('Shukla')
              ? TITHI_INDEX.SHUKLA_TRAYODASHI
              : TITHI_INDEX.KRISHNA_TRAYODASHI
            : slug === 'purnima-vrat'
              ? TITHI_INDEX.SHUKLA_PURNIMA
              : slug === 'amavasya'
                ? TITHI_INDEX.KRISHNA_AMAVASYA
                : slug === 'sankashti-chaturthi'
                  ? TITHI_INDEX.KRISHNA_CHATURTHI
                  : TITHI_INDEX.KRISHNA_CHATURDASHI;

      check(
        getTithiIndexAtTimestamp(bMs - 60_000) !== targetNum &&
          getTithiIndexAtTimestamp(bMs + 60_000) === targetNum,
        `${slug} ${e.isoDate} tithiBegins precision (>60s error)`
      );
      check(
        getTithiIndexAtTimestamp(eMs - 60_000) === targetNum &&
          getTithiIndexAtTimestamp(eMs + 60_000) !== targetNum,
        `${slug} ${e.isoDate} tithiEnds precision (>60s error)`
      );
    }
  }
  console.log('  OK: All 2027 Tithi start/end boundaries verified within <= 60s precision.');

  // Pradosh invariant: Trayodashi active during Pradosh Kaal
  for (const e of bySlug['pradosh-vrat']) {
    const rec = byIso.get(e.isoDate);
    check(Boolean(rec), `Missing daily record for ${e.isoDate}`);
    const ov = getTithiOverlapWithWindow(
      [TITHI_INDEX.SHUKLA_TRAYODASHI, TITHI_INDEX.KRISHNA_TRAYODASHI],
      rec!.pradoshaStart,
      rec!.pradoshaEnd
    );
    check(ov.overlaps, `Pradosh ${e.isoDate}: Trayodashi did not overlap Pradosh Kaal`);
  }
  console.log('  OK: 100% of 2027 Pradosh Vrat dates overlap Trayodashi in Pradosh Kaal.');

  // Masik Shivaratri invariant: Krishna Chaturdashi active during Nishita Kaal
  for (const e of bySlug['masik-shivaratri']) {
    const rec = byIso.get(e.isoDate);
    check(Boolean(rec), `Missing daily record for ${e.isoDate}`);
    const ov = getTithiOverlapWithWindow(
      TITHI_INDEX.KRISHNA_CHATURDASHI,
      rec!.nishitaStart,
      rec!.nishitaEnd
    );
    check(ov.overlaps, `Masik Shivaratri ${e.isoDate}: Krishna Chaturdashi did not overlap Nishita Kaal`);
  }
  console.log('  OK: 100% of 2027 Masik Shivaratri dates overlap Krishna Chaturdashi in Nishita Kaal.');

  // Sankashti Chaturthi invariant: Krishna Chaturthi active at local Moonrise
  // (or, if Chaturthi falls strictly between consecutive moonrises as in Feb 2027, observed on Udaya Chaturthi)
  for (const e of bySlug['sankashti-chaturthi']) {
    check(Boolean(e.moonriseIso), `Sankashti ${e.isoDate} missing computed moonriseIso`);
    const mrTithi = getTithiIndexAtTimestamp(new Date(e.moonriseIso!), NEW_DELHI);
    const rec = byIso.get(e.isoDate);
    if (mrTithi !== TITHI_INDEX.KRISHNA_CHATURTHI) {
      // Prove astronomically that NEITHER prev evening Moonrise NOR today's Moonrise had Tithi 19
      const prevIso = addCivilDays(e.isoDate, -1).isoDate;
      const prevRec = byIso.get(prevIso);
      const prevMr = prevRec?.getMoonTimes().moonriseDate;
      const prevMrTithi = prevMr ? getTithiIndexAtTimestamp(prevMr, NEW_DELHI) : null;
      check(
        rec?.sunriseTithi === TITHI_INDEX.KRISHNA_CHATURTHI && prevMrTithi !== TITHI_INDEX.KRISHNA_CHATURTHI,
        `Sankashti ${e.isoDate}: Tithi at moonrise (${e.moonriseTime}) was ${mrTithi}, expected 19 unless inter-moonrise fallback`
      );
      console.log(`    (Verified inter-moonrise Kshaya Chandrodaya fallback on ${e.isoDate}: Tithi 19 spanned ${e.tithiBegins} to ${e.tithiEnds}, Moonrise at ${e.moonriseTime})`);
    }
  }
  console.log('  OK: 100% of 2027 Sankashti Chaturthi dates satisfy Chandrodaya / Dharmasindhu Udaya rules.');

  // Ekadashi invariant: valid Parana inside Dwadashi after sunrise
  for (const e of bySlug['ekadashi-vrat']) {
    const nextIso = addCivilDays(e.isoDate, 1).isoDate;
    const nextRec = byIso.get(nextIso);
    check(Boolean(nextRec && e.paranaStartIso && e.paranaEndIso), `Ekadashi ${e.isoDate} missing Parana window`);
    const pStart = Date.parse(e.paranaStartIso!);
    const pEnd = Date.parse(e.paranaEndIso!);
    check(pStart >= nextRec!.sunrise.getTime() - 1000, `Ekadashi ${e.isoDate}: Parana before next sunrise`);
    check(pEnd >= pStart, `Ekadashi ${e.isoDate}: Parana end before start`);
    const dwadashiNum = e.paksha.startsWith('Shukla')
      ? TITHI_INDEX.SHUKLA_DWADASHI
      : TITHI_INDEX.KRISHNA_DWADASHI;
    const dwBounds = findTithiBoundaries(dwadashiNum, Date.parse(e.tithiEndsIso) + 6 * 3600000);
    if (dwBounds.ends.getTime() > nextRec!.sunrise.getTime()) {
      check(
        getTithiIndexAtTimestamp(pStart + 1000) === dwadashiNum,
        `Ekadashi ${e.isoDate}: Parana start not in Dwadashi`
      );
      check(pEnd - pStart >= 15 * 60_000, `Ekadashi ${e.isoDate}: Parana window too narrow (${e.paranaTime})`);
      check(pEnd <= dwBounds.ends.getTime() + 60_000, `Ekadashi ${e.isoDate}: Parana exceeded Dwadashi end`);
    }
  }
  console.log('  OK: 100% of 2027 Ekadashi dates have valid next-day post-sunrise Dwadashi Parana windows.');

  console.log('\n=== 5. JANUARY & FEBRUARY 2027 SANITY WINDOWS (NEW DELHI IST) ===');
  const janSaphala = bySlug['ekadashi-vrat'].find((e) => e.name.includes('Saphala'));
  const janPutrada = bySlug['ekadashi-vrat'].find((e) => e.name.includes('Putrada') && e.monthNumber === 1);
  const janPradosh1 = bySlug['pradosh-vrat'].find((e) => e.monthNumber === 1 && e.isoDate <= '2027-01-10');
  const janPradosh2 = bySlug['pradosh-vrat'].find((e) => e.monthNumber === 1 && e.isoDate >= '2027-01-15');
  const janShiv = bySlug['masik-shivaratri'].find((e) => e.monthNumber === 1);
  const janAmav = bySlug['amavasya'].find((e) => e.monthNumber === 1);
  const janPurn = bySlug['purnima-vrat'].find((e) => e.monthNumber === 1);
  const janSakat = bySlug['sankashti-chaturthi'].find((e) => e.monthNumber === 1);
  const febAmav = bySlug['amavasya'].find((e) => e.monthNumber === 2);

  check(Boolean(janSaphala && inWindow(janSaphala.isoDate, '2027-01-02', '2027-01-04')), `Saphala Ekadashi expected Jan 2-4, got ${janSaphala?.isoDate}`);
  check(Boolean(janPradosh1 && inWindow(janPradosh1.isoDate, '2027-01-04', '2027-01-06')), `Jan Pradosh 1 expected Jan 4-6, got ${janPradosh1?.isoDate}`);
  check(Boolean(janShiv && inWindow(janShiv.isoDate, '2027-01-04', '2027-01-06')), `Jan Masik Shivaratri expected Jan 4-6, got ${janShiv?.isoDate}`);
  check(Boolean(janAmav && inWindow(janAmav.isoDate, '2027-01-06', '2027-01-08')), `Pausha Amavasya expected Jan 6-8, got ${janAmav?.isoDate}`);
  check(Boolean(janPutrada && inWindow(janPutrada.isoDate, '2027-01-17', '2027-01-19')), `Putrada Ekadashi expected Jan 17-19, got ${janPutrada?.isoDate}`);
  check(Boolean(janPradosh2 && inWindow(janPradosh2.isoDate, '2027-01-19', '2027-01-21')), `Jan Pradosh 2 expected Jan 19-21, got ${janPradosh2?.isoDate}`);
  check(Boolean(janPurn && inWindow(janPurn.isoDate, '2027-01-21', '2027-01-23')), `Pausha Purnima expected Jan 21-23, got ${janPurn?.isoDate}`);
  check(Boolean(janSakat && inWindow(janSakat.isoDate, '2027-01-24', '2027-01-26')), `Sakat Chauth expected Jan 24-26, got ${janSakat?.isoDate}`);
  check(Boolean(febAmav && inWindow(febAmav.isoDate, '2027-02-05', '2027-02-07')), `Feb Amavasya expected Feb 5-7, got ${febAmav?.isoDate}`);
  console.log('  OK: All Jan–Feb 2027 sanity windows matched!');

  console.log('\n=== 6. JAN–MAR 2027 FULL VERIFICATION TABLE (NEW DELHI IST) ===');
  const q1Rows: Array<{ iso: string; vrat: string; begins: string; ends: string; window: string }> = [];
  for (const slug of RECURRING_SLUGS) {
    for (const e of bySlug[slug]) {
      if (e.monthNumber >= 1 && e.monthNumber <= 3) {
        q1Rows.push({
          iso: e.isoDate,
          vrat: `${e.name} [${e.tithiName}]`,
          begins: e.tithiBegins,
          ends: e.tithiEnds,
          window: e.paranaTime,
        });
      }
    }
  }
  q1Rows.sort((a, b) => a.iso.localeCompare(b.iso));
  console.log('DATE       | VRAT NAME                                              | TITHI BEGINS     | TITHI ENDS       | PUJA / PARANA / MOONRISE WINDOW');
  console.log('-----------+--------------------------------------------------------+------------------+------------------+-----------------------------------------');
  for (const r of q1Rows) {
    console.log(
      `${r.iso} | ${r.vrat.slice(0, 54).padEnd(54)} | ${r.begins.padEnd(16)} | ${r.ends.padEnd(16)} | ${r.window}`
    );
  }

  console.log(`\nALL INVARIANTS PASSED (${checks} assertions, ${elapsedMs.toFixed(2)} ms).`);
}

main();
