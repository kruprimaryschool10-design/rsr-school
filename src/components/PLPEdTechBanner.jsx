import React from 'react';
import { Sparkles } from 'lucide-react';

export default function PLPEdTechBanner() {
  return (
    <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl angkor-wat-bg text-white p-6 sm:p-8 lg:p-9 text-center shadow-xl border border-blue-900/60">
      {/* Top subtle light accent */}
      <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-cyan-400/40 to-transparent" />

      <div className="relative z-10 max-w-2xl mx-auto flex flex-col items-center">
        {/* Top Badges Row (Star Seal + PLP EdTech Badge) */}
        <div className="flex items-center justify-center gap-4 sm:gap-5 mb-3.5">
          {/* Golden Star Circle Seal */}
          <div className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-full p-0.5 bg-gradient-to-tr from-amber-500 via-yellow-300 to-amber-600 shadow-lg flex items-center justify-center">
            <div className="w-full h-full rounded-full bg-[#0a182b] border border-amber-400/80 flex items-center justify-center">
              <span className="text-xl sm:text-2xl text-amber-400 filter drop-shadow-[0_0_8px_rgba(251,191,36,0.6)]">★</span>
            </div>
          </div>

          {/* Primary Learning Program Rainbow Badge */}
          <div className="flex items-center gap-2.5 sm:gap-3 bg-[#0a1b30]/85 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-2xl border border-slate-700/80 shadow-md backdrop-blur-xs">
            {/* Rainbow Spiral '6' */}
            <div className="w-7 h-7 sm:w-8 sm:h-8 relative flex items-center justify-center shrink-0">
              <div className="w-full h-full rounded-full border-[3px] border-t-amber-400 border-r-rose-500 border-b-purple-500 border-l-cyan-400 animate-spin-slow" />
              <span className="absolute font-bold text-xs sm:text-sm text-white">6</span>
            </div>
            {/* Primary Learning Program Text */}
            <div className="text-left font-sans leading-tight">
              <span className="block text-[11px] sm:text-xs font-black text-[#38bdf8] tracking-wider uppercase">PRIMARY</span>
              <span className="block text-[9px] sm:text-[10px] font-black text-[#fb923c] tracking-wider uppercase">LEARNING</span>
              <span className="block text-[8px] sm:text-[9px] font-black text-[#34d399] tracking-widest uppercase">PROGRAM</span>
            </div>
          </div>
        </div>

        {/* Title */}
        <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white drop-shadow-md">
          ថ្នាលបឋម PLP EdTech
        </h2>

        {/* Subtitle */}
        <p className="text-xs sm:text-sm text-slate-300/95 mt-1.5 font-normal tracking-wide">
          ជ្រើសរើសកម្រិតអប់រំដែលអ្នកចង់ប្រើប្រាស់
        </p>

        {/* Bottom Tag Pill */}
        <div className="mt-3.5 inline-flex items-center gap-1.5 bg-[#07172b]/85 border border-amber-400/30 px-4 py-1.5 rounded-full text-xs sm:text-[13px] text-amber-300 shadow-inner backdrop-blur-xs">
          <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="font-medium">ប្រព័ន្ធគ្រប់គ្រងការរៀន និងបង្រៀនឌីជីថលកម្រិតបឋមសិក្សា</span>
        </div>
      </div>
    </div>
  );
}
