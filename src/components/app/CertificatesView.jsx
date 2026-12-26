import React, { useMemo, useRef, useState } from 'react';
import { Printer, FileDown, ImageDown, ImagePlus, Award, Loader2 } from 'lucide-react';
import {
  getTodayISO,
  formatKhmerYearMonth,
  computeClassRanking,
  getDirectorInfo,
  saveSchoolSettings,
  toKhmerNum
} from '../../data/schoolData';
import { printDocument, downloadPagesAsPDF, downloadElementAsPNG } from '../../utils/exportDoc';
import A4SheetFrame from './A4SheetFrame';
import CertificateSheet, { CERT_BORDERS } from './CertificateSheet';

const CERT_TYPES = [
  { id: 'completion', label: 'វិញ្ញាបនបត្របញ្ជាក់ការសិក្សា' },
  { id: 'honor', label: 'ប័ណ្ណសរសើរ' },
  { id: 'attendance', label: 'ប័ណ្ណសរសើរវត្តមានល្អ' }
];

const monthEn = yearMonth =>
  new Date(`${yearMonth}-01T00:00:00`).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
const ordinal = n => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;

/** Shrink an uploaded emblem but keep its transparent background. */
function readEmblem(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('មិនអាចអានរូបនេះបានទេ')); };
    img.onload = () => {
      const ratio = Math.min(1, 360 / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * ratio);
      canvas.height = Math.round(img.height * ratio);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/png'));
    };
    img.src = url;
  });
}

export default function CertificatesView({ classes, teachers, settings, dataVersion, isAdmin }) {
  const [certType, setCertType] = useState('completion');
  const [printMode, setPrintMode] = useState('single'); // 'single' | 'top3' | 'all'
  const [selectedClassId, setSelectedClassId] = useState(classes[0]?.id || null);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [yearMonth, setYearMonth] = useState(() => getTodayISO().slice(0, 7));
  const [busy, setBusy] = useState(null); // 'print' | 'pdf' | 'png' | null
  const [error, setError] = useState('');
  const sheetRef = useRef(null);
  const [form, setForm] = useState(() => ({
    issueDate: getTodayISO(),
    courseEn: 'computer training course',
    courseKh: 'វគ្គបណ្តុះបណ្តាលជំនាញកុំព្យូទ័រ',
    subjects: 'Ms-Word, Ms-Excel, Ms-PowerPoint',
    from: '',
    to: '',
    number: '',
    reasonKh: '',
    reasonEn: '',
    schoolName: 'current',
    showOffice: true
  }));
  const setField = (key, value) => setForm(f => ({ ...f, [key]: value }));

  const currentClass = classes.find(c => c.id === selectedClassId) || classes[0] || null;
  const students = currentClass?.studentsList || [];
  const isCompletion = certType === 'completion';
  const typeMeta = CERT_TYPES.find(t => t.id === certType);

  const ranking = useMemo(
    () => (currentClass ? computeClassRanking(currentClass, yearMonth) : { rows: [] }),
    [currentClass, yearMonth, dataVersion]
  );
  const rankOf = st => ranking.rows.find(r => r.student.id === st?.id)?.rank || null;

  const mode = certType === 'honor' || printMode !== 'top3' ? printMode : 'single';
  const selectedStudent = students.find(s => s.id === selectedStudentId) || students[0] || null;
  const recipients =
    mode === 'top3'
      ? ranking.rows.filter(r => r.rank && r.rank <= 3).map(r => r.student)
      : mode === 'all'
        ? students
        : [selectedStudent]; // no student yet: shows an empty certificate

  const formFor = st => {
    const rank = rankOf(st);
    const auto =
      certType === 'attendance'
        ? ['ដែលបានមករៀនទៀងទាត់ និងគោរពវិន័យបានល្អ', 'perfect attendance and good discipline']
        : rank
          ? [
              `ដែលទទួលបានចំណាត់ថ្នាក់លេខ ${toKhmerNum(rank)} ប្រចាំ${formatKhmerYearMonth(yearMonth)}`,
              `achieving ${ordinal(rank)} place in ${monthEn(yearMonth)}`
            ]
          : ['ដែលបានខិតខំប្រឹងប្រែងរៀនសូត្របានល្អប្រសើរ', 'excellent effort and achievement'];
    return {
      ...form,
      number: mode === 'single' ? form.number.trim() : '',
      reasonKh: form.reasonKh.trim() || auto[0],
      reasonEn: form.reasonEn.trim() || auto[1]
    };
  };

  const school =
    form.schoolName === 'international'
      ? { kh: 'សាលាអន្តរជាតិ អ.អេស.អ', en: 'R.S.R INTERNATIONAL SCHOOL' }
      : { kh: settings.schoolNameKh, en: settings.schoolNameEn };
  const teacherName =
    currentClass?.teacher && currentClass.teacher !== 'គ្មានគ្រូបង្រៀន' ? currentClass.teacher : '';
  const filename = `RSR_${isCompletion ? 'Certificate' : 'Award'}_${
    mode === 'single' ? selectedStudent?.name || 'Blank' : currentClass?.name || 'Class'
  }`;

  const runExport = async kind => {
    const sheet = sheetRef.current;
    if (busy || !sheet) return;
    setBusy(kind);
    setError('');
    try {
      const pages = sheet.querySelectorAll('.rsr-cert-page');
      if (kind === 'print') await printDocument(sheet, { orientation: 'landscape', title: filename, fullPage: true });
      else if (kind === 'pdf') await downloadPagesAsPDF(filename, pages, { orientation: 'landscape' });
      else await downloadElementAsPNG(filename, pages[0], 3);
    } catch (err) {
      console.error(`Certificate ${kind} failed:`, err);
      setError(err?.message || 'មិនអាចបោះពុម្ព ឬទាញយកបានទេ');
    } finally {
      setBusy(null);
    }
  };

  const handleEmblem = async file => {
    if (!file) return;
    try {
      saveSchoolSettings({ ...settings, certificateEmblem: await readEmblem(file) });
      setError('');
    } catch (err) {
      setError(err.message);
    }
  };

  const inputClass = 'w-full px-3 py-2 rounded-xl border border-slate-200 bg-[#f8fafd] font-bold disabled:opacity-50';
  const field = (label, key, props = {}) => (
    <label className="space-y-1 block">
      <span className="text-[11px] font-bold text-slate-500">{label}</span>
      <input type="text" value={form[key]} onChange={e => setField(key, e.target.value)} className={inputClass} {...props} />
    </label>
  );
  const chip = active =>
    `px-3 py-1.5 rounded-xl font-bold transition ${active ? 'bg-[#053463] text-white' : 'bg-[#f4f7fb] text-slate-600 hover:bg-[#e6eef8]'}`;
  const actions = [
    { id: 'print', label: 'បោះពុម្ព', icon: Printer, tone: 'bg-[#053463] hover:bg-[#084482]' },
    { id: 'pdf', label: 'PDF', icon: FileDown, tone: 'bg-rose-600 hover:bg-rose-700' },
    ...(recipients.length === 1 ? [{ id: 'png', label: 'PNG', icon: ImageDown, tone: 'bg-emerald-600 hover:bg-emerald-700' }] : [])
  ];

  return (
    <div className="space-y-4">
      <div className="print-hide plp-card p-4 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            {CERT_TYPES.map(t => (
              <button key={t.id} type="button" onClick={() => setCertType(t.id)} className={chip(certType === t.id)}>
                {t.label}
              </button>
            ))}
          </div>
          {recipients.length > 0 && (
            <div className="inline-flex items-center gap-1.5 flex-wrap">
              {actions.map(({ id, label, icon: Icon, tone }) => (
                <button
                  key={id}
                  type="button"
                  disabled={Boolean(busy)}
                  onClick={() => runExport(id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-white font-bold shadow-xs transition disabled:opacity-60 ${tone}`}
                >
                  {busy === id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Icon className="w-3.5 h-3.5" />}
                  <span>{label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        {error && <p role="alert" className="font-bold text-rose-700">{error}</p>}

        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
          {[
            { id: 'single', label: 'សិស្សម្នាក់' },
            ...(certType === 'honor' ? [{ id: 'top3', label: 'លេខ ១ ដល់ ៣' }] : []),
            { id: 'all', label: `សិស្សទាំងអស់ (${toKhmerNum(students.length)})` }
          ].map(m => (
            <button key={m.id} type="button" onClick={() => setPrintMode(m.id)} className={chip(mode === m.id)}>
              {m.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="space-y-1 block">
            <span className="text-[11px] font-bold text-slate-500">ថ្នាក់</span>
            <select
              value={currentClass?.id || ''}
              onChange={e => { setSelectedClassId(e.target.value); setSelectedStudentId(''); }}
              className={inputClass}
            >
              {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label className="space-y-1 block">
            <span className="text-[11px] font-bold text-slate-500">សិស្ស</span>
            <select
              disabled={mode !== 'single'}
              value={selectedStudent?.id || ''}
              onChange={e => setSelectedStudentId(e.target.value)}
              className={inputClass}
            >
              {students.length === 0 && <option value="">(គ្មានសិស្ស)</option>}
              {students.map(s => (
                <option key={s.id} value={s.id}>{s.name}{rankOf(s) ? ` (លេខ ${toKhmerNum(rankOf(s))})` : ''}</option>
              ))}
            </select>
          </label>
          {field('ថ្ងៃចេញ', 'issueDate', { type: 'date' })}
          {mode === 'single' && field('លេខវិញ្ញាបនបត្រ (N°)', 'number', { placeholder: selectedStudent?.studentCode || 'RSR0001' })}

          {isCompletion ? (
            <>
              {field('វគ្គសិក្សា (ខ្មែរ)', 'courseKh')}
              {field('វគ្គសិក្សា (អង់គ្លេស)', 'courseEn')}
              {field('ផ្នែក / មុខវិជ្ជា', 'subjects')}
              {field('ចាប់ពីថ្ងៃទី', 'from', { type: 'date' })}
              {field('ដល់ថ្ងៃទី', 'to', { type: 'date' })}
            </>
          ) : (
            <>
              {certType === 'honor' && (
                <label className="space-y-1 block">
                  <span className="text-[11px] font-bold text-slate-500">ចំណាត់ថ្នាក់ខែ</span>
                  <input type="month" value={yearMonth} onChange={e => e.target.value && setYearMonth(e.target.value)} className={inputClass} />
                </label>
              )}
              {field('មូលហេតុ (ខ្មែរ)', 'reasonKh', { placeholder: 'ទុកទទេ = សរសេរស្វ័យប្រវត្តិ' })}
              {field('មូលហេតុ (អង់គ្លេស)', 'reasonEn', { placeholder: 'ទុកទទេ = សរសេរស្វ័យប្រវត្តិ' })}
            </>
          )}

          <label className="space-y-1 block">
            <span className="text-[11px] font-bold text-slate-500">ឈ្មោះសាលា</span>
            <select value={form.schoolName} onChange={e => setField('schoolName', e.target.value)} className={inputClass}>
              <option value="current">{settings.schoolNameKh}</option>
              <option value="international">សាលាអន្តរជាតិ អ.អេស.អ</option>
            </select>
          </label>
          <label className="space-y-1 block">
            <span className="text-[11px] font-bold text-slate-500">ស៊ុម</span>
            <select value={form.border || (isCompletion ? 'maroon' : 'gold')} onChange={e => setField('border', e.target.value)} className={inputClass}>
              {CERT_BORDERS.map(b => <option key={b.id} value={b.id}>{b.label}</option>)}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 font-bold text-slate-600">
            <input type="checkbox" checked={form.showOffice} onChange={e => setField('showOffice', e.target.checked)} />
            <span>បង្ហាញឈ្មោះមន្ទីរអប់រំ</span>
          </label>
          {isAdmin && form.showOffice && (
            <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-blue-50 font-bold text-[#053463] border border-slate-200">
              <ImagePlus className="w-3.5 h-3.5" />
              <span>ប្តូរ Logo</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={e => { handleEmblem(e.target.files?.[0]); e.target.value = ''; }}
              />
            </label>
          )}
        </div>
      </div>

      {recipients.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
          <Award className="w-10 h-10 mx-auto text-slate-300" />
          <p className="font-bold text-slate-700 text-sm">
            {mode === 'top3' ? 'មិនទាន់មានចំណាត់ថ្នាក់ក្នុងខែនេះទេ។ សូមបញ្ចូលពិន្ទុជាមុនសិន។' : 'ថ្នាក់នេះមិនទាន់មានសិស្សទេ'}
          </p>
        </div>
      ) : (
        <A4SheetFrame
          title={typeMeta.label}
          orientation="landscape"
          filename={filename}
          fullPageSelector=".rsr-cert-page"
        >
          <div ref={sheetRef} className="print-sheet rsr-cert-sheet">
            {recipients.map((st, i) => (
              <CertificateSheet
                key={st?.id || i}
                kind={certType}
                student={st}
                className={currentClass?.name}
                academicYear={settings.academicYear}
                form={formFor(st)}
                school={school}
                emblem={settings.certificateEmblem}
                director={getDirectorInfo(teachers)}
                teacherName={teacherName}
              />
            ))}
          </div>
        </A4SheetFrame>
      )}
    </div>
  );
}
