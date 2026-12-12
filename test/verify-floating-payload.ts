/**
 * Verification Test Suite for Floating Lock-Screen Push Notification Payload
 * DailyTithi.com — High-Precision Vedic Panchang PWA
 */

import {
  buildDailyFloatingPayload,
  extractDailyPanchangData,
  DailyPanchangData
} from '../src/lib/push/dailySummaryPayload';
import { PRESET_LOCATIONS } from '../src/lib/vedic-astronomy';
import { validateVapidSetup, getVapidCredentials } from '../src/lib/webpush';

let passed = 0;
let total = 0;

function assert(condition: boolean, desc: string, extra?: string) {
  total++;
  if (condition) {
    passed++;
    console.log(`  ✓ PASS: ${desc}`);
  } else {
    console.error(`  ✗ FAIL: ${desc} ${extra || ''}`);
    throw new Error(`Failed: ${desc}`);
  }
}

async function runAudit() {
  console.log('═══════════════════════════════════════════════════════════════════════════════════');
  console.log('       ALL-IN-ONE FLOATING DAILY LOCK-SCREEN NOTIFICATION AUDIT                   ');
  console.log('═══════════════════════════════════════════════════════════════════════════════════\n');

  // ── TEST 1: Exact Notification Structure & Template Verification ─────────────
  console.log('▸ 1. Verifying Canonical Example Budget & Formatting:');
  const sampleData: DailyPanchangData = {
    vara: 'Shanivara (शनिवार)',
    day: '10',
    month: 'Oct',
    tithiName: 'Krishna Amavasya',
    significance: 'Mahalaya / सर्वपितृ',
    tithiEndRelative: 'today',
    tithiEndTime: '09:20 PM',
    auspiciousName: 'Abhijit',
    auspiciousStart: '11:45 AM',
    auspiciousEnd: '12:33 PM',
    rahuStart: '09:15 AM',
    rahuEnd: '10:45 AM',
    panchakStatus: 'Free',
    nextPanchakDate: '03 Nov 2026',
    sunrise: '06:19 AM',
    sunset: '05:57 PM'
  };

  const payload = buildDailyFloatingPayload(sampleData);
  const lines = payload.options.body.split('\n');

  console.log('Title:  ' + payload.title + ` (${payload.title.length} chars)`);
  lines.forEach((l, idx) => console.log(`Line ${idx + 1}: ${l} (${l.length} chars)`));
  console.log(`Total Body Length: ${payload.options.body.length} chars\n`);

  assert(payload.title.length <= 38 && !payload.title.endsWith('…'), 'Title is <= 38 characters and untruncated', `Got "${payload.title}" (${payload.title.length})`);
  assert(lines.length === 5, 'Notification body has all 5 glanceable lines without blank separators', `Got ${lines.length}`);
  assert(lines[0].startsWith('✨ Tithi:') && lines[0].length <= 54, 'Line 1 formats Tithi cleanly (<= 54 chars)', `Got "${lines[0]}" (${lines[0].length})`);
  assert(lines[1] === '⚠️ Rahu Kaal: 09:15 AM–10:45 AM', 'Line 2 displays dedicated full Rahu Kaal window without truncation', `Got "${lines[1]}"`);
  assert(lines[2].startsWith('⚡ Shubh (Abhijit):') && lines[2].length <= 45, 'Line 3 formats Auspicious Muhurat cleanly (<= 45 chars)', `Got "${lines[2]}" (${lines[2].length})`);
  assert(lines[3] === '🛡️ Panchak: Free • Next: 03 Nov 2026', 'Line 4 displays upcoming Panchak date when no Panchak is active', `Got "${lines[3]}"`);
  assert(lines[4] === '☀️ Sun: 06:19 AM–05:57 PM', 'Line 5 displays Sunrise and Sunset cleanly', `Got "${lines[4]}"`);
  assert(payload.options.body.length <= 185, 'Total Body Length fits lock-screen notification budget cleanly', `Got ${payload.options.body.length}`);

  // Options verification
  assert(payload.options.tag === 'daily-tithi-panchang', 'Canonical Tag is "daily-tithi-panchang"');
  assert(payload.options.requireInteraction === true, 'requireInteraction is true for persistent lock-screen docking');
  assert(payload.options.renotify === true, 'renotify is true for lock-screen alert and vibration');
  assert(payload.options.actions?.length === 2, 'Contains exactly 2 action buttons');
  assert(payload.options.actions?.[0].action === 'open_panchang', 'Action 1 is open_panchang');
  assert(payload.options.actions?.[1].action === 'open_muhurat', 'Action 2 is open_muhurat');
  assert(payload.options.icon === '/icons/icon-192x192.png', 'Icon points to /icons/icon-192x192.png');
  assert(payload.options.badge === '/icons/badge-72x72.png', 'Badge points to /icons/badge-72x72.png');

  // ── TEST 2: Multi-Date Astronomical Extraction ───────────────────────────────
  console.log('\n▸ 2. Verifying Real Astronomical Panchang Extraction across Dates (Non-Panchak & Active Panchak):');
  const testDates = [
    { date: new Date('2026-12-12T06:00:00Z'), expectActivePanchak: false, expectedSub: 'Next: 14 Dec 2026' },
    { date: new Date('2026-12-16T06:00:00Z'), expectActivePanchak: true, expectedSub: 'Raja Panchak (till 19 Dec)' },
    { date: new Date('2026-10-10T06:00:00Z'), expectActivePanchak: false, expectedSub: 'Next:' },
    { date: new Date('2026-11-08T06:00:00Z'), expectActivePanchak: false, expectedSub: 'Next:' },
    { date: new Date('2026-08-15T06:00:00Z'), expectActivePanchak: false, expectedSub: 'Next:' },
    { date: new Date('2026-03-03T06:00:00Z'), expectActivePanchak: false, expectedSub: 'Next:' }
  ];

  const loc = PRESET_LOCATIONS[0]; // New Delhi

  for (const testCase of testDates) {
    const { date, expectActivePanchak, expectedSub } = testCase;
    const dateLabel = date.toISOString().slice(0, 10);
    const extracted = extractDailyPanchangData(date, loc);
    const datePayload = buildDailyFloatingPayload(extracted);
    const dateLines = datePayload.options.body.split('\n');

    assert(datePayload.title.length <= 38 && !datePayload.title.endsWith('…'), `Date ${dateLabel} title <= 38 chars & untruncated (${datePayload.title})`);
    assert(dateLines.length === 5, `Date ${dateLabel} has 5 compact lines without blanks`);
    assert(dateLines[0].startsWith('✨ Tithi:') && dateLines[0].length <= 54, `Date ${dateLabel} Line 1 <= 54 chars (${dateLines[0].length})`);
    assert(dateLines[1].startsWith('⚠️ Rahu Kaal:') && !dateLines[1].endsWith('…') && dateLines[1].length <= 45, `Date ${dateLabel} Line 2 has untruncated Rahu Kaal (${dateLines[1]})`);
    assert(dateLines[2].startsWith('⚡ Shubh') && dateLines[2].length <= 45, `Date ${dateLabel} Line 3 <= 45 chars (${dateLines[2].length})`);
    assert(dateLines[3].includes(expectedSub) && dateLines[3].length <= 48, `Date ${dateLabel} Line 4 (${expectActivePanchak ? 'Active' : 'Upcoming'} Panchak) includes "${expectedSub}" (${dateLines[3]})`);
    assert(dateLines[4].startsWith('☀️ Sun:') && dateLines[4].length <= 40, `Date ${dateLabel} Line 5 <= 40 chars (${dateLines[4].length})`);
    assert(datePayload.options.body.length <= 185, `Date ${dateLabel} Total body <= 185 chars (${datePayload.options.body.length})`);
  }

  // ── TEST 3: VAPID Status & Safe Validation ──────────────────────────────────
  console.log('\n▸ 3. Verifying Server VAPID Configuration & Validation Helpers:');
  const vapidStatus = validateVapidSetup();
  assert(vapidStatus.valid === true, 'validateVapidSetup reports valid: true');
  assert(vapidStatus.statusCode === 200, 'validateVapidSetup status code is 200');
  const creds = getVapidCredentials();
  assert(creds !== null, 'getVapidCredentials returns active credentials');
  assert(typeof creds?.publicKey === 'string' && creds.publicKey.length > 32, 'VAPID public key is cryptographically valid length');
  assert(typeof creds?.privateKey === 'string' && creds.privateKey.length > 16, 'VAPID private key is cryptographically valid length');

  console.log('\n═══════════════════════════════════════════════════════════════════════════════════');
  console.log(`  RESULTS: ${passed}/${total} Assertions Passed`);
  console.log('  🎉 ALL FLOATING LOCK-SCREEN NOTIFICATION BUDGETS & SPECS VERIFIED!');
  console.log('═══════════════════════════════════════════════════════════════════════════════════\n');
}

runAudit().catch((e) => {
  console.error(e);
  process.exit(1);
});
