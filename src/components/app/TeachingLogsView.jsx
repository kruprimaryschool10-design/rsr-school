import React, { useState, useMemo, useRef } from 'react';
import {
  Plus,
  Send,
  Copy,
  CheckCircle2,
  Clock,
  Trash2,
  PenLine,
  Calendar,
  Search,
  Download,
  Printer,
  ShieldCheck,
  AlertCircle,
  ImagePlus,
  X,
  BookOpenText,
  Users,
  CheckCheck
} from 'lucide-react';
import {
  getTodayISO,
  formatDisplayDate,
  formatKhmerYearMonth,
  getStoredTeachingLogs,
  addTeachingLog,
  updateTeachingLog,
  reviewTeachingLog,
  deleteTeachingLog,
  getDirectorInfo,
  downloadCSV,
  toKhmerNum
} from '../../data/schoolData';
import ExportButtons from './ExportButtons';
import SheetLetterhead from './SheetLetterhead';

const TIME_PRESETS = [
  { start: '07:30', end: '10:30', label: '7:30-10:30' },
  { start: '07:00', end: '11:00', label: '7:00-11:00' },
  { start: '13:00', end: '15:00', label: '1:00-3:00' },
  { start: '15:00', end: '17:00', label: '3:00-5:00' },
  { start: '17:00', end: '18:00', label: '5:00-6:00' }
];

const DOMAIN_CHIPS = [
  '-ចិត្ត : ',
  '-សិក្សា : ',
  '-បុរេ : ',
  '-វិទ្យា : ',
  '-ភាសា : ',
  '-ភាសាខ្មែរ : ',
  '-គណិត : ',
  '-អង់គ្លេស : ',
  'Copy ( )',
  'Monthly Exam'
];

function compressLessonPhoto(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = ev => {
      const img = new Image();
      img.onload = () => {
        const maxW = 900;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = () => reject(new Error('មិនអាចអានរូបភាពបានទេ'));
      img.src = String(ev.target.result);
    };
    reader.onerror = () => reject(new Error('មិនអាចផ្ទុករូបភាពបានទេ'));
    reader.readAsDataURL(file);
  });
}

function formatDateRangeShort(dateISO, endDateISO) {
  const f = d => {
    if (!d) return '';
    const [y, m, day] = d.split('-');
    return `${day}/${m}/${String(y).slice(2)}`;
  };
  return endDateISO && endDateISO > dateISO ? `${f(dateISO)} – ${f(endDateISO)}` : f(dateISO);
}

function formatLogForTelegram(log) {
  const header = [
    log.teacherName || '',
    log.className ? `ថ្នាក់៖ ${log.className}` : '',
    `Date: ${formatDateRangeShort(log.dateISO, log.endDateISO)}`
  ]
    .filter(Boolean)
    .join('\n');
  const body = (log.slots || [])
    .map(s => `Time ${s.start}-${s.end}\n${s.content}`)
    .join('\n\n');
  return `${header}\n${body}`.trim();
}

export default function TeachingLogsView({
  user,
  isDirector,
  classes = [],
  teachers = [],
  settings = {},
  dataVersion
}) {
  const directorInfo = getDirectorInfo(teachers);
  const todayISO = getTodayISO();
  const fileRef = useRef(null);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [classId, setClassId] = useState(() => classes[0]?.id || '');
  const [dateISO, setDateISO] = useState(todayISO);
  const [useRange, setUseRange] = useState(false);
  const [endDateISO, setEndDateISO] = useState(todayISO);
  const [slots, setSlots] = useState([{ start: '07:30', end: '10:30', content: '' }]);
  const [photos, setPhotos] = useState([]);

  // Filters
  const [search, setSearch] = useState('');
  const [filterMonth, setFilterMonth] = useState(() => todayISO.slice(0, 7));
  const [filterClassId, setFilterClassId] = useState('all');
  const [filterTeacherId, setFilterTeacherId] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all'); // 'all' | 'pending' | 'approved' | 'rejected'
  const [reviewNotes, setReviewNotes] = useState({});
  const [previewPhoto, setPreviewPhoto] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (msg, tone = 'success') => {
    setToast({ msg, tone });
    setTimeout(() => setToast(null), 2600);
  };

  const allLogs = useMemo(() => getStoredTeachingLogs(), [dataVersion]);

  // Teachers see only their own logs (or classes they teach); Director sees ALL
  const scopedLogs = useMemo(() => {
    if (isDirector) return allLogs;
    return allLogs.filter(
      l => l.teacherId === user?.id || (user?.name && l.teacherName === user.name)
    );
  }, [allLogs, isDirector, user?.id, user?.name]);

  const monthLogs = useMemo(
    () => scopedLogs.filter(l => !filterMonth || String(l.dateISO || '').startsWith(filterMonth)),
    [scopedLogs, filterMonth]
  );

  const stats = useMemo(() => {
    const today = scopedLogs.filter(l => l.dateISO <= todayISO && (l.endDateISO ? l.endDateISO >= todayISO : l.dateISO === todayISO)).length;
    const pending = monthLogs.filter(l => l.review?.status !== 'approved' && l.review?.status !== 'rejected').length;
    const approved = monthLogs.filter(l => l.review?.status === 'approved').length;
    return { today, month: monthLogs.length, pending, approved };
  }, [scopedLogs, monthLogs, todayISO]);

  // Director quick teacher submission status for today
  const teacherStatusToday = useMemo(() => {
    if (!isDirector) return [];
    return teachers.map(t => {
      const submitted = allLogs.some(
        l =>
          (l.teacherId === t.id || l.teacherName === t.name) &&
          l.dateISO <= todayISO &&
          (l.endDateISO ? l.endDateISO >= todayISO : l.dateISO === todayISO)
      );
      return { teacher: t, submitted };
    });
  }, [isDirector, teachers, allLogs, todayISO]);

  const visibleLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return monthLogs.filter(l => {
      if (filterClassId !== 'all' && l.classId !== filterClassId) return false;
      if (isDirector && filterTeacherId !== 'all' && l.teacherId !== filterTeacherId) return false;
      const st = l.review?.status || 'pending';
      if (filterStatus === 'pending' && st !== 'pending') return false;
      if (filterStatus === 'approved' && st !== 'approved') return false;
      if (filterStatus === 'rejected' && st !== 'rejected') return false;
      if (!q) return true;
      const slotText = (l.slots || []).map(s => s.content).join(' ').toLowerCase();
      return (
        String(l.teacherName || '').toLowerCase().includes(q) ||
        String(l.className || '').toLowerCase().includes(q) ||
        slotText.includes(q)
      );
    });
  }, [monthLogs, filterClassId, filterTeacherId, filterStatus, search, isDirector]);

  const resetForm = () => {
    setEditingId(null);
    setClassId(classes[0]?.id || '');
    setDateISO(todayISO);
    setUseRange(false);
    setEndDateISO(todayISO);
    setSlots([{ start: '07:30', end: '10:30', content: '' }]);
    setPhotos([]);
  };

  const handleOpenNew = () => {
    resetForm();
    setIsFormOpen(true);
  };

  const handleDuplicateLast = () => {
    const last = scopedLogs[0];
    if (!last) {
      showToast('មិនទាន់មានរបាយការណ៍មុនសម្រាប់ចម្លងទេ', 'error');
      return;
    }
    setClassId(last.classId || classes[0]?.id || '');
    setDateISO(todayISO);
    setUseRange(false);
    setSlots(
      (last.slots || []).length > 0
        ? last.slots.map(s => ({ start: s.start, end: s.end, content: s.content }))
        : [{ start: '07:30', end: '10:30', content: '' }]
    );
    showToast('បានចម្លងទម្រង់ពីរបាយការណ៍ចុងក្រោយ!');
  };

  const handleEdit = log => {
    setEditingId(log.id);
    setClassId(log.classId || '');
    setDateISO(log.dateISO || todayISO);
    setUseRange(Boolean(log.endDateISO));
    setEndDateISO(log.endDateISO || log.dateISO || todayISO);
    setSlots((log.slots || []).length > 0 ? log.slots.map(s => ({ ...s })) : [{ start: '07:30', end: '10:30', content: '' }]);
    setPhotos(Array.isArray(log.photos) ? [...log.photos] : []);
    setIsFormOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleInsertChip = (slotIdx, text) => {
    setSlots(prev =>
      prev.map((s, idx) => {
        if (idx !== slotIdx) return s;
        const prefix = s.content && !s.content.endsWith('\n') ? '\n' : '';
        return { ...s, content: `${s.content}${prefix}${text}` };
      })
    );
  };

  const handleAddSlot = () => {
    const lastEnd = slots[slots.length - 1]?.end || '10:30';
    const nextStart = lastEnd === '10:30' || lastEnd === '11:00' ? '13:00' : lastEnd === '15:00' ? '15:00' : lastEnd;
    const nextEnd = nextStart === '13:00' ? '15:00' : nextStart === '15:00' ? '17:00' : '18:00';
    setSlots(prev => [...prev, { start: nextStart, end: nextEnd, content: '' }]);
  };

  const handlePhotoUpload = async e => {
    const files = Array.from(e.target.files || []).slice(0, 3 - photos.length);
    if (files.length === 0) return;
    try {
      const converted = await Promise.all(files.map(compressLessonPhoto));
      setPhotos(prev => [...prev, ...converted].slice(0, 3));
    } catch (err) {
      showToast(err?.message || 'មិនអាចបញ្ចូលរូបភាពបានទេ', 'error');
    }
    e.target.value = '';
  };

  const handleSubmit = e => {
    e.preventDefault();
    const cleaned = slots
      .map(s => ({ start: s.start || '07:30', end: s.end || '10:30', content: String(s.content || '').trim() }))
      .filter(s => s.content.length > 0);
    if (cleaned.length === 0) {
      showToast('សូមបញ្ចូលខ្លឹមសារមេរៀនយ៉ាងហោចណាស់ ១ វគ្គម៉ោង!', 'error');
      return;
    }
    const clsObj = classes.find(c => c.id === classId);
    const payload = {
      classId: clsObj?.id || classId || '',
      className: clsObj?.name || 'ថ្នាក់ទូទៅ',
      dateISO,
      endDateISO: useRange && endDateISO > dateISO ? endDateISO : '',
      slots: cleaned,
      photos
    };
    try {
      if (editingId) {
        updateTeachingLog(editingId, payload);
        showToast('បានកែប្រែខ្លឹមសារមេរៀនរួចរាល់!');
      } else {
        addTeachingLog({
          ...payload,
          teacherId: user?.id || '',
          teacherName: user?.name || 'គ្រូបង្រៀន',
          teacherPhoto: user?.photo || null
        });
        showToast('បានផ្ញើខ្លឹមសារមេរៀនជូនលោកនាយករួចរាល់!');
      }
      resetForm();
      setIsFormOpen(false);
    } catch {
      showToast('ទំហំទិន្នន័យលើសកំណត់ — សូមដករូបភាពចេញខ្លះ', 'error');
    }
  };

  const handleCopyTelegram = async log => {
    const text = formatLogForTelegram(log);
    try {
      await navigator.clipboard.writeText(text);
      showToast('បានចម្លងខ្លឹមសារសម្រាប់ Telegram!');
    } catch {
      showToast('មិនអាចចម្លងស្វ័យប្រវត្តិបានទេ', 'error');
    }
  };

  const handleExportCSV = () => {
    const headers = ['Date', 'End Date', 'Teacher', 'Class', 'Time Slots & Content', 'Status', 'Director Note'];
    const rows = visibleLogs.map(l => [
      l.dateISO,
      l.endDateISO || '',
      l.teacherName || '',
      l.className || '',
      (l.slots || []).map(s => `[${s.start}-${s.end}] ${s.content.replace(/\n/g, ' | ')}`).join(' ;; '),
      l.review?.status === 'approved' ? 'បានពិនិត្យ' : l.review?.status === 'rejected' ? 'សុំកែ' : 'រង់ចាំ',
      l.review?.note || ''
    ]);
    downloadCSV(`RSR_TeachingLogs_${filterMonth || 'all'}.csv`, headers, rows);
    showToast('បានទាញយករបាយការណ៍ខ្លឹមសារមេរៀន Excel/CSV!');
  };

  return (
    <div className="space-y-4">
      {toast && (
        <div
          className={`print-hide fixed top-20 right-4 z-50 text-white px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-2 text-xs sm:text-sm font-bold animate-in slide-in-from-top-3 duration-150 ${
            toast.tone === 'error' ? 'bg-rose-600' : 'bg-emerald-600'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Header */}
      <div className="print-hide flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-[#053463] flex items-center gap-2">
            <BookOpenText className="w-5 h-5 text-[#e85700]" />
            <span>ខ្លឹមសារមេរៀនប្រចាំថ្ងៃ</span>
          </h2>
          <p className="text-xs text-slate-500">
            {isDirector
              ? 'ពិនិត្យ និងតាមដានខ្លឹមសារមេរៀនដែលគ្រូបានបង្រៀនប្រចាំថ្ងៃ (ជំនួសក្រុម Telegram)'
              : 'កត់ត្រា និងផ្ញើខ្លឹមសារមេរៀនដែលបានបង្រៀនប្រចាំថ្ងៃជូនលោកនាយក'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {visibleLogs.length > 0 && (
            <>
              <button
                type="button"
                onClick={handleExportCSV}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold"
              >
                <Download className="w-4 h-4" /> Excel
              </button>
              <ExportButtons
                filename={`RSR_TeachingLogs_${filterMonth || 'all'}`}
                target="main.print-main"
                onDone={showToast}
                onError={m => showToast(m, 'error')}
              />
            </>
          )}
          <button
            type="button"
            onClick={() => (isFormOpen ? setIsFormOpen(false) : handleOpenNew())}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#053463] hover:bg-[#0a4a8a] text-white text-xs sm:text-sm font-bold shadow-xs"
          >
            {isFormOpen ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{isFormOpen ? 'បិទទម្រង់' : 'ផ្ញើខ្លឹមសារមេរៀន'}</span>
          </button>
        </div>
      </div>

      {/* 4 Live KPI Cards */}
      <div className="print-hide grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <KpiCard label="ថ្ងៃនេះ" count={stats.today} tone="sky" />
        <KpiCard label="សរុបខែនេះ" count={stats.month} tone="indigo" />
        <KpiCard label="រង់ចាំពិនិត្យ" count={stats.pending} tone="amber" />
        <KpiCard label="បានពិនិត្យ & ឯកភាព" count={stats.approved} tone="emerald" />
      </div>

      {/* Director Quick Teacher Submission Strip for Today */}
      {isDirector && teacherStatusToday.length > 0 && (
        <div className="print-hide bg-white rounded-2xl border border-[#e3e9f2] p-3.5 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[#053463] flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#0a4a8a]" />
              <span>ស្ថានភាពផ្ញើខ្លឹមសារមេរៀនថ្ងៃនេះ ({formatDisplayDate(todayISO)})</span>
            </span>
            <span className="font-bold text-slate-500">
              {toKhmerNum(teacherStatusToday.filter(t => t.submitted).length)}/{toKhmerNum(teacherStatusToday.length)} នាក់
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {teacherStatusToday.map(({ teacher, submitted }) => (
              <button
                key={teacher.id}
                type="button"
                onClick={() => setFilterTeacherId(prev => (prev === teacher.id ? 'all' : teacher.id))}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-bold transition ${
                  submitted
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-slate-50 border-slate-200 text-slate-500'
                } ${filterTeacherId === teacher.id ? 'ring-2 ring-[#053463]' : ''}`}
              >
                <span>{submitted ? '✓' : '—'}</span>
                <span>{teacher.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Add / Edit Teaching Log Form */}
      {isFormOpen && (
        <form onSubmit={handleSubmit} className="print-hide bg-white rounded-2xl border-2 border-[#053463]/20 shadow-md overflow-hidden">
          <div className="px-5 py-3.5 bg-gradient-to-r from-[#053463] to-[#0a4a8a] text-white flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-sm">
              {editingId ? 'កែប្រែខ្លឹមសារមេរៀន' : 'ផ្ញើខ្លឹមសារមេរៀនប្រចាំថ្ងៃជូនលោកនាយក'}
            </h3>
            {!editingId && scopedLogs.length > 0 && (
              <button
                type="button"
                onClick={handleDuplicateLast}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>ចម្លងពីលើកមុន</span>
              </button>
            )}
          </div>

          <div className="p-4 sm:p-5 space-y-4">
            {/* Class + Date / Date Range */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">ថ្នាក់រៀន *</label>
                <select
                  value={classId}
                  onChange={e => setClassId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#053463] text-xs sm:text-sm font-bold text-[#053463]"
                >
                  {classes.length === 0 && <option value="">ថ្នាក់ទូទៅ</option>}
                  {classes.map(cls => (
                    <option key={cls.id} value={cls.id}>{cls.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-bold text-slate-600">កាលបរិច្ឆេទ *</label>
                  <label className="inline-flex items-center gap-1 text-[10px] font-bold text-[#0a4a8a] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={useRange}
                      onChange={e => setUseRange(e.target.checked)}
                      className="accent-[#053463]"
                    />
                    <span>ច្រើនថ្ងៃ</span>
                  </label>
                </div>
                <input
                  type="date"
                  required
                  value={dateISO}
                  onChange={e => {
                    setDateISO(e.target.value);
                    if (!endDateISO || endDateISO < e.target.value) setEndDateISO(e.target.value);
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm font-bold"
                />
              </div>
              {useRange && (
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">ដល់ថ្ងៃទី</label>
                  <input
                    type="date"
                    min={dateISO}
                    value={endDateISO}
                    onChange={e => setEndDateISO(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm font-bold"
                  />
                </div>
              )}
            </div>

            {/* Dynamic Time Slots */}
            <div className="space-y-3">
              {slots.map((slot, idx) => (
                <div key={idx} className="rounded-2xl border border-[#dce4ef] bg-[#f8fafd] p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#053463]">
                        <Clock className="w-3.5 h-3.5" /> ម៉ោងទី {toKhmerNum(idx + 1)}
                      </span>
                      <input
                        type="time"
                        value={slot.start}
                        onChange={e => setSlots(p => p.map((s, i) => (i === idx ? { ...s, start: e.target.value } : s)))}
                        className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs font-sans font-bold"
                      />
                      <span className="text-slate-400 text-xs">–</span>
                      <input
                        type="time"
                        value={slot.end}
                        onChange={e => setSlots(p => p.map((s, i) => (i === idx ? { ...s, end: e.target.value } : s)))}
                        className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs font-sans font-bold"
                      />
                      <div className="hidden md:flex items-center gap-1">
                        {TIME_PRESETS.map(tp => (
                          <button
                            key={tp.label}
                            type="button"
                            onClick={() => setSlots(p => p.map((s, i) => (i === idx ? { ...s, start: tp.start, end: tp.end } : s)))}
                            className="px-2 py-0.5 rounded-md bg-white hover:bg-blue-50 border border-slate-200 text-[10px] font-sans font-semibold text-slate-600"
                          >
                            {tp.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    {slots.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setSlots(p => p.filter((_, i) => i !== idx))}
                        className="p-1 rounded-lg text-rose-500 hover:bg-rose-50"
                        title="លុបម៉ោងនេះ"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Quick Subject/Domain Chips */}
                  <div className="flex flex-wrap gap-1.5">
                    {DOMAIN_CHIPS.map(chip => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => handleInsertChip(idx, chip)}
                        className="px-2 py-0.5 rounded-lg bg-white hover:bg-[#e6eef8] border border-slate-200 text-[11px] font-semibold text-[#053463] transition"
                      >
                        + {chip.trim()}
                      </button>
                    ))}
                  </div>

                  <textarea
                    rows={4}
                    required={idx === 0}
                    value={slot.content}
                    onChange={e => setSlots(p => p.map((s, i) => (i === idx ? { ...s, content: e.target.value } : s)))}
                    placeholder={`សរសេរខ្លឹមសារមេរៀន...\nឧទាហរណ៍៖\n-ចិត្ត : ចលនាទន្លង ដើរ លោត បោះ\n-សិក្សា : ល្បែងទាយអារម្មណ៍\n-ភាសា : ស្រៈ ា Copy (15)`}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white focus:border-[#053463] focus:outline-none text-xs sm:text-sm font-battambang leading-relaxed"
                  />
                </div>
              ))}

              <button
                type="button"
                onClick={handleAddSlot}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#053463] border border-blue-200 text-xs font-bold"
              >
                <Plus className="w-4 h-4" />
                <span>បន្ថែមវគ្គម៉ោងបង្រៀនទៀត</span>
              </button>
            </div>

            {/* Optional Photos */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-600">រូបភាពមេរៀន ឬកិច្ចការ (ស្រេចចិត្ត អតិបរមា ៣ សន្លឹក)</label>
                {photos.length < 3 && (
                  <>
                    <input ref={fileRef} type="file" accept="image/*" multiple onChange={handlePhotoUpload} className="hidden" />
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                    >
                      <ImagePlus className="w-4 h-4" />
                      <span>បញ្ចូលរូបភាព</span>
                    </button>
                  </>
                )}
              </div>
              {photos.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {photos.map((src, i) => (
                    <div key={i} className="relative w-20 h-20 rounded-xl overflow-hidden border border-slate-200">
                      <img src={src} alt={`lesson-${i}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setPhotos(p => p.filter((_, idx) => idx !== i))}
                        className="absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center text-[10px]"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => { resetForm(); setIsFormOpen(false); }}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                បោះបង់
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-xs"
              >
                <Send className="w-4 h-4" />
                <span>{editingId ? 'រក្សាទុកការកែប្រែ' : 'ផ្ញើជូនលោកនាយក'}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Filter Bar */}
      <div className="print-hide bg-white rounded-2xl border border-[#e3e9f2] p-3.5 shadow-2xs flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="ស្វែងរកមេរៀន ឈ្មោះគ្រូ ឬថ្នាក់..."
            className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-[#f8fafd] focus:bg-white focus:border-[#053463] focus:outline-none text-xs"
          />
        </div>
        <input
          type="month"
          value={filterMonth}
          onChange={e => setFilterMonth(e.target.value)}
          className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-[#f8fafd] text-xs font-bold"
        />
        <select
          value={filterClassId}
          onChange={e => setFilterClassId(e.target.value)}
          className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-[#f8fafd] text-xs font-bold text-[#053463]"
        >
          <option value="all">គ្រប់ថ្នាក់</option>
          {classes.map(c => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        {isDirector && (
          <select
            value={filterTeacherId}
            onChange={e => setFilterTeacherId(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-[#f8fafd] text-xs font-bold text-[#053463]"
          >
            <option value="all">គ្រប់គ្រូបង្រៀន</option>
            {teachers.map(t => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        )}
        <div className="inline-flex bg-[#f4f7fb] p-0.5 rounded-xl text-[11px] font-bold border border-[#e3e9f2]">
          {[
            { id: 'all', label: 'ទាំងអស់' },
            { id: 'pending', label: 'រង់ចាំ' },
            { id: 'approved', label: 'បានពិនិត្យ' },
            { id: 'rejected', label: 'សុំកែ' }
          ].map(f => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterStatus(f.id)}
              className={`px-2.5 py-1 rounded-lg transition ${filterStatus === f.id ? 'bg-white text-[#053463] shadow-2xs' : 'text-slate-600'}`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Print-Only Official Header */}
      <div className="hidden print:block pb-3">
        <SheetLetterhead
          settings={settings}
          titleKh={`របាយការណ៍ខ្លឹមសារមេរៀនប្រចាំខែ ${formatKhmerYearMonth(filterMonth || todayISO.slice(0, 7))}`}
          subtitleEn="Monthly Teaching Logs Report"
        />
      </div>

      {/* Feed of Teaching Log Cards */}
      {visibleLogs.length === 0 ? (
        <div className="print-hide bg-white rounded-2xl border border-[#e3e9f2] p-12 text-center space-y-3">
          <BookOpenText className="w-11 h-11 mx-auto text-slate-300" />
          <p className="font-bold text-slate-700 text-sm">មិនទាន់មានខ្លឹមសារមេរៀនត្រូវនឹងតម្រងនេះទេ</p>
          <button
            type="button"
            onClick={handleOpenNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#053463] hover:bg-[#0a4a8a] text-white text-xs font-bold"
          >
            <Plus className="w-4 h-4" />
            <span>ផ្ញើខ្លឹមសារមេរៀនដំបូង</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {visibleLogs.map(log => {
            const st = log.review?.status || 'pending';
            const canEdit =
              isDirector ||
              ((log.teacherId === user?.id || log.teacherName === user?.name) && st !== 'approved');
            return (
              <article
                key={log.id}
                className={`bg-white rounded-2xl border shadow-xs overflow-hidden flex flex-col break-inside-avoid ${
                  st === 'approved'
                    ? 'border-emerald-200'
                    : st === 'rejected'
                      ? 'border-rose-200'
                      : 'border-[#e3e9f2]'
                }`}
              >
                {/* Card Header */}
                <div className="px-4 py-3 border-b border-slate-100 flex items-start justify-between gap-2 bg-[#f8fafd]/70">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="print-hide w-10 h-10 rounded-full overflow-hidden border border-slate-200 bg-[#053463] flex items-center justify-center shrink-0">
                      {log.teacherPhoto ? (
                        <img src={log.teacherPhoto} alt={log.teacherName} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-sm text-white">👤</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-[#053463] truncate">{log.teacherName}</p>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                        <span className="font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-100">
                          {log.className || 'ថ្នាក់ទូទៅ'}
                        </span>
                        <span className="inline-flex items-center gap-1 font-sans font-semibold">
                          <Calendar className="w-3 h-3" />
                          {formatDateRangeShort(log.dateISO, log.endDateISO)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                      st === 'approved'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : st === 'rejected'
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}
                  >
                    {st === 'approved' ? (
                      <>
                        <ShieldCheck className="w-3 h-3" /> បានពិនិត្យ
                      </>
                    ) : st === 'rejected' ? (
                      <>
                        <AlertCircle className="w-3 h-3" /> សុំកែ
                      </>
                    ) : (
                      <>⏳ រង់ចាំពិនិត្យ</>
                    )}
                  </span>
                </div>

                {/* Time Slots Body */}
                <div className="p-4 space-y-2.5 flex-1">
                  {(log.slots || []).map((s, i) => (
                    <div key={i} className="rounded-xl bg-[#f4f7fb] border border-[#e3e9f2] p-3 space-y-1">
                      <p className="inline-flex items-center gap-1 text-[11px] font-sans font-extrabold text-[#0a4a8a]">
                        <Clock className="w-3 h-3" />
                        {s.start} – {s.end}
                      </p>
                      <p className="text-xs sm:text-sm font-battambang text-slate-800 whitespace-pre-wrap leading-relaxed">
                        {s.content}
                      </p>
                    </div>
                  ))}

                  {/* Attached Photos */}
                  {(log.photos || []).length > 0 && (
                    <div className="print-hide flex flex-wrap gap-2 pt-1">
                      {log.photos.map((src, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setPreviewPhoto(src)}
                          className="w-20 h-20 rounded-xl overflow-hidden border border-slate-200 hover:ring-2 hover:ring-[#053463]"
                        >
                          <img src={src} alt="lesson" className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Director Comment */}
                  {log.review?.note && (
                    <div
                      className={`rounded-xl px-3 py-2 text-xs border ${
                        st === 'rejected'
                          ? 'bg-rose-50 border-rose-200 text-rose-700'
                          : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      }`}
                    >
                      <strong>មតិយោបល់លោកនាយក ({log.review.by || directorInfo.name})៖</strong> {log.review.note}
                    </div>
                  )}
                </div>

                {/* Footer Actions */}
                <div className="print-hide px-4 py-2.5 border-t border-slate-100 bg-slate-50/50 space-y-2">
                  {isDirector && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <input
                        type="text"
                        value={reviewNotes[log.id] || ''}
                        onChange={e => setReviewNotes(p => ({ ...p, [log.id]: e.target.value }))}
                        placeholder="មតិយោបល់លោកនាយក..."
                        className="flex-1 min-w-[140px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          reviewTeachingLog(log.id, {
                            status: 'approved',
                            by: user?.name || directorInfo.name,
                            note: reviewNotes[log.id] || ''
                          });
                          showToast('បានពិនិត្យ និងឯកភាពខ្លឹមសារមេរៀន!');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold"
                      >
                        <CheckCheck className="w-3.5 h-3.5" /> ឯកភាព
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          reviewTeachingLog(log.id, {
                            status: 'rejected',
                            by: user?.name || directorInfo.name,
                            note: reviewNotes[log.id] || 'សូមបំពេញខ្លឹមសារបន្ថែម'
                          });
                          showToast('បានផ្ញើសំណើកែប្រែជូនគ្រូបង្រៀន!');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold"
                      >
                        សុំកែ
                      </button>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyTelegram(log)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-[11px] font-bold"
                    >
                      <Copy className="w-3 h-3" /> ចម្លង Telegram
                    </button>
                    {canEdit && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleEdit(log)}
                          className="p-1.5 rounded-lg hover:bg-blue-50 text-[#053463]"
                          title="កែប្រែ"
                        >
                          <PenLine className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(log.id)}
                          className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600"
                          title="លុប"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Print-Only Signature Footer */}
      <div className="hidden print:grid grid-cols-2 gap-8 pt-8 text-center text-xs font-battambang">
        <div>
          <p className="font-moul text-[#0B3673]">បានឃើញ និងឯកភាព</p>
          <p className="font-bold text-slate-700 mt-0.5">នាយកសាលា</p>
          <div className="h-14" />
          <p className="font-bold">{directorInfo.name}</p>
        </div>
        <div>
          <p className="text-slate-600">ថ្ងៃទី........ ខែ........ ឆ្នាំ{toKhmerNum(new Date().getFullYear())}</p>
          <p className="font-bold text-[#0B3673] mt-0.5">អ្នករៀបចំរបាយការណ៍</p>
          <div className="h-14" />
          <p className="font-bold">{user?.name || '...........................'}</p>
        </div>
      </div>

      {/* Photo Lightbox */}
      {previewPhoto && (
        <div
          onClick={() => setPreviewPhoto(null)}
          className="fixed inset-0 z-50 bg-slate-900/80 flex items-center justify-center p-4"
        >
          <img src={previewPhoto} alt="preview" className="max-w-full max-h-[90vh] rounded-2xl shadow-2xl" />
        </div>
      )}

      {/* Khmer Delete Confirmation Modal */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-sm w-full p-5 space-y-4">
            <h3 className="font-bold text-slate-900 text-sm">បញ្ជាក់ការលុបខ្លឹមសារមេរៀន</h3>
            <p className="text-xs text-slate-600">តើអ្នកពិតជាចង់លុបរបាយការណ៍ខ្លឹមសារមេរៀននេះមែនទេ? ទិន្នន័យមិនអាចស្តារវិញបានទេ។</p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
              >
                បោះបង់
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteTeachingLog(confirmDeleteId);
                  setConfirmDeleteId(null);
                  showToast('បានលុបខ្លឹមសារមេរៀនរួចរាល់!');
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
              >
                លុបចេញ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function KpiCard({ label, count, tone }) {
  const styles = {
    sky: 'bg-sky-50/80 border-sky-200 text-sky-900',
    indigo: 'bg-indigo-50/80 border-indigo-200 text-indigo-900',
    amber: 'bg-amber-50/80 border-amber-200 text-amber-900',
    emerald: 'bg-emerald-50/80 border-emerald-200 text-emerald-800'
  };
  return (
    <div className={`rounded-2xl border px-4 py-2.5 flex items-center justify-between ${styles[tone]}`}>
      <span className="text-xs font-bold">{label}</span>
      <span className="text-xl font-extrabold leading-none">{toKhmerNum(count)}</span>
    </div>
  );
}
