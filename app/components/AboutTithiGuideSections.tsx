"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Moon,
  Sun,
  ShieldCheck,
  Clock,
  HelpCircle,
  ChevronDown,
  BookOpen,
  Compass,
  Sparkles,
  ArrowRight,
  Calculator,
  Calendar,
} from 'lucide-react';
import { useLanguage } from '@/src/context/LanguageContext';
import { ALL_THIRTY_TITHIS, ABOUT_TITHI_FAQS } from '@/src/lib/about-tithi-data';

export function AboutTithiGuideSections() {
  const { isHindi } = useLanguage();
  const [openFaqIds, setOpenFaqIds] = useState<string[]>([ABOUT_TITHI_FAQS[0].id]);

  const toggleFaq = (id: string) => {
    setOpenFaqIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-10 mt-10">
      {/* ── Section 1: What Is a Tithi? ── */}
      <section
        aria-labelledby="what-is-tithi-heading"
        className="p-5 sm:p-8 rounded-3xl bg-gradient-to-br from-[#1b0f04]/90 via-[#0d1528]/95 to-[#090e1a]/95 border border-amber-500/30 shadow-xl backdrop-blur-md"
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-amber-400 shrink-0">
            <Moon size={20} aria-hidden="true" />
          </div>
          <div>
            <span className="text-[11px] font-mono text-amber-400 tracking-wider uppercase font-semibold">
              {isHindi ? 'खंड 1 • सूर्य-चंद्र ज्यामिति' : 'Section 1 • Soli-Lunar Geometry'}
            </span>
            <h2
              id="what-is-tithi-heading"
              className="font-outfit text-xl sm:text-2xl font-extrabold text-white tracking-tight"
            >
              {isHindi
                ? 'तिथि क्या होती है? 12° चंद्र-सूर्य कोणीय अंतर का विज्ञान'
                : 'What Is a Tithi? The 12° Moon–Sun Separation'}
            </h2>
          </div>
        </div>

        <div className="space-y-4 text-xs sm:text-sm md:text-base text-neutral-300 leading-relaxed">
          <p>
            {isHindi
              ? 'वैदिक ज्योतिष और सूर्य सिद्धांत के अनुसार, एक तिथि कोई निश्चित 24 घंटे का कैलेंडर दिन नहीं है, बल्कि एक शुद्ध खगोलीय चरण है। जब पृथ्वी से देखने पर चंद्रमा, सूर्य से ठीक 12 अंश (12°) आगे बढ़ जाता है, तब एक तिथि पूर्ण होती है। पूरे 360° के चंद्र चक्र में ऐसी 30 तिथियाँ होती हैं।'
              : 'In Vedic astronomy and the Surya Siddhanta, a Tithi is not a fixed 24-hour block—it is an exact angular phase. One Tithi completes every time the Moon increases its geocentric celestial longitude by 12° ahead of the Sun. Across one full 360° synodic lunar cycle, this creates exactly 30 Tithis.'}
          </p>

          <div className="p-4 rounded-2xl bg-[#090e1a] border border-[#233152] font-mono text-xs sm:text-sm text-center text-amber-300 tabular-nums overflow-x-auto">
            {isHindi
              ? 'तिथि संख्या = Floor( (चंद्र स्पष्ट भोगांश − सूर्य स्पष्ट भोगांश) / 12° ) + 1'
              : 'Tithi Index = Floor( (Moon Apparent Longitude − Sun Apparent Longitude) / 12° ) + 1'}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            <div className="p-4 sm:p-5 rounded-2xl bg-[#0c1324] border border-[#1f2d4d]">
              <h3 className="text-sm sm:text-base font-bold text-amber-300 mb-2 flex items-center gap-2 font-outfit">
                <Clock size={16} aria-hidden="true" />
                <span>
                  {isHindi
                    ? 'तिथियाँ मध्यरात्रि के बजाय दिन या रात में क्यों समाप्त होती हैं?'
                    : 'Why Tithis End Mid-Day Instead of Midnight'}
                </span>
              </h3>
              <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                {isHindi
                  ? 'चंद्रमा की कक्षा दीर्घवृत्ताकार (elliptical) होने के कारण उसकी गति घटती-बढ़ती रहती है। इसी कारण एक तिथि 19 घंटे से लेकर 26 घंटे तक की हो सकती है और दोपहर, शाम या किसी भी समय समाप्त हो सकती है—न कि रात 12:00 बजे।'
                  : 'Because the Moon orbits Earth along an elliptical path governed by Keplerian motion, its daily speed fluctuates. Consequently, a single Tithi can last anywhere from ~19 hours to ~26 hours—frequently starting or ending mid-afternoon, evening, or pre-dawn rather than aligning with a civil midnight boundary.'}
              </p>
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-[#0c1324] border border-[#1f2d4d]">
              <h3 className="text-sm sm:text-base font-bold text-emerald-300 mb-2 flex items-center gap-2 font-outfit">
                <Sparkles size={16} aria-hidden="true" />
                <span>
                  {isHindi
                    ? 'क्षय तिथि एवं वृद्धि तिथि क्या हैं?'
                    : 'Kshaya (Skipped) & Vriddhi (Extended) Tithis'}
                </span>
              </h3>
              <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                {isHindi
                  ? 'यदि कोई छोटी तिथि दो सूर्योदयों के बीच ही आरम्भ होकर समाप्त हो जाए और किसी सूर्योदय को स्पर्श न करे, तो उसे क्षय तिथि कहते हैं। इसके विपरीत जो तिथि लगातार दो सूर्योदयों में उपस्थित रहे, वह वृद्धि तिथि कहलाती है।'
                  : 'When a fast-moving Tithi begins after one sunrise and ends before the next sunrise without touching any dawn, it is observed as a Kshaya (skipped) Tithi. When a long Tithi spans two consecutive local sunrises, it becomes a Vriddhi (two-day extended) Tithi.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Section 2: How Daily Tithi Calculates Your Timings (Methodology, Ghati/Pala & Lunisolar Months) ── */}
      <section
        aria-labelledby="methodology-heading"
        className="p-5 sm:p-8 rounded-3xl bg-gradient-to-br from-[#170b04]/90 via-[#0d1528]/95 to-[#090e1a]/95 border border-orange-500/30 shadow-xl backdrop-blur-md space-y-5"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-orange-500/15 border border-orange-500/35 flex items-center justify-center text-orange-400 shrink-0">
            <Calculator size={20} aria-hidden="true" />
          </div>
          <div>
            <span className="text-[11px] font-mono text-orange-400 tracking-wider uppercase font-semibold">
              {isHindi ? 'खंड 2 • गणना पद्धति एवं खगोलशास्त्र' : 'Section 2 • Computational Methodology'}
            </span>
            <h2
              id="methodology-heading"
              className="font-outfit text-xl sm:text-2xl font-extrabold text-white tracking-tight"
            >
              {isHindi
                ? 'डेली तिथि आपका स्थानीय पंचांग कैसे गणना करता है'
                : 'How Daily Tithi Calculates Your Timings'}
            </h2>
          </div>
        </div>

        <p className="text-xs sm:text-sm md:text-base text-neutral-300 leading-relaxed">
          {isHindi
            ? 'डेली तिथि हर शहर के अक्षांश, देशांतर और वायुमंडलीय अपवर्तन के आधार पर स्विस एफेमेरिस (DE431) व लहिरी अयनांश से सूर्य-चंद्र भोगांश निकालता है। भारत में पूर्व से पश्चिम के बीच सूर्योदय में 30–45 मिनट का अंतर होने के कारण स्थानीय उदया तिथि, राहु काल और चौघड़िया प्रत्येक नगर के लिए अलग निकलते हैं।'
            : 'Daily Tithi evaluates Swiss Ephemeris (DE431) planetary longitudes paired with Nirayana Lahiri (Chitra Paksha) Ayanamsa and your exact city coordinates. Because sunrise shifts by 30 to 45+ minutes across Indian longitudes—and even more internationally—every Udaya Tithi, Rahu Kaal, Choghadiya, and Ishta Kaal is computed dynamically for your local horizon.'}
        </p>

        {/* Sexagesimal Ghati / Pala / Vipala Reference Table */}
        <div>
          <h3 className="text-sm sm:text-base font-bold text-white mb-2.5 font-outfit">
            {isHindi
              ? 'षष्ट्यंश वैदिक काल गणना: 60 घटी, 3,600 पल, 2,16,000 विपल'
              : 'Sexagesimal Vedic Timekeeping: 60 Ghati, 3,600 Pala & 216,000 Vipala'}
          </h3>
          <div
            tabIndex={0}
            role="region"
            aria-label={isHindi ? 'वैदिक समय इकाइयों की तालिका' : 'Vedic timekeeping units table'}
            className="relative w-full overflow-x-auto overscroll-x-contain [touch-action:pan-x_pan-y] [-webkit-overflow-scrolling:touch] rounded-2xl border border-[#1a2542] bg-[#070b16]"
          >
            <table className="w-full min-w-[540px] sm:min-w-full text-left border-separate border-spacing-0 text-xs sm:text-sm">
              <caption className="sr-only">
                {isHindi
                  ? 'अहोरात्र, घटी, पल और विपल की मानक समयावधि'
                  : 'Sexagesimal subdivisions of one Vedic Ahoratra from Ghati to Vipala'}
              </caption>
              <thead>
                <tr className="text-neutral-300 font-mono bg-[#0d1424]">
                  <th
                    scope="col"
                    className="sticky left-0 z-20 bg-[#0d1424] py-2.5 px-3 border-b border-r border-[#233152] shadow-[4px_0_8px_rgba(0,0,0,0.4)]"
                  >
                    {isHindi ? 'वैदिक इकाई' : 'Vedic Unit'}
                  </th>
                  <th scope="col" className="py-2.5 px-3 border-b border-[#233152]">
                    {isHindi ? 'विभाजन' : 'Subdivision'}
                  </th>
                  <th scope="col" className="py-2.5 px-3 border-b border-[#233152]">
                    {isHindi ? 'आधुनिक समय' : 'Standard Equivalent'}
                  </th>
                  <th scope="col" className="py-2.5 px-3 border-b border-[#233152]">
                    {isHindi ? 'दैनिक कुल' : 'Daily Total'}
                  </th>
                </tr>
              </thead>
              <tbody className="text-neutral-200 tabular-nums">
                <tr>
                  <th scope="row" className="sticky left-0 z-10 bg-[#090e1a] py-2.5 px-3 font-semibold text-orange-300 border-b border-r border-[#16213a] shadow-[4px_0_8px_rgba(0,0,0,0.4)] text-left">
                    1 Ahoratra
                  </th>
                  <td className="py-2.5 px-3 font-mono border-b border-[#16213a]">Sunrise to Sunrise</td>
                  <td className="py-2.5 px-3 border-b border-[#16213a]">~24 Hours</td>
                  <td className="py-2.5 px-3 font-mono border-b border-[#16213a]">1 Cycle</td>
                </tr>
                <tr>
                  <th scope="row" className="sticky left-0 z-10 bg-[#090e1a] py-2.5 px-3 font-semibold text-orange-300 border-b border-r border-[#16213a] shadow-[4px_0_8px_rgba(0,0,0,0.4)] text-left">
                    1 Ghati (Nadi)
                  </th>
                  <td className="py-2.5 px-3 font-mono border-b border-[#16213a]">1/60th Ahoratra</td>
                  <td className="py-2.5 px-3 border-b border-[#16213a]">24 Minutes</td>
                  <td className="py-2.5 px-3 font-mono border-b border-[#16213a]">60 Ghatis</td>
                </tr>
                <tr>
                  <th scope="row" className="sticky left-0 z-10 bg-[#090e1a] py-2.5 px-3 font-semibold text-orange-300 border-b border-r border-[#16213a] shadow-[4px_0_8px_rgba(0,0,0,0.4)] text-left">
                    1 Pala (Vighati)
                  </th>
                  <td className="py-2.5 px-3 font-mono border-b border-[#16213a]">1/60th Ghati</td>
                  <td className="py-2.5 px-3 border-b border-[#16213a]">24 Seconds</td>
                  <td className="py-2.5 px-3 font-mono border-b border-[#16213a]">3,600 Palas</td>
                </tr>
                <tr>
                  <th scope="row" className="sticky left-0 z-10 bg-[#090e1a] py-2.5 px-3 font-semibold text-orange-300 border-b border-r border-[#16213a] shadow-[4px_0_8px_rgba(0,0,0,0.4)] text-left">
                    1 Vipala
                  </th>
                  <td className="py-2.5 px-3 font-mono border-b border-[#16213a]">1/60th Pala</td>
                  <td className="py-2.5 px-3 border-b border-[#16213a]">0.4 Seconds</td>
                  <td className="py-2.5 px-3 font-mono border-b border-[#16213a]">216,000 Vipalas</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Amanta vs Purnimanta & Adhika Masa */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 sm:p-5 rounded-2xl bg-[#0c1324] border border-orange-500/25">
            <h3 className="text-sm sm:text-base font-bold text-orange-300 mb-2 font-outfit">
              {isHindi ? 'अमान्त बनाम पूर्णिमान्त मास पद्धति' : 'Amanta vs. Purnimanta Month Systems'}
            </h3>
            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
              {isHindi
                ? 'दक्षिण व पश्चिम भारत (महाराष्ट्र, गुजरात, कर्नाटक, तमिलनाडु) में अमान्त प्रणाली प्रचलित है जहाँ मास अमावस्या पर पूर्ण होता है। उत्तर भारत (यूपी, बिहार, राजस्थान, एमपी) में पूर्णिमान्त प्रणाली प्रचलित है जहाँ मास पूर्णिमा पर पूर्ण होता है।'
                : 'Southern and Western India follow the Amanta calendar (lunar month ends on Amavasya), while Northern India predominantly observes the Purnimanta system (month begins after Purnima with Krishna Paksha and closes on the next Purnima).'}
            </p>
          </div>
          <div className="p-4 sm:p-5 rounded-2xl bg-[#0c1324] border border-purple-500/25">
            <h3 className="text-sm sm:text-base font-bold text-purple-300 mb-2 font-outfit">
              {isHindi ? 'अधिक मास (पुरुषोत्तम मास) समन्वय' : 'Adhika Masa (Leap Month) Alignment'}
            </h3>
            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
              {isHindi
                ? 'सौर वर्ष (~365.25 दिन) और 12 चंद्र मास (~354.36 दिन) के ~11 दिनों के अंतर को संतुलित करने हेतु, जिस चंद्र मास में कोई सूर्य संक्रांति नहीं होती, उसे लगभग हर 32.5 मास में अधिक मास घोषित किया जाता है।'
                : 'Because 12 lunar months (~354.36 days) trail the solar tropical year (~365.25 days) by ~11 days annually, any lunar month passing without a Surya Sankranti becomes an intercalary Adhika Masa roughly every 32.5 months.'}
            </p>
          </div>
        </div>
      </section>

      {/* ── Section 3: All 30 Tithis — Shukla Paksha & Krishna Paksha Table ── */}
      <section
        aria-labelledby="thirty-tithis-heading"
        className="p-5 sm:p-8 rounded-3xl bg-[#090e1a]/95 border border-[#1d2b4c] shadow-2xl backdrop-blur-md"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
          <div>
            <span className="text-[11px] font-mono text-amber-400 tracking-wider uppercase font-semibold">
              {isHindi ? 'खंड 3 • सम्पूर्ण 30 चंद्र तिथियाँ' : 'Section 3 • Complete Lunar Almanac'}
            </span>
            <h2
              id="thirty-tithis-heading"
              className="font-outfit text-xl sm:text-2xl font-extrabold text-white tracking-tight mt-0.5"
            >
              {isHindi
                ? 'सभी 30 तिथियाँ — शुक्ल पक्ष एवं कृष्ण पक्ष तालिका'
                : 'All 30 Tithis — Shukla Paksha & Krishna Paksha'}
            </h2>
          </div>
          <p className="text-xs text-neutral-400 max-w-md">
            {isHindi
              ? 'प्रतिपदा से पूर्णिमा (शुक्ल पक्ष 01–15) तथा प्रतिपदा से अमावस्या (कृष्ण पक्ष 16–30) तक प्रत्येक 12° चाप का विवरण।'
              : 'Pratipada through Purnima (Shukla 01–15) and Pratipada through Amavasya (Krishna 16–30) across the 360° cycle.'}
          </p>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby="all-tithis-caption"
          className="relative w-full overflow-x-auto overscroll-x-contain [touch-action:pan-x_pan-y] [-webkit-overflow-scrolling:touch] rounded-2xl border border-[#1e2d4f] bg-[#070b16] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          <table className="min-w-[680px] w-full text-left text-xs sm:text-sm border-separate border-spacing-0">
            <caption
              id="all-tithis-caption"
              className="sr-only"
            >
              {isHindi
                ? 'शुक्ल पक्ष और कृष्ण पक्ष की सभी 30 वैदिक तिथियाँ, कोणीय अंतर, अधिष्ठाता देव एवं प्रमुख व्रत'
                : 'Complete table of all 30 Vedic Tithis across Shukla Paksha and Krishna Paksha with lunar elongation arc, ruling deity, and canonical observances'}
            </caption>
            <thead className="bg-[#0e1629] text-neutral-300 font-bold text-[10px] sm:text-xs uppercase tracking-wider font-outfit">
              <tr>
                <th
                  scope="col"
                  className="py-3 px-3.5 whitespace-nowrap sticky left-0 z-20 bg-[#0e1629] border-b border-r border-[#1e2d4f] shadow-[4px_0_8px_rgba(0,0,0,0.45)] min-w-[165px]"
                >
                  {isHindi ? '# • तिथि नाम' : '# • Tithi Name'}
                </th>
                <th scope="col" className="py-3 px-3.5 whitespace-nowrap border-b border-[#1e2d4f]">
                  {isHindi ? 'पक्ष' : 'Paksha'}
                </th>
                <th scope="col" className="py-3 px-3.5 whitespace-nowrap border-b border-[#1e2d4f]">
                  {isHindi ? 'चंद्र-सूर्य अंतर' : 'Elongation'}
                </th>
                <th scope="col" className="py-3 px-3.5 whitespace-nowrap border-b border-[#1e2d4f]">
                  {isHindi ? 'अधिष्ठाता देव' : 'Ruling Deity'}
                </th>
                <th scope="col" className="py-3 px-3.5 whitespace-nowrap border-b border-[#1e2d4f]">
                  {isHindi ? 'प्रमुख व्रत एवं महत्व' : 'Key Observance & Focus'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#162038]">
              {ALL_THIRTY_TITHIS.map((row) => {
                const isShukla = row.paksha === 'Shukla';
                const numPadded = String(row.number).padStart(2, '0');

                return (
                  <tr
                    key={row.number}
                    className="hover:bg-[#10182d] transition-colors group"
                  >
                    <th
                      scope="row"
                      className="py-3 px-3.5 font-semibold text-white whitespace-nowrap sticky left-0 z-10 bg-[#090e1a] group-hover:bg-[#10182d] border-b border-r border-[#162038] shadow-[4px_0_8px_rgba(0,0,0,0.45)] text-left"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-[#121c33] border border-[#243459] font-mono text-[11px] font-bold text-amber-300 tabular-nums shrink-0">
                          {numPadded}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-white leading-tight">
                            {isHindi ? row.hindiName : row.englishName}
                          </div>
                          <div className="text-[11px] text-amber-300/85 font-devanagari leading-tight mt-0.5">
                            {isHindi ? row.englishName : row.hindiName}
                          </div>
                        </div>
                      </div>
                    </th>

                    <td className="py-3 px-3.5 whitespace-nowrap border-b border-[#162038]">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                          isShukla
                            ? 'bg-amber-950/60 border-amber-500/35 text-amber-300'
                            : 'bg-sky-950/60 border-sky-500/35 text-sky-300'
                        }`}
                      >
                        {isHindi ? `${row.pakshaHindi} पक्ष` : `${row.paksha} Paksha`}
                      </span>
                    </td>

                    <td className="py-3 px-3.5 whitespace-nowrap border-b border-[#162038] font-mono text-xs text-neutral-300 tabular-nums">
                      {row.arcRange}
                    </td>

                    <td className="py-3 px-3.5 whitespace-nowrap border-b border-[#162038] text-neutral-200 font-medium">
                      {isHindi ? row.deityHi : row.deityEn}
                    </td>

                    <td className="py-3 px-3.5 border-b border-[#162038] text-neutral-300 text-xs leading-relaxed min-w-[230px]">
                      {isHindi ? row.observanceHi : row.observanceEn}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* ── Section 3: Why City Sunrise & Dharma Shastra Rules Matter ── */}
      <section
        aria-labelledby="dharmashastra-sunrise-heading"
        className="p-5 sm:p-8 rounded-3xl bg-gradient-to-br from-[#031912]/90 via-[#0b1326]/95 to-[#090e1a]/95 border border-emerald-500/30 shadow-xl backdrop-blur-md"
      >
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-emerald-400 shrink-0">
            <ShieldCheck size={20} aria-hidden="true" />
          </div>
          <div>
            <span className="text-[11px] font-mono text-emerald-400 tracking-wider uppercase font-semibold">
              {isHindi ? 'खंड 4 • धर्मशास्त्र एवं मुहूर्त नियम' : 'Section 4 • Dharma Shastra & Muhurat Rules'}
            </span>
            <h2
              id="dharmashastra-sunrise-heading"
              className="font-outfit text-xl sm:text-2xl font-extrabold text-white tracking-tight"
            >
              {isHindi
                ? 'शहर का सूर्योदय और धर्मशास्त्र के नियम क्यों महत्वपूर्ण हैं?'
                : 'Why City Sunrise & Dharma Shastra Rules Matter'}
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 sm:p-5 rounded-2xl bg-[#0b1223] border border-[#1d2b4c]">
            <h3 className="text-sm sm:text-base font-bold text-amber-300 mb-2 flex items-center gap-2 font-outfit">
              <Sun size={16} aria-hidden="true" />
              <span>{isHindi ? 'उदया तिथि सिद्धांत' : 'Udaya Tithi Principle'}</span>
            </h3>
            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
              {isHindi
                ? 'निर्णयसिन्धु के अनुसार सूर्योदय पर विद्यमान तिथि ही उस पूरे अहोरात्र (दिन) की स्वामी मानी जाती है। पूर्वी भारत (कोलकाता/वाराणसी) में सूर्योदय मुंबई या लंदन से पहले होने के कारण, सीमांत तिथियों पर दो शहरों की पर्व तिथि भिन्न हो सकती है।'
                : 'Per Nirnayasindhu, whichever Tithi touches local sunrise sanctifies the entire Hindu civil day. Because sunrise occurs earlier in Varanasi than in Mumbai or London, a boundary transition near dawn can place a festival on two different calendar dates.'}
            </p>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl bg-[#0b1223] border border-[#1d2b4c]">
            <h3 className="text-sm sm:text-base font-bold text-rose-300 mb-2 flex items-center gap-2 font-outfit">
              <BookOpen size={16} aria-hidden="true" />
              <span>{isHindi ? 'दशमी वेध एवं एकादशी निर्णय' : 'Dashami Vedha & Ekadashi Precedence'}</span>
            </h3>
            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
              {isHindi
                ? 'अरुणोदय काल (सूर्योदय से पूर्व लगभग 96 मिनट) में यदि दशमी तिथि का तनिक भी स्पर्श हो, तो वह विद्धा एकादशी मानी जाती है। ऐसी स्थिति में वैष्णव व स्मार्त परम्पराएँ शुद्ध एकादशी या अगले दिन का उपवास निर्धारित करती हैं।'
                : 'If Dashami touches Arunodaya (96 minutes prior to sunrise), Ekadashi becomes Viddha (contaminated). Dharma Shastra applies strict Arunodaya Vedha checks to determine whether fasting stays on day one or moves to the following sunrise.'}
            </p>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl bg-[#0b1223] border border-[#1d2b4c]">
            <h3 className="text-sm sm:text-base font-bold text-emerald-300 mb-2 flex items-center gap-2 font-outfit">
              <Clock size={16} aria-hidden="true" />
              <span>{isHindi ? 'हरिवासर एवं पारण समय' : 'Parana Windows & Hari Vasara'}</span>
            </h3>
            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
              {isHindi
                ? 'एकादशी का पारण (व्रत खोलना) द्वादशी को सूर्योदय के बाद, द्वादशी के प्रथम चतुर्थांश (हरिवासर) के समाप्त होने पर और द्वादशी तिथि रहते ही करना शास्त्रसम्मत है।'
                : 'Breaking an Ekadashi fast (Parana) requires waiting until Dwadashi morning after local sunrise, allowing the first quarter of Dwadashi (Hari Vasara) to pass, and completing Parana before Dwadashi expires.'}
            </p>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl bg-[#0b1223] border border-[#1d2b4c]">
            <h3 className="text-sm sm:text-base font-bold text-sky-300 mb-2 flex items-center gap-2 font-outfit">
              <Compass size={16} aria-hidden="true" />
              <span>{isHindi ? 'राहु काल, अभिजीत मुहूर्त व 8-खंड चौघड़िया' : 'Rahu Kaal, Abhijit Muhurat & 8-Fold Choghadiya'}</span>
            </h3>
            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
              {isHindi
                ? 'वास्तविक दिनमान (सूर्योदय से सूर्यास्त) को 8 बराबर भागों में बाँटकर राहु काल और दिन का चौघड़िया (अमृत, शुभ, लाभ, चर, रोग, काल, उद्वेग) निकलते हैं। दिनमान को 15 मुहूर्तों में बाँटने पर मध्याह्न का 8वाँ मुहूर्त अत्यंत शुभ अभिजीत मुहूर्त कहलाता है।'
                : 'Daily Tithi divides exact local Dina Mana (Sunrise to Sunset) into 8 equal segments for Rahu Kaal and daytime Choghadiya (Amrit, Shubh, Labh, Char, Rog, Kaal, Udveg) and Ratri Mana into 8 nocturnal segments, while dividing Dina Mana by 15 isolates the central 8th Abhijit Muhurat.'}
            </p>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-emerald-500/20 flex flex-wrap items-center gap-3 text-xs">
          <Link
            href="/calendar"
            className="inline-flex items-center gap-1.5 text-amber-300 hover:text-amber-200 font-semibold hover:underline underline-offset-4"
          >
            <span>{isHindi ? 'अपना शहर चुनकर लाइव पंचांग खोलें' : 'Open Live Panchang Calendar for Your City'}</span>
            <ArrowRight size={13} aria-hidden="true" />
          </Link>
          <span className="text-neutral-600" aria-hidden="true">•</span>
          <Link
            href="/vrat/ekadashi-vrat"
            className="inline-flex items-center gap-1.5 text-emerald-300 hover:text-emerald-200 font-semibold hover:underline underline-offset-4"
          >
            <span>{isHindi ? '2027 एकादशी पारण सारणी' : '2027 Ekadashi Parana Schedule'}</span>
          </Link>
          <span className="text-neutral-600" aria-hidden="true">•</span>
          <Link
            href="/panchang"
            className="inline-flex items-center gap-1.5 text-sky-300 hover:text-sky-200 font-semibold hover:underline underline-offset-4"
          >
            <span>{isHindi ? 'सभी शहरों का पंचांग' : 'All Cities Panchang Directory'}</span>
          </Link>
          <span className="text-neutral-600" aria-hidden="true">•</span>
          <Link
            href="/about"
            className="inline-flex items-center gap-1.5 text-neutral-300 hover:text-white font-semibold hover:underline underline-offset-4"
          >
            <span>{isHindi ? 'हमारी गणना पद्धति (About)' : 'Astrometric Methodology'}</span>
          </Link>
        </div>
      </section>

      {/* ── Section 4: Frequently Asked Questions (5 Q&As matching JSON-LD) ── */}
      <section aria-labelledby="about-tithi-faq-heading" className="pt-2">
        <div className="mb-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-semibold mb-2">
            <HelpCircle size={14} className="text-amber-400" aria-hidden="true" />
            <span>{isHindi ? 'सामान्य प्रश्न एवं उत्तर' : 'Frequently Asked Questions'}</span>
          </div>
          <h2
            id="about-tithi-faq-heading"
            className="font-outfit text-xl sm:text-3xl font-extrabold text-white tracking-tight"
          >
            {isHindi
              ? 'तिथि, सूर्योदय और पंचांग से जुड़े प्रमुख प्रश्न'
              : 'Essential Questions About Vedic Tithi & Sunrise Rules'}
          </h2>
        </div>

        <div className="space-y-3.5">
          {ABOUT_TITHI_FAQS.map((faq, index) => {
            const isOpen = openFaqIds.includes(faq.id);
            const question = isHindi ? faq.questionHi : faq.questionEn;
            const answer = isHindi ? faq.answerHi : faq.answerEn;

            return (
              <div
                key={faq.id}
                className={`rounded-2xl overflow-hidden transition-colors border ${
                  isOpen
                    ? 'bg-gradient-to-br from-[#190e04]/90 via-[#0d1527]/95 to-[#090e1a]/95 border-amber-500/40 shadow-[0_0_20px_rgba(245,158,11,0.10)]'
                    : 'bg-[#090e1a]/90 border-[#1a2542] hover:border-[#2a3860]'
                }`}
              >
                <h3>
                  <button
                    type="button"
                    id={`btn-${faq.id}`}
                    aria-expanded={isOpen}
                    aria-controls={`panel-${faq.id}`}
                    onClick={() => toggleFaq(faq.id)}
                    className="w-full flex items-center justify-between gap-4 p-4 sm:p-5 text-left cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-2xl min-h-[44px]"
                  >
                    <span className="flex items-center gap-3 text-sm sm:text-base font-bold text-neutral-100 group-hover:text-amber-300 transition-colors">
                      <span className="w-6 h-6 rounded-full bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-xs font-mono text-amber-300 tabular-nums shrink-0">
                        {index + 1}
                      </span>
                      <span>{question}</span>
                    </span>
                    <ChevronDown
                      size={18}
                      aria-hidden="true"
                      className={`text-neutral-400 transition-transform duration-200 shrink-0 ${
                        isOpen ? 'rotate-180 text-amber-400' : ''
                      }`}
                    />
                  </button>
                </h3>

                <div
                  id={`panel-${faq.id}`}
                  role="region"
                  aria-labelledby={`btn-${faq.id}`}
                  className={isOpen ? 'px-4 sm:px-5 pb-4 sm:pb-5 block' : 'hidden'}
                >
                  <div className="pt-3 border-t border-[#16213a] text-xs sm:text-sm text-neutral-300 leading-relaxed">
                    {answer}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
      {/* ── Bottom Live Calendar CTA ── */}
      <section
        aria-label={isHindi ? 'लाइव तिथि कैलेंडर खोलें' : 'Open Live Tithi Calendar'}
        className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-[#1f1004]/95 via-[#11192e]/95 to-[#1c0d04]/95 border border-amber-500/35 text-center space-y-4 shadow-[0_0_35px_rgba(245,158,11,0.12)]"
      >
        <h2 className="font-outfit text-lg sm:text-2xl font-extrabold text-white">
          {isHindi
            ? 'अपने शहर का आज का सटीक पंचांग देखने के लिए तैयार हैं?'
            : 'Ready to Check Today’s Live Sunrise-Adjusted Panchang?'}
        </h2>
        <p className="text-xs sm:text-sm text-neutral-300 max-w-xl mx-auto">
          {isHindi
            ? 'लाइव उदया तिथि, नक्षत्र, राहु काल, चौघड़िया और शुभ मुहूर्त देखने के लिए पंचांग कैलेंडर खोलें।'
            : 'Launch the live interactive Vedic calendar for Udaya Tithi, Nakshatra, Rahu Kaal, Choghadiya, Panchak radar, and real-time countdowns.'}
        </p>
        <div>
          <Link
            href="/calendar"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] rounded-xl bg-gradient-to-r from-amber-400 via-orange-400 to-amber-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 text-sm font-extrabold shadow-[0_8px_24px_rgba(245,158,11,0.32)] transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#090e1a]"
          >
            <Calendar size={16} aria-hidden="true" />
            <span>{isHindi ? 'लाइव तिथि कैलेंडर खोलें' : 'Open Live Tithi Calendar'}</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
