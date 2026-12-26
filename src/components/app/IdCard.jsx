import React, { useMemo } from 'react';
import { BookOpen, Camera } from 'lucide-react';
import { KHMER_MONTHS, toKhmerNum } from '../../data/schoolData';
import { qrImage } from '../../utils/qrCode';

/**
 * Official school ID card after the school's sample: upright, real CR80 size (54 × 85.6 mm), front and
 * back side by side so the pair can be printed on one side of the paper, cut, folded and laminated.
 * All sizes are in mm/pt (see `.rsr-idcard` in index.css), so screen, print and PDF match.
 */

const STUDENT_RULES = [
  'កាតនេះជាកម្មសិទ្ធិរបស់សាលា មិនអាចឱ្យអ្នកដទៃប្រើបានទេ។',
  'សិស្សត្រូវពាក់កាតនេះ ពេលនៅក្នុងបរិវេណសាលា។',
  'បើបាត់កាត សូមជូនដំណឹងដល់សាលាជាបន្ទាន់។'
];

const STAFF_RULES = [
  'កាតនេះជាកម្មសិទ្ធិរបស់សាលា មិនអាចឱ្យអ្នកដទៃប្រើបានទេ។',
  'បុគ្គលិកត្រូវពាក់កាតនេះ ពេលបំពេញការងារ។',
  'ត្រូវប្រគល់កាតជូនសាលាវិញ ពេលឈប់បម្រើការងារ។'
];

const isoParts = value => /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value || ''));

function dayMonthYear(value, separator) {
  const iso = isoParts(value);
  return iso ? [iso[3], iso[2], iso[1]].join(separator) : String(value || '');
}

function khmerDate(value) {
  const iso = isoParts(value);
  return iso ? `ថ្ងៃទី${toKhmerNum(iso[3])} ខែ${KHMER_MONTHS[Number(iso[2]) - 1]} ឆ្នាំ${toKhmerNum(iso[1])}` : '';
}

/** The word in the bottom band: the director and office staff are not teachers. */
function bandWord(isStaff, person) {
  if (!isStaff) return 'STUDENT';
  if (person.isDirector) return 'DIRECTOR';
  return /គ្រូ/.test(person.classRole || 'គ្រូ') ? 'TEACHER' : 'STAFF';
}

/** Font size that keeps a line on its row: the full size up to `fits` characters, then smaller. */
const shrink = (text, size, fits) => `${Math.min(size, (size * fits) / Math.max(1, String(text || '').length)).toFixed(2)}pt`;

function Field({ label, value }) {
  return (
    <p className="rsr-idcard-field">
      <span className="rsr-idcard-label">{label}៖ </span>
      <b>{value || '..............'}</b>
    </p>
  );
}

function Photo({ photo, name, onPick }) {
  const inner = photo ? null : (
    <span className="rsr-idcard-nophoto">
      <Camera className="print-hide" style={{ width: '5mm', height: '5mm' }} />
      <span>រូបថត 4×6</span>
    </span>
  );
  // A background image keeps its proportions in html2canvas, which ignores object-fit.
  const style = photo ? { backgroundImage: `url("${photo}")` } : undefined;
  if (!onPick) {
    return <div className="rsr-idcard-photo" style={style} role="img" aria-label={name}>{inner}</div>;
  }
  return (
    <label className="rsr-idcard-photo" style={{ ...style, cursor: 'pointer' }} title="ចុចដើម្បីដាក់ ឬប្តូររូប 4×6">
      {inner}
      <input
        type="file"
        accept="image/*"
        className="sr-only print-hide"
        onChange={e => {
          onPick(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
    </label>
  );
}

export default function IdCard({ kind, person, className, settings, directorName, issueDate, expiryDate, onPickPhoto }) {
  const isStaff = kind === 'staff';
  const rules = isStaff ? STAFF_RULES : STUDENT_RULES;
  const code = (isStaff ? person.staffCode : person.studentCode) || '';
  const word = bandWord(isStaff, person);
  const expiry = dayMonthYear(expiryDate, '-');
  const province = /ខេត្ត\s*(\S+)/.exec(settings.location || '')?.[1] || '';

  // Only what is already printed on the card: a scan must not reveal anything more.
  const qr = useMemo(() => {
    const lines = [settings.schoolCode, `${word} ID: ${code || '-'}`, person.englishName || person.name, `EXP: ${expiry}`];
    return qrImage(lines.join('\n')) || qrImage(lines.slice(0, 2).join('\n'));
  }, [settings.schoolCode, word, code, person.englishName, person.name, expiry]);

  return (
    <div className="rsr-idcard-pair">
      {/* FRONT */}
      <section className="rsr-idcard">
        <div className="rsr-idcard-head">
          <img src="./logo.png" alt="RSR" className="rsr-idcard-logo" />
          <div className="rsr-idcard-school">
            <p className="font-m1 rsr-idcard-school-kh" style={{ fontSize: shrink(settings.schoolNameKh, 6.7, 22) }}>{settings.schoolNameKh}</p>
            <p className="rsr-idcard-school-en" style={{ fontSize: shrink(settings.schoolNameEn, 5.4, 30) }}>{settings.schoolNameEn}</p>
            {province && <p className="font-m1 rsr-idcard-school-place">ខេត្ត{province}</p>}
          </div>
        </div>

        <p className="rsr-idcard-code" style={{ fontSize: shrink(settings.schoolCode, 10, 10) }}>{settings.schoolCode}</p>
        <div className="rsr-idcard-info">
          {isStaff ? (
            <>
              <p className="rsr-idcard-label">តួនាទី៖</p>
              <p className="rsr-idcard-role"><b>{person.classRole || 'គ្រូបង្រៀន'}</b></p>
            </>
          ) : (
            <>
              <Field label="ថ្នាក់" value={String(className || '').replace(/^ថ្នាក់(ទី)?\s*/, '')} />
              <Field label="ភេទ" value={person.gender} />
              <Field label="ឆ្នាំសិក្សា" value={settings.academicYear} />
            </>
          )}
        </div>
        <Photo photo={person.photo} name={person.name} onPick={onPickPhoto} />

        <p className="rsr-idcard-id" style={{ fontSize: shrink(`ID: ${code}`, 8, 13) }}>ID: {code || '.................'}</p>
        <p className="rsr-idcard-name" style={{ fontSize: shrink(person.name, 11.5, 22) }}>{person.name}</p>
        <p className="rsr-idcard-latin" style={{ fontSize: shrink(person.englishName, 8.5, 22) }}>{person.englishName || ''}</p>

        {qr && <img src={qr} alt="QR" className="rsr-idcard-qr" />}
        <p className="rsr-idcard-exp">EXP: {expiry}</p>

        <div className="rsr-idcard-sign">
          <p className="rsr-idcard-date">{province} {khmerDate(issueDate)}</p>
          <p className="font-m1 rsr-idcard-sign-role">នាយកសាលា</p>
          <p className="font-m1 rsr-idcard-sign-name">{directorName}</p>
        </div>

        <div className="rsr-idcard-foot">
          <BookOpen className="rsr-idcard-book" strokeWidth={1.6} />
          <span>{word}</span>
        </div>
      </section>

      {/* BACK */}
      <section className="rsr-idcard">
        <div className="rsr-idcard-strip" />
        <img src="./logo.png" alt="" className="rsr-idcard-watermark" />
        <div className="rsr-idcard-back-body">
          <p className="font-m1 rsr-idcard-back-title">{isStaff ? 'កាតសម្គាល់ខ្លួនបុគ្គលិក' : 'កាតសម្គាល់ខ្លួនសិស្ស'}</p>
          <ol className="rsr-idcard-rules">
            {rules.map((rule, i) => (
              <li key={rule}>
                <span>{toKhmerNum(i + 1)}.</span>
                <span>{rule}</span>
              </li>
            ))}
          </ol>
          <div className="rsr-idcard-return">
            {!isStaff && person.dob && <p>ថ្ងៃកំណើតសិស្ស៖ <b>{toKhmerNum(dayMonthYear(person.dob, '/'))}</b></p>}
            {!isStaff && person.parentPhone && <p>អាណាព្យាបាល៖ <b>{person.parentPhone}</b></p>}
            <p><b>បើរើសបាន សូមប្រគល់មក៖</b></p>
            <p>{settings.location}</p>
            {settings.phone && <p>ទូរសព្ទសាលា៖ <b>{settings.phone}</b></p>}
          </div>
        </div>
        <div className="rsr-idcard-foot rsr-idcard-foot-back">
          <span>{settings.schoolNameEn}</span>
        </div>
      </section>
    </div>
  );
}
