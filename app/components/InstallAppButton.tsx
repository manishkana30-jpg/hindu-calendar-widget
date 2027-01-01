'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { ArrowDownToLine, Share, Smartphone, X } from 'lucide-react';
import { usePwaInstall } from '@/src/hooks/usePwaInstall';

export interface InstallAppButtonProps {
  className?: string;
}

export function InstallAppButton({ className = '' }: InstallAppButtonProps) {
  const {
    canInstall,
    isInstalled,
    isStandalone,
    isIOS,
    isMounted,
    deferredPrompt,
    promptInstall,
  } = usePwaInstall();

  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();

  // If the installed PWA launched directly into /calendar (bypassing /),
  // mark cold-start handled so tapping "About Tithi" (/) is not redirected back.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

    if (standalone) {
      try {
        window.sessionStorage.setItem('dt_pwa_boot_handled', '1');
      } catch {
        // Ignore storage errors in private browsing
      }
    }
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isHelpOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isHelpOpen && dialog.open) {
      dialog.close();
    }
  }, [isHelpOpen]);

  // Progressive fallback light-dismiss for Safari (which lacks closedby="any")
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, [isMounted]);

  if (!isMounted || !canInstall || isInstalled || isStandalone) {
    return null;
  }

  const handleClick = async () => {
    if (deferredPrompt && !isIOS) {
      const accepted = await promptInstall();
      if (!accepted) return;
      return;
    }
    setIsHelpOpen(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center gap-1.5 rounded-full border border-sky-500/40 bg-sky-950/75 px-3 py-1.5 text-xs font-semibold text-sky-200 transition-all hover:border-sky-400/70 hover:bg-sky-900/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 shrink-0 ${className}`}
        aria-label="Install App"
        title="Install Daily Tithi App"
      >
        <ArrowDownToLine className="h-3.5 w-3.5 text-sky-400 shrink-0" aria-hidden="true" />
        <span>Install App</span>
      </button>

      <dialog
        ref={dialogRef}
        id={`${titleId}-dialog`}
        aria-labelledby={titleId}
        {...({ closedby: 'any' } as Record<string, string>)}
        onClose={() => setIsHelpOpen(false)}
        className="m-auto w-[min(92vw,24rem)] rounded-2xl border border-amber-500/30 bg-slate-950 p-5 text-slate-100 shadow-2xl overscroll-contain backdrop:bg-slate-950/75 backdrop:backdrop-blur-sm"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-300 shrink-0">
              {isIOS ? (
                <Share className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Smartphone className="h-4 w-4" aria-hidden="true" />
              )}
            </span>
            <h1 id={titleId} className="text-base font-bold text-white">
              Install Daily Tithi
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setIsHelpOpen(false)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 shrink-0"
            aria-label="Close install instructions"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          {isIOS
            ? 'Tap Share → Add to Home Screen to launch Daily Tithi directly into the Calendar.'
            : 'Use your browser’s Install or “Add to Home screen” menu option to launch Daily Tithi directly into the Calendar.'}
        </p>

        <div className="mt-4 flex justify-end">
          <form method="dialog">
            <button
              type="submit"
              autoFocus
              className="inline-flex items-center justify-center rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              Got it
            </button>
          </form>
        </div>
      </dialog>
    </>
  );
}

export default InstallAppButton;
