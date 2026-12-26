import React, { useState, useMemo } from 'react';
import { BookOpenCheck, Plus, Trash2, Copy, Check, CheckCircle2, X, Calendar } from 'lucide-react';
import {
  getStoredHomework,
  addHomework,
  toggleHomeworkStudentDone,
  deleteHomework,
  getDefaultSubjectsForClass,
  getTodayISO,
  formatDisplayDate,
  toKhmerNum
} from '../../data/schoolData';

export default function HomeworkView({ user, classes, dataVersion }) {
  const [selectedClassId, setSelectedClassId] = useState(classes[0]?.id || 'all');
  const [dueFilter, setDueFilter] = useState('all'); // 'all' | 'active' | 'overdue'
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [activeHwId, setActiveHwId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [toast, setToast] = useState(null);
  const todayISO = getTodayISO();

  const [form, setForm] = useState({
    classId: classes[0]?.id || '',
    subject: '',
    title: '',
    description: '',
    dueDate: todayISO
  });

  const allHomework = useMemo(() => getStoredHomework(), [dataVersion]);
  const allowedIds = classes.map(c => c.id);
  const filteredHomework = allHomework.filter(hw => {
    if (!allowedIds.includes(hw.classId)) return false;
    if (selectedClassId !== 'all' && hw.classId !== selectedClassId) return false;
    if (dueFilter === 'overdue') return hw.dueDate && hw.dueDate < todayISO;
    if (dueFilter === 'active') return !hw.dueDate || hw.dueDate >= todayISO;
    return true;
  });

  const activeHw = filteredHomework.find(h => h.id === activeHwId) || null;
  const activeHwClass = activeHw ? classes.find(c => c.id === activeHw.classId) : null;

  const showToast = msg => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const handleAdd = e => {
    e.preventDefault();
    const cls = classes.find(c => c.id === form.classId) || classes[0];
    if (!cls || !form.title.trim()) return;
    addHomework({
      classId: cls.id,
      className: cls.name,
      subject: form.subject.trim() || 'ទូទៅ',
      title: form.title.trim(),
      description: form.description.trim(),
      dueDate: form.dueDate,
      createdBy: user?.name || ''
    });
    setForm({ classId: cls.id, subject: '', title: '', description: '', dueDate: getTodayISO() });
    setIsFormOpen(false);
    showToast('បានដាក់កិច្ចការផ្ទះថ្មីរួចរាល់!');
  };

  const handleCopyForTelegram = hw => {
    const text = `📚 កិច្ចការផ្ទះ — ថ្នាក់ ${hw.className}\n📖 មុខវិជ្ជា៖ ${hw.subject}\n📝 ចំណងជើង៖ ${hw.title}\n${hw.description ? `📄 លម្អិត៖ ${hw.description}\n` : ''}📅 ថ្ងៃប្រគល់៖ ${formatDisplayDate(hw.dueDate)}\n👨‍🏫 គ្រូបង្រៀន៖ ${hw.createdBy || ''}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedId(hw.id);
    showToast('បានចម្លងសារ! អាច Paste ផ្ញើចូល Telegram ក្រុមមាតាបិតាបានភ្លាម');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const subjectHints = classes[0] ? getDefaultSubjectsForClass(classes[0]) : [];

  return (
    <div className="space-y-4">
      {toast && (
        <div className="fixed top-20 right-4 z-50 bg-emerald-600 text-white px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-2 text-xs sm:text-sm font-bold animate-in slide-in-from-top-3 duration-150">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Toolbar */}
      <div className="plp-card p-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setSelectedClassId('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border shrink-0 ${
              selectedClassId === 'all' ? 'bg-[#053463] text-white border-[#053463]' : 'bg-white text-slate-700 border-[#e3e9f2]'
            }`}
          >
            ទាំងអស់
          </button>
          {classes.map(c => (
            <button
              key={c.id}
              onClick={() => setSelectedClassId(c.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border shrink-0 ${
                selectedClassId === c.id ? 'bg-[#053463] text-white border-[#053463]' : 'bg-white text-slate-700 border-[#e3e9f2]'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <select
            value={dueFilter}
            onChange={e => setDueFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-[#f8fafd] text-xs font-bold"
          >
            <option value="all">គ្រប់កាលកំណត់</option>
            <option value="active">កំពុងដំណើរការ</option>
            <option value="overdue">ហួសថ្ងៃកំណត់</option>
          </select>
          <button
            disabled={classes.length === 0}
            onClick={() => {
              setForm(f => ({ ...f, classId: selectedClassId !== 'all' ? selectedClassId : classes[0]?.id || '' }));
              setIsFormOpen(!isFormOpen);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#053463] hover:bg-[#0a4a8a] text-white text-xs font-bold disabled:opacity-40"
          >
            {isFormOpen ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{isFormOpen ? 'បិទ' : 'ដាក់កិច្ចការផ្ទះថ្មី'}</span>
          </button>
        </div>
      </div>

      {/* Add Homework Form */}
      {isFormOpen && (
        <form onSubmit={handleAdd} className="plp-card p-5 space-y-3 border-2 border-[#0a4a8a]/25">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">ថ្នាក់រៀន</label>
              <select
                value={form.classId}
                onChange={e => setForm({ ...form, classId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-[#f8fafd] font-bold"
              >
                {classes.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">មុខវិជ្ជា</label>
              <input
                type="text"
                list="hw-subjects"
                value={form.subject}
                onChange={e => setForm({ ...form, subject: e.target.value })}
                placeholder="ឧ. ភាសាខ្មែរ, គណិតវិទ្យា..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-[#f8fafd] font-bold"
              />
              <datalist id="hw-subjects">{subjectHints.map(s => <option key={s} value={s} />)}</datalist>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">ថ្ងៃប្រគល់កិច្ចការ</label>
              <input
                type="date"
                value={form.dueDate}
                onChange={e => setForm({ ...form, dueDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-[#f8fafd] font-bold"
              />
            </div>
          </div>

          <div className="text-xs space-y-2.5">
            <input
              type="text"
              required
              value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })}
              placeholder="ចំណងជើងកិច្ចការផ្ទះ (ឧ. លំហាត់ទំព័រ ២៤ លេខ ១ ដល់ ៥)..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#f8fafd] font-bold"
            />
            <textarea
              rows={2}
              value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })}
              placeholder="សេចក្តីណែនាំបន្ថែម..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-[#f8fafd] resize-none"
            />
          </div>

          <div className="flex justify-end">
            <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">
              រក្សាទុកកិច្ចការ
            </button>
          </div>
        </form>
      )}

      {/* Homework Cards */}
      {filteredHomework.length === 0 ? (
        <div className="plp-card p-10 text-center text-[#6b7280] space-y-2">
          <BookOpenCheck className="w-10 h-10 mx-auto text-slate-300" />
          <p className="text-sm font-bold text-[#053463]">មិនទាន់មានកិច្ចការផ្ទះនៅឡើយទេ</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredHomework.map(hw => {
            const cls = classes.find(c => c.id === hw.classId);
            const totalSt = cls?.studentsList?.length || 0;
            const doneCount = (hw.completedStudents || []).length;
            const pct = totalSt > 0 ? Math.round((doneCount / totalSt) * 100) : 0;
            const isOverdue = hw.dueDate && hw.dueDate < todayISO && (totalSt === 0 || doneCount < totalSt);
            const isDueToday = hw.dueDate && hw.dueDate === todayISO;
            return (
              <div key={hw.id} className="plp-card p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap mb-1">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#e6eef8] text-[#053463]">
                        {hw.className}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                        {hw.subject}
                      </span>
                      {isOverdue && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                          ហួសថ្ងៃកំណត់
                        </span>
                      )}
                      {isDueToday && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          ប្រគល់ថ្ងៃនេះ
                        </span>
                      )}
                    </div>
                    <h3 className="font-bold text-slate-900 text-sm">{hw.title}</h3>
                    {hw.description && <p className="text-xs text-[#6b7280] mt-1">{hw.description}</p>}
                  </div>
                  <button onClick={() => deleteHomework(hw.id)} className="text-slate-400 hover:text-rose-600 p-1">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-[#6b7280]">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" /> ប្រគល់៖ <strong>{formatDisplayDate(hw.dueDate)}</strong>
                    </span>
                    <span className="font-bold text-emerald-700">
                      បានធ្វើ {toKhmerNum(doneCount)}/{toKhmerNum(totalSt)} នាក់ ({toKhmerNum(pct)}%)
                    </span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-[#eef1f4]">
                  <button
                    onClick={() => setActiveHwId(hw.id)}
                    className="flex-1 py-1.5 rounded-xl bg-[#e6eef8] hover:bg-[#053463] hover:text-white text-[#053463] text-xs font-bold transition"
                  >
                    ពិនិត្យសិស្សធ្វើរួច
                  </button>
                  <button
                    onClick={() => handleCopyForTelegram(hw)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-bold"
                  >
                    {copiedId === hw.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>Telegram</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Checklist Modal for Homework Completion */}
      {activeHw && activeHwClass && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="fixed inset-0" onClick={() => setActiveHwId(null)} />
          <div className="relative bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl z-10 space-y-3 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2 gap-2">
              <h3 className="font-bold text-[#053463] text-sm truncate pr-2">{activeHw.title}</h3>
              <div className="flex items-center gap-1.5 shrink-0">
                {(activeHwClass.studentsList || []).length > 0 && (
                  <button
                    onClick={() => {
                      const doneSet = new Set(activeHw.completedStudents || []);
                      (activeHwClass.studentsList || []).forEach(st => {
                        if (!doneSet.has(st.id)) toggleHomeworkStudentDone(activeHw.id, st.id);
                      });
                    }}
                    className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[10px] font-bold"
                  >
                    រួចទាំងអស់
                  </button>
                )}
                <button onClick={() => setActiveHwId(null)} className="p-1 rounded-lg hover:bg-slate-100">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="overflow-y-auto divide-y divide-slate-100 flex-1">
              {(activeHwClass.studentsList || []).length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">មិនទាន់មានសិស្សក្នុងថ្នាក់នេះទេ</p>
              ) : (
                (activeHwClass.studentsList || []).map((st, idx) => {
                  const done = (activeHw.completedStudents || []).includes(st.id);
                  return (
                    <div key={st.id} className="py-2 flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-800 font-battambang">
                        {idx + 1}. {st.name}
                      </span>
                      <button
                        onClick={() => toggleHomeworkStudentDone(activeHw.id, st.id)}
                        className={`px-3 py-1 rounded-lg text-[11px] font-bold border ${
                          done ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        {done ? '✓ រួចរាល់' : 'មិនទាន់'}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
