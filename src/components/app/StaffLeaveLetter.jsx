import React from 'react';
import { formatKhmerFullDate } from '../../utils/khmerDate';
import { toKhmerNum } from '../../data/schoolData';
import SheetLetterhead from './SheetLetterhead';
import SheetSignatures from './SheetSignatures';
import SheetFooter from './SheetFooter';

const SHIFT_NAMES = { morning: 'វេនព្រឹក', noon: 'វេនថ្ងៃត្រង់', afternoon: 'វេនរសៀល' };

/** Shift wording shared by the leave form, the list and the letter. */
export const leaveShiftLabel = scope => SHIFT_NAMES[scope] || 'ពេញមួយថ្ងៃ';

/** Official A4 leave application from a teacher to the director. */
export default function StaffLeaveLetter({ leave, teacher, settings, directorName }) {
  const self = teacher?.gender === 'ស្រី' ? 'នាងខ្ញុំ' : teacher?.gender === 'ប្រុស' ? 'ខ្ញុំបាទ' : 'ខ្ញុំបាទ/នាងខ្ញុំ';
  const from = formatKhmerFullDate(leave.startDate);
  const to = formatKhmerFullDate(leave.endDate || leave.startDate);
  const oneDay = from === to;
  const reviewed = leave.reviewedAt ? ` នៅ${formatKhmerFullDate(new Date(leave.reviewedAt))}` : '';
  const decision = {
    approved: { text: `បានអនុញ្ញាត${reviewed}`, color: 'text-emerald-700' },
    rejected: { text: `មិនអនុញ្ញាត${reviewed}`, color: 'text-[#c81e1e]' }
  }[leave.status] || { text: 'រង់ចាំការពិនិត្យ និងសម្រេច', color: 'text-amber-700' };
  const label = 'border border-[#053463]/25 bg-[#f1f5fb] px-3 py-2 text-[#053463] font-bold whitespace-nowrap w-[1%]';
  const value = 'border border-[#053463]/25 px-3 py-2 font-bold';
  const heading = 'font-m1 text-[#053463]';

  return (
    <article className="rsr-letter rsr-a4-page print-sheet bg-white mx-auto border border-slate-200/90 px-11 py-8 w-[210mm] max-w-full space-y-3.5 font-doc-body text-[13.5px] leading-[2] text-slate-900">
      <SheetLetterhead settings={settings} titleKh="ពាក្យសុំច្បាប់ឈប់សម្រាក" subtitleEn="Staff Leave Application" />

      <p>
        {self} ឈ្មោះ <b>{leave.teacherName}</b> មានតួនាទីជា <b>{teacher?.classRole || 'គ្រូបង្រៀន'}</b> នៅ
        {settings.schoolNameKh}។
      </p>

      <div className="text-center">
        <p className={heading}>សូមគោរពជូន</p>
        <p className="font-bold">លោកនាយក{settings.schoolNameKh}</p>
      </div>

      <div>
        <p>
          <span className={heading}>កម្មវត្ថុ៖</span> សំណើសុំច្បាប់ឈប់សម្រាកចំនួន {toKhmerNum(leave.days || 1)} ថ្ងៃ
        </p>
        <p className="whitespace-pre-wrap">
          <span className={heading}>មូលហេតុ៖</span> {leave.reason || '................................................'}
        </p>
      </div>

      <p className="indent-12">
        តបតាមកម្មវត្ថុ និងមូលហេតុខាងលើ {self} សូមគោរពជម្រាបជូន លោកនាយក មេត្តាជ្រាបថា {self} សូមអនុញ្ញាតឈប់សម្រាក{' '}
        {oneDay ? `នៅ${from}` : `ចាប់ពី${from} ដល់${to}`} ដូចមានព័ត៌មានខាងក្រោម៖
      </p>

      <table data-wrap className="w-full border-collapse text-[13px] leading-[1.7]">
        <tbody>
          <tr>
            <td className={label}>ប្រភេទច្បាប់</td>
            <td className={`${value} w-[36%]`}>{leave.leaveType}</td>
            <td className={label}>វេន</td>
            <td className={value}>{leaveShiftLabel(leave.shiftScope)}</td>
          </tr>
          <tr>
            <td className={label}>ចំនួនថ្ងៃ</td>
            <td className={value}>{toKhmerNum(leave.days || 1)} ថ្ងៃ</td>
            <td className={label}>គ្រូជំនួស</td>
            <td className={value}>{leave.substituteTeacher || 'មិនទាន់កំណត់'}</td>
          </tr>
          <tr>
            <td className={label}>សេចក្តីសម្រេច</td>
            <td className={value} colSpan={3}>
              <span className={decision.color}>{decision.text}</span>
              {leave.reviewNote ? ` (មតិនាយក៖ ${leave.reviewNote})` : ''}
            </td>
          </tr>
        </tbody>
      </table>

      <p className="indent-12">
        អាស្រ័យហេតុនេះ សូម លោកនាយក មេត្តាពិនិត្យ និងអនុញ្ញាតតាមការគួរ។ {self} សូមសន្យាថានឹងត្រឡប់មកបំពេញការងារវិញតាមកាលកំណត់។
      </p>
      <p className="indent-12">សូម លោកនាយក មេត្តាទទួលនូវការគោរពដ៏ខ្ពង់ខ្ពស់ពី{self}។</p>

      <SheetSignatures
        directorName={directorName}
        directorTitle={leave.status === 'rejected' ? 'បានឃើញ និងពិនិត្យ' : undefined}
        rightTitle="ហត្ថលេខាសាមីខ្លួន"
        rightName={leave.teacherName}
        date={leave.createdAt ? new Date(leave.createdAt) : null}
      />

      <SheetFooter settings={settings} />
    </article>
  );
}
