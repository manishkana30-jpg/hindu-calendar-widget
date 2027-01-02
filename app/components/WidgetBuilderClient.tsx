'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, Code2, Copy, ExternalLink } from 'lucide-react';
import { CITIES } from '@/src/lib/cities';

type EmbedTheme = 'light' | 'dark';
type EmbedLang = 'en' | 'hi' | 'mr' | 'gu';

const THEME_OPTIONS: Array<{ value: EmbedTheme; label: string }> = [
  { value: 'light', label: 'Light (Clean White)' },
  { value: 'dark', label: 'Dark (Observatory)' },
];

const LANG_OPTIONS: Array<{ value: EmbedLang; label: string }> = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'हिन्दी (Hindi)' },
  { value: 'mr', label: 'मराठी (Marathi)' },
  { value: 'gu', label: 'ગુજરાતી (Gujarati)' },
];

export function WidgetBuilderClient() {
  const [city, setCity] = useState<string>('delhi');
  const [theme, setTheme] = useState<EmbedTheme>('light');
  const [lang, setLang] = useState<EmbedLang>('en');

  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [statusAnnouncement, setStatusAnnouncement] = useState<string>('');
  const statusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const codeId = useId();

  useEffect(() => {
    return () => {
      if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
    };
  }, []);

  const previewPath = useMemo(
    () => `/embed?city=${encodeURIComponent(city)}&theme=${theme}&lang=${lang}`,
    [city, theme, lang]
  );

  const productionSrc = `https://dailytithi.com${previewPath}`;

  const embedCode = useMemo(
    () =>
      `<div style="max-width:360px;margin:0 auto;">\n` +
      `  <iframe\n` +
      `    src="${productionSrc}"\n` +
      `    width="100%"\n` +
      `    height="340"\n` +
      `    style="border:0;border-radius:16px;overflow:hidden;"\n` +
      `    title="Daily Tithi Live Vedic Panchang Widget"\n` +
      `    loading="lazy">\n` +
      `  </iframe>\n` +
      `</div>`,
    [productionSrc]
  );

  const handleCopy = async () => {
    const showStatus = (ok: boolean) => {
      setCopyStatus(ok ? 'copied' : 'failed');
      setStatusAnnouncement(ok ? 'Copied' : 'Copy failed');
      if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
      statusTimerRef.current = setTimeout(() => {
        setCopyStatus('idle');
        setStatusAnnouncement('');
      }, 2200);
    };

    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(embedCode);
        showStatus(true);
        return;
      }
      throw new Error('Clipboard API unavailable');
    } catch {
      try {
        const prev = document.activeElement as HTMLElement | null;
        const ta = document.createElement('textarea');
        ta.value = embedCode;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        prev?.focus({ preventScroll: true });
        showStatus(ok);
      } catch {
        showStatus(false);
      }
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Configuration & Code Output */}
      <div className="lg:col-span-7 p-4 sm:p-6 rounded-3xl bg-[#090e1a] border border-amber-500/30 shadow-xl space-y-5">
        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
          <Code2 size={18} className="text-amber-400" aria-hidden="true" />
          <h2 className="text-lg sm:text-xl font-bold text-white font-outfit">
            Configure Your Temple / Blog Widget
          </h2>
        </div>

        <div className="space-y-4">
          {/* City Select (6+ options -> select) */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="widget-builder-city" className="text-xs font-semibold text-neutral-200">
              Default City Horizon
            </label>
            <select
              id="widget-builder-city"
              name="city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full px-3 py-2.5 min-h-[44px] rounded-xl bg-[#070b16] border border-[#233152] focus:border-amber-400 text-sm text-white focus:outline-none focus:ring-2 focus:ring-amber-400/50"
            >
              {CITIES.map((c) => (
                <option key={c.slug} value={c.slug} className="bg-[#0b1222] text-white">
                  {c.name} ({c.country === 'India' ? c.state : c.country})
                </option>
              ))}
            </select>
          </div>

          {/* Theme Radios (2 options -> visible radios per Modern Web Guidance) */}
          <fieldset className="space-y-2">
            <legend className="text-xs font-semibold text-neutral-200">Widget Theme</legend>
            <div className="flex flex-wrap gap-3">
              {THEME_OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  className={`inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[44px] rounded-xl border text-xs sm:text-sm font-medium cursor-pointer transition-colors ${
                    theme === opt.value
                      ? 'bg-amber-500/15 border-amber-400 text-amber-200'
                      : 'bg-[#070b16] border-[#233152] text-neutral-300 hover:border-amber-500/40'
                  }`}
                >
                  <input
                    type="radio"
                    name="widgetTheme"
                    value={opt.value}
                    checked={theme === opt.value}
                    onChange={() => setTheme(opt.value)}
                    className="accent-amber-400"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {/* Language Radios (4 options -> visible radios per Modern Web Guidance) */}
          <fieldset className="space-y-2">
            <legend className="text-xs font-semibold text-neutral-200">Widget Language</legend>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {LANG_OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  className={`inline-flex items-center gap-2 px-3 py-2.5 min-h-[44px] rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                    lang === opt.value
                      ? 'bg-emerald-500/15 border-emerald-400 text-emerald-200'
                      : 'bg-[#070b16] border-[#233152] text-neutral-300 hover:border-emerald-500/40'
                  }`}
                >
                  <input
                    type="radio"
                    name="widgetLang"
                    value={opt.value}
                    checked={lang === opt.value}
                    onChange={() => setLang(opt.value)}
                    className="accent-emerald-400"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        {/* Copyable HTML Snippet */}
        <div className="space-y-2 pt-2 border-t border-white/10">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <label htmlFor={codeId} className="text-xs font-semibold text-neutral-200">
              Responsive Embed HTML Code
            </label>

            <div className="inline-flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                data-copied={copyStatus === 'copied' ? '' : undefined}
                data-failed={copyStatus === 'failed' ? '' : undefined}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 text-slate-950 text-xs font-extrabold cursor-pointer active:scale-95 transition-all"
              >
                {copyStatus === 'copied' ? (
                  <Check size={14} aria-hidden="true" />
                ) : (
                  <Copy size={14} aria-hidden="true" />
                )}
                <span>Copy Embed Code</span>
              </button>
              <span role="status" className="text-xs font-semibold text-emerald-300 min-w-[54px]">
                {statusAnnouncement}
              </span>
            </div>
          </div>

          <textarea
            id={codeId}
            readOnly
            rows={9}
            value={embedCode}
            aria-label="Embed iframe HTML snippet"
            className="w-full p-3.5 rounded-2xl bg-[#050811] border border-[#1e2d4f] font-mono text-xs text-emerald-200 leading-relaxed focus:outline-none focus:ring-2 focus:ring-amber-400/50"
          />
        </div>
      </div>

      {/* Live Preview */}
      <div className="lg:col-span-5 p-4 sm:p-6 rounded-3xl bg-[#090e1a] border border-[#1e2d4f] shadow-xl space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base sm:text-lg font-bold text-white font-outfit">Live Iframe Preview</h2>
          <a
            href={previewPath}
            target="_blank"
            rel="noopener"
            className="inline-flex items-center gap-1 text-xs text-amber-300 hover:underline font-semibold"
          >
            <span>Open Embed URL</span>
            <ExternalLink size={12} aria-hidden="true" />
          </a>
        </div>

        <div className="w-full flex justify-center rounded-2xl bg-[#050811] border border-dashed border-[#233152] p-3">
          <iframe
            src={previewPath}
            width={340}
            height={340}
            title="Daily Tithi Live Vedic Panchang Widget Preview"
            className="w-full max-w-[340px] h-[340px] rounded-2xl border-0 overflow-hidden"
          />
        </div>
      </div>
    </div>
  );
}
