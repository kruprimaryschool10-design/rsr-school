import React, { useState, useEffect, useMemo } from 'react';
import {
  Save,
  Download,
  RefreshCw,
  ArrowUpDown,
  Trophy,
  CheckCircle2,
  Eye,
  Edit3,
  RotateCcw,
  Users,
  Sparkles,
  Info,
  X
} from 'lucide-react';
import {
  RSR_GRADE_SCALE,
  KHMER_MONTHS,
  getStoredTermResults,
  saveClassTermResults,
  computeSemesterResult,
  computeYearlyResult,
  getStoredGrades,
  computeClassRanking,
  getDirectorInfo,
  getTodayISO,
  downloadCSV,
  toKhmerNum
} from '../../data/schoolData';
import A4SheetFrame from './A4SheetFrame';
import SheetLetterhead from './SheetLetterhead';
import SheetSignatures from './SheetSignatures';
import ExportButtons from './ExportButtons';
import SheetFooter from './SheetFooter';
import SignatureDate from './SignatureDate';

const DEFAULT_SEM1_LABELS = ['Month 1', 'Month 2', 'Month 3'];
const DEFAULT_SEM2_LABELS = ['Month 1', 'Month 2', 'Month 3'];

const fmt2 = v => (v === null || v === undefined || Number.isNaN(Number(v)) ? '—' : Number(v).toFixed(2));
const fmtInt = v => (v === null || v === undefined || Number.isNaN(Number(v)) ? '—' : String(Math.round(Number(v))));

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
  if (result === 'New') return 'bg-amber-100 text-amber-900 border-amber-400';
  if (result === 'Failed') return 'bg-rose-50 text-rose-700 border-rose-300';
  return 'bg-slate-50 text-slate-400 border-slate-200';
}

export default function TermYearlyGradesView({
  user,
  classes,
  currentClass,
  teachers,
  settings,
  dataVersion,
  onSelectClass,
  onToast
}) {
  const academicYear = settings?.academicYear || '2026-2027';
  const students = currentClass?.studentsList || [];
  const directorInfo = getDirectorInfo(teachers);

  const [termTab, setTermTab] = useState('sem2'); // 'sem1' | 'sem2' | 'yearly'
  const [viewMode, setViewMode] = useState('entry'); // 'entry' | 'sheet'
  const [sortBy, setSortBy] = useState('rank'); // 'no' | 'rank'
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'Passed' | 'Failed' | 'New'
  const [showPullModal, setShowPullModal] = useState(false);
  const [showScaleInfo, setShowScaleInfo] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  const curYear = new Date().getFullYear();
  const [pullMonths, setPullMonths] = useState(() => {
    const m = new Date().getMonth(); // 0-indexed
    const pad = n => String(n).padStart(2, '0');
    const prev2 = new Date(curYear, m - 2, 1);
    const prev1 = new Date(curYear, m - 1, 1);
    const now = new Date(curYear, m, 1);
    return [
      `${prev2.getFullYear()}-${pad(prev2.getMonth() + 1)}`,
      `${prev1.getFullYear()}-${pad(prev1.getMonth() + 1)}`,
      `${now.getFullYear()}-${pad(now.getMonth() + 1)}`
    ];
  });

  // Stored draft states for the selected class & academic year
  const [meta, setMeta] = useState({
    level: '',
    room: '',
    time: '',
    reportMonth: KHMER_MONTHS[new Date().getMonth()]
  });
  const [sem1Labels, setSem1Labels] = useState(DEFAULT_SEM1_LABELS);
  const [sem2Labels, setSem2Labels] = useState(DEFAULT_SEM2_LABELS);
  const [sem1Scores, setSem1Scores] = useState({});
  const [sem2Scores, setSem2Scores] = useState({});
  const [yearlyOverrides, setYearlyOverrides] = useState({});

  // Load saved records whenever class / academicYear / external data changes
  // Reload the form only when this record itself changed, so other people's updates never erase unsaved work
  const recordVersion = useMemo(
    () => JSON.stringify(getStoredTermResults()[academicYear]?.[currentClass?.id] || null),
    [academicYear, currentClass?.id, dataVersion]
  );
  useEffect(() => {
    if (!currentClass) return;
    const all = getStoredTermResults();
    const rec = all[academicYear]?.[currentClass.id] || {};
    setMeta({
      level: rec.meta?.level ?? (currentClass.courseBook || currentClass.code || currentClass.name || ''),
      room: rec.meta?.room ?? (currentClass.room || ''),
      time: rec.meta?.time ?? (currentClass.timeLabel || currentClass.shift || ''),
      reportMonth: rec.meta?.reportMonth ?? KHMER_MONTHS[new Date().getMonth()]
    });
    setSem1Labels(Array.isArray(rec.sem1?.monthLabels) && rec.sem1.monthLabels.length === 3 ? rec.sem1.monthLabels : DEFAULT_SEM1_LABELS);
    setSem2Labels(Array.isArray(rec.sem2?.monthLabels) && rec.sem2.monthLabels.length === 3 ? rec.sem2.monthLabels : DEFAULT_SEM2_LABELS);
    setSem1Scores(rec.sem1?.scores ? JSON.parse(JSON.stringify(rec.sem1.scores)) : {});
    setSem2Scores(rec.sem2?.scores ? JSON.parse(JSON.stringify(rec.sem2.scores)) : {});
    setYearlyOverrides(rec.yearly?.overrides ? JSON.parse(JSON.stringify(rec.yearly.overrides)) : {});
    setIsDirty(false);
  }, [currentClass?.id, academicYear, recordVersion]);

  const sem1Computed = useMemo(() => computeSemesterResult(students, sem1Scores), [students, sem1Scores]);
  const sem2Computed = useMemo(() => computeSemesterResult(students, sem2Scores), [students, sem2Scores]);
  const yearlyComputed = useMemo(
    () => computeYearlyResult(students, sem1Computed.rows, sem2Computed.rows, yearlyOverrides),
    [students, sem1Computed.rows, sem2Computed.rows, yearlyOverrides]
  );

  const activeComputed = termTab === 'sem1' ? sem1Computed : termTab === 'sem2' ? sem2Computed : yearlyComputed;
  const activeLabels = termTab === 'sem1' ? sem1Labels : sem2Labels;

  const sortRows = rows => {
    const copy = [...rows];
    if (sortBy === 'rank') {
      copy.sort((a, b) => {
        if (a.rank !== null && b.rank !== null) {
          if (a.rank !== b.rank) return a.rank - b.rank;
          return a.no - b.no;
        }
        if (a.rank !== null) return -1;
        if (b.rank !== null) return 1;
        return a.no - b.no;
      });
    } else {
      copy.sort((a, b) => a.no - b.no);
    }
    return copy;
  };

  const entryRows = useMemo(() => {
    const sorted = sortRows(activeComputed.rows);
    if (statusFilter === 'all') return sorted;
    return sorted.filter(r => r.result === statusFilter);
  }, [activeComputed.rows, sortBy, statusFilter]);

  const printRows = useMemo(() => sortRows(activeComputed.rows), [activeComputed.rows, sortBy]);

  // Input handlers
  const handleTermScoreChange = (whichTerm, studentId, field, rawVal) => {
    const setter = whichTerm === 'sem1' ? setSem1Scores : setSem2Scores;
    if (rawVal === '') {
      setter(prev => ({ ...prev, [studentId]: { ...(prev[studentId] || {}), [field]: '' } }));
      setIsDirty(true);
      return;
    }
    const num = Number(rawVal);
    if (Number.isNaN(num)) return;
    const clamped = Math.max(0, Math.min(100, num));
    setter(prev => ({ ...prev, [studentId]: { ...(prev[studentId] || {}), [field]: clamped } }));
    setIsDirty(true);
  };

  const handleLabelChange = (whichTerm, idx, val) => {
    const setter = whichTerm === 'sem1' ? setSem1Labels : setSem2Labels;
    setter(prev => prev.map((lbl, i) => (i === idx ? val : lbl)));
    setIsDirty(true);
  };

  const handleYearlyOverride = (studentId, field, rawVal) => {
    if (field === 'statusOverride') {
      setYearlyOverrides(prev => ({
        ...prev,
        [studentId]: { ...(prev[studentId] || {}), statusOverride: rawVal }
      }));
      setIsDirty(true);
      return;
    }
    if (rawVal === '') {
      setYearlyOverrides(prev => ({
        ...prev,
        [studentId]: { ...(prev[studentId] || {}), [field]: '' }
      }));
      setIsDirty(true);
      return;
    }
    const num = Number(rawVal);
    if (Number.isNaN(num)) return;
    const clamped = Math.max(0, Math.min(100, num));
    setYearlyOverrides(prev => ({
      ...prev,
      [studentId]: { ...(prev[studentId] || {}), [field]: clamped }
    }));
    setIsDirty(true);
  };

  const resetYearlyStudentOverride = studentId => {
    setYearlyOverrides(prev => {
      const next = { ...prev };
      delete next[studentId];
      return next;
    });
    setIsDirty(true);
  };

  const handleSave = () => {
    if (!currentClass) return;
    const now = new Date().toISOString();
    const author = user?.name || '';
    saveClassTermResults(academicYear, currentClass.id, {
      meta,
      sem1: { monthLabels: sem1Labels, scores: sem1Scores, updatedBy: author, updatedAt: now },
      sem2: { monthLabels: sem2Labels, scores: sem2Scores, updatedBy: author, updatedAt: now },
      yearly: { overrides: yearlyOverrides, updatedBy: author, updatedAt: now }
    });
    setIsDirty(false);
    if (onToast) onToast(`បានរក្សាទុកលទ្ធផលថ្នាក់ «${currentClass.name}» រួចរាល់!`);
  };

  // Pull monthly averages automatically from Monthly Grades tab!
  const handlePullMonthlyScores = () => {
    if (!currentClass || (termTab !== 'sem1' && termTab !== 'sem2')) return;
    const storedMonthly = getStoredGrades();
    const setter = termTab === 'sem1' ? setSem1Scores : setSem2Scores;
    const labelSetter = termTab === 'sem1' ? setSem1Labels : setSem2Labels;
    const fields = ['m1', 'm2', 'm3'];

    let pulledCount = 0;
    const nextLabels = pullMonths.map((ym, i) => {
      if (!ym || !/^\d{4}-\d{2}$/.test(ym)) return `Month ${i + 1}`;
      const mIdx = parseInt(ym.split('-')[1], 10) - 1;
      return KHMER_MONTHS[mIdx] || `Month ${i + 1}`;
    });

    const nextScores = {};
    students.forEach(st => {
      nextScores[st.id] = { ...((termTab === 'sem1' ? sem1Scores : sem2Scores)[st.id] || {}) };
    });

    pullMonths.forEach((ym, i) => {
      if (!ym) return;
      const entry = storedMonthly[ym]?.[currentClass.id];
      if (!entry) return;
      const ranking = computeClassRanking(currentClass, ym);
      const scale = ranking.maxScore > 0 ? 100 / ranking.maxScore : 1;
      ranking.rows.forEach(r => {
        if (r.average !== null && r.average !== undefined) {
          const converted = Number((r.average * scale).toFixed(2));
          nextScores[r.student.id] = {
            ...(nextScores[r.student.id] || {}),
            [fields[i]]: Math.min(100, converted)
          };
          pulledCount += 1;
        }
      });
    });

    if (pulledCount === 0) {
      if (onToast) onToast('រកមិនឃើញពិន្ទុប្រចាំខែក្នុងខែដែលបានជ្រើសទេ (សូមបញ្ចូលក្នុង Tab ប្រចាំខែជាមុន)');
      setShowPullModal(false);
      return;
    }

    labelSetter(nextLabels);
    setter(nextScores);
    setIsDirty(true);
    setShowPullModal(false);
    if (onToast) onToast(`បានទាញពិន្ទុប្រចាំខែ ${toKhmerNum(pulledCount)} ទិន្នន័យ (បម្លែងលើ 100)! ចុច «រក្សាទុក»`);
  };

  // Export CSV / Excel matching exact columns of Yearly and TermII result.xlsx
  const handleExportCSV = () => {
    if (!currentClass) return;
    if (termTab === 'yearly') {
      const headers = ['No', 'Name in Khmer', 'Name in Latin', 'Sex', 'Semester I', 'Semester II', 'Total', 'Average', 'Rank', 'Grade', 'Result'];
      const rows = printRows.map((r, i) => [
        i + 1,
        r.student.name || '',
        r.student.englishName || '',
        r.student.gender === 'ស្រី' ? 'F' : 'M',
        r.sem1 !== null ? r.sem1.toFixed(2) : '',
        r.sem2 !== null ? r.sem2.toFixed(2) : '',
        r.total !== null ? Math.round(r.total) : '',
        r.average !== null ? r.average.toFixed(2) : '',
        r.rank ?? '',
        r.grade?.letter !== '—' ? r.grade.letter : '',
        r.result || ''
      ]);
      downloadCSV(`RSR_Yearly_Result_${currentClass.name}_${academicYear}.csv`, headers, rows);
    } else {
      const semTitle = termTab === 'sem1' ? 'SemI' : 'SemII';
      const examLabel = termTab === 'sem1' ? 'Term I' : 'Term II';
      const headers = [
        'No', 'Name in Khmer', 'Name in Latin', 'Sex',
        examLabel, activeLabels[0], activeLabels[1], activeLabels[2], 'Monthly Avg',
        `${termTab === 'sem1' ? 'Semester I' : 'Semester II'} Avg`, 'Rank', 'Grade', 'Result'
      ];
      const rows = printRows.map((r, i) => [
        i + 1,
        r.student.name || '',
        r.student.englishName || '',
        r.student.gender === 'ស្រី' ? 'F' : 'M',
        r.exam !== null ? r.exam.toFixed(2) : '',
        r.m1 !== null ? r.m1.toFixed(2) : '',
        r.m2 !== null ? r.m2.toFixed(2) : '',
        r.m3 !== null ? r.m3.toFixed(2) : '',
        r.monthAvg !== null ? r.monthAvg.toFixed(2) : '',
        r.average !== null ? r.average.toFixed(2) : '',
        r.rank ?? '',
        r.grade?.letter !== '—' ? r.grade.letter : '',
        r.result || ''
      ]);
      downloadCSV(`RSR_${semTitle}_Result_${currentClass.name}_${academicYear}.csv`, headers, rows);
    }
    if (onToast) onToast('បានទាញយកតារាង Excel/CSV រួចរាល់!');
  };

  const termKhLabel = termTab === 'sem1' ? 'ឆមាសទី១' : termTab === 'sem2' ? 'ឆមាសទី២' : 'ប្រចាំឆ្នាំ';
  const termEnLabel = termTab === 'sem1' ? 'Semester I' : termTab === 'sem2' ? 'Semester II' : 'the Year';
  const examShortLabel = termTab === 'sem1' ? 'Term I' : 'Term II';
  const { summary } = activeComputed;

  if (!currentClass) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm font-bold text-slate-500">
        មិនទាន់មានថ្នាក់រៀននៅឡើយទេ
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      {/* 1. Term Selector + Mode Controls */}
      <div className="print-hide bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          {/* Sub-tabs: Sem I | Sem II | Yearly */}
          <div className="inline-flex bg-slate-100 p-1 rounded-xl gap-0.5 self-start flex-wrap">
            {[
              { id: 'sem1', label: 'ឆមាសទី១', sub: 'Sem I' },
              { id: 'sem2', label: 'ឆមាសទី២', sub: 'Sem II' },
              { id: 'yearly', label: 'ប្រចាំឆ្នាំ', sub: 'Yearly' }
            ].map(t => (
              <button
                key={t.id}
                type="button"
                onClick={() => { setTermTab(t.id); setStatusFilter('all'); }}
                className={`px-3 sm:px-3.5 py-1.5 rounded-lg text-xs font-bold transition inline-flex items-center gap-1.5 ${
                  termTab === t.id
                    ? 'bg-[#053463] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>{t.label}</span>
                <span className={`text-[10px] font-sans ${termTab === t.id ? 'text-[#FFDE59]' : 'text-slate-400'}`}>
                  {t.sub}
                </span>
              </button>
            ))}
          </div>

          {/* Right: View toggle + Actions */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <div className="inline-flex bg-[#f4f7fb] border border-[#e3e9f2] p-0.5 rounded-xl">
              <button
                type="button"
                onClick={() => setViewMode('entry')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition ${
                  viewMode === 'entry' ? 'bg-white text-[#053463] shadow-2xs' : 'text-slate-500'
                }`}
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>បញ្ចូល</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('sheet')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition ${
                  viewMode === 'sheet' ? 'bg-white text-[#053463] shadow-2xs' : 'text-slate-500'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>ទម្រង់ A4</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setSortBy(s => (s === 'rank' ? 'no' : 'rank'))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold"
              title="តម្រៀបតាមលេខរៀង ឬចំណាត់ថ្នាក់"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-[#053463]" />
              <span>{sortBy === 'rank' ? 'តាមចំណាត់ថ្នាក់' : 'តាមល.រ'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowScaleInfo(v => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#053463] border border-blue-200 text-xs font-bold"
              title="មើលមាត្រដ្ឋាននិទ្ទេស RSR"
            >
              <Info className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">និទ្ទេស</span>
            </button>

            {termTab !== 'yearly' && (
              <button
                type="button"
                onClick={() => setShowPullModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-bold"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>ទាញពិន្ទុខែ</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Excel</span>
            </button>

            {viewMode === 'sheet' && (
              <ExportButtons
                filename={`RSR_${termTab}_${currentClass.name}_${academicYear}`}
                target=".rsr-term-sheet"
                orientation="portrait"
                compact
                onDone={msg => onToast && onToast(msg)}
                onError={msg => onToast && onToast(msg)}
              />
            )}

            <button
              type="button"
              onClick={handleSave}
              disabled={students.length === 0}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-white text-xs font-bold shadow-xs transition disabled:opacity-40 ${
                isDirty ? 'bg-amber-500 hover:bg-amber-600' : 'bg-[#053463] hover:bg-[#084482]'
              }`}
            >
              <Save className="w-3.5 h-3.5" />
              <span>រក្សាទុក{isDirty ? ' *' : ''}</span>
            </button>
          </div>
        </div>

        {/* Grade Scale Legend (Toggleable — exact Excel formula!) */}
        {showScaleInfo && (
          <div className="rounded-xl bg-[#f4f7fb] border border-[#dce4ef] p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-bold text-[#053463] mr-1">មាត្រដ្ឋាននិទ្ទេស RSR (លើ 100):</span>
              {RSR_GRADE_SCALE.map(g => (
                <span key={g.letter} className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${g.color}`}>
                  {g.letter}: {g.letter === 'F' ? '< 50' : `≥ ${g.min}`} ({g.labelKm})
                </span>
              ))}
            </div>
            <span className="text-[11px] text-slate-600">
              {termTab === 'yearly'
                ? 'ប្រចាំឆ្នាំ៖ Total = Sem I + Sem II • Avg = Total ÷ 2 • <50 (គ្មាន Sem I) = New'
                : `ឆមាស៖ Month Avg = (M1+M2+M3)÷3 • Sem Avg = (${examShortLabel} + Month Avg)÷2 • ≥50 = Passed`}
            </span>
          </div>
        )}

        {/* Class Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {classes.map(cls => {
            const active = cls.id === currentClass.id;
            return (
              <button
                key={cls.id}
                type="button"
                onClick={() => onSelectClass && onSelectClass(cls.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 border ${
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
      </div>

      {/* 2. Live KPI Summary Strip */}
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
        {termTab === 'yearly' ? (
          <div className="bg-white rounded-2xl border border-amber-300 px-3 py-2.5">
            <p className="text-[10px] text-amber-800 font-bold">សិស្សថ្មី (New)</p>
            <p className="text-lg font-extrabold text-amber-700 leading-tight">{toKhmerNum(summary.newCount)}</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-blue-200 px-3 py-2.5">
            <p className="text-[10px] text-blue-700 font-bold">និទ្ទេស A / B</p>
            <p className="text-lg font-extrabold text-blue-800 leading-tight">
              {toKhmerNum(summary.grades.A)} <span className="text-xs font-bold text-slate-400">/</span> {toKhmerNum(summary.grades.B)}
            </p>
          </div>
        )}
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

      {students.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
          <Users className="w-10 h-10 mx-auto text-slate-300" />
          <p className="font-bold text-slate-700 text-sm">
            ថ្នាក់ «{currentClass.name}» មិនទាន់មានសិស្សនៅឡើយទេ
          </p>
        </div>
      ) : viewMode === 'entry' ? (
        /* ============================================================== */
        /* MODE A: INTERACTIVE SPREADSHEET ENTRY (Fast & Auto-Calculated) */
        /* ============================================================== */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          {/* Header Meta Editor Bar (Level, Room, Time, Report Month) */}
          <div className="px-4 py-3 bg-[#f8fafd] border-b border-slate-200 flex flex-wrap items-center justify-between gap-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 font-bold text-slate-700">
                <span>Level:</span>
                <input
                  type="text"
                  value={meta.level}
                  onChange={e => { setMeta(m => ({ ...m, level: e.target.value })); setIsDirty(true); }}
                  placeholder="K1 / N1 / P4"
                  className="w-24 px-2 py-1 rounded-lg border border-slate-200 bg-white font-sans font-bold text-[#053463]"
                />
              </label>
              <label className="inline-flex items-center gap-1.5 font-bold text-slate-700">
                <span>Room:</span>
                <input
                  type="text"
                  value={meta.room}
                  onChange={e => { setMeta(m => ({ ...m, room: e.target.value })); setIsDirty(true); }}
                  placeholder="A / F"
                  className="w-16 px-2 py-1 rounded-lg border border-slate-200 bg-white font-sans font-bold text-[#053463]"
                />
              </label>
              <label className="inline-flex items-center gap-1.5 font-bold text-slate-700">
                <span>Time:</span>
                <input
                  type="text"
                  value={meta.time}
                  onChange={e => { setMeta(m => ({ ...m, time: e.target.value })); setIsDirty(true); }}
                  placeholder="1:00-3:00"
                  className="w-28 px-2 py-1 rounded-lg border border-slate-200 bg-white font-sans font-bold text-[#053463]"
                />
              </label>
              <label className="inline-flex items-center gap-1.5 font-bold text-slate-700">
                <span>ខែចេញលទ្ធផល:</span>
                <select
                  value={meta.reportMonth}
                  onChange={e => { setMeta(m => ({ ...m, reportMonth: e.target.value })); setIsDirty(true); }}
                  className="px-2 py-1 rounded-lg border border-slate-200 bg-white font-bold text-[#053463]"
                >
                  {KHMER_MONTHS.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              </label>
            </div>

            {/* Status Filter Chips */}
            <div className="flex items-center gap-1">
              {[
                { id: 'all', label: 'ទាំងអស់' },
                { id: 'Passed', label: 'Passed' },
                { id: 'Failed', label: 'Failed' },
                ...(termTab === 'yearly' ? [{ id: 'New', label: 'New' }] : [])
              ].map(f => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold transition ${
                    statusFilter === f.id
                      ? 'bg-[#053463] text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* SEMESTER ENTRY TABLE */}
          {termTab !== 'yearly' ? (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs font-doc-body">
                <thead>
                  <tr className="bg-[#053463] text-[#FFDE59]">
                    <th rowSpan={2} className="border border-blue-900/60 py-2 px-1.5 w-10 text-center">Nº</th>
                    <th rowSpan={2} className="border border-blue-900/60 py-2 px-3 text-left min-w-[140px]">ឈ្មោះភាសាខ្មែរ</th>
                    <th rowSpan={2} className="border border-blue-900/60 py-2 px-2.5 text-left min-w-[130px] hidden sm:table-cell font-tnr">Name in Latin</th>
                    <th rowSpan={2} className="border border-blue-900/60 py-2 px-1.5 w-11 text-center font-tnr">Sex</th>
                    <th rowSpan={2} className="border border-blue-900/60 py-2 px-2 w-24 text-center bg-[#0d47a1] text-[#FFDE59]">
                      <div>{examShortLabel}</div>
                      <div className="text-[9.5px] font-normal text-blue-200">ប្រឡង (/100)</div>
                    </th>
                    <th colSpan={4} className="border border-blue-900/60 py-1.5 px-2 text-center bg-[#1757ad] text-white">
                      ពិន្ទុប្រចាំខែ ({termKhLabel})
                    </th>
                    <th colSpan={4} className="border border-blue-900/60 py-1.5 px-2 text-center bg-[#053463] text-[#FFDE59]">
                      លទ្ធផល {termKhLabel}
                    </th>
                  </tr>
                  <tr className="bg-[#1757ad] text-white text-[11px]">
                    {[0, 1, 2].map(i => (
                      <th key={i} className="border border-blue-900/60 py-1 px-1 w-20 text-center">
                        <input
                          type="text"
                          value={activeLabels[i]}
                          onChange={e => handleLabelChange(termTab, i, e.target.value)}
                          className="w-full text-center bg-white/15 hover:bg-white/25 focus:bg-white focus:text-[#053463] rounded px-1 py-0.5 text-[10.5px] font-bold outline-none placeholder-blue-200"
                        />
                      </th>
                    ))}
                    <th className="border border-blue-900/60 py-1 px-2 w-20 text-center bg-[#0f4c9c] font-bold">Avg</th>
                    <th className="border border-blue-900/60 py-1 px-2 w-20 text-center bg-[#08305b] font-bold text-[#FFDE59]">Average</th>
                    <th className="border border-blue-900/60 py-1 px-1.5 w-14 text-center bg-[#08305b] font-bold text-[#FFDE59]">Rank</th>
                    <th className="border border-blue-900/60 py-1 px-1.5 w-14 text-center bg-[#08305b] font-bold text-[#FFDE59]">Grade</th>
                    <th className="border border-blue-900/60 py-1 px-2 w-20 text-center bg-[#08305b] font-bold text-[#FFDE59]">Result</th>
                  </tr>
                </thead>
                <tbody>
                  {entryRows.map(r => {
                    const draft = (termTab === 'sem1' ? sem1Scores : sem2Scores)[r.student.id] || {};
                    return (
                      <tr key={r.student.id} className="border-b border-slate-200 even:bg-slate-50/50 hover:bg-blue-50/30">
                        <td className="border-r border-slate-200 py-1.5 px-1.5 text-center font-bold text-[#053463] font-sans">
                          {r.no}
                        </td>
                        <td className="border-r border-slate-200 py-1.5 px-3 font-bold text-slate-900">
                          {r.student.name}
                        </td>
                        <td className="border-r border-slate-200 py-1.5 px-2.5 text-[11px] font-tnr font-semibold text-slate-700 hidden sm:table-cell">
                          {r.student.englishName || '—'}
                        </td>
                        <td className="border-r border-slate-200 py-1.5 px-1 text-center font-sans font-bold">
                          <span className={r.student.gender === 'ស្រី' ? 'text-rose-600' : 'text-[#053463]'}>
                            {r.student.gender === 'ស្រី' ? 'F' : 'M'}
                          </span>
                        </td>
                        <td className="border-r border-slate-200 p-1 text-center bg-blue-50/30">
                          <input
                            type="number"
                            step="0.01"
                            min={0}
                            max={100}
                            value={draft.exam ?? ''}
                            onChange={e => handleTermScoreChange(termTab, r.student.id, 'exam', e.target.value)}
                            placeholder="0–100"
                            className="w-16 text-center py-1 rounded-lg border border-blue-200 bg-white focus:border-[#053463] focus:outline-none font-sans font-bold text-slate-900 text-xs"
                          />
                        </td>
                        {['m1', 'm2', 'm3'].map(field => (
                          <td key={field} className="border-r border-slate-200 p-1 text-center">
                            <input
                              type="number"
                              step="0.01"
                              min={0}
                              max={100}
                              value={draft[field] ?? ''}
                              onChange={e => handleTermScoreChange(termTab, r.student.id, field, e.target.value)}
                              placeholder="—"
                              className="w-16 text-center py-1 rounded-lg border border-slate-200 bg-white focus:border-[#053463] focus:outline-none font-sans font-bold text-slate-900 text-xs"
                            />
                          </td>
                        ))}
                        <td className="border-r border-slate-200 py-1.5 px-2 text-center font-sans font-bold text-slate-700 bg-slate-50/70">
                          {fmt2(r.monthAvg)}
                          {r.monthsEntered > 0 && r.monthsEntered < 3 && (
                            <div className="text-[9px] text-amber-600 font-semibold leading-none">{r.monthsEntered}/3</div>
                          )}
                        </td>
                        <td className="border-r border-slate-200 py-1.5 px-2 text-center font-sans font-extrabold text-[#053463] bg-blue-50/40">
                          {fmt2(r.average)}
                          {r.isPartial && (
                            <div className="text-[8.5px] text-amber-600 font-semibold leading-none">បណ្ដោះអាសន្ន</div>
                          )}
                        </td>
                        <td className="border-r border-slate-200 py-1.5 px-1.5 text-center font-sans font-extrabold">
                          {r.rank !== null ? (
                            <span className={r.rank <= 3 ? 'inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-100 text-amber-900 border border-amber-300' : 'text-rose-700'}>
                              {r.rank}
                            </span>
                          ) : '—'}
                        </td>
                        <td className="border-r border-slate-200 py-1.5 px-1 text-center font-sans">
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
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            /* YEARLY ENTRY TABLE (Auto-synced from Sem I & Sem II + manual override!) */
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs font-doc-body">
                <thead>
                  <tr className="bg-[#053463] text-[#FFDE59]">
                    <th className="border border-blue-900/60 py-2.5 px-1.5 w-10 text-center">Nº</th>
                    <th className="border border-blue-900/60 py-2.5 px-3 text-left min-w-[140px]">ឈ្មោះភាសាខ្មែរ</th>
                    <th className="border border-blue-900/60 py-2.5 px-2.5 text-left min-w-[130px] hidden sm:table-cell font-tnr">Name in Latin</th>
                    <th className="border border-blue-900/60 py-2.5 px-1.5 w-11 text-center font-tnr">Sex</th>
                    <th className="border border-blue-900/60 py-2.5 px-2 w-28 text-center bg-[#1757ad] text-white">
                      <div>Semester I</div>
                      <div className="text-[9px] font-normal text-blue-200">ស្វ័យប្រវត្តិ / កែផ្ទាល់</div>
                    </th>
                    <th className="border border-blue-900/60 py-2.5 px-2 w-28 text-center bg-[#1757ad] text-white">
                      <div>Semester II</div>
                      <div className="text-[9px] font-normal text-blue-200">ស្វ័យប្រវត្តិ / កែផ្ទាល់</div>
                    </th>
                    <th className="border border-blue-900/60 py-2.5 px-2 w-20 text-center">Total (/200)</th>
                    <th className="border border-blue-900/60 py-2.5 px-2 w-20 text-center">Average</th>
                    <th className="border border-blue-900/60 py-2.5 px-1.5 w-14 text-center">Rank</th>
                    <th className="border border-blue-900/60 py-2.5 px-1.5 w-14 text-center">Grade</th>
                    <th className="border border-blue-900/60 py-2.5 px-2 w-28 text-center">Result</th>
                  </tr>
                </thead>
                <tbody>
                  {entryRows.map(r => {
                    const ov = yearlyOverrides[r.student.id] || {};
                    const hasManual = r.sem1IsManual || r.sem2IsManual || Boolean(ov.statusOverride);
                    return (
                      <tr key={r.student.id} className="border-b border-slate-200 even:bg-slate-50/50 hover:bg-blue-50/30">
                        <td className="border-r border-slate-200 py-1.5 px-1.5 text-center font-bold text-[#053463] font-sans">
                          {r.no}
                        </td>
                        <td className="border-r border-slate-200 py-1.5 px-3 font-bold text-slate-900">
                          {r.student.name}
                        </td>
                        <td className="border-r border-slate-200 py-1.5 px-2.5 text-[11px] font-tnr font-semibold text-slate-700 hidden sm:table-cell">
                          {r.student.englishName || '—'}
                        </td>
                        <td className="border-r border-slate-200 py-1.5 px-1 text-center font-sans font-bold">
                          <span className={r.student.gender === 'ស្រី' ? 'text-rose-600' : 'text-[#053463]'}>
                            {r.student.gender === 'ស្រី' ? 'F' : 'M'}
                          </span>
                        </td>
                        <td className="border-r border-slate-200 p-1 text-center">
                          <input
                            type="number"
                            step="0.01"
                            min={0}
                            max={100}
                            value={ov.sem1 !== undefined && ov.sem1 !== '' ? ov.sem1 : r.sem1 !== null ? r.sem1 : ''}
                            onChange={e => handleYearlyOverride(r.student.id, 'sem1', e.target.value)}
                            placeholder="0.00"
                            className={`w-20 text-center py-1 rounded-lg border font-sans font-bold text-xs focus:outline-none ${
                              r.sem1IsManual
                                ? 'border-amber-400 bg-amber-50 text-amber-900'
                                : 'border-slate-200 bg-white text-slate-900 focus:border-[#053463]'
                            }`}
                          />
                        </td>
                        <td className="border-r border-slate-200 p-1 text-center">
                          <input
                            type="number"
                            step="0.01"
                            min={0}
                            max={100}
                            value={ov.sem2 !== undefined && ov.sem2 !== '' ? ov.sem2 : r.sem2 !== null ? r.sem2 : ''}
                            onChange={e => handleYearlyOverride(r.student.id, 'sem2', e.target.value)}
                            placeholder="0.00"
                            className={`w-20 text-center py-1 rounded-lg border font-sans font-bold text-xs focus:outline-none ${
                              r.sem2IsManual
                                ? 'border-amber-400 bg-amber-50 text-amber-900'
                                : 'border-slate-200 bg-white text-slate-900 focus:border-[#053463]'
                            }`}
                          />
                        </td>
                        <td className="border-r border-slate-200 py-1.5 px-2 text-center font-sans font-bold text-slate-800 bg-slate-50/70">
                          {fmtInt(r.total)}
                        </td>
                        <td className="border-r border-slate-200 py-1.5 px-2 text-center font-sans font-extrabold text-[#053463] bg-blue-50/40">
                          {fmt2(r.average)}
                        </td>
                        <td className="border-r border-slate-200 py-1.5 px-1.5 text-center font-sans font-extrabold">
                          {r.rank !== null ? (
                            <span className={r.rank <= 3 ? 'inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-100 text-amber-900 border border-amber-300' : 'text-rose-700'}>
                              {r.rank}
                            </span>
                          ) : '—'}
                        </td>
                        <td className="border-r border-slate-200 py-1.5 px-1 text-center font-sans">
                          <span className={`inline-block px-2 py-0.5 rounded-full border text-[11px] font-extrabold ${gradeBadgeClass(r.grade.letter)}`}>
                            {r.grade.letter}
                          </span>
                        </td>
                        <td className="py-1 px-1.5 text-center font-sans">
                          <div className="inline-flex items-center gap-1">
                            <select
                              value={ov.statusOverride || ''}
                              onChange={e => handleYearlyOverride(r.student.id, 'statusOverride', e.target.value)}
                              className={`px-1.5 py-0.5 rounded-lg border text-[10.5px] font-bold focus:outline-none ${resultBadgeClass(r.result)}`}
                              title="ស្វ័យប្រវត្តិ ឬកំណត់ដោយដៃ"
                            >
                              <option value="">Auto ({r.result || '—'})</option>
                              <option value="Passed">Passed</option>
                              <option value="New">New</option>
                              <option value="Failed">Failed</option>
                            </select>
                            {hasManual && (
                              <button
                                type="button"
                                onClick={() => resetYearlyStudentOverride(r.student.id)}
                                className="p-1 rounded hover:bg-slate-200 text-slate-500"
                                title="ត្រឡប់ទៅគណនាស្វ័យប្រវត្តិពីឆមាស I/II"
                              >
                                <RotateCcw className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Compact Footer Summary Bar */}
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
            <div className="flex items-center gap-2">
              <span className="text-emerald-700">Passed: {toKhmerNum(summary.passed)}</span>
              <span className="text-rose-600">Failed: {toKhmerNum(summary.failed)}</span>
              {termTab === 'yearly' && summary.newCount > 0 && (
                <span className="text-amber-700">New: {toKhmerNum(summary.newCount)}</span>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* ============================================================== */
        /* MODE B: OFFICIAL A4 PORTRAIT PRINT / PDF / PNG RESULT SHEET    */
        /* ============================================================== */
        <A4SheetFrame
          title={
            termTab === 'yearly'
              ? `លទ្ធផលប្រឡងប្រចាំឆ្នាំ — ${currentClass?.name || ''}`
              : `លទ្ធផលប្រឡងប្រចាំ${termKhLabel} — ${currentClass?.name || ''}`
          }
          subtitle="A4 បញ្ឈរ"
          orientation="portrait"
          targetSelector=".rsr-term-sheet"
          filename={`RSR_${termTab}_${currentClass?.name || 'Class'}`}
        >
          <div className="rsr-term-sheet rsr-a4-page print-sheet bg-white mx-auto rounded-xl print:rounded-none border border-slate-200/90 print:border-0 shadow-[0_12px_36px_rgba(5,52,99,0.12)] print:shadow-none px-7 py-6 w-[210mm] max-w-full space-y-3.5">
            {/* Elevated Royal RSR Letterhead (No National Motto) */}
            <SheetLetterhead
              settings={settings}
              titleKh={
                termTab === 'yearly'
                  ? 'លទ្ធផលប្រឡងប្រចាំឆ្នាំ'
                  : `លទ្ធផលប្រឡងប្រចាំ${termKhLabel}`
              }
              subtitleEn={`Student class rank for ${termEnLabel}`}
            />

            {/* Highlighted Metadata Strip (Matching Excel Teacher / Level / Room / Time!) */}
            <div className="bg-[#fef3c7] border border-[#053463]/30 rounded-lg px-3 py-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs font-tnr text-[#053463] font-bold">
              <span>
                Teacher&apos;s Name:{' '}
                <span className="text-[#c81e1e] font-doc-body font-bold">
                  {currentClass.teacher && currentClass.teacher !== 'គ្មានគ្រូបង្រៀន' ? currentClass.teacher : '—'}
                </span>
              </span>
              <span>Level: <span className="text-[#c81e1e]">{meta.level || '—'}</span></span>
              {meta.room && <span>Room: <span className="text-[#c81e1e]">{meta.room}</span></span>}
              <span>Time: <span className="text-[#c81e1e]">{meta.time || '—'}</span></span>
            </div>

            {/* Print Table */}
            <div className="overflow-x-auto">
              {termTab !== 'yearly' ? (
                <table className="w-full border-collapse text-[11px] font-doc-body">
                  <thead>
                    <tr className="bg-[#053463] text-[#FFDE59]">
                      <th rowSpan={2} className="border border-[#07244f] py-1.5 px-1 w-7 text-center font-sans">Nº</th>
                      <th rowSpan={2} className="border border-[#07244f] py-1.5 px-2 text-left min-w-[100px]">Name in Khmer</th>
                      <th rowSpan={2} className="border border-[#07244f] py-1.5 px-2 text-left min-w-[95px] font-tnr">Name in Latin</th>
                      <th rowSpan={2} className="border border-[#07244f] py-1.5 px-1 w-7 text-center font-tnr">Sex</th>
                      <th rowSpan={2} className="border border-[#07244f] py-1.5 px-1 w-12 text-center font-tnr">{examShortLabel}</th>
                      <th colSpan={4} className="border border-[#07244f] py-1 px-1 text-center bg-[#1757ad] text-white font-tnr">{examShortLabel}</th>
                      <th colSpan={4} className="border border-[#07244f] py-1 px-1 text-center font-tnr">{termTab === 'sem1' ? 'Semester I' : 'Semester II'}</th>
                    </tr>
                    <tr className="bg-[#e6eef8] text-[#053463] text-[10px] font-tnr font-bold">
                      <th className="border border-[#07244f] py-1 px-1 w-11 text-center">{activeLabels[0]}</th>
                      <th className="border border-[#07244f] py-1 px-1 w-11 text-center">{activeLabels[1]}</th>
                      <th className="border border-[#07244f] py-1 px-1 w-11 text-center">{activeLabels[2]}</th>
                      <th className="border border-[#07244f] py-1 px-1 w-11 text-center">Avg</th>
                      <th className="border border-[#07244f] py-1 px-1 w-11 text-center">Avg</th>
                      <th className="border border-[#07244f] py-1 px-1 w-9 text-center">Rank</th>
                      <th className="border border-[#07244f] py-1 px-1 w-9 text-center">Grade</th>
                      <th className="border border-[#07244f] py-1 px-1 w-12 text-center">Result</th>
                    </tr>
                  </thead>
                  <tbody>
                    {printRows.map((r, i) => (
                      <tr key={r.student.id} className="even:bg-[#f8fafd] h-7">
                        <td className="border border-slate-400/80 py-1 px-1 text-center font-doc-body text-[#053463]">
                          {toKhmerNum(i + 1)}
                        </td>
                        <td className="border border-slate-400/80 py-1 px-2 text-slate-900">{r.student.name}</td>
                        <td className="border border-slate-400/80 py-1 px-2 font-tnr text-slate-800">{r.student.englishName || ''}</td>
                        <td className="border border-slate-400/80 py-1 px-1 text-center font-tnr font-bold">
                          <span className={r.student.gender === 'ស្រី' ? 'text-rose-600' : 'text-[#053463]'}>
                            {r.student.gender === 'ស្រី' ? 'F' : 'M'}
                          </span>
                        </td>
                        <td className="border border-slate-400/80 py-1 px-1 text-center font-tnr">{r.exam !== null ? r.exam.toFixed(2) : ''}</td>
                        <td className="border border-slate-400/80 py-1 px-1 text-center font-tnr">{r.m1 !== null ? r.m1.toFixed(2) : ''}</td>
                        <td className="border border-slate-400/80 py-1 px-1 text-center font-tnr">{r.m2 !== null ? r.m2.toFixed(2) : ''}</td>
                        <td className="border border-slate-400/80 py-1 px-1 text-center font-tnr">{r.m3 !== null ? r.m3.toFixed(2) : ''}</td>
                        <td className="border border-slate-400/80 py-1 px-1 text-center font-tnr font-bold bg-slate-50/70">{r.monthAvg !== null ? r.monthAvg.toFixed(2) : ''}</td>
                        <td className="border border-slate-400/80 py-1 px-1 text-center font-tnr font-bold text-[#053463] bg-blue-50/30">{r.average !== null ? r.average.toFixed(2) : ''}</td>
                        <td className="border border-slate-400/80 py-1 px-1 text-center font-tnr font-bold text-[#053463]">{r.rank ?? ''}</td>
                        <td className="border border-slate-400/80 py-1 px-1 text-center font-tnr font-bold text-[#c81e1e]">{r.grade.letter !== '—' ? r.grade.letter : ''}</td>
                        <td className={`border border-slate-400/80 py-1 px-1 text-center font-tnr font-bold ${r.result === 'Failed' ? 'text-rose-600' : 'text-emerald-700'}`}>
                          {r.result || ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  {/* Exact Excel Summary Rows inside Table Footer */}
                  <tfoot>
                    <tr className="text-[10.5px] font-bold">
                      <td colSpan={3} className="border border-[#07244f] py-1 px-2 bg-[#deeaf6] text-[#053463]">
                        សិស្សស្រីសរុប
                      </td>
                      <td className="border border-[#07244f] py-1 px-1 text-center bg-[#deeaf6] text-[#053463] whitespace-nowrap">
                        {toKhmerNum(summary.female)} នាក់
                      </td>
                      <td colSpan={2} rowSpan={2} className="border border-[#07244f] py-1 px-1 text-center bg-white text-[#c81e1e]">
                        សរុបនិទ្ទេស
                      </td>
                      {['A', 'B', 'C', 'D', 'E', 'F'].map(g => (
                        <td key={g} className="border border-[#07244f] py-1 px-1 text-center bg-[#ffe699] text-[#c81e1e] font-tnr">
                          {g}
                        </td>
                      ))}
                      <td className="border border-[#07244f] py-1 px-1 bg-[#fef08a] text-emerald-800 text-center font-tnr whitespace-nowrap">
                        P: {toKhmerNum(summary.passed)}
                      </td>
                    </tr>
                    <tr className="text-[10.5px] font-bold">
                      <td colSpan={3} className="border border-[#07244f] py-1 px-2 bg-[#fcd5b4] text-[#053463]">
                        សិស្សប្រុសសរុប
                      </td>
                      <td className="border border-[#07244f] py-1 px-1 text-center bg-[#fcd5b4] text-[#053463] whitespace-nowrap">
                        {toKhmerNum(summary.male)} នាក់
                      </td>
                      {['A', 'B', 'C', 'D', 'E', 'F'].map(g => (
                        <td key={g} className="border border-[#07244f] py-1 px-1 text-center bg-white text-[#053463] whitespace-nowrap">
                          {summary.grades[g] > 0 ? `${toKhmerNum(summary.grades[g])} នាក់` : '—'}
                        </td>
                      ))}
                      <td className="border border-[#07244f] py-1 px-1 bg-[#fef08a] text-rose-700 text-center font-tnr whitespace-nowrap">
                        F: {toKhmerNum(summary.failed)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              ) : (
                <table className="w-full border-collapse text-[11.5px] font-doc-body">
                  <thead>
                    <tr className="bg-[#053463] text-[#FFDE59]">
                      <th className="border border-[#07244f] py-2 px-1 w-8 text-center font-tnr">Nº</th>
                      <th className="border border-[#07244f] py-2 px-2.5 text-left min-w-[115px]">Name in Khmer</th>
                      <th className="border border-[#07244f] py-2 px-2.5 text-left min-w-[110px] font-tnr">Name in Latin</th>
                      <th className="border border-[#07244f] py-2 px-1 w-9 text-center font-tnr">Sex</th>
                      <th className="border border-[#07244f] py-2 px-1.5 w-16 text-center font-tnr">Semester I</th>
                      <th className="border border-[#07244f] py-2 px-1.5 w-16 text-center font-tnr">Semester II</th>
                      <th className="border border-[#07244f] py-2 px-1.5 w-14 text-center font-tnr">Total</th>
                      <th className="border border-[#07244f] py-2 px-1.5 w-16 text-center font-tnr">Average</th>
                      <th className="border border-[#07244f] py-2 px-1 w-11 text-center font-tnr">Rank</th>
                      <th className="border border-[#07244f] py-2 px-1 w-11 text-center font-tnr">Grade</th>
                      <th className="border border-[#07244f] py-2 px-1.5 w-16 text-center font-tnr">Result</th>
                    </tr>
                  </thead>
                  <tbody>
                    {printRows.map((r, i) => (
                      <tr key={r.student.id} className="even:bg-[#f8fafd] h-7">
                        <td className="border border-slate-400/80 py-1 px-1 text-center font-doc-body text-[#053463]">
                          {toKhmerNum(i + 1)}
                        </td>
                        <td className="border border-slate-400/80 py-1 px-2.5 text-slate-900">{r.student.name}</td>
                        <td className="border border-slate-400/80 py-1 px-2.5 font-tnr text-slate-800">{r.student.englishName || ''}</td>
                        <td className="border border-slate-400/80 py-1 px-1 text-center font-tnr font-bold">
                          <span className={r.student.gender === 'ស្រី' ? 'text-rose-600' : 'text-[#053463]'}>
                            {r.student.gender === 'ស្រី' ? 'F' : 'M'}
                          </span>
                        </td>
                        <td className="border border-slate-400/80 py-1 px-1.5 text-center font-tnr">{r.sem1 !== null ? r.sem1.toFixed(2) : ''}</td>
                        <td className="border border-slate-400/80 py-1 px-1.5 text-center font-tnr">{r.sem2 !== null ? r.sem2.toFixed(2) : ''}</td>
                        <td className="border border-slate-400/80 py-1 px-1.5 text-center font-tnr font-bold text-[#053463]">{r.total !== null ? Math.round(r.total) : ''}</td>
                        <td className="border border-slate-400/80 py-1 px-1.5 text-center font-tnr font-bold text-[#053463] bg-blue-50/30">{r.average !== null ? r.average.toFixed(2) : ''}</td>
                        <td className="border border-slate-400/80 py-1 px-1 text-center font-tnr font-bold text-[#c81e1e]">{r.rank ?? ''}</td>
                        <td className={`border border-slate-400/80 py-1 px-1 text-center font-tnr font-bold ${r.result === 'New' ? 'bg-[#fef08a] text-[#053463]' : 'text-emerald-700'}`}>
                          {r.grade.letter !== '—' ? r.grade.letter : ''}
                        </td>
                        <td className={`border border-slate-400/80 py-1 px-1.5 text-center font-tnr font-bold ${r.result === 'New' ? 'bg-[#fef08a] text-[#053463]' : r.result === 'Failed' ? 'text-rose-600' : 'text-emerald-700'}`}>
                          {r.result || ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="text-[10.5px] font-bold">
                      <td colSpan={2} className="border border-[#07244f] py-1 px-2 bg-[#deeaf6] text-[#053463]">
                        សិស្សស្រីសរុប
                      </td>
                      <td className="border border-[#07244f] py-1 px-1 text-center bg-[#deeaf6] text-[#053463] whitespace-nowrap">
                        {toKhmerNum(summary.female)} នាក់
                      </td>
                      {['A', 'B', 'C', 'D', 'E', 'F'].map(g => (
                        <td key={g} className="border border-[#07244f] py-1 px-1 text-center bg-[#ffe699] text-[#053463] font-tnr">
                          {g}
                        </td>
                      ))}
                      <td className="border border-[#07244f] py-1 px-1 bg-[#a9d18e] text-[#053463] text-center font-tnr">
                        Passed
                      </td>
                      <td className="border border-[#07244f] py-1 px-1 bg-white text-emerald-800 text-center whitespace-nowrap">
                        {toKhmerNum(summary.passed)} នាក់
                      </td>
                    </tr>
                    <tr className="text-[10.5px] font-bold">
                      <td colSpan={2} className="border border-[#07244f] py-1 px-2 bg-[#fcd5b4] text-[#053463]">
                        សិស្សប្រុសសរុប
                      </td>
                      <td className="border border-[#07244f] py-1 px-1 text-center bg-[#fcd5b4] text-[#053463] whitespace-nowrap">
                        {toKhmerNum(summary.male)} នាក់
                      </td>
                      {['A', 'B', 'C', 'D', 'E', 'F'].map(g => (
                        <td key={g} className="border border-[#07244f] py-1 px-1 text-center bg-white text-[#053463] whitespace-nowrap">
                          {summary.grades[g] > 0 ? `${toKhmerNum(summary.grades[g])} នាក់` : '—'}
                        </td>
                      ))}
                      <td className="border border-[#07244f] py-1 px-1 bg-[#a9d18e] text-rose-700 text-center font-tnr">
                        {summary.newCount > 0 ? 'Failed/New' : 'Failed'}
                      </td>
                      <td className="border border-[#07244f] py-1 px-1 bg-white text-rose-700 text-center whitespace-nowrap">
                        {summary.newCount > 0
                          ? `${toKhmerNum(summary.failed)} / ${toKhmerNum(summary.newCount)}`
                          : `${toKhmerNum(summary.failed)} នាក់`}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              )}
            </div>

            {/* Official Signatures Block (Khmer M1 names + generous 1/3 signing space) */}
            <SheetSignatures
              directorName={directorInfo.name}
              rightTitle="គ្រូបន្ទុកថ្នាក់"
              rightName={
                currentClass.teacher && currentClass.teacher !== 'គ្មានគ្រូបង្រៀន'
                  ? currentClass.teacher
                  : '................................'
              }
            />

            <SheetFooter settings={settings} />
          </div>
        </A4SheetFrame>
      )}

      {/* Pull from Monthly Grades Modal */}
      {showPullModal && (
        <div className="print-hide fixed inset-0 z-[1100] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="fixed inset-0" onClick={() => setShowPullModal(false)} />
          <div className="relative z-10 bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-[#053463] text-sm flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <span>ទាញពិន្ទុប្រចាំខែមក {termKhLabel}</span>
              </h3>
              <button type="button" onClick={() => setShowPullModal(false)} className="p-1 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              ជ្រើសរើស ៣ ខែ ដែលត្រូវទាញមធ្យមភាគពី Tab <strong>«ប្រចាំខែ»</strong>។ ប្រព័ន្ធនឹងបម្លែងពិន្ទុទៅលើ <strong>100</strong> ដោយស្វ័យប្រវត្តិ (ឧ. 9.2/10 → 92.00)។
            </p>
            <div className="space-y-2.5">
              {[0, 1, 2].map(i => (
                <label key={i} className="flex items-center justify-between gap-3 text-xs font-bold text-slate-700">
                  <span>Month {i + 1}:</span>
                  <input
                    type="month"
                    value={pullMonths[i]}
                    onChange={e => setPullMonths(prev => prev.map((v, idx) => (idx === i ? e.target.value : v)))}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-sans font-bold"
                  />
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowPullModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
              >
                បោះបង់
              </button>
              <button
                type="button"
                onClick={handlePullMonthlyScores}
                className="px-4 py-2 rounded-xl bg-[#053463] hover:bg-[#084482] text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>ទាញពិន្ទុឥឡូវ</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
