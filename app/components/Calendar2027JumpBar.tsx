'use client';

import React, { useEffect, useState } from 'react';
import { Calendar, Compass } from 'lucide-react';

const MONTHS_SHORT = [
  { num: 1, label: 'Jan' },
  { num: 2, label: 'Feb' },
  { num: 3, label: 'Mar' },
  { num: 4, label: 'Apr' },
  { num: 5, label: 'May' },
  { num: 6, label: 'Jun' },
  { num: 7, label: 'Jul' },
  { num: 8, label: 'Aug' },
  { num: 9, label: 'Sep' },
  { num: 10, label: 'Oct' },
  { num: 11, label: 'Nov' },
  { num: 12, label: 'Dec' },
];

export function Calendar2027JumpBar() {
  const [currentMonth2027, setCurrentMonth2027] = useState<number | null>(null);

  useEffect(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    // Highlight current month in 2027, or January when viewing pre-2027
    if (year === 2027) {
      setCurrentMonth2027(month);
    } else {
      setCurrentMonth2027(1);
    }
  }, []);

  const handleJumpToCurrent = () => {
    const targetMonth = currentMonth2027 || 1;
    const id = `month-2027-${String(targetMonth).padStart(2, '0')}`;
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <nav
      aria-label="2027 month navigation"
      className="sticky top-16 z-30 p-2.5 sm:p-3 rounded-2xl bg-[#090e1a]/95 backdrop-blur-xl border border-[#1e2d4f] shadow-lg flex flex-wrap items-center justify-between gap-2"
    >
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar max-w-full py-0.5">
        {MONTHS_SHORT.map((m) => {
          const isCurrent = currentMonth2027 === m.num;
          const anchor = `#month-2027-${String(m.num).padStart(2, '0')}`;
          return (
            <a
              key={m.num}
              href={anchor}
              className={`px-2.5 py-1.5 min-h-[36px] inline-flex items-center justify-center rounded-xl text-xs font-semibold transition-colors shrink-0 ${
                isCurrent
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/45'
                  : 'text-neutral-300 hover:text-white hover:bg-[#131d36]'
              }`}
            >
              {m.label}
            </a>
          );
        })}
      </div>

      <button
        type="button"
        onClick={handleJumpToCurrent}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl bg-gradient-to-r from-amber-500/20 to-orange-500/20 hover:from-amber-500/30 hover:to-orange-500/30 border border-amber-500/40 text-amber-200 text-xs font-bold transition-all cursor-pointer shrink-0"
      >
        <Compass size={13} className="text-amber-400" aria-hidden="true" />
        <Calendar size={13} className="sr-only" aria-hidden="true" />
        <span>
          {currentMonth2027
            ? `Jump to ${MONTHS_SHORT[currentMonth2027 - 1].label} 2027`
            : 'Jump to Month'}
        </span>
      </button>
    </nav>
  );
}
