import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download } from 'lucide-react';
import {
  KHMER_MONTHS,
  getTodayISO,
  formatKhmerYearMonth,
  getWeeklyAttendanceSheet,
  getMonthlyAttendanceReport,
  getWeeklyStaffAttendanceSheet,
  getMonthlyStaffAttendanceReport,
  getTeacherShiftLabel,
  getDirectorInfo,
  subscribeToSchoolData,
  downloadCSV,
  toKhmerNum
} from '../../data/schoolData';
import A4SheetFrame from './A4SheetFrame';
import SheetLetterhead from './SheetLetterhead';
import SheetSignatures from './SheetSignatures';
import ExportButtons from './ExportButtons';
import SignatureDate from './SignatureDate';
import SheetFooter from './SheetFooter';

/**
 * OfficialAttendanceSheet
 * Unified royal RSR A4 Portrait Attendance List supporting BOTH:
 *  - entity="student" (វត្តមានសិស្ស / Students' Attendance List)
 *  - entity="staff"   (វត្តមានគ្រូបង្រៀន / Staff Attendance List)
 *
 * Exact same official A4 format, zero pre-filled blank rows, live pull from check-ins/marks,
 * with 3 crisp modes: Weekly (M–F) | Monthly Summary | Blank Sheet.
 */
export default function OfficialAttendanceSheet({
  entity = 'student', // 'student' | 'staff'
  cls = null,
  staffList = [],
  teachers = [],
  settings = {},
  dataVersion = 0,
  onDone = null,
  onError = null
}) {
  const isStaff = entity === 'staff';
  const directorInfo = getDirectorInfo(teachers);

  const [viewMode, setViewMode] = useState('weekly'); // 'weekly' | 'monthly' | 'blank'
  const [weekAnchorISO, setWeekAnchorISO] = useState(() => getTodayISO());
  const [yearMonth, setYearMonth] = useState(() => getTodayISO().slice(0, 7));
  const [shiftFilter, setShiftFilter] = useState('auto'); // 'auto' | 'morning' | 'noon' | 'afternoon'
  const [liveTick, setLiveTick] = useState(0);

  useEffect(() => subscribeToSchoolData(() => setLiveTick(v => v + 1)), []);

  const isLive = viewMode !== 'blank';

  const shiftWeek = (deltaDays) => {
    const dt = new Date(`${weekAnchorISO}T00:00:00`);
    dt.setDate(dt.getDate() + deltaDays);
    setWeekAnchorISO(
      `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
    );
  };

  const shiftMonth = (deltaMonths) => {
    const [y, m] = yearMonth.split('-').map(Number);
    const dt = new Date(y, m - 1 + deltaMonths, 1);
    setYearMonth(`${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`);
  };

  const monthParts = useMemo(() => {
    const [y, m] = yearMonth.split('-').map(Number);
    return { monthLabel: KHMER_MONTHS[(m || 1) - 1] || '', year: y || new Date().getFullYear() };
  }, [yearMonth]);

  const weekly = useMemo(() => {
    if (isStaff) return getWeeklyStaffAttendanceSheet(staffList, weekAnchorISO, shiftFilter);
    return getWeeklyAttendanceSheet(cls, weekAnchorISO, shiftFilter);
  }, [isStaff, staffList, cls, weekAnchorISO, shiftFilter, dataVersion, liveTick]);

  const monthly = useMemo(() => {
    if (isStaff) return getMonthlyStaffAttendanceReport(staffList, yearMonth, shiftFilter);
    return getMonthlyAttendanceReport(cls, yearMonth, shiftFilter);
  }, [isStaff, staffList, cls, yearMonth, shiftFilter, dataVersion, liveTick]);

  const recordsList = useMemo(() => {
    if (isStaff) return weekly.staff || [];
    return Array.isArray(cls?.studentsList) ? cls.studentsList : [];
  }, [isStaff, weekly.staff, cls]);

  const monthlyTotals = useMemo(() => {
    const map = {};
    let present = 0;
    let permission = 0;
    let absent = 0;
    let late = 0;
    let rateSum = 0;
    let rateCount = 0;
    let totalWorkedMins = 0;
    let hasWorked = false;
    monthly.rows.forEach(r => {
      const id = isStaff ? r.staff.id : r.student.id;
      map[id] = r;
      present += r.present;
      permission += r.permission;
      absent += r.absent;
      late += r.late;
      if (typeof r.totalWorkedMinutes === 'number') {
        totalWorkedMins += r.totalWorkedMinutes;
        hasWorked = true;
      }
      if (r.rate !== null) {
        rateSum += r.rate;
        rateCount += 1;
      }
    });
    return {
      map,
      present,
      permission,
      absent,
      late,
      recordedDays: monthly.dates.length,
      avgRate: rateCount > 0 ? Math.round(rateSum / rateCount) : null,
      totalWorkedMinutes: hasWorked ? totalWorkedMins : null
    };
  }, [monthly, isStaff]);

  const formatWorkedKh = (mins) => {
    if (typeof mins !== 'number' || !Number.isFinite(mins)) return '';
    const h = Math.floor(mins / 60);
    const m = Math.round(mins % 60);
    return `${toKhmerNum(h)}ម៉ោង ${toKhmerNum(m)}នាទី`;
  };

  const formatTime12 = (hhmm) => {
    if (!hhmm || !String(hhmm).includes(':')) return '';
    const [hRaw, mRaw] = String(hhmm).split(':').map(Number);
    if (!Number.isFinite(hRaw) || !Number.isFinite(mRaw)) return hhmm;
    const ampm = hRaw >= 12 ? 'PM' : 'AM';
    const h12 = hRaw % 12 || 12;
    return `${h12}:${String(mRaw).padStart(2, '0')} ${ampm}`;
  };

  const shortShiftLabel = (item) => getTeacherShiftLabel(item).replace(/^វេន/, '').trim();

  const femaleCount = useMemo(
    () => (isStaff ? 0 : recordsList.filter(s => s.gender === 'ស្រី').length),
    [isStaff, recordsList]
  );

  const renderMark = (status) => {
    if (status === 'present') return <span className="font-bold text-emerald-700 text-[13px] leading-none">✓</span>;
    if (status === 'permission') return <span className="font-bold text-violet-700 text-[11px] leading-none">ច</span>;
    if (status === 'absent') return <span className="font-bold text-rose-600 text-[11px] leading-none">អ</span>;
    if (status === 'late') return <span className="font-bold text-amber-600 text-[11px] leading-none">យ</span>;
    return null;
  };

  const sheetSelector = isStaff ? '.rsr-official-staff-att-sheet' : '.rsr-official-student-att-sheet';
  const exportName = isStaff
    ? `RSR_Staff_Attendance_${viewMode}_${viewMode === 'monthly' ? yearMonth : weekAnchorISO}`
    : `RSR_Student_Attendance_${cls?.name || 'Class'}_${viewMode}_${viewMode === 'monthly' ? yearMonth : weekAnchorISO}`;

  const handleExportExcel = () => {
    if (recordsList.length === 0) return;
    if (viewMode === 'monthly') {
      const headers = ['Nº', 'Name', isStaff ? 'Role / Shift' : 'Latin Name', 'Present', 'Permission', 'Absent', 'Late', 'Total Days', 'Rate %'];
      const rows = recordsList.map((item, idx) => {
        const rec = monthlyTotals.map[item.id] || { present: 0, permission: 0, absent: 0, late: 0, recorded: 0, rate: null };
        return [
          idx + 1,
          item.name || '',
          isStaff ? `${item.classRole || item.role || ''} (${getTeacherShiftLabel(item)})` : (item.englishName || ''),
          rec.present,
          rec.permission,
          rec.absent,
          rec.late,
          rec.recorded,
          rec.rate !== null ? `${rec.rate}%` : '—'
        ];
      });
      downloadCSV(`${exportName}.csv`, headers, rows);
    } else {
      const headers = ['Nº', 'Name', isStaff ? 'Role / Shift' : 'Latin Name', ...weekly.days.map(d => `${d.short} (${d.dayNum})`), 'Note'];
      const lookup = isStaff ? weekly.byStaff : weekly.byStudent;
      const rows = recordsList.map((item, idx) => {
        const rowAtt = lookup[item.id] || { cells: {}, summaryNote: '' };
        return [
          idx + 1,
          item.name || '',
          isStaff ? getTeacherShiftLabel(item) : (item.englishName || ''),
          ...weekly.days.map(d => rowAtt.cells[d.iso] || ''),
          rowAtt.summaryNote || ''
        ];
      });
      downloadCSV(`${exportName}.csv`, headers, rows);
    }
  };

  const titleKh = isStaff
    ? (viewMode === 'monthly' ? 'សរុបវត្តមានគ្រូបង្រៀនប្រចាំខែ ' : 'បញ្ជីវត្តមានគ្រូបង្រៀន ')
    : (viewMode === 'monthly' ? 'សរុបវត្តមានសិស្សប្រចាំខែ ' : 'វត្តមានសិស្ស ');

  const subtitleEn = isStaff
    ? (viewMode === 'monthly' ? 'Monthly Staff Attendance Summary' : 'Staff Attendance List')
    : (viewMode === 'monthly' ? 'Monthly Attendance Summary' : "Students' Attendance List");

  const periodTag = viewMode === 'monthly'
    ? `${monthParts.monthLabel}-${toKhmerNum(monthParts.year)}`
    : `${weekly.monthLabel}-${toKhmerNum(weekly.year)}`;

  const colSpanAll = isStaff ? 13 : 12;

  return (
    <div className="space-y-3">
      {/* Control Bar (Hidden in Print/PDF/PNG) */}
      <div className="print-hide bg-white rounded-2xl border border-[#e3e9f2] shadow-2xs p-3 flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Week or Khmer Month Picker */}
          {viewMode === 'monthly' ? (
            <div className="inline-flex items-center gap-1 bg-[#f4f7fb] border border-[#dce4ef] rounded-xl p-1">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                className="p-1.5 rounded-lg hover:bg-white text-[#053463] transition"
                title="ខែមុន"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-2.5 text-xs font-bold text-[#053463] whitespace-nowrap">
                {formatKhmerYearMonth(yearMonth)}
              </span>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                className="p-1.5 rounded-lg hover:bg-white text-[#053463] transition"
                title="ខែបន្ទាប់"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setYearMonth(getTodayISO().slice(0, 7))}
                className="ml-0.5 px-2.5 py-1 rounded-lg bg-white hover:bg-blue-50 text-[11px] font-bold text-[#0d5ea8] border border-blue-200/70 transition whitespace-nowrap"
              >
                ខែនេះ
              </button>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1 bg-[#f4f7fb] border border-[#dce4ef] rounded-xl p-1">
              <button
                type="button"
                onClick={() => shiftWeek(-7)}
                className="p-1.5 rounded-lg hover:bg-white text-[#053463] transition"
                title="សប្តាហ៍មុន"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-2 text-xs font-bold text-[#053463] whitespace-nowrap">
                {weekly.rangeLabel}
              </span>
              <button
                type="button"
                onClick={() => shiftWeek(7)}
                className="p-1.5 rounded-lg hover:bg-white text-[#053463] transition"
                title="សប្តាហ៍បន្ទាប់"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setWeekAnchorISO(getTodayISO())}
                className="ml-0.5 px-2.5 py-1 rounded-lg bg-white hover:bg-blue-50 text-[11px] font-bold text-[#0d5ea8] border border-blue-200/70 transition whitespace-nowrap"
              >
                សប្តាហ៍នេះ
              </button>
            </div>
          )}

          {/* 3-Mode Switcher */}
          <div className="inline-flex flex-wrap bg-slate-100 p-0.5 rounded-xl text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setViewMode('weekly')}
              className={`px-2.5 py-1.5 rounded-lg transition whitespace-nowrap ${
                viewMode === 'weekly' ? 'bg-emerald-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ប្រចាំសប្តាហ៍ (M–F)
            </button>
            <button
              type="button"
              onClick={() => setViewMode('monthly')}
              className={`px-2.5 py-1.5 rounded-lg transition whitespace-nowrap ${
                viewMode === 'monthly' ? 'bg-[#0B3673] text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              សរុបប្រចាំខែ
            </button>
            <button
              type="button"
              onClick={() => setViewMode('blank')}
              className={`px-2.5 py-1.5 rounded-lg transition whitespace-nowrap ${
                viewMode === 'blank' ? 'bg-slate-700 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ទម្រង់ទទេ (កត់ដៃ)
            </button>
          </div>
        </div>

        {/* Bottom row: Shift filter + Live pills + Export buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5">
            {isLive && (
              <>
                <select
                  value={shiftFilter}
                  onChange={e => setShiftFilter(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-700 focus:outline-none focus:border-[#0B3673]"
                >
                  <option value="auto">គ្រប់វេន (ស្វ័យប្រវត្តិ)</option>
                  <option value="morning">វេនព្រឹក (07:30-10:30)</option>
                  <option value="noon">វេនថ្ងៃត្រង់ (10:30-14:00)</option>
                  <option value="afternoon">វេនរសៀល-ល្ងាច (13:00-19:00)</option>
                </select>
                <div className="flex flex-wrap items-center gap-1 text-[10.5px] font-bold">
                  {viewMode === 'monthly' && (
                    <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#053463] border border-blue-200">
                      កត់បាន {toKhmerNum(monthlyTotals.recordedDays)} ថ្ងៃ
                    </span>
                  )}
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    មក {toKhmerNum(viewMode === 'monthly' ? monthlyTotals.present : weekly.stats.present)}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200">
                    ច្បាប់ {toKhmerNum(viewMode === 'monthly' ? monthlyTotals.permission : weekly.stats.permission)}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                    អត់ {toKhmerNum(viewMode === 'monthly' ? monthlyTotals.absent : weekly.stats.absent)}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                    យឺត {toKhmerNum(viewMode === 'monthly' ? monthlyTotals.late : weekly.stats.late)}
                  </span>
                  {viewMode === 'monthly' && monthlyTotals.avgRate !== null && (
                    <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200">
                      មធ្យម {toKhmerNum(monthlyTotals.avgRate)}%
                    </span>
                  )}
                </div>
              </>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {recordsList.length > 0 && (
              <button
                type="button"
                onClick={handleExportExcel}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-bold"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Excel</span>
              </button>
            )}
            <ExportButtons
              filename={exportName}
              target={sheetSelector}
              orientation="portrait"
              compact
              onDone={onDone}
              onError={onError}
            />
          </div>
        </div>
      </div>

      {/* OFFICIAL UNIFIED A4 PORTRAIT SHEET */}
      <A4SheetFrame
        title={isStaff ? `វត្តមានគ្រូបង្រៀន (${periodTag})` : `វត្តមានសិស្ស — ${cls?.name || ''} (${periodTag})`}
        subtitle="A4 បញ្ឈរ"
        orientation="portrait"
        targetSelector={sheetSelector}
        filename={exportName}
      >
        <div
          className={`${sheetSelector.slice(1)} rsr-print-fill rsr-a4-page print-sheet bg-white mx-auto rounded-xl print:rounded-none border border-slate-200/90 print:border-0 shadow-[0_12px_36px_rgba(5,52,99,0.12)] print:shadow-none px-7 py-6 flex flex-col gap-4 w-[210mm] max-w-full`}
        >
          {/* Unified Royal RSR Letterhead + Metadata Strip */}
          <div className="space-y-3">
            <SheetLetterhead
              settings={settings}
              titleKh={`${titleKh}(${periodTag})`}
              subtitleEn={subtitleEn}
            />
            {isStaff ? (
              <div className="bg-[#fef3c7] border border-[#053463]/30 rounded-lg px-3.5 py-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs font-tnr text-[#053463] font-bold">
                <span>
                  School:{' '}
                  <span className="text-[#c81e1e] font-doc-body font-bold">{settings.schoolNameKh}</span>
                </span>
                <span>Period: <span className="text-[#c81e1e] font-doc-body">{periodTag}</span></span>
                <span>Academic Year: <span className="text-[#c81e1e] font-doc-body">{settings.academicYear}</span></span>
                <span className="font-doc-body">
                  បុគ្គលិកសរុប៖ <span className="text-[#053463]">{toKhmerNum(recordsList.length)} នាក់</span>
                </span>
              </div>
            ) : (
              <div className="bg-[#fef3c7] border border-[#053463]/30 rounded-lg px-3.5 py-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs font-tnr text-[#053463] font-bold">
                <span>
                  Teacher&apos;s Name:{' '}
                  <span className="text-[#c81e1e] font-doc-body font-bold">
                    {cls?.teacher && cls.teacher !== 'គ្មានគ្រូបង្រៀន' ? cls.teacher : '—'}
                  </span>
                </span>
                <span>Coursebook: <span className="text-[#c81e1e]">{cls?.courseBook || cls?.code || cls?.name || '—'}</span></span>
                <span>Room: <span className="text-[#c81e1e]">{cls?.room || '—'}</span></span>
                <span>Time: <span className="text-[#c81e1e]">{cls?.timeLabel || cls?.shift || '—'}</span></span>
                <span className="font-doc-body">
                  សរុប៖ <span className="text-[#053463]">{toKhmerNum(recordsList.length)}</span>
                  <span className="text-rose-700 ml-1">(ស្រី {toKhmerNum(femaleCount)})</span>
                </span>
              </div>
            )}
          </div>

          {/* MONTHLY SUMMARY TABLE */}
          {viewMode === 'monthly' ? (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs font-doc-body">
                <thead>
                  <tr className="bg-[#0B3673] text-[#FFDE59]">
                    <th className="border border-[#07244f] py-2.5 px-1 w-7 text-center font-bold font-sans whitespace-nowrap">Nº</th>
                    {!isStaff && (
                      <th className="border border-[#07244f] py-2.5 px-1 w-11 text-center font-bold font-sans whitespace-nowrap">I.D</th>
                    )}
                    <th className={`border border-[#07244f] py-2.5 px-2 text-left font-bold whitespace-nowrap ${isStaff ? '' : 'w-[24%]'}`}>
                      <div>{isStaff ? 'ឈ្មោះគ្រូ' : 'ឈ្មោះភាសាខ្មែរ'}</div>
                      <div className="text-[9.5px] font-sans font-normal text-blue-200">{isStaff ? 'Name' : 'Names in Khmer'}</div>
                    </th>
                    <th className={`border border-[#07244f] py-2.5 px-2 text-left font-bold whitespace-nowrap ${isStaff ? '' : 'w-[21%]'}`}>
                      <div>{isStaff ? 'តួនាទី / វេន' : 'ឈ្មោះឡាតាំង'}</div>
                      <div className="text-[9.5px] font-sans font-normal text-blue-200">{isStaff ? 'Role / Shift' : 'Names in Latin'}</div>
                    </th>
                    {!isStaff && (
                      <th className="border border-[#07244f] py-2.5 px-1 w-8 text-center font-bold font-sans whitespace-nowrap">Sex</th>
                    )}
                    <th className="border border-[#07244f] py-2 px-1 w-9 text-center font-bold bg-emerald-700 text-white whitespace-nowrap">
                      <div>មក</div><div className="text-[8.5px] font-sans font-normal opacity-90">P</div>
                    </th>
                    <th className="border border-[#07244f] py-2 px-1 w-10 text-center font-bold bg-violet-700 text-white whitespace-nowrap">
                      <div>ច្បាប់</div><div className="text-[8.5px] font-sans font-normal opacity-90">Perm</div>
                    </th>
                    <th className="border border-[#07244f] py-2 px-1 w-9 text-center font-bold bg-rose-700 text-white whitespace-nowrap">
                      <div>អត់</div><div className="text-[8.5px] font-sans font-normal opacity-90">Abs</div>
                    </th>
                    <th className="border border-[#07244f] py-2 px-1 w-9 text-center font-bold bg-amber-600 text-white whitespace-nowrap">
                      <div>យឺត</div><div className="text-[8.5px] font-sans font-normal opacity-90">Late</div>
                    </th>
                    {isStaff && (
                      <>
                        <th className="border border-[#07244f] py-2 px-1 w-[52px] text-center font-bold bg-sky-700 text-white whitespace-nowrap">
                          <div>ចម្ងាយ</div><div className="text-[8.5px] font-sans font-normal opacity-90">GPS (m)</div>
                        </th>
                        <th className="border border-[#07244f] py-2 px-1 w-[72px] text-center font-bold bg-indigo-700 text-white whitespace-nowrap">
                          <div>សរុបម៉ោង</div><div className="text-[8.5px] font-sans font-normal opacity-90">Hrs/Mins</div>
                        </th>
                      </>
                    )}
                    <th className="border border-[#07244f] py-2 px-1 w-10 text-center font-bold bg-[#1757ad] text-white whitespace-nowrap">
                      <div>សរុប</div><div className="text-[8.5px] font-sans font-normal opacity-90">Days</div>
                    </th>
                    <th className="border border-[#07244f] py-2 px-1 w-12 text-center font-bold bg-[#1757ad] text-[#FFDE59] whitespace-nowrap">
                      <div>អត្រា</div><div className="text-[8.5px] font-sans font-normal text-blue-100">Rate %</div>
                    </th>
                    <th className="border border-[#07244f] py-2.5 px-1.5 w-[60px] text-center font-bold whitespace-nowrap">
                      <div>ផ្សេងៗ</div><div className="text-[9.5px] font-sans font-normal text-blue-200">Note</div>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {recordsList.map((item, idx) => {
                    const rec = monthlyTotals.map[item.id] || { present: 0, permission: 0, absent: 0, late: 0, recorded: 0, rate: null };
                    const rateCls =
                      rec.rate === null ? 'text-slate-400'
                        : rec.rate >= 90 ? 'text-emerald-700 bg-emerald-50/70 font-bold'
                        : rec.rate >= 80 ? 'text-amber-700 bg-amber-50/70 font-bold'
                        : 'text-rose-700 bg-rose-50/80 font-bold';
                    const noteText = rec.rate !== null && rec.rate < 80 ? 'ត្រូវតាមដាន' : (item.other || '');
                    return (
                      <tr key={item.id || idx} className={`even:bg-[#f8fafd] ${isStaff ? 'h-8' : 'h-9'}`}>
                        <td className="border border-slate-400/80 py-1.5 px-1 text-center font-bold text-[#0B3673] font-sans">{idx + 1}</td>
                        {!isStaff && (
                          <td className="border border-slate-400/80 py-1.5 px-1 text-center font-sans text-xs text-slate-600">{item.studentCode || ''}</td>
                        )}
                        <td className={`border border-slate-400/80 py-1.5 px-2 font-bold text-slate-900 ${isStaff ? 'text-[11.5px] whitespace-nowrap' : ''}`}>{item.name}</td>
                        <td className={`border border-slate-400/80 py-1.5 px-2 text-slate-700 ${isStaff ? 'text-[10.5px] whitespace-nowrap' : 'text-xs'}`}>
                          {isStaff
                            ? <span className="font-doc-body whitespace-nowrap">{item.classRole || item.role || 'គ្រូបង្រៀន'} • {shortShiftLabel(item)}</span>
                            : <span className="font-sans font-semibold uppercase">{item.englishName || ''}</span>}
                        </td>
                        {!isStaff && (
                          <td className="border border-slate-400/80 py-1.5 px-1 text-center font-sans font-bold text-xs">
                            <span className={item.gender === 'ស្រី' ? 'text-rose-600' : 'text-[#0B3673]'}>{item.gender === 'ស្រី' ? 'F' : 'M'}</span>
                          </td>
                        )}
                        <td className="border border-slate-400/80 text-center font-sans font-bold text-emerald-700">{rec.recorded > 0 ? rec.present : ''}</td>
                        <td className="border border-slate-400/80 text-center font-sans font-bold text-violet-700">{rec.permission > 0 ? rec.permission : (rec.recorded > 0 ? '0' : '')}</td>
                        <td className={`border border-slate-400/80 text-center font-sans font-bold ${rec.absent > 0 ? 'text-rose-600 bg-rose-50/70' : 'text-slate-500'}`}>{rec.absent > 0 ? rec.absent : (rec.recorded > 0 ? '0' : '')}</td>
                        <td className={`border border-slate-400/80 text-center font-sans font-bold ${rec.late > 0 ? 'text-amber-600 bg-amber-50/60' : 'text-slate-500'}`}>{rec.late > 0 ? rec.late : (rec.recorded > 0 ? '0' : '')}</td>
                        {isStaff && (
                          <>
                            <td className="border border-slate-400/80 text-center font-sans text-[10.5px] font-bold whitespace-nowrap px-1">
                              {typeof rec.avgDistanceMeters === 'number' ? (
                                <span className={rec.avgDistanceMeters <= 200 ? 'text-emerald-700' : 'text-rose-600'}>
                                  {rec.avgDistanceMeters}m
                                </span>
                              ) : ''}
                            </td>
                            <td className="border border-slate-400/80 text-center font-doc-body text-[10px] font-bold text-indigo-800 whitespace-nowrap px-1">
                              {formatWorkedKh(rec.totalWorkedMinutes)}
                            </td>
                          </>
                        )}
                        <td className="border border-slate-400/80 text-center font-sans font-bold text-[#0B3673]">{rec.recorded > 0 ? rec.recorded : ''}</td>
                        <td className={`border border-slate-400/80 text-center font-sans text-xs ${rateCls}`}>{rec.rate !== null ? `${rec.rate}%` : '—'}</td>
                        <td className={`border border-slate-400/80 py-1 px-1 text-[10px] leading-tight text-center ${rec.rate !== null && rec.rate < 80 ? 'text-rose-700 font-bold' : 'text-slate-600'}`}>{noteText}</td>
                      </tr>
                    );
                  })}
                  {recordsList.length === 0 && (
                    <tr>
                      <td colSpan={colSpanAll} className="border border-slate-400/80 py-8 px-4 text-center text-xs font-bold text-slate-500 bg-slate-50/60">
                        {isStaff ? 'មិនទាន់មានបុគ្គលិកនៅឡើយទេ' : `មិនទាន់មានសិស្សក្នុងថ្នាក់ «${cls?.name || ''}» នៅឡើយទេ`}
                      </td>
                    </tr>
                  )}
                </tbody>
                {recordsList.length > 0 && (
                  <tfoot>
                    <tr className="bg-[#fef3c7] font-bold text-[#053463] text-[11px]">
                      <td colSpan={isStaff ? 3 : 5} className="border border-[#07244f] py-1.5 px-2.5 text-right">
                        សរុបរួមប្រចាំ{formatKhmerYearMonth(yearMonth)} ({toKhmerNum(monthlyTotals.recordedDays)} ថ្ងៃបានកត់)
                      </td>
                      <td className="border border-[#07244f] text-center font-sans text-emerald-800">{monthlyTotals.present}</td>
                      <td className="border border-[#07244f] text-center font-sans text-violet-800">{monthlyTotals.permission}</td>
                      <td className="border border-[#07244f] text-center font-sans text-rose-700">{monthlyTotals.absent}</td>
                      <td className="border border-[#07244f] text-center font-sans text-amber-800">{monthlyTotals.late}</td>
                      {isStaff && (
                        <>
                          <td className="border border-[#07244f] text-center font-sans text-[10px] text-sky-900">≤200m</td>
                          <td className="border border-[#07244f] text-center font-doc-body text-[9.5px] text-indigo-900 whitespace-nowrap px-1">
                            {formatWorkedKh(monthlyTotals.totalWorkedMinutes) || '—'}
                          </td>
                        </>
                      )}
                      <td className="border border-[#07244f] text-center font-sans">{monthlyTotals.present + monthlyTotals.permission + monthlyTotals.absent}</td>
                      <td className="border border-[#07244f] text-center font-sans">{monthlyTotals.avgRate !== null ? `${monthlyTotals.avgRate}%` : '—'}</td>
                      <td className="border border-[#07244f] text-center text-[9.5px] text-slate-600">{isStaff ? 'មធ្យមបុគ្គលិក' : 'មធ្យមថ្នាក់'}</td>
                    </tr>
                  </tfoot>
                )}
              </table>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-[10px] font-doc-body text-slate-600">
                <span>
                  {isStaff
                    ? 'ទាញទិន្នន័យស្វ័យប្រវត្តិពីការចុះវត្តមានផ្ទាល់ខ្លួនរបស់គ្រូ (GPS) និងសុំច្បាប់ដែលបានអនុម័ត'
                    : 'ទាញទិន្នន័យស្វ័យប្រវត្តិពីការចុះវត្តមានសិស្សរបស់គ្រូក្នុងប្រព័ន្ធ (មក = វត្តមាន + មកយឺត)'}
                </span>
                <span className="font-sans text-slate-500">≥90% ល្អ • 80–89% មធ្យម • &lt;80% ត្រូវតាមដាន</span>
              </div>
            </div>
          ) : (
            /* WEEKLY M–F OR BLANK SHEET */
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs font-doc-body">
                <thead>
                  <tr className="bg-[#0B3673] text-[#FFDE59]">
                    <th rowSpan={2} className="border border-[#07244f] py-2.5 px-1 w-7 text-center font-bold font-sans whitespace-nowrap">Nº</th>
                    {!isStaff && (
                      <th rowSpan={2} className="border border-[#07244f] py-2.5 px-1 w-11 text-center font-bold font-sans whitespace-nowrap">I.D</th>
                    )}
                    <th rowSpan={2} className={`border border-[#07244f] py-2.5 px-2 text-left font-bold whitespace-nowrap ${isStaff ? '' : 'w-[20%]'}`}>
                      <div>{isStaff ? 'ឈ្មោះគ្រូ' : 'ឈ្មោះភាសាខ្មែរ'}</div>
                      <div className="text-[9.5px] font-sans font-normal text-blue-200">{isStaff ? 'Name' : 'Names in Khmer'}</div>
                    </th>
                    <th rowSpan={2} className={`border border-[#07244f] py-2.5 px-2 text-left font-bold whitespace-nowrap ${isStaff ? '' : 'w-[19%]'}`}>
                      <div>{isStaff ? 'តួនាទី / វេន' : 'ឈ្មោះឡាតាំង'}</div>
                      <div className="text-[9.5px] font-sans font-normal text-blue-200">{isStaff ? 'Role / Shift' : 'Names in Latin'}</div>
                    </th>
                    {!isStaff && (
                      <th rowSpan={2} className="border border-[#07244f] py-2.5 px-1 w-9 text-center font-bold font-sans whitespace-nowrap">Sex</th>
                    )}
                    {weekly.days.map(day => (
                      <th key={day.short} className="border border-[#07244f] py-1.5 px-0.5 w-[26px] text-center font-bold font-sans bg-[#1757ad] text-white">
                        {day.short}
                      </th>
                    ))}
                    {isStaff ? (
                      <>
                        <th rowSpan={2} className="border border-[#07244f] py-2 px-1 w-[56px] text-center font-bold bg-emerald-700 text-white whitespace-nowrap">
                          <div>ម៉ោងចូល</div><div className="text-[8.5px] font-sans font-normal opacity-90">In</div>
                        </th>
                        <th rowSpan={2} className="border border-[#07244f] py-2 px-1 w-[56px] text-center font-bold bg-[#1757ad] text-white whitespace-nowrap">
                          <div>ម៉ោងចេញ</div><div className="text-[8.5px] font-sans font-normal opacity-90">Out</div>
                        </th>
                        <th rowSpan={2} className="border border-[#07244f] py-2 px-1 w-[72px] text-center font-bold bg-indigo-700 text-white whitespace-nowrap">
                          <div>សរុបម៉ោង</div><div className="text-[8.5px] font-sans font-normal opacity-90">Duration</div>
                        </th>
                        <th rowSpan={2} className="border border-[#07244f] py-2 px-1 w-[48px] text-center font-bold bg-sky-700 text-white whitespace-nowrap">
                          <div>ចម្ងាយ</div><div className="text-[8.5px] font-sans font-normal opacity-90">GPS</div>
                        </th>
                      </>
                    ) : (
                      <th rowSpan={2} className="border border-[#07244f] py-2.5 px-2 w-[82px] text-center font-bold whitespace-nowrap">
                        <div>ថ្ងៃចូលរៀន</div><div className="text-[10px] font-sans font-normal text-blue-200">Started date</div>
                      </th>
                    )}
                    <th rowSpan={2} className="border border-[#07244f] py-2.5 px-1 w-[60px] text-center font-bold whitespace-nowrap">
                      <div>ផ្សេងៗ</div><div className="text-[9px] font-sans font-normal text-blue-200">Note</div>
                    </th>
                  </tr>
                  <tr className="bg-[#fef3c7] h-5 text-[10px] text-[#053463] font-sans font-bold">
                    {weekly.days.map(day => (
                      <th
                        key={day.iso}
                        className={`border border-[#07244f] text-center min-w-[26px] ${
                          isLive && day.hasData ? 'bg-amber-200/90 text-[#053463]' : 'text-amber-800/75'
                        }`}
                      >
                        {isLive ? day.dayNum : ''}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {recordsList.map((item, idx) => {
                    const lookup = isStaff ? weekly.byStaff : weekly.byStudent;
                    const rowAtt = lookup[item.id] || { cells: {}, summaryNote: '' };
                    const displayOther = isLive && rowAtt.summaryNote
                      ? (item.other ? `${rowAtt.summaryNote} • ${item.other}` : rowAtt.summaryNote)
                      : (item.other || '');
                    return (
                      <tr key={item.id || idx} className={`even:bg-[#f8fafd] ${isStaff ? 'h-8' : 'h-9'}`}>
                        <td className="border border-slate-400/80 py-1.5 px-1 text-center font-bold text-[#0B3673] font-sans">{idx + 1}</td>
                        {!isStaff && (
                          <td className="border border-slate-400/80 py-1.5 px-1.5 text-center font-sans text-xs text-slate-600">{item.studentCode || ''}</td>
                        )}
                        <td className={`border border-slate-400/80 py-1.5 font-bold text-slate-900 ${isStaff ? 'px-2 text-[11.5px] whitespace-nowrap' : 'px-2.5'}`}>{item.name}</td>
                        <td className={`border border-slate-400/80 py-1.5 px-2 text-slate-700 ${isStaff ? 'text-[10.5px] whitespace-nowrap' : 'text-xs'}`}>
                          {isStaff
                            ? <span className="font-doc-body whitespace-nowrap">{item.classRole || item.role || 'គ្រូបង្រៀន'} • {shortShiftLabel(item)}</span>
                            : <span className="font-sans font-semibold uppercase">{item.englishName || ''}</span>}
                        </td>
                        {!isStaff && (
                          <td className="border border-slate-400/80 py-1.5 px-1 text-center font-sans font-bold text-xs">
                            <span className={item.gender === 'ស្រី' ? 'text-rose-600' : 'text-[#0B3673]'}>{item.gender === 'ស្រី' ? 'F' : 'M'}</span>
                          </td>
                        )}
                        {weekly.days.map(day => (
                          <td
                            key={day.iso}
                            className={`border border-slate-400/80 text-center align-middle ${
                              isLive && rowAtt.cells[day.iso] === 'absent' ? 'bg-rose-50/70'
                                : isLive && rowAtt.cells[day.iso] === 'permission' ? 'bg-violet-50/70'
                                : isLive && rowAtt.cells[day.iso] === 'late' ? 'bg-amber-50/70'
                                : ''
                            }`}
                          >
                            {isLive ? renderMark(rowAtt.cells[day.iso]) : null}
                          </td>
                        ))}
                        {isStaff ? (
                          <>
                            <td className="border border-slate-400/80 py-1 px-1 text-center font-sans text-[10px] font-bold whitespace-nowrap">
                              {isLive && rowAtt.lastCheckInTime ? (
                                <span className={rowAtt.lastLateMinutes > 0 ? 'text-amber-700' : 'text-emerald-700'}>
                                  {formatTime12(rowAtt.lastCheckInTime)}
                                </span>
                              ) : null}
                            </td>
                            <td className="border border-slate-400/80 py-1 px-1 text-center font-sans text-[10px] font-bold whitespace-nowrap">
                              {isLive && rowAtt.lastCheckOutTime ? (
                                <span className={rowAtt.lastEarlyMinutes > 0 ? 'text-amber-700' : 'text-[#053463]'}>
                                  {formatTime12(rowAtt.lastCheckOutTime)}
                                </span>
                              ) : null}
                            </td>
                            <td className="border border-slate-400/80 py-1 px-1 text-center font-doc-body text-[10px] font-bold text-indigo-800 whitespace-nowrap">
                              {isLive && typeof rowAtt.totalWorkedMinutes === 'number'
                                ? formatWorkedKh(rowAtt.totalWorkedMinutes)
                                : null}
                            </td>
                            <td className="border border-slate-400/80 py-1 px-1 text-center font-sans text-[10px] font-bold whitespace-nowrap">
                              {isLive && typeof rowAtt.lastDistanceMeters === 'number' ? (
                                <span
                                  className={`inline-block px-1.5 py-0.5 rounded-full border ${
                                    rowAtt.lastInsideZone !== false && rowAtt.lastDistanceMeters <= 200
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                      : 'bg-rose-50 text-rose-700 border-rose-200'
                                  }`}
                                >
                                  {rowAtt.lastDistanceMeters}m
                                </span>
                              ) : null}
                            </td>
                          </>
                        ) : (
                          <td className="border border-slate-400/80 py-1.5 px-1.5 text-center font-sans text-xs text-slate-700 whitespace-nowrap">
                            {item.enrollmentDate || item.enrolledAt || ''}
                          </td>
                        )}
                        <td className="border border-slate-400/80 py-1 px-1.5 text-[10px] leading-tight text-slate-700 text-center">
                          {displayOther}
                        </td>
                      </tr>
                    );
                  })}
                  {recordsList.length === 0 && (
                    <tr>
                      <td colSpan={colSpanAll} className="border border-slate-400/80 py-8 px-4 text-center text-xs font-bold text-slate-500 bg-slate-50/60">
                        {isStaff ? 'មិនទាន់មានបុគ្គលិកនៅឡើយទេ' : `មិនទាន់មានសិស្សក្នុងថ្នាក់ «${cls?.name || ''}» នៅឡើយទេ`}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
              {isLive && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-[10.5px] font-doc-body text-slate-600">
                    <div className="flex flex-wrap items-center gap-3">
                      <span><strong className="text-emerald-700 font-sans">✓</strong> = {isStaff ? 'វត្តមាន' : 'មករៀន'}</span>
                      <span><strong className="text-violet-700">ច</strong> = សុំច្បាប់</span>
                      <span><strong className="text-rose-600">អ</strong> = អវត្តមាន</span>
                      <span><strong className="text-amber-600">យ</strong> = {isStaff ? 'យឺត/ចេញមុន' : 'មកយឺត'}</span>
                    </div>
                    <span className="text-[10px] text-slate-500">
                      សប្តាហ៍៖ {weekly.rangeLabel} • កត់បាន {toKhmerNum(weekly.stats.recordedDays)}/៥ ថ្ងៃ
                    </span>
                  </div>
                  {isStaff && weekly.stats.recordedDays === 0 && (
                    <p className="print-hide mt-2 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200/80 text-[10.5px] text-amber-900 text-center">
                      មិនទាន់មានទិន្នន័យចុះវត្តមានគ្រូក្នុងសប្តាហ៍នេះទេ — ពេលគ្រូចុះវត្តមានក្នុងផ្ទាំង <strong>«វត្តមានផ្ទាល់ខ្លួន»</strong> (GPS) នោះសញ្ញា <strong>✓</strong>, <strong>ម៉ោងចូល</strong>, <strong>ម៉ោងចេញ</strong> និង<strong>ចម្ងាយ (m)</strong> នឹងលោតចូលដោយស្វ័យប្រវត្តិ។
                    </p>
                  )}
                </>
              )}
            </div>
          )}

          {/* Official Signatures (Khmer M1 names + generous 1/3 signing space) */}
          <SheetSignatures
            directorName={directorInfo.name}
            rightTitle={isStaff ? 'អ្នករៀបចំរបាយការណ៍' : 'គ្រូទទួលបន្ទុកថ្នាក់'}
            rightName={
              isStaff
                ? settings.schoolNameKh
                : (cls?.teacher && cls.teacher !== 'គ្មានគ្រូបង្រៀន' ? cls.teacher : '................................')
            }
          />

          <SheetFooter settings={settings} />
        </div>
      </A4SheetFrame>
    </div>
  );
}
