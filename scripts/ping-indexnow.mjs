#!/usr/bin/env node
/**
 * Production-Safe IndexNow Submission Script for dailytithi.com
 *
 * 1. Resolves key from INDEXNOW_KEY env var or public/<32-char-hex>.txt.
 * 2. Runs a pre-flight HTTP GET to https://dailytithi.com/<KEY>.txt before pinging IndexNow.
 * 3. Collects canonical URLs dynamically from https://dailytithi.com/sitemap.xml (or local source registries).
 * 4. Submits batches (<= 10,000 URLs) to https://api.indexnow.org/indexnow.
 */

import fs from 'node:fs';
import path from 'node:path';

const HOST = 'dailytithi.com';
const BASE_URL = `https://${HOST}`;
const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
const BATCH_LIMIT = 10000;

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
    `${BASE_URL}/about`,
    `${BASE_URL}/contact`,
    `${BASE_URL}/privacy-policy`,
    `${BASE_URL}/terms`,
  ]);

  const vratSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/lib/vrat-data.ts'), 'utf8');
  for (const m of vratSrc.matchAll(/^\s*'([a-z0-9-]+)':\s*\{\s*\n\s*slug:\s*'\1'/gm)) {
    urls.add(`${BASE_URL}/vrat/${m[1]}`);
  }

  const muhuratSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/lib/muhurat-data.ts'), 'utf8');
  for (const m of muhuratSrc.matchAll(/^\s*'([a-z0-9-]+)':\s*\{\s*\n\s*slug:\s*'\1'/gm)) {
    urls.add(`${BASE_URL}/muhurat/${m[1]}`);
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
      headers: { 'User-Agent': 'DailyTithi-IndexNow/1.0' },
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
    console.warn(`Live sitemap fetch unavailable (${err instanceof Error ? err.message : String(err)}); deriving URLs from source registries.`);
  }
  return collectFallbackCanonicalUrls();
}

async function main() {
  const key = resolveIndexNowKey();
  const keyLocation = `${BASE_URL}/${key}.txt`;

  // Pre-flight check: avoid sending 403/422 pings if verification file is not deployed yet
  let preflightOk = false;
  let preflightDetail = '';
  try {
    const check = await fetch(keyLocation, {
      headers: { 'User-Agent': 'DailyTithi-IndexNow/1.0' },
    });
    const body = (await check.text()).trim();
    if (check.status === 200 && body === key) {
      preflightOk = true;
    } else {
      preflightDetail = `HTTP ${check.status}`;
    }
  } catch (err) {
    preflightDetail = err instanceof Error ? err.message : String(err);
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
    const payload = {
      host: HOST,
      key,
      keyLocation,
      urlList: batch,
    };

    const pingRes = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(payload),
    });

    const respText = (await pingRes.text()).trim();
    console.log(
      `Batch ${Math.floor(offset / BATCH_LIMIT) + 1} (${batch.length} URLs) -> HTTP ${pingRes.status}${respText ? ` (${respText})` : ''}`
    );

    if (pingRes.status !== 200 && pingRes.status !== 202) {
      process.exitCode = 1;
    }
  }
}

main().catch((err) => {
  console.error('IndexNow error:', err instanceof Error ? err.message : err);
  process.exit(1);
});
