"use client";

import React from 'react';
import Link from 'next/link';
import { Sparkles, ArrowRight, Calendar, Compass } from 'lucide-react';
import { useLanguage } from '@/src/context/LanguageContext';
import { AboutTithiVideoCard } from './AboutTithiVideoCard';

export interface AboutTithiHeroProps {
  hasPoster?: boolean;
}

export function AboutTithiHero({ hasPoster = true }: AboutTithiHeroProps) {
  const { isHindi } = useLanguage();

  return (
    <section
      aria-labelledby="about-tithi-heading"
      className="relative p-4 sm:p-6 lg:p-8 rounded-3xl bg-gradient-to-br from-[#0e1629]/95 via-[#090e1a]/95 to-[#160d04]/95 border border-amber-500/30 shadow-[0_0_40px_rgba(245,158,11,0.08)] backdrop-blur-xl"
    >
      <div className="grid grid-cols-[112px_minmax(0,1fr)] sm:grid-cols-[180px_minmax(0,1fr)] lg:grid-cols-[240px_minmax(0,1fr)] items-start gap-x-4 gap-y-4 sm:gap-x-6 lg:gap-x-8">
        {/* 1:1 Video pinned strictly on the left across all viewports */}
        <div className="col-start-1 row-start-1 sm:row-span-2 w-full">
          <AboutTithiVideoCard hasPoster={hasPoster} />
        </div>

        {/* Eyebrow + H1 */}
        <div className="col-start-2 row-start-1 min-w-0">
          <div className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 text-[10px] sm:text-xs font-mono font-semibold uppercase tracking-wider mb-2 sm:mb-3 max-w-full">
            <Sparkles size={12} className="text-amber-400 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {isHindi ? 'वैदिक तिथि एवं पंचांग गाइड' : 'Vedic Tithi Guide'}
            </span>
          </div>

          <h1
            id="about-tithi-heading"
            className="font-outfit text-[clamp(1.25rem,4vw,2.65rem)] font-extrabold tracking-tight text-white leading-[1.15] break-words"
          >
            {isHindi ? (
              <>
                <span className="font-devanagari">वैदिक तिथि क्या है</span>{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-orange-400 to-amber-500 font-devanagari">
                  और सूर्योदय से पंचांग क्यों बदलता है?
                </span>
              </>
            ) : (
              <>
                What Is a Vedic Tithi{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-400 to-orange-500">
                  &amp; Why Sunrise Changes Every Timing
                </span>
              </>
            )}
          </h1>
        </div>

        {/* Intro copy + verified CTAs */}
        <div className="col-span-2 row-start-2 sm:col-span-1 sm:col-start-2 min-w-0 space-y-4">
          <p className="text-xs sm:text-sm md:text-base text-neutral-300 leading-relaxed">
            {isHindi
              ? 'वैदिक पंचांग में एक तिथि सूर्य और चंद्रमा के बीच 12° कोणीय अंतर से बनती है। पश्चिमी घड़ियों की तरह रात 12 बजे के बजाय, धर्मशास्त्र (निर्णयसिन्धु) स्थानीय सूर्योदय की उदया तिथि से ही व्रत, पर्व, राहु काल और शुभ मुहूर्त तय करता है।'
              : 'Unlike fixed 24-hour midnight dates, a Vedic Tithi advances each time the Moon outpaces the Sun by 12° of celestial longitude. Because Dharma Shastra anchors civil days to your city’s local sunrise (Udaya Tithi), fasting dates, Rahu Kaal, and Choghadiya shift dynamically by geography.'}
          </p>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <Link
              href="/calendar"
              className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 min-h-[44px] rounded-xl bg-gradient-to-r from-amber-400 via-orange-400 to-amber-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 text-xs sm:text-sm font-extrabold shadow-[0_6px_22px_rgba(245,158,11,0.34)] transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#090e1a]"
            >
              <span>{isHindi ? 'पंचांग कैलेंडर खोलें' : 'Open Calendar'}</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>

            <Link
              href="/vrat/ekadashi-vrat"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#11192e] hover:bg-[#172340] border border-[#233152] hover:border-amber-500/40 text-neutral-200 hover:text-amber-300 text-xs sm:text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <Calendar size={14} className="text-amber-400 shrink-0" aria-hidden="true" />
              <span>{isHindi ? 'एकादशी एवं पारण नियम' : 'Ekadashi & Parana Rules'}</span>
            </Link>

            <Link
              href="/muhurat/griha-pravesh"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#11192e] hover:bg-[#172340] border border-[#233152] hover:border-emerald-500/40 text-neutral-200 hover:text-emerald-300 text-xs sm:text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <Compass size={14} className="text-emerald-400 shrink-0" aria-hidden="true" />
              <span>{isHindi ? 'शुभ मुहूर्त कैलेंडर' : 'Shubh Muhurat Calendar'}</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
