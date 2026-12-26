import React from 'react';
import { formatKhmerFullDate, formatKhmerMonthOnly } from '../../utils/khmerDate';
import { toKhmerNum } from '../../data/schoolData';
import SheetLetterhead from './SheetLetterhead';
import SheetSignatures from './SheetSignatures';
import SheetFooter from './SheetFooter';

const STATUS = {
  absent: { text: 'អវត្តមានឥតច្បាប់', color: 'text-[#c81e1e]' },
  permission: { text: 'មានច្បាប់', color: 'text-violet-700' }
};

/**
 * Official A4 daily letter telling a guardian that a student was absent or on leave.
 * One letter per student per day: every shift the student missed that day is listed on it.
 */
export default function GuardianLetter({ letter, cls, dateISO, settings, directorName }) {
  const { student, status, shifts, absentDays, leaveDays } = letter;
  const isLeave = status === 'permission';
  const day = formatKhmerFullDate(dateISO);
  const teacher = cls?.teacher && cls.teacher !== 'គ្មានគ្រូបង្រៀន' ? cls.teacher : '';
  const note = [...new Set(shifts.map(s => s.note).filter(Boolean))].join('។ ');
  const label = 'border border-[#053463]/25 bg-[#f1f5fb] px-3 py-2 text-[#053463] font-bold whitespace-nowrap w-[1%]';
  const value = 'border border-[#053463]/25 px-3 py-2 font-bold';

  return (
    <article
      className={`rsr-letter rsr-a4-page print-sheet bg-white mx-auto border border-slate-200/90 px-11 py-8 w-[210mm] max-w-full space-y-4 font-doc-body text-[13.5px] leading-[2] text-slate-900`}
    >
      <SheetLetterhead
        settings={settings}
        titleKh="លិខិតជូនដំណឹងប្រចាំថ្ងៃ"
        subtitleEn={isLeave ? 'Daily Notice to Guardian: Student Leave' : 'Daily Notice to Guardian: Student Absence'}
      />

      <div>
        <p className="text-center">
          <span className="font-m1 text-[#053463]">សូមគោរពជូន</span>
        </p>
        <p className="text-center font-bold">
          លោក លោកស្រី ជាមាតាបិតា ឬអាណាព្យាបាលរបស់សិស្ស {student.name}
        </p>
      </div>

      <p>
        <span className="font-m1 text-[#053463]">កម្មវត្ថុ៖</span>{' '}
        {isLeave ? 'ជូនដំណឹងអំពីការសុំច្បាប់ឈប់សម្រាករបស់សិស្ស' : 'ជូនដំណឹងអំពីអវត្តមានរបស់សិស្ស'}
      </p>

      <p className="indent-12">
        {settings.schoolNameKh} មានកិត្តិយសសូមជម្រាបជូន លោក លោកស្រី ឱ្យបានជ្រាបថា សិស្សដែលមានព័ត៌មានខាងក្រោម{' '}
        {isLeave ? 'បានសុំច្បាប់ឈប់សម្រាកពីការសិក្សា' : 'បានអវត្តមានពីការសិក្សា ដោយពុំមានច្បាប់អនុញ្ញាត'} នៅ{day}។
      </p>

      <table data-wrap className="w-full border-collapse text-[13px] leading-[1.7]">
        <tbody>
          <tr>
            <td className={label}>ឈ្មោះសិស្ស</td>
            <td className={`${value} w-[36%]`}>{student.name}</td>
            <td className={label}>ភេទ</td>
            <td className={value}>{student.gender || '—'}</td>
          </tr>
          <tr>
            <td className={label}>ថ្នាក់</td>
            <td className={value}>{cls?.name || '—'}</td>
            <td className={label}>អត្តលេខ</td>
            <td className={value}>{student.studentCode || '—'}</td>
          </tr>
          <tr>
            <td className={label}>វេន</td>
            <td className={value}>{shifts.map(s => s.label).join(' និង ')}</td>
            <td className={label}>ម៉ោងសិក្សា</td>
            <td className={value}>{cls?.timeLabel || '—'}</td>
          </tr>
          <tr>
            <td className={label}>ស្ថានភាព</td>
            <td className={value}>
              {shifts.every(s => s.status === status) ? (
                <span className={STATUS[status].color}>{STATUS[status].text}</span>
              ) : (
                shifts.map(s => (
                  <p key={s.id}>
                    {s.label}៖ <span className={STATUS[s.status].color}>{STATUS[s.status].text}</span>
                  </p>
                ))
              )}
            </td>
            <td className={label}>មូលហេតុ</td>
            <td className={value}>{note || (isLeave ? 'ពុំបានបញ្ជាក់' : 'ពុំទាន់ទទួលបានព័ត៌មាន')}</td>
          </tr>
          <tr>
            <td className={label}>សរុបក្នុងខែ</td>
            <td className={value} colSpan={3}>
              {formatKhmerMonthOnly(dateISO.slice(0, 7))} (គិតត្រឹមថ្ងៃទី{toKhmerNum(Number(dateISO.slice(8)))})៖ អវត្តមានឥតច្បាប់{' '}
              {toKhmerNum(absentDays)} ថ្ងៃ និងមានច្បាប់ {toKhmerNum(leaveDays)} ថ្ងៃ
            </td>
          </tr>
        </tbody>
      </table>

      <p className="indent-12">
        {isLeave
          ? 'អាស្រ័យហេតុនេះ សូម លោក លោកស្រី មេត្តាជ្រាប និងជួយរំលឹកសិស្សឱ្យតាមដានមេរៀនដែលបានខកខាន ព្រមទាំងមករៀនវិញតាមការកំណត់។ ប្រសិនបើ លោក លោកស្រី ពុំបានដឹងអំពីការសុំច្បាប់នេះទេ សូមទាក់ទងមកគ្រូបន្ទុកថ្នាក់ ឬសាលាជាបន្ទាន់។'
          : 'អាស្រ័យហេតុនេះ សូម លោក លោកស្រី មេត្តាជ្រាប និងទាក់ទងមកគ្រូបន្ទុកថ្នាក់ ឬសាលា ដើម្បីបញ្ជាក់អំពីមូលហេតុ ព្រមទាំងជួយជំរុញសិស្សឱ្យមករៀនបានទៀងទាត់ និងតាមដានមេរៀនដែលបានខកខាន។'}
        {settings.phone ? ` ទូរសព្ទសាលា៖ ${settings.phone}។` : ''}
      </p>

      <p className="indent-12">សូម លោក លោកស្រី មេត្តាទទួលនូវការគោរពរាប់អានដ៏ខ្ពង់ខ្ពស់ពីយើងខ្ញុំ។</p>

      <SheetSignatures
        directorName={directorName}
        rightTitle="គ្រូទទួលបន្ទុកថ្នាក់"
        rightName={teacher}
        showGuardian
        compact
      />

      <SheetFooter settings={settings} />
    </article>
  );
}
