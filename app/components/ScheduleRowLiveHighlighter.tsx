"use client";

import React, { useEffect, useState } from 'react';

function getClientTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

interface ScheduleTableRowProps {
  isoDate: string;
  allIsoDates: string[];
  className?: string;
  children: React.ReactNode;
}

/**
 * Hydration-safe table row wrapper that reads the visitor's real current date inside
 * useEffect after mount to dim past dates and highlight the next upcoming occurrence.
 */
export function ScheduleTableRow({
  isoDate,
  allIsoDates,
  className = 'hover:bg-[#11192e] transition-colors group',
  children,
}: ScheduleTableRowProps) {
  const [todayIso, setTodayIso] = useState<string | null>(null);

  useEffect(() => {
    setTodayIso(getClientTodayIso());
  }, []);

  let rowStateClass = '';
  if (todayIso) {
    const nextIso = allIsoDates.find((d) => d >= todayIso) || null;
    if (isoDate < todayIso) {
      rowStateClass = 'opacity-55 hover:opacity-90';
    } else if (isoDate === nextIso) {
      rowStateClass = 'bg-amber-500/[0.06]';
    }
  }

  return <tr className={`${className} ${rowStateClass}`.trim()}>{children}</tr>;
}

interface ScheduleRowBadgeProps {
  isoDate: string;
  allIsoDates: string[];
}

/**
 * Hydration-safe badge displaying "Today" or "Next Upcoming" strictly after client mount.
 */
export function ScheduleRowBadge({ isoDate, allIsoDates }: ScheduleRowBadgeProps) {
  const [todayIso, setTodayIso] = useState<string | null>(null);

  useEffect(() => {
    setTodayIso(getClientTodayIso());
  }, []);

  if (!todayIso) return null;

  const nextIso = allIsoDates.find((d) => d >= todayIso) || null;

  if (isoDate === todayIso) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-bold uppercase tracking-wide ml-1.5">
        Today
      </span>
    );
  }

  if (isoDate === nextIso) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/45 text-amber-300 text-[10px] font-bold uppercase tracking-wide ml-1.5">
        Next Upcoming
      </span>
    );
  }

  return null;
}
