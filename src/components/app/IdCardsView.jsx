import React, { useRef, useState } from 'react';
import { Printer, FileDown, ImageDown, Loader2, CreditCard, Users, UserCog, CheckCircle2 } from 'lucide-react';
import { updateClassRecord, getDirectorInfo, saveSchoolSettings, toKhmerNum } from '../../data/schoolData';
import { resizeImageTo4x6 } from '../../utils/imageUtils';
import { printDocument, downloadPagesAsPDF, downloadElementAsPNG } from '../../utils/exportDoc';
import A4SheetFrame from './A4SheetFrame';
import IdCard from './IdCard';

const CARDS_PER_PAGE = 4;

/** Cards last until 31 October after the school year ends, unless the school picks another date. */
function defaultExpiry(academicYear) {
  const years = String(academicYear || '')
    .replace(/[០-៩]/g, d => '០១២៣៤៥៦៧៨៩'.indexOf(d))
    .match(/\d{4}/g);
  return `${years ? years[years.length - 1] : new Date().getFullYear() + 1}-10-31`;
}

function todayIso() {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
}

export default function IdCardsView({ classes, teachers, settings, isDirector }) {
  const [cardType, setCardType] = useState(isDirector ? 'teachers' : 'students');
  const [selectedClassId, setSelectedClassId] = useState(classes[0]?.id || null);
  const [photoFilter, setPhotoFilter] = useState('all'); // 'all' | 'with' | 'missing'
  const [personId, setPersonId] = useState('all');
  const [busy, setBusy] = useState(null); // 'print' | 'pdf' | 'png' | null
  const [toast, setToast] = useState(null);
  const sheetRef = useRef(null);

  const isStaff = cardType === 'teachers' && isDirector;
  const currentClass = classes.find(c => c.id === selectedClassId) || classes[0] || null;
  const students = currentClass?.studentsList || [];
  const missingPhotoCount = students.filter(st => !st.photo).length;
  const missingCodeCount = isStaff ? teachers.filter(t => !t.staffCode).length : students.filter(st => !st.studentCode).length;
  const issueDate = settings.cardIssueDate || todayIso();
  const expiryDate = settings.cardExpiryDate || defaultExpiry(settings.academicYear);
  const isLocked = currentClass?.status === 'locked' && !isDirector;

  const group = isStaff
    ? teachers
    : students.filter(st => (photoFilter === 'with' ? st.photo : photoFilter === 'missing' ? !st.photo : true));
  const single = group.find(p => p.id === personId) || null;
  const people = single ? [single] : group;
  const pages = [];
  for (let i = 0; i < people.length; i += CARDS_PER_PAGE) pages.push(people.slice(i, i + CARDS_PER_PAGE));

  const directorName = getDirectorInfo(teachers)?.name || '';
  const filename = `RSR_IDCards_${isStaff ? 'Staff' : currentClass?.name || 'Students'}${single ? `_${single.name}` : ''}`;

  const showToast = msg => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const handleStudentPhoto = async (st, file) => {
    if (!file || !currentClass || isLocked) return;
    try {
      const dataUrl = await resizeImageTo4x6(file, { width: 260, height: 390, quality: 0.8 });
      const nextList = students.map(s => (s.id === st.id ? { ...s, photo: dataUrl } : s));
      updateClassRecord({ ...currentClass, studentsList: nextList, currentStudents: nextList.length });
      showToast(`បានរក្សាទុករូប 4×6 សម្រាប់ «${st.name}»!`);
    } catch (err) {
      showToast(err?.message || 'មិនអាចបង្ហោះរូបបានទេ');
    }
  };

  const runExport = async kind => {
    const sheet = sheetRef.current;
    if (busy || !sheet) return;
    setBusy(kind);
    try {
      if (kind === 'print') await printDocument(sheet, { orientation: 'landscape', title: filename, fullPage: true });
      else if (kind === 'pdf') await downloadPagesAsPDF(filename, sheet.querySelectorAll('.rsr-idcard-page'), { orientation: 'landscape' });
      else await downloadElementAsPNG(filename, sheet.querySelector('.rsr-idcard-pair'));
    } catch (err) {
      console.error(`ID card ${kind} failed:`, err);
      showToast(err?.message || 'មិនអាចបោះពុម្ព ឬទាញយកកាតបានទេ');
    } finally {
      setBusy(null);
    }
  };

  const switchType = type => {
    setCardType(type);
    setPersonId('all');
  };

  const selectClass = 'px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold max-w-full';
  const actions = [
    { id: 'print', label: 'បោះពុម្ព', icon: Printer, tone: 'bg-[#053463] hover:bg-[#084482]' },
    { id: 'pdf', label: 'PDF', icon: FileDown, tone: 'bg-rose-600 hover:bg-rose-700' },
    ...(single ? [{ id: 'png', label: 'PNG', icon: ImageDown, tone: 'bg-emerald-600 hover:bg-emerald-700' }] : [])
  ];

  return (
    <div className="space-y-4">
      {toast && (
        <div className="print-hide fixed bottom-20 lg:bottom-6 right-4 z-50 px-4 py-2.5 rounded-2xl bg-[#053463] text-white text-xs font-bold shadow-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Toolbar */}
      <div className="print-hide bg-white rounded-2xl border border-slate-200/80 p-3.5 sm:p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            <div className="inline-flex bg-slate-100 p-1 rounded-xl">
              {[
                { id: 'students', label: 'កាតសិស្ស', icon: Users },
                ...(isDirector ? [{ id: 'teachers', label: 'កាតគ្រូ & បុគ្គលិក', icon: UserCog }] : [])
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => switchType(id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition inline-flex items-center gap-1.5 ${
                    cardType === id ? 'bg-white text-[#0B3673] shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            {!isStaff && classes.length > 0 && (
              <>
                <select
                  aria-label="ជ្រើសថ្នាក់"
                  value={currentClass?.id || ''}
                  onChange={e => { setSelectedClassId(e.target.value); setPersonId('all'); }}
                  className={selectClass}
                >
                  {classes.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({toKhmerNum(c.studentsList?.length || 0)} នាក់)
                    </option>
                  ))}
                </select>
                <select
                  aria-label="តម្រងរូបថត"
                  value={photoFilter}
                  onChange={e => { setPhotoFilter(e.target.value); setPersonId('all'); }}
                  className={selectClass}
                >
                  <option value="all">រូបថត៖ ទាំងអស់ ({toKhmerNum(students.length)})</option>
                  <option value="with">មានរូប ({toKhmerNum(students.length - missingPhotoCount)})</option>
                  <option value="missing">ខ្វះរូប ({toKhmerNum(missingPhotoCount)})</option>
                </select>
              </>
            )}

            {group.length > 0 && (
              <select
                aria-label="ជ្រើសឈ្មោះ"
                value={single ? single.id : 'all'}
                onChange={e => setPersonId(e.target.value)}
                className={selectClass}
              >
                <option value="all">គ្រប់គ្នា ({toKhmerNum(group.length)} កាត)</option>
                {group.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            )}
          </div>

          {people.length > 0 && (
            <div className="inline-flex items-center gap-1.5 flex-wrap">
              {actions.map(({ id, label, icon: Icon, tone }) => (
                <button
                  key={id}
                  type="button"
                  disabled={Boolean(busy)}
                  onClick={() => runExport(id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs rounded-xl text-white font-bold shadow-xs transition disabled:opacity-60 ${tone}`}
                >
                  {busy === id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Icon className="w-3.5 h-3.5" />}
                  <span>{label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {isDirector && people.length > 0 && (
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {[
              { key: 'cardIssueDate', label: 'ថ្ងៃចេញកាត', value: issueDate },
              { key: 'cardExpiryDate', label: 'ថ្ងៃផុតកំណត់', value: expiryDate }
            ].map(({ key, label, value }) => (
              <label key={key} className="inline-flex items-center gap-2 text-xs font-bold text-slate-600">
                <span>{label}</span>
                <input
                  type="date"
                  value={value}
                  onChange={e => saveSchoolSettings({ ...settings, [key]: e.target.value })}
                  className={selectClass}
                />
              </label>
            ))}
          </div>
        )}

        {people.length > 0 && (
          <p className="text-[11px] leading-relaxed text-slate-500">
            ទំហំកាតពិត ៥៤ × ៨៥.៦ មម។ ពេលបោះពុម្ព សូមជ្រើស A4 ផ្តេក (Landscape) និង Scale 100% កាត់តាមគែម បត់ត្រង់កណ្តាល រួចអ៊ុតប្លាស្ទិក។
            {!isStaff && !isLocked && ' ចុចលើរូបក្នុងកាត ដើម្បីដាក់ ឬប្តូររូបសិស្ស។'}
            {missingCodeCount > 0 && (
              <span className="text-amber-700 font-bold">
                {isStaff
                  ? ` បុគ្គលិក ${toKhmerNum(missingCodeCount)} នាក់មិនទាន់មានលេខកាត (បំពេញក្នុង «គ្រូបង្រៀន»)។`
                  : ` សិស្ស ${toKhmerNum(missingCodeCount)} នាក់មិនទាន់មានអត្តលេខ។`}
              </span>
            )}
          </p>
        )}
      </div>

      {people.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
          <CreditCard className="w-10 h-10 mx-auto text-slate-300" />
          <p className="font-bold text-slate-700 text-sm">
            {isStaff
              ? 'មិនទាន់មានបុគ្គលិកទេ'
              : !currentClass
                ? 'មិនទាន់មានថ្នាក់ទេ។ សូមបង្កើតថ្នាក់ និងបញ្ចូលសិស្សជាមុនសិន។'
                : students.length === 0
                  ? `ថ្នាក់ «${currentClass.name}» មិនទាន់មានសិស្សទេ`
                  : 'គ្មានសិស្សត្រូវនឹងតម្រងនេះទេ'}
          </p>
        </div>
      ) : (
        <A4SheetFrame showToolbar={false} orientation="landscape" title="កាតសម្គាល់ខ្លួន" filename={filename}>
          <div ref={sheetRef} className="print-sheet rsr-idcard-sheet">
            {pages.map(page => (
              <div key={page[0].id} className="rsr-idcard-page">
                {page.map(p => (
                  <IdCard
                    key={p.id}
                    kind={isStaff ? 'staff' : 'student'}
                    person={p}
                    className={currentClass?.name}
                    settings={settings}
                    directorName={directorName}
                    issueDate={issueDate}
                    expiryDate={expiryDate}
                    onPickPhoto={isStaff || isLocked ? null : file => handleStudentPhoto(p, file)}
                  />
                ))}
              </div>
            ))}
          </div>
        </A4SheetFrame>
      )}
    </div>
  );
}
