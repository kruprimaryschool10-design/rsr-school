import React, { useState, useEffect, useMemo } from 'react';
import { LayoutGrid, Printer, Save, Wand2, RotateCcw, CheckCircle2, X, Shuffle } from 'lucide-react';
import {
  getStoredSeating,
  saveClassSeating,
  getDirectorInfo,
  toKhmerNum
} from '../../data/schoolData';
import ExportButtons from './ExportButtons';
import SheetFooter from './SheetFooter';
import SignatureDate from './SignatureDate';
import A4SheetFrame from './A4SheetFrame';
import SheetLetterhead from './SheetLetterhead';

export default function SeatingView({ classes, teachers, settings, dataVersion }) {
  const [selectedClassId, setSelectedClassId] = useState(classes[0]?.id || null);
  const [rows, setRows] = useState(5);
  const [cols, setCols] = useState(6);
  const [seats, setSeats] = useState({});
  const [pickingSeat, setPickingSeat] = useState(null); // "r-c"
  const [toast, setToast] = useState(null);

  const currentClass = classes.find(c => c.id === selectedClassId) || classes[0] || null;
  const students = currentClass?.studentsList || [];
  const directorInfo = getDirectorInfo(teachers);

  // Reload the form only when this record itself changed, so other people's updates never erase unsaved work
  const recordVersion = useMemo(
    () => JSON.stringify(getStoredSeating()[currentClass?.id] || null),
    [currentClass?.id, dataVersion]
  );
  useEffect(() => {
    if (!currentClass) return;
    const all = getStoredSeating();
    const saved = all[currentClass.id];
    if (saved) {
      setRows(saved.rows || 5);
      setCols(saved.cols || 6);
      setSeats({ ...(saved.seats || {}) });
    } else {
      setRows(5);
      setCols(6);
      setSeats({});
    }
  }, [currentClass?.id, recordVersion]);

  const showToast = msg => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const handleAutoArrange = () => {
    const next = {};
    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (idx < students.length) {
          next[`${r}-${c}`] = students[idx].id;
          idx++;
        }
      }
    }
    setSeats(next);
    showToast('បានរៀបចំតុសិស្សស្វ័យប្រវត្តិ! សូមចុច «រក្សាទុក»។');
  };

  const handleShuffleSeats = () => {
    const shuffled = [...students];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const next = {};
    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (idx < shuffled.length) {
          next[`${r}-${c}`] = shuffled[idx].id;
          idx++;
        }
      }
    }
    setSeats(next);
    showToast('បានច្របល់កៅអីសិស្សចៃដន្យ! សូមចុច «រក្សាទុក»។');
  };

  const handleClear = () => {
    setSeats({});
  };

  const handleSave = () => {
    if (!currentClass) return;
    saveClassSeating(currentClass.id, { rows, cols, seats });
    showToast(`បានរក្សាទុកប្លង់អង្គុយថ្នាក់ «${currentClass.name}»!`);
  };

  const assignStudentToSeat = (seatKey, studentId) => {
    const next = { ...seats };
    // Remove student from any previous seat so each student sits in one seat
    Object.keys(next).forEach(k => {
      if (next[k] === studentId) delete next[k];
    });
    if (studentId) next[seatKey] = studentId;
    else delete next[seatKey];
    setSeats(next);
    setPickingSeat(null);
  };

  const seatedIds = new Set(Object.values(seats).filter(Boolean));
  const unseatedStudents = students.filter(s => !seatedIds.has(s.id));

  if (!currentClass) {
    return (
      <div className="plp-card p-10 text-center text-[#6b7280] space-y-2">
        <LayoutGrid className="w-10 h-10 mx-auto text-slate-300" />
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

      {/* Toolbar */}
      <div className="print-hide plp-card p-3.5 flex flex-wrap items-center justify-between gap-2.5 text-xs">
        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={currentClass.id}
            onChange={e => setSelectedClassId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-[#f8fafd] font-bold"
          >
            {classes.map(c => (
              <option key={c.id} value={c.id}>
                {c.name} ({toKhmerNum(c.studentsList?.length || 0)})
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-1 font-bold text-slate-600">
            ជួរ៖
            <input
              type="number"
              min={2}
              max={10}
              value={rows}
              onChange={e => setRows(Math.max(2, Math.min(10, Number(e.target.value) || 5)))}
              className="w-14 px-2 py-1.5 rounded-lg border border-slate-200 bg-[#f8fafd] text-center"
            />
          </label>
          <label className="inline-flex items-center gap-1 font-bold text-slate-600">
            កៅអី/ជួរ៖
            <input
              type="number"
              min={2}
              max={10}
              value={cols}
              onChange={e => setCols(Math.max(2, Math.min(10, Number(e.target.value) || 6)))}
              className="w-14 px-2 py-1.5 rounded-lg border border-slate-200 bg-[#f8fafd] text-center"
            />
          </label>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleAutoArrange}
            disabled={students.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#053463] font-bold disabled:opacity-40"
          >
            <Wand2 className="w-3.5 h-3.5" /> រៀបស្វ័យប្រវត្តិ
          </button>
          <button
            onClick={handleShuffleSeats}
            disabled={students.length < 2}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 font-bold disabled:opacity-40"
          >
            <Shuffle className="w-3.5 h-3.5" /> ច្របល់តុ
          </button>
          <button
            onClick={handleClear}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
          >
            <RotateCcw className="w-3.5 h-3.5" /> សម្អាត
          </button>
          <ExportButtons
            filename={`RSR_Seating_${currentClass?.name || 'Class'}`}
            orientation="portrait"
          />
          <button
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#053463] hover:bg-[#0a4a8a] text-white font-bold"
          >
            <Save className="w-3.5 h-3.5" /> រក្សាទុក
          </button>
        </div>
      </div>

      {/* Printable Classroom Seating Map */}
      <A4SheetFrame
        title={`ប្លង់អង្គុយសិស្ស — ថ្នាក់ ${currentClass.name}`}
        subtitle="A4 បញ្ឈរ"
        orientation="portrait"
        filename={`RSR_Seating_${currentClass.name}`}
      >
      <div className="rsr-a4-page print-sheet bg-white mx-auto rounded-xl print:rounded-none border border-slate-200/90 print:border-0 shadow-[0_12px_36px_rgba(5,52,99,0.12)] print:shadow-none px-7 py-6 w-[210mm] max-w-full space-y-4">
        <div className="space-y-3">
          <SheetLetterhead
            settings={settings}
            titleKh={`ប្លង់អង្គុយសិស្ស — ថ្នាក់ ${currentClass.name}`}
            subtitleEn="Classroom Seating Chart"
          />
          <div className="bg-[#fef3c7] border border-[#053463]/30 rounded-lg px-3.5 py-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs font-tnr text-[#053463] font-bold">
            <span>
              Teacher&apos;s Name:{' '}
              <span className="text-[#c81e1e] font-doc-body font-bold">{currentClass.teacher || '—'}</span>
            </span>
            <span>Class: <span className="text-[#c81e1e]">{currentClass.name}</span></span>
            <span>Room: <span className="text-[#c81e1e]">{currentClass.room || '—'}</span></span>
            <span className="font-doc-body">សិស្សសរុប៖ <span className="text-[#053463]">{toKhmerNum(students.length)} នាក់</span></span>
          </div>
        </div>

        {/* Whiteboard & Teacher Desk */}
        <div className="max-w-md mx-auto space-y-2 text-center">
          <div className="py-2 px-6 rounded-xl bg-[#053463] text-white text-xs font-bold shadow-sm">
            ក្តារខៀន (WHITEBOARD)
          </div>
          <div className="w-36 ml-auto py-1.5 px-3 rounded-lg bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-bold">
            តុគ្រូបង្រៀន
          </div>
        </div>

        {/* Desk Grid */}
        <div className="overflow-x-auto">
          <div
            className="grid gap-2.5 min-w-[480px]"
            style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: rows }).map((_, r) =>
              Array.from({ length: cols }).map((__, c) => {
                const key = `${r}-${c}`;
                const stId = seats[key];
                const st = stId ? students.find(s => s.id === stId) : null;
                const isFemale = st?.gender === 'ស្រី';
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPickingSeat(key)}
                    className={`min-h-[68px] rounded-xl border-2 p-2 text-center flex flex-col items-center justify-center transition ${
                      st
                        ? isFemale
                          ? 'bg-pink-50 border-pink-300 text-pink-900 hover:border-pink-500'
                          : 'bg-blue-50 border-blue-300 text-[#053463] hover:border-[#053463]'
                        : 'bg-[#f8fafd] border-dashed border-slate-300 text-slate-400 hover:border-[#0a4a8a] hover:bg-blue-50/30'
                    }`}
                  >
                    {st ? (
                      <>
                        {st.photo && (
                          <img
                            src={st.photo}
                            alt={st.name}
                            className="w-7 aspect-[4/6] rounded object-cover border border-white/80 shadow-2xs mb-1"
                          />
                        )}
                        <span className="text-[11px] sm:text-xs font-bold font-battambang leading-tight line-clamp-2">
                          {st.name}
                        </span>
                        <span className="text-[9px] font-semibold opacity-75 mt-0.5">{st.gender}</span>
                      </>
                    ) : (
                      <span className="text-[10px] font-semibold">តុ {r + 1}-{c + 1}</span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Legend + Unseated count */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#eef1f4] text-[11px]">
          <div className="flex items-center gap-3 font-semibold">
            <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded bg-blue-200 border border-blue-400" /> សិស្សប្រុស</span>
            <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded bg-pink-200 border border-pink-400" /> សិស្សស្រី</span>
          </div>
          <span className="print-hide font-bold text-[#6b7280]">
            មិនទាន់អង្គុយ៖ {toKhmerNum(unseatedStudents.length)} / {toKhmerNum(students.length)} នាក់
          </span>
        </div>

        <div className="hidden print:grid grid-cols-2 gap-8 pt-6 text-xs text-center font-battambang">
          <div>
            <p className="font-moul text-sm text-[#0B3673]">បានឃើញ និងឯកភាព</p>
            <p className="font-bold">នាយកសាលា</p>
            <div className="h-12" />
            <p className="font-bold">{directorInfo.name}</p>
          </div>
          <div>
            <SignatureDate location="ត្បូងឃ្មុំ" />
            <p className="font-bold text-[#0B3673]">គ្រូទទួលបន្ទុកថ្នាក់</p>
            <div className="h-12" />
            <p className="font-bold">{currentClass.teacher || '...................'}</p>
          </div>
        </div>
        <SheetFooter settings={settings} />
      </div>
      </A4SheetFrame>

      {/* Seat Assignment Modal */}
      {pickingSeat && (
        <div className="print-hide fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="fixed inset-0" onClick={() => setPickingSeat(null)} />
          <div className="relative bg-white rounded-3xl max-w-sm w-full p-5 shadow-2xl z-10 space-y-3 max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h4 className="font-bold text-sm text-[#053463]">ជ្រើសសិស្សសម្រាប់តុ {pickingSeat.replace('-', '–')}</h4>
              <button onClick={() => setPickingSeat(null)} className="p-1 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            {seats[pickingSeat] && (
              <button
                onClick={() => assignStudentToSeat(pickingSeat, null)}
                className="w-full py-2 rounded-xl bg-rose-50 text-rose-600 text-xs font-bold border border-rose-200"
              >
                ដកសិស្សចេញពីតុនេះ
              </button>
            )}
            <div className="overflow-y-auto divide-y divide-slate-100 flex-1">
              {students.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">មិនទាន់មានសិស្សក្នុងថ្នាក់នេះទេ</p>
              ) : (
                students.map(st => {
                  const isSeated = seatedIds.has(st.id) && seats[pickingSeat] !== st.id;
                  return (
                    <button
                      key={st.id}
                      onClick={() => assignStudentToSeat(pickingSeat, st.id)}
                      className="w-full py-2 px-2 flex items-center justify-between text-xs hover:bg-[#e6eef8] rounded-lg transition text-left"
                    >
                      <span className="font-bold font-battambang text-slate-900">{st.name} ({st.gender})</span>
                      {seats[pickingSeat] === st.id ? (
                        <span className="text-[10px] font-bold text-emerald-700">✓ តុនេះ</span>
                      ) : isSeated ? (
                        <span className="text-[10px] text-amber-600">ប្ដូរតុ</span>
                      ) : null}
                    </button>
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
