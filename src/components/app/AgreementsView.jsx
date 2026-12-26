import React, { useState, useMemo } from 'react';
import {
  FileSignature,
  CheckCircle2,
  Clock,
  Users,
  Printer,
  Send,
  ShieldCheck
} from 'lucide-react';
import {
  getStoredAgreements,
  saveTeacherDirectorAgreement,
  saveParentAgreement,
  getTodayISO,
  formatDisplayDate,
  getDirectorInfo,
  toKhmerNum
} from '../../data/schoolData';

export default function AgreementsView({
  user,
  isDirector,
  classes,
  teachers,
  settings,
  dataVersion
}) {
  const [tab, setTab] = useState('director'); // 'director' | 'parent'
  const [selectedClassId, setSelectedClassId] = useState(classes[0]?.id || null);
  const [goalsDraft, setGoalsDraft] = useState('');
  const [toast, setToast] = useState(null);

  const agreements = useMemo(() => getStoredAgreements(), [dataVersion]);
  const directorInfo = getDirectorInfo(teachers);
  const currentClass = classes.find(c => c.id === selectedClassId) || classes[0] || null;
  const students = currentClass?.studentsList || [];

  const myAgreement = agreements.teacherDirector[user?.id] || {
    status: 'draft',
    goals: ''
  };

  const showToast = msg => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const handleSubmitMyAgreement = e => {
    e.preventDefault();
    saveTeacherDirectorAgreement(user.id, {
      status: isDirector ? 'approved' : 'submitted',
      goals: goalsDraft.trim() || myAgreement.goals || 'ប្តេជ្ញាបង្រៀនឱ្យបានទៀងទាត់ និងតាមដានការសិក្សារបស់សិស្សឱ្យអស់ពីសមត្ថភាព។',
      teacherName: user?.name,
      signedDate: getTodayISO(),
      ...(isDirector ? { approvedBy: user?.name, approvedDate: getTodayISO() } : {})
    });
    showToast(isDirector ? 'បានចុះហត្ថលេខារួចរាល់!' : 'បានផ្ញើកិច្ចព្រមព្រៀងជូនលោកនាយករួចរាល់!');
  };

  const handleDirectorApprove = teacher => {
    const existing = agreements.teacherDirector[teacher.id] || {};
    saveTeacherDirectorAgreement(teacher.id, {
      ...existing,
      status: 'approved',
      teacherName: teacher.name,
      approvedBy: user?.name || directorInfo.name,
      approvedDate: getTodayISO()
    });
    showToast(`បានអនុម័ត និងចុះហត្ថលេខាលើកិច្ចព្រមព្រៀងរបស់ «${teacher.name}»!`);
  };

  const handleToggleParentSigned = st => {
    if (!currentClass) return;
    const prev = agreements.teacherParent[currentClass.id]?.[st.id] || {};
    const nextSigned = !prev.signed;
    saveParentAgreement(currentClass.id, st.id, {
      signed: nextSigned,
      signedDate: nextSigned ? getTodayISO() : '',
      parentName: prev.parentName || ''
    });
  };

  const parentMap = currentClass ? agreements.teacherParent[currentClass.id] || {} : {};
  const parentSignedCount = students.filter(s => parentMap[s.id]?.signed).length;

  return (
    <div className="space-y-4">
      {toast && (
        <div className="print-hide fixed top-20 right-4 z-50 bg-emerald-600 text-white px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-2 text-xs sm:text-sm font-bold animate-in slide-in-from-top-3 duration-150">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="print-hide plp-card p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex bg-[#f4f7fb] p-1 rounded-xl">
          <button
            onClick={() => setTab('director')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition ${
              tab === 'director' ? 'bg-white text-[#053463] shadow-2xs' : 'text-slate-600'
            }`}
          >
            គ្រូ និងនាយក
          </button>
          <button
            onClick={() => setTab('parent')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition ${
              tab === 'parent' ? 'bg-white text-[#053463] shadow-2xs' : 'text-slate-600'
            }`}
          >
            គ្រូ និងមាតាបិតា ({toKhmerNum(parentSignedCount)}/{toKhmerNum(students.length)})
          </button>
        </div>

        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#f4f7fb] hover:bg-[#e6eef8] text-[#053463] text-xs font-bold border border-[#e3e9f2]"
        >
          <Printer className="w-4 h-4" />
          <span>Print A4</span>
        </button>
      </div>

      {/* TAB 1: TEACHER <-> DIRECTOR AGREEMENT */}
      {tab === 'director' && (
        <div className="space-y-4">
          {/* Current User Agreement Card */}
          <section className="plp-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eef1f4] pb-3">
              <div>
                <h3 className="font-bold text-[#053463] text-sm sm:text-base flex items-center gap-2">
                  <FileSignature className="w-5 h-5 text-[#0a4a8a]" />
                  <span>កិច្ចព្រមព្រៀងបំពេញការងារប្រចាំឆ្នាំ {settings.academicYear}</span>
                </h3>
                <p className="text-xs text-[#6b7280] mt-0.5">
                  រវាង <strong>{user?.name}</strong> និង <strong>លោកនាយក {directorInfo.name}</strong>
                </p>
              </div>
              <StatusBadge status={myAgreement.status} />
            </div>

            <form onSubmit={handleSubmitMyAgreement} className="space-y-3">
              <label className="block text-xs font-bold text-slate-700">
                គោលដៅ និងការប្តេជ្ញាចិត្តក្នុងការបង្រៀនប្រចាំឆ្នាំសិក្សា
              </label>
              <textarea
                rows={4}
                value={goalsDraft !== '' ? goalsDraft : myAgreement.goals || ''}
                onChange={e => setGoalsDraft(e.target.value)}
                placeholder="ឧ. ១. មកបង្រៀនទៀងទាត់ និងរៀបចំកិច្ចតែងការបង្រៀនឱ្យបានគ្រប់ម៉ោង&#10;២. តាមដានវត្តមាន និងពិន្ទុសិស្សជារៀងរាល់ខែ&#10;៣. ទំនាក់ទំនងជាមួយមាតាបិតាសិស្សយ៉ាងជិតស្និទ្ធ..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#f8fafd] focus:bg-white focus:border-[#053463] focus:outline-none text-xs sm:text-sm leading-relaxed"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#6b7280]">
                  {myAgreement.approvedDate
                    ? `✓ អនុម័តដោយ ${myAgreement.approvedBy} ថ្ងៃទី ${formatDisplayDate(myAgreement.approvedDate)}`
                    : myAgreement.signedDate
                      ? `បានផ្ញើថ្ងៃទី ${formatDisplayDate(myAgreement.signedDate)}`
                      : 'មិនទាន់បានផ្ញើ'}
                </span>
                <button
                  type="submit"
                  className="print-hide inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#053463] hover:bg-[#0a4a8a] text-white font-bold shadow-xs"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isDirector ? 'រក្សាទុក & ចុះហត្ថលេខា' : 'ផ្ញើជូនលោកនាយកអនុម័ត'}</span>
                </button>
              </div>
            </form>
          </section>

          {/* Director Review Table of ALL Teachers */}
          {isDirector && (
            <section className="plp-card overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#eef1f4] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#053463]" />
                <h3 className="font-bold text-[#053463] text-sm">ត្រួតពិនិត្យ & អនុម័តកិច្ចព្រមព្រៀងគ្រូទាំងអស់</h3>
              </div>
              <div className="divide-y divide-[#eef1f4]">
                {teachers.filter(t => !t.isDirector).map(t => {
                  const rec = agreements.teacherDirector[t.id] || { status: 'draft' };
                  return (
                    <div key={t.id} className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-sm text-slate-900">{t.name}</p>
                        <p className="text-[11px] text-[#6b7280] line-clamp-1">
                          {rec.goals || 'មិនទាន់បានបំពេញកិច្ចព្រមព្រៀង'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <StatusBadge status={rec.status} />
                        {rec.status !== 'approved' && (
                          <button
                            onClick={() => handleDirectorApprove(t)}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                          >
                            អនុម័ត & ចុះហត្ថលេខា
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB 2: TEACHER <-> PARENT AGREEMENT */}
      {tab === 'parent' && (
        <div className="space-y-4">
          {classes.length > 0 && (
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
                  {c.name} ({toKhmerNum(c.studentsList?.length || 0)})
                </button>
              ))}
            </div>
          )}

          <section className="plp-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eef1f4] pb-3">
              <div>
                <h3 className="font-bold text-[#053463] text-sm sm:text-base">
                  កិច្ចព្រមព្រៀង គ្រូ និងមាតាបិតា — ថ្នាក់ {currentClass?.name || ''}
                </h3>
                <p className="text-xs text-[#6b7280]">
                  បានចុះហត្ថលេខា <strong>{toKhmerNum(parentSignedCount)}</strong> / {toKhmerNum(students.length)} នាក់
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                {students.length > 0 && parentSignedCount < students.length && (
                  <button
                    type="button"
                    onClick={() => {
                      const today = getTodayISO();
                      students.forEach(st => {
                        const prev = parentMap[st.id] || {};
                        if (!prev.signed) {
                          saveParentAgreement(currentClass.id, st.id, {
                            signed: true,
                            signedDate: today,
                            parentName: prev.parentName || ''
                          });
                        }
                      });
                      showToast('បានសម្គាល់មាតាបិតាទាំងអស់ចុះហត្ថលេខារួចរាល់!');
                    }}
                    className="print-hide px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-bold shrink-0"
                  >
                    សម្គាល់ទាំងអស់
                  </button>
                )}
                <div className="w-28 sm:w-32 h-2.5 bg-[#e8edf5] rounded-full overflow-hidden shrink-0">
                  <div
                    className="h-full bg-emerald-600 rounded-full transition-all"
                    style={{ width: `${students.length > 0 ? Math.round((parentSignedCount / students.length) * 100) : 0}%` }}
                  />
                </div>
              </div>
            </div>

            {students.length === 0 ? (
              <div className="py-10 text-center text-[#6b7280] space-y-2">
                <Users className="w-10 h-10 mx-auto text-slate-300" />
                <p className="text-xs font-bold">ថ្នាក់នេះមិនទាន់មានសិស្សនៅឡើយទេ</p>
              </div>
            ) : (
              <div className="divide-y divide-[#eef1f4]">
                {students.map((st, idx) => {
                  const rec = parentMap[st.id] || {};
                  return (
                    <div key={st.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-7 h-7 rounded-lg bg-[#e6eef8] text-[#053463] font-bold text-xs flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="font-bold text-sm text-slate-900 truncate font-battambang">{st.name}</p>
                          <p className="text-[11px] text-[#6b7280]">
                            {rec.signed ? `✓ បានចុះហត្ថលេខា ${formatDisplayDate(rec.signedDate)}` : 'មិនទាន់ចុះហត្ថលេខា'}
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => handleToggleParentSigned(st)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition shrink-0 ${
                          rec.signed
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-[#e6eef8]'
                        }`}
                      >
                        {rec.signed ? '✓ រួចរាល់' : 'សម្គាល់បានចុះ'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }) {
  if (status === 'approved') {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
        <CheckCircle2 className="w-3 h-3" /> បានអនុម័ត
      </span>
    );
  }
  if (status === 'submitted') {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
        <Clock className="w-3 h-3" /> រង់ចាំហត្ថលេខា
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
      មិនទាន់ធ្វើ
    </span>
  );
}
