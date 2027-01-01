import { test, expect } from '@playwright/test';

test.describe('About Tithi (/about-tithi) Feature & Media Verification', () => {
  const viewports = [
    { name: 'mobile-360x800', width: 360, height: 800 },
    { name: 'desktop-1280x800', width: 1280, height: 800 },
  ];

  for (const vp of viewports) {
    test(`Renders cleanly with left-pinned 1:1 video and zero overflow at ${vp.name}`, async ({ page }) => {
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
          (url.includes('/videos/') || url.includes('/images/') || url.includes('/about-tithi')) &&
          res.status() >= 400
        ) {
          failedAssets.push(`${res.status()} ${url}`);
        }
      });

      const response = await page.goto('/about-tithi', { waitUntil: 'networkidle' });
      expect(response?.status()).toBe(200);

      // 1. Verify horizontal overflow === 0
      const layoutMetrics = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(layoutMetrics.scrollWidth).toBeLessThanOrEqual(layoutMetrics.innerWidth);

      // 2. Verify 1:1 square video sits to the left of H1 heading
      const video = page.locator('video[src="/videos/about-tithi-square.mp4"]');
      const heading = page.locator('h1');

      await expect(video).toBeVisible();
      await expect(heading).toBeVisible();

      const videoBox = await video.boundingBox();
      const headingBox = await heading.boundingBox();

      expect(videoBox).not.toBeNull();
      expect(headingBox).not.toBeNull();

      if (videoBox && headingBox) {
        // Strict 1:1 square check
        expect(Math.abs(videoBox.width - videoBox.height)).toBeLessThanOrEqual(2);
        // Left-pinned check: video right edge is left of H1 left edge
        expect(videoBox.x).toBeLessThan(headingBox.x);
        expect(videoBox.x + videoBox.width).toBeLessThanOrEqual(headingBox.x + 2);
      }

      // 3. Verify WebVTT track & poster attributes
      await expect(video).toHaveAttribute('poster', '/images/about-tithi-poster-1x1.png');
      const track = video.locator('track[src="/videos/about-tithi-en.vtt"]');
      await expect(track).toHaveCount(1);

      // 4. Verify custom accessible Mute button toggles aria-pressed cleanly
      const muteBtn = page.locator('button[aria-label*="video audio" i]');
      await expect(muteBtn).toBeVisible();
      await expect(muteBtn).toHaveAttribute('aria-pressed', 'false');
      await muteBtn.click();
      await expect(muteBtn).toHaveAttribute('aria-pressed', 'true');

      // 5. Verify Play/Pause overlay button exists and toggles safely
      const playPauseBtn = page.getByRole('button', { name: /^(Pause|Play) preview video$/i });
      await expect(playPauseBtn).toBeVisible();
      await playPauseBtn.click();
      await expect(page.getByRole('button', { name: /^Play preview video$/i })).toBeVisible();
      await playPauseBtn.click();
      await expect(page.getByRole('button', { name: /^Pause preview video$/i })).toBeVisible();

      // 6. Verify 30-Tithi Table & FAQs exist
      await expect(page.locator('table caption')).toHaveCount(1);
      await expect(page.locator('tbody tr')).toHaveCount(30);

      // 7. Verify JSON-LD @graph structure and collision safety
      const jsonLdScripts = await page.locator('script[type="application/ld+json"]').allTextContents();
      expect(jsonLdScripts.length).toBeGreaterThanOrEqual(2);

      const pageGraphScript = jsonLdScripts.find((txt) => txt.includes('/about-tithi#webpage'));
      expect(pageGraphScript).toBeTruthy();

      if (pageGraphScript) {
        const parsed = JSON.parse(pageGraphScript);
        expect(Array.isArray(parsed['@graph'])).toBe(true);
        const ids = parsed['@graph'].map((n: Record<string, unknown>) => n['@id']);
        expect(ids).toContain('https://dailytithi.com/about-tithi#webpage');
        expect(ids).toContain('https://dailytithi.com/about-tithi#breadcrumb');
        expect(ids).toContain('https://dailytithi.com/about-tithi#faq');
        expect(ids).not.toContain('https://dailytithi.com/#organization');
      }

      // 8. Verify bilingual toggle EN -> HI
      const langButton = page.locator('button[aria-label="Select Language"]').first();
      await langButton.click();
      const hindiOption = page.locator('[role="listbox"] button').filter({ hasText: 'हिन्दी' }).first();
      await hindiOption.click();
      await expect(page.locator('h1')).toContainText('वैदिक तिथि');

      // Switch back to English cleanly
      await langButton.click();
      const englishOption = page.locator('[role="listbox"] button').filter({ hasText: 'English' }).first();
      await englishOption.click();
      await expect(page.locator('h1')).toContainText('What Is a Vedic Tithi');

      // 9. Zero console/CSP errors, hydration warnings, page errors, or 404 assets
      const localFailedRequests = failedRequests.filter((r) => !r.includes('c.bing.com'));
      const nonBingConsoleErrors = consoleErrors.filter(
        (err) =>
          !(
            (err === 'Failed to load resource: net::ERR_CONNECTION_RESET' ||
              err === 'Failed to load resource: SSL connect error') &&
            failedRequests.some((r) => r.includes('c.bing.com'))
          )
      );
      // On local http://localhost:3000 tests, HTTPS AdSense iframes trigger harmless WebKit protocol-mismatch messages
      const realPageErrors = pageErrors.filter(
        (err) => !(err.includes('Protocols must match') && (err.includes('doubleclick.net') || err.includes('adtrafficquality.google') || err.includes('google.com')))
      );
      expect(localFailedRequests).toEqual([]);
      expect(hydrationWarnings).toEqual([]);
      expect(realPageErrors).toEqual([]);
      expect(failedAssets).toEqual([]);
      expect(nonBingConsoleErrors).toEqual([]);
    });
  }
});
