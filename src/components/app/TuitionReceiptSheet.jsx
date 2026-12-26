import React from 'react';
import { QrCode, Upload, Check } from 'lucide-react';
import {
  formatKhmerYearMonth,
  getTodayISO,
  saveSchoolSettings
} from '../../data/schoolData';

function addOneMonthISO(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
  const [y, m, d] = iso.split('-').map(Number);
  const nextMonth = m === 12 ? 1 : m + 1;
  const nextYear = m === 12 ? y + 1 : y;
  const maxDay = new Date(nextYear, nextMonth, 0).getDate();
  const clampedDay = Math.min(d, maxDay);
  return `${nextYear}-${String(nextMonth).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
}

function splitDateParts(raw) {
  if (!raw) return { dd: '......', mm: '......', yyyy: '202...' };
  const s = String(raw).trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return { dd: m[3], mm: m[2], yyyy: m[1] };
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return { dd: String(m[1]).padStart(2, '0'), mm: String(m[2]).padStart(2, '0'), yyyy: m[3] };
  return { dd: s, mm: '', yyyy: '' };
}

function formatMoneyText(amount, currency = 'USD') {
  const n = Number(amount || 0);
  if (!n) return '';
  if (currency === 'KHR') return `${n.toLocaleString()} ៛`;
  return `$${n.toFixed(2)}`;
}

function CheckBox({ checked, label }) {
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap">
      <span
        className={`inline-flex items-center justify-center w-4 h-4 rounded-[3px] border-[1.5px] ${
          checked
            ? 'border-[#053463] bg-[#053463] text-white'
            : 'border-slate-700 bg-white'
        }`}
      >
        {checked && <Check className="w-3 h-3 stroke-[3]" />}
      </span>
      <span className="font-semibold text-slate-900">{label}</span>
    </span>
  );
}

function DottedField({ labelKm, labelEn, value = '', className = '', valueClass = '' }) {
  return (
    <div className={`flex items-end gap-1.5 min-w-0 ${className}`}>
      <span className="whitespace-nowrap text-slate-900 shrink-0 leading-[1.6]">
        {labelKm}{' '}
        {labelEn && <span className="font-tnr font-semibold text-slate-800">{labelEn}</span>}
      </span>
      <span className="relative flex-1 min-w-[44px] border-b border-dotted border-slate-600 px-1.5 pb-0.5 text-center whitespace-nowrap">
        <span
          className={`rsr-dotted-value inline-block leading-[1.7] ${
            value ? 'text-[#053463] font-bold' : 'text-transparent select-none'
          } ${valueClass}`}
        >
          {value || '.'}
        </span>
      </span>
    </div>
  );
}

function DateDotted({ labelKm, labelEn, value = '', className = '' }) {
  const hasVal = Boolean(value);
  const parts = splitDateParts(value);
  return (
    <div className={`flex items-end gap-1.5 min-w-0 ${className}`}>
      <span className="whitespace-nowrap text-slate-900 shrink-0 leading-[1.6]">
        {labelKm}{' '}
        {labelEn && <span className="font-tnr font-semibold text-slate-800">{labelEn}</span>}
      </span>
      <span className="relative flex-1 min-w-[96px] border-b border-dotted border-slate-600 px-1 pb-0.5 text-center whitespace-nowrap">
        <span className="rsr-dotted-value inline-block font-tnr text-[12px] font-bold text-[#053463] leading-[1.7]">
          {hasVal ? `${parts.dd} / ${parts.mm} / ${parts.yyyy}` : '.... / .... / 202...'}
        </span>
      </span>
    </div>
  );
}

/**
 * TuitionReceiptSheet
 * Official RSR Printable Tuition Payment Receipt matching the school's daily paper receipt book:
 * - Logo, School Name, Motto, Hotline, Navy Pill Address Banner
 * - Crimson title "បង្កាន់ដៃបង់ប្រាក់ / RECEIPT" + Receipt Serial №
 * - Faint centered RSR watermark logo
 * - All exact daily fields (Name, Sex checkboxes, ID, Book, Room, Time, Started/Paid/Next date, Cash, Period, Paid by, Total Cash, Others)
 * - Exact Khmer/English non-refundable & no-scratch policy notice + 1$ = 4 000៛
 * - Real uploadable KHR/USD QR payment images + Hotline account + Cashier signature
 */
export default function TuitionReceiptSheet({
  className = 'rsr-receipt-sheet',
  student = null,
  cls = null,
  rec = null,
  settings = {},
  cashierName = '',
  yearMonth = '',
  blank = false,
  canUploadQr = false,
  onSettingsUpdated = null
}) {
  const isBlank = blank || !student;
  const paidDate = isBlank ? '' : rec?.paidDate || getTodayISO();
  const nextPaidDate = isBlank ? '' : rec?.nextPaidDate || addOneMonthISO(paidDate);
  const startDate = isBlank ? '' : student?.enrollmentDate || student?.enrolledAt || '';
  const cashText = isBlank ? '' : formatMoneyText(rec?.amountPaid, rec?.currency);
  const equivText =
    !isBlank && rec?.amountPaid > 0 && rec?.currency === 'USD'
      ? ` (${(Number(rec.amountPaid) * 4000).toLocaleString()} ៛)`
      : '';
  const periodText = isBlank
    ? ''
    : rec?.period || `1 ខែ (${formatKhmerYearMonth(yearMonth || getTodayISO().slice(0, 7))})`;
  const receiptSerial = isBlank ? 'RSR_______' : rec?.receiptNo || 'RSR-001';
  const studentDisplay = isBlank
    ? ''
    : [student?.name, student?.englishName ? `(${String(student.englishName).toUpperCase()})` : '']
        .filter(Boolean)
        .join(' ');
  const isMale = !isBlank && student?.gender === 'ប្រុស';
  const isFemale = !isBlank && student?.gender === 'ស្រី';
  const hotlineText = settings.phone || '(088) 7 444 333  (096) 7 444 333';
  const qrHotline = settings.paymentHotline || '096 7 444 333';
  const qrAccountName = settings.paymentAccountName || 'Rin Saran';
  // Strictly show ONLY the assigned School Accountant/Cashier name (NEVER homeroom teacher)
  const cashierDisplay = isBlank ? '' : cashierName || '';

  const handleQrFile = (field) => (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const next = { ...settings, [field]: String(reader.result || '') };
      saveSchoolSettings(next);
      if (onSettingsUpdated) onSettingsUpdated(next);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <article
      className={`${className} print-sheet relative bg-white mx-auto w-[210mm] min-h-[140mm] max-w-full rounded-xl print:rounded-none border-2 border-[#0B3673]/30 print:border print:border-slate-400 shadow-[0_12px_36px_rgba(5,52,99,0.14)] print:shadow-none px-7 py-4 font-doc-body text-[11.5px] text-slate-900 overflow-hidden flex flex-col justify-between`}
    >
      {/* Subtle Centered RSR Logo Watermark */}
      <img
        src="./logo.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none absolute left-1/2 top-[53%] -translate-x-1/2 -translate-y-1/2 w-[215px] h-[215px] object-contain opacity-[0.075]"
      />

      <div className="relative z-10 space-y-2.5">
        {/* Top School Crest + Name + Motto + Phone */}
        <header className="flex flex-row items-center justify-between gap-3">
          <div className="w-[74px] h-[74px] rounded-full p-1 bg-white border border-[#053463]/20 ring-2 ring-[#d4a017]/65 shrink-0 flex items-center justify-center">
            <img src="./logo.png" alt="RSR Logo" className="w-full h-full object-contain" />
          </div>

          <div className="flex-1 text-center min-w-0 space-y-0.5">
            <p className="font-m1 text-[21px] text-[#053463] leading-[1.55] whitespace-nowrap">
              {settings.schoolNameKh || 'សាលាចំណេះទូទៅ អ.អេស.អ'}
            </p>
            <p className="font-tnr font-bold text-[13px] tracking-[0.06em] text-[#0B3673] whitespace-nowrap">
              {settings.schoolNameEn || 'R.S.R General Education School'}
            </p>
            <p className="font-doc-body text-[11px] font-bold text-[#053463] tracking-wide">
              វិន័យ សីលធម៌ គុណភាព គុណធម៌
            </p>
            <p className="font-tnr text-[11.5px] font-bold text-slate-800">
              Tel: {hotlineText}
            </p>
          </div>

          <div className="w-[74px] shrink-0" />
        </header>

        {/* Navy Pill Address Banner (generous vertical clearance for Khmer subscripts in PNG/PDF export) */}
        <div className="rounded-[999px] bg-[#0B3673] text-white min-h-[36px] pt-1.5 pb-2 px-6 flex items-center justify-center text-center shadow-sm">
          <p className="rsr-pill-khmer font-m1 text-[11.5px] leading-[1.85] tracking-normal">
            អាសយដ្ឋាន៖ {settings.location || 'ភូមិត្រពាំងធំ ឃុំស្រឡប់ ស្រុកត្បូងឃ្មុំ ខេត្តត្បូងឃ្មុំ'}
          </p>
        </div>

        {/* Crimson Title & Receipt Serial Number */}
        <div className="relative flex items-center justify-center pt-0.5 pb-1">
          <h2 className="font-m1 text-[19px] text-[#b91c1c] leading-[1.7] tracking-normal text-center">
            បង្កាន់ដៃបង់ប្រាក់{' '}
            <span className="font-tnr font-bold text-[19px] tracking-wide">/ RECEIPT</span>
          </h2>
          <div className="absolute right-0 top-1/2 -translate-y-1/2 text-right">
            <span className="rsr-export-lift inline-flex items-center font-tnr font-bold text-[15px] text-[#b91c1c] tracking-wider bg-rose-50/70 border border-rose-200/80 rounded-lg px-2.5 pt-0.5 pb-1 leading-none">
              {receiptSerial}
            </span>
          </div>
        </div>

        {/* Dotted Form Fields (Exact Daily School Receipt Layout) */}
        <div className="space-y-2 pt-0.5 text-[11.5px]">
          {/* Row 1: Name | Sex Checkboxes | Card ID */}
          <div className="flex items-baseline gap-3">
            <DottedField labelKm="សិស្សឈ្មោះ" labelEn="Name" value={studentDisplay} className="flex-[1.9]" />
            <div className="flex items-center gap-2 whitespace-nowrap shrink-0">
              <span>ភេទ <span className="font-tnr font-semibold">Sex</span></span>
              <CheckBox checked={isMale} label="ប្រុស" />
              <CheckBox checked={isFemale} label="ស្រី" />
            </div>
            <DottedField labelKm="លេខកាត" labelEn="ID" value={isBlank ? '' : student?.studentCode || ''} className="w-[125px] shrink-0" valueClass="font-tnr" />
          </div>

          {/* Row 2: Book | Room | Time */}
          <div className="flex items-baseline gap-3">
            <DottedField labelKm="សៀវភៅសិក្សា" labelEn="Book" value={isBlank ? '' : cls?.courseBook || cls?.name || ''} className="flex-[1.5]" />
            <DottedField labelKm="បន្ទប់" labelEn="Room" value={isBlank ? '' : cls?.room || ''} className="flex-1" valueClass="font-tnr" />
            <DottedField labelKm="ម៉ោងសិក្សា" labelEn="Time" value={isBlank ? '' : cls?.timeLabel || cls?.shift || ''} className="flex-[1.1]" valueClass="font-tnr" />
          </div>

          {/* Row 3: Started-Date | Paid-Date */}
          <div className="flex items-baseline gap-4">
            <DateDotted labelKm="ថ្ងៃចូលរៀន" labelEn="Started-Date" value={startDate} className="flex-1" />
            <DateDotted labelKm="ថ្ងៃបានបង់" labelEn="Paid-Date" value={paidDate} className="flex-1" />
          </div>

          {/* Row 4: Next paid-date | Cash */}
          <div className="flex items-baseline gap-4">
            <DateDotted labelKm="ថ្ងៃត្រូវបង់លើកក្រោយ" labelEn="Next paid-date" value={nextPaidDate} className="flex-[1.25]" />
            <DottedField
              labelKm="ទឹកប្រាក់"
              labelEn="Cash"
              value={cashText}
              className="flex-1"
              valueClass="font-tnr text-[12.5px] text-emerald-800"
            />
          </div>

          {/* Row 5: Period | Paid by | Total Cash */}
          <div className="flex items-baseline gap-3">
            <DottedField labelKm="រយៈពេល" labelEn="Period" value={periodText} className="flex-[1.15]" />
            <DottedField labelKm="បង់តាមរយៈ" labelEn="Paid by" value={isBlank ? '' : rec?.method || ''} className="flex-1" />
            <DottedField
              labelKm="សរុបទឹកប្រាក់"
              labelEn="Total Cash"
              value={cashText ? `${cashText}${equivText}` : ''}
              className="flex-[1.2]"
              valueClass="font-tnr text-[12px] text-[#b91c1c]"
            />
          </div>

          {/* Row 6: Others */}
          <DottedField labelKm="ផ្សេងៗ" labelEn="Others" value={isBlank ? '' : rec?.note || ''} />
        </div>

        {/* Exact Official Policy Notice */}
        <div className="pt-1.5 text-[10.5px] leading-[1.6] text-slate-900 space-y-0.5 border-t border-dashed border-slate-300">
          <div className="flex items-start gap-2">
            <span className="font-bold text-[#b91c1c] shrink-0">បញ្ជាក់៖</span>
            <div className="space-y-0.5">
              <p>
                - ប្រាក់ដែលបង់រួច មិនអាចដកវិញបានឡើយ។{' '}
                <span className="font-tnr font-bold text-[#b91c1c]">Cash of payment is non-refundable.</span>
              </p>
              <p>
                - មុននឹងទទួល សូមពិនិត្យមើលបង្កាន់ដៃ (បង្កាន់ដៃដែលត្រឹមត្រូវគឺគ្មានការកោសលុប)។
                <br />
                <span className="font-tnr font-bold text-[#b91c1c]">
                  Before receiving, please check the receipt (the correct receipt is not scratched.)
                </span>
              </p>
              <p className="font-semibold text-[#053463]">
                - អត្រាប្តូរប្រាក់ <span className="font-tnr font-bold">1$ = 4 000</span> រៀល ។
              </p>
            </div>
          </div>
        </div>

        {/* Bottom QR Codes + Hotline Account + Cashier Signature */}
        <div className="pt-2 flex flex-row items-end justify-between gap-4">
          {/* Left: KHR & USD QR Codes + Hotline Account */}
          <div className="flex items-end gap-2.5">
            {[
              { key: 'paymentQrKhr', label: 'QR រៀល (៛)', badge: '៛' },
              { key: 'paymentQrUsd', label: 'QR ដុល្លារ ($)', badge: '$' }
            ].map(slot => {
              const imgSrc = settings[slot.key];
              return (
                <div key={slot.key} className="text-center space-y-1">
                  <div className="w-[78px] h-[78px] rounded-xl border border-slate-300 bg-white p-1 flex items-center justify-center overflow-hidden shadow-2xs relative group">
                    {imgSrc ? (
                      <img src={imgSrc} alt={slot.label} className="w-full h-full object-contain rounded-lg" />
                    ) : (
                      <div className="flex flex-col items-center justify-center text-slate-400 gap-0.5">
                        <QrCode className="w-7 h-7" />
                        <span className="text-[8.5px] font-bold">{slot.label}</span>
                      </div>
                    )}
                    {canUploadQr && (
                      <label
                        className="print-hide cursor-pointer absolute inset-0 bg-[#053463]/70 text-white text-[9px] font-bold flex flex-col items-center justify-center gap-0.5 opacity-0 group-hover:opacity-100 transition"
                        title={`បញ្ចូល ${slot.label}`}
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{imgSrc ? 'ប្តូរ QR' : 'ដាក់ QR'}</span>
                        <input type="file" accept="image/*" onChange={handleQrFile(slot.key)} className="hidden" />
                      </label>
                    )}
                  </div>
                </div>
              );
            })}

            <div className="text-[11px] leading-[1.55] pb-1 text-[#053463]">
              <p className="font-bold">លេខទាន់ចិត្ត</p>
              <p className="font-tnr font-bold text-[13px] tracking-wide">{qrHotline}</p>
              <p className="font-tnr font-bold text-[12px] text-slate-800">{qrAccountName}</p>
            </div>
          </div>

          {/* Right: Date + Cashier / Receiver Signature */}
          <div className="w-[215px] text-center space-y-1 shrink-0 pb-0.5">
            <DateDotted labelKm="" labelEn="Date:" value={paidDate} className="justify-center" />
            <p className="font-tnr font-bold text-[12.5px] text-[#053463]">
              Cashier / Receiver
            </p>
            <div className="h-[34px]" />
            <p className="font-m1 text-[12px] text-[#0B3673] leading-[1.4] pl-[20%]">
              {cashierDisplay || '........................'}
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}
