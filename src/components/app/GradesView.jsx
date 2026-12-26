import React, { useState, useEffect, useMemo } from 'react';
import {
  Save,
  Download,
  Plus,
  X,
  CheckCircle2,
  Award,
  FileSpreadsheet,
  Users,
  Settings2,
  Calendar,
  FileText,
  GraduationCap,
  Trophy,
  ArrowUpDown,
  Info,
  Sparkles,
  Trash2,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import A4SheetFrame from './A4SheetFrame';
import SheetLetterhead from './SheetLetterhead';
import SheetSignatures from './SheetSignatures';
import StudentReportCardSheet from './StudentReportCardSheet';
import {
  RSR_GRADE_SCALE,
  KHMER_MONTHS,
  getRSRGrade,
  getTodayISO,
  formatKhmerYearMonth,
  getStoredGrades,
  saveClassGrades,
  computeClassRanking,
  getDefaultSubjectsForClass,
  getClassCurriculum,
  getMonthlyAttendanceReport,
  getDirectorInfo,
  downloadCSV,
  toKhmerNum
} from '../../data/schoolData';
import { formatKhmerMonthOnly } from '../../utils/khmerDate';
import ExportButtons from './ExportButtons';
import SheetFooter from './SheetFooter';
import SignatureDate from './SignatureDate';
import ExamsView from './ExamsView';
import TermYearlyGradesView from './TermYearlyGradesView';

// Exact Weighted Subject Presets from T Ty Saonann1-3 3-5 5-6 (July).xlsx (Total = 100%)
const SUBJECT_PRESETS = [
  {
    id: 'rsr_k1',
    label: 'K1 (1:00–3:00)',
    desc: 'Final 60% • T.Mike • Dictation • Att • HW&Uni',
    maxScore: 100,
    subjects: ['Final', 'T.Mike', 'Dictation', 'Attendance', 'Homework & Uniform'],
    subjectMaxes: { Final: 60, 'T.Mike': 10, Dictation: 10, Attendance: 10, 'Homework & Uniform': 10 }
  },
  {
    id: 'rsr_n1',
    label: 'N1 (3:00–5:00)',
    desc: 'Final 60% • T.Mike • Spell&Read • Dict • Att&HW',
    maxScore: 100,
    subjects: ['Final', 'T.Mike', 'Spelling & Reading', 'Dictation', 'Attendance & Homework'],
    subjectMaxes: { Final: 60, 'T.Mike': 10, 'Spelling & Reading': 10, Dictation: 10, 'Attendance & Homework': 10 }
  },
  {
    id: 'rsr_k2',
    label: 'K2 (5:00–6:00)',
    desc: 'Final 60% • T.Mike • Spelling • Dict • HW&Mc',
    maxScore: 100,
    subjects: ['Final', 'T.Mike', 'Spelling', 'Dictation', 'Homework & Mc'],
    subjectMaxes: { Final: 60, 'T.Mike': 10, Spelling: 10, Dictation: 10, 'Homework & Mc': 10 }
  },
  {
    id: 'single100',
    label: 'ពិន្ទុសរុបខែ (/100)',
    desc: 'បញ្ចូលពិន្ទុតែ ១ ខ្ទង់ (Month 1/2/3)',
    maxScore: 100,
    subjects: ['ពិន្ទុប្រចាំខែ'],
    subjectMaxes: { ពិន្ទុប្រចាំខែ: 100 }
  },
  {
    id: 'khmer6',
    label: 'ខ្មែរ (6 មុខវិជ្ជា /10)',
    desc: 'ភាសាខ្មែរ, គណិត, វិទ្យាសាស្ត្រ...',
    maxScore: 10,
    subjects: ['ភាសាខ្មែរ', 'គណិតវិទ្យា', 'វិទ្យាសាស្ត្រ', 'សិក្សាសង្គម', 'សីលធម៌-ពលរដ្ឋ', 'អប់រំកាយ'],
    subjectMaxes: null
  },
  {
    id: 'computer3',
    label: 'កុំព្យូទ័រ (3 មុខវិជ្ជា)',
    desc: 'ទ្រឹស្តី 30% • អនុវត្តន៍ 40% • គម្រោង 30%',
    maxScore: 100,
    subjects: ['ទ្រឹស្តី', 'អនុវត្តន៍', 'កិច្ចការគម្រោង'],
    subjectMaxes: { ទ្រឹស្តី: 30, អនុវត្តន៍: 40, កិច្ចការគម្រោង: 30 }
  }
];

function getSmartDefaultConfig(cls) {
  if (!cls) return { subjects: SUBJECT_PRESETS[0].subjects, maxScore: 100, subjectMaxes: SUBJECT_PRESETS[0].subjectMaxes };
  const curr = getClassCurriculum(cls);
  const nameAndTime = `${cls.name || ''} ${cls.courseBook || ''} ${cls.timeLabel || ''}`.toLowerCase();
  if (curr === 'foreign') {
    if (nameAndTime.includes('n1') || nameAndTime.includes('3:00-5:00') || nameAndTime.includes('3-5')) {
      return SUBJECT_PRESETS[1];
    }
    if (nameAndTime.includes('k2') || nameAndTime.includes('5:00-6:00') || nameAndTime.includes('5-6')) {
      return SUBJECT_PRESETS[2];
    }
    return SUBJECT_PRESETS[0];
  }
  if (curr === 'computer') {
    return SUBJECT_PRESETS[5];
  }
  return {
    subjects: getDefaultSubjectsForClass(cls),
    maxScore: 10,
    subjectMaxes: null
  };
}

function shiftYearMonth(ym, delta) {
  const [y, m] = /^\d{4}-\d{2}$/.test(ym)
    ? ym.split('-').map(Number)
    : [new Date().getFullYear(), new Date().getMonth() + 1];
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function gradeBadgeClass(letter) {
  switch (letter) {
    case 'A': return 'bg-emerald-50 text-emerald-800 border-emerald-300';
    case 'B': return 'bg-blue-50 text-blue-800 border-blue-300';
    case 'C': return 'bg-sky-50 text-sky-800 border-sky-300';
    case 'D': return 'bg-amber-50 text-amber-800 border-amber-300';
    case 'E': return 'bg-orange-50 text-orange-800 border-orange-300';
    case 'F': return 'bg-rose-50 text-rose-800 border-rose-300';
    default: return 'bg-slate-50 text-slate-400 border-slate-200';
  }
}

function resultBadgeClass(result) {
  if (result === 'Passed') return 'bg-emerald-50 text-emerald-700 border-emerald-300';
  if (result === 'Failed') return 'bg-rose-50 text-rose-700 border-rose-300';
  return 'bg-slate-50 text-slate-400 border-slate-200';
}

function computeDraftMetrics(students, subjects, maxScore, subjectMaxes, scoresMap) {
  const isWeighted = Boolean(subjectMaxes && subjects.some(s => Number(subjectMaxes[s]) > 0));
  const totalWeight = isWeighted
    ? subjects.reduce((sum, s) => sum + (Number(subjectMaxes[s]) || 0), 0)
    : 0;
  const effectiveMax = isWeighted && totalWeight > 0 ? 100 : maxScore;

  const rows = students.map((st, idx) => {
    const stScores = scoresMap[st.id] || {};
    let total = 0;
    let enteredCount = 0;
    subjects.forEach(sub => {
      const v = stScores[sub];
      if (v !== '' && v !== undefined && v !== null && !Number.isNaN(Number(v))) {
        total += Number(v);
        enteredCount++;
      }
    });

    // Exact match to July Excel:
    //   Weighted (60/10/10/10/10 = 100): Total = SUM, Average = (Total / totalWeight) * 100
    //   Equal-scale (e.g. /10): Total = SUM, Average = Total / enteredCount
    let rawAvg = null;
    if (enteredCount > 0) {
      if (isWeighted && totalWeight > 0) {
        rawAvg = (total / totalWeight) * 100;
      } else {
        rawAvg = total / enteredCount;
      }
    }
    const avg = rawAvg !== null ? Number(rawAvg.toFixed(2)) : null;
    const grade = getRSRGrade(avg, effectiveMax);
    const pct = avg !== null ? (avg / effectiveMax) * 100 : null;
    const result = pct === null ? null : pct >= 50 ? 'Passed' : 'Failed';
    return {
      no: idx + 1,
      student: st,
      scores: stScores,
      enteredCount,
      isPartial: enteredCount > 0 && enteredCount < subjects.length,
      total: enteredCount > 0 ? Number(total.toFixed(2)) : null,
      average: avg,
      grade,
      result,
      mention: { letter: grade.letter, label: grade.labelKm, color: grade.color },
      rank: null
    };
  });

  const sortedValid = [...rows]
    .filter(r => r.average !== null)
    .sort((a, b) => b.average - a.average);
  sortedValid.forEach((r, i) => {
    if (i > 0 && r.average.toFixed(2) === sortedValid[i - 1].average.toFixed(2)) {
      r.rank = sortedValid[i - 1].rank;
    } else {
      r.rank = i + 1;
    }
  });

  const summary = {
    total: rows.length,
    female: rows.filter(r => r.student.gender === 'ស្រី').length,
    male: rows.filter(r => r.student.gender !== 'ស្រី').length,
    passed: rows.filter(r => r.result === 'Passed').length,
    failed: rows.filter(r => r.result === 'Failed').length,
    graded: rows.filter(r => r.average !== null).length,
    classAvg: null,
    grades: { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 }
  };
  const validAvgs = rows.filter(r => r.average !== null).map(r => r.average);
  if (validAvgs.length > 0) {
    summary.classAvg = Number((validAvgs.reduce((a, b) => a + b, 0) / validAvgs.length).toFixed(2));
  }
  rows.forEach(r => {
    if (r.grade && summary.grades[r.grade.letter] !== undefined) {
      summary.grades[r.grade.letter] += 1;
    }
  });

  return { subjects, maxScore: effectiveMax, isWeighted, totalWeight, subjectMaxes, rows, summary };
}

export default function GradesView({
  user,
  isDirector,
  classes,
  teachers,
  settings,
  initialClassId,
  initialMode = 'entry',
  onSelectClassId,
  dataVersion,
  onNavigate
}) {
  const [yearMonth, setYearMonth] = useState(() => getTodayISO().slice(0, 7));
  const [selectedId, setSelectedId] = useState(() => {
    if (initialClassId && classes.some(c => c.id === initialClassId)) return initialClassId;
    const withStudents = classes.find(c => (c.studentsList?.length || 0) > 0);
    return withStudents?.id || classes[0]?.id || null;
  });
  const [mode, setMode] = useState(initialMode || 'entry'); // 'entry' | 'ranking' | 'termYearly' | 'reportCards' | 'exams'
  const [showSubjectCfg, setShowSubjectCfg] = useState(false);
  const [showScaleInfo, setShowScaleInfo] = useState(false);
  const [sortBy, setSortBy] = useState('no'); // 'no' | 'rank'
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'Passed' | 'Failed'
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectMax, setNewSubjectMax] = useState('10');
  const [reportRow, setReportRow] = useState(null);
  const [isDirty, setIsDirty] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (initialMode) setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (initialClassId && classes.some(c => c.id === initialClassId)) {
      setSelectedId(initialClassId);
    }
  }, [initialClassId, classes]);

  const currentClass = classes.find(c => c.id === selectedId) || classes[0] || null;
  const students = currentClass?.studentsList || [];
  const directorInfo = getDirectorInfo(teachers);

  const [subjects, setSubjects] = useState([]);
  const [maxScore, setMaxScore] = useState(100);
  const [subjectMaxes, setSubjectMaxes] = useState(null);
  const [scores, setScores] = useState({});

  // Reload the form only when this record itself changed, so other people's updates never erase unsaved work
  const recordVersion = useMemo(
    () => JSON.stringify(getStoredGrades()[yearMonth]?.[currentClass?.id] || null),
    [yearMonth, currentClass?.id, dataVersion]
  );
  useEffect(() => {
    if (!currentClass) return;
    const all = getStoredGrades();
    const entry = all[yearMonth]?.[currentClass.id];
    if (entry) {
      setSubjects(entry.subjects || getDefaultSubjectsForClass(currentClass));
      setMaxScore(entry.maxScore || 100);
      setSubjectMaxes(entry.subjectMaxes && typeof entry.subjectMaxes === 'object' ? { ...entry.subjectMaxes } : null);
      setScores(entry.scores ? JSON.parse(JSON.stringify(entry.scores)) : {});
    } else {
      const def = getSmartDefaultConfig(currentClass);
      setSubjects([...def.subjects]);
      setMaxScore(def.maxScore);
      setSubjectMaxes(def.subjectMaxes ? { ...def.subjectMaxes } : null);
      setScores({});
    }
    setIsDirty(false);
  }, [currentClass?.id, yearMonth, recordVersion]);

  const showToast = msg => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const handleSelectClass = id => {
    setSelectedId(id);
    if (onSelectClassId) onSelectClassId(id);
  };

  const getColMax = sub => {
    if (subjectMaxes && Number(subjectMaxes[sub]) > 0) return Number(subjectMaxes[sub]);
    return maxScore;
  };

  const handleScoreChange = (studentId, subject, rawVal) => {
    if (rawVal === '') {
      setScores(prev => ({
        ...prev,
        [studentId]: { ...(prev[studentId] || {}), [subject]: '' }
      }));
      setIsDirty(true);
      return;
    }
    const num = Number(rawVal);
    if (Number.isNaN(num)) return;
    const colMax = getColMax(subject);
    const clamped = Math.max(0, Math.min(colMax, num));
    setScores(prev => ({
      ...prev,
      [studentId]: { ...(prev[studentId] || {}), [subject]: clamped }
    }));
    setIsDirty(true);
  };

  const handleSave = () => {
    if (!currentClass) return;
    saveClassGrades(yearMonth, currentClass.id, {
      subjects,
      maxScore,
      subjectMaxes,
      scores,
      updatedBy: user?.name || 'គ្រូបង្រៀន'
    });
    setIsDirty(false);
    showToast(`បានរក្សាទុកពិន្ទុថ្នាក់ «${currentClass.name}» ${formatKhmerYearMonth(yearMonth)}!`);
  };

  const handleAddSubject = () => {
    const clean = newSubjectName.trim();
    if (!clean || subjects.includes(clean)) return;
    setSubjects(prev => [...prev, clean]);
    if (subjectMaxes) {
      const m = Math.max(1, Number(newSubjectMax) || 10);
      setSubjectMaxes(prev => ({ ...(prev || {}), [clean]: m }));
    }
    setNewSubjectName('');
    setIsDirty(true);
  };

  const handleRemoveSubject = sub => {
    if (subjects.length <= 1) return;
    setSubjects(prev => prev.filter(s => s !== sub));
    if (subjectMaxes) {
      setSubjectMaxes(prev => {
        const next = { ...(prev || {}) };
        delete next[sub];
        return next;
      });
    }
    setIsDirty(true);
  };

  const handleWeightChange = (sub, val) => {
    const num = Math.max(1, Math.min(200, Number(val) || 0));
    setSubjectMaxes(prev => {
      const base = prev ? { ...prev } : Object.fromEntries(subjects.map(s => [s, maxScore]));
      base[sub] = num;
      return base;
    });
    setIsDirty(true);
  };

  const applyPreset = preset => {
    setSubjects([...preset.subjects]);
    setMaxScore(preset.maxScore);
    setSubjectMaxes(preset.subjectMaxes ? { ...preset.subjectMaxes } : null);
    setIsDirty(true);
    showToast(`បានជ្រើសគំរូ «${preset.label}»! កុំភ្លេចចុច «រក្សាទុក»`);
  };

  const handleClearScores = () => {
    if (!window.confirm(`តើអ្នកពិតជាចង់សម្អាតពិន្ទុទាំងអស់របស់ថ្នាក់ «${currentClass?.name}» សម្រាប់ ${formatKhmerYearMonth(yearMonth)} មែនទេ?`)) return;
    setScores({});
    setIsDirty(true);
    showToast('បានសម្អាតពិន្ទុលើតារាង — ចុច «រក្សាទុក» ដើម្បីអនុវត្ត');
  };

  // Live computed data (updates instantly as user types!)
  const liveData = useMemo(
    () => computeDraftMetrics(students, subjects, maxScore, subjectMaxes, scores),
    [students, subjects, maxScore, subjectMaxes, scores]
  );

  // Saved ranking for Report Cards
  const savedRanking = useMemo(
    () => (currentClass ? computeClassRanking(currentClass, yearMonth) : { subjects, maxScore, rows: [] }),
    [currentClass, yearMonth, dataVersion]
  );

  const rankingData = mode === 'reportCards' ? savedRanking : liveData;
  const { summary, isWeighted, totalWeight } = liveData;

  const displayRows = useMemo(() => {
    const base = [...liveData.rows];
    if (mode === 'ranking' || sortBy === 'rank') {
      base.sort((a, b) => {
        if (a.rank !== null && b.rank !== null) {
          if (a.rank !== b.rank) return a.rank - b.rank;
          return a.no - b.no;
        }
        if (a.rank !== null) return -1;
        if (b.rank !== null) return 1;
        return a.no - b.no;
      });
    }
    if (mode === 'entry' && statusFilter !== 'all') {
      return base.filter(r => r.result === statusFilter);
    }
    return base;
  }, [liveData.rows, mode, sortBy, statusFilter]);

  const monthlyAttendance = useMemo(
    () => (currentClass ? getMonthlyAttendanceReport(currentClass, yearMonth) : { rows: [] }),
    [currentClass, yearMonth, dataVersion]
  );

  const handleExportCSV = () => {
    if (!currentClass) return;
    const exportRows = [...liveData.rows].sort((a, b) => {
      if (a.rank !== null && b.rank !== null) return a.rank - b.rank;
      if (a.rank !== null) return -1;
      if (b.rank !== null) return 1;
      return a.no - b.no;
    });
    const headers = [
      'No', 'Name in Khmer', 'Name in Latin', 'Sex',
      ...subjects.map(s => (isWeighted ? `${s} (${getColMax(s)}%)` : s)),
      'Total', 'Average', 'Rank', 'Grade', 'Result'
    ];
    const rows = exportRows.map((r, i) => [
      i + 1,
      r.student.name || '',
      r.student.englishName || '',
      r.student.gender === 'ស្រី' ? 'F' : 'M',
      ...subjects.map(s => r.scores[s] ?? ''),
      r.total !== null ? (isWeighted ? Math.round(r.total) : r.total) : '',
      r.average !== null ? r.average.toFixed(2) : '',
      r.rank ?? '',
      r.grade?.letter !== '—' ? r.grade.letter : '',
      r.result || ''
    ]);
    downloadCSV(`RSR_Monthly_Grades_${currentClass.name}_${yearMonth}.csv`, headers, rows);
    showToast('បានទាញយកតារាងពិន្ទុ Excel/CSV រួចរាល់!');
  };

  // Keyboard Enter / ArrowDown moves smoothly to next student input in same column
  const handleKeyNav = (e, rowIdx, colIdx) => {
    if (e.key === 'Enter' || e.key === 'ArrowDown') {
      e.preventDefault();
      const next = document.querySelector(`[data-grade-cell="${rowIdx + 1}-${colIdx}"]`);
      if (next) next.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = document.querySelector(`[data-grade-cell="${rowIdx - 1}-${colIdx}"]`);
      if (prev) prev.focus();
    }
  };

  if (classes.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-2">
        <Award className="w-10 h-10 mx-auto text-slate-300" />
        <p className="font-bold text-slate-700 text-sm">មិនទាន់មានថ្នាក់រៀនត្រូវបានចាត់តាំងសម្រាប់បញ្ចូលពិន្ទុទេ</p>
      </div>
    );
  }

  const reportMonthKh = (() => {
    if (!/^\d{4}-\d{2}$/.test(yearMonth)) return KHMER_MONTHS[new Date().getMonth()];
    const m = parseInt(yearMonth.split('-')[1], 10) - 1;
    return KHMER_MONTHS[m] || '';
  })();
  const reportYearKh = /^\d{4}-\d{2}$/.test(yearMonth)
    ? toKhmerNum(yearMonth.split('-')[0])
    : toKhmerNum(new Date().getFullYear());

  return (
    <div className="space-y-3.5">
      {toast && (
        <div className="print-hide fixed top-20 right-4 z-50 bg-emerald-600 text-white px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-2 text-xs sm:text-sm font-bold animate-in slide-in-from-top-3 duration-150">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* MAIN TOOLBAR */}
      <div className="print-hide bg-white rounded-2xl border border-slate-200/80 p-3 sm:p-4 shadow-xs flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 flex-wrap">
          {mode !== 'exams' && mode !== 'termYearly' && (
            /* Pure Khmer Month Picker Pill (replaces English "December 2026"!) */
            <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5">
              <button
                type="button"
                onClick={() => setYearMonth(ym => shiftYearMonth(ym, -1))}
                className="p-1.5 rounded-lg hover:bg-white text-[#053463] transition"
                title="ខែមុន"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <label className="relative inline-flex items-center gap-1.5 px-2.5 py-1 cursor-pointer select-none">
                <Calendar className="w-3.5 h-3.5 text-[#053463]" />
                <span className="text-xs sm:text-sm font-bold text-[#053463] whitespace-nowrap">
                  {formatKhmerMonthOnly(yearMonth)}
                </span>
                <input
                  type="month"
                  value={yearMonth}
                  onChange={e => e.target.value && setYearMonth(e.target.value)}
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                  aria-label="ជ្រើសខែ"
                />
              </label>
              <button
                type="button"
                onClick={() => setYearMonth(ym => shiftYearMonth(ym, 1))}
                className="p-1.5 rounded-lg hover:bg-white text-[#053463] transition"
                title="ខែបន្ទាប់"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="inline-flex flex-wrap bg-slate-100 p-1 rounded-xl gap-0.5">
            <button
              onClick={() => setMode('entry')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                mode === 'entry' ? 'bg-white text-[#0B3673] shadow-2xs' : 'text-slate-600'
              }`}
            >
              បញ្ចូលពិន្ទុខែ
            </button>
            <button
              onClick={() => setMode('ranking')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition inline-flex items-center gap-1 ${
                mode === 'ranking' ? 'bg-white text-[#0B3673] shadow-2xs' : 'text-slate-600'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>ចំណាត់ថ្នាក់ខែ</span>
            </button>
            <button
              onClick={() => setMode('termYearly')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition inline-flex items-center gap-1 ${
                mode === 'termYearly' ? 'bg-[#053463] text-[#FFDE59] shadow-2xs' : 'text-[#053463] hover:bg-white/60'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>ឆមាស & ប្រចាំឆ្នាំ</span>
            </button>
            <button
              onClick={() => setMode('reportCards')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition inline-flex items-center gap-1 ${
                mode === 'reportCards' ? 'bg-white text-[#0B3673] shadow-2xs' : 'text-slate-600'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>ព្រឹត្តិបត្រ</span>
            </button>
            <button
              onClick={() => setMode('exams')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition inline-flex items-center gap-1 ${
                mode === 'exams' ? 'bg-white text-[#0B3673] shadow-2xs' : 'text-slate-600'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>តេស្ត & ប្រឡង</span>
            </button>
          </div>
        </div>

        {mode !== 'exams' && mode !== 'termYearly' && (
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            {(mode === 'entry' || mode === 'ranking') && (
              <>
                <button
                  type="button"
                  onClick={() => setShowScaleInfo(v => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#053463] border border-blue-200 text-xs font-bold"
                  title="មាត្រដ្ឋាននិទ្ទេស RSR"
                >
                  <Info className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">និទ្ទេស</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportCSV}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Excel</span>
                </button>
              </>
            )}

            {mode === 'entry' && (
              <>
                <button
                  type="button"
                  onClick={() => setSortBy(s => (s === 'rank' ? 'no' : 'rank'))}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold"
                >
                  <ArrowUpDown className="w-3.5 h-3.5 text-[#053463]" />
                  <span>{sortBy === 'rank' ? 'តាម Rank' : 'តាម ល.រ'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowSubjectCfg(!showSubjectCfg)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition ${
                    showSubjectCfg
                      ? 'bg-[#053463] text-white border-[#053463]'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
                  }`}
                >
                  <Settings2 className="w-3.5 h-3.5" />
                  <span>មុខវិជ្ជា ({toKhmerNum(subjects.length)})</span>
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={students.length === 0}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-white text-xs sm:text-sm font-bold shadow-xs transition disabled:opacity-40 ${
                    isDirty ? 'bg-amber-500 hover:bg-amber-600' : 'bg-[#0B3673] hover:bg-[#082856]'
                  }`}
                >
                  <Save className="w-4 h-4" />
                  <span>រក្សាទុក{isDirty ? ' *' : ''}</span>
                </button>
              </>
            )}

            {mode === 'ranking' && (
              <>
                <ExportButtons
                  filename={`RSR_MonthlyRank_${currentClass?.name || 'Class'}_${yearMonth}`}
                  target=".rsr-monthly-ranking-sheet"
                  orientation="portrait"
                  compact
                  onDone={showToast}
                  onError={m => showToast(m, 'error')}
                />
                {isDirty && (
                  <button
                    type="button"
                    onClick={handleSave}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>រក្សាទុក *</span>
                  </button>
                )}
              </>
            )}

            {mode === 'reportCards' && students.length > 0 && (
              <ExportButtons
                filename={`RSR_ReportCards_${currentClass?.name || 'Class'}_${yearMonth}`}
                onDone={showToast}
                onError={m => showToast(m, 'error')}
              />
            )}
          </div>
        )}
      </div>

      {/* RSR Grade Scale Legend */}
      {showScaleInfo && mode !== 'exams' && mode !== 'termYearly' && (
        <div className="print-hide rounded-2xl bg-[#f4f7fb] border border-[#dce4ef] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-bold text-[#053463] mr-1">មាត្រដ្ឋាននិទ្ទេស RSR (លើ 100%):</span>
            {RSR_GRADE_SCALE.map(g => (
              <span key={g.letter} className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${g.color}`}>
                {g.letter}: {g.letter === 'F' ? '< 50%' : `≥ ${g.min}%`} ({g.labelKm})
              </span>
            ))}
          </div>
          <span className="text-[11px] text-slate-600 font-semibold">
            {isWeighted ? `ទម្រង់គិតភាគរយ (សរុប ${totalWeight}%)` : `ពិន្ទុពេញ៖ ${maxScore}`} • ≥50% = Passed
          </span>
        </div>
      )}

      {mode === 'termYearly' ? (
        <TermYearlyGradesView
          user={user}
          classes={classes}
          currentClass={currentClass}
          teachers={teachers}
          settings={settings}
          dataVersion={dataVersion}
          onSelectClass={handleSelectClass}
          onToast={showToast}
        />
      ) : mode === 'exams' ? (
        <ExamsView
          user={user}
          classes={classes}
          teachers={teachers}
          settings={settings}
          dataVersion={dataVersion}
        />
      ) : (
        <>
          {/* Class Selector Pills */}
          <div className="print-hide flex items-center gap-2 overflow-x-auto pb-0.5">
            {classes.map(cls => {
              const active = cls.id === currentClass?.id;
              return (
                <button
                  key={cls.id}
                  onClick={() => handleSelectClass(cls.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition shrink-0 border ${
                    active
                      ? 'bg-[#0B3673] text-white border-[#0B3673] shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {cls.name} ({toKhmerNum(cls.studentsList?.length || 0)})
                </button>
              );
            })}
          </div>

          {/* Live KPI Summary Strip */}
          {(mode === 'entry' || mode === 'ranking') && students.length > 0 && (
            <div className="print-hide grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              <div className="bg-white rounded-2xl border border-slate-200 px-3 py-2.5 flex items-center justify-between">
                <div>
                  <p className="text-[10px] text-slate-500 font-bold">សិស្សសរុប</p>
                  <p className="text-lg font-extrabold text-[#053463] leading-tight">{toKhmerNum(summary.total)}</p>
                </div>
                <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded-full">
                  ស្រី {toKhmerNum(summary.female)}
                </span>
              </div>
              <div className="bg-white rounded-2xl border border-emerald-200 px-3 py-2.5">
                <p className="text-[10px] text-emerald-700 font-bold">ជាប់ (Passed)</p>
                <p className="text-lg font-extrabold text-emerald-700 leading-tight">{toKhmerNum(summary.passed)}</p>
              </div>
              <div className="bg-white rounded-2xl border border-rose-200 px-3 py-2.5">
                <p className="text-[10px] text-rose-700 font-bold">ធ្លាក់ (Failed)</p>
                <p className="text-lg font-extrabold text-rose-600 leading-tight">{toKhmerNum(summary.failed)}</p>
              </div>
              <div className="bg-white rounded-2xl border border-blue-200 px-3 py-2.5">
                <p className="text-[10px] text-blue-700 font-bold">និទ្ទេស A / B</p>
                <p className="text-lg font-extrabold text-blue-800 leading-tight">
                  {toKhmerNum(summary.grades.A)} <span className="text-xs font-bold text-slate-400">/</span> {toKhmerNum(summary.grades.B)}
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-indigo-200 px-3 py-2.5">
                <p className="text-[10px] text-indigo-700 font-bold">មធ្យមភាគថ្នាក់</p>
                <p className="text-lg font-extrabold text-[#053463] leading-tight">
                  {summary.classAvg !== null ? summary.classAvg.toFixed(2) : '—'}
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-amber-200 px-3 py-2.5">
                <p className="text-[10px] text-amber-700 font-bold">អត្រាជាប់</p>
                <p className="text-lg font-extrabold text-amber-700 leading-tight">
                  {summary.graded > 0 ? `${toKhmerNum(Math.round((summary.passed / summary.graded) * 100))}%` : '—'}
                </p>
              </div>
            </div>
          )}

          {/* Subject & Weight Configuration Panel (Exact Presets from July Excel!) */}
          {showSubjectCfg && mode === 'entry' && (
            <div className="print-hide bg-white rounded-2xl border border-blue-200 p-4 space-y-3.5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-bold text-[#053463] text-xs sm:text-sm flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>កំណត់មុខវិជ្ជា & ភាគរយពិន្ទុ (តាមគំរូ Excel)</span>
                </h4>
                {isWeighted ? (
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                    totalWeight === 100
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                      : 'bg-amber-50 text-amber-800 border-amber-300'
                  }`}>
                    សរុបភាគរយ៖ {totalWeight}% {totalWeight === 100 ? '✓' : '(គួរតែ 100%)'}
                  </span>
                ) : (
                  <div className="flex items-center gap-2 text-xs font-bold">
                    <span className="text-slate-600">ពិន្ទុពេញ៖</span>
                    <select
                      value={maxScore}
                      onChange={e => { setMaxScore(Number(e.target.value)); setIsDirty(true); }}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 font-bold text-[#053463]"
                    >
                      <option value={100}>100</option>
                      <option value={50}>50</option>
                      <option value={10}>10</option>
                    </select>
                  </div>
                )}
              </div>

              {/* 1-Click Weighted Excel Presets */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {SUBJECT_PRESETS.map(p => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyPreset(p)}
                    className="text-left px-3 py-2 rounded-xl border border-slate-200 hover:border-[#053463]/60 bg-[#f8fafd] hover:bg-[#e6eef8] transition"
                  >
                    <div className="text-xs font-bold text-[#053463]">{p.label}</div>
                    <div className="text-[10px] text-slate-500 truncate">{p.desc}</div>
                  </button>
                ))}
              </div>

              {/* Active Subjects with Editable Weights */}
              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                {subjects.map(sub => (
                  <span
                    key={sub}
                    className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-xl bg-blue-50 text-[#0B3673] border border-blue-200 text-xs font-bold"
                  >
                    <span>{sub}</span>
                    <input
                      type="number"
                      min={1}
                      max={200}
                      value={isWeighted ? getColMax(sub) : maxScore}
                      onChange={e => handleWeightChange(sub, e.target.value)}
                      className="w-11 text-center py-0.5 rounded bg-white border border-blue-200 text-[11px] font-sans font-bold text-[#053463]"
                      title="ពិន្ទុពេញ / ភាគរយ"
                    />
                    {isWeighted && <span className="text-[10px] text-blue-700 font-sans">%</span>}
                    {subjects.length > 1 && (
                      <button onClick={() => handleRemoveSubject(sub)} className="hover:text-rose-600 p-0.5" title="លុបមុខវិជ្ជា">
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-1 max-w-md">
                  <input
                    type="text"
                    value={newSubjectName}
                    onChange={e => setNewSubjectName(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAddSubject(); } }}
                    placeholder="បន្ថែមមុខវិជ្ជាថ្មី (ឧ. Spelling)..."
                    className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:border-[#0B3673]"
                  />
                  {isWeighted && (
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={newSubjectMax}
                      onChange={e => setNewSubjectMax(e.target.value)}
                      className="w-14 px-2 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-sans font-bold text-center"
                      title="ភាគរយ (%)"
                    />
                  )}
                  <button
                    type="button"
                    onClick={handleAddSubject}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>បន្ថែម</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={handleClearScores}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>សម្អាតពិន្ទុខែនេះ</span>
                </button>
              </div>
            </div>
          )}

          {/* EMPTY STUDENTS STATE */}
          {students.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2.5">
              <Users className="w-10 h-10 mx-auto text-slate-300" />
              <p className="font-bold text-slate-700 text-sm">
                ថ្នាក់ «{currentClass?.name}» មិនទាន់មានសិស្សនៅឡើយទេ
              </p>
              <button
                onClick={() => onNavigate('students', currentClass?.id)}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
              >
                ទៅបញ្ចូលសិស្ស →
              </button>
            </div>
          ) : mode === 'entry' ? (
            /* ============================================================ */
            /* 1. ENHANCED MONTHLY SCORE ENTRY TABLE (Excel July Columns!)  */
            /* ============================================================ */
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
              <div className="px-4 py-2.5 bg-[#f8fafd] border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[#053463]">
                  តារាងបញ្ចូលពិន្ទុ «{currentClass?.name}» — {formatKhmerMonthOnly(yearMonth)}{' '}
                  <span className="text-slate-500 font-normal">
                    ({isWeighted ? `សរុប ${totalWeight}%` : `ពិន្ទុពេញ ${maxScore}`} • Enter / ↑↓ ចុះជួរ)
                  </span>
                </span>
                <div className="flex items-center gap-1">
                  {['all', 'Passed', 'Failed'].map(st => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`px-2 py-0.5 rounded-lg text-[10.5px] font-bold transition ${
                        statusFilter === st
                          ? 'bg-[#053463] text-white'
                          : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {st === 'all' ? 'ទាំងអស់' : st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-xs font-doc-body">
                  <thead>
                    <tr className="bg-[#053463] text-[#FFDE59]">
                      <th className="py-2.5 px-1.5 w-10 text-center border-r border-blue-900/60 font-tnr">Nº</th>
                      <th className="py-2.5 px-3 text-left min-w-[135px] border-r border-blue-900/60">ឈ្មោះភាសាខ្មែរ</th>
                      <th className="py-2.5 px-2.5 text-left min-w-[125px] border-r border-blue-900/60 hidden md:table-cell font-tnr">Name in Latin</th>
                      <th className="py-2.5 px-1 w-10 text-center border-r border-blue-900/60 font-tnr">Sex</th>
                      {subjects.map(sub => {
                        const cMax = getColMax(sub);
                        return (
                          <th key={sub} className="py-2 px-1.5 text-center min-w-[80px] border-r border-blue-900/60 bg-[#1757ad] text-white text-[11px] leading-tight">
                            <div>{sub}</div>
                            <div className="text-[9.5px] font-bold text-[#FFDE59] font-sans">
                              {isWeighted ? `(${cMax}%)` : `/${cMax}`}
                            </div>
                          </th>
                        );
                      })}
                      {subjects.length > 1 && (
                        <th className="py-2.5 px-1.5 text-center w-16 border-r border-blue-900/60 font-tnr">Total</th>
                      )}
                      <th className="py-2.5 px-1.5 text-center w-18 border-r border-blue-900/60 font-tnr">Average</th>
                      <th className="py-2.5 px-1.5 text-center w-12 border-r border-blue-900/60 font-tnr">Rank</th>
                      <th className="py-2.5 px-1.5 text-center w-14 border-r border-blue-900/60 font-tnr">Grade</th>
                      <th className="py-2.5 px-2 text-center w-20 font-tnr">Result</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayRows.map((r, rowIdx) => (
                      <tr key={r.student.id} className="border-b border-slate-200 even:bg-slate-50/50 hover:bg-blue-50/30">
                        <td className="py-1.5 px-1.5 text-center font-bold text-[#053463] border-r border-slate-200 font-sans">
                          {r.no}
                        </td>
                        <td className="py-1.5 px-3 font-bold text-slate-900 border-r border-slate-200">
                          {r.student.name}
                        </td>
                        <td className="py-1.5 px-2.5 text-[11px] font-tnr font-semibold text-slate-700 border-r border-slate-200 hidden md:table-cell">
                          {r.student.englishName || '—'}
                        </td>
                        <td className="py-1.5 px-1 text-center font-sans font-bold border-r border-slate-200">
                          <span className={r.student.gender === 'ស្រី' ? 'text-rose-600' : 'text-[#053463]'}>
                            {r.student.gender === 'ស្រី' ? 'F' : 'M'}
                          </span>
                        </td>
                        {subjects.map((sub, colIdx) => {
                          const cMax = getColMax(sub);
                          return (
                            <td key={sub} className="p-1 text-center border-r border-slate-200">
                              <input
                                type="number"
                                step="0.25"
                                min={0}
                                max={cMax}
                                data-grade-cell={`${rowIdx}-${colIdx}`}
                                onKeyDown={e => handleKeyNav(e, rowIdx, colIdx)}
                                value={scores[r.student.id]?.[sub] ?? ''}
                                onChange={e => handleScoreChange(r.student.id, sub, e.target.value)}
                                placeholder={`0–${cMax}`}
                                className="w-16 text-center py-1 rounded-lg border border-slate-200 bg-white focus:border-[#053463] focus:ring-1 focus:ring-[#053463]/20 focus:outline-none font-sans font-bold text-slate-900 text-xs"
                              />
                            </td>
                          );
                        })}
                        {subjects.length > 1 && (
                          <td className="py-1.5 px-2 text-center font-sans font-bold text-slate-700 border-r border-slate-200 bg-slate-50/70">
                            {r.total !== null ? (isWeighted ? Math.round(r.total) : r.total) : '—'}
                          </td>
                        )}
                        <td className="py-1.5 px-2 text-center font-sans font-extrabold text-[#053463] border-r border-slate-200 bg-blue-50/35">
                          {r.average !== null ? r.average.toFixed(2) : '—'}
                          {r.isPartial && (
                            <div className="text-[8.5px] text-amber-600 font-semibold leading-none">
                              {r.enteredCount}/{subjects.length}
                            </div>
                          )}
                        </td>
                        <td className="py-1.5 px-1.5 text-center font-sans font-extrabold border-r border-slate-200">
                          {r.rank !== null ? (
                            <span className={r.rank <= 3 ? 'inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-100 text-amber-900 border border-amber-300' : 'text-rose-700'}>
                              {r.rank}
                            </span>
                          ) : '—'}
                        </td>
                        <td className="py-1.5 px-1 text-center font-sans border-r border-slate-200">
                          <span className={`inline-block px-2 py-0.5 rounded-full border text-[11px] font-extrabold ${gradeBadgeClass(r.grade.letter)}`}>
                            {r.grade.letter}
                          </span>
                        </td>
                        <td className="py-1.5 px-1.5 text-center font-sans">
                          {r.result ? (
                            <span className={`inline-block px-2 py-0.5 rounded-full border text-[10.5px] font-bold ${resultBadgeClass(r.result)}`}>
                              {r.result}
                            </span>
                          ) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Excel-Style Summary Bar */}
              <div className="px-4 py-2.5 bg-[#f8fafd] border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-slate-700">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-sky-50 text-[#053463] border border-sky-200">
                    ស្រី៖ {toKhmerNum(summary.female)} នាក់
                  </span>
                  <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200">
                    ប្រុស៖ {toKhmerNum(summary.male)} នាក់
                  </span>
                  <span className="text-slate-300">|</span>
                  {['A', 'B', 'C', 'D', 'E', 'F'].map(g => (
                    <span key={g} className={`px-1.5 py-0.5 rounded border text-[10.5px] font-sans ${gradeBadgeClass(g)}`}>
                      {g}: {summary.grades[g]}
                    </span>
                  ))}
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="text-emerald-700">Passed: {toKhmerNum(summary.passed)}</span>
                  <span className="text-rose-600">Failed: {toKhmerNum(summary.failed)}</span>
                </div>
              </div>
              <SheetFooter settings={settings} className="px-4 py-2" />
            </div>
          ) : mode === 'ranking' ? (
            /* ============================================================ */
            /* 2. OFFICIAL RSR A4 PORTRAIT MONTHLY RANKING SHEET            */
            /* ============================================================ */
            <A4SheetFrame
              title={`លទ្ធផលប្រចាំខែ${reportMonthKh} — ${currentClass?.name || ''}`}
              subtitle="A4 បញ្ឈរ"
              orientation="portrait"
              targetSelector=".rsr-monthly-ranking-sheet"
              filename={`RSR_Monthly_Rank_${currentClass?.name || 'Class'}_${yearMonth}`}
            >
              <div className="rsr-monthly-ranking-sheet rsr-a4-page print-sheet bg-white mx-auto rounded-xl print:rounded-none border border-slate-200/90 print:border-0 shadow-[0_12px_36px_rgba(5,52,99,0.12)] print:shadow-none px-7 py-6 w-[210mm] max-w-full space-y-3.5">
                {/* Elevated Royal RSR Letterhead (No National Motto) */}
                <SheetLetterhead
                  settings={settings}
                  titleKh={`លទ្ធផលប្រឡងប្រចាំខែ${reportMonthKh} ឆ្នាំ${reportYearKh}`}
                  subtitleEn={`Students' Rank For ${new Date(`${yearMonth}-01T00:00:00`).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`}
                />

                {/* Highlighted Metadata Strip */}
                <div className="bg-[#fef3c7] border border-[#053463]/30 rounded-lg px-3 py-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs font-tnr text-[#053463] font-bold">
                  <span>
                    Teacher&apos;s Name:{' '}
                    <span className="text-[#c81e1e] font-doc-body font-bold">
                      {currentClass?.teacher && currentClass.teacher !== 'គ្មានគ្រូបង្រៀន' ? currentClass.teacher : '—'}
                    </span>
                  </span>
                  <span>Level: <span className="text-[#c81e1e]">{currentClass?.courseBook || currentClass?.name || '—'}</span></span>
                  {currentClass?.room && <span>Room: <span className="text-[#c81e1e]">{currentClass.room}</span></span>}
                  <span>Time: <span className="text-[#c81e1e]">{currentClass?.timeLabel || currentClass?.shift || '—'}</span></span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-[10.5px] font-doc-body">
                    <thead>
                      <tr className="bg-[#053463] text-[#FFDE59]">
                        <th className="border border-[#07244f] py-2 px-1 w-7 text-center font-tnr">Nº</th>
                        <th className="border border-[#07244f] py-2 px-2 text-left min-w-[95px]">Name in Khmer</th>
                        <th className="border border-[#07244f] py-2 px-1.5 text-left min-w-[85px] font-tnr">Name in Latin</th>
                        <th className="border border-[#07244f] py-2 px-1 w-7 text-center font-tnr">Sex</th>
                        {subjects.map(sub => {
                          const cMax = getColMax(sub);
                          return (
                            <th key={sub} className="border border-[#07244f] py-1.5 px-1 text-center bg-[#1757ad] text-white text-[9.5px] leading-tight">
                              <div>{sub}</div>
                              <div className="text-[8.5px] text-[#FFDE59] font-sans">
                                {isWeighted ? `(${cMax}%)` : `/${cMax}`}
                              </div>
                            </th>
                          );
                        })}
                        {subjects.length > 1 && (
                          <th className="border border-[#07244f] py-2 px-1 w-10 text-center font-tnr">Total</th>
                        )}
                        <th className="border border-[#07244f] py-2 px-1 w-12 text-center font-tnr">Avg</th>
                        <th className="border border-[#07244f] py-2 px-1 w-8 text-center font-tnr">Rank</th>
                        <th className="border border-[#07244f] py-2 px-1 w-8 text-center font-tnr">Grade</th>
                        <th className="border border-[#07244f] py-2 px-1 w-12 text-center font-tnr">Result</th>
                        <th className="border border-[#07244f] py-2 px-1 w-12 text-center print-hide">ព្រឹត្តិបត្រ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {displayRows.map((r, i) => (
                        <tr key={r.student.id} className="even:bg-[#f8fafd] h-7">
                          <td className="border border-slate-400/80 py-1 px-1 text-center font-doc-body text-[#053463]">
                            {toKhmerNum(i + 1)}
                          </td>
                          <td className="border border-slate-400/80 py-1 px-2 text-slate-900">{r.student.name}</td>
                          <td className="border border-slate-400/80 py-1 px-1.5 font-tnr text-slate-800">{r.student.englishName || ''}</td>
                          <td className="border border-slate-400/80 py-1 px-1 text-center font-tnr font-bold">
                            <span className={r.student.gender === 'ស្រី' ? 'text-rose-600' : 'text-[#053463]'}>
                              {r.student.gender === 'ស្រី' ? 'F' : 'M'}
                            </span>
                          </td>
                          {subjects.map(sub => (
                            <td key={sub} className="border border-slate-400/80 py-1 px-1 text-center font-tnr">
                              {r.scores[sub] !== '' && r.scores[sub] !== undefined ? Number(r.scores[sub]).toFixed(isWeighted ? 2 : maxScore === 10 ? 1 : 2) : ''}
                            </td>
                          ))}
                          {subjects.length > 1 && (
                            <td className="border border-slate-400/80 py-1 px-1 text-center font-tnr font-bold">
                              {r.total !== null ? (isWeighted ? Math.round(r.total) : r.total) : ''}
                            </td>
                          )}
                          <td className="border border-slate-400/80 py-1 px-1 text-center font-tnr font-bold text-[#053463] bg-blue-50/30">
                            {r.average !== null ? r.average.toFixed(2) : ''}
                          </td>
                          <td className="border border-slate-400/80 py-1 px-1 text-center font-tnr font-bold text-[#c81e1e]">
                            {r.rank ?? ''}
                          </td>
                          <td className="border border-slate-400/80 py-1 px-1 text-center font-tnr font-bold text-[#053463]">
                            {r.grade.letter !== '—' ? r.grade.letter : ''}
                          </td>
                          <td className={`border border-slate-400/80 py-1 px-1 text-center font-tnr font-bold ${r.result === 'Failed' ? 'text-rose-600' : 'text-emerald-700'}`}>
                            {r.result || ''}
                          </td>
                          <td className="border border-slate-400/80 py-1 px-1 text-center print-hide">
                            <button
                              onClick={() => setReportRow(r)}
                              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-blue-50 hover:bg-[#0B3673] hover:text-white text-[#0B3673] text-[10px] font-bold transition"
                            >
                              <FileSpreadsheet className="w-3 h-3" />
                              <span>មើល</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="text-[10px] font-bold">
                        <td colSpan={3} className="border border-[#07244f] py-1 px-2 bg-[#deeaf6] text-[#053463]">
                          សិស្សស្រីសរុប
                        </td>
                        <td className="border border-[#07244f] py-1 px-1 text-center bg-[#deeaf6] text-[#053463] whitespace-nowrap">
                          {toKhmerNum(summary.female)} នាក់
                        </td>
                        <td colSpan={Math.max(1, subjects.length + (subjects.length > 1 ? 1 : 0) + 3)} className="border border-[#07244f] py-1 px-2 text-center bg-[#ffe699] text-[#053463] font-tnr">
                          A:{summary.grades.A} &nbsp;|&nbsp; B:{summary.grades.B} &nbsp;|&nbsp; C:{summary.grades.C} &nbsp;|&nbsp; D:{summary.grades.D} &nbsp;|&nbsp; E:{summary.grades.E} &nbsp;|&nbsp; F:{summary.grades.F}
                        </td>
                        <td className="border border-[#07244f] py-1 px-1 bg-[#fef08a] text-emerald-800 text-center font-tnr whitespace-nowrap">
                          P: {toKhmerNum(summary.passed)}
                        </td>
                        <td className="border border-[#07244f] print-hide bg-white" />
                      </tr>
                      <tr className="text-[10px] font-bold">
                        <td colSpan={3} className="border border-[#07244f] py-1 px-2 bg-[#fcd5b4] text-[#053463]">
                          សិស្សប្រុសសរុប
                        </td>
                        <td className="border border-[#07244f] py-1 px-1 text-center bg-[#fcd5b4] text-[#053463] whitespace-nowrap">
                          {toKhmerNum(summary.male)} នាក់
                        </td>
                        <td colSpan={Math.max(1, subjects.length + (subjects.length > 1 ? 1 : 0) + 3)} className="border border-[#07244f] py-1 px-2 text-center bg-white text-[#053463]">
                          មធ្យមភាគថ្នាក់៖ <strong>{summary.classAvg !== null ? summary.classAvg.toFixed(2) : '—'}</strong> • អត្រាជាប់៖{' '}
                          <strong>{summary.graded > 0 ? `${toKhmerNum(Math.round((summary.passed / summary.graded) * 100))}%` : '—'}</strong>
                        </td>
                        <td className="border border-[#07244f] py-1 px-1 bg-[#fef08a] text-rose-700 text-center font-tnr whitespace-nowrap">
                          F: {toKhmerNum(summary.failed)}
                        </td>
                        <td className="border border-[#07244f] print-hide bg-white" />
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {/* Official Signatures Block (Khmer M1 names + generous 1/3 signing space) */}
                <SheetSignatures
                  directorName={directorInfo.name}
                  rightTitle="គ្រូបន្ទុកថ្នាក់"
                  rightName={
                    currentClass?.teacher && currentClass.teacher !== 'គ្មានគ្រូបង្រៀន'
                      ? currentClass.teacher
                      : '................................'
                  }
                />

                <SheetFooter settings={settings} />
              </div>
            </A4SheetFrame>
          ) : null}

          {/* BATCH PRINTABLE STUDENT REPORT CARDS (Full A4 Portrait + Photo) */}
          {mode === 'reportCards' && (
            rankingData.rows.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs font-bold text-slate-500">
                ថ្នាក់នេះមិនទាន់មានសិស្សសម្រាប់បង្កើតព្រឹត្តិបត្រពិន្ទុនៅឡើយទេ
              </div>
            ) : (
              <div className="space-y-6 print:space-y-0">
                {rankingData.rows.map((r, idx) => {
                  const attRow = monthlyAttendance.rows.find(x => x.student.id === r.student.id);
                  const isLast = idx === rankingData.rows.length - 1;
                  const cardCls = `rsr-report-card-batch-${idx}`;
                  return (
                    <div
                      key={r.student.id}
                      className={`space-y-2 print:space-y-0 ${!isLast ? 'print:break-after-page' : ''}`}
                    >
                      <div className="print-hide flex flex-wrap items-center justify-between gap-2 bg-white rounded-xl border border-slate-200 px-3 py-2 shadow-2xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#053463] text-[#FFDE59] text-[11px] font-bold shrink-0">
                            {idx + 1}
                          </span>
                          <span className="text-xs font-bold text-[#053463] truncate">
                            {r.student.name}
                          </span>
                          {r.rank && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold shrink-0">
                              លេខ {toKhmerNum(r.rank)}
                            </span>
                          )}
                        </div>
                        <ExportButtons
                          filename={`RSR_ReportCard_${r.student.name}_${yearMonth}`}
                          target={`.${cardCls}`}
                          orientation="portrait"
                          compact
                          onDone={showToast}
                          onError={m => showToast(m, 'error')}
                        />
                      </div>

                      <A4SheetFrame
                        title={`ព្រឹត្តិបត្រពិន្ទុ — ${r.student.name}`}
                        subtitle={`A4 បញ្ឈរ • ${formatKhmerYearMonth(yearMonth)}`}
                        orientation="portrait"
                        targetSelector={`.${cardCls}`}
                        filename={`RSR_ReportCard_${r.student.name}_${yearMonth}`}
                      >
                        <StudentReportCardSheet
                          className={cardCls}
                          row={r}
                          subjects={rankingData.subjects}
                          subjectMaxes={rankingData.subjectMaxes}
                          defaultMax={rankingData.maxScore}
                          isWeighted={rankingData.isWeighted}
                          totalStudents={rankingData.rows.length}
                          currentClass={currentClass}
                          settings={settings}
                          directorInfo={directorInfo}
                          yearMonth={yearMonth}
                          attRow={attRow}
                        />
                      </A4SheetFrame>
                    </div>
                  );
                })}
              </div>
            )
          )}

          {/* INDIVIDUAL STUDENT REPORT CARD MODAL (Full A4 Portrait + Photo) */}
          {reportRow && (
            <div className="fixed inset-0 z-[1100] flex items-center justify-center p-2 sm:p-4 bg-slate-900/70 backdrop-blur-xs">
              <div className="fixed inset-0" onClick={() => setReportRow(null)} />
              <div className="relative bg-[#eef2f7] rounded-3xl max-w-4xl w-full p-3 sm:p-5 shadow-2xl z-10 space-y-3 font-doc-body max-h-[94vh] overflow-y-auto">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-2xl border border-slate-200 px-3.5 py-2.5 shadow-2xs print-hide">
                  <div className="min-w-0">
                    <h3 className="font-bold text-[#053463] text-sm truncate">
                      ព្រឹត្តិបត្រពិន្ទុ — {reportRow.student.name}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      ទម្រង់ A4 បញ្ឈរ • {formatKhmerYearMonth(yearMonth)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <ExportButtons
                      filename={`RSR_ReportCard_${reportRow?.student?.name || 'Student'}_${yearMonth}`}
                      target=".rsr-report-card-single"
                      orientation="portrait"
                      compact
                      onDone={showToast}
                      onError={m => showToast(m, 'error')}
                    />
                    <button
                      onClick={() => setReportRow(null)}
                      className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
                      aria-label="Close"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <A4SheetFrame
                  title={`ព្រឹត្តិបត្រពិន្ទុ — ${reportRow.student.name}`}
                  subtitle={`A4 បញ្ឈរ • ${formatKhmerYearMonth(yearMonth)}`}
                  orientation="portrait"
                  targetSelector=".rsr-report-card-single"
                  filename={`RSR_ReportCard_${reportRow?.student?.name || 'Student'}_${yearMonth}`}
                >
                  <StudentReportCardSheet
                    className="rsr-report-card-single"
                    row={reportRow}
                    subjects={subjects}
                    subjectMaxes={liveData.subjectMaxes}
                    defaultMax={liveData.maxScore}
                    isWeighted={isWeighted}
                    totalStudents={liveData.rows.length}
                    currentClass={currentClass}
                    settings={settings}
                    directorInfo={directorInfo}
                    yearMonth={yearMonth}
                    attRow={monthlyAttendance.rows.find(x => x.student.id === reportRow.student.id)}
                  />
                </A4SheetFrame>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
