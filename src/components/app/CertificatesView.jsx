import React, { useState, useMemo } from 'react';
import { Printer, Award, Sparkles } from 'lucide-react';
import {
  getTodayISO,
  formatKhmerYearMonth,
  computeClassRanking,
  getDirectorInfo,
  toKhmerNum
} from '../../data/schoolData';
import ExportButtons from './ExportButtons';
import A4SheetFrame from './A4SheetFrame';

const CERT_TYPES = [
  {
    id: 'honor',
    label: 'ប័ណ្ណសរសើរសិស្សពូកែ',
    en: 'CERTIFICATE OF EXCELLENCE',
    defaultReason: 'ដែលបានខិតខំប្រឹងប្រែងរៀនសូត្រ និងទទួលបានចំណាត់ថ្នាក់ល្អប្រសើរ'
  },
  {
    id: 'attendance',
    label: 'លិខិតសរសើរវត្តមានល្អ',
    en: 'PERFECT ATTENDANCE AWARD',
    defaultReason: 'ដែលបានគោរពវិន័យ និងមករៀនបានទៀងទាត់ល្អបំផុត'
  },
  {
    id: 'completion',
    label: 'វិញ្ញាបនបត្របញ្ចប់ការសិក្សា',
    en: 'CERTIFICATE OF COMPLETION',
    defaultReason: 'ដែលបានបញ្ចប់កម្មវិធីសិក្សាដោយជោគជ័យ'
  }
];

export default function CertificatesView({ classes, teachers, settings, dataVersion }) {
  const [certType, setCertType] = useState('honor');
  const [printMode, setPrintMode] = useState('single'); // 'single' | 'top3' | 'all'
  const [selectedClassId, setSelectedClassId] = useState(classes[0]?.id || null);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [yearMonth, setYearMonth] = useState(() => getTodayISO().slice(0, 7));
  const [customReason, setCustomReason] = useState('');
  const [issueDate, setIssueDate] = useState(() => getTodayISO());

  const currentClass = classes.find(c => c.id === selectedClassId) || classes[0] || null;
  const students = currentClass?.studentsList || [];
  const directorInfo = getDirectorInfo(teachers);
  const typeMeta = CERT_TYPES.find(t => t.id === certType) || CERT_TYPES[0];

  const ranking = useMemo(
    () => (currentClass ? computeClassRanking(currentClass, yearMonth) : { rows: [] }),
    [currentClass, yearMonth, dataVersion]
  );

  const selectedStudent = students.find(s => s.id === selectedStudentId) || students[0] || null;

  const recipients = useMemo(() => {
    if (printMode === 'top3') {
      const rankedTop = ranking.rows.filter(r => r.rank && r.rank <= 3).map(r => r.student);
      return rankedTop.length > 0 ? rankedTop : students.slice(0, 3);
    }
    if (printMode === 'all') return students;
    return selectedStudent ? [selectedStudent] : [null];
  }, [printMode, ranking.rows, students, selectedStudent]);

  const getReasonForStudent = st => {
    if (customReason.trim()) return customReason.trim();
    const rr = st ? ranking.rows.find(r => r.student.id === st.id) : null;
    if (certType === 'honor' && rr?.rank) {
      return `ដែលបានទទួលចំណាត់ថ្នាក់លេខ ${toKhmerNum(rr.rank)} (និទ្ទេស ${rr.mention.letter} • ${rr.mention.label}) ប្រចាំ ${formatKhmerYearMonth(yearMonth)}`;
    }
    return typeMeta.defaultReason;
  };

  const formattedIssueDate = (() => {
    if (!issueDate || !/^\d{4}-\d{2}-\d{2}$/.test(issueDate)) return '';
    const [y, m, d] = issueDate.split('-');
    return `ថ្ងៃទី${toKhmerNum(Number(d))} ខែ${['មករា','កុម្ភៈ','មីនា','មេសា','ឧសភា','មិថុនា','កក្កដា','សីហា','កញ្ញា','តុលា','វិច្ឆិកា','ធ្នូ'][Number(m)-1]} ឆ្នាំ${toKhmerNum(y)}`;
  })();

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="print-hide plp-card p-4 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            {CERT_TYPES.map(t => (
              <button
                key={t.id}
                onClick={() => setCertType(t.id)}
                className={`px-3 py-1.5 rounded-xl font-bold transition ${
                  certType === t.id ? 'bg-[#053463] text-white' : 'bg-[#f4f7fb] text-slate-600 hover:bg-[#e6eef8]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <ExportButtons
            filename={`RSR_Certificate_${printMode}`}
            orientation="landscape"
          />
        </div>

        {/* Batch Print Mode */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
          <span className="text-[11px] font-bold text-slate-500 mr-1">ទម្រង់បោះពុម្ព៖</span>
          {[
            { id: 'single', label: 'សិស្សម្នាក់' },
            { id: 'top3', label: 'កិត្តិយស ៣ នាក់ដំបូង' },
            { id: 'all', label: `សិស្សទាំងអស់ (${toKhmerNum(students.length)})` }
          ].map(m => (
            <button
              key={m.id}
              onClick={() => setPrintMode(m.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                printMode === m.id
                  ? 'bg-[#e6eef8] text-[#053463] border-[#0a4a8a]/40'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            value={currentClass?.id || ''}
            onChange={e => { setSelectedClassId(e.target.value); setSelectedStudentId(''); }}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-[#f8fafd] font-bold"
          >
            {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>

          <select
            disabled={printMode !== 'single'}
            value={selectedStudent?.id || ''}
            onChange={e => setSelectedStudentId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-[#f8fafd] font-bold disabled:opacity-50"
          >
            {students.length === 0 ? (
              <option value="">(គ្មានសិស្ស)</option>
            ) : (
              students.map(s => {
                const rr = ranking.rows.find(r => r.student.id === s.id);
                return (
                  <option key={s.id} value={s.id}>
                    {s.name}{rr?.rank ? ` (លេខ ${rr.rank})` : ''}
                  </option>
                );
              })
            )}
          </select>

          <input
            type="month"
            value={yearMonth}
            onChange={e => setYearMonth(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-[#f8fafd] font-bold"
          />

          <input
            type="date"
            value={issueDate}
            onChange={e => setIssueDate(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-[#f8fafd] font-bold"
          />
        </div>

        <input
          type="text"
          value={customReason}
          onChange={e => setCustomReason(e.target.value)}
          placeholder="មូលហេតុផ្ទាល់ខ្លួន (ទុកទទេដើម្បីប្រើពាក្យស្តង់ដារស្វ័យប្រវត្តិ)..."
          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-[#f8fafd]"
        />
      </div>

      {/* OFFICIAL ORNAMENTAL CERTIFICATE(S) */}
      <div className="space-y-6">
        {recipients.map((recStudent, idx) => (
          <A4SheetFrame
            key={recStudent?.id || `empty-${idx}`}
            title={`${typeMeta.label}${recStudent?.name ? ` — ${recStudent.name}` : ''}`}
            subtitle="A4 ផ្ដេក"
            orientation="landscape"
            targetSelector={`.rsr-cert-sheet-${idx}`}
            filename={`RSR_Certificate_${recStudent?.name || 'Award'}`}
          >
          <div
            className={`rsr-cert-sheet-${idx} print-sheet bg-white rounded-2xl p-4 sm:p-8 shadow-md break-inside-avoid ${
              idx < recipients.length - 1 ? 'print:break-after-page' : ''
            }`}
          >
            <div className="border-[6px] border-double border-[#d4a017] rounded-xl p-2 bg-gradient-to-b from-[#fffdf7] via-white to-[#fffdf5]">
              <div className="border-2 border-[#053463] rounded-lg px-6 sm:px-12 py-8 sm:py-12 text-center space-y-5 relative overflow-hidden">
                {/* Subtle watermark */}
                <img
                  src="./logo.png"
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 m-auto w-64 h-64 object-contain opacity-[0.04] pointer-events-none"
                />

                <div className="relative z-10 space-y-4">
                  {/* Kingdom Motto */}
                  <div className="font-moul text-[#053463] space-y-0.5">
                    <p className="text-sm sm:text-base">ព្រះរាជាណាចក្រកម្ពុជា</p>
                    <p className="text-xs sm:text-sm">ជាតិ សាសនា ព្រះមហាក្សត្រ</p>
                  </div>

                  {/* School Logo & Name */}
                  <div className="flex flex-col items-center gap-1.5 pt-1">
                    <img src="./logo.png" alt="RSR Logo" className="w-16 h-16 sm:w-20 sm:h-20 object-contain" />
                    <p className="font-moul text-sm sm:text-lg text-[#053463]">{settings.schoolNameKh}</p>
                    <p className="font-sans text-[10px] sm:text-xs font-bold tracking-[0.2em] text-[#0d5ea8] uppercase">
                      {settings.schoolNameEn}
                    </p>
                  </div>

                  {/* Certificate Title */}
                  <div className="space-y-1 pt-2">
                    <div className="inline-flex items-center gap-2 text-[#b45309]">
                      <Sparkles className="w-5 h-5" />
                      <h2 className="font-moul text-xl sm:text-3xl text-[#b45309]">{typeMeta.label}</h2>
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <p className="font-sans text-xs font-bold tracking-[0.25em] text-slate-500 uppercase">
                      {typeMeta.en}
                    </p>
                  </div>

                  {/* Recipient */}
                  <div className="space-y-2 py-2">
                    <p className="font-battambang text-xs sm:text-sm text-slate-600">
                      សូមប្រគល់ជូនសិស្សឈ្មោះ
                    </p>
                    <p className="font-moul text-2xl sm:text-4xl text-[#053463] leading-relaxed">
                      {recStudent?.name || '..........................'}
                    </p>
                    {recStudent?.englishName && (
                      <p className="font-sans text-sm sm:text-base font-bold text-slate-600 tracking-widest uppercase">
                        {recStudent.englishName}
                      </p>
                    )}
                    <p className="font-battambang text-xs sm:text-sm text-slate-700 font-semibold">
                      ភេទ <strong>{recStudent?.gender || '—'}</strong> • សិស្សថ្នាក់{' '}
                      <strong className="text-[#053463]">{currentClass?.name || '—'}</strong> • ឆ្នាំសិក្សា{' '}
                      <strong>{settings.academicYear}</strong>
                    </p>
                  </div>

                  {/* Achievement Reason */}
                  <p className="font-battambang text-sm sm:text-base text-slate-800 max-w-2xl mx-auto leading-loose">
                    {getReasonForStudent(recStudent)}
                  </p>

                  {/* Date & Signatures */}
                  <div className="pt-6 grid grid-cols-2 gap-8 text-xs sm:text-sm font-battambang">
                    <div className="space-y-1">
                      <p className="text-slate-600">{settings.location || 'រាជធានី/ខេត្ត'}</p>
                      <p className="font-moul text-xs sm:text-sm text-[#053463]">នាយកសាលា</p>
                      <div className="h-14 flex items-center justify-center">
                        <Award className="w-8 h-8 text-[#d4a017]/50" />
                      </div>
                      <p className="font-bold text-[#053463]">{directorInfo.name}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-slate-600">{formattedIssueDate}</p>
                      <p className="font-bold text-[#053463]">គ្រូទទួលបន្ទុកថ្នាក់</p>
                      <div className="h-14" />
                      <p className="font-bold text-slate-900">
                        {currentClass?.teacher && currentClass.teacher !== 'គ្មានគ្រូបង្រៀន'
                          ? currentClass.teacher
                          : '...................'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          </A4SheetFrame>
        ))}
      </div>
    </div>
  );
}
