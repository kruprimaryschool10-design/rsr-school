import * as momentkh from '@thyrith/momentkh';
import { KHMER_MONTHS, toKhmerNum } from '../data/schoolData';

const fromGregorian = momentkh.fromGregorian || momentkh.default?.fromGregorian;
const formatKhmer = momentkh.format || momentkh.default?.format;

/** Parse YYYY-MM-DD, Date, or null (defaults to today) into local Y/M/D */
function parseLocalDate(dateInput) {
  if (dateInput instanceof Date && !Number.isNaN(dateInput.getTime())) {
    return { y: dateInput.getFullYear(), m: dateInput.getMonth() + 1, d: dateInput.getDate() };
  }
  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dateInput)) {
    const [y, m, d] = dateInput.slice(0, 10).split('-').map(Number);
    return { y, m, d };
  }
  const now = new Date();
  return { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() };
}

/**
 * Official Cambodian Lunar (ចន្ទគតិ) & Solar (សុរិយគតិ) date lines powered by @thyrith/momentkh.
 * Example:
 *   lunar: "ថ្ងៃព្រហស្បតិ៍ ១៥កើត ខែមិគសិរ ឆ្នាំមមី អដ្ឋស័ក ព.ស. ២៥៧០"
 *   solar: "ត្បូងឃ្មុំ, ថ្ងៃទី២៤ ខែធ្នូ ឆ្នាំ២០២៦"
 */
export function getKhmerLunarSolar(dateInput = null, location = 'ត្បូងឃ្មុំ') {
  const { y, m, d } = parseLocalDate(dateInput);
  const solarMonthKh = KHMER_MONTHS[m - 1] || '';
  const solarYearKh = toKhmerNum(y);
  const solarDayKh = toKhmerNum(d);
  const locPrefix = location ? `${location}, ` : '';
  const solar = `${locPrefix}ថ្ងៃទី${solarDayKh} ខែ${solarMonthKh} ឆ្នាំ${solarYearKh}`;

  let lunar = '';
  try {
    if (fromGregorian && formatKhmer) {
      const k = fromGregorian(y, m, d);
      lunar = formatKhmer(k, 'ថ្ងៃW dN ខែm ឆ្នាំa e ព.ស. b');
    }
  } catch (err) {
    console.warn('Khmer lunar date conversion fallback:', err);
  }

  return {
    lunar,
    solar,
    year: y,
    month: m,
    day: d,
    monthKh: solarMonthKh,
    yearKh: solarYearKh,
    dayKh: solarDayKh
  };
}

const WEEKDAYS = ['អាទិត្យ', 'ចន្ទ', 'អង្គារ', 'ពុធ', 'ព្រហស្បតិ៍', 'សុក្រ', 'សៅរ៍'];

/** Formal date with its weekday (e.g. "ថ្ងៃសៅរ៍ ទី២៦ ខែធ្នូ ឆ្នាំ២០២៦") */
export function formatKhmerFullDate(dateInput) {
  const { y, m, d } = parseLocalDate(dateInput);
  return `ថ្ងៃ${WEEKDAYS[new Date(y, m - 1, d).getDay()]} ទី${toKhmerNum(d)} ខែ${KHMER_MONTHS[m - 1]} ឆ្នាំ${toKhmerNum(y)}`;
}

/** Format YYYY-MM in clean Khmer (e.g. "ខែធ្នូ ឆ្នាំ២០២៦") */
export function formatKhmerMonthOnly(yearMonth) {
  if (!yearMonth || !/^\d{4}-\d{2}$/.test(yearMonth)) {
    const now = new Date();
    return `ខែ${KHMER_MONTHS[now.getMonth()]} ឆ្នាំ${toKhmerNum(now.getFullYear())}`;
  }
  const [y, m] = yearMonth.split('-').map(Number);
  return `ខែ${KHMER_MONTHS[m - 1] || m} ឆ្នាំ${toKhmerNum(y)}`;
}
