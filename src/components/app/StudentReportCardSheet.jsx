import React from 'react';
import { User } from 'lucide-react';
import { RSR_GRADE_SCALE, formatKhmerYearMonth, toKhmerNum } from '../../data/schoolData';
import SheetLetterhead from './SheetLetterhead';
import SheetSignatures from './SheetSignatures';
import SignatureDate from './SignatureDate';
import SheetFooter from './SheetFooter';

function getSubjectRemark(score, max) {
  if (score === '' || score === undefined || score === null || !max) return { text: '—', cls: 'text-slate-400' };
  const n = Number(score);
  if (!Number.isFinite(n)) return { text: '—', cls: 'text-slate-400' };
  const pct = (n / max) * 100;
  if (pct >= 85) return { text: 'ល្អប្រសើរ', cls: 'text-emerald-700 font-bold' };
  if (pct >= 70) return { text: 'ល្អ', cls: 'text-[#0d5ea8] font-bold' };
  if (pct >= 50) return { text: 'មធ្យម', cls: 'text-amber-700 font-semibold' };
  return { text: 'គួរខិតខំ', cls: 'text-rose-600 font-semibold' };
}

function getGradeBadgeStyle(letter) {
  if (letter === 'A') return 'bg-emerald-100 text-emerald-800 border-emerald-300';
  if (letter === 'B') return 'bg-blue-100 text-[#053463] border-blue-300';
  if (letter === 'C') return 'bg-sky-100 text-sky-800 border-sky-300';
  if (letter === 'D') return 'bg-amber-100 text-amber-800 border-amber-300';
  if (letter === 'E') return 'bg-orange-100 text-orange-800 border-orange-300';
  if (letter === 'F') return 'bg-rose-100 text-rose-800 border-rose-300';
  return 'bg-slate-100 text-slate-600 border-slate-200';
}

/**
 * StudentReportCardSheet
 * Official Royal RSR A4 Portrait Student Report Card with student photo frame,
 * subject breakdown, attendance summary, parent/teacher remarks, and 3-column signatures.
 */
export default function StudentReportCardSheet({
  className = '',
  row,
  subjects = [],
  subjectMaxes = {},
  defaultMax = 100,
  isWeighted = false,
  totalStudents = 0,
  currentClass = null,
  settings = {},
  directorInfo = { name: '' },
  yearMonth = '',
  attRow = null
}) {
  if (!row || !row.student) return null;

  const student = row.student;
  const teacherName =
    currentClass?.teacher && currentClass.teacher !== 'គ្មានគ្រូបង្រៀន'
      ? currentClass.teacher
      : '—';
  const gradeLetter = row.grade?.letter || '—';
  const gradeKh = row.grade?.labelKm || row.grade?.kh || '';
  const isPassed = row.result === 'Passed' || (typeof row.average === 'number' && row.average >= 50);
  const hasResult = row.average !== null && row.average !== undefined;
  const maxTotal = subjects.reduce((sum, sub) => sum + Number(subjectMaxes?.[sub] || defaultMax || 0), 0);
  const periodLabel = formatKhmerYearMonth(yearMonth);
  const periodEn = yearMonth
    ? new Date(`${yearMonth}-01T00:00:00`).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : '';

  const attPresent = attRow?.present ?? 0;
  const attLate = attRow?.late ?? 0;
  const attPerm = attRow?.permission ?? 0;
  const attAbs = attRow?.absent ?? 0;
  const attRate = attRow?.rate ?? null;

  return (
    <article
      className={`${className} rsr-a4-page print-sheet bg-white mx-auto rounded-xl print:rounded-none border border-slate-200/90 print:border-0 shadow-[0_12px_36px_rgba(5,52,99,0.12)] print:shadow-none px-7 py-5 w-[210mm] max-w-full flex flex-col gap-3.5 font-doc-body`}
    >
      <div className="space-y-3.5">
        {/* Elevated Royal RSR Letterhead (No National Motto) */}
        <SheetLetterhead
          settings={settings}
          titleKh={`ព្រឹត្តិបត្រពិន្ទុប្រចាំ${periodLabel}`}
          subtitleEn={`Student Monthly Report Card${periodEn ? ` — ${periodEn}` : ''}`}
          badgeTop="ឆ្នាំសិក្សា"
          badgeValue={settings.academicYear}
          badgeSub={settings.schoolCode}
        />

        {/* Student Profile Showcase Card + Official Portrait Photo */}
        <section className="rounded-2xl border border-[#053463]/20 border-l-4 border-l-[#d4a017] bg-[#f8fafd] p-3.5 flex flex-row items-center gap-4">
          {/* Student Portrait Photo Frame (Classic 4:5 Ratio) */}
          <div className="w-[96px] h-[120px] shrink-0 rounded-xl p-1 bg-white border-2 border-[#053463]/25 ring-1 ring-[#d4a017]/60 shadow-sm flex items-center justify-center overflow-hidden">
            {student.photo ? (
              <img
                src={student.photo}
                alt={student.name}
                className="w-full h-full object-cover rounded-lg"
              />
            ) : (
              <div className="w-full h-full rounded-lg bg-gradient-to-b from-blue-50 to-slate-100 border border-dashed border-[#053463]/25 flex flex-col items-center justify-center text-[#053463]/45 gap-1">
                <User className="w-9 h-9" />
                <span className="text-[9.5px] font-bold">រូបសិស្ស</span>
              </div>
            )}
          </div>

          {/* Student Information Grid */}
          <div className="flex-1 min-w-0 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[12px]">
            <div className="col-span-2 flex flex-wrap items-baseline gap-x-2 border-b border-slate-200/90 pb-1">
              <span className="text-[11px] text-slate-500">ឈ្មោះសិស្ស៖</span>
              <strong className="font-m1 text-[16px] text-[#053463] leading-[1.6]">{student.name}</strong>
              {student.englishName && (
                <span className="font-tnr font-bold text-[12px] uppercase text-[#1757ad] tracking-wide">
                  ({student.englishName})
                </span>
              )}
            </div>
            <div>
              <span className="text-slate-500">ភេទ៖ </span>
              <strong className={student.gender === 'ស្រី' ? 'text-rose-700' : 'text-[#053463]'}>
                {student.gender || '—'}
              </strong>
              <span className="font-tnr text-[10.5px] text-slate-400 ml-1">
                ({student.gender === 'ស្រី' ? 'Female' : 'Male'})
              </span>
            </div>
            <div>
              <span className="text-slate-500">អត្តលេខ៖ </span>
              <strong className="font-tnr text-[#053463]">{student.studentCode || '—'}</strong>
            </div>
            <div>
              <span className="text-slate-500">ថ្នាក់៖ </span>
              <strong className="text-slate-900">{currentClass?.name || '—'}</strong>
            </div>
            <div>
              <span className="text-slate-500">វេន/ម៉ោង៖ </span>
              <strong className="font-tnr text-[11.5px] text-slate-800">
                {currentClass?.timeLabel || currentClass?.shift || '—'}
              </strong>
            </div>
            <div className="col-span-2">
              <span className="text-slate-500">គ្រូទទួលបន្ទុក៖ </span>
              <strong className="text-[#c81e1e]">{teacherName}</strong>
              {currentClass?.room && (
                <span className="ml-3 text-slate-600">
                  បន្ទប់៖ <strong className="font-tnr text-[#053463]">{currentClass.room}</strong>
                </span>
              )}
            </div>
          </div>

          {/* Right: Golden Class Rank Medallion */}
          <div className="w-[106px] shrink-0 rounded-xl border border-[#d4a017]/60 bg-gradient-to-b from-[#fffbeb] via-white to-[#fef3c7]/60 overflow-hidden text-center shadow-sm">
            <div className="bg-[#053463] text-[#FFDE59] py-1 px-1.5 text-[9.5px] font-bold">
              ចំណាត់ថ្នាក់
            </div>
            <div className="py-2 px-1.5 space-y-1">
              <p className="font-m1 text-[20px] text-[#b45309] leading-[1.45]">
                {row.rank ? `លេខ ${toKhmerNum(row.rank)}` : '—'}
              </p>
              {totalStudents > 0 && (
                <p className="text-[9.5px] text-slate-500 font-semibold">
                  ក្នុង {toKhmerNum(totalStudents)} នាក់
                </p>
              )}
              <span
                className={`inline-block px-2 py-0.5 rounded-full border text-[9.5px] font-bold ${getGradeBadgeStyle(
                  gradeLetter
                )}`}
              >
                និទ្ទេស {gradeLetter}
              </span>
            </div>
          </div>
        </section>

        {/* Subject Breakdown Table */}
        <section className="space-y-2">
          <table className="w-full border-collapse text-[12px]">
            <thead>
              <tr className="bg-[#053463] text-[#FFDE59]">
                <th className="border border-[#07244f] py-2 px-1.5 w-10 text-center font-tnr">Nº</th>
                <th className="border border-[#07244f] py-2 px-3 text-left">
                  <div>មុខវិជ្ជា / វិញ្ញាសា</div>
                  <div className="text-[9px] font-tnr font-normal text-blue-200">Subject / Component</div>
                </th>
                <th className="border border-[#07244f] py-2 px-2 w-24 text-center bg-[#1757ad] text-white">
                  <div>{isWeighted ? 'ភាគរយ (%)' : 'ពិន្ទុពេញ'}</div>
                  <div className="text-[9px] font-tnr font-normal opacity-90">{isWeighted ? 'Percentage' : 'Max Score'}</div>
                </th>
                <th className="border border-[#07244f] py-2 px-2 w-28 text-center bg-[#0d5ea8] text-[#FFDE59]">
                  <div>ពិន្ទុទទួលបាន</div>
                  <div className="text-[9px] font-tnr font-normal text-blue-100">Score Obtained</div>
                </th>
                <th className="border border-[#07244f] py-2 px-2 w-28 text-center">
                  <div>សេចក្តីវាយតម្លៃ</div>
                  <div className="text-[9px] font-tnr font-normal text-blue-200">Remarks</div>
                </th>
              </tr>
            </thead>
            <tbody>
              {subjects.map((sub, i) => {
                const cMax = Number(subjectMaxes?.[sub] || defaultMax || 100);
                const val = row.scores?.[sub];
                const hasVal = val !== '' && val !== undefined && val !== null;
                const remark = getSubjectRemark(val, cMax);
                return (
                  <tr key={sub} className="even:bg-[#f8fafd] h-9">
                    <td className="border border-slate-300 py-1.5 px-1.5 text-center font-tnr font-bold text-[#053463]">
                      {i + 1}
                    </td>
                    <td className="border border-slate-300 py-1.5 px-3 font-semibold text-slate-900">
                      {sub}
                    </td>
                    <td className="border border-slate-300 py-1.5 px-2 text-center font-tnr text-slate-600 font-semibold">
                      {isWeighted ? `${cMax}%` : cMax}
                    </td>
                    <td className="border border-slate-300 py-1.5 px-2 text-center font-tnr font-bold text-[13.5px] text-[#053463]">
                      {hasVal ? val : '—'}
                    </td>
                    <td className={`border border-slate-300 py-1.5 px-2 text-center text-[11px] ${remark.cls}`}>
                      {remark.text}
                    </td>
                  </tr>
                );
              })}
              <tr className="bg-[#fef3c7] font-bold text-[#053463]">
                <td colSpan={2} className="border border-[#07244f]/60 py-2 px-3 text-right">
                  ពិន្ទុសរុបរួម (Total Score)
                </td>
                <td className="border border-[#07244f]/60 py-2 px-2 text-center font-tnr text-slate-700">
                  {isWeighted ? '100%' : maxTotal || '—'}
                </td>
                <td className="border border-[#07244f]/60 py-2 px-2 text-center font-tnr text-[14px] text-[#c81e1e]">
                  {row.total ?? '—'}
                </td>
                <td className="border border-[#07244f]/60 py-2 px-2 text-center text-[11px]">
                  {hasResult ? (isPassed ? 'ជាប់ (Passed)' : 'ធ្លាក់ (Failed)') : '—'}
                </td>
              </tr>
            </tbody>
          </table>

          {/* 4-Tile Result KPI Summary */}
          <div className="grid grid-cols-4 gap-2.5 text-center">
            <div className="rounded-xl border border-[#dce4ef] bg-[#f8fafd] py-2 px-2">
              <p className="text-[10px] text-slate-500 font-bold">ពិន្ទុសរុប</p>
              <p className="font-tnr font-bold text-[18px] text-[#053463] leading-tight mt-0.5">
                {row.total ?? '—'}
              </p>
            </div>
            <div className="rounded-xl border border-blue-200 bg-blue-50/70 py-2 px-2">
              <p className="text-[10px] text-[#0d5ea8] font-bold">មធ្យមភាគ</p>
              <p className="font-tnr font-bold text-[18px] text-[#053463] leading-tight mt-0.5">
                {hasResult ? row.average.toFixed(2) : '—'}
              </p>
            </div>
            <div className={`rounded-xl border py-2 px-2 ${getGradeBadgeStyle(gradeLetter)}`}>
              <p className="text-[10px] font-bold opacity-85">និទ្ទេស</p>
              <p className="font-tnr font-bold text-[18px] leading-tight mt-0.5">
                {gradeLetter}
                {gradeKh && <span className="font-doc-body text-[10px] ml-1">({gradeKh})</span>}
              </p>
            </div>
            <div
              className={`rounded-xl border py-2 px-2 ${
                !hasResult
                  ? 'bg-slate-50 border-slate-200 text-slate-500'
                  : isPassed
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              <p className="text-[10px] font-bold opacity-85">លទ្ធផល</p>
              <p className="text-[13.5px] font-bold leading-tight mt-1">
                {hasResult ? (isPassed ? 'ជាប់ • Passed' : 'ធ្លាក់ • Failed') : '—'}
              </p>
            </div>
          </div>
        </section>

        {/* Monthly Attendance Summary Strip */}
        <section className="rounded-xl border border-[#dce4ef] bg-white overflow-hidden">
          <div className="bg-[#eff4fb] border-b border-[#dce4ef] px-3 py-1.5 flex items-center justify-between text-[11px] font-bold text-[#053463]">
            <span>សង្ខេបវត្តមានប្រចាំ{periodLabel} (Attendance Summary)</span>
            <span className="font-tnr text-[#0d5ea8]">
              {attRate !== null ? `Attendance Rate: ${attRate}%` : 'មិនទាន់មានទិន្នន័យវត្តមាន'}
            </span>
          </div>
          <div className="grid grid-cols-5 divide-x divide-slate-200 text-center py-2 text-[11px]">
            <div>
              <div className="text-slate-500 text-[10px]">វត្តមាន (P)</div>
              <strong className="text-emerald-700 text-[14px]">{toKhmerNum(attPresent)}</strong>
            </div>
            <div>
              <div className="text-slate-500 text-[10px]">មកយឺត (Late)</div>
              <strong className="text-sky-700 text-[14px]">{toKhmerNum(attLate)}</strong>
            </div>
            <div>
              <div className="text-slate-500 text-[10px]">សុំច្បាប់ (Perm)</div>
              <strong className="text-violet-700 text-[14px]">{toKhmerNum(attPerm)}</strong>
            </div>
            <div>
              <div className="text-slate-500 text-[10px]">អវត្តមាន (Abs)</div>
              <strong className="text-rose-600 text-[14px]">{toKhmerNum(attAbs)}</strong>
            </div>
            <div>
              <div className="text-slate-500 text-[10px]">អត្រាវត្តមាន</div>
              <strong className="font-tnr text-[#053463] text-[14px]">
                {attRate !== null ? `${attRate}%` : '—'}
              </strong>
            </div>
          </div>
        </section>

        {/* Teacher & Parent Remarks Boxes */}
        <section className="grid grid-cols-2 gap-3 text-[11px]">
          <div className="rounded-xl border border-slate-300/90 bg-slate-50/50 p-3 space-y-2">
            <p className="font-bold text-[#053463] text-[11px]">
              យោបល់គ្រូទទួលបន្ទុកថ្នាក់ (Teacher&apos;s Remark)
            </p>
            <div className="space-y-3 pt-1">
              <div className="border-b border-dotted border-slate-400 h-2.5" />
              <div className="border-b border-dotted border-slate-400 h-2.5" />
              <div className="border-b border-dotted border-slate-400 h-2.5" />
            </div>
          </div>
          <div className="rounded-xl border border-slate-300/90 bg-slate-50/50 p-3 space-y-2">
            <p className="font-bold text-[#053463] text-[11px]">
              យោបល់អាណាព្យាបាលសិស្ស (Parent&apos;s Remark)
            </p>
            <div className="space-y-3 pt-1">
              <div className="border-b border-dotted border-slate-400 h-2.5" />
              <div className="border-b border-dotted border-slate-400 h-2.5" />
              <div className="border-b border-dotted border-slate-400 h-2.5" />
            </div>
          </div>
        </section>

        {/* Compact Grade Scale Legend (Live RSR Scale) */}
        <div className="rounded-lg bg-[#f8fafd] border border-slate-200 px-3 py-1.5 text-[9.5px] text-slate-600 flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5 font-tnr">
          <span className="font-doc-body font-bold text-[#053463]">កម្រិតនិទ្ទេស៖</span>
          {RSR_GRADE_SCALE.map((g, i) => {
            const upper = i === 0 ? 100 : RSR_GRADE_SCALE[i - 1].min - 1;
            const rangeText = g.min === 0 ? `<${upper + 1}` : `${g.min}–${upper}`;
            return (
              <span key={g.letter}>
                <strong className={g.color.split(' ')[0]}>{g.letter}</strong> ({rangeText})
              </span>
            );
          })}
        </div>
      </div>

      {/* Official 3-Column Signatures (Khmer M1 names + generous signing space) */}
      <SheetSignatures
        directorName={directorInfo?.name || '...................'}
        rightTitle="គ្រូទទួលបន្ទុកថ្នាក់"
        rightName={teacherName}
        showGuardian
        compact
      />

      <SheetFooter settings={settings} />
    </article>
  );
}
