import React from 'react';
import SignatureDate from './SignatureDate';

/**
 * SheetSignatures
 * Unified official Cambodian school signature block for all A4 worksheets:
 * - Both Director & Teacher names rendered in Khmer OS Muol Light / M1 (`font-m1`)
 * - Generous blank signing space (`min-h-[96px]`, ~25mm / 1/3 signature area) for ink signature & stamp
 * - Both names stay perfectly aligned on the exact same horizontal baseline
 * - Optional 3rd center column for Guardian (`showGuardian`) on Student Report Cards
 */
export default function SheetSignatures({
  directorName = '',
  directorTitle = 'បានឃើញ និងឯកភាព',
  rightTitle = 'គ្រូទទួលបន្ទុកថ្នាក់',
  rightName = '',
  location = 'ត្បូងឃ្មុំ',
  date = null,
  showGuardian = false,
  compact = false
}) {
  // Visual ~1.5cm ink-to-ink gap (spacer 38px + ~18px natural Khmer ascender/descender line-height)
  const sigSpaceClass = compact ? 'min-h-[28px]' : 'min-h-[38px]';
  const nameClass = compact
    ? 'font-m1 text-[12px] text-[#0B3673] leading-[1.45] w-full pl-[18%] text-center'
    : 'font-m1 text-[13.5px] text-[#0B3673] leading-[1.45] w-full pl-[33%] text-center';
  const displayDirector = directorName || '................................';
  const displayRight = rightName || '................................';

  return (
    <div
      className={`grid ${
        showGuardian ? 'grid-cols-[1fr_auto_1fr] gap-4' : 'grid-cols-2 gap-8'
      } items-stretch pt-2 break-inside-avoid text-center font-doc-body text-slate-900`}
    >
      {/* Left: Director */}
      <div className="flex flex-col items-center">
        <div className="space-y-0">
          <p className={`font-m1 text-[#053463] leading-[1.55] ${compact ? 'text-[11.5px]' : 'text-[13.5px]'}`}>
            {directorTitle}
          </p>
          <p className={`font-bold text-slate-700 leading-[1.4] ${compact ? 'text-[11.5px]' : 'text-[13px]'}`}>
            នាយកសាលា
          </p>
        </div>
        <div className={`flex-1 w-full ${sigSpaceClass}`} />
        <p className={nameClass}>{displayDirector}</p>
      </div>

      {/* Optional Center: Guardian (Report Cards) */}
      {showGuardian && (
        <div className="flex flex-col items-center">
          <div className="space-y-0">
            <p className="text-[10.5px] text-slate-500 leading-[1.4]">បានទទួលជ្រាប</p>
            <p className={`font-bold text-slate-700 leading-[1.4] ${compact ? 'text-[11.5px]' : 'text-[13px]'}`}>
              អាណាព្យាបាលសិស្ស
            </p>
          </div>
          <div className={`flex-1 w-full ${sigSpaceClass}`} />
          <p className="font-doc-body text-[12px] text-slate-400 leading-[1.45]">
            .................................
          </p>
        </div>
      )}

      {/* Right: Teacher / Preparer */}
      <div className="flex flex-col items-center">
        <div className="space-y-0">
          <SignatureDate date={date} location={location} className={compact ? 'text-[10px]' : 'text-[11.5px]'} />
          <p className={`font-bold text-[#053463] leading-[1.4] ${compact ? 'text-[11.5px]' : 'text-[13px]'}`}>
            {rightTitle}
          </p>
        </div>
        <div className={`flex-1 w-full ${sigSpaceClass}`} />
        <p className={nameClass}>{displayRight}</p>
      </div>
    </div>
  );
}
