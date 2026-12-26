import React from 'react';
import { getSchoolSettings } from '../../data/schoolData';

/**
 * SheetLetterhead
 * Clean, balanced, royal RSR official letterhead for A4 result/report sheets
 * without the national motto. Uses Khmer OS Muol Light (M1), Battambang/Siemreap
 * body font, and Times New Roman to match all formal school sheets.
 */
export default function SheetLetterhead({
  settings = null,
  titleKh = '',
  subtitleEn = '',
  badgeTop = 'ឆ្នាំសិក្សា',
  badgeValue = '',
  badgeSub = '',
  showLocation = true
}) {
  const s = settings || getSchoolSettings();
  const displayYear = badgeValue || s.academicYear || '';
  const displayCode = badgeSub || s.schoolCode || '';

  return (
    <header className="space-y-2.5">
      {/* Top royal frame rule */}
      <div className="relative h-[3px] w-full rounded-full bg-gradient-to-r from-[#053463] via-[#1757ad] to-[#053463]">
        <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[3px] w-24 rounded-full bg-[#d4a017]" />
      </div>

      {/* 3-Column Balanced Royal Identity Header */}
      <div className="flex flex-row items-center justify-between gap-4 pt-1 pb-2.5 px-1 border-b-2 border-[#053463] relative">
        {/* Left: Official School Emblem */}
        <div className="w-[78px] h-[78px] rounded-full p-1 bg-white border border-[#053463]/15 ring-2 ring-[#d4a017]/75 shadow-sm shrink-0 flex items-center justify-center">
          <img
            src="./logo.png"
            alt="RSR Logo"
            className="w-full h-full object-contain"
          />
        </div>

        {/* Center: School Name & Ornament */}
        <div className="flex-1 text-center min-w-0 space-y-0.5">
          <p className="font-m1 text-[21px] text-[#053463] leading-[1.68] whitespace-nowrap">
            {s.schoolNameKh}
          </p>
          <p className="font-tnr font-bold text-[11.5px] text-[#1757ad] tracking-[0.14em] uppercase whitespace-nowrap">
            {s.schoolNameEn}
          </p>

          <div className="flex items-center justify-center gap-2 pt-0.5">
            <span className="inline-block h-[1px] w-14 bg-gradient-to-r from-transparent to-[#d4a017]" />
            <span className="inline-block w-1.5 h-1.5 rotate-45 bg-[#d4a017] shrink-0" />
            <span className="inline-block h-[1px] w-14 bg-gradient-to-l from-transparent to-[#d4a017]" />
          </div>

          {showLocation && s.location && (
            <p className="font-doc-body text-[10px] text-slate-600 leading-snug pt-0.5">
              {s.location}
            </p>
          )}
        </div>

        {/* Right: Clean Academic Year / School Code Card */}
        <div className="w-[116px] shrink-0 rounded-xl border border-[#dce4ef] bg-[#f8fafd] overflow-hidden text-center shadow-[0_1px_2px_rgba(5,52,99,0.05)]">
          <div className="h-[3px] bg-gradient-to-r from-[#053463] via-[#d4a017] to-[#053463]" />
          <div className="px-2 py-2 space-y-1">
            <p className="font-doc-body text-[9.5px] font-bold text-slate-500 leading-none">
              {badgeTop}
            </p>
            <p className="font-doc-body text-[12px] font-bold text-[#053463] leading-tight whitespace-nowrap">
              {displayYear}
            </p>
            {displayCode && (
              <span className="inline-block font-sans text-[8.5px] font-bold tracking-wider text-[#0d5ea8] bg-blue-50 border border-blue-200/80 rounded-full px-2 py-0.5 leading-none">
                {displayCode}
              </span>
            )}
          </div>
        </div>

        {/* Floating delicate gold double-rule */}
        <div className="absolute inset-x-0 -bottom-[5px] h-[1.5px] bg-gradient-to-r from-transparent via-[#d4a017] to-transparent" />
      </div>

      {/* Document Title Block */}
      {(titleKh || subtitleEn) && (
        <div className="text-center pt-1 space-y-0.5">
          {titleKh && (
            <h2 className="font-m1 text-[20px] text-[#053463] leading-[1.72]">
              {titleKh}
            </h2>
          )}
          {subtitleEn && (
            <div className="flex items-center justify-center gap-2.5">
              <span className="inline-block h-[1px] w-8 bg-gradient-to-r from-transparent to-[#d4a017]/80" />
              <p className="font-tnr italic font-bold text-[14.5px] text-[#9f1239] tracking-wide leading-tight">
                {subtitleEn}
              </p>
              <span className="inline-block h-[1px] w-8 bg-gradient-to-l from-transparent to-[#d4a017]/80" />
            </div>
          )}
        </div>
      )}
    </header>
  );
}
