"use client";

import React, { useEffect, useState } from 'react';

interface LiveClockLeafProps {
  timezone: string;
  localeCode: string;
  initialDisplayTime: string;
  isLiveMode: boolean;
  className?: string;
}

function formatLiveClock(date: Date, localeCode: string, timezone: string): string | null {
  try {
    return new Intl.DateTimeFormat(localeCode, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
      timeZone: timezone,
    }).format(date);
  } catch {
    return null;
  }
}

/**
 * Isolated 1-second clock leaf so ticking seconds never force full-tree
 * re-renders of the 6-card Panchang dashboard.
 */
export function LiveClockLeaf({
  timezone,
  localeCode,
  initialDisplayTime,
  isLiveMode,
  className = '',
}: LiveClockLeafProps) {
  const [timeText, setTimeText] = useState<string>(initialDisplayTime);

  useEffect(() => {
    if (!isLiveMode) {
      setTimeText(initialDisplayTime);
      return;
    }

    const updateNow = () => {
      const formatted = formatLiveClock(new Date(), localeCode, timezone);
      if (formatted) {
        setTimeText(formatted);
      }
    };

    updateNow();

    let timerId: ReturnType<typeof setInterval> | null = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return;
      }
      updateNow();
    }, 1000);

    const handleVisibilityChange = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        updateNow();
      }
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange);
    }

    return () => {
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      }
    };
  }, [isLiveMode, timezone, localeCode, initialDisplayTime]);

  const renderedText = isLiveMode ? timeText : initialDisplayTime;

  return (
    <span
      className={className}
      aria-live="off"
      suppressHydrationWarning
    >
      {renderedText}
    </span>
  );
}
