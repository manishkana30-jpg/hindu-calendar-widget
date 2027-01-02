'use client';

import React, { useEffect } from 'react';

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    console.error('[DailyTithi GlobalError]', error);
  }, [error]);

  return (
    <html lang="en" className="dark">
      <body className="min-h-dvh bg-[#060812] text-slate-100 flex items-center justify-center p-4 font-sans antialiased">
        <div className="w-full max-w-md rounded-2xl bg-[#0b101e] border border-amber-500/30 p-6 sm:p-8 text-center space-y-4 shadow-2xl">
          <div className="w-12 h-12 mx-auto rounded-full bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-2xl">
            ॐ
          </div>
          <h1 className="text-xl font-extrabold text-amber-300 tracking-tight">
            Temporary Panchang Interrupt
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            An unexpected application error occurred while updating the astronomical view. Your saved city and alert settings remain intact.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => reset()}
              className="w-full sm:w-auto px-5 py-2.5 min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors cursor-pointer"
            >
              Retry Rendering
            </button>
            <a
              href="/calendar"
              className="w-full sm:w-auto px-5 py-2.5 min-h-[44px] rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-xs inline-flex items-center justify-center transition-colors"
            >
              Open Live Calendar
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
