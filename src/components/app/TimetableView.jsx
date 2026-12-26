import React, { useState, useEffect, useMemo } from 'react';
import {
  Save,
  Printer,
  CheckCircle2,
  Calendar,
  Clock,
  User,
  Download,
  RotateCcw,
  AlertTriangle,
  UserCheck,
  X,
  BookOpen
} from 'lucide-react';
import {
  TIMETABLE_DAYS,
  TIMETABLE_PERIODS,
  getClassPeriods,
  getStoredTimetables,
  saveClassTimetable,
  getDefaultSubjectsForClass,
  getDirectorInfo,
  getAllClasses,
  downloadCSV,
  toKhmerNum
} from '../../data/schoolData';
import ExportButtons from './ExportButtons';
import SheetFooter from './SheetFooter';
import SignatureDate from './SignatureDate';
import A4SheetFrame from './A4SheetFrame';
import SheetLetterhead from './SheetLetterhead';
import SheetSignatures from './SheetSignatures';

const SUBJECT_COLORS = [
  'bg-blue-50 border-blue-200 text-[#053463]',
  'bg-emerald-50 border-emerald-200 text-emerald-800',
  'bg-amber-50 border-amber-200 text-amber-900',
  'bg-purple-50 border-purple-200 text-purple-800',
  'bg-rose-50 border-rose-200 text-rose-800',
  'bg-teal-50 border-teal-200 text-teal-800'
];

function getSubjectColor(subject) {
  const s = String(subject || '').trim();
  if (!s) return 'bg-slate-50 border-slate-200 text-slate-600';
  let hash = 0;
  for (let i = 0; i < s.length; i++) hash = (hash * 31 + s.charCodeAt(i)) % 997;
  return SUBJECT_COLORS[hash % SUBJECT_COLORS.length];
}

function studiesAt(cls, shift, periodIdx) {
  return getClassPeriods(cls)[shift].some(p => p.idx === periodIdx);
}

function getTodayDayKey() {
  const map = { 1: 'mon', 2: 'tue', 3: 'wed', 4: 'thu', 5: 'fri' };
  return map[new Date().getDay()] || '';
}

export default function TimetableView({
  user,
  isDirector,
  classes,
  teachers,
  settings,
  initialClassId,
  onSelectClassId,
  dataVersion
}) {
  const [mode, setMode] = useState('class'); // 'class' | 'mine'
  const [pickedShift, setPickedShift] = useState('morning'); // 'morning' | 'afternoon'
  const [selectedId, setSelectedId] = useState(() => {
    if (initialClassId && classes.some(c => c.id === initialClassId)) return initialClassId;
    return classes[0]?.id || null;
  });
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (initialClassId && classes.some(c => c.id === initialClassId)) {
      setSelectedId(initialClassId);
      setMode('class');
    }
  }, [initialClassId, classes]);

  const currentClass = classes.find(c => c.id === selectedId) || classes[0] || null;
  // A class shows only the hours it studies. The morning/afternoon switch is needed only for a full-day class.
  const classPeriods = useMemo(() => getClassPeriods(currentClass), [currentClass]);
  const classShifts = ['morning', 'afternoon'].filter(s => classPeriods[s].length > 0);
  const showShiftSwitch = mode === 'mine' || classShifts.length > 1;
  const shift = showShiftSwitch ? pickedShift : classShifts[0];

  // Build "My Teaching Schedule" across ALL school classes where teacher name matches
  const myTeachingGrid = useMemo(() => {
    const allTt = getStoredTimetables();
    const allClasses = getAllClasses();
    const myName = String(user?.name || '').trim().toLowerCase();
    const grid = {};
    TIMETABLE_PERIODS[shift].forEach((_, pIdx) => {
      grid[pIdx] = {};
      TIMETABLE_DAYS.forEach(d => {
        const hits = [];
        allClasses.forEach(cls => {
          if (!studiesAt(cls, shift, pIdx)) return;
          const cell = allTt[cls.id]?.[shift]?.[pIdx]?.[d.key];
          if (cell && cell.subject) {
            const cellTeacher = String(cell.teacher || cls.teacher || '').trim().toLowerCase();
            if (myName && (cellTeacher === myName || cellTeacher.includes(myName))) {
              hits.push({ className: cls.name, subject: cell.subject });
            }
          }
        });
        grid[pIdx][d.key] = hits;
      });
    });
    return grid;
  }, [user?.name, shift, dataVersion]);

  const periods = useMemo(() => {
    if (mode === 'class') return classPeriods[shift];
    const all = TIMETABLE_PERIODS[shift].map((label, idx) => ({ idx, label }));
    const taught = all.filter(p => TIMETABLE_DAYS.some(d => myTeachingGrid[p.idx][d.key].length > 0));
    return taught.length > 0 ? taught : all;
  }, [mode, classPeriods, shift, myTeachingGrid]);

  const directorInfo = getDirectorInfo(teachers);

  const [draft, setDraft] = useState({ morning: {}, afternoon: {} });

  // Reload the form only when this record itself changed, so other people's updates never erase unsaved work
  const recordVersion = useMemo(
    () => JSON.stringify(getStoredTimetables()[currentClass?.id] || null),
    [currentClass?.id, dataVersion]
  );
  useEffect(() => {
    if (!currentClass) return;
    const all = getStoredTimetables();
    const entry = all[currentClass.id] || { morning: {}, afternoon: {} };
    setDraft(JSON.parse(JSON.stringify(entry)));
  }, [currentClass?.id, recordVersion]);

  const handleSelectClass = (id) => {
    setSelectedId(id);
    if (onSelectClassId) onSelectClassId(id);
  };

  const setCell = (pIdx, dayKey, field, val) => {
    setDraft(prev => ({
      ...prev,
      [shift]: {
        ...(prev[shift] || {}),
        [pIdx]: {
          ...(prev[shift]?.[pIdx] || {}),
          [dayKey]: {
            ...(prev[shift]?.[pIdx]?.[dayKey] || { subject: '', teacher: '' }),
            [field]: val
          }
        }
      }
    }));
  };

  const handleSave = () => {
    if (!currentClass) return;
    saveClassTimetable(currentClass.id, draft);
    setToast(`បានរក្សាទុកកាលវិភាគថ្នាក់ «${currentClass.name}» រួចរាល់!`);
    setTimeout(() => setToast(null), 2800);
  };

  const handleClearShift = () => {
    setDraft(prev => {
      const kept = { ...(prev[shift] || {}) };
      periods.forEach(p => delete kept[p.idx]);
      return { ...prev, [shift]: kept };
    });
    setToast(`បានសម្អាត${shift === 'morning' ? 'វេនព្រឹក' : 'វេនរសៀល'}! សូមចុច «រក្សាទុក» ដើម្បីបញ្ជាក់។`);
    setTimeout(() => setToast(null), 2600);
  };

  const handleAssignHomeroomAll = () => {
    if (!currentClass?.teacher || currentClass.teacher === 'គ្មានគ្រូបង្រៀន') {
      setToast('ថ្នាក់នេះមិនទាន់មានគ្រូបន្ទុកថ្នាក់នៅឡើយទេ!');
      setTimeout(() => setToast(null), 2600);
      return;
    }
    let updatedCount = 0;
    const shiftDraft = { ...(draft[shift] || {}) };
    periods.forEach(({ idx: pIdx }) => {
      const row = { ...(shiftDraft[pIdx] || {}) };
      TIMETABLE_DAYS.forEach(d => {
        const cell = row[d.key];
        if (cell?.subject && !cell.teacher) {
          row[d.key] = { ...cell, teacher: currentClass.teacher };
          updatedCount += 1;
        }
      });
      shiftDraft[pIdx] = row;
    });
    setDraft(prev => ({ ...prev, [shift]: shiftDraft }));
    setToast(
      updatedCount > 0
        ? `បានបំពេញគ្រូបន្ទុកថ្នាក់ «${currentClass.teacher}» លើ ${toKhmerNum(updatedCount)} ម៉ោង! សូមចុច «រក្សាទុក»។`
        : 'គ្រប់ម៉ោងដែលមានមុខវិជ្ជាសុទ្ធតែមានឈ្មោះគ្រូរួចហើយ!'
    );
    setTimeout(() => setToast(null), 2800);
  };

  const clearCell = (pIdx, dayKey) => {
    setDraft(prev => ({
      ...prev,
      [shift]: {
        ...(prev[shift] || {}),
        [pIdx]: {
          ...(prev[shift]?.[pIdx] || {}),
          [dayKey]: { subject: '', teacher: '' }
        }
      }
    }));
  };

  const todayKey = getTodayDayKey();

  // Detect double-booked teachers across ALL other classes in the same shift/day/period
  const conflictsMap = useMemo(() => {
    const map = {};
    if (mode !== 'class' || !currentClass) return map;
    const allTt = getStoredTimetables();
    const allClasses = getAllClasses();
    periods.forEach(({ idx: pIdx }) => {
      TIMETABLE_DAYS.forEach(d => {
        const cell = draft[shift]?.[pIdx]?.[d.key];
        const teacherName = String(cell?.teacher || '').trim();
        if (!teacherName || !cell?.subject) return;
        const clash = allClasses.find(cls => {
          if (cls.id === currentClass.id || !studiesAt(cls, shift, pIdx)) return false;
          const other = allTt[cls.id]?.[shift]?.[pIdx]?.[d.key];
          return other?.subject && String(other.teacher || '').trim() === teacherName;
        });
        if (clash) {
          map[`${pIdx}-${d.key}`] = clash.name;
        }
      });
    });
    return map;
  }, [mode, currentClass, shift, periods, draft, dataVersion]);

  const timetableStats = useMemo(() => {
    let filledPeriods = 0;
    const subjects = new Set();
    if (mode === 'mine') {
      periods.forEach(({ idx: pIdx }) => {
        TIMETABLE_DAYS.forEach(d => {
          const hits = myTeachingGrid[pIdx]?.[d.key] || [];
          if (hits.length > 0) {
            filledPeriods += hits.length;
            hits.forEach(h => subjects.add(h.subject));
          }
        });
      });
    } else {
      periods.forEach(({ idx: pIdx }) => {
        TIMETABLE_DAYS.forEach(d => {
          const cell = draft[shift]?.[pIdx]?.[d.key];
          if (cell?.subject) {
            filledPeriods += 1;
            subjects.add(cell.subject.trim());
          }
        });
      });
    }
    return {
      filledPeriods,
      totalSlots: periods.length * TIMETABLE_DAYS.length,
      subjectCount: subjects.size,
      conflictCount: Object.keys(conflictsMap).length
    };
  }, [mode, shift, periods, myTeachingGrid, draft, conflictsMap]);

  const handleExportCSV = () => {
    const headers = ['ម៉ោងសិក្សា', ...TIMETABLE_DAYS.map(d => `ថ្ងៃ${d.label}`)];
    const rows = periods.map(({ label: timeRange, idx: pIdx }) => [
      timeRange,
      ...TIMETABLE_DAYS.map(d => {
        if (mode === 'mine') {
          const hits = myTeachingGrid[pIdx]?.[d.key] || [];
          return hits.map(h => `${h.subject} (${h.className})`).join(' / ');
        }
        const cell = draft[shift]?.[pIdx]?.[d.key];
        if (!cell?.subject) return '';
        return cell.teacher ? `${cell.subject} (${cell.teacher})` : cell.subject;
      })
    ]);
    const fileLabel = mode === 'mine' ? 'MySchedule' : currentClass?.name || 'Class';
    downloadCSV(`RSR_Timetable_${fileLabel}_${shift}.csv`, headers, rows);
    setToast('បានទាញយកកាលវិភាគ Excel/CSV រួចរាល់!');
    setTimeout(() => setToast(null), 2600);
  };

  const subjectSuggestions = useMemo(
    () => (currentClass ? getDefaultSubjectsForClass(currentClass) : []),
    [currentClass]
  );

  const canEdit = isDirector || Boolean(currentClass);

  return (
    <div className="space-y-4">
      {toast && (
        <div className="print-hide fixed top-20 right-4 z-50 bg-emerald-600 text-white px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-2 text-xs sm:text-sm font-bold animate-in slide-in-from-top-3 duration-150">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Toolbar */}
      <div className="print-hide bg-white rounded-2xl border border-slate-200/80 p-3.5 sm:p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setMode('class')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                mode === 'class' ? 'bg-white text-[#0B3673] shadow-2xs' : 'text-slate-600'
              }`}
            >
              តាមថ្នាក់រៀន
            </button>
            <button
              onClick={() => setMode('mine')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition inline-flex items-center gap-1 ${
                mode === 'mine' ? 'bg-white text-[#0B3673] shadow-2xs' : 'text-slate-600'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>កាលវិភាគបង្រៀនខ្ញុំ</span>
            </button>
          </div>

          {showShiftSwitch && <div className="inline-flex bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setPickedShift('morning')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                shift === 'morning' ? 'bg-amber-400 text-slate-950 shadow-2xs' : 'text-slate-600'
              }`}
            >
              វេនព្រឹក
            </button>
            <button
              onClick={() => setPickedShift('afternoon')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                shift === 'afternoon' ? 'bg-[#0B3673] text-white shadow-2xs' : 'text-slate-600'
              }`}
            >
              វេនរសៀល
            </button>
          </div>}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {mode === 'class' && canEdit && currentClass && (
            <>
              <button
                type="button"
                onClick={handleAssignHomeroomAll}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#053463] border border-blue-200 text-xs font-bold"
                title="បំពេញគ្រូបន្ទុកថ្នាក់លើគ្រប់ម៉ោងដែលខ្វះឈ្មោះគ្រូ"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">ដាក់គ្រូបន្ទុក</span>
              </button>
              <button
                type="button"
                onClick={handleClearShift}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                title="សម្អាតវេនបច្ចុប្បន្ន"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">សម្អាតវេន</span>
              </button>
            </>
          )}
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Excel</span>
          </button>
          <ExportButtons
            filename={`RSR_Timetable_${currentClass?.name || 'Class'}`}
            orientation="portrait"
          />
          {mode === 'class' && canEdit && currentClass && (
            <button
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B3673] hover:bg-[#082856] text-white text-xs sm:text-sm font-bold shadow-xs"
            >
              <Save className="w-4 h-4" />
              <span>រក្សាទុកកាលវិភាគ</span>
            </button>
          )}
        </div>
      </div>

      {/* Class Selector Pills */}
      {mode === 'class' && classes.length > 0 && (
        <div className="print-hide flex items-center gap-2 overflow-x-auto pb-1">
          {classes.map(cls => (
            <button
              key={cls.id}
              onClick={() => handleSelectClass(cls.id)}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition shrink-0 border ${
                cls.id === currentClass?.id
                  ? 'bg-[#0B3673] text-white border-[#0B3673] shadow-xs'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {cls.name}
            </button>
          ))}
        </div>
      )}

      {/* Live Timetable Summary KPIs */}
      <div className="print-hide grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        <div className="plp-card p-3 flex items-center gap-3">
          <span className="w-9 h-9 rounded-xl bg-blue-50 text-[#0a4a8a] flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4" />
          </span>
          <div>
            <p className="text-[10px] text-[#6b7280] font-semibold">ម៉ោងសិក្សា ({shift === 'morning' ? 'ព្រឹក' : 'រសៀល'})</p>
            <p className="text-sm sm:text-base font-extrabold text-[#053463]">
              {toKhmerNum(timetableStats.filledPeriods)} / {toKhmerNum(timetableStats.totalSlots)}
            </p>
          </div>
        </div>
        <div className="plp-card p-3 flex items-center gap-3">
          <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4" />
          </span>
          <div>
            <p className="text-[10px] text-[#6b7280] font-semibold">មុខវិជ្ជាសរុប</p>
            <p className="text-sm sm:text-base font-extrabold text-emerald-700">
              {toKhmerNum(timetableStats.subjectCount)}
            </p>
          </div>
        </div>
        <div className="plp-card p-3 flex items-center gap-3">
          <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <Calendar className="w-4 h-4" />
          </span>
          <div>
            <p className="text-[10px] text-[#6b7280] font-semibold">ថ្ងៃបង្រៀន</p>
            <p className="text-sm sm:text-base font-extrabold text-[#053463]">ចន្ទ – សុក្រ</p>
          </div>
        </div>
        <div
          className={`plp-card p-3 flex items-center gap-3 ${
            timetableStats.conflictCount > 0 ? 'border-rose-300 bg-rose-50/60' : ''
          }`}
        >
          <span
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              timetableStats.conflictCount > 0 ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600'
            }`}
          >
            {timetableStats.conflictCount > 0 ? (
              <AlertTriangle className="w-4 h-4" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            )}
          </span>
          <div>
            <p className="text-[10px] text-[#6b7280] font-semibold">ជាន់ម៉ោងគ្រូ</p>
            <p className={`text-sm sm:text-base font-extrabold ${timetableStats.conflictCount > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>
              {timetableStats.conflictCount > 0
                ? `${toKhmerNum(timetableStats.conflictCount)} ករណី`
                : 'គ្មាន'}
            </p>
          </div>
        </div>
      </div>

      {/* Subject datalist for fast entry */}
      <datalist id="rsr-subject-suggestions">
        {subjectSuggestions.map(s => (
          <option key={s} value={s} />
        ))}
      </datalist>

      {/* OFFICIAL PRINTABLE TIMETABLE */}
      <A4SheetFrame
        title={
          mode === 'mine'
            ? `កាលវិភាគបង្រៀនផ្ទាល់ខ្លួន — ${user?.name || ''}`
            : `កាលវិភាគសិក្សាប្រចាំសប្តាហ៍ — ថ្នាក់ ${currentClass?.name || ''}`
        }
        subtitle="A4 បញ្ឈរ"
        orientation="portrait"
        filename={`RSR_Timetable_${currentClass?.name || 'Class'}_${shift}`}
      >
      <div className="rsr-a4-page print-sheet bg-white mx-auto rounded-xl print:rounded-none border border-slate-200/90 print:border-0 shadow-[0_12px_36px_rgba(5,52,99,0.12)] print:shadow-none px-7 py-6 w-[210mm] max-w-full space-y-4">
        <div className="space-y-3">
          <SheetLetterhead
            settings={settings}
            titleKh={
              mode === 'mine'
                ? `កាលវិភាគបង្រៀនផ្ទាល់ខ្លួន — ${user?.name || ''}`
                : `កាលវិភាគសិក្សាប្រចាំសប្តាហ៍ — ថ្នាក់ ${currentClass?.name || ''}`
            }
            subtitleEn={mode === 'mine' ? 'Personal Teaching Timetable' : 'Weekly Class Timetable'}
          />
          <div className="bg-[#fef3c7] border border-[#053463]/30 rounded-lg px-3.5 py-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs font-doc-body text-[#053463] font-bold">
            <span>វេន៖ <span className="text-[#c81e1e]">{shift === 'morning' ? 'វេនព្រឹក' : 'វេនរសៀល'}</span></span>
            <span>ថ្ងៃសិក្សា៖ <span className="text-[#c81e1e]">ចន្ទ – សុក្រ</span></span>
            {mode !== 'mine' && currentClass?.room && (
              <span>បន្ទប់៖ <span className="text-[#c81e1e] font-tnr">{currentClass.room}</span></span>
            )}
            <span>ឆ្នាំសិក្សា៖ <span className="text-[#053463]">{settings.academicYear}</span></span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table data-wrap className="w-full border-collapse text-xs font-battambang">
            <thead>
              <tr className="print-table-header bg-[#0B3673] text-[#FFDE59]">
                <th className="border border-blue-900/60 py-2.5 px-2 w-28 text-center">ម៉ោងសិក្សា</th>
                {TIMETABLE_DAYS.map(d => {
                  const isToday = d.key === todayKey;
                  return (
                    <th
                      key={d.key}
                      className={`border border-blue-900/60 py-2.5 px-2 text-center min-w-[122px] ${
                        isToday ? 'bg-amber-400 text-[#053463]' : ''
                      }`}
                    >
                      <span>ថ្ងៃ{d.label}</span>
                      {isToday && (
                        <span className="print-hide block text-[9px] font-bold leading-none mt-0.5">
                          ថ្ងៃនេះ
                        </span>
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {periods.map(({ label: timeRange, idx: pIdx }) => (
                <tr key={timeRange} className="even:bg-slate-50/40">
                  <td className="border border-slate-300 py-2 px-2 text-center font-bold text-[#0B3673] bg-blue-50/40 whitespace-nowrap">
                    {timeRange}
                  </td>
                  {TIMETABLE_DAYS.map(d => {
                    const isToday = d.key === todayKey;
                    if (mode === 'mine') {
                      const hits = myTeachingGrid[pIdx]?.[d.key] || [];
                      return (
                        <td
                          key={d.key}
                          className={`border border-slate-300 p-2 text-center align-top ${
                            isToday ? 'bg-amber-50/40' : ''
                          }`}
                        >
                          {hits.length === 0 ? (
                            <span className="text-slate-300">—</span>
                          ) : (
                            <div className="space-y-1">
                              {hits.map((h, i) => (
                                <div key={i} className={`rounded-lg border p-1.5 ${getSubjectColor(h.subject)}`}>
                                  <div className="font-bold">{h.subject}</div>
                                  <div className="text-[10px] opacity-80">{h.className}</div>
                                </div>
                              ))}
                            </div>
                          )}
                        </td>
                      );
                    }

                    const cell = draft[shift]?.[pIdx]?.[d.key] || { subject: '', teacher: '' };
                    const clashClass = conflictsMap[`${pIdx}-${d.key}`];
                    return (
                      <td
                        key={d.key}
                        className={`border border-slate-300 p-1.5 align-top ${
                          clashClass
                            ? 'bg-rose-50/90'
                            : isToday
                              ? 'bg-amber-50/35'
                              : ''
                        }`}
                      >
                        <div className="print-hide space-y-1">
                          <div className="relative">
                            <input
                              type="text"
                              list="rsr-subject-suggestions"
                              value={cell.subject || ''}
                              onChange={e => setCell(pIdx, d.key, 'subject', e.target.value)}
                              placeholder="មុខវិជ្ជា..."
                              className={`w-full pr-6 pl-2 py-1 rounded-md border focus:border-[#0B3673] focus:outline-none font-bold text-slate-900 text-xs ${
                                cell.subject ? getSubjectColor(cell.subject) : 'border-slate-200 bg-white'
                              }`}
                            />
                            {(cell.subject || cell.teacher) && (
                              <button
                                type="button"
                                onClick={() => clearCell(pIdx, d.key)}
                                className="absolute right-1 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-600 p-0.5"
                                title="លុបម៉ោងនេះ"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                          <select
                            value={cell.teacher || ''}
                            onChange={e => setCell(pIdx, d.key, 'teacher', e.target.value)}
                            className={`w-full px-1.5 py-0.5 rounded-md border text-[10px] focus:outline-none ${
                              clashClass
                                ? 'border-rose-400 bg-rose-100 text-rose-800 font-bold'
                                : 'border-slate-200 bg-white text-slate-600'
                            }`}
                          >
                            <option value="">-- គ្រូ --</option>
                            {teachers.map(t => (
                              <option key={t.id} value={t.name}>{t.name}</option>
                            ))}
                          </select>
                          {clashClass && (
                            <p className="text-[9px] font-bold text-rose-700 leading-tight flex items-center gap-0.5">
                              <AlertTriangle className="w-2.5 h-2.5 shrink-0" />
                              <span>ជាន់៖ {clashClass}</span>
                            </p>
                          )}
                        </div>

                        {/* Print-friendly display */}
                        <div className="hidden print:block text-center py-1">
                          <div className="font-bold text-slate-900">{cell.subject || '—'}</div>
                          {cell.teacher && <div className="text-[10px] text-slate-600">{cell.teacher}</div>}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <SheetSignatures
          directorName={directorInfo.name}
          rightTitle={mode === 'mine' ? 'គ្រូបង្រៀន' : 'គ្រូទទួលបន្ទុកថ្នាក់'}
          rightName={mode === 'mine' ? user?.name : currentClass?.teacher}
        />

        <SheetFooter settings={settings} />
      </div>
      </A4SheetFrame>

      {!currentClass && mode === 'class' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-400">
          <Calendar className="w-10 h-10 mx-auto text-slate-300 mb-2" />
          <p className="text-sm font-bold text-slate-600">មិនទាន់មានថ្នាក់រៀនទេ</p>
        </div>
      )}
    </div>
  );
}
