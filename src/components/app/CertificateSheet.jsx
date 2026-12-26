import React, { useLayoutEffect, useRef } from 'react';
import { getKhmerLunarSolar } from '../../utils/khmerDate';
import { toKhmerNum } from '../../data/schoolData';
import ministryLogo from '../../assets/school/ministry-logo.webp';
import borderMaroon from '../../assets/school/border-maroon.webp';
import borderGold from '../../assets/school/border-gold.webp';
import borderGoldFull from '../../assets/school/border-gold-full.webp';
import borderBlue from '../../assets/school/border-blue.webp';

/** The school's own border pictures (A4 landscape). `low`: a crest on top pushes the heading down. */
export const CERT_BORDERS = [
  { id: 'maroon', label: 'ក្រហមទុំ', src: borderMaroon },
  { id: 'gold', label: 'មាសក្បាច់ភ្ញីទេស', src: borderGold, low: true },
  { id: 'gold-full', label: 'មាសពេញ', src: borderGoldFull, low: true },
  { id: 'blue', label: 'ខៀវ', src: borderBlue }
];

const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const parts = iso => (/^\d{4}-\d{2}-\d{2}/.test(iso || '') ? iso.slice(0, 10).split('-') : null);
const dateEn = iso => {
  const p = parts(iso);
  return p ? `${MONTHS_EN[Number(p[1]) - 1]} ${p[2]}, ${p[0]}` : '....................';
};
const dateKh = iso => {
  const p = parts(iso);
  return p ? toKhmerNum(`${p[2]}-${p[1]}-${p[0]}`) : '....................';
};
const latinDigits = text => String(text || '').replace(/[០-៩]/g, d => '០១២៣៤៥៦៧៨៩'.indexOf(d));

/** One line of text that gets smaller when it is too long for its column. */
function Line({ children, className = '' }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const fit = () => {
      const el = ref.current;
      if (!el) return;
      el.style.fontSize = '';
      if (el.scrollWidth <= el.clientWidth + 1) return;
      const size = parseFloat(window.getComputedStyle(el).fontSize);
      el.style.fontSize = `${Math.max(size * 0.6, (size * el.clientWidth) / el.scrollWidth - 0.1)}px`;
    };
    fit();
    let live = true;
    document.fonts?.ready?.then(() => live && fit()).catch(() => {});
    return () => { live = false; };
  });
  return <p ref={ref} className={`rsr-cert-line ${className}`}>{children}</p>;
}

/**
 * Full A4 landscape certificate in the school's own printed layout: ornamental Khmer border, national heading,
 * English text on the left, Khmer on the right, photo in the middle. Signatures and stamps are left blank on purpose.
 */
export default function CertificateSheet({ kind, student, className, academicYear, form, school, emblem, director, teacherName }) {
  const V = ({ children }) => <b className="rsr-cert-value">{children}</b>;
  const completion = kind === 'completion';
  const border = CERT_BORDERS.find(b => b.id === form.border) || CERT_BORDERS[completion ? 0 : 1];
  const titleKh = { completion: 'វិញ្ញាបនបត្របញ្ជាក់ការសិក្សា', honor: 'ប័ណ្ណសរសើរ', attendance: 'ប័ណ្ណសរសើរវត្តមានល្អ' }[kind];
  const titleEn = { completion: 'CERTIFICATE OF COMPLETION', honor: 'CERTIFICATE OF APPRECIATION', attendance: 'PERFECT ATTENDANCE AWARD' }[kind];
  const female = student?.gender === 'ស្រី';
  const nameKh = student?.name || '..............................';
  const nameEn = student?.englishName?.toUpperCase() || '..............................';
  const { lunar, solar } = getKhmerLunarSolar(form.issueDate);

  return (
    <div className={`rsr-cert-page ${border.low ? 'is-low' : ''}`}>
      <img src={border.src} alt="" className="rsr-cert-border" />
      <img src="./logo.png" alt="" className="rsr-cert-watermark" />

      <div className="rsr-cert-head">
        <div className="rsr-cert-org">
          {form.showOffice && (
            <>
              <div className="rsr-cert-logo"><img src={emblem || ministryLogo} alt="" /></div>
              <p className="font-m1 rsr-cert-org-kh">មន្ទីរអប់រំ យុវជន និងកីឡាខេត្តត្បូងឃ្មុំ</p>
              <p className="rsr-cert-org-en">TBOUNG KHMUM PROVINCIAL OFFICE<br />OF EDUCATION, YOUTH AND SPORT</p>
            </>
          )}
        </div>
        <div className="rsr-cert-nation">
          <p className="font-m1">ព្រះរាជាណាចក្រកម្ពុជា</p>
          <p className="rsr-cert-nation-en">KINGDOM OF CAMBODIA</p>
          <p className="font-m1">ជាតិ សាសនា ព្រះមហាក្សត្រ</p>
          <p className="rsr-cert-nation-en">NATION RELIGION KING</p>
        </div>
        <div className="rsr-cert-org">
          <div className="rsr-cert-logo"><img src="./logo.png" alt="" /></div>
          <p className="font-m1 rsr-cert-org-kh">{school.kh}</p>
          <p className="rsr-cert-org-en">{school.en}</p>
        </div>
      </div>

      <p className="font-m1 rsr-cert-title">{titleKh}</p>
      <p className="rsr-cert-title-en">{titleEn}</p>

      <div className="rsr-cert-cols">
        <div className="rsr-cert-en">
          <Line className="rsr-cert-lead">THE DIRECTOR OF {school.en}</Line>
          {completion ? (
            <>
              <Line>Certifies that: <V>{nameEn}</V> &nbsp;Sex: <V>{student ? (female ? 'Female' : 'Male') : '........'}</V></Line>
              <Line>Date of Birth: <V>{dateEn(student?.dob)}</V></Line>
              <Line>Has successfully completed the <V>{form.courseEn || '....................'}</V></Line>
              <Line>in <V>{form.subjects || '....................'}</V></Line>
              <Line>From: <V>{dateEn(form.from)}</V> To <V>{dateEn(form.to)}</V></Line>
              <Line>This Certificate is to be used for official purposes.</Line>
            </>
          ) : (
            <>
              <Line>Proudly presents this award to: <V>{nameEn}</V></Line>
              <Line>Sex: <V>{student ? (female ? 'Female' : 'Male') : '........'}</V> &nbsp;Date of Birth: <V>{dateEn(student?.dob)}</V></Line>
              <Line>Class: <V>{className || '..........'}</V> &nbsp;Academic Year: <V>{latinDigits(academicYear)}</V></Line>
              <Line>In recognition of <V>{form.reasonEn}</V></Line>
              <Line>We wish the student continued success.</Line>
            </>
          )}
        </div>
        <div className="rsr-cert-kh">
          <Line className="font-m1 rsr-cert-lead">នាយក{school.kh}</Line>
          {completion ? (
            <>
              <Line>បញ្ជាក់ថាឈ្មោះ៖ <V>{nameKh}</V> &nbsp;ភេទ៖ <V>{student?.gender || '........'}</V></Line>
              <Line>កើតថ្ងៃទី៖ <V>{dateKh(student?.dob)}</V></Line>
              <Line>បានបញ្ចប់<V>{form.courseKh || '....................'}</V>ដោយជោគជ័យ</Line>
              <Line>ផ្នែក៖ <V>{form.subjects || '....................'}</V></Line>
              <Line>ដែលប្រព្រឹត្តទៅនៅថ្ងៃទី <V>{dateKh(form.from)}</V> ដល់ <V>{dateKh(form.to)}</V></Line>
              <Line>វិញ្ញាបនបត្រនេះចេញឱ្យសាមីខ្លួនប្រើប្រាស់តាមការដែលអាចប្រើបាន។</Line>
            </>
          ) : (
            <>
              <Line>សូមប្រគល់ប័ណ្ណសរសើរជូនសិស្សឈ្មោះ៖ <V>{nameKh}</V></Line>
              <Line>ភេទ៖ <V>{student?.gender || '........'}</V> &nbsp;កើតថ្ងៃទី៖ <V>{dateKh(student?.dob)}</V></Line>
              <Line>ថ្នាក់៖ <V>{className || '..........'}</V> &nbsp;ឆ្នាំសិក្សា៖ <V>{toKhmerNum(academicYear)}</V></Line>
              <Line><V>{form.reasonKh}</V></Line>
              <Line>សូមជូនពរឱ្យសិស្សទទួលបានជោគជ័យបន្តទៀតក្នុងការសិក្សា។</Line>
            </>
          )}
        </div>
      </div>

      <div className="rsr-cert-foot">
        <div className="rsr-cert-sign">
          <p className="rsr-cert-date-en">Tboung Khmum, {dateEn(form.issueDate)}</p>
          <p className="rsr-cert-role-en">Director</p>
          <p className="rsr-cert-name rsr-cert-name-en">{director?.englishName?.toUpperCase() || director?.name || ''}</p>
        </div>
        <div className="rsr-cert-photo-box">
          <div className="rsr-cert-photo" style={student?.photo ? { backgroundImage: `url("${student.photo}")` } : undefined}>
            {!student?.photo && <span>រូបថត ៤×៦</span>}
          </div>
          <p>N° {form.number || student?.studentCode || '..............'}</p>
        </div>
        <div className="rsr-cert-sign">
          <p>{lunar}</p>
          <p>{solar}</p>
          <p className="font-m1 rsr-cert-role-kh">{completion ? 'គ្រូបង្ហាត់' : 'គ្រូទទួលបន្ទុកថ្នាក់'}</p>
          <p className="font-m1 rsr-cert-name">{teacherName || '........................'}</p>
        </div>
      </div>
    </div>
  );
}
