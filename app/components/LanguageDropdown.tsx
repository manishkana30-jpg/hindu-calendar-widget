"use client";

import React, { useState, useRef, useEffect, useCallback, useId } from 'react';
import { createPortal } from 'react-dom';
import { usePathname, useRouter } from 'next/navigation';
import { Globe, ChevronDown, Check } from 'lucide-react';
import { useLanguage } from '@/src/context/LanguageContext';
import { SupportedLanguage } from '@/src/lib/i18n/translations';

interface Props {
  className?: string;
}

const LANG_CODE_MAP: Record<SupportedLanguage, string> = {
  en: 'ENG',
  hi: 'HIN',
  mr: 'MAR',
  gu: 'GUJ',
  sa: 'SAN',
};

const ROUTE_PREFIX_LANGS = ['hi', 'mr', 'gu'] as const;
const OVERLAY_EVENT = 'dt-overlay-open';

interface MenuCoordinates {
  top?: number;
  bottom?: number;
  right?: number;
  left?: number;
  maxHeight: number;
}

/**
 * Computes whether changing language from the current pathname should navigate
 * to an existing localized Next.js route (/hi|mr|gu/...) without causing 404s.
 */
export function resolveLocalizedRouteForLang(
  pathname: string,
  targetLang: SupportedLanguage
): string | null {
  const cleanPath = pathname || '/';
  const strippedPath = cleanPath.replace(/^\/(hi|mr|gu)(?=\/|$)/, '') || '/';

  const hasRegionalRoute =
    strippedPath === '/calendar' ||
    /^\/panchang\/[^/]+$/.test(strippedPath) ||
    /^\/vrat\/[^/]+$/.test(strippedPath) ||
    /^\/muhurat\/[^/]+$/.test(strippedPath);

  if (!hasRegionalRoute) {
    return null;
  }

  const isRegionalTarget = (ROUTE_PREFIX_LANGS as readonly string[]).includes(targetLang);
  const destination = isRegionalTarget ? `/${targetLang}${strippedPath}` : strippedPath;

  return destination !== cleanPath ? destination : null;
}

export function LanguageDropdown({ className = '' }: Props) {
  const { language, setLanguage, supportedLanguages } = useLanguage();
  const pathname = usePathname() || '/';
  const router = useRouter();

  const [isOpen, setIsOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [coords, setCoords] = useState<MenuCoordinates>({
    top: 64,
    right: 12,
    maxHeight: 340,
  });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const listboxId = useId();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger || typeof window === 'undefined') return;

    const rect = trigger.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const menuWidth = 200;
    const estHeight = 280;
    const gap = 8;
    const margin = 8;

    const next: MenuCoordinates = { maxHeight: Math.max(180, vh - margin * 2) };

    // Horizontal alignment: anchor to trigger right edge, clamping safely inside [margin, vw - margin]
    const preferredRight = vw - rect.right;
    if (vw - preferredRight - menuWidth >= margin && preferredRight >= margin) {
      next.right = preferredRight;
    } else if (rect.left + menuWidth <= vw - margin) {
      next.left = Math.max(margin, rect.left);
    } else {
      next.right = margin;
    }

    // Vertical alignment: open downward unless insufficient space below and more room above
    const spaceBelow = vh - rect.bottom - gap - margin;
    const spaceAbove = rect.top - gap - margin;
    if (spaceBelow < estHeight && spaceAbove > spaceBelow) {
      next.bottom = vh - rect.top + gap;
      next.maxHeight = Math.max(160, spaceAbove);
    } else {
      next.top = rect.bottom + gap;
      next.maxHeight = Math.max(160, spaceBelow);
    }

    setCoords(next);
  }, []);

  const closeMenu = useCallback((restoreFocus: boolean = false) => {
    setIsOpen(false);
    if (restoreFocus) {
      requestAnimationFrame(() => triggerRef.current?.focus());
    }
  }, []);

  const openMenu = useCallback(() => {
    updatePosition();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(OVERLAY_EVENT, { detail: { source: 'language' } }));
    }
    setIsOpen(true);
  }, [updatePosition]);

  const handleTriggerClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      if (isOpen) {
        closeMenu(false);
      } else {
        openMenu();
      }
    },
    [isOpen, closeMenu, openMenu]
  );

  // Close when another overlay/dropdown (e.g. City Search Modal or City Select) opens
  useEffect(() => {
    const handleOtherOverlay = (e: Event) => {
      const custom = e as CustomEvent<{ source?: string }>;
      if (custom.detail?.source && custom.detail.source !== 'language') {
        setIsOpen(false);
      }
    };
    window.addEventListener(OVERLAY_EVENT, handleOtherOverlay);
    return () => window.removeEventListener(OVERLAY_EVENT, handleOtherOverlay);
  }, []);

  // Close cleanly when pathname changes after route navigation
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  // Outside click, Escape, scroll/resize repositioning, and keyboard option navigation
  useEffect(() => {
    if (!isOpen) return;

    updatePosition();

    const handlePointerDownOutside = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (triggerRef.current?.contains(target) || panelRef.current?.contains(target)) {
        return;
      }
      setIsOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeMenu(true);
        return;
      }

      if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Home' || event.key === 'End') {
        const items = optionRefs.current.filter((el): el is HTMLButtonElement => Boolean(el));
        if (!items.length) return;
        event.preventDefault();
        const activeIdx = items.findIndex((el) => el === document.activeElement);
        let nextIdx = 0;
        if (event.key === 'ArrowDown') {
          nextIdx = activeIdx >= 0 ? (activeIdx + 1) % items.length : 0;
        } else if (event.key === 'ArrowUp') {
          nextIdx = activeIdx > 0 ? activeIdx - 1 : items.length - 1;
        } else if (event.key === 'End') {
          nextIdx = items.length - 1;
        }
        items[nextIdx]?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDownOutside);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDownOutside);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isOpen, updatePosition, closeMenu]);

  const currentOption =
    supportedLanguages.find((l) => l.code === language) || supportedLanguages[0];
  const shortLangCode =
    LANG_CODE_MAP[language] || (currentOption.label || language).slice(0, 3).toUpperCase();

  const handleSelect = useCallback(
    (code: SupportedLanguage) => {
      setLanguage(code);
      setIsOpen(false);
      const nextRoute = resolveLocalizedRouteForLang(pathname, code);
      if (nextRoute) {
        router.push(nextRoute);
      }
    },
    [setLanguage, pathname, router]
  );

  const dropdownMenuNode =
    isOpen && isMounted ? (
      <div
        ref={panelRef}
        id={listboxId}
        role="listbox"
        aria-label="Language options"
        style={{
          position: 'fixed',
          top: coords.top !== undefined ? `${coords.top}px` : undefined,
          bottom: coords.bottom !== undefined ? `${coords.bottom}px` : undefined,
          left: coords.left !== undefined ? `${coords.left}px` : undefined,
          right: coords.right !== undefined ? `${coords.right}px` : undefined,
          maxHeight: `${coords.maxHeight}px`,
        }}
        className="w-52 max-w-[calc(100vw-16px)] overflow-y-auto rounded-xl bg-[#0c1427]/95 border border-[#233152] shadow-[0_18px_45px_rgba(0,0,0,0.88)] py-1.5 z-[110] backdrop-blur-xl"
      >
        <div className="px-3 py-1.5 text-[10px] font-mono uppercase tracking-wider text-neutral-400 border-b border-[#1b2642]">
          Language • भाषा
        </div>
        <div className="py-1">
          {supportedLanguages.map((opt, idx) => {
            const isSelected = opt.code === language;
            const codeBadge =
              LANG_CODE_MAP[opt.code] || opt.code.slice(0, 3).toUpperCase();
            return (
              <button
                key={opt.code}
                ref={(el) => {
                  optionRefs.current[idx] = el;
                }}
                role="option"
                aria-selected={isSelected}
                type="button"
                onClick={() => handleSelect(opt.code)}
                className={`w-full text-left px-3 py-2.5 min-h-[44px] text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:bg-[#1a2848] ${
                  isSelected
                    ? 'bg-orange-500/15 text-orange-300 font-semibold'
                    : 'text-neutral-200 hover:bg-[#16223e] hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono text-[10px] font-bold text-orange-400 px-1.5 py-0.5 rounded bg-orange-500/10 border border-orange-500/25 shrink-0">
                    {codeBadge}
                  </span>
                  <div className="flex flex-col min-w-0 py-0.5">
                    <span className="font-medium text-[13px] leading-snug break-words">
                      {opt.nativeName}
                    </span>
                    <span className="text-[10px] text-neutral-400 leading-normal">
                      {opt.label}
                    </span>
                  </div>
                </div>
                {isSelected && (
                  <Check size={14} className="text-orange-400 shrink-0 ml-1" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    ) : null;

  return (
    <div className={`relative inline-block text-left ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        onClick={handleTriggerClick}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-label="Select Language"
        title={`Language: ${currentOption.label} (${shortLangCode})`}
        className={`bg-[#11192e] hover:bg-[#18233f] active:bg-[#1c294a] border ${
          isOpen ? 'border-orange-400/70 bg-[#18233f]' : 'border-[#233152]'
        } text-neutral-100 text-xs rounded-xl px-2.5 py-2 inline-flex items-center gap-1.5 cursor-pointer shadow-sm transition-all duration-150 select-none min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400`}
      >
        <Globe size={14} className="text-orange-400 shrink-0" aria-hidden="true" />
        <span className="font-bold tracking-wider font-mono text-neutral-200 uppercase text-xs">
          {shortLangCode}
        </span>
        <ChevronDown
          size={12}
          aria-hidden="true"
          className={`text-neutral-400 transition-transform duration-200 shrink-0 ${
            isOpen ? 'rotate-180 text-orange-400' : ''
          }`}
        />
      </button>

      {isMounted && dropdownMenuNode ? createPortal(dropdownMenuNode, document.body) : null}
    </div>
  );
}
