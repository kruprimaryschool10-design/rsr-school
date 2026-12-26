import React, { useState, useEffect } from 'react';
import { MapPin, Sparkles } from 'lucide-react';
import { getSchoolSettings } from '../data/schoolData';
import { fetchSchoolYear } from '../services/cloudSession';

export default function HeroBanner() {
  const [schoolYear, setSchoolYear] = useState(() => getSchoolSettings().academicYear);
  useEffect(() => {
    fetchSchoolYear().then(year => year && setSchoolYear(year));
  }, []);

  return (
    <div className="plp-banner relative overflow-hidden text-white flex flex-col items-center justify-between p-6 sm:p-8 pb-32 sm:pb-40 text-center shadow-lg rounded-2xl lg:rounded-r-none lg:rounded-l-2xl h-full">
      {/* Phnom Penh, four-face tower and Rumduol artwork */}
      <div className="plp-banner-city" aria-hidden="true" />
      <div className="plp-banner-rumdul is-left" aria-hidden="true" />
      <div className="plp-banner-rumdul" aria-hidden="true" />
      
      {/* Top Section: Logo & Badges */}
      <div className="relative z-10 w-full flex flex-col items-center my-auto">
        {/* School Logo */}
        <div className="relative mb-4 sm:mb-5 group">
          <div className="absolute -inset-1 rounded-full bg-gradient-to-r from-amber-400 via-yellow-200 to-amber-500 opacity-80 blur-sm group-hover:opacity-100 transition duration-500"></div>
          <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-white p-1.5 border-2 border-amber-400/80 shadow-2xl flex items-center justify-center">
            <img 
              src="./logo.png" 
              alt="R.S.R General Education School Logo" 
              className="w-full h-full object-contain filter drop-shadow-md"
            />
          </div>
        </div>

        {/* 2 Badges */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 mb-4 w-full max-w-sm">
          {/* Badge 1: Academic Year (Yellow) */}
          <div className="inline-flex items-center gap-1 bg-[#facc15] text-slate-950 font-bold text-xs sm:text-[13px] px-3 py-1 rounded-full shadow-sm">
            <span className="text-amber-900">★</span>
            <span>ឆ្នាំសិក្សា {schoolYear}</span>
          </div>

          {/* Badge 2: System Type (Red) */}
          <div className="inline-flex items-center gap-1 bg-[#dc2626] text-white font-bold text-xs sm:text-[13px] px-3 py-1 rounded-full shadow-sm">
            <span>ប្រព័ន្ធគ្រប់គ្រង</span>
          </div>
        </div>

        {/* School Name in Khmer & English */}
        <div className="space-y-1 mb-3">
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-normal text-white drop-shadow-md">
            សាលាចំណេះទូទៅ អ.អេស.អ
          </h1>
          <h2 className="text-xs sm:text-sm font-extrabold tracking-wider text-[#facc15] uppercase font-sans">
            R.S.R GENERAL EDUCATION SCHOOL
          </h2>
          <div className="rsr-kbach-divider" aria-hidden="true" />
        </div>

        {/* Motto / Slogan */}
        <div className="inline-flex items-center gap-1.5 bg-white/10 border border-white/20 px-3.5 py-1.5 rounded-full mb-3 text-xs sm:text-sm text-white shadow-inner backdrop-blur-xs">
          <Sparkles className="w-3.5 h-3.5 text-yellow-300 animate-pulse shrink-0" />
          <span className="font-medium">« វិន័យ គុណភាព សមត្ថភាព គុណធម៌ »</span>
        </div>

        {/* Location / Address */}
        <div className="flex items-center justify-center gap-1.5 text-xs text-white/90 max-w-xs mx-auto">
          <MapPin className="w-3.5 h-3.5 text-red-400 shrink-0" />
          <span>ភូមិត្រពាំងធំ ឃុំស្រឡប់ ស្រុកត្បូងឃ្មុំ ខេត្តត្បូងឃ្មុំ</span>
        </div>
      </div>
    </div>
  );
}
