import React, { useState, useMemo, useEffect } from 'react';
import { GraduationCap, Plus, Trash2, Save, Printer, X, CheckCircle2, Download } from 'lucide-react';
import {
  getStoredExams,
  addExam,
  updateExamScores,
  deleteExam,
  getDefaultSubjectsForClass,
  getTodayISO,
  formatDisplayDate,
  getDirectorInfo,
  downloadCSV,
  toKhmerNum
} from '../../data/schoolData';
import ExportButtons from './ExportButtons';
import SheetFooter from './SheetFooter';
import SignatureDate from './SignatureDate';
import A4SheetFrame from './A4SheetFrame';
import SheetLetterhead from './SheetLetterhead';
import SheetSignatures from './SheetSignatures';

export default function ExamsView({ user, classes, teachers, settings, dataVersion }) {
  const [selectedExamId, setSelectedExamId] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [scoresDraft, setScoresDraft] = useState({});
  const [printMode, setPrintMode] = useState('results'); // 'results' | 'signature'
  const [toast, setToast] = useState(null);

  const [form, setForm] = useState({
    classId: classes[0]?.id || '',
    title: '',
    subject: '',
    term: 'ឆមាសទី១',
    date: getTodayISO(),
    maxScore: 100
  });

  const allExams = useMemo(() => getStoredExams(), [dataVersion]);
  const allowedIds = classes.map(c => c.id);
  const exams = allExams.filter(e => allowedIds.includes(e.classId));
  const activeExam = exams.find(e => e.id === selectedExamId) || null;
  const activeClass = activeExam ? classes.find(c => c.id === activeExam.classId) : null;
  const directorInfo = getDirectorInfo(teachers);

  // Reload the form only when this record itself changed, so other people's updates never erase unsaved work
  const recordVersion = JSON.stringify(activeExam?.scores || null);
  useEffect(() => {
    if (activeExam) {
      setScoresDraft({ ...(activeExam.scores || {}) });
    }
  }, [activeExam?.id, recordVersion]);

  const showToast = msg => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const handleCreate = e => {
    e.preventDefault();
    const cls = classes.find(c => c.id === form.classId) || classes[0];
    if (!cls || !form.title.trim()) return;
    const created = addExam({
      classId: cls.id,
      className: cls.name,
      title: form.title.trim(),
      subject: form.subject.trim() || 'ទូទៅ',
      term: form.term,
      date: form.date,
      maxScore: Number(form.maxScore) || 100,
      createdBy: user?.name || ''
    });
    setForm({ classId: cls.id, title: '', subject: '', term: 'ឆមាសទី១', date: getTodayISO(), maxScore: 100 });
    setIsFormOpen(false);
    setSelectedExamId(created.id);
    showToast('បានបង្កើតការប្រឡងថ្មីរួចរាល់!');
  };

  const handleSaveScores = () => {
    if (!activeExam) return;
    updateExamScores(activeExam.id, scoresDraft);
    showToast('បានរក្សាទុកពិន្ទុប្រឡងដោយជោគជ័យ!');
  };

  const handleExportExamCSV = () => {
    if (!activeExam || !activeClass) return;
    const headers = ['Nº', 'Name in khmer', 'Name in English', 'Sex', `Score / ${activeExam.maxScore}`, 'Result'];
    const rows = (activeClass.studentsList || []).map((st, idx) => {
      const val = scoresDraft[st.id];
      const hasVal = val !== '' && val !== undefined && val !== null;
      const result = !hasVal ? '' : Number(val) >= activeExam.maxScore * 0.5 ? 'ជាប់ (Pass)' : 'ធ្លាក់ (Fail)';
      return [idx + 1, st.name || '', st.englishName || '', st.gender || '', hasVal ? val : '', result];
    });
    downloadCSV(`RSR_Exam_${activeExam.className}_${activeExam.subject}_${activeExam.date}.csv`, headers, rows);
    showToast('បានទាញយកលទ្ធផលប្រឡង Excel/CSV រួចរាល់!');
  };

  const examStats = useMemo(() => {
    if (!activeExam || !activeClass) return null;
    const students = activeClass.studentsList || [];
    const entered = students
      .map(s => scoresDraft[s.id])
      .filter(v => v !== '' && v !== undefined && v !== null && !Number.isNaN(Number(v)))
      .map(Number);
    if (entered.length === 0) return { count: 0, avg: null, max: null, min: null, passRate: null };
    const sum = entered.reduce((a, b) => a + b, 0);
    const passed = entered.filter(v => v >= activeExam.maxScore * 0.5).length;
    return {
      count: entered.length,
      avg: (sum / entered.length).toFixed(2),
      max: Math.max(...entered),
      min: Math.min(...entered),
      passRate: Math.round((passed / entered.length) * 100)
    };
  }, [activeExam, activeClass, scoresDraft]);

  const subjectHints = classes[0] ? getDefaultSubjectsForClass(classes[0]) : [];

  return (
    <div className="space-y-4">
      {toast && (
        <div className="print-hide fixed top-20 right-4 z-50 bg-emerald-600 text-white px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-2 text-xs sm:text-sm font-bold animate-in slide-in-from-top-3 duration-150">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Toolbar */}
      <div className="print-hide plp-card p-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {activeExam && (
            <button
              onClick={() => setSelectedExamId(null)}
              className="px-3 py-1.5 rounded-xl bg-[#f4f7fb] text-[#053463] text-xs font-bold border border-[#e3e9f2]"
            >
              ‹ បញ្ជីប្រឡង
            </button>
          )}
          <span className="text-sm font-bold text-[#053463]">
            {activeExam ? activeExam.title : `តេស្ត & ការប្រឡង (${toKhmerNum(exams.length)})`}
          </span>
        </div>

        <button
          disabled={classes.length === 0}
          onClick={() => setIsFormOpen(!isFormOpen)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#053463] hover:bg-[#0a4a8a] text-white text-xs font-bold disabled:opacity-40"
        >
          {isFormOpen ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>បង្កើតតេស្តថ្មី</span>
        </button>
      </div>

      {/* Create Form */}
      {isFormOpen && (
        <form onSubmit={handleCreate} className="print-hide plp-card p-5 space-y-3 border-2 border-[#0a4a8a]/25 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={form.classId}
              onChange={e => setForm({ ...form, classId: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-[#f8fafd] font-bold"
            >
              {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input
              type="text"
              required
              value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })}
              placeholder="ចំណងជើង (ឧ. ប្រឡងឆមាសទី១)..."
              className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 bg-[#f8fafd] font-bold"
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <input
              type="text"
              list="exam-subjects"
              value={form.subject}
              onChange={e => setForm({ ...form, subject: e.target.value })}
              placeholder="មុខវិជ្ជា"
              className="px-3 py-2 rounded-xl border border-slate-200 bg-[#f8fafd] font-bold"
            />
            <datalist id="exam-subjects">{subjectHints.map(s => <option key={s} value={s} />)}</datalist>
            <select
              value={form.term}
              onChange={e => setForm({ ...form, term: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-[#f8fafd] font-bold"
            >
              <option value="តេស្តប្រចាំខែ">តេស្តប្រចាំខែ</option>
              <option value="ឆមាសទី១">ឆមាសទី១</option>
              <option value="ឆមាសទី២">ឆមាសទី២</option>
            </select>
            <input
              type="date"
              value={form.date}
              onChange={e => setForm({ ...form, date: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-[#f8fafd] font-bold"
            />
            <input
              type="number"
              min={1}
              max={1000}
              value={form.maxScore}
              onChange={e => setForm({ ...form, maxScore: e.target.value })}
              placeholder="ពិន្ទុពេញ"
              className="px-3 py-2 rounded-xl border border-slate-200 bg-[#f8fafd] font-bold"
            />
          </div>
          <div className="flex justify-end">
            <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-600 text-white font-bold">
              បង្កើតតេស្ត
            </button>
          </div>
        </form>
      )}

      {/* EXAM LIST */}
      {!activeExam ? (
        exams.length === 0 ? (
          <div className="plp-card p-10 text-center text-[#6b7280] space-y-2">
            <GraduationCap className="w-10 h-10 mx-auto text-slate-300" />
            <p className="text-sm font-bold text-[#053463]">មិនទាន់មានតេស្ត ឬការប្រឡងនៅឡើយទេ</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {exams.map(ex => (
              <div key={ex.id} className="plp-card p-4 space-y-3 hover:shadow-md transition">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#e6eef8] text-[#053463]">
                      {ex.className} • {ex.term}
                    </span>
                    <h3 className="font-bold text-slate-900 text-sm mt-1.5">{ex.title}</h3>
                    <p className="text-[11px] text-[#6b7280]">
                      {ex.subject} • {formatDisplayDate(ex.date)} • ពេញ {ex.maxScore}
                    </p>
                  </div>
                  <button
                    onClick={() => deleteExam(ex.id)}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <button
                  onClick={() => setSelectedExamId(ex.id)}
                  className="w-full py-2 rounded-xl bg-[#053463] hover:bg-[#0a4a8a] text-white text-xs font-bold"
                >
                  បញ្ចូលពិន្ទុ & បោះពុម្ព
                </button>
              </div>
            ))}
          </div>
        )
      ) : (
        /* EXAM DETAIL (Score entry + Printable Results / Exam Signature Sheet) */
        <div className="space-y-4">
          {examStats && (
            <div className="print-hide grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="plp-card p-3.5 text-center">
                <p className="text-[11px] text-[#6b7280]">មធ្យមភាគ</p>
                <p className="text-lg font-extrabold text-[#053463]">{examStats.avg ?? '—'}</p>
              </div>
              <div className="plp-card p-3.5 text-center">
                <p className="text-[11px] text-[#6b7280]">ខ្ពស់បំផុត</p>
                <p className="text-lg font-extrabold text-emerald-700">{examStats.max ?? '—'}</p>
              </div>
              <div className="plp-card p-3.5 text-center">
                <p className="text-[11px] text-[#6b7280]">ទាបបំផុត</p>
                <p className="text-lg font-extrabold text-rose-600">{examStats.min ?? '—'}</p>
              </div>
              <div className="plp-card p-3.5 text-center">
                <p className="text-[11px] text-[#6b7280]">អត្រាជាប់ (≥50%)</p>
                <p className="text-lg font-extrabold text-amber-700">
                  {examStats.passRate !== null ? `${toKhmerNum(examStats.passRate)}%` : '—'}
                </p>
              </div>
            </div>
          )}

          <div className="print-hide flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex bg-white p-1 rounded-xl border border-[#e3e9f2]">
              <button
                onClick={() => setPrintMode('results')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold ${printMode === 'results' ? 'bg-[#053463] text-white' : 'text-slate-600'}`}
              >
                តារាងពិន្ទុ
              </button>
              <button
                onClick={() => setPrintMode('signature')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold ${printMode === 'signature' ? 'bg-[#053463] text-white' : 'text-slate-600'}`}
              >
                បញ្ជីហត្ថលេខាប្រឡង
              </button>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={handleExportExamCSV}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold"
              >
                <Download className="w-4 h-4" /> Excel
              </button>
              <ExportButtons
                filename={`RSR_Exam_${activeExam?.title || 'Results'}`}
              />
              <button
                onClick={handleSaveScores}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#053463] text-white text-xs font-bold"
              >
                <Save className="w-4 h-4" /> រក្សាទុកពិន្ទុ
              </button>
            </div>
          </div>

          <A4SheetFrame
            title={
              printMode === 'signature'
                ? `បញ្ជីវត្តមានប្រឡង — ${activeExam.title}`
                : `តារាងលទ្ធផលប្រឡង — ${activeExam.title}`
            }
            subtitle="A4 បញ្ឈរ"
            orientation="portrait"
            filename={`RSR_Exam_${activeExam?.title || 'Results'}`}
          >
          <div className="rsr-a4-page print-sheet bg-white mx-auto rounded-xl print:rounded-none border border-slate-200/90 print:border-0 shadow-[0_12px_36px_rgba(5,52,99,0.12)] print:shadow-none px-7 py-6 w-[210mm] max-w-full space-y-4">
            <div className="space-y-3">
              <SheetLetterhead
                settings={settings}
                titleKh={printMode === 'signature' ? 'បញ្ជីវត្តមាន និងហត្ថលេខាបេក្ខជនប្រឡង' : 'តារាងលទ្ធផលតេស្ត / ការប្រឡង'}
                subtitleEn={printMode === 'signature' ? 'Exam Attendance & Signature Sheet' : 'Examination Results Sheet'}
              />
              <div className="bg-[#fef3c7] border border-[#053463]/30 rounded-lg px-3.5 py-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs font-doc-body text-[#053463] font-bold">
                <span>ប្រឡង៖ <span className="text-[#c81e1e]">{activeExam.title}</span></span>
                <span>ថ្នាក់៖ <span className="text-[#c81e1e]">{activeExam.className}</span></span>
                <span>មុខវិជ្ជា៖ <span className="text-[#c81e1e]">{activeExam.subject}</span></span>
                <span>ថ្ងៃទី៖ <span className="text-[#c81e1e] font-tnr">{formatDisplayDate(activeExam.date)}</span></span>
              </div>
            </div>

            <table className="w-full border-collapse text-xs sm:text-sm font-battambang">
              <thead className="print-table-header bg-[#053463] text-[#FFDE59]">
                <tr>
                  <th className="border border-blue-900/60 py-2 px-2 w-12 text-center">Nº</th>
                  <th className="border border-blue-900/60 py-2 px-3 text-left">ឈ្មោះសិស្ស</th>
                  <th className="border border-blue-900/60 py-2 px-2 w-16 text-center">ភេទ</th>
                  {printMode === 'results' ? (
                    <>
                      <th className="border border-blue-900/60 py-2 px-2 w-28 text-center">ពិន្ទុ / {activeExam.maxScore}</th>
                      <th className="border border-blue-900/60 py-2 px-2 w-24 text-center">លទ្ធផល</th>
                    </>
                  ) : (
                    <>
                      <th className="border border-blue-900/60 py-2 px-3 w-36 text-center">ហត្ថលេខាចូល</th>
                      <th className="border border-blue-900/60 py-2 px-3 w-36 text-center">ផ្សេងៗ</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {(activeClass?.studentsList || []).map((st, idx) => {
                  const val = scoresDraft[st.id];
                  const hasVal = val !== '' && val !== undefined && val !== null;
                  const passed = hasVal && Number(val) >= activeExam.maxScore * 0.5;
                  return (
                    <tr key={st.id} className="even:bg-slate-50/50">
                      <td className="border border-slate-300 py-2 px-2 text-center font-bold text-[#053463]">{idx + 1}</td>
                      <td className="border border-slate-300 py-2 px-3 font-bold text-slate-900">{st.name}</td>
                      <td className="border border-slate-300 py-2 px-2 text-center">{st.gender}</td>
                      {printMode === 'results' ? (
                        <>
                          <td className="border border-slate-300 p-1.5 text-center">
                            <input
                              type="number"
                              min={0}
                              max={activeExam.maxScore}
                              value={val ?? ''}
                              onChange={e => setScoresDraft(p => ({ ...p, [st.id]: e.target.value }))}
                              className="print-hide w-20 text-center py-1 rounded-lg border border-slate-200 font-bold"
                            />
                            <span className="hidden print:inline font-bold">{hasVal ? val : '—'}</span>
                          </td>
                          <td className="border border-slate-300 py-2 px-2 text-center font-bold">
                            {hasVal ? (
                              <span className={passed ? 'text-emerald-700' : 'text-rose-600'}>
                                {passed ? 'ជាប់' : 'ធ្លាក់'}
                              </span>
                            ) : '—'}
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="border border-slate-300 h-9"></td>
                          <td className="border border-slate-300 h-9"></td>
                        </>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <SheetSignatures
              directorName={directorInfo.name}
              rightTitle="គ្រូអនុរក្ស / គ្រូបន្ទុកថ្នាក់"
              rightName={activeClass?.teacher || '...................' }
              hiddenOnScreen
            />

            <SheetFooter settings={settings} />
          </div>
          </A4SheetFrame>
        </div>
      )}
    </div>
  );
}
