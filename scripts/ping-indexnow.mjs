#!/usr/bin/env node
/**
 * Production-Safe IndexNow Submission Script for dailytithi.com
 *
 * 1. Resolves key from INDEXNOW_KEY env var or public/<32-char-hex>.txt.
 * 2. Runs a pre-flight HTTP GET to https://dailytithi.com/<KEY>.txt before pinging IndexNow.
 * 3. Collects canonical URLs dynamically from https://dailytithi.com/sitemap.xml (or local source registries).
 * 4. Submits batches (<= 10,000 URLs) to https://api.indexnow.org/indexnow.
 */

import dns from 'node:dns';
import fs from 'node:fs';
import path from 'node:path';

dns.setDefaultResultOrder('ipv4first');

const HOST = 'dailytithi.com';
const BASE_URL = `https://${HOST}`;
const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
const BATCH_LIMIT = 10000;
const REQUEST_TIMEOUT_MS = 15000;
const USER_AGENT = 'DailyTithi-IndexNow/1.0';
const INDEXNOW_ENDPOINTS = [
  'https://api.indexnow.org/indexnow',
  'https://www.bing.com/indexnow',
];

function formatFetchError(err) {
  const e = err && typeof err === 'object' ? err : {};
  const cause = e.cause && typeof e.cause === 'object' ? e.cause : {};
  return {
    message: typeof e.message === 'string' ? e.message : String(err),
    causeCode: cause.code ?? undefined,
    causeMessage: cause.message ?? undefined,
  };
}

function resolveIndexNowKey() {
  const envKey = process.env.INDEXNOW_KEY?.trim();
  if (envKey && /^[a-z0-9-]{8,128}$/i.test(envKey)) {
    const matchingFile = path.join(PUBLIC_DIR, `${envKey}.txt`);
    if (!fs.existsSync(matchingFile)) {
      console.warn(`Warning: INDEXNOW_KEY is set, but public/${envKey}.txt was not found locally.`);
    }
    return envKey;
  }

  if (fs.existsSync(PUBLIC_DIR)) {
    const candidates = fs
      .readdirSync(PUBLIC_DIR)
      .filter((file) => /^[a-f0-9]{32}\.txt$/.test(file));
    for (const file of candidates) {
      const expectedStem = file.replace(/\.txt$/, '');
      const content = fs.readFileSync(path.join(PUBLIC_DIR, file), 'utf8').trim();
      if (content === expectedStem) {
        return content;
      }
    }
  }

  throw new Error('Could not locate a valid IndexNow key (set INDEXNOW_KEY or add public/<key>.txt).');
}

function collectFallbackCanonicalUrls() {
  const urls = new Set([
    `${BASE_URL}/`,
    `${BASE_URL}/calendar`,
    `${BASE_URL}/panchang`,
    `${BASE_URL}/hindu-calendar-2027`,
    `${BASE_URL}/tools/janma-tithi`,
    `${BASE_URL}/widget`,
    `${BASE_URL}/about`,
    `${BASE_URL}/contact`,
    `${BASE_URL}/privacy-policy`,
    `${BASE_URL}/terms`,
  ]);

  const vratSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/lib/vrat-data.ts'), 'utf8');
  const vratSlugs = [];
  for (const m of vratSrc.matchAll(/^\s*'([a-z0-9-]+)':\s*\{\s*\n\s*slug:\s*'\1'/gm)) {
    vratSlugs.push(m[1]);
    urls.add(`${BASE_URL}/vrat/${m[1]}`);
  }

  const muhuratSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/lib/muhurat-data.ts'), 'utf8');
  const muhuratSlugs = [];
  for (const m of muhuratSrc.matchAll(/^\s*'([a-z0-9-]+)':\s*\{\s*\n\s*slug:\s*'\1'/gm)) {
    muhuratSlugs.push(m[1]);
    urls.add(`${BASE_URL}/muhurat/${m[1]}`);
  }

  const festSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/lib/festival-2027-data.ts'), 'utf8');
  for (const m of festSrc.matchAll(/slug:\s*'([a-z0-9-]+)'/g)) {
    urls.add(`${BASE_URL}/festival/${m[1]}`);
  }

  for (const lang of ['hi', 'mr', 'gu']) {
    urls.add(`${BASE_URL}/${lang}/calendar`);
    for (const s of vratSlugs) urls.add(`${BASE_URL}/${lang}/vrat/${s}`);
    for (const m of muhuratSlugs) urls.add(`${BASE_URL}/${lang}/muhurat/${m}`);
  }

  const citySrc = fs.readFileSync(path.resolve(process.cwd(), 'src/lib/constants/cities.ts'), 'utf8');
  for (const m of citySrc.matchAll(/slug:\s*'([a-z0-9-]+)'/g)) {
    const slug = m[1];
    urls.add(`${BASE_URL}/panchang/${slug}`);
    for (const lang of ['hi', 'mr', 'gu']) {
      urls.add(`${BASE_URL}/${lang}/panchang/${slug}`);
    }
  }

  return Array.from(urls);
}

async function collectUrlsFromSitemap() {
  try {
    const res = await fetch(`${BASE_URL}/sitemap.xml`, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!res.ok) {
      throw new Error(`Sitemap returned HTTP ${res.status}`);
    }
    const xml = await res.text();
    const locs = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/gi))
      .map((m) => m[1].trim())
      .filter((u) => u.startsWith(BASE_URL));

    if (locs.length > 0) {
      return Array.from(new Set(locs));
    }
  } catch (err) {
    const details = formatFetchError(err);
    console.warn(
      `Live sitemap fetch unavailable (message=${details.message}, cause.code=${details.causeCode}, cause.message=${details.causeMessage}); deriving URLs from source registries.`
    );
  }
  return collectFallbackCanonicalUrls();
}

async function submitBatchWithFallback(batchNumber, payload) {
  const jsonBody = JSON.stringify(payload);
  let lastError = null;

  for (let i = 0; i < INDEXNOW_ENDPOINTS.length; i++) {
    const endpoint = INDEXNOW_ENDPOINTS[i];
    const hasFallback = i < INDEXNOW_ENDPOINTS.length - 1;

    try {
      const pingRes = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'User-Agent': USER_AGENT,
        },
        body: jsonBody,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });

      const respText = (await pingRes.text()).trim();

      if (pingRes.status >= 500 && hasFallback) {
        console.warn(
          `Batch ${batchNumber}: ${endpoint} returned HTTP ${pingRes.status}${respText ? ` (${respText})` : ''}; retrying via fallback endpoint...`
        );
        continue;
      }

      return { endpoint, status: pingRes.status, respText };
    } catch (err) {
      lastError = err;
      const details = formatFetchError(err);
      console.error(
        `Batch ${batchNumber}: request to ${endpoint} failed`,
        {
          'err.cause?.code': details.causeCode,
          'err.cause?.message': details.causeMessage,
          'err.message': details.message,
        }
      );

      if (hasFallback) {
        console.warn(`Batch ${batchNumber}: retrying exact payload against fallback endpoint...`);
        continue;
      }
    }
  }

  throw lastError || new Error(`Batch ${batchNumber} failed across all IndexNow endpoints.`);
}

async function main() {
  const key = resolveIndexNowKey();
  const keyLocation = `${BASE_URL}/${key}.txt`;

  // Pre-flight check: avoid sending 403/422 pings if verification file is not deployed yet
  let preflightOk = false;
  let preflightDetail = '';
  try {
    const check = await fetch(keyLocation, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const body = (await check.text()).trim();
    if (check.status === 200 && body === key) {
      preflightOk = true;
    } else {
      preflightDetail = `HTTP ${check.status}`;
    }
  } catch (err) {
    const details = formatFetchError(err);
    console.error('Pre-flight check failed:', {
      'err.cause?.code': details.causeCode,
      'err.cause?.message': details.causeMessage,
      'err.message': details.message,
    });
    preflightDetail = details.causeCode ? `${details.message} (${details.causeCode})` : details.message;
  }

  if (!preflightOk) {
    console.log(
      `Deploy first so /${key}.txt is live on production, then re-run npm run seo:indexnow (pre-flight check: ${preflightDetail}).`
    );
    return;
  }

  const urls = await collectUrlsFromSitemap();
  if (urls.length === 0) {
    console.log('No canonical URLs discovered; nothing submitted.');
    return;
  }

  console.log(`IndexNow pre-flight OK (${keyLocation}). Submitting ${urls.length} canonical URLs...`);

  for (let offset = 0; offset < urls.length; offset += BATCH_LIMIT) {
    const batch = urls.slice(offset, offset + BATCH_LIMIT);
    const batchNumber = Math.floor(offset / BATCH_LIMIT) + 1;
    const payload = {
      host: HOST,
      key,
      keyLocation,
      urlList: batch,
    };

    const { endpoint, status, respText } = await submitBatchWithFallback(batchNumber, payload);
    console.log(
      `Batch ${batchNumber} (${batch.length} URLs) via ${endpoint} -> HTTP ${status}${respText ? ` (${respText})` : ''}`
    );

    if (status !== 200 && status !== 202) {
      process.exitCode = 1;
    }
  }
}

main().catch((err) => {
  const details = formatFetchError(err);
  console.error('IndexNow error:', {
    'err.cause?.code': details.causeCode,
    'err.cause?.message': details.causeMessage,
    'err.message': details.message,
  });
  process.exit(1);
});
