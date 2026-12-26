import React from 'react';
import { Camera } from 'lucide-react';
import { toKhmerNum } from '../../data/schoolData';

/**
 * Official school ID card, real CR80 size (85.6 × 54 mm), front and back side by side so the pair can be
 * printed on one side of the paper, cut, folded in the middle and laminated.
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

function formatDob(value) {
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value || ''));
  return iso ? toKhmerNum(`${iso[3]}/${iso[2]}/${iso[1]}`) : toKhmerNum(value || '');
}

function Field({ label, value }) {
  return (
    <div className="rsr-idcard-field">
      <span className="rsr-idcard-label">{label}</span>
      <span className="rsr-idcard-value">{value || '....................'}</span>
    </div>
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

export default function IdCard({ kind, person, className, settings, directorName, onPickPhoto }) {
  const isStaff = kind === 'staff';
  const rules = isStaff ? STAFF_RULES : STUDENT_RULES;
  const nameSize = String(person.name || '').length > 17 ? '8.5pt' : '10.5pt';

  return (
    <div className="rsr-idcard-pair">
      {/* FRONT */}
      <section className="rsr-idcard">
        <div className="rsr-idcard-head">
          <img src="./logo.png" alt="RSR" className="rsr-idcard-logo" />
          <div className="rsr-idcard-school">
            <p className="font-m1 rsr-idcard-school-kh">{settings.schoolNameKh}</p>
            <p className="rsr-idcard-school-en">{settings.schoolNameEn}</p>
          </div>
        </div>

        <div className="rsr-idcard-body">
          <Photo photo={person.photo} name={person.name} onPick={onPickPhoto} />
          <div className="rsr-idcard-info">
            <p className="font-m1 rsr-idcard-title">{isStaff ? 'កាតសម្គាល់ខ្លួនបុគ្គលិក' : 'កាតសម្គាល់ខ្លួនសិស្ស'}</p>
            <p className="font-m1 rsr-idcard-name" style={{ fontSize: nameSize }}>{person.name}</p>
            <p className="rsr-idcard-latin">{person.englishName || ''}</p>
            {isStaff ? (
              <>
                <Field label="តួនាទី" value={person.classRole || 'គ្រូបង្រៀន'} />
                <Field label="មុខវិជ្ជា" value={person.subject} />
              </>
            ) : (
              <>
                <Field label="ភេទ" value={person.gender} />
                <Field label="ថ្ងៃកំណើត" value={formatDob(person.dob)} />
                <Field label="ថ្នាក់" value={className} />
                <Field label="អត្តលេខ" value={person.studentCode} />
              </>
            )}
          </div>
        </div>

        <div className="rsr-idcard-foot">
          <span className="rsr-idcard-foot-en">{isStaff ? 'STAFF ID CARD' : 'STUDENT ID CARD'}</span>
          <span>ឆ្នាំសិក្សា {settings.academicYear}</span>
        </div>
      </section>

      {/* BACK */}
      <section className="rsr-idcard rsr-idcard-back">
        <div className="rsr-idcard-strip" />
        <img src="./logo.png" alt="" className="rsr-idcard-watermark" />
        <div className="rsr-idcard-back-body">
          <p className="font-m1 rsr-idcard-back-title">សេចក្តីណែនាំ</p>
          <ol className="rsr-idcard-rules">
            {rules.map((rule, i) => (
              <li key={rule}>
                <span>{toKhmerNum(i + 1)}.</span>
                <span>{rule}</span>
              </li>
            ))}
          </ol>
          <div className="rsr-idcard-back-cols">
            <div className="rsr-idcard-return">
              <p><b>បើរើសបាន សូមប្រគល់មក៖</b></p>
              <p>{settings.location}</p>
              {settings.phone && <p>ទូរសព្ទសាលា៖ {settings.phone}</p>}
              {!isStaff && person.parentPhone && <p>អាណាព្យាបាល៖ {person.parentPhone}</p>}
            </div>
            <div className="rsr-idcard-sign">
              <p>នាយកសាលា</p>
              <p className="font-m1 rsr-idcard-sign-name">{directorName}</p>
            </div>
          </div>
        </div>
        <div className="rsr-idcard-foot rsr-idcard-foot-center">
          <span className="rsr-idcard-foot-en">{settings.schoolNameEn}</span>
        </div>
      </section>
    </div>
  );
}
