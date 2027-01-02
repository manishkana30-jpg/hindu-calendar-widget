'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, Share2 } from 'lucide-react';
import { SupportedLanguage } from '@/src/lib/i18n/translations';

export interface ShareCardPayload {
  cityName: string;
  isoDate: string;
  displayDate: string;
  weekday: string;
  tithiName: string;
  tithiEnds: string;
  nakshatra: string;
  masa: string;
  sunrise: string;
  sunset: string;
  rahuKaal: string;
  abhijitMuhurat: string;
  lang: SupportedLanguage;
}

export interface SharePanchangCardButtonProps {
  payload: ShareCardPayload;
  compact?: boolean;
  className?: string;
}

const CARD_FONT_STACK =
  '"Noto Sans Devanagari", "Noto Serif Devanagari", "Noto Sans Gujarati", "Nirmala UI", "Kohinoor Devanagari", "Mangal", system-ui, -apple-system, sans-serif';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  initialFont: string,
  minSize: number = 22
) {
  let fontStr = initialFont;
  const match = initialFont.match(/^(\w+\s+)?(\d+)px\s+(.+)$/);
  if (match) {
    const weight = match[1] || '';
    let size = Number(match[2]);
    const family = match[3];
    ctx.font = fontStr;
    while (ctx.measureText(text).width > maxWidth && size > minSize) {
      size -= 2;
      fontStr = `${weight}${size}px ${family}`;
      ctx.font = fontStr;
    }
  } else {
    ctx.font = fontStr;
  }
  ctx.fillText(text, x, y, maxWidth);
}

/**
 * Generates a pure vector 1080x1080 PNG Blob client-side with zero external network images.
 */
async function renderPanchangPngBlob(data: ShareCardPayload): Promise<Blob> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1080;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D Canvas context unavailable');
  }

  // Background deep observatory gradient
  const bg = ctx.createLinearGradient(0, 0, 1080, 1080);
  bg.addColorStop(0, '#050814');
  bg.addColorStop(0.5, '#0b1228');
  bg.addColorStop(1, '#120b05');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, 1080);

  // Warm solar top glow
  const glow = ctx.createRadialGradient(540, 180, 40, 540, 180, 560);
  glow.addColorStop(0, 'rgba(245, 158, 11, 0.24)');
  glow.addColorStop(0.6, 'rgba(234, 88, 12, 0.08)');
  glow.addColorStop(1, 'rgba(5, 8, 20, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1080, 1080);

  // Outer card frame
  drawRoundedRect(ctx, 42, 42, 996, 996, 38);
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.42)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Brand top row
  ctx.fillStyle = '#fbbf24';
  ctx.font = `700 28px ${CARD_FONT_STACK}`;
  ctx.fillText('DAILY TITHI • VEDIC PANCHANG', 88, 116);

  // Location pill on top right
  const cityBadge = `${data.cityName}`;
  ctx.font = `700 24px ${CARD_FONT_STACK}`;
  const badgeMetrics = ctx.measureText(cityBadge);
  const badgeW = Math.min(400, badgeMetrics.width + 52);
  drawRoundedRect(ctx, 992 - badgeW, 78, badgeW, 54, 27);
  ctx.fillStyle = 'rgba(245, 158, 11, 0.16)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.48)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fde68a';
  fitText(ctx, cityBadge, 992 - badgeW + 26, 114, badgeW - 52, `700 24px ${CARD_FONT_STACK}`, 18);

  // Date & Weekday Header
  ctx.fillStyle = '#ffffff';
  fitText(
    ctx,
    `${data.displayDate} • ${data.weekday}`,
    88,
    182,
    904,
    `800 38px ${CARD_FONT_STACK}`,
    26
  );

  ctx.fillStyle = '#94a3b8';
  fitText(ctx, data.masa, 88, 226, 904, `600 26px ${CARD_FONT_STACK}`, 20);

  // Hero Udaya Tithi Panel
  drawRoundedRect(ctx, 82, 266, 916, 232, 30);
  const tithiGrad = ctx.createLinearGradient(82, 266, 998, 498);
  tithiGrad.addColorStop(0, 'rgba(245, 158, 11, 0.22)');
  tithiGrad.addColorStop(1, 'rgba(15, 23, 42, 0.85)');
  ctx.fillStyle = tithiGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = '#fbbf24';
  ctx.font = `700 22px ${CARD_FONT_STACK}`;
  ctx.fillText('UDAYA TITHI', 120, 318);

  ctx.fillStyle = '#ffffff';
  fitText(ctx, data.tithiName, 120, 392, 840, `800 56px ${CARD_FONT_STACK}`, 34);

  ctx.fillStyle = '#fde68a';
  fitText(ctx, `Ends: ${data.tithiEnds}`, 120, 456, 840, `600 28px ${CARD_FONT_STACK}`, 22);

  // Nakshatra strip
  drawRoundedRect(ctx, 82, 526, 916, 86, 22);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#38bdf8';
  ctx.font = `700 22px ${CARD_FONT_STACK}`;
  ctx.fillText('NAKSHATRA', 120, 578);

  ctx.fillStyle = '#f8fafc';
  fitText(ctx, data.nakshatra, 330, 578, 630, `700 30px ${CARD_FONT_STACK}`, 22);

  // 4-Cell Timings Grid (Sunrise, Sunset, Rahu Kaal, Abhijit)
  const cells = [
    {
      label: 'LOCAL SUNRISE',
      value: data.sunrise,
      accent: '#fbbf24',
      border: 'rgba(245, 158, 11, 0.4)',
      bg: 'rgba(28, 18, 2, 0.85)',
      x: 82,
      y: 642,
    },
    {
      label: 'LOCAL SUNSET',
      value: data.sunset,
      accent: '#fb923c',
      border: 'rgba(249, 115, 22, 0.4)',
      bg: 'rgba(26, 12, 8, 0.85)',
      x: 554,
      y: 642,
    },
    {
      label: 'RAHU KAAL (AVOID)',
      value: data.rahuKaal,
      accent: '#fb7185',
      border: 'rgba(244, 63, 94, 0.45)',
      bg: 'rgba(28, 5, 12, 0.88)',
      x: 82,
      y: 806,
    },
    {
      label: 'ABHIJIT MUHURAT',
      value: data.abhijitMuhurat,
      accent: '#34d399',
      border: 'rgba(16, 185, 129, 0.45)',
      bg: 'rgba(2, 26, 18, 0.88)',
      x: 554,
      y: 806,
    },
  ];

  for (const cell of cells) {
    drawRoundedRect(ctx, cell.x, cell.y, 444, 140, 24);
    ctx.fillStyle = cell.bg;
    ctx.fill();
    ctx.strokeStyle = cell.border;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = cell.accent;
    ctx.font = `700 20px ${CARD_FONT_STACK}`;
    ctx.fillText(cell.label, cell.x + 28, cell.y + 46);

    ctx.fillStyle = '#ffffff';
    fitText(ctx, cell.value, cell.x + 28, cell.y + 104, 388, `800 34px ${CARD_FONT_STACK}`, 22);
  }

  // Footer
  ctx.fillStyle = '#94a3b8';
  ctx.font = `600 22px ${CARD_FONT_STACK}`;
  ctx.fillText('dailytithi.com • Sunrise-Adjusted Vedic Almanac', 88, 1002);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to generate PNG blob'));
    }, 'image/png');
  });
}

export function SharePanchangCardButton({
  payload,
  compact = false,
  className = '',
}: SharePanchangCardButtonProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [sharedOk, setSharedOk] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const announce = (msg: string) => {
    setSharedOk(true);
    setStatusMessage(msg);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setSharedOk(false);
      setStatusMessage('');
    }, 3500);
  };

  const handleShareCard = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isGenerating) return;
    setIsGenerating(true);

    try {
      const blob = await renderPanchangPngBlob(payload);
      const citySlug = payload.cityName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'city';
      const fileName = `dailytithi-panchang-${citySlug}-${payload.isoDate}.png`;
      const file = new File([blob], fileName, { type: 'image/png' });

      const navWithShare = navigator as Navigator & {
        canShare?: (data?: ShareData) => boolean;
      };

      if (
        typeof navWithShare.share === 'function' &&
        typeof navWithShare.canShare === 'function' &&
        navWithShare.canShare({ files: [file] })
      ) {
        try {
          await navWithShare.share({
            files: [file],
            title: `Aaj Ka Panchang — ${payload.cityName}`,
            text: `Daily Tithi Panchang (${payload.displayDate}): ${payload.tithiName}. https://dailytithi.com/calendar`,
          });
          announce('Shared Panchang card!');
          return;
        } catch (err: unknown) {
          if ((err as Error)?.name === 'AbortError') return;
        }
      }

      // Desktop / fallback instant PNG download
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);

      announce('Panchang image card saved! Attach on WhatsApp.');
    } catch {
      announce('Could not render image card in this browser.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="relative inline-flex items-center gap-1.5 shrink-0">
      <button
        type="button"
        onClick={handleShareCard}
        disabled={isGenerating}
        title="Download or share 1080x1080 Aaj Ka Panchang PNG card"
        aria-label="Share Aaj Ka Panchang Image Card"
        className={
          className ||
          `min-h-[44px] ${
            compact ? 'px-2.5' : 'px-3.5'
          } py-2 rounded-xl inline-flex items-center justify-center gap-1.5 bg-slate-900/90 hover:bg-slate-800/90 border border-emerald-500/40 hover:border-emerald-400 text-emerald-200 hover:text-white text-xs font-bold transition-all shadow-sm active:scale-95 cursor-pointer disabled:opacity-60`
        }
      >
        {sharedOk ? (
          <Check size={15} className="text-emerald-400 shrink-0" aria-hidden="true" />
        ) : (
          <Share2 size={15} className="text-emerald-400 shrink-0" aria-hidden="true" />
        )}
        <span className={compact ? 'hidden sm:inline' : ''}>
          {isGenerating ? 'Rendering...' : 'Share Card'}
        </span>
      </button>

      {statusMessage && (
        <span
          role="status"
          className="absolute -top-9 left-0 z-50 whitespace-nowrap px-2.5 py-1 rounded-lg bg-emerald-950/95 border border-emerald-500/50 text-emerald-200 text-[10px] font-medium shadow-xl pointer-events-none"
        >
          {statusMessage}
        </span>
      )}
    </div>
  );
}
