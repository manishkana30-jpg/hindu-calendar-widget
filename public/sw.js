// Service Worker for Daily Tithi — Live Vedic Panchang PWA (Production v16)
// Compliant with W3C Service Worker & Push API standards
// Strict Network-First pass-through so Panchang & Tithi timings are never stale

const CACHE_NAME = 'vedic-panchang-pwa-v16';
const ASSETS_TO_CACHE = [
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/icons/apple-touch-icon.png',
  '/icons/badge-72x72.png',
  '/manifest.webmanifest'
];

// ─────────────────────────────────────────────────────────────────────────────
// 1. LIFECYCLE & NETWORK-FIRST PASS-THROUGH
// ─────────────────────────────────────────────────────────────────────────────
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.allSettled(
        ASSETS_TO_CACHE.map((url) =>
          cache.add(url).catch((err) => console.warn(`[SW] Pre-cache notice for ${url}:`, err))
        )
      );
    })
  );
});

// Handle SKIP_WAITING message from PWA update prompt
self.addEventListener('message', (event) => {
  if (event.data && (event.data.type === 'SKIP_WAITING' || event.data === 'skipWaiting')) {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  if (!event.request.url.startsWith('http')) return;

  const url = new URL(event.request.url);

  // Never intercept push APIs, dynamic endpoints, range requests, or media streams
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/videos/') || event.request.headers.has('range')) {
    return;
  }

  // Pass third-party origins directly to the browser
  if (url.origin !== self.location.origin) {
    return;
  }

  // HTML page navigations: strict network-first pass-through (never serve yesterday's cached HTML)
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(() => {
        return new Response(
          '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline | Daily Tithi</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#050811;color:#e5e7eb;font-family:system-ui,sans-serif;padding:24px;text-align:center}main{max-width:420px;border:1px solid #233152;border-radius:20px;padding:24px;background:#090e1a}h1{color:#fbbf24;font-size:20px;margin:0 0 8px}p{font-size:14px;line-height:1.5;color:#cbd5e1;margin:0}</style></head><body><main><h1>You are offline</h1><p>Daily Tithi requires an active connection to compute live sunrise-adjusted Tithi and Muhurat timings. Please reconnect and reload.</p></main></body></html>',
          {
            status: 503,
            statusText: 'Service Unavailable',
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
          }
        );
      })
    );
    return;
  }

  // Same-origin static assets: network-first, falling back to cache only if offline
  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const isStaticAsset =
            url.pathname.startsWith('/_next/static/') ||
            url.pathname.startsWith('/icons/') ||
            url.pathname.startsWith('/images/') ||
            url.pathname === '/manifest.webmanifest';
          if (isStaticAsset) {
            const clone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
        }
        return networkResponse;
      })
      .catch(async () => {
        const cached = await caches.match(event.request);
        return cached || Response.error();
      })
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// 2. PUSH EVENT HANDLING (LOCK-SCREEN NOTIFICATION DELIVERY)
// ─────────────────────────────────────────────────────────────────────────────
self.addEventListener('push', (event) => {
  if (!event.data) return;

  let payload;
  try {
    payload = event.data.json();
  } catch {
    payload = {
      title: '🌅 Daily Tithi',
      body: event.data.text()
    };
  }

  if (!payload || typeof payload !== 'object') {
    payload = {
      title: '🌅 Daily Tithi',
      body: 'Vedic Panchang update available.'
    };
  }

  // Support both full floating payload (title + options) and flat format
  let title = payload.title || '🌅 Daily Tithi';
  let options;

  const isAppUpdate =
    payload.tag === 'app-update' ||
    Boolean(payload.data?.isAppUpdate) ||
    Boolean(payload.isAppUpdate);

  if (isAppUpdate) {
    title = payload.title || '⚡ Daily Tithi Update Available';
    options = {
      body: payload.body || 'A new update is available. Tap to refresh Daily Tithi for new features.',
      icon: payload.icon || '/icons/icon-192x192.png',
      badge: payload.badge || '/icons/badge-72x72.png',
      tag: 'app-update',
      renotify: true,
      requireInteraction: true,
      vibrate: payload.vibrate || [200, 100, 200],
      data: {
        url: payload.url || payload.data?.url || 'https://dailytithi.com/',
        isAppUpdate: true,
        forceReload: payload.data?.forceReload !== false,
        version: payload.data?.version || Date.now().toString(),
        timestamp: Date.now()
      },
      actions: payload.actions || [
        { action: 'update_now', title: '⚡ Update Now' },
        { action: 'dismiss', title: 'Later' }
      ]
    };
  } else if (payload.options && typeof payload.options === 'object') {
    options = {
      ...payload.options,
      icon: payload.options.icon || '/icons/icon-192x192.png',
      badge: payload.options.badge || '/icons/badge-72x72.png',
      tag: payload.options.tag || 'daily-tithi-panchang',
      renotify: true,
      requireInteraction: true,
      silent: false,
      vibrate: payload.options.vibrate || [200, 100, 200],
      data: {
        url: 'https://dailytithi.com',
        ...payload.options.data
      }
    };
  } else {
    const isTestBroadcast = Boolean(payload.isTestBroadcast || payload.data?.isTestBroadcast);
    title = payload.title || (isTestBroadcast ? 'Panchang Test Notification' : '🌅 Daily Tithi');
    const body = payload.body || (isTestBroadcast 
      ? 'If you see this, daily Panchang alerts are working on your device. Tap to view.' 
      : 'Vedic Panchang update available.');

    const finalTag = isAppUpdate ? 'app-update' : 'daily-tithi-panchang';

    options = {
      body,
      icon: payload.icon || '/icons/icon-192x192.png',
      badge: payload.badge || '/icons/badge-72x72.png',
      tag: finalTag,
      renotify: true,
      requireInteraction: true,
      silent: false,
      vibrate: payload.vibrate || [200, 100, 200],
      data: {
        url: payload.url || payload.data?.url || 'https://dailytithi.com',
        timestamp: Date.now(),
        isTestBroadcast,
        ...payload.data
      },
      actions: payload.actions || [
        { action: 'open_panchang', title: '📖 Open Full Panchang' },
        { action: 'open_muhurat', title: '⏱️ Muhurat Timings' }
      ]
    };
  }

  // Crucial: All async work MUST be wrapped in event.waitUntil(...)
  // Problem 2 Fix: Close any active older panchang notifications so old alerts do not pile up
  event.waitUntil(
    (async () => {
      try {
        const activeNotifs = await self.registration.getNotifications();
        for (const notif of activeNotifs) {
          if (notif.tag !== 'app-update') {
            notif.close();
          }
        }
      } catch (err) {
        console.warn('[SW] Could not prune previous notifications:', err);
      }

      try {
        await self.registration.showNotification(title, options);
      } catch (err) {
        console.warn('[SW] Advanced notification display failed; falling back to core layout:', err);
        await self.registration.showNotification(title, {
          body: options.body || 'Vedic Panchang update available.',
          icon: options.icon || '/icons/icon-192x192.png',
          badge: options.badge || '/icons/badge-72x72.png',
          tag: options.tag || 'daily-tithi-panchang'
        });
      }

      // If this is a test broadcast, report receipt confirmation back to server silently
      const isTestBroadcast = Boolean(options.data?.isTestBroadcast);
      if (isTestBroadcast && options.data?.testId && options.data?.subId) {
        try {
          await fetch('/api/push/test-confirm', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              testId: options.data.testId,
              subId: options.data.subId,
              event: 'received',
              platform: navigator.userAgentData?.platform || 'Unknown',
              browser: 'ServiceWorker'
            })
          });
        } catch (confirmErr) {
          console.warn('[SW] Confirmation delivery failed:', confirmErr);
        }
      }
    })()
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// 3. NOTIFICATION CLICK ROUTING (DEEP-LINKING & WARM-TAB RESOLUTION)
// ─────────────────────────────────────────────────────────────────────────────
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  // If user tapped "Later", simply dismiss
  if (event.action === 'dismiss') {
    return;
  }

  const baseUrl = self.location.origin;
  const isAppUpdate =
    event.notification.tag === 'app-update' ||
    Boolean(event.notification.data?.isAppUpdate) ||
    event.action === 'update_now';

  if (isAppUpdate) {
    const rawTarget = event.notification.data?.url || `${baseUrl}/calendar`;
    const forceReload = event.notification.data?.forceReload !== false;
    const version = event.notification.data?.version || Date.now();
    const updateUrl = forceReload
      ? `${rawTarget}${rawTarget.includes('?') ? '&' : '?'}v=${version}&t=${Date.now()}`
      : rawTarget;

    event.waitUntil(
      (async () => {
        // Trigger Service Worker background update to fetch latest bundle
        if (self.registration && self.registration.update) {
          self.registration.update().catch(() => {});
        }

        const windowClients = await clients.matchAll({ type: 'window', includeUncontrolled: true });
        
        // If an existing Daily Tithi tab is open, reload it with fresh cache
        for (const client of windowClients) {
          if (client.url && client.url.startsWith(baseUrl)) {
            client.postMessage({
              type: 'APP_UPDATE_FORCE_RELOAD',
              forceReload,
              version
            });

            if ('navigate' in client) {
              await client.navigate(updateUrl);
            }
            return client.focus();
          }
        }

        // Cold start: open new window with cache-busting query parameter
        if (clients.openWindow) {
          return clients.openWindow(updateUrl);
        }
      })()
    );
    return;
  }

  // Standard Panchang / Muhurat Deep-Linking & Notification Content Viewer
  const notifTitle = event.notification.title || 'Daily Tithi';
  const notifBody = event.notification.body || '';
  const notifData = event.notification.data || {};
  const encodedTitle = encodeURIComponent(notifTitle);
  const encodedBody = encodeURIComponent(notifBody);

  // Problem 1 Fix: Always pass notification content so webapp displays the exact alert to the user
  let targetUrl = `${baseUrl}/calendar?notif_alert=1&title=${encodedTitle}&body=${encodedBody}`;
  let viewAction = 'notification';

  if (event.action === 'open_muhurat') {
    targetUrl = `${baseUrl}/calendar?view=muhurat&notif_alert=1&title=${encodedTitle}&body=${encodedBody}`;
    viewAction = 'muhurat';
  } else if (event.action === 'open_panchang') {
    targetUrl = `${baseUrl}/calendar?view=calendar&notif_alert=1&title=${encodedTitle}&body=${encodedBody}`;
    viewAction = 'calendar';
  } else if (notifData.url && notifData.url !== `${baseUrl}/` && notifData.url !== 'https://dailytithi.com' && notifData.url !== '/') {
    targetUrl = notifData.url;
  }

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (windowClients) => {
      // Check if Daily Tithi tab is already open (warm tab)
      for (const client of windowClients) {
        if (client.url && client.url.startsWith(baseUrl)) {
          // Send message with notification content to open view dynamically if tab is alive
          client.postMessage({
            type: 'NOTIFICATION_NAVIGATE',
            view: viewAction,
            targetUrl: targetUrl,
            title: notifTitle,
            body: notifBody
          });

          // Navigate the tab to ensure query params update
          if ('navigate' in client) {
            await client.navigate(targetUrl);
          }
          return client.focus();
        }
      }

      // If no tab is open, launch a new window with the deep-linked URL (cold start)
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// 4. SUBSCRIPTION ROTATION HANDLING (PREVENTS SILENT PUSH FAILURE)
// ─────────────────────────────────────────────────────────────────────────────
self.addEventListener('pushsubscriptionchange', (event) => {
  const options = event.oldSubscription ? event.oldSubscription.options : { userVisibleOnly: true };

  event.waitUntil(
    self.registration.pushManager.subscribe(options)
      .then((newSub) => {
        return fetch('/api/push/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            subscription: newSub,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
          })
        });
      })
      .catch((err) => {
        console.error('[SW] pushsubscriptionchange re-subscription failed:', err);
      })
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// 5. CLIENT COMMUNICATION BUS
// ─────────────────────────────────────────────────────────────────────────────
self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data) return;

  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }

  // Settings update from main thread
  if (data.type === 'SET_SETTINGS') {
    // Acknowledged
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// 6. PERIODIC BACKGROUND SYNC
// ─────────────────────────────────────────────────────────────────────────────
self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'panchang-periodic-check') {
    event.waitUntil(
      fetch('/api/push/daily-trigger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source: 'periodic-sync' })
      }).catch(() => {})
    );
  }
});
