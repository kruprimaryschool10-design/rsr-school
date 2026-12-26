import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FileDown, ImageDown, Loader2, Mail, Printer, X } from 'lucide-react';
import { printDocument, downloadPagesAsPDF, downloadElementAsPNG } from '../../utils/exportDoc';
import { toKhmerNum } from '../../data/schoolData';
import A4SheetFrame from './A4SheetFrame';
import GuardianLetter from './GuardianLetter';

/** Preview, print and download the guardian letters of one class, day and shift. */
export default function GuardianLettersModal({ letters, initialStudentId = null, onClose, ...sheet }) {
  const [studentId, setStudentId] = useState(initialStudentId || (letters.length === 1 ? letters[0].student.id : 'all'));
  const [busy, setBusy] = useState(null); // 'print' | 'pdf' | 'png' | null
  const [error, setError] = useState('');
  const listRef = useRef(null);

  const picked = letters.filter(l => l.student.id === studentId);
  const shown = picked.length ? picked : letters;
  const fileOf = l => `RSR_Letter_${l.student.name}_${sheet.dateISO}`;
  const filename = shown.length === 1 ? fileOf(shown[0]) : `RSR_Letters_${sheet.cls?.name || 'Class'}_${sheet.dateISO}`;

  const run = async kind => {
    if (busy) return;
    setBusy(kind);
    setError('');
    try {
      const pages = Array.from(listRef.current.querySelectorAll('.guardian-letter'));
      if (kind === 'print') {
        await printDocument(pages.length === 1 ? pages[0] : listRef.current, { title: filename });
      } else if (kind === 'pdf') {
        await downloadPagesAsPDF(filename, pages);
      } else {
        for (let i = 0; i < pages.length; i += 1) await downloadElementAsPNG(fileOf(shown[i]), pages[i], 3);
      }
    } catch (err) {
      console.error(`Guardian letter ${kind} failed:`, err);
      setError(err?.message || 'មិនអាចបោះពុម្ព ឬទាញយកលិខិតបានទេ');
    } finally {
      setBusy(null);
    }
  };

  const actions = [
    { id: 'print', label: 'បោះពុម្ព', icon: Printer, cls: 'bg-[#053463] hover:bg-[#084482] text-white border-[#053463]' },
    { id: 'png', label: 'រូបភាព', icon: ImageDown, cls: 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200' },
    { id: 'pdf', label: 'PDF', icon: FileDown, cls: 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200' }
  ];
  const chip = active =>
    `px-3 py-1.5 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 transition ${
      active ? 'bg-[#053463] border-[#053463] text-white' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
    }`;

  return createPortal(
    <div className="print-hide fixed inset-0 z-[1100] flex items-center justify-center sm:p-4 bg-slate-900/70" role="dialog" aria-modal="true">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-[#eef2f7] sm:rounded-3xl max-w-4xl w-full h-full sm:h-auto sm:max-h-[94vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="bg-white border-b border-slate-200 p-3 sm:px-5 space-y-2.5 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold text-[#053463] text-sm sm:text-base inline-flex items-center gap-2">
              <Mail className="w-4 h-4 shrink-0" />
              <span>លិខិតជូនអាណាព្យាបាល ({toKhmerNum(letters.length)})</span>
            </h3>
            <button type="button" onClick={onClose} aria-label="បិទ" className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600">
              <X className="w-4 h-4" />
            </button>
          </div>
          {letters.length > 1 && (
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              <button type="button" onClick={() => setStudentId('all')} className={chip(!picked.length)}>
                ទាំងអស់
              </button>
              {letters.map(l => (
                <button key={l.student.id} type="button" onClick={() => setStudentId(l.student.id)} className={chip(l.student.id === studentId)}>
                  {l.student.name}
                </button>
              ))}
            </div>
          )}
          <div className="grid grid-cols-3 sm:flex gap-2">
            {actions.map(a => {
              const Icon = busy === a.id ? Loader2 : a.icon;
              return (
                <button
                  key={a.id}
                  type="button"
                  disabled={Boolean(busy)}
                  onClick={() => run(a.id)}
                  className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border text-xs font-bold disabled:opacity-60 transition ${a.cls}`}
                >
                  <Icon className={`w-4 h-4 ${busy === a.id ? 'animate-spin' : ''}`} />
                  <span>{a.label}</span>
                </button>
              );
            })}
          </div>
          {error && <p className="text-xs font-bold text-rose-600">{error}</p>}
        </div>

        <div className="flex-1 overflow-y-auto sm:p-4">
          <div ref={listRef} className="space-y-4 print:space-y-0">
            {shown.map((l, i) => (
              <div key={l.student.id} className={i < shown.length - 1 ? 'print:break-after-page' : ''}>
                <A4SheetFrame title={`លិខិតជូនអាណាព្យាបាល — ${l.student.name}`} filename={fileOf(l)} showDeskBg={false}>
                  <GuardianLetter letter={l} {...sheet} />
                </A4SheetFrame>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
