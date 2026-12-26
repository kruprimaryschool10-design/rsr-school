import React from 'react';
import { getSchoolSettings } from '../../data/schoolData';

/** Official A4 table/sheet footer showing school name, address, page orientation & academic year. */
export default function SheetFooter({ settings = null, orientation = 'A4 Portrait', className = '' }) {
  const s = settings || getSchoolSettings();
  return (
    <footer
      className={`rsr-sheet-footer shrink-0 border-t border-slate-300 pt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 font-doc-body ${className}`}
    >
      <span>
        {s.schoolNameKh}
        {s.location ? ` • ${s.location}` : ''}
      </span>
      <span className="font-doc-body text-[#0B3673]">
        {orientation} • ឆ្នាំសិក្សា {s.academicYear}
      </span>
    </footer>
  );
}
