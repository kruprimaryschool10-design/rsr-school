import React from 'react';
import { getKhmerLunarSolar } from '../../utils/khmerDate';

/** Renders automatic official Cambodian Lunar (ចន្ទគតិ) & Solar (សុរិយគតិ) signature date lines. */
export default function SignatureDate({
  date = null,
  location = 'ត្បូងឃ្មុំ',
  className = ''
}) {
  const { lunar, solar } = getKhmerLunarSolar(date, location);
  return (
    <div className={`leading-[1.65] text-slate-800 ${className}`}>
      {lunar && <p className="text-[10px] sm:text-[11px] font-doc-body whitespace-nowrap">{lunar}</p>}
      <p className="text-[10.5px] sm:text-[11.5px] font-doc-body whitespace-nowrap">{solar}</p>
    </div>
  );
}
