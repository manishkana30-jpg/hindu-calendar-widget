"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  LocationCoordinates,
  PanchangData,
  calculatePanchang,
  getCivilDateInLocation
} from '../lib/vedic-astronomy';
import {
  DailyTithiResolution,
  resolveDailyTithi
} from '../lib/tithi-resolver';
import { safeLocalStorageGet, safeLocalStorageSet } from '../lib/storage-utils';

export interface AutoSyncOptions {
  location: LocationCoordinates;
  isLiveMode?: boolean;
  customDate?: Date;
  elevationMeters?: number;
  initialData?: PanchangData;
  initialTimestamp?: number;
}

export interface AutoSyncResult {
  currentTime: Date;
  panchang: PanchangData;
  tithiResolution: DailyTithiResolution;
  isPreSunrise: boolean;
  isLiveMode: boolean;
  isMounted: boolean;
  lastSyncTimestamp: number;
  forceSync: () => void;
}

/**
 * Custom React hook for high-precision real-time synchronization of the Vedic Panchang and Tithi engine.
 * Eliminates stale state and handles background sleep recovery using a Dual Trigger System,
 * visibility/online listeners, clock-drift mitigation, and silent PushSubscription synchronization.
 */
export function usePanchangAutoSync({
  location,
  isLiveMode = true,
  customDate,
  elevationMeters = 0,
  initialData,
  initialTimestamp
}: AutoSyncOptions): AutoSyncResult {
  const [isMounted, setIsMounted] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<Date>(() =>
    !isLiveMode && customDate
      ? customDate
      : initialTimestamp !== undefined
        ? new Date(initialTimestamp)
        : new Date()
  );
  const [lastSyncTimestamp, setLastSyncTimestamp] = useState<number>(() => Date.now());

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // References for precision timers and drift monitoring
  const sunriseTimerRef = useRef<NodeJS.Timeout | null>(null);
  const tithiTimerRef = useRef<NodeJS.Timeout | null>(null);
  const heartbeatTimerRef = useRef<NodeJS.Timeout | null>(null);
  const clockTickRef = useRef<NodeJS.Timeout | null>(null);
  const minuteAlignTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastHeartbeatTimeRef = useRef<number>(Date.now());
  const lastKnownCivilDayRef = useRef<string>('');

  // Stable manual/reactive trigger
  const forceSync = useCallback(() => {
    const now = new Date();
    setCurrentTime(now);
    setLastSyncTimestamp(now.getTime());
  }, []);

  // Top-level unmount safeguard: ensure all active timers and intervals are killed
  useEffect(() => {
    return () => {
      if (sunriseTimerRef.current) {
        clearTimeout(sunriseTimerRef.current);
        sunriseTimerRef.current = null;
      }
      if (tithiTimerRef.current) {
        clearTimeout(tithiTimerRef.current);
        tithiTimerRef.current = null;
      }
      if (heartbeatTimerRef.current) {
        clearInterval(heartbeatTimerRef.current);
        heartbeatTimerRef.current = null;
      }
      if (minuteAlignTimerRef.current) {
        clearTimeout(minuteAlignTimerRef.current);
        minuteAlignTimerRef.current = null;
      }
      if (clockTickRef.current) {
        clearInterval(clockTickRef.current);
        clockTickRef.current = null;
      }
    };
  }, []);

  // Update time when customDate changes while not in live mode
  useEffect(() => {
    if (!isLiveMode && customDate) {
      setCurrentTime(customDate);
      setLastSyncTimestamp(Date.now());
    }
  }, [isLiveMode, customDate]);

  // Stable civil day key: changes ONLY when crossing midnight/civil boundary in observer location or when customDate changes
  const civilDayKey = useMemo(() => {
    const d = isLiveMode ? currentTime : (customDate || currentTime);
    const civil = getCivilDateInLocation(d, location.timezone, location.ianaTimezone);
    lastKnownCivilDayRef.current = civil.dateKey;
    return civil.dateKey;
  }, [
    isLiveMode,
    currentTime,
    customDate,
    location.timezone,
    location.ianaTimezone
  ]);

  // Heavy astronomical calculation (DECOUPLED from 1-second tick)
  // ONLY recalculates when location changes, crossing midnight (civilDayKey), or on explicit sync
  const panchang: PanchangData = useMemo(() => {
    if (initialData && !isMounted && isLiveMode) {
      return initialData;
    }
    const calcDate =
      !isMounted && isLiveMode && initialTimestamp !== undefined
        ? new Date(initialTimestamp)
        : isLiveMode
          ? new Date()
          : (customDate || new Date());
    return calculatePanchang(
      calcDate,
      location,
      !isMounted && isLiveMode && initialTimestamp !== undefined
        ? calcDate
        : isLiveMode
          ? calcDate
          : calcDate,
      elevationMeters
    );
  }, [
    civilDayKey,
    location.latitude,
    location.longitude,
    location.timezone,
    location.ianaTimezone,
    elevationMeters,
    isLiveMode,
    lastSyncTimestamp,
    initialData,
    initialTimestamp,
    isMounted,
    customDate
  ]);

  const tithiResolution: DailyTithiResolution = useMemo(() => {
    const calcDate =
      !isMounted && isLiveMode && initialTimestamp !== undefined
        ? new Date(initialTimestamp)
        : isLiveMode
          ? new Date()
          : (customDate || new Date());
    return resolveDailyTithi(
      calcDate,
      location,
      calcDate,
      elevationMeters
    );
  }, [
    civilDayKey,
    location.latitude,
    location.longitude,
    location.timezone,
    location.ianaTimezone,
    elevationMeters,
    isLiveMode,
    lastSyncTimestamp,
    initialTimestamp,
    isMounted,
    customDate
  ]);

  // Guard against SSR hydration mismatch for DOM elements
  const isPreSunrise = isMounted && Boolean(tithiResolution.isPreSunrise);

  // Minute-aligned lightweight live sync (isolates 1s seconds ticker to LiveClockLeaf; pauses in background)
  useEffect(() => {
    if (!isLiveMode) return;

    const startMinuteClock = () => {
      if (clockTickRef.current || minuteAlignTimerRef.current) return;
      const now = new Date();
      setCurrentTime(now);
      const msUntilNextMinute = Math.max(500, 60000 - (now.getSeconds() * 1000 + now.getMilliseconds()));
      minuteAlignTimerRef.current = setTimeout(() => {
        minuteAlignTimerRef.current = null;
        setCurrentTime(new Date());
        clockTickRef.current = setInterval(() => {
          setCurrentTime(new Date());
        }, 60000);
      }, msUntilNextMinute);
    };

    const stopMinuteClock = () => {
      if (minuteAlignTimerRef.current) {
        clearTimeout(minuteAlignTimerRef.current);
        minuteAlignTimerRef.current = null;
      }
      if (clockTickRef.current) {
        clearInterval(clockTickRef.current);
        clockTickRef.current = null;
      }
    };

    const handleVisibility = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        stopMinuteClock();
      } else {
        stopMinuteClock();
        startMinuteClock();
      }
    };

    if (typeof document !== 'undefined') {
      if (document.visibilityState !== 'hidden') {
        startMinuteClock();
      }
      document.addEventListener('visibilitychange', handleVisibility);
    } else {
      startMinuteClock();
    }

    return () => {
      stopMinuteClock();
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibility);
      }
    };
  }, [isLiveMode]);

  // Dual Trigger System, Visibility/Online Listeners, and Clock Drift Mitigation
  useEffect(() => {
    if (!isLiveMode) return;

    // Clear previous milestone timers
    if (sunriseTimerRef.current) {
      clearTimeout(sunriseTimerRef.current);
      sunriseTimerRef.current = null;
    }
    if (tithiTimerRef.current) {
      clearTimeout(tithiTimerRef.current);
      tithiTimerRef.current = null;
    }
    if (heartbeatTimerRef.current) {
      clearInterval(heartbeatTimerRef.current);
      heartbeatTimerRef.current = null;
    }

    const nowMs = Date.now();
    lastHeartbeatTimeRef.current = nowMs;

    // Trigger 1: Upcoming Local Sunrise Timer (Civil Day Rollover)
    const nextSunriseMs = new Date(tithiResolution.nextSunrise).getTime();
    const delayToSunrise = nextSunriseMs - nowMs;

    // Cap delay within safe 32-bit signed int max (~24.8 days)
    if (delayToSunrise > 0 && delayToSunrise < 2147483647) {
      sunriseTimerRef.current = setTimeout(() => {
        forceSync();
      }, delayToSunrise + 1000);
    }

    // Trigger 2: Upcoming Current Instantaneous Tithi Conclusion Timer
    if (tithiResolution.instantaneousTithi.endTime) {
      const tithiEndMs = new Date(tithiResolution.instantaneousTithi.endTime).getTime();
      if (!isNaN(tithiEndMs)) {
        const delayToTithiEnd = tithiEndMs - nowMs;
        if (delayToTithiEnd > 0 && delayToTithiEnd < 2147483647) {
          tithiTimerRef.current = setTimeout(() => {
            forceSync();
          }, delayToTithiEnd + 1000);
        }
      }
    }

    // Trigger 3: Browser Visibility & Online Recovery Listeners
    // On foreground recovery or internet restoration, evaluate whether local Tithi state is stale
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        const checkNow = Date.now();
        const nowCivilKey = getCivilDateInLocation(
          new Date(checkNow),
          location.timezone,
          location.ianaTimezone
        ).dateKey;
        const dayRolledOver = Boolean(lastKnownCivilDayRef.current && nowCivilKey !== lastKnownCivilDayRef.current);
        const tithiEndMs = tithiResolution.instantaneousTithi.endTime
          ? new Date(tithiResolution.instantaneousTithi.endTime).getTime()
          : 0;
        const isStale =
          dayRolledOver ||
          checkNow - lastSyncTimestamp > 30000 ||
          (tithiEndMs > 0 && !isNaN(tithiEndMs) && checkNow >= tithiEndMs) ||
          (nextSunriseMs > 0 && !isNaN(nextSunriseMs) && checkNow >= nextSunriseMs);

        if (isStale) {
          forceSync();
        }
      }
    };

    const handleOnline = () => {
      const checkNow = Date.now();
      if (checkNow - lastSyncTimestamp > 30000) {
        forceSync();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('online', handleOnline);

    // Trigger 4: Clock Drift Mitigation Heartbeat (every 10 seconds)
    heartbeatTimerRef.current = setInterval(() => {
      const currentHeartbeat = Date.now();
      const expectedElapsed = 10000;
      const actualElapsed = currentHeartbeat - lastHeartbeatTimeRef.current;
      lastHeartbeatTimeRef.current = currentHeartbeat;

      const hasDrifted = Math.abs(actualElapsed - expectedElapsed) > 3000;
      const sunrisePassed = nextSunriseMs > (currentHeartbeat - actualElapsed) && currentHeartbeat >= nextSunriseMs;
      const tithiEndMs = tithiResolution.instantaneousTithi.endTime
        ? new Date(tithiResolution.instantaneousTithi.endTime).getTime()
        : null;
      const tithiEndPassed = tithiEndMs && !isNaN(tithiEndMs)
        ? (tithiEndMs > (currentHeartbeat - actualElapsed) && currentHeartbeat >= tithiEndMs)
        : false;

      if (hasDrifted || sunrisePassed || tithiEndPassed) {
        forceSync();
      }
    }, 10000);

    return () => {
      if (sunriseTimerRef.current) {
        clearTimeout(sunriseTimerRef.current);
        sunriseTimerRef.current = null;
      }
      if (tithiTimerRef.current) {
        clearTimeout(tithiTimerRef.current);
        tithiTimerRef.current = null;
      }
      if (heartbeatTimerRef.current) {
        clearInterval(heartbeatTimerRef.current);
        heartbeatTimerRef.current = null;
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('online', handleOnline);
    };
  }, [
    isLiveMode,
    tithiResolution.nextSunrise,
    tithiResolution.instantaneousTithi.endTime,
    forceSync,
    lastSyncTimestamp
  ]);

  // Trigger 5: Silent PushSubscription Synchronization On Load
  // Silently checks pushManager.getSubscription() and syncs ONLY if key differs from cached signature
  useEffect(() => {
    let isCancelled = false;

    if (
      typeof window === 'undefined' ||
      !('serviceWorker' in navigator) ||
      !('PushManager' in window)
    ) {
      return;
    }

    navigator.serviceWorker.ready
      .then((reg) => reg.pushManager.getSubscription())
      .then(async (sub) => {
        if (!sub || isCancelled) return;

        const subJson = sub.toJSON();
        const currentSignature = JSON.stringify({
          endpoint: subJson.endpoint,
          keys: subJson.keys,
          loc: `${location.latitude.toFixed(4)},${location.longitude.toFixed(4)}`
        });

        const lastSynced = safeLocalStorageGet('panchang_push_sub_signature');

        // Only call /api/push/subscribe if the key differs from the last synced value
        if (lastSynced !== currentSignature) {
          try {
            const res = await fetch('/api/push/subscribe', {
              method: 'POST',
              signal: AbortSignal.timeout(8000),
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                subscription: subJson,
                timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',
                location: {
                  latitude: location.latitude,
                  longitude: location.longitude,
                  timezone: location.timezone,
                  ianaTimezone: location.ianaTimezone,
                  name: location.name
                }
              })
            });

            if (res.ok && !isCancelled) {
              safeLocalStorageSet('panchang_push_sub_signature', currentSignature);
            }
          } catch (err: unknown) {
            console.warn('Silent background subscription sync notice:', err);
          }
        }
      })
      .catch(() => {});

    return () => {
      isCancelled = true;
    };
  }, [location.latitude, location.longitude, location.timezone]);

  return {
    currentTime,
    panchang,
    tithiResolution,
    isPreSunrise,
    isLiveMode,
    isMounted,
    lastSyncTimestamp,
    forceSync
  };
}
