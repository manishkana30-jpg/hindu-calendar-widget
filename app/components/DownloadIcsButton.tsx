'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CalendarPlus, Check } from 'lucide-react';
import { generateIcsCalendar, IcsCalendarEvent } from '@/src/lib/ics-generator';

export interface DownloadIcsButtonProps {
  events: IcsCalendarEvent[];
  filename: string;
  calendarName: string;
  label?: string;
  className?: string;
}

export function DownloadIcsButton({
  events,
  filename,
  calendarName,
  label = 'Add 2027 Schedule to Calendar (.ics)',
  className = '',
}: DownloadIcsButtonProps) {
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [downloaded, setDownloaded] = useState<boolean>(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleDownload = () => {
    if (!events.length) return;
    const icsContent = generateIcsCalendar(events, calendarName);
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const objectUrl = URL.createObjectURL(blob);

    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = filename.endsWith('.ics') ? filename : `${filename}.ics`;
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();

    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);

    setDownloaded(true);
    setStatusMessage(`Downloaded ${events.length} calendar events (.ics)`);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setDownloaded(false);
      setStatusMessage('');
    }, 3500);
  };

  return (
    <div className="inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleDownload}
        disabled={events.length === 0}
        className={
          className ||
          'inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-gradient-to-r from-emerald-600/25 to-teal-600/25 hover:from-emerald-600/35 hover:to-teal-600/35 border border-emerald-500/45 text-emerald-200 hover:text-white text-xs sm:text-sm font-bold transition-all cursor-pointer active:scale-[0.98] disabled:opacity-50'
        }
      >
        {downloaded ? (
          <Check size={15} className="text-emerald-400 shrink-0" aria-hidden="true" />
        ) : (
          <CalendarPlus size={15} className="text-emerald-400 shrink-0" aria-hidden="true" />
        )}
        <span>{label}</span>
      </button>

      <span role="status" className="text-xs font-medium text-emerald-300">
        {statusMessage}
      </span>
    </div>
  );
}
