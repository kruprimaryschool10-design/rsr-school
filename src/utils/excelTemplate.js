// Official 3-Sheet Excel (.xlsx) Import / Export matching T.Sarorn5-6.xlsx
// Lazily imports `xlsx` (SheetJS) so initial app bundle stays fast.

function formatExcelDate(val) {
  if (val === null || val === undefined || val === '') return '';
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return `${val.getDate()}/${val.getMonth() + 1}/${val.getFullYear()}`;
  }
  if (typeof val === 'number' && val > 20000 && val < 80000) {
    // Excel serial date
    const utcDays = Math.floor(val - 25569);
    const d = new Date(utcDays * 86400 * 1000);
    if (!Number.isNaN(d.getTime())) {
      return `${d.getUTCDate()}/${d.getUTCMonth() + 1}/${d.getUTCFullYear()}`;
    }
  }
  return String(val).trim();
}

function normalizeGender(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (!s) return 'ប្រុស';
  if (s === 'f' || s === 'female' || s.includes('ស្រី') || s === 'girl') return 'ស្រី';
  return 'ប្រុស';
}

function isPlaceholderName(name) {
  const s = String(name || '').trim();
  if (!s) return true;
  if (/^សិស្សថ្មី\s*[០-៩0-9]*$/.test(s)) return true;
  return false;
}

function parseMetaFromRows(rows) {
  const meta = { courseBook: '', timeLabel: '', room: '', teacher: '' };
  const topText = rows
    .slice(0, 5)
    .map(r => (Array.isArray(r) ? r.filter(Boolean).join(' ') : ''))
    .join(' ');
  const cb = topText.match(/course\s*book\s*:\s*([^\s,;|]+)/i);
  if (cb) meta.courseBook = cb[1].trim();
  const tm = topText.match(/time\s*:\s*([0-9:apm\s\-–]+)/i);
  if (tm) meta.timeLabel = tm[1].replace(/\s+/g, '').trim();
  const rm = topText.match(/room\s*:\s*["“]?([A-Za-z0-9\-]+)["”]?/i);
  if (rm) meta.room = rm[1].trim();
  const tc = topText.match(/teacher\s*:\s*([^:]+?)(?=\s*course\s*book|$)/i);
  if (tc) meta.teacher = tc[1].trim();
  return meta;
}

/**
 * Exports a real 3-sheet .xlsx workbook matching T.Sarorn5-6.xlsx:
 *   1) Attendance (វត្តមានសិស្ស — M / T / W / Th / F)
 *   2) Fee (បញ្ជីសិស្សបង់ប្រាក់)
 *   3) Scores (បញ្ជីសម្រង់ពិន្ទុប្រចាំខែ)
 */
export async function exportOfficialClassWorkbook(cls, settings = {}, monthLabel = '') {
  const XLSX = await import('xlsx');
  const students = Array.isArray(cls?.studentsList) ? cls.studentsList : [];
  const teacherLine = `Teacher : ${cls?.teacher && cls.teacher !== 'គ្មានគ្រូបង្រៀន' ? cls.teacher : '—'}   Course book : ${cls?.courseBook || cls?.code || '—'}`;
  const timeRoomLine = `Time : ${cls?.timeLabel || cls?.shift || '—'}   Room : "${cls?.room || '—'}"`;
  const titleSuffix = monthLabel ? ` (${monthLabel})` : '';
  const minRows = Math.max(students.length, 18);

  const wb = XLSX.utils.book_new();

  // --- Sheet 1: Attendance ---
  const attRows = [
    [`វត្តមានសិស្ស${titleSuffix}`],
    ["Students' attendance list"],
    [teacherLine],
    [timeRoomLine],
    ['Nº', 'I.D', 'Names in Khmer', 'Names in Latin', 'Sex', 'M', 'T', 'W', 'Th', 'F', 'Started date', 'Others'],
    ['', '', '', '', '', '', '', '', '', '', '', '']
  ];
  for (let i = 0; i < minRows; i++) {
    const st = students[i];
    attRows.push([
      i + 1,
      st ? st.studentCode || '' : '',
      st ? st.name || '' : '',
      st ? st.englishName || '' : '',
      st ? (st.gender === 'ស្រី' ? 'F' : 'M') : '',
      '', '', '', '', '',
      st ? st.enrollmentDate || st.enrolledAt || '' : '',
      st ? st.other || '' : ''
    ]);
  }
  const wsAtt = XLSX.utils.aoa_to_sheet(attRows);
  wsAtt['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 11 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 11 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 11 } },
    { s: { r: 3, c: 0 }, e: { r: 3, c: 11 } },
    ...[0, 1, 2, 3, 4, 10, 11].map(c => ({ s: { r: 4, c }, e: { r: 5, c } }))
  ];
  wsAtt['!cols'] = [
    { wch: 5 }, { wch: 10 }, { wch: 22 }, { wch: 20 }, { wch: 6 },
    { wch: 4 }, { wch: 4 }, { wch: 4 }, { wch: 4 }, { wch: 4 },
    { wch: 14 }, { wch: 16 }
  ];
  XLSX.utils.book_append_sheet(wb, wsAtt, 'Attendance');

  // --- Sheet 2: Fee ---
  const feeRows = [
    [`បញ្ជីសិស្សបង់ប្រាក់${titleSuffix}`],
    ["Students' fee list"],
    [teacherLine],
    [timeRoomLine],
    ['ល.រ', 'I.D', 'ឈ្មោះជាភាសាខ្មែរ', 'ឈ្មោះជាឡាតាំង', 'ភេទ', 'ថ្ងៃចូលរៀន', 'ថ្ងៃបានបង់', 'ផ្សេងៗ']
  ];
  for (let i = 0; i < minRows; i++) {
    const st = students[i];
    feeRows.push([
      i + 1,
      st ? st.studentCode || '' : '',
      st ? st.name || '' : '',
      st ? st.englishName || '' : '',
      st ? (st.gender === 'ស្រី' ? 'F' : 'M') : '',
      st ? st.enrollmentDate || st.enrolledAt || '' : '',
      '',
      st ? st.other || '' : ''
    ]);
  }
  const wsFee = XLSX.utils.aoa_to_sheet(feeRows);
  wsFee['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 7 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 7 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 7 } },
    { s: { r: 3, c: 0 }, e: { r: 3, c: 7 } }
  ];
  wsFee['!cols'] = [
    { wch: 5 }, { wch: 10 }, { wch: 22 }, { wch: 20 }, { wch: 6 },
    { wch: 14 }, { wch: 14 }, { wch: 18 }
  ];
  XLSX.utils.book_append_sheet(wb, wsFee, 'Fee');

  // --- Sheet 3: Scores ---
  const scoreRows = [
    [`បញ្ជីសម្រង់ពិន្ទុប្រចាំខែ${titleSuffix}`],
    ["Students' Score list"],
    [teacherLine],
    [timeRoomLine],
    ['ល.រ', 'I.D', 'ឈ្មោះជាភាសាខ្មែរ', 'ឈ្មោះជាឡាតាំង', 'ភេទ', '', '', '', '', '', '']
  ];
  for (let i = 0; i < minRows; i++) {
    const st = students[i];
    scoreRows.push([
      i + 1,
      st ? st.studentCode || '' : '',
      st ? st.name || '' : '',
      st ? st.englishName || '' : '',
      st ? (st.gender === 'ស្រី' ? 'F' : 'M') : '',
      '', '', '', '', '', ''
    ]);
  }
  const wsScore = XLSX.utils.aoa_to_sheet(scoreRows);
  wsScore['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 10 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 10 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 10 } },
    { s: { r: 3, c: 0 }, e: { r: 3, c: 10 } }
  ];
  wsScore['!cols'] = [
    { wch: 5 }, { wch: 10 }, { wch: 22 }, { wch: 20 }, { wch: 6 },
    { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 10 }
  ];
  XLSX.utils.book_append_sheet(wb, wsScore, 'Scores');

  const safeName = String(cls?.name || 'Class').replace(/[\\/:*?"<>|]/g, '_');
  const fileName = `RSR_${safeName}_${settings.academicYear || '2026-2027'}.xlsx`;
  XLSX.writeFile(wb, fileName);
  return fileName;
}

/**
 * Parses an uploaded .xlsx / .xls workbook (such as T.Sarorn5-6.xlsx).
 * Returns { students, meta }.
 */
export async function importOfficialClassWorkbook(file) {
  const XLSX = await import('xlsx');
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array', cellDates: false });
  const sheetNames = wb.SheetNames || [];
  if (sheetNames.length === 0) return { students: [], meta: {} };

  const findSheet = kw => sheetNames.find(n => n.toLowerCase().includes(kw));
  const attName = findSheet('attend') || sheetNames[0];
  const feeName = findSheet('fee');

  const attRows = XLSX.utils.sheet_to_json(wb.Sheets[attName], { header: 1, defval: '' });
  const meta = parseMetaFromRows(attRows);

  // Build map of enrollment dates from Fee sheet if present
  const feeDateMap = {};
  if (feeName && wb.Sheets[feeName]) {
    const feeRows = XLSX.utils.sheet_to_json(wb.Sheets[feeName], { header: 1, defval: '' });
    const feeHeaderIdx = feeRows.findIndex(r =>
      r.some(c => {
        const t = String(c || '').toLowerCase();
        return t.includes('ខ្មែរ') || t.includes('khmer') || t.includes('ឈ្មោះ');
      })
    );
    if (feeHeaderIdx >= 0) {
      const hr = feeRows[feeHeaderIdx].map(c => String(c || '').toLowerCase());
      const nameCol = hr.findIndex(c => c.includes('ខ្មែរ') || c.includes('khmer') || c.includes('ឈ្មោះ'));
      const dateCol = hr.findIndex(c => c.includes('ចូលរៀន') || c.includes('start') || c.includes('enroll'));
      if (nameCol >= 0 && dateCol >= 0) {
        feeRows.slice(feeHeaderIdx + 1).forEach(r => {
          const nm = String(r[nameCol] || '').trim();
          const dt = formatExcelDate(r[dateCol]);
          if (nm && dt) feeDateMap[nm] = dt;
        });
      }
    }
  }

  // Locate header row in primary sheet
  const headerIdx = attRows.findIndex(r =>
    r.some(c => {
      const t = String(c || '').toLowerCase();
      return t.includes('khmer') || t.includes('ខ្មែរ') || t.includes('names in');
    })
  );

  let students = [];
  if (headerIdx >= 0) {
    const hr = attRows[headerIdx].map(c => String(c || '').toLowerCase().trim());
    const idCol = hr.findIndex(c => c === 'i.d' || c === 'id' || c.includes('កូដ'));
    const khCol = hr.findIndex(c => c.includes('khmer') || c.includes('ខ្មែរ'));
    const enCol = hr.findIndex(c => c.includes('latin') || c.includes('english') || c.includes('ឡាតាំង') || c.includes('អង់គ្លេស'));
    const sexCol = hr.findIndex(c => c.includes('sex') || c.includes('gender') || c.includes('ភេទ'));
    const startCol = hr.findIndex(c => c.includes('start') || c.includes('enroll') || c.includes('ចូលរៀន'));
    const otherCol = hr.findIndex(c => c.includes('other') || c.includes('ផ្សេង'));

    attRows.slice(headerIdx + 1).forEach((r, idx) => {
      const khName = khCol >= 0 ? String(r[khCol] || '').trim() : '';
      const enName = enCol >= 0 ? String(r[enCol] || '').trim() : '';
      if (isPlaceholderName(khName) && !enName) return;
      const startDate =
        (startCol >= 0 ? formatExcelDate(r[startCol]) : '') ||
        (khName && feeDateMap[khName]) ||
        '';
      students.push({
        id: `st-xl-${Date.now()}-${idx}`,
        studentCode: idCol >= 0 ? String(r[idCol] || '').trim() : '',
        name: khName || enName,
        englishName: enName.toUpperCase(),
        gender: sexCol >= 0 ? normalizeGender(r[sexCol]) : 'ប្រុស',
        dob: '',
        enrollmentDate: startDate,
        enrolledAt: startDate,
        parentPhone: '',
        other: otherCol >= 0 ? String(r[otherCol] || '').trim() : '',
        photo: null
      });
    });
  }

  return { students, meta };
}
