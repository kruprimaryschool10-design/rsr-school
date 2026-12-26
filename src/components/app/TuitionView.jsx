import React, { useState, useMemo } from 'react';
import {
  DollarSign,
  CheckCircle2,
  Printer,
  Download,
  Search,
  Receipt,
  X,
  Calendar,
  ChevronLeft,
  ChevronRight,
  AlertCircle
} from 'lucide-react';
import {
  getTodayISO,
  formatKhmerYearMonth,
  formatDisplayDate,
  getStoredTuition,
  saveStudentTuition,
  generateReceiptNo,
  generateTeacherReceiptNo,
  getTuitionDueInfo,
  getDirectorInfo,
  getCashierInfo,
  getSchoolSettings,
  saveSchoolSettings,
  KHMER_MONTHS,
  downloadCSV,
  toKhmerNum
} from '../../data/schoolData';
import ExportButtons from './ExportButtons';
import SheetFooter from './SheetFooter';
import SignatureDate from './SignatureDate';
import SheetLetterhead from './SheetLetterhead';
import SheetSignatures from './SheetSignatures';
import TuitionReceiptSheet from './TuitionReceiptSheet';
import A4SheetFrame from './A4SheetFrame';

function calcNextMonthISO(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
  const [y, m, d] = iso.split('-').map(Number);
  const nextMonth = m === 12 ? 1 : m + 1;
  const nextYear = m === 12 ? y + 1 : y;
  const maxDay = new Date(nextYear, nextMonth, 0).getDate();
  return `${nextYear}-${String(nextMonth).padStart(2, '0')}-${String(Math.min(d, maxDay)).padStart(2, '0')}`;
}

export default function TuitionView({ user = null, isAdmin = false, classes, teachers, settings: settingsProp, dataVersion }) {
  const [localSettings, setLocalSettings] = useState(() => settingsProp || getSchoolSettings());
  const settings = settingsProp ? { ...settingsProp, ...localSettings } : localSettings;
  const [yearMonth, setYearMonth] = useState(() => getTodayISO().slice(0, 7));
  const [classFilter, setClassFilter] = useState(() => (classes.length === 1 ? classes[0].id : 'all'));
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'paid' | 'unpaid' | 'partial'
  const [sheetMode, setSheetMode] = useState('a4'); // 'a4' | 'blank'
  const [searchQuery, setSearchQuery] = useState('');
  const [editingRow, setEditingRow] = useState(null);
  const [receiptRow, setReceiptRow] = useState(null);
  const [toast, setToast] = useState(null);

  const [payForm, setPayForm] = useState({
    amountDue: 25,
    amountPaid: 25,
    currency: 'USD',
    method: 'ABA KHQR',
    status: 'paid',
    paidDate: getTodayISO(),
    nextPaidDate: calcNextMonthISO(getTodayISO()),
    period: '',
    note: ''
  });
  const [showBlankReceipt, setShowBlankReceipt] = useState(false);

  const directorInfo = getDirectorInfo(teachers);
  const cashierInfo = getCashierInfo(teachers);
  const currentClass = classFilter !== 'all' ? classes.find(c => c.id === classFilter) || null : null;
  const tuitionAll = useMemo(() => getStoredTuition(), [dataVersion]);
  const monthMap = tuitionAll[yearMonth] || {};

  const shiftMonth = (delta) => {
    const [y, m] = yearMonth.split('-').map(Number);
    const dt = new Date(y, m - 1 + delta, 1);
    setYearMonth(`${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`);
  };

  const monthParts = useMemo(() => {
    const [y, m] = yearMonth.split('-').map(Number);
    return { monthLabel: KHMER_MONTHS[(m || 1) - 1] || '', year: y || new Date().getFullYear() };
  }, [yearMonth]);

  const todayISO = getTodayISO();
  const isViewingCurrentMonth = yearMonth === todayISO.slice(0, 7);

  const dueStats = useMemo(() => {
    let overdue = 0;
    let dueToday = 0;
    let dueSoon = 0;
    if (!isViewingCurrentMonth) return { overdue, dueToday, dueSoon };
    classes.forEach(cls => {
      if (classFilter !== 'all' && cls.id !== classFilter) return;
      (cls.studentsList || []).forEach(st => {
        const info = getTuitionDueInfo(st, monthMap[st.id], todayISO);
        if (info.status === 'overdue') overdue++;
        else if (info.status === 'due_today') dueToday++;
        else if (info.status === 'due_soon') dueSoon++;
      });
    });
    return { overdue, dueToday, dueSoon };
  }, [classes, classFilter, monthMap, todayISO, isViewingCurrentMonth]);

  // Flatten all students across classes
  const allRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = [];
    classes.forEach(cls => {
      if (classFilter !== 'all' && cls.id !== classFilter) return;
      (cls.studentsList || []).forEach(st => {
        const rec = monthMap[st.id] || {
          classId: cls.id,
          amountDue: 0,
          amountPaid: 0,
          currency: 'USD',
          method: 'សាច់ប្រាក់',
          status: 'unpaid',
          paidDate: '',
          receiptNo: '',
          note: ''
        };
        if (statusFilter !== 'all' && rec.status !== statusFilter) return;
        if (
          q &&
          !String(st.name || '').toLowerCase().includes(q) &&
          !String(cls.name || '').toLowerCase().includes(q) &&
          !String(rec.receiptNo || '').toLowerCase().includes(q)
        ) {
          return;
        }
        list.push({ student: st, cls, rec });
      });
    });
    return list;
  }, [classes, monthMap, classFilter, statusFilter, searchQuery]);

  const viewTotals = useMemo(() => {
    let paid = 0;
    let partial = 0;
    let unpaid = 0;
    let usd = 0;
    let khr = 0;
    let female = 0;
    allRows.forEach(({ student, rec }) => {
      if (student.gender === 'ស្រី') female++;
      if (rec.status === 'paid') paid++;
      else if (rec.status === 'partial') partial++;
      else unpaid++;
      if (Number(rec.amountPaid) > 0) {
        if (rec.currency === 'KHR') khr += Number(rec.amountPaid) || 0;
        else usd += Number(rec.amountPaid) || 0;
      }
    });
    return { paid, partial, unpaid, usd, khr, female };
  }, [allRows]);

  const summary = useMemo(() => {
    let paidCount = 0;
    let partialCount = 0;
    let unpaidCount = 0;
    let totalUSD = 0;
    let totalKHR = 0;
    let dueUSD = 0;
    let dueKHR = 0;
    classes.forEach(cls => {
      (cls.studentsList || []).forEach(st => {
        const rec = monthMap[st.id];
        if (!rec || rec.status === 'unpaid') unpaidCount++;
        else if (rec.status === 'partial') partialCount++;
        else if (rec.status === 'paid') paidCount++;
        if (rec) {
          if (rec.currency === 'KHR') {
            totalKHR += Number(rec.amountPaid) || 0;
            dueKHR += Math.max(0, (Number(rec.amountDue) || 0) - (Number(rec.amountPaid) || 0));
          } else {
            totalUSD += Number(rec.amountPaid) || 0;
            dueUSD += Math.max(0, (Number(rec.amountDue) || 0) - (Number(rec.amountPaid) || 0));
          }
        }
      });
    });
    return { paidCount, partialCount, unpaidCount, totalUSD, totalKHR, dueUSD, dueKHR };
  }, [classes, monthMap]);

  const openPayModal = (row) => {
    const pDate = row.rec.paidDate || getTodayISO();
    setEditingRow(row);
    setPayForm({
      amountDue: row.rec.amountDue || 25,
      amountPaid: row.rec.amountPaid || row.rec.amountDue || 25,
      currency: row.rec.currency || 'USD',
      method: row.rec.method || 'ABA KHQR',
      status: row.rec.status === 'unpaid' ? 'paid' : row.rec.status,
      paidDate: pDate,
      nextPaidDate: row.rec.nextPaidDate || calcNextMonthISO(pDate),
      period: row.rec.period || `1 ខែ (${formatKhmerYearMonth(yearMonth)})`,
      note: row.rec.note || ''
    });
  };

  const handleSavePayment = (e) => {
    e.preventDefault();
    if (!editingRow) return;
    const existingCount = Object.values(monthMap).filter(r => r.receiptNo).length;
    const receiptNo = editingRow.rec.receiptNo || (isAdmin
      ? generateReceiptNo(yearMonth, existingCount + 1)
      : generateTeacherReceiptNo(yearMonth, editingRow.student.id));
    const due = Number(payForm.amountDue) || 0;
    const paid = Number(payForm.amountPaid) || 0;
    const computedStatus = paid <= 0 ? 'unpaid' : paid >= due ? 'paid' : 'partial';

    const record = {
      classId: editingRow.cls.id,
      amountDue: due,
      amountPaid: paid,
      currency: payForm.currency,
      method: payForm.method,
      status: computedStatus,
      paidDate: paid > 0 ? payForm.paidDate : '',
      nextPaidDate: paid > 0 ? (payForm.nextPaidDate || calcNextMonthISO(payForm.paidDate)) : '',
      period: payForm.period.trim() || `1 ខែ (${formatKhmerYearMonth(yearMonth)})`,
      cashierName: cashierInfo.name || '',
      collectedBy: editingRow.rec.collectedBy || user?.name || '',
      receiptNo: paid > 0 ? receiptNo : '',
      note: payForm.note.trim()
    };

    saveStudentTuition(yearMonth, editingRow.student.id, record);
    setEditingRow(null);
    setToast(`បានកត់ត្រាការបង់ប្រាក់សម្រាប់សិស្ស «${editingRow.student.name}»!`);
    setTimeout(() => setToast(null), 2800);
    if (paid > 0) {
      setReceiptRow({ student: editingRow.student, cls: editingRow.cls, rec: record });
    }
  };

  const handleExportCSV = () => {
    const headers = ['Receipt No', 'Student Name', 'Class', 'Status', 'Due', 'Paid', 'Currency', 'Method', 'Paid Date', 'Note'];
    const rows = allRows.map(r => [
      r.rec.receiptNo || '-',
      r.student.name,
      r.cls.name,
      r.rec.status,
      r.rec.amountDue || 0,
      r.rec.amountPaid || 0,
      r.rec.currency || 'USD',
      r.rec.method || '',
      r.rec.paidDate || '',
      r.rec.note || ''
    ]);
    downloadCSV(`RSR_Tuition_${yearMonth}.csv`, headers, rows);
  };

  const formatMoney = (amount, currency) => {
    if (currency === 'KHR') return `${Number(amount || 0).toLocaleString()} ៛`;
    return `$${Number(amount || 0).toFixed(2)}`;
  };

  return (
    <div className="space-y-4">
      {toast && (
        <div className="print-hide fixed top-20 right-4 z-50 bg-emerald-600 text-white px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-2 text-xs sm:text-sm font-bold animate-in slide-in-from-top-3 duration-150">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Revenue KPI Cards */}
      <div className="print-hide grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">ចំណូលបានទទួល ({formatKhmerYearMonth(yearMonth)})</p>
          <p className="text-xl sm:text-2xl font-extrabold text-emerald-700 mt-1">${summary.totalUSD.toFixed(2)}</p>
          {summary.totalKHR > 0 && <p className="text-xs font-bold text-slate-600">{summary.totalKHR.toLocaleString()} ៛</p>}
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">បានបង់រួចរាល់</p>
          <p className="text-xl sm:text-2xl font-extrabold text-[#0B3673] mt-1">{toKhmerNum(summary.paidCount)} នាក់</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">បង់ខ្លះ (Partial)</p>
          <p className="text-xl sm:text-2xl font-extrabold text-amber-600 mt-1">{toKhmerNum(summary.partialCount)} នាក់</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">មិនទាន់បង់</p>
          <p className="text-xl sm:text-2xl font-extrabold text-rose-600 mt-1">{toKhmerNum(summary.unpaidCount)} នាក់</p>
        </div>
      </div>

      {/* Monthly Collection Progress Bar */}
      {(() => {
        const totalSt = summary.paidCount + summary.partialCount + summary.unpaidCount;
        const paidPct = totalSt > 0 ? Math.round((summary.paidCount / totalSt) * 100) : 0;
        const partialPct = totalSt > 0 ? Math.round((summary.partialCount / totalSt) * 100) : 0;
        return (
          <div className="print-hide bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-xs space-y-2">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-[#053463]">វឌ្ឍនភាពប្រមូលថ្លៃសិក្សាប្រចាំ {formatKhmerYearMonth(yearMonth)}</span>
              <span className="text-emerald-700">
                {toKhmerNum(paidPct)}% បានបង់ពេញ ({toKhmerNum(summary.paidCount)}/{toKhmerNum(totalSt)} នាក់)
              </span>
            </div>
            <div className="h-3 bg-slate-100 rounded-full overflow-hidden flex">
              <div
                className="bg-emerald-500 h-full transition-all"
                style={{ width: `${paidPct}%` }}
                title={`បានបង់ពេញ: ${summary.paidCount} នាក់`}
              />
              <div
                className="bg-amber-400 h-full transition-all"
                style={{ width: `${partialPct}%` }}
                title={`បង់ខ្លះ: ${summary.partialCount} នាក់`}
              />
            </div>
          </div>
        );
      })()}

      {/* Filters Toolbar */}
      <div className="print-hide bg-white rounded-2xl border border-slate-200/80 p-3.5 sm:p-4 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                className="p-1.5 rounded-lg hover:bg-white text-[#0B3673] transition"
                title="ខែមុន"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="inline-flex items-center gap-1.5 px-2 text-xs sm:text-sm font-bold text-slate-800 whitespace-nowrap">
                <Calendar className="w-3.5 h-3.5 text-[#0B3673] shrink-0" />
                <span>{formatKhmerYearMonth(yearMonth)}</span>
              </div>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                className="p-1.5 rounded-lg hover:bg-white text-[#0B3673] transition"
                title="ខែបន្ទាប់"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setYearMonth(getTodayISO().slice(0, 7))}
                className="ml-0.5 px-2 py-1 rounded-lg bg-white hover:bg-blue-50 text-[10.5px] font-bold text-[#0d5ea8] border border-blue-200/70 transition whitespace-nowrap"
              >
                ខែនេះ
              </button>
            </div>

            <select
              value={classFilter}
              onChange={e => setClassFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold"
            >
              <option value="all">គ្រប់ថ្នាក់</option>
              {classes.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold"
            >
              <option value="all">គ្រប់ស្ថានភាព</option>
              <option value="paid">បានបង់</option>
              <option value="partial">បង់ខ្លះ</option>
              <option value="unpaid">មិនទាន់បង់</option>
            </select>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative flex-1 min-w-[160px] lg:w-52">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="ស្វែងរកសិស្ស / លេខបង្កាន់ដៃ..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:border-[#0B3673]"
              />
            </div>
            <button
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold shrink-0"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Excel</span>
            </button>
            <ExportButtons
              filename={`RSR_Tuition_${currentClass?.name || 'All'}_${yearMonth}`}
              target=".rsr-tuition-sheet"
              orientation="portrait"
            />
          </div>
        </div>

        {/* Mode toggle + Live Due-Date Alert Pills */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100">
          <div className="inline-flex bg-slate-100 p-0.5 rounded-xl text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setSheetMode('a4')}
              className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
                sheetMode === 'a4' ? 'bg-[#053463] text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              បញ្ជីបង់ប្រាក់ A4 (ប្រព័ន្ធ)
            </button>
            <button
              type="button"
              onClick={() => setSheetMode('blank')}
              className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
                sheetMode === 'blank' ? 'bg-slate-700 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ទម្រង់ទទេ (កត់ដៃ)
            </button>
            <button
              type="button"
              onClick={() => setShowBlankReceipt(true)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-rose-700 hover:bg-rose-50 transition whitespace-nowrap"
              title="មើល & បោះពុម្ពគំរូបង្កាន់ដៃទទេ"
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>គំរូបង្កាន់ដៃ</span>
            </button>
          </div>

          {isViewingCurrentMonth && (dueStats.overdue > 0 || dueStats.dueToday > 0 || dueStats.dueSoon > 0) && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
              {dueStats.overdue > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                  <AlertCircle className="w-3.5 h-3.5" />
                  ហួសថ្ងៃបង់៖ {toKhmerNum(dueStats.overdue)} នាក់
                </span>
              )}
              {dueStats.dueToday > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-300">
                  <AlertCircle className="w-3.5 h-3.5" />
                  ដល់ថ្ងៃបង់ថ្ងៃនេះ៖ {toKhmerNum(dueStats.dueToday)} នាក់
                </span>
              )}
              {dueStats.dueSoon > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 text-[#053463] border border-blue-200">
                  ជិតដល់ថ្ងៃបង់៖ {toKhmerNum(dueStats.dueSoon)} នាក់
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* OFFICIAL UNIFIED A4 PORTRAIT STUDENTS' FEE LIST */}
      <A4SheetFrame
        title={`បញ្ជីសិស្សបង់ប្រាក់ — ${formatKhmerYearMonth(yearMonth)}`}
        subtitle="A4 បញ្ឈរ"
        orientation="portrait"
        targetSelector=".rsr-tuition-sheet"
        filename={`RSR_Tuition_${currentClass?.name || 'All'}_${yearMonth}`}
      >
        <div className="rsr-tuition-sheet rsr-print-fill rsr-a4-page print-sheet bg-white mx-auto rounded-xl print:rounded-none border border-slate-200/90 print:border-0 shadow-[0_12px_36px_rgba(5,52,99,0.12)] print:shadow-none px-7 py-6 flex flex-col gap-4 w-[210mm] max-w-full">
          {/* Unified Royal RSR Letterhead + Metadata Strip */}
          <div className="space-y-3">
            <SheetLetterhead
              settings={settings}
              titleKh={`បញ្ជីសិស្សបង់ប្រាក់ (${monthParts.monthLabel}-${toKhmerNum(monthParts.year)})`}
              subtitleEn="Students' Fee List"
            />
            {currentClass ? (
              <div className="bg-[#fef3c7] border border-[#053463]/30 rounded-lg px-3.5 py-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs font-tnr text-[#053463] font-bold">
                <span>
                  Teacher&apos;s Name:{' '}
                  <span className="text-[#c81e1e] font-doc-body font-bold">
                    {currentClass.teacher && currentClass.teacher !== 'គ្មានគ្រូបង្រៀន' ? currentClass.teacher : '—'}
                  </span>
                </span>
                <span>Coursebook: <span className="text-[#c81e1e]">{currentClass.courseBook || currentClass.code || currentClass.name}</span></span>
                <span>Room: <span className="text-[#c81e1e]">{currentClass.room || '—'}</span></span>
                <span>Time: <span className="text-[#c81e1e]">{currentClass.timeLabel || currentClass.shift || '—'}</span></span>
                <span className="font-doc-body">
                  សរុប៖ <span className="text-[#053463]">{toKhmerNum(allRows.length)}</span>
                  <span className="text-rose-700 ml-1">(ស្រី {toKhmerNum(viewTotals.female)})</span>
                </span>
              </div>
            ) : (
              <div className="bg-[#fef3c7] border border-[#053463]/30 rounded-lg px-3.5 py-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs font-doc-body text-[#053463] font-bold">
                <span>គ្រប់ថ្នាក់៖ <span className="text-[#c81e1e]">{toKhmerNum(classes.length)} ថ្នាក់</span></span>
                <span>ខែ៖ <span className="text-[#c81e1e]">{monthParts.monthLabel} {toKhmerNum(monthParts.year)}</span></span>
                <span>
                  សិស្សសរុប៖ <span className="text-[#053463]">{toKhmerNum(allRows.length)}</span>
                  <span className="text-rose-700 ml-1">(ស្រី {toKhmerNum(viewTotals.female)})</span>
                </span>
              </div>
            )}
          </div>

          {/* Official Dynamic Fee Table (exact row count = actual students, zero pre-filled rows) */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[11px] font-doc-body">
              <thead>
                <tr className="bg-[#0B3673] text-[#FFDE59]">
                  <th className="border border-[#07244f] py-2 px-1 w-7 text-center font-bold font-sans whitespace-nowrap">Nº</th>
                  <th className="border border-[#07244f] py-2 px-1 w-10 text-center font-bold font-sans whitespace-nowrap">I.D</th>
                  <th className="border border-[#07244f] py-2 px-2 text-left font-bold whitespace-nowrap">ឈ្មោះភាសាខ្មែរ</th>
                  <th className="border border-[#07244f] py-2 px-2 text-left font-bold whitespace-nowrap">ឈ្មោះឡាតាំង</th>
                  <th className="border border-[#07244f] py-2 px-1 w-7 text-center font-bold font-sans whitespace-nowrap">Sex</th>
                  {!currentClass && (
                    <th className="border border-[#07244f] py-2 px-1.5 text-center font-bold whitespace-nowrap">ថ្នាក់</th>
                  )}
                  <th className="border border-[#07244f] py-2 px-1 text-center font-bold whitespace-nowrap">ថ្ងៃចូលរៀន</th>
                  <th className="border border-[#07244f] py-2 px-1 text-center font-bold bg-[#1757ad] text-white whitespace-nowrap">ថ្ងៃបានបង់</th>
                  {sheetMode === 'a4' && (
                    <>
                      <th className="border border-[#07244f] py-2 px-1 text-center font-bold bg-[#1757ad] text-[#FFDE59] whitespace-nowrap">ទឹកប្រាក់</th>
                      <th className="border border-[#07244f] py-2 px-1 text-center font-bold bg-emerald-700 text-white whitespace-nowrap">ស្ថានភាព</th>
                    </>
                  )}
                  <th className="border border-[#07244f] py-2 px-2 text-center font-bold whitespace-nowrap">ផ្សេងៗ</th>
                  {sheetMode === 'a4' && (
                    <th className="print-hide border border-[#07244f] py-2 px-1 text-center font-bold bg-[#1757ad] text-white whitespace-nowrap">
                      សកម្មភាព
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {allRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={(sheetMode === 'a4' ? 11 : 8) + (!currentClass ? 1 : 0)}
                      className="border border-slate-400/80 py-8 px-4 text-center text-xs font-bold text-slate-500 bg-slate-50/60"
                    >
                      មិនមានទិន្នន័យសិស្សត្រូវនឹងតម្រងទេ (សូមបញ្ចូលសិស្សក្នុងម៉ឺនុយ «បញ្ជីសិស្ស» ជាមុនសិន)
                    </td>
                  </tr>
                ) : (
                  allRows.map((row, idx) => {
                    const { student: st, cls, rec } = row;
                    const dueInfo = isViewingCurrentMonth ? getTuitionDueInfo(st, rec, todayISO) : null;
                    const paidDateStr = rec.paidDate ? formatDisplayDate(rec.paidDate) : '';
                    const noteParts = [];
                    if (sheetMode === 'a4' && rec.receiptNo) noteParts.push(`#${rec.receiptNo}`);
                    if (sheetMode === 'a4' && rec.note) noteParts.push(rec.note);
                    else if (st.other) noteParts.push(st.other);
                    if (sheetMode === 'a4' && dueInfo?.status === 'due_today') noteParts.push('ដល់ថ្ងៃបង់');
                    else if (sheetMode === 'a4' && dueInfo?.status === 'overdue') noteParts.push(`ហួស ${toKhmerNum(dueInfo.diffDays)} ថ្ងៃ`);
                    const statusLabel =
                      rec.status === 'paid' ? 'បានបង់' : rec.status === 'partial' ? 'បង់ខ្លះ' : 'មិនទាន់បង់';
                    const statusCls =
                      rec.status === 'paid'
                        ? 'text-emerald-700 bg-emerald-50/75 font-bold'
                        : rec.status === 'partial'
                          ? 'text-amber-700 bg-amber-50/80 font-bold'
                          : 'text-rose-700 bg-rose-50/75 font-bold';
                    return (
                      <tr key={`${cls.id}-${st.id}`} className="even:bg-[#f8fafd] h-8">
                        <td className="border border-slate-400/80 py-1 px-1 text-center font-bold text-[#0B3673] font-sans whitespace-nowrap">{idx + 1}</td>
                        <td className="border border-slate-400/80 py-1 px-1 text-center font-sans text-[10.5px] text-slate-600 whitespace-nowrap">{st.studentCode || ''}</td>
                        <td className="border border-slate-400/80 py-1 px-2 font-bold text-slate-900 whitespace-nowrap">
                          <span>{st.name}</span>
                          {sheetMode === 'a4' && dueInfo?.status === 'due_today' && (
                            <span className="print-hide inline-block ml-1.5 text-[8.5px] font-bold px-1.5 py-0 rounded bg-amber-100 text-amber-800 border border-amber-300 align-middle">
                              ដល់ថ្ងៃបង់
                            </span>
                          )}
                          {sheetMode === 'a4' && dueInfo?.status === 'overdue' && (
                            <span className="print-hide inline-block ml-1.5 text-[8.5px] font-bold px-1.5 py-0 rounded bg-rose-100 text-rose-700 border border-rose-300 align-middle">
                              ហួស {toKhmerNum(dueInfo.diffDays)}ថ្ងៃ
                            </span>
                          )}
                          {sheetMode === 'a4' && dueInfo?.status === 'due_soon' && dueInfo.nextDueISO && (
                            <span className="print-hide inline-block ml-1.5 text-[8.5px] font-bold px-1.5 py-0 rounded bg-blue-50 text-[#053463] border border-blue-200 align-middle">
                              ជិតដល់
                            </span>
                          )}
                        </td>
                        <td className="border border-slate-400/80 py-1 px-2 font-sans text-[10.5px] font-semibold text-slate-700 uppercase whitespace-nowrap">{st.englishName || ''}</td>
                        <td className="border border-slate-400/80 py-1 px-1 text-center font-sans font-bold text-[10.5px] whitespace-nowrap">
                          <span className={st.gender === 'ស្រី' ? 'text-rose-600' : 'text-[#0B3673]'}>
                            {st.gender === 'ស្រី' ? 'F' : 'M'}
                          </span>
                        </td>
                        {!currentClass && (
                          <td className="border border-slate-400/80 py-1 px-1.5 text-center text-[10px] text-slate-700 whitespace-nowrap">{cls.name}</td>
                        )}
                        <td className="border border-slate-400/80 py-1 px-1.5 text-center font-sans text-[10px] text-slate-700 whitespace-nowrap">
                          {st.enrollmentDate || st.enrolledAt || ''}
                        </td>
                        <td className="border border-slate-400/80 py-1 px-1.5 text-center font-sans text-[10px] text-slate-800 whitespace-nowrap">
                          {sheetMode === 'a4' ? paidDateStr : ''}
                        </td>
                        {sheetMode === 'a4' && (
                          <>
                            <td className="border border-slate-400/80 py-1 px-1.5 text-center font-sans text-[10.5px] font-bold text-[#053463] whitespace-nowrap">
                              {rec.amountPaid > 0
                                ? formatMoney(rec.amountPaid, rec.currency)
                                : rec.amountDue > 0
                                  ? <span className="text-slate-400 font-normal">0/{formatMoney(rec.amountDue, rec.currency)}</span>
                                  : ''}
                            </td>
                            <td className={`border border-slate-400/80 py-1 px-1.5 text-center text-[10px] whitespace-nowrap ${statusCls}`}>
                              {statusLabel}
                            </td>
                          </>
                        )}
                        <td className="border border-slate-400/80 py-1 px-2 text-center font-sans text-[9.5px] leading-none text-slate-600 whitespace-nowrap">
                          {sheetMode === 'a4' && rec.receiptNo ? (
                            <button
                              type="button"
                              onClick={() => setReceiptRow(row)}
                              className="text-[#0d5ea8] hover:underline font-bold cursor-pointer"
                              title="ចុចដើម្បីមើលបង្កាន់ដៃ"
                            >
                              {noteParts.join(' • ')}
                            </button>
                          ) : (
                            noteParts.join(' • ')
                          )}
                        </td>
                        {sheetMode === 'a4' && (
                          <td className="print-hide border border-slate-400/80 py-1 px-1 text-center whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              {rec.receiptNo ? (
                                <>
                                  {rec.collectedBy && (
                                    <span className="text-[9.5px] text-slate-500" title="អ្នកប្រមូលប្រាក់ (មិនបង្ហាញលើបង្កាន់ដៃ)">
                                      {rec.collectedBy}
                                    </span>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => setReceiptRow(row)}
                                    className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[9.5px] font-bold shadow-2xs cursor-pointer"
                                    title="មើល & បោះពុម្ពបង្កាន់ដៃ A5"
                                  >
                                    <Receipt className="w-3 h-3" />
                                    <span>បង្កាន់ដៃ</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openPayModal(row)}
                                    className="p-0.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-[#0B3673] border border-slate-200 cursor-pointer"
                                    title="កែប្រែការបង់ប្រាក់"
                                  >
                                    <DollarSign className="w-3 h-3" />
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => openPayModal(row)}
                                  className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-lg bg-[#0B3673] hover:bg-[#082856] text-white text-[9.5px] font-bold cursor-pointer"
                                  title="កត់បង់ប្រាក់"
                                >
                                  <DollarSign className="w-3 h-3" />
                                  <span>កត់បង់</span>
                                </button>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
              {sheetMode === 'a4' && allRows.length > 0 && (
                <tfoot>
                  <tr className="bg-[#fef3c7] font-bold text-[#053463] text-[10.5px] h-8">
                    <td colSpan={7 + (!currentClass ? 1 : 0)} className="border border-[#07244f] py-1 px-2.5 text-right whitespace-nowrap">
                      សរុបប្រចាំ{formatKhmerYearMonth(yearMonth)} (បានបង់ {toKhmerNum(viewTotals.paid)}/{toKhmerNum(allRows.length)} នាក់)
                    </td>
                    <td className="border border-[#07244f] py-1 px-1.5 text-center font-sans text-emerald-800 whitespace-nowrap">
                      {[
                        viewTotals.usd > 0 ? formatMoney(viewTotals.usd, 'USD') : '',
                        viewTotals.khr > 0 ? formatMoney(viewTotals.khr, 'KHR') : ''
                      ].filter(Boolean).join(' + ') || '—'}
                    </td>
                    <td className="border border-[#07244f] py-1 px-1.5 text-center text-[10px] text-rose-700 whitespace-nowrap">
                      នៅខ្វះ {toKhmerNum(viewTotals.unpaid + viewTotals.partial)}
                    </td>
                    <td className="border border-[#07244f] py-1 px-2 text-center text-[10px] text-slate-600 whitespace-nowrap">
                      បង់ខ្លះ {toKhmerNum(viewTotals.partial)}
                    </td>
                    <td className="print-hide border border-[#07244f] bg-white" />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>

          {/* Official Signatures (Khmer M1 names + generous 1/3 signing space) */}
          <SheetSignatures
            directorName={directorInfo.name}
            rightTitle="គ្រូទទួលបន្ទុកថ្នាក់"
            rightName={
              currentClass?.teacher && currentClass.teacher !== 'គ្មានគ្រូបង្រៀន'
                ? currentClass.teacher
                : '................................'
            }
          />

          <SheetFooter settings={settings} />
        </div>
      </A4SheetFrame>

      {/* RECORD PAYMENT MODAL */}
      {editingRow && (
        <div className="print-hide fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="fixed inset-0" onClick={() => setEditingRow(null)} />
          <div className="relative bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl z-10 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                កត់ត្រាថ្លៃសិក្សា — {editingRow.student.name}
              </h3>
              <button onClick={() => setEditingRow(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>

            {!isAdmin && (
              <p className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs font-bold text-amber-900">
                សូមយកប្រាក់ដែលប្រមូលបាន ទៅប្រគល់ឱ្យបេឡាធិការ (Cashier){cashierInfo.name ? `៖ ${cashierInfo.name}` : ''}។
              </p>
            )}

            <form onSubmit={handleSavePayment} className="space-y-3 text-xs sm:text-sm">
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">ត្រូវបង់</label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={payForm.amountDue}
                    onChange={e => setPayForm({ ...payForm, amountDue: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">បានបង់</label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={payForm.amountPaid}
                    onChange={e => setPayForm({ ...payForm, amountPaid: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-emerald-300 bg-emerald-50/40 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">រូបិយប័ណ្ណ</label>
                  <select
                    value={payForm.currency}
                    onChange={e => setPayForm({ ...payForm, currency: e.target.value })}
                    className="w-full px-2 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="KHR">KHR (៛)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">វិធីទូទាត់ (Paid by)</label>
                  <select
                    value={payForm.method}
                    onChange={e => setPayForm({ ...payForm, method: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                  >
                    <option value="ABA KHQR">ABA KHQR</option>
                    <option value="ACLEDA / Wing">ACLEDA / Wing</option>
                    <option value="សាច់ប្រាក់ (Cash)">សាច់ប្រាក់ (Cash)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">រយៈពេល (Period)</label>
                  <input
                    type="text"
                    value={payForm.period}
                    onChange={e => setPayForm({ ...payForm, period: e.target.value })}
                    placeholder="ឧ. 1 ខែ (ធ្នូ ២០២៦)"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">ថ្ងៃបង់ប្រាក់ (Paid-Date)</label>
                  <input
                    type="date"
                    value={payForm.paidDate}
                    onChange={e =>
                      setPayForm({
                        ...payForm,
                        paidDate: e.target.value,
                        nextPaidDate: calcNextMonthISO(e.target.value)
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">ថ្ងៃត្រូវបង់លើកក្រោយ</label>
                  <input
                    type="date"
                    value={payForm.nextPaidDate}
                    onChange={e => setPayForm({ ...payForm, nextPaidDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-amber-300 bg-amber-50/40 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">ចំណាំ</label>
                <input
                  type="text"
                  value={payForm.note}
                  onChange={e => setPayForm({ ...payForm, note: e.target.value })}
                  placeholder="ឧ. បញ្ចុះតម្លៃ 10% សិស្សពូកែ..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setEditingRow(null)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold">
                  បោះបង់
                </button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
                  រក្សាទុក & ចេញបង្កាន់ដៃ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* OFFICIAL PRINTABLE SCHOOL RECEIPT (Filled or Blank Template) */}
      {(receiptRow || showBlankReceipt) && (
        <div className="fixed inset-0 z-[1100] flex items-center justify-center p-2 sm:p-4 bg-slate-900/70 backdrop-blur-xs">
          <div
            className="fixed inset-0"
            onClick={() => {
              setReceiptRow(null);
              setShowBlankReceipt(false);
            }}
          />
          <div className="relative bg-[#eef2f7] rounded-3xl max-w-4xl w-full p-3 sm:p-5 shadow-2xl z-10 space-y-3 max-h-[94vh] overflow-y-auto">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-2xl border border-slate-200 px-3.5 py-2.5 shadow-2xs print-hide">
              <div className="min-w-0">
                <span className="font-bold text-sm text-[#053463]">
                  {receiptRow ? `បង្កាន់ដៃបង់ប្រាក់ — ${receiptRow.student.name}` : 'គំរូបង្កាន់ដៃបង់ប្រាក់ទទេ (A5 ផ្ដេក)'}
                </span>
                {!cashierInfo.name && (
                  <p className="text-[10.5px] text-amber-700 font-semibold mt-0.5">
                    មិនទាន់កំណត់បេឡាធិការ (Cashier) — សូមជ្រើសតួនាទី «គណនេយ្យករ / បេឡាធិការសាលា» ក្នុងម៉ឺនុយ «គ្រូបង្រៀន &amp; គណនី»។
                  </p>
                )}
                {isAdmin && (
                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                    {['paymentQrKhr', 'paymentQrUsd'].map(key => {
                      const label = key === 'paymentQrKhr' ? 'QR រៀល (៛)' : 'QR ដុល្លារ ($)';
                      return (
                        <label
                          key={key}
                          className="cursor-pointer inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-[10px] font-bold text-[#053463] border border-slate-200 transition"
                        >
                          <span>{settings[key] ? `ប្តូរ ${label}` : `+ ដាក់ ${label}`}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={e => {
                              const file = e.target.files?.[0];
                              if (!file || !file.type.startsWith('image/')) return;
                              const reader = new FileReader();
                              reader.onload = () => {
                                const next = { ...settings, [key]: String(reader.result || '') };
                                saveSchoolSettings(next);
                                setLocalSettings(next);
                              };
                              reader.readAsDataURL(file);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <ExportButtons
                  filename={
                    receiptRow
                      ? `RSR_Receipt_${receiptRow.student.name}_${yearMonth}`
                      : 'RSR_Receipt_Blank'
                  }
                  target=".rsr-receipt-sheet"
                  orientation="landscape"
                  paperSize="a5"
                  compact
                />
                <button
                  onClick={() => {
                    setReceiptRow(null);
                    setShowBlankReceipt(false);
                  }}
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <A4SheetFrame
              title={receiptRow ? `បង្កាន់ដៃ — ${receiptRow.student.name}` : 'គំរូបង្កាន់ដៃទទេ'}
              subtitle="ទំហំ A5 ផ្ដេក"
              orientation="landscape"
              paperSize="a5"
              targetSelector=".rsr-receipt-sheet"
              filename={
                receiptRow
                  ? `RSR_Receipt_${receiptRow.student.name}_${yearMonth}`
                  : 'RSR_Receipt_Blank'
              }
            >
              <TuitionReceiptSheet
                className="rsr-receipt-sheet"
                student={receiptRow?.student || null}
                cls={receiptRow?.cls || null}
                rec={receiptRow?.rec || null}
                settings={settings}
                cashierName={cashierInfo.name}
                yearMonth={yearMonth}
                blank={!receiptRow}
                canUploadQr={isAdmin}
                onSettingsUpdated={setLocalSettings}
              />
            </A4SheetFrame>
          </div>
        </div>
      )}
    </div>
  );
}
