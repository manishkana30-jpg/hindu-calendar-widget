import { test, expect } from '@playwright/test';

const viewports = [
  { name: 'mobile-360x800', width: 360, height: 800 },
  { name: 'desktop-1280x800', width: 1280, height: 800 },
];

function filterRealPageErrors(errors: string[]): string[] {
  return errors.filter(
    (err) =>
      !(
        err.includes('Protocols must match') &&
        (err.includes('doubleclick.net') ||
          err.includes('adtrafficquality.google') ||
          err.includes('google.com'))
      )
  );
}

test.describe('Daily Tithi Two-Page Architecture & PWA Verification', () => {
  for (const vp of viewports) {
    test(`Homepage (/) About Tithi renders left-pinned 1:1 video, guide content, zero overflow at ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const consoleErrors: string[] = [];
      const hydrationWarnings: string[] = [];
      const pageErrors: string[] = [];
      const failedAssets: string[] = [];
      const failedRequests: string[] = [];

      page.on('console', (msg) => {
        const text = msg.text();
        if (msg.type() === 'error') {
          consoleErrors.push(text);
        }
        if (/hydrat/i.test(text)) {
          hydrationWarnings.push(`${msg.type()}: ${text}`);
        }
      });

      page.on('requestfailed', (req) => {
        failedRequests.push(`${req.url()} -> ${req.failure()?.errorText || 'unknown'}`);
      });

      page.on('pageerror', (err) => {
        pageErrors.push(err.message);
      });

      page.on('response', (res) => {
        const url = res.url();
        if (
          url.includes('localhost') &&
          (url.includes('/videos/') || url.includes('/images/') || url.includes('/icons/') || res.status() === 404) &&
          res.status() >= 400
        ) {
          failedAssets.push(`${res.status()} ${url}`);
        }
      });

      const response = await page.goto('/', { waitUntil: 'networkidle' });
      expect(response?.status()).toBe(200);

      // 1. Horizontal overflow === 0
      const layoutMetrics = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(layoutMetrics.scrollWidth).toBeLessThanOrEqual(layoutMetrics.innerWidth);

      // 2. 1:1 square video sits left of H1 heading
      const video = page.locator('video[src="/videos/about-tithi-square.mp4"]');
      const heading = page.locator('h1');
      await expect(video).toBeVisible();
      await expect(heading).toBeVisible();

      const videoBox = await video.boundingBox();
      const headingBox = await heading.boundingBox();
      expect(videoBox).not.toBeNull();
      expect(headingBox).not.toBeNull();

      if (videoBox && headingBox) {
        expect(Math.abs(videoBox.width - videoBox.height)).toBeLessThanOrEqual(2);
        expect(videoBox.x).toBeLessThan(headingBox.x);
        expect(videoBox.x + videoBox.width).toBeLessThanOrEqual(headingBox.x + 2);
      }

      // 3. WebVTT track & poster attributes
      await expect(video).toHaveAttribute('poster', '/images/about-tithi-poster-1x1.png');
      await expect(video.locator('track[src="/videos/about-tithi-en.vtt"]')).toHaveCount(1);

      // 4. Custom accessible Mute & Play/Pause controls
      const muteBtn = page.locator('button[aria-label*="video audio" i]');
      await expect(muteBtn).toBeVisible();
      await expect(muteBtn).toHaveAttribute('aria-pressed', 'false');
      await muteBtn.click();
      await expect(muteBtn).toHaveAttribute('aria-pressed', 'true');

      const playPauseBtn = page.getByRole('button', { name: /^(Pause|Play) preview video$/i });
      await expect(playPauseBtn).toBeVisible();
      await playPauseBtn.click();
      await expect(page.getByRole('button', { name: /^Play preview video$/i })).toBeVisible();

      // 5. Written guide content present (30 Tithis + Ghati table + 5 FAQs) & zero calendar widget clutter
      await expect(page.locator('#thirty-tithis-heading')).toBeVisible();
      await expect(page.locator('button[aria-controls^="panel-"]')).toHaveCount(5);
      await expect(page.locator('select[aria-label*="City" i]')).toHaveCount(0);

      // 6. JSON-LD @graph validation on /
      const jsonLdScripts = await page.locator('script[type="application/ld+json"]').allTextContents();
      const pageGraphScript = jsonLdScripts.find((txt) => txt.includes('https://dailytithi.com/#webpage'));
      expect(pageGraphScript).toBeTruthy();
      if (pageGraphScript) {
        const parsed = JSON.parse(pageGraphScript);
        const ids = parsed['@graph'].map((n: Record<string, unknown>) => n['@id']);
        expect(ids).toContain('https://dailytithi.com/#webpage');
        expect(ids).toContain('https://dailytithi.com/#faq');
      }

      // 7. Primary Open Calendar CTA navigates cleanly to /calendar
      const openCalendarCta = page.getByRole('link', { name: /Open Calendar/i }).first();
      await expect(openCalendarCta).toBeVisible();
      await openCalendarCta.click();
      await expect(page).toHaveURL(/\/calendar/);

      // Assert clean console & local network on /
      const localFailedRequests = failedRequests.filter(
        (r) => r.startsWith('http://localhost') || r.startsWith('http://127.0.0.1')
      );
      const nonBingConsoleErrors = consoleErrors.filter(
        (err) =>
          !(
            (err === 'Failed to load resource: net::ERR_CONNECTION_RESET' ||
              err === 'Failed to load resource: SSL connect error') &&
            failedRequests.some((r) => r.includes('c.bing.com'))
          )
      );
      const realPageErrors = filterRealPageErrors(pageErrors);
      expect(localFailedRequests).toEqual([]);
      expect(hydrationWarnings).toEqual([]);
      expect(realPageErrors).toEqual([]);
      expect(failedAssets).toEqual([]);
      expect(nonBingConsoleErrors).toEqual([]);
    });

    test(`Pure Calendar (/calendar) renders interactive widget, Install App & About Tithi link with zero essays at ${vp.name}`, async ({ page, browserName }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const consoleErrors: string[] = [];
      const hydrationWarnings: string[] = [];
      const pageErrors: string[] = [];

      page.on('console', (msg) => {
        const text = msg.text();
        if (msg.type() === 'error' && !text.includes('ERR_CONNECTION_RESET') && !text.includes('SSL connect error')) {
          consoleErrors.push(text);
        }
        if (/hydrat/i.test(text)) hydrationWarnings.push(text);
      });
      page.on('pageerror', (err) => pageErrors.push(err.message));

      const res = await page.goto('/calendar', { waitUntil: 'networkidle' });
      expect(res?.status()).toBe(200);

      // Zero horizontal overflow
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);

      // Live Panchang widget & About Tithi link visible
      await expect(page.locator('select[aria-label*="City" i]').first()).toBeVisible();
      await expect(page.getByRole('link', { name: /About Tithi/i }).first()).toBeVisible();

      // Verify platform-appropriate Install App button behavior
      const installBtn = page.getByRole('button', { name: /Install App/i }).first();
      if (browserName === 'webkit') {
        // iOS Safari shows Install App popover modal with Home Screen instructions
        await expect(installBtn).toBeVisible();
        await installBtn.click();
        const dialog = page.locator('dialog[open]');
        await expect(dialog).toBeVisible();
        await expect(dialog).toContainText('Tap Share → Add to Home Screen to launch Daily Tithi directly into the Calendar.');
        await dialog.getByRole('button', { name: /Got it/i }).click();
        await expect(dialog).toHaveCount(0);
      } else {
        // Chromium/Android shows Install App on beforeinstallprompt and hides once accepted
        await page.evaluate(() => {
          const ev = new Event('beforeinstallprompt') as Event & {
            prompt: () => Promise<void>;
            userChoice: Promise<{ outcome: string; platform: string }>;
          };
          ev.prompt = async () => {};
          ev.userChoice = Promise.resolve({ outcome: 'accepted', platform: 'web' });
          window.dispatchEvent(ev);
        });
        await expect(installBtn).toBeVisible();
        await installBtn.click();
        await expect(installBtn).toHaveCount(0);
      }

      // Strictly zero long-form essays or FAQ blocks on /calendar
      await expect(page.locator('#what-is-tithi-heading')).toHaveCount(0);
      await expect(page.locator('#thirty-tithis-heading')).toHaveCount(0);
      await expect(page.locator('#about-tithi-faq-heading')).toHaveCount(0);

      const realPageErrors = filterRealPageErrors(pageErrors);
      expect(hydrationWarnings).toEqual([]);
      expect(realPageErrors).toEqual([]);
      expect(consoleErrors).toEqual([]);
    });
  }

  test('PWA manifest, SW script, icons, and standalone cold-start guard behave correctly', async ({ page, request }) => {
    const manifestRes = await request.get('/manifest.webmanifest');
    expect(manifestRes.status()).toBe(200);
    const manifest = await manifestRes.json();
    expect(manifest.start_url).toBe('/calendar?source=pwa');
    expect(manifest.display).toBe('standalone');
    expect(manifest.id).toBe('/calendar');

    for (const icon of manifest.icons) {
      const iconRes = await request.get(icon.src);
      expect(iconRes.status()).toBe(200);
    }

    const appleIconRes = await request.get('/icons/apple-touch-icon.png');
    expect(appleIconRes.status()).toBe(200);

    const swRes = await request.get('/sw.js');
    expect(swRes.status()).toBe(200);
    const swText = await swRes.text();
    expect(swText).toContain('self.skipWaiting');
    expect(swText).toContain('self.clients.claim');

    // Simulate installed PWA standalone cold start at / -> redirects to /calendar once,
    // then allows navigating back to / to read About Tithi without bouncing back.
    await page.addInitScript(() => {
      const origMatchMedia = window.matchMedia.bind(window);
      window.matchMedia = ((query: string) => {
        if (query === '(display-mode: standalone)') {
          return {
            matches: true,
            media: query,
            onchange: null,
            addListener: () => {},
            removeListener: () => {},
            addEventListener: () => {},
            removeEventListener: () => {},
            dispatchEvent: () => false,
          } as MediaQueryList;
        }
        return origMatchMedia(query);
      }) as typeof window.matchMedia;
    });

    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/calendar/, { timeout: 10000 });

    // Now click About Tithi link back to / and confirm it stays on /
    await page.getByRole('link', { name: /About Tithi/i }).first().click();
    await expect(page).toHaveURL(/\/$/, { timeout: 10000 });
    await expect(page.locator('#about-tithi-heading')).toBeVisible();
  });
});
