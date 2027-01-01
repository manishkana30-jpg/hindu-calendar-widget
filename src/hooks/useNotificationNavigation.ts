"use client";

import { useEffect, useState, useCallback, useRef } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

export type DeepLinkView = 'muhurat' | 'calendar' | 'default';

export interface NotificationAlertData {
  title: string;
  body: string;
  timestamp?: number;
}

/**
 * Handles deep-linking from Web Push notifications (cold starts and warm background tabs).
 * - Reads `?notif_alert=1`, `?title=...`, `?body=...` query parameters to display the exact notification clicked.
 * - Reads `?view=muhurat` or `?view=calendar` query parameters on mount or route changes.
 * - Listens for Service Worker `NOTIFICATION_NAVIGATE` messages on warm open tabs.
 * - Programmatically opens the respective 24h Muhurat Matrix or 30-Day Almanac modal.
 * - Cleans up query parameters (`/`) so browser refreshes stay clean.
 */
export function useNotificationNavigation() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const retryTimerRef = useRef<NodeJS.Timeout | null>(null);
  const activeViewRef = useRef<DeepLinkView | null>(null);
  const [notificationAlert, setNotificationAlert] = useState<NotificationAlertData | null>(null);

  const openMuhuratModal = useCallback((): boolean => {
    const el = document.querySelector<HTMLElement>(
      '#muhurat-card, [aria-label*="Muhurat"], [title*="Muhurat"], [title*="24h Muhurat Matrix"]'
    );
    if (el) {
      el.click();
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return true;
    }
    return false;
  }, []);

  const openCalendarModal = useCallback((): boolean => {
    const el = document.querySelector<HTMLElement>(
      '[aria-label="Open Vedic Monthly Calendar and Udaya Tithi Almanac"], [aria-label*="Monthly Calendar"], [title*="Monthly Calendar"], [title*="Full Monthly Calendar"]'
    );
    if (el) {
      el.click();
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return true;
    }
    return false;
  }, []);

  const triggerView = useCallback((view: 'muhurat' | 'calendar') => {
    activeViewRef.current = view;
    const opener = view === 'muhurat' ? openMuhuratModal : openCalendarModal;

    if (retryTimerRef.current) {
      clearInterval(retryTimerRef.current);
      retryTimerRef.current = null;
    }

    // Try immediately
    if (opener()) return;

    // Retry periodically if widget is still mounting (e.g. cold start)
    let attempts = 0;
    const maxAttempts = 30; // 30 * 50ms = 1.5s
    retryTimerRef.current = setInterval(() => {
      attempts++;
      if (opener() || attempts >= maxAttempts) {
        if (retryTimerRef.current) {
          clearInterval(retryTimerRef.current);
          retryTimerRef.current = null;
        }
      }
    }, 50);
  }, [openMuhuratModal, openCalendarModal]);

  // Unmount safeguard for pending retry intervals
  useEffect(() => {
    return () => {
      if (retryTimerRef.current) {
        clearInterval(retryTimerRef.current);
        retryTimerRef.current = null;
      }
    };
  }, []);

  // 1. URL Query Parameter Listener (Cold start & in-app navigation)
  useEffect(() => {
    const notifAlertParam = searchParams.get('notif_alert');
    const titleParam = searchParams.get('title') || searchParams.get('notif_title');
    const bodyParam = searchParams.get('body') || searchParams.get('notif_body');
    const viewParam = searchParams.get('view');

    if (pathname === '/' && (notifAlertParam || titleParam || bodyParam || viewParam)) {
      const qs = searchParams.toString();
      router.replace(qs ? `/calendar?${qs}` : '/calendar');
      return;
    }

    if (notifAlertParam || titleParam || bodyParam) {
      setNotificationAlert({
        title: titleParam ? decodeURIComponent(titleParam) : '🌸 Daily Tithi Alert',
        body: bodyParam ? decodeURIComponent(bodyParam) : 'Today\'s Vedic Panchang & Shubh Muhurat update.',
        timestamp: Date.now()
      });

      // Clean query parameters so refreshing does not keep reopening the modal
      if (typeof window !== 'undefined') {
        const cleanPath = window.location.pathname || '/calendar';
        window.history.replaceState(null, '', cleanPath);
      }
    }

    if (viewParam === 'muhurat') {
      triggerView('muhurat');
    } else if (viewParam === 'calendar') {
      triggerView('calendar');
    }

    return () => {
      if (retryTimerRef.current) {
        clearInterval(retryTimerRef.current);
        retryTimerRef.current = null;
      }
    };
  }, [pathname, router, searchParams, triggerView]);

  // 2. Service Worker postMessage Listener (For Warm / Background Tabs)
  useEffect(() => {
    const handleServiceWorkerMessage = (event: MessageEvent) => {
      if (event.data?.type === 'NOTIFICATION_NAVIGATE') {
        if (event.data.title || event.data.body) {
          setNotificationAlert({
            title: event.data.title || '🌸 Daily Tithi Alert',
            body: event.data.body || '',
            timestamp: Date.now()
          });
        }
        const view = event.data.view as string | undefined;
        if (view === 'muhurat') {
          triggerView('muhurat');
        } else if (view === 'calendar') {
          triggerView('calendar');
        }
      }
    };

    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleServiceWorkerMessage);
    }

    return () => {
      if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleServiceWorkerMessage);
      }
      if (retryTimerRef.current) {
        clearInterval(retryTimerRef.current);
        retryTimerRef.current = null;
      }
    };
  }, [triggerView]);

  // 3. Clean Query Parameters on Modal Close
  // When the user closes either modal, replace `?view=...` with `/` so refreshing doesn't loop
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const cleanQueryParam = () => {
      if (window.location.search.includes('view=')) {
        const cleanPath = window.location.pathname || '/';
        window.history.replaceState(null, '', cleanPath);
        activeViewRef.current = null;
      }
    };

    // Listen for Escape key
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setTimeout(cleanQueryParam, 80);
      }
    };

    // Listen for clicks on Close / Back buttons or backdrop overlays
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      if (
        target.closest('button[title*="Return to Live Widget"]') ||
        target.closest('button[aria-label*="Return to Live Widget"]') ||
        target.closest('.fixed.inset-0.z-50 button') ||
        (target.classList.contains('fixed') && target.classList.contains('inset-0'))
      ) {
        setTimeout(cleanQueryParam, 80);
      }
    };

    // Observe modal removal from DOM after it was actually mounted
    let modalWasOpened = false;
    const observer = new MutationObserver(() => {
      if (activeViewRef.current && window.location.search.includes('view=')) {
        // Check if any modal is currently visible in DOM
        const hasOpenModal = document.querySelector('.fixed.inset-0.z-50') !== null;
        if (hasOpenModal) {
          modalWasOpened = true;
        } else if (modalWasOpened) {
          modalWasOpened = false;
          cleanQueryParam();
        }
      }
    });

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('click', handleClick, true);
    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('click', handleClick, true);
      observer.disconnect();
    };
  }, []);

  return {
    notificationAlert,
    dismissNotificationAlert: () => setNotificationAlert(null)
  };
}
