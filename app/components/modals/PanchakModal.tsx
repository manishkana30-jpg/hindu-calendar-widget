"use client";

import React, { useState, useEffect } from 'react';
import { X, ShieldAlert, BookOpen, Calendar, Shield, ChevronLeft, ChevronRight } from 'lucide-react';
import { generatePanchaksForYear, getActivePanchakStatus } from '../../../src/lib/dharmashastra-rules';
import { LocationCoordinates } from '../../../src/lib/vedic-astronomy';
import { useLanguage } from '../../../src/context/LanguageContext';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  location?: LocationCoordinates;
}

export function PanchakModal({ isOpen, onClose, location }: Props) {
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const { language } = useLanguage();
  const isHindi = language === 'hi';

  // Lock background body scroll strictly while modal is open with guaranteed cleanup
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // ESC key listener for accessibility
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const panchakStatus = getActivePanchakStatus(new Date(), location?.ianaTimezone);
  const yearPanchaks = generatePanchaksForYear(selectedYear, location?.ianaTimezone);

  return (
    <div 
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/85 backdrop-blur-[2px] sm:backdrop-blur-sm transform-gpu animate-in fade-in duration-200"
    >
      <div className="relative w-full sm:max-w-5xl h-[85dvh] sm:h-auto max-h-[85dvh] bg-[#090e1a] border border-[#233152] rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col font-sans">
        
        {/* Header */}
        <div className="p-4 sm:p-6 bg-gradient-to-r from-[#11192e] via-[#0e1629] to-[#11192e] border-b border-[#1e2942] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <ShieldAlert size={22} />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-white flex items-center gap-2">
                <span>Vedic Panchak Calendar & Rules (पञ्चक विचार)</span>
                <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold border ${
                  panchakStatus.isActive 
                    ? 'bg-rose-500/20 text-rose-300 border-rose-500/30' 
                    : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                }`}>
                  {panchakStatus.isActive ? 'Active Panchak' : 'No Active Panchak'}
                </span>
              </h2>
              <p className="text-xs text-neutral-400 mt-0.5">
                Moon in Dhanishta (Uttaraardha), Shatabhisha, Purva Bhadrapada, Uttara Bhadrapada & Revati.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close Panchak dialog"
            className="w-11 h-11 min-h-[44px] min-w-[44px] rounded-full bg-[#11192e] hover:bg-[#1f2c4d] border border-[#233152] flex items-center justify-center text-neutral-400 hover:text-white transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Content (GPU Composited 60fps Scroll) */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain [touch-action:pan-y] p-4 md:p-6 pb-36 sm:pb-28 mb-safe space-y-5 [-webkit-overflow-scrolling:touch] transform-gpu will-change-scroll">
          
          {/* Active Status Alert Banner */}
          <div className={`p-4 rounded-2xl border flex items-center justify-between gap-4 text-xs ${
            panchakStatus.isActive 
              ? 'bg-rose-950/30 border-rose-500/40 text-rose-200' 
              : 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
          }`}>
            <div className="flex items-center gap-2.5">
              <Shield size={18} className={panchakStatus.isActive ? 'text-rose-400' : 'text-emerald-400'} />
              <div>
                <span className="font-bold text-sm text-white block">
                  {panchakStatus.displayTitle}
                </span>
                <span className="text-neutral-300 text-xs">
                  {panchakStatus.displaySubtitle}
                </span>
              </div>
            </div>
            <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
              panchakStatus.isActive 
                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40' 
                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
            }`}>
              {panchakStatus.badgeText}
            </span>
          </div>

          {/* Panchak Determination Rule (Single Preferred Language) */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/10 via-[#0e1629] to-orange-500/10 border border-amber-500/30 text-xs">
            <div className="flex items-center justify-between text-amber-300 font-bold mb-2">
              <div className="flex items-center gap-2 uppercase tracking-wider text-[11px] sm:text-xs">
                <BookOpen size={15} />
                <span>{isHindi ? '📜 पञ्चक शास्त्र निर्णय व निषेध' : '📜 Panchak Determination & Prohibitions'}</span>
              </div>
            </div>
            <p className="text-neutral-200 leading-relaxed text-xs">
              {isHindi
                ? 'चन्द्रमा के धनिष्ठा से रेवती तक विचरण काल में पञ्चक होता है। इसमें छत ढालना, दक्षिण दिशा की यात्रा, तृण/काष्ठ संग्रह, खाट बनाना व बिना शान्ति दाह संस्कार वर्जित है (मुहूर्तचिन्तामणि व निर्णयसिन्धु)।'
                : 'Panchak occurs when the Moon transits from Dhanishta to Revati. Roof construction, southward travel, wood/grass collection, cot crafting, and un-sanctified cremation are canonically prohibited (Muhurta Chintamani & Nirnayasindhu).'
              }
            </p>
          </div>

          {/* 6 Varieties */}
          <div>
            <h3 className="text-xs font-bold text-white mb-2.5 uppercase tracking-wider">
              6 Canonical Panchak Varieties by Commencing Weekday
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {[
                { name: 'Raja Panchak (राज पञ्चक)', day: 'Monday (सोमवार)', nature: 'Auspicious', desc: 'Government, honors & property', color: 'emerald' },
                { name: 'Roga Panchak (रोग पञ्चक)', day: 'Sunday (रविवार)', nature: 'Inauspicious', desc: 'Health troubles & surgery delay', color: 'rose' },
                { name: 'Agni Panchak (अग्नि पञ्चक)', day: 'Tuesday (मंगलवार)', nature: 'Inauspicious', desc: 'Fire accidents & disputes', color: 'rose' },
                { name: 'Nirdosha Panchak (निर्दोष पञ्चक)', day: 'Wed & Thu (बुध/गुरु)', nature: 'Neutral', desc: 'General commerce & routine study', color: 'yellow' },
                { name: 'Chora Panchak (चोर पञ्चक)', day: 'Friday (शुक्रवार)', nature: 'Inauspicious', desc: 'Financial loss & fraud risk', color: 'rose' },
                { name: 'Mrityu Panchak (मृत्यु पञ्चक)', day: 'Saturday (शनिवार)', nature: 'Severe Caution (Inauspicious)', desc: 'Fatal crisis & injury danger', color: 'rose' },
              ].map((p, idx) => (
                <div key={idx} className={`p-3 rounded-xl bg-[#0c1222] border text-xs ${
                  p.color === 'emerald' ? 'border-emerald-500/30' :
                  p.color === 'yellow' ? 'border-yellow-500/30' :
                  'border-rose-500/30'
                }`}>
                  <div className="flex justify-between items-center mb-0.5">
                    <span className="font-bold text-white text-[11px]">{p.name}</span>
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${
                      p.color === 'emerald' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' :
                      p.color === 'yellow' ? 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40' :
                      'bg-rose-500/20 text-rose-300 border-rose-500/40'
                    }`}>
                      {p.nature}
                    </span>
                  </div>
                  <div className="text-[10px] text-amber-400 font-semibold">{p.day}</div>
                  <div className="text-[10px] text-neutral-400 mt-0.5">{p.desc}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Upcoming Panchaks Calendar Table with Year Switcher */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <Calendar size={14} className="text-orange-400" />
                <span>Panchak Schedule for Year {selectedYear} ({yearPanchaks.length} Occurrences)</span>
              </h3>

              {/* Year Navigation Controls */}
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setSelectedYear(selectedYear - 1)}
                  className="p-1 rounded-lg bg-[#11192e] hover:bg-[#1f2c4d] border border-[#233152] text-neutral-300 hover:text-white transition-colors"
                  title="Previous Year"
                >
                  <ChevronLeft size={14} />
                </button>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(parseInt(e.target.value, 10))}
                  aria-label="Select Year"
                  className="px-2.5 py-1 bg-[#11192e] border border-[#233152] rounded-lg text-xs font-bold text-orange-400 cursor-pointer focus:outline-none focus:ring-1 focus:ring-orange-500"
                >
                  {Array.from({ length: 21 }, (_, i) => 2020 + i).map(yr => (
                    <option key={yr} value={yr} className="bg-[#090e1a] text-white">
                      Year {yr}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => setSelectedYear(selectedYear + 1)}
                  className="p-1 rounded-lg bg-[#11192e] hover:bg-[#1f2c4d] border border-[#233152] text-neutral-300 hover:text-white transition-colors"
                  title="Next Year"
                >
                  <ChevronRight size={14} />
                </button>
                <button
                  onClick={() => setSelectedYear(new Date().getFullYear())}
                  className="px-2 py-1 rounded-lg bg-orange-500/20 hover:bg-orange-500/30 border border-orange-500/40 text-orange-300 text-[11px] font-bold transition-colors ml-1"
                >
                  Current Year
                </button>
              </div>
            </div>

            <div className="relative w-full overflow-x-auto overscroll-x-contain [touch-action:pan-x_pan-y] [-webkit-overflow-scrolling:touch] transform-gpu rounded-2xl border border-[#1e2942] bg-[#0c1222]">
              <table className="min-w-[620px] sm:min-w-full text-left text-xs border-separate border-spacing-0">
                <thead className="bg-[#11192e] text-neutral-300">
                  <tr>
                    <th className="p-3 font-bold sticky left-0 z-20 bg-[#11192e] border-b border-r border-[#1e2942] shadow-[4px_0_8px_rgba(0,0,0,0.4)]">#</th>
                    <th className="p-3 font-bold border-b border-[#1e2942]">Panchak Type</th>
                    <th className="p-3 font-bold border-b border-[#1e2942]">Starts (Date & Time)</th>
                    <th className="p-3 font-bold border-b border-[#1e2942]">Ends (Date & Time)</th>
                    <th className="p-3 font-bold border-b border-[#1e2942]">Commencing Day</th>
                    <th className="p-3 font-bold border-b border-[#1e2942]">Auspiciousness</th>
                    <th className="p-3 font-bold border-b border-[#1e2942]">Brief Shastra Effect</th>
                  </tr>
                </thead>
                <tbody className="text-neutral-300">
                  {yearPanchaks.map((panchak, idx) => (
                    <tr key={panchak.id} className="hover:bg-[#141d33] transition-colors">
                      <td className="p-3 font-mono text-neutral-400 font-bold sticky left-0 z-10 bg-[#0c1222] border-b border-r border-[#18233c] shadow-[4px_0_8px_rgba(0,0,0,0.4)]">
                        {idx + 1}
                      </td>
                      <td className="p-3 font-bold text-white whitespace-nowrap border-b border-[#18233c]">
                        {panchak.typeHindi}
                      </td>
                      <td className="p-3 font-mono text-neutral-200 whitespace-nowrap border-b border-[#18233c]">
                        {panchak.startDate} ({panchak.startTime})
                      </td>
                      <td className="p-3 font-mono text-neutral-200 whitespace-nowrap border-b border-[#18233c]">
                        {panchak.endDate} ({panchak.endTime})
                      </td>
                      <td className="p-3 whitespace-nowrap text-amber-400 font-medium border-b border-[#18233c]">
                        {panchak.weekday}
                      </td>
                      <td className="p-3 whitespace-nowrap border-b border-[#18233c]">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                          panchak.auspiciousness === 'Auspicious' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' :
                          panchak.auspiciousness === 'Neutral' ? 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40' :
                          'bg-rose-500/20 text-rose-300 border-rose-500/40'
                        }`}>
                          {panchak.auspiciousness}
                        </span>
                      </td>
                      <td className="p-3 text-[11px] text-neutral-300 min-w-[200px] border-b border-[#18233c]">
                        {isHindi ? panchak.briefEffects.hindi : panchak.briefEffects.english}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </div>

        </div>

        {/* Footer */}
        <div className="p-4 bg-[#0c1222] border-t border-[#1e2942] flex items-center justify-between text-xs text-neutral-400 shrink-0">
          <div>Authority: <strong>Muhurta Chintamani & Dharmasindhu</strong></div>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 font-bold text-white text-xs transition-colors"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}
