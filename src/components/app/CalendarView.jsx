import React, { useState, useMemo } from 'react';
import { CalendarDays, Plus, Trash2, Printer, X, CheckCircle2 } from 'lucide-react';
import {
  getStoredCalendarEvents,
  addCalendarEvent,
  deleteCalendarEvent,
  getTodayISO,
  formatDisplayDate,
  toKhmerNum
} from '../../data/schoolData';
import ExportButtons from './ExportButtons';
import SheetFooter from './SheetFooter';
import A4SheetFrame from './A4SheetFrame';
import SheetLetterhead from './SheetLetterhead';

const TYPE_META = {
  holiday: { label: 'ថ្ងៃឈប់សម្រាក', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  academic: { label: 'ការសិក្សា/ប្រឡង', cls: 'bg-blue-50 text-[#053463] border-blue-200' },
  event: { label: 'កម្មវិធីសាលា', cls: 'bg-amber-50 text-amber-800 border-amber-200' }
};

export default function CalendarView({ isDirector, settings, dataVersion }) {
  const [filter, setFilter] = useState('all');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [form, setForm] = useState({ date: getTodayISO(), title: '', type: 'event', note: '' });

  const todayISO = getTodayISO();
  const events = useMemo(() => getStoredCalendarEvents(), [dataVersion]);
  const filtered = events.filter(e => filter === 'all' || e.type === filter);

  const handleAdd = e => {
    e.preventDefault();
    if (!form.title.trim()) return;
    addCalendarEvent({
      date: form.date,
      title: form.title.trim(),
      type: form.type,
      note: form.note.trim()
    });
    setForm({ date: getTodayISO(), title: '', type: 'event', note: '' });
    setIsFormOpen(false);
    setToast('បានបន្ថែមព្រឹត្តិការណ៍ទៅក្នុងប្រតិទិន!');
    setTimeout(() => setToast(null), 2600);
  };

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
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {[
            { id: 'all', label: `ទាំងអស់ (${toKhmerNum(events.length)})` },
            { id: 'holiday', label: 'ថ្ងៃឈប់សម្រាក' },
            { id: 'academic', label: 'ការសិក្សា' },
            { id: 'event', label: 'កម្មវិធីសាលា' }
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setFilter(t.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 ${
                filter === t.id ? 'bg-[#053463] text-white' : 'bg-[#f4f7fb] text-slate-600 hover:bg-[#e6eef8]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <ExportButtons
            filename="RSR_SchoolCalendar"
          />
          {isDirector && (
            <button
              onClick={() => setIsFormOpen(!isFormOpen)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#053463] text-white text-xs font-bold"
            >
              {isFormOpen ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>បន្ថែមព្រឹត្តិការណ៍</span>
            </button>
          )}
        </div>
      </div>

      {/* Add Form (Director only) */}
      {isFormOpen && isDirector && (
        <form onSubmit={handleAdd} className="print-hide plp-card p-5 space-y-3 border-2 border-[#0a4a8a]/25 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="date"
              required
              value={form.date}
              onChange={e => setForm({ ...form, date: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-[#f8fafd] font-bold"
            />
            <input
              type="text"
              required
              value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })}
              placeholder="ឈ្មោះព្រឹត្តិការណ៍ / ថ្ងៃឈប់សម្រាក..."
              className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 bg-[#f8fafd] font-bold"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={form.type}
              onChange={e => setForm({ ...form, type: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-[#f8fafd] font-bold"
            >
              <option value="holiday">ថ្ងៃឈប់សម្រាក</option>
              <option value="academic">ការសិក្សា/ប្រឡង</option>
              <option value="event">កម្មវិធីសាលា</option>
            </select>
            <input
              type="text"
              value={form.note}
              onChange={e => setForm({ ...form, note: e.target.value })}
              placeholder="ចំណាំបន្ថែម..."
              className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 bg-[#f8fafd]"
            />
          </div>
          <div className="flex justify-end">
            <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-600 text-white font-bold">
              រក្សាទុក
            </button>
          </div>
        </form>
      )}

      {/* Next Upcoming Event Countdown Banner */}
      {(() => {
        const upcoming = events
          .filter(e => e.date >= todayISO)
          .sort((a, b) => a.date.localeCompare(b.date))[0];
        if (!upcoming) return null;
        const diffDays = Math.round(
          (new Date(`${upcoming.date}T00:00:00`) - new Date(`${todayISO}T00:00:00`)) / 86400000
        );
        const meta = TYPE_META[upcoming.type] || TYPE_META.event;
        return (
          <div className="print-hide rounded-2xl bg-gradient-to-r from-[#053463] to-[#0d5ea8] text-white p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <CalendarDays className="w-5 h-5 text-amber-300" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] text-blue-100 font-semibold">ព្រឹត្តិការណ៍បន្ទាប់ • {meta.label}</p>
                <p className="font-bold text-sm sm:text-base truncate">{upcoming.title}</p>
                <p className="text-[11px] text-amber-200">{formatDisplayDate(upcoming.date)}</p>
              </div>
            </div>
            <span className="px-3.5 py-1.5 rounded-full bg-amber-400 text-[#053463] text-xs font-extrabold shrink-0">
              {diffDays === 0 ? 'ថ្ងៃនេះ!' : `នៅសល់ ${toKhmerNum(diffDays)} ថ្ងៃ`}
            </span>
          </div>
        );
      })()}

      {/* Printable Official Calendar List */}
      <A4SheetFrame
        title={`ប្រតិទិនសាលា (${settings.academicYear})`}
        subtitle="A4 បញ្ឈរ"
        orientation="portrait"
        filename={`RSR_Calendar_${settings.academicYear || '2026'}`}
      >
      <div className="rsr-a4-page print-sheet bg-white mx-auto rounded-xl print:rounded-none border border-slate-200/90 print:border-0 shadow-[0_12px_36px_rgba(5,52,99,0.12)] print:shadow-none px-7 py-6 w-[210mm] max-w-full space-y-4">
        <div className="space-y-3">
          <SheetLetterhead
            settings={settings}
            titleKh={`ប្រតិទិនសាលា និងថ្ងៃឈប់សម្រាក (${settings.academicYear})`}
            subtitleEn="Official School Calendar & Holidays"
          />
          <div className="bg-[#fef3c7] border border-[#053463]/30 rounded-lg px-3.5 py-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs font-doc-body text-[#053463] font-bold">
            <span>សាលា៖ <span className="text-[#c81e1e]">{settings.schoolNameKh}</span></span>
            <span>ព្រឹត្តិការណ៍សរុប៖ <span className="text-[#053463]">{toKhmerNum(filtered.length)}</span></span>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="py-8 text-center text-[#6b7280]">
            <CalendarDays className="w-10 h-10 mx-auto text-slate-300 mb-2" />
            <p className="text-xs font-bold">មិនទាន់មានព្រឹត្តិការណ៍ទេ</p>
          </div>
        ) : (
          <div className="divide-y divide-[#eef1f4]">
            {filtered.map(ev => {
              const meta = TYPE_META[ev.type] || TYPE_META.event;
              const isPast = ev.date < todayISO;
              return (
                <div
                  key={ev.id}
                  className={`py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${isPast ? 'opacity-65' : ''}`}
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <div className="px-3 py-1.5 rounded-xl bg-[#e6eef8] text-[#053463] text-xs font-extrabold shrink-0 font-sans">
                      {formatDisplayDate(ev.date)}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-slate-900">{ev.title}</p>
                      {ev.note && <p className="text-[11px] text-[#6b7280]">{ev.note}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${meta.cls}`}>
                      {meta.label}
                    </span>
                    {isDirector && (
                      <button
                        onClick={() => deleteCalendarEvent(ev.id)}
                        className="print-hide text-slate-400 hover:text-rose-600 p-1"
                        title="លុប"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <SheetFooter settings={settings} />
      </div>
      </A4SheetFrame>
    </div>
  );
}
