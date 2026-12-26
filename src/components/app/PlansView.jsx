import React, { useState, useEffect, useMemo } from 'react';
import { BookOpen, CheckCircle2, Clock, Printer, Send, Users } from 'lucide-react';
import {
  getStoredPlans,
  saveClassPlan,
  saveStudentPlan,
  getTodayISO,
  formatDisplayDate,
  getDirectorInfo,
  toKhmerNum
} from '../../data/schoolData';

export default function PlansView({
  user,
  isDirector,
  classes,
  teachers,
  settings,
  dataVersion
}) {
  const [selectedClassId, setSelectedClassId] = useState(classes[0]?.id || null);
  const [tab, setTab] = useState('oneYear'); // 'oneYear' | 'threeMonth' | 'student'
  const [toast, setToast] = useState(null);

  const plans = useMemo(() => getStoredPlans(), [dataVersion]);
  const currentClass = classes.find(c => c.id === selectedClassId) || classes[0] || null;
  const students = currentClass?.studentsList || [];
  const directorInfo = getDirectorInfo(teachers);

  const [draft, setDraft] = useState({ title: '', content: '', period: 'វិច្ឆិកា–មករា' });

  const classPlanRec = currentClass ? plans.classPlans[currentClass.id]?.[tab] || {} : {};
  const studentPlansMap = currentClass ? plans.studentPlans[currentClass.id] || {} : {};

  useEffect(() => {
    if (tab === 'oneYear' || tab === 'threeMonth') {
      setDraft({
        title: classPlanRec.title || (tab === 'oneYear' ? `ផែនការបង្រៀន ១ឆ្នាំ (${settings.academicYear})` : 'ផែនការបង្រៀន ៣ខែ'),
        content: classPlanRec.content || '',
        period: classPlanRec.period || 'វិច្ឆិកា–មករា'
      });
    }
  }, [currentClass?.id, tab, dataVersion]);

  const showToast = msg => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const handleSaveClassPlan = (approve = false) => {
    if (!currentClass) return;
    saveClassPlan(currentClass.id, tab, {
      title: draft.title.trim(),
      content: draft.content.trim(),
      period: draft.period.trim(),
      status: approve ? 'approved' : 'submitted',
      submittedBy: user?.name || '',
      submittedDate: getTodayISO(),
      ...(approve ? { approvedBy: user?.name || directorInfo.name, approvedDate: getTodayISO() } : {})
    });
    showToast(approve ? 'បានអនុម័តផែនការបង្រៀនរួចរាល់!' : 'បានផ្ញើផែនការបង្រៀនជូនលោកនាយក!');
  };

  const handleToggleStudentPlan = (st, targetText) => {
    if (!currentClass) return;
    const prev = studentPlansMap[st.id] || {};
    const status = prev.status === 'done' ? 'todo' : 'done';
    saveStudentPlan(currentClass.id, st.id, {
      target: targetText ?? prev.target ?? 'ពង្រឹងការអាន និងគណិតវិទ្យា',
      status
    });
  };

  const completedStudentPlans = students.filter(s => studentPlansMap[s.id]?.status === 'done').length;

  if (!currentClass) {
    return (
      <div className="plp-card p-10 text-center space-y-2">
        <BookOpen className="w-10 h-10 mx-auto text-slate-300" />
        <p className="text-sm font-bold text-[#053463]">មិនទាន់មានថ្នាក់រៀនត្រូវបានចាត់តាំងទេ</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {toast && (
        <div className="print-hide fixed top-20 right-4 z-50 bg-emerald-600 text-white px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-2 text-xs sm:text-sm font-bold animate-in slide-in-from-top-3 duration-150">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Class Selector */}
      <div className="print-hide flex items-center gap-2 overflow-x-auto pb-1">
        {classes.map(c => (
          <button
            key={c.id}
            onClick={() => setSelectedClassId(c.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border shrink-0 transition ${
              c.id === currentClass?.id
                ? 'bg-[#053463] text-white border-[#053463]'
                : 'bg-white text-slate-700 border-[#e3e9f2]'
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>

      {/* Plan Tabs */}
      <div className="print-hide plp-card p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex bg-[#f4f7fb] p-1 rounded-xl flex-wrap">
          <button
            onClick={() => setTab('oneYear')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${tab === 'oneYear' ? 'bg-white text-[#053463] shadow-2xs' : 'text-slate-600'}`}
          >
            ផែនការ ១ឆ្នាំ
          </button>
          <button
            onClick={() => setTab('threeMonth')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${tab === 'threeMonth' ? 'bg-white text-[#053463] shadow-2xs' : 'text-slate-600'}`}
          >
            ផែនការ ៣ខែ
          </button>
          <button
            onClick={() => setTab('student')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${tab === 'student' ? 'bg-white text-[#053463] shadow-2xs' : 'text-slate-600'}`}
          >
            សិស្សម្នាក់ៗ ({toKhmerNum(completedStudentPlans)}/{toKhmerNum(students.length)})
          </button>
        </div>

        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#f4f7fb] hover:bg-[#e6eef8] text-[#053463] text-xs font-bold border border-[#e3e9f2]"
        >
          <Printer className="w-4 h-4" /> Print A4
        </button>
      </div>

      {/* 1-YEAR OR 3-MONTH PLAN */}
      {(tab === 'oneYear' || tab === 'threeMonth') && (
        <section className="print-sheet plp-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eef1f4] pb-3">
            <div>
              <h3 className="font-bold text-[#053463] text-base">
                {draft.title} — ថ្នាក់ {currentClass.name}
              </h3>
              <p className="text-xs text-[#6b7280]">
                {classPlanRec.approvedDate
                  ? `✓ អនុម័តដោយ ${classPlanRec.approvedBy} ថ្ងៃទី ${formatDisplayDate(classPlanRec.approvedDate)}`
                  : classPlanRec.submittedDate
                    ? `ផ្ញើដោយ ${classPlanRec.submittedBy} ថ្ងៃទី ${formatDisplayDate(classPlanRec.submittedDate)}`
                    : 'មិនទាន់បានផ្ញើផែនការ'}
              </p>
            </div>
            {classPlanRec.status === 'approved' ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="w-3 h-3" /> បានអនុម័ត
              </span>
            ) : classPlanRec.status === 'submitted' ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                <Clock className="w-3 h-3" /> រង់ចាំហត្ថលេខា
              </span>
            ) : (
              <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">មិនទាន់ធ្វើ</span>
            )}
          </div>

          {tab === 'threeMonth' && (
            <div className="max-w-xs">
              <label className="block text-xs font-bold text-slate-700 mb-1">ត្រីមាស / រយៈពេល</label>
              <select
                value={draft.period}
                onChange={e => setDraft({ ...draft, period: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-[#f8fafd] text-xs font-bold"
              >
                <option value="វិច្ឆិកា–មករា">វិច្ឆិកា – មករា</option>
                <option value="កុម្ភៈ–មេសា">កុម្ភៈ – មេសា</option>
                <option value="ឧសភា–កក្កដា">ឧសភា – កក្កដា</option>
                <option value="សីហា–តុលា">សីហា – តុលា</option>
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">ខ្លឹមសារផែនការ & គោលដៅបង្រៀន</label>
            <textarea
              rows={8}
              value={draft.content}
              onChange={e => setDraft({ ...draft, content: e.target.value })}
              placeholder="សរសេរផែនការបង្រៀន ជំពូក/មេរៀនសំខាន់ៗ វិធីសាស្ត្របង្រៀន និងសម្ភារៈឧបទេស..."
              className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-[#f8fafd] focus:bg-white focus:border-[#053463] focus:outline-none text-xs sm:text-sm leading-relaxed"
            />
          </div>

          <div className="print-hide flex flex-wrap justify-end gap-2">
            <button
              onClick={() => handleSaveClassPlan(false)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#053463] hover:bg-[#0a4a8a] text-white text-xs font-bold"
            >
              <Send className="w-3.5 h-3.5" />
              <span>ផ្ញើផែនការ</span>
            </button>
            {isDirector && (
              <button
                onClick={() => handleSaveClassPlan(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>អនុម័ត & ចុះហត្ថលេខា</span>
              </button>
            )}
          </div>
        </section>
      )}

      {/* INDIVIDUAL STUDENT SUPPORT PLANS */}
      {tab === 'student' && (
        <section className="plp-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eef1f4] pb-3">
            <div>
              <h3 className="font-bold text-[#053463] text-sm sm:text-base">
                ផែនការគាំទ្រសិស្សម្នាក់ៗ — ថ្នាក់ {currentClass.name}
              </h3>
              <p className="text-xs text-[#6b7280]">
                បានបញ្ចប់ <strong>{toKhmerNum(completedStudentPlans)}</strong> / {toKhmerNum(students.length)} សិស្ស
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              {students.length > 0 && completedStudentPlans < students.length && (
                <button
                  type="button"
                  onClick={() => {
                    students.forEach(st => {
                      const rec = studentPlansMap[st.id] || {};
                      if (rec.status !== 'done') {
                        saveStudentPlan(currentClass.id, st.id, { target: rec.target || '', status: 'done' });
                      }
                    });
                    showToast('បានសម្គាល់ផែនការសិស្សទាំងអស់រួចរាល់!');
                  }}
                  className="print-hide px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-bold shrink-0"
                >
                  រួចទាំងអស់
                </button>
              )}
              <div className="w-28 sm:w-32 h-2.5 bg-[#e8edf5] rounded-full overflow-hidden shrink-0">
                <div
                  className="h-full bg-emerald-600 rounded-full transition-all"
                  style={{ width: `${students.length > 0 ? Math.round((completedStudentPlans / students.length) * 100) : 0}%` }}
                />
              </div>
            </div>
          </div>

          {students.length === 0 ? (
            <div className="py-10 text-center text-[#6b7280]">
              <Users className="w-10 h-10 mx-auto text-slate-300 mb-2" />
              <p className="text-xs font-bold">ថ្នាក់នេះមិនទាន់មានសិស្សនៅឡើយទេ</p>
            </div>
          ) : (
            <div className="divide-y divide-[#eef1f4]">
              {students.map((st, idx) => {
                const rec = studentPlansMap[st.id] || {};
                const isDone = rec.status === 'done';
                return (
                  <div key={st.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <span className="w-7 h-7 rounded-lg bg-[#e6eef8] text-[#053463] font-bold text-xs flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-sm text-slate-900 font-battambang">{st.name}</p>
                        <input
                          type="text"
                          defaultValue={rec.target || ''}
                          onBlur={e =>
                            saveStudentPlan(currentClass.id, st.id, {
                              target: e.target.value.trim(),
                              status: rec.status || 'todo'
                            })
                          }
                          placeholder="គោលដៅពង្រឹង (ឧ. ការអាន ការសរសេរ គណិតវិទ្យា)..."
                          className="w-full max-w-md mt-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-[#f8fafd] text-xs focus:bg-white focus:outline-none focus:border-[#053463]"
                        />
                      </div>
                    </div>
                    <button
                      onClick={() => handleToggleStudentPlan(st, rec.target)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border shrink-0 transition ${
                        isDone
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-[#e6eef8]'
                      }`}
                    >
                      {isDone ? '✓ បានរៀបចំ' : 'សម្គាល់រួចរាល់'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
