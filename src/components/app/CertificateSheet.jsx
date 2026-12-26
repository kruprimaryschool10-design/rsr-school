import React, { useLayoutEffect, useRef } from 'react';
import { getKhmerLunarSolar } from '../../utils/khmerDate';
import { toKhmerNum } from '../../data/schoolData';

const MAROON = '#8f2f3a';

// One 24 x 12 piece of the Khmer-style scroll border; it is mirrored and repeated around the page
const SCROLL = `
<path d='M12 10.9C7 11.6 1.6 9.6 1.7 5.6C1.8 2.6 5 1 7.2 2.6C9.1 4 8.5 7 6.2 7.1C4.6 7.2 3.9 5.4 5.2 4.7' fill='none' stroke='${MAROON}' stroke-width='.95' stroke-linecap='round'/>
<path d='M7.6 2.6C8.4 1 10 .7 11.4 1.3C10.6 2.8 9.2 3.4 7.6 2.6ZM8.5 5.4C10 4.6 11 5.4 11.2 6.6C9.8 7.2 8.7 6.6 8.5 5.4ZM5.4 9.9C6 8.6 7.6 8.2 9 8.9C8.2 10.2 6.8 10.6 5.4 9.9ZM1.8 5C.6 4.4 0 3 .2 1.4C1.8 1.8 2.6 3.2 1.8 5ZM2.2 7.8C1 8 .2 9 0 10.6C1.6 10.6 2.8 9.6 2.2 7.8Z' fill='${MAROON}'/>`;
const FLOWER = (x, y, s = 1) => `<g transform='translate(${x} ${y}) scale(${s})' fill='${MAROON}'>
<path d='M0 -3.4C1.2 -2.4 1.2 -1.2 0 0C-1.2 -1.2 -1.2 -2.4 0 -3.4ZM0 3.4C1.2 2.4 1.2 1.2 0 0C-1.2 1.2 -1.2 2.4 0 3.4ZM-3.4 0C-2.4 -1.2 -1.2 -1.2 0 0C-1.2 1.2 -2.4 1.2 -3.4 0ZM3.4 0C2.4 -1.2 1.2 -1.2 0 0C1.2 1.2 2.4 1.2 3.4 0Z'/>
<circle r='.75' fill='#fff'/></g>`;
const TILE = `<g>${SCROLL}<g transform='matrix(-1 0 0 1 24 0)'>${SCROLL}</g>${FLOWER(12, 5.6, 0.95)}</g>`;

function buildBorder() {
  const band = 12;
  const x0 = 6;
  const y0 = 6;
  const w = 285;
  const h = 198;
  const strip = (length, count) =>
    Array.from({ length: count }, (_, i) => {
      const step = length / count;
      return `<g transform='translate(${i * step} 0) scale(${step / 24} 1)'>${TILE}</g>`;
    }).join('');
  const top = strip(w - band * 2, 11);
  const side = strip(h - band * 2, 7);
  const corner = (x, y) => `<rect x='${x + 0.7}' y='${y + 0.7}' width='10.6' height='10.6' fill='none' stroke='${MAROON}' stroke-width='.5'/>${FLOWER(x + 6, y + 6, 1.4)}`;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='1188' height='840' viewBox='0 0 297 210'>
<path fill-rule='evenodd' fill='#fbeff0' d='M${x0} ${y0}h${w}v${h}h-${w}zM${x0 + band} ${y0 + band}v${h - band * 2}h${w - band * 2}v-${h - band * 2}z'/>
<g transform='translate(${x0 + band} ${y0})'>${top}</g>
<g transform='translate(${x0 + w - band} ${y0 + h}) rotate(180)'>${top}</g>
<g transform='translate(${x0} ${y0 + h - band}) rotate(-90)'>${side}</g>
<g transform='translate(${x0 + w} ${y0 + band}) rotate(90)'>${side}</g>
${corner(x0, y0)}${corner(x0 + w - band, y0)}${corner(x0, y0 + h - band)}${corner(x0 + w - band, y0 + h - band)}
<g fill='none' stroke='${MAROON}'><rect x='${x0}' y='${y0}' width='${w}' height='${h}' stroke-width='.5'/>
<rect x='${x0 + band}' y='${y0 + band}' width='${w - band * 2}' height='${h - band * 2}' stroke-width='.4'/>
<rect x='${x0 + band + 2}' y='${y0 + band + 2}' width='${w - band * 2 - 4}' height='${h - band * 2 - 4}' stroke-width='1'/></g></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
const BORDER = buildBorder();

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
 * Full A4 landscape certificate in the school's own printed layout: ornamental maroon border, national heading,
 * English text on the left, Khmer on the right, photo in the middle. Signatures and stamps are left blank on purpose.
 */
export default function CertificateSheet({ kind, student, className, academicYear, form, school, emblem, director, teacherName }) {
  const V = ({ children }) => <b className="rsr-cert-value">{children}</b>;
  const completion = kind === 'completion';
  const titleKh = { completion: 'វិញ្ញាបនបត្របញ្ជាក់ការសិក្សា', honor: 'ប័ណ្ណសរសើរ', attendance: 'ប័ណ្ណសរសើរវត្តមានល្អ' }[kind];
  const titleEn = { completion: 'CERTIFICATE OF COMPLETION', honor: 'CERTIFICATE OF APPRECIATION', attendance: 'PERFECT ATTENDANCE AWARD' }[kind];
  const female = student?.gender === 'ស្រី';
  const nameKh = student?.name || '..............................';
  const nameEn = student?.englishName?.toUpperCase() || '..............................';
  const { lunar, solar } = getKhmerLunarSolar(form.issueDate);

  return (
    <div className="rsr-cert-page">
      <img src={BORDER} alt="" className="rsr-cert-border" />
      <img src="./logo.png" alt="" className="rsr-cert-watermark" />

      <div className="rsr-cert-head">
        <div className="rsr-cert-org">
          {form.showOffice && (
            <>
              <div className="rsr-cert-logo">{emblem && <img src={emblem} alt="" />}</div>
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
