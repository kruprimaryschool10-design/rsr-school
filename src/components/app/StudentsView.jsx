import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  UserPlus,
  Printer,
  Search,
  Edit3,
  Trash2,
  X,
  CheckCircle2,
  Users,
  CalendarCheck,
  Lock,
  Download,
  Upload,
  ArrowRightLeft,
  Phone,
  ArrowUpDown,
  Camera,
  ArrowRight,
  DollarSign,
  Award
} from 'lucide-react';
import {
  updateClassRecord,
  transferStudentBetweenClasses,
  getDirectorInfo,
  getAllClasses,
  parseCSVText,
  toKhmerNum
} from '../../data/schoolData';
import SheetLetterhead from './SheetLetterhead';
import SheetSignatures from './SheetSignatures';
import { resizeImageTo4x6 } from '../../utils/imageUtils';
import { exportOfficialClassWorkbook, importOfficialClassWorkbook } from '../../utils/excelTemplate';
import A4SheetFrame from './A4SheetFrame';
import ExportButtons from './ExportButtons';
import SheetFooter from './SheetFooter';
import SignatureDate from './SignatureDate';

function getTodayFormatted() {
  const today = new Date();
  const d = String(today.getDate()).padStart(2, '0');
  const m = String(today.getMonth() + 1).padStart(2, '0');
  const y = today.getFullYear();
  return `${d}/${m}/${y}`;
}

export default function StudentsView({
  user,
  isDirector,
  classes,
  teachers,
  settings,
  initialClassId,
  onSelectClassId,
  onNavigate
}) {
  const csvInputRef = useRef(null);
  const [selectedId, setSelectedId] = useState(() => {
    if (initialClassId && classes.some(c => c.id === initialClassId)) return initialClassId;
    const firstWithTeacher = classes.find(c => c.teacher && c.teacher !== 'គ្មានគ្រូបង្រៀន');
    return firstWithTeacher?.id || classes[0]?.id || null;
  });

  useEffect(() => {
    if (initialClassId && classes.some(c => c.id === initialClassId)) {
      setSelectedId(initialClassId);
    }
  }, [initialClassId, classes]);

  useEffect(() => {
    if (classes.length > 0 && !classes.some(c => c.id === selectedId)) {
      setSelectedId(classes[0].id);
    }
  }, [classes, selectedId]);

  const currentClass = classes.find(c => c.id === selectedId) || classes[0] || null;
  const directorInfo = getDirectorInfo(teachers);
  const isLocked = currentClass?.status === 'locked' && !isDirector;

  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState('default'); // 'default' | 'name'
  const [isAddFormOpen, setIsAddFormOpen] = useState(false);
  const [toast, setToast] = useState(null);

  // Add Student Form state
  const [newForm, setNewForm] = useState({
    studentCode: '',
    name: '',
    englishName: '',
    gender: 'ប្រុស',
    dob: '',
    enrollmentDate: getTodayFormatted(),
    parentPhone: '',
    other: '',
    photo: null
  });

  // Edit Student Modal state
  const [editingStudent, setEditingStudent] = useState(null);
  const [editForm, setEditForm] = useState({
    studentCode: '',
    name: '',
    englishName: '',
    gender: 'ប្រុស',
    dob: '',
    enrollmentDate: '',
    parentPhone: '',
    other: '',
    photo: null
  });

  // Transfer Student Modal state (Director only)
  const [transferStudent, setTransferStudent] = useState(null);
  const [transferTargetId, setTransferTargetId] = useState('');
  const [studentToDelete, setStudentToDelete] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSelectClass = (id) => {
    setSelectedId(id);
    if (onSelectClassId) onSelectClassId(id);
  };

  const allStudents = currentClass?.studentsList || [];
  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = !q
      ? [...allStudents]
      : allStudents.filter(
          st =>
            String(st.name || '').toLowerCase().includes(q) ||
            String(st.englishName || '').toLowerCase().includes(q) ||
            String(st.gender || '').toLowerCase().includes(q) ||
            String(st.parentPhone || '').toLowerCase().includes(q) ||
            String(st.other || '').toLowerCase().includes(q)
        );
    if (sortMode === 'name') {
      list.sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'km'));
    }
    return list;
  }, [allStudents, searchQuery, sortMode]);

  const maleCount = allStudents.filter(s => s.gender === 'ប្រុស').length;
  const femaleCount = allStudents.filter(s => s.gender === 'ស្រី').length;

  const handleStudentPhotoChange = async (file, target) => {
    if (!file) return;
    try {
      const dataUrl = await resizeImageTo4x6(file, { width: 180, height: 270, quality: 0.74 });
      if (target === 'new') {
        setNewForm(prev => ({ ...prev, photo: dataUrl }));
      } else {
        setEditForm(prev => ({ ...prev, photo: dataUrl }));
      }
      showToast('បានកាត់តម្រឹមរូបថត 4×6 រួចរាល់!');
    } catch (err) {
      showToast(err?.message || 'មិនអាចបង្ហោះរូបភាពបានទេ', 'error');
    }
  };

  const handleAddStudent = (e) => {
    e.preventDefault();
    if (!currentClass || isLocked || !newForm.name.trim()) return;

    const student = {
      id: `st-${Date.now()}`,
      studentCode: newForm.studentCode.trim(),
      name: newForm.name.trim(),
      englishName: newForm.englishName.trim().toUpperCase(),
      gender: newForm.gender,
      dob: newForm.dob.trim(),
      enrollmentDate: newForm.enrollmentDate.trim() || getTodayFormatted(),
      enrolledAt: newForm.enrollmentDate.trim() || getTodayFormatted(),
      parentPhone: newForm.parentPhone.trim(),
      other: newForm.other.trim(),
      photo: newForm.photo || null
    };

    const nextList = [...allStudents, student];
    updateClassRecord({
      ...currentClass,
      studentsList: nextList,
      currentStudents: nextList.length
    });

    setNewForm({
      studentCode: '',
      name: '',
      englishName: '',
      gender: 'ប្រុស',
      dob: '',
      enrollmentDate: getTodayFormatted(),
      parentPhone: '',
      other: '',
      photo: null
    });
    showToast(`បានបញ្ចូលសិស្ស «${student.name}» ទៅក្នុងថ្នាក់ ${currentClass.name}!`);
  };

  const openEditStudent = (st) => {
    setEditingStudent(st);
    setEditForm({
      studentCode: st.studentCode || '',
      name: st.name || '',
      englishName: st.englishName || '',
      gender: st.gender || 'ប្រុស',
      dob: st.dob || '',
      enrollmentDate: st.enrollmentDate || st.enrolledAt || '',
      parentPhone: st.parentPhone || '',
      other: st.other || '',
      photo: st.photo || null
    });
  };

  const handleSaveEditStudent = (e) => {
    e.preventDefault();
    if (!editingStudent || !currentClass || !editForm.name.trim()) return;
    const nextList = allStudents.map(s =>
      s.id === editingStudent.id
        ? {
            ...s,
            studentCode: editForm.studentCode.trim(),
            name: editForm.name.trim(),
            englishName: editForm.englishName.trim().toUpperCase(),
            gender: editForm.gender,
            dob: editForm.dob.trim(),
            enrollmentDate: editForm.enrollmentDate.trim(),
            enrolledAt: editForm.enrollmentDate.trim(),
            parentPhone: editForm.parentPhone.trim(),
            other: editForm.other.trim(),
            photo: editForm.photo || null
          }
        : s
    );
    updateClassRecord({
      ...currentClass,
      studentsList: nextList,
      currentStudents: nextList.length
    });
    setEditingStudent(null);
    showToast(`បានកែប្រែព័ត៌មានសិស្ស «${editForm.name.trim()}»!`);
  };

  const handleDeleteStudent = (st) => {
    if (!currentClass || isLocked) return;
    setStudentToDelete(st);
  };

  const confirmDeleteStudent = () => {
    if (!currentClass || !studentToDelete) return;
    const nextList = allStudents.filter(s => s.id !== studentToDelete.id);
    updateClassRecord({
      ...currentClass,
      studentsList: nextList,
      currentStudents: nextList.length
    });
    showToast(`បានលុបសិស្ស «${studentToDelete.name}» រួចរាល់`);
    setStudentToDelete(null);
  };

  // Export real 3-sheet Excel (.xlsx) workbook matching T.Sarorn5-6.xlsx (Attendance / Fee / Scores)
  const handleExportExcel = async () => {
    if (!currentClass) return;
    try {
      const now = new Date();
      const monthLabel = `${KHMER_MONTHS[now.getMonth()]}-${toKhmerNum(now.getFullYear())}`;
      const fileName = await exportOfficialClassWorkbook(currentClass, settings, monthLabel);
      showToast(`បានទាញយក Excel 3 សន្លឹក (${fileName})!`);
    } catch (err) {
      showToast(err?.message || 'មិនអាចទាញយកឯកសារ Excel បានទេ', 'error');
    }
  };

  // Import Excel (.xlsx / .xls) matching T.Sarorn5-6.xlsx OR standard CSV
  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !currentClass || isLocked) return;
    const ext = file.name.toLowerCase();
    if (ext.endsWith('.xlsx') || ext.endsWith('.xls')) {
      try {
        const { students: imported, meta } = await importOfficialClassWorkbook(file);
        if (imported.length === 0) {
          showToast('រកមិនឃើញឈ្មោះសិស្សក្នុងឯកសារ Excel នេះទេ', 'error');
          e.target.value = '';
          return;
        }
        const nextList = [...allStudents, ...imported];
        updateClassRecord({
          ...currentClass,
          ...(meta.courseBook ? { courseBook: meta.courseBook } : {}),
          ...(meta.timeLabel ? { timeLabel: meta.timeLabel } : {}),
          ...(meta.room ? { room: meta.room } : {}),
          studentsList: nextList,
          currentStudents: nextList.length
        });
        showToast(`បាននាំចូលសិស្ស ${toKhmerNum(imported.length)} នាក់ពី Excel ដោយជោគជ័យ!`);
      } catch (err) {
        showToast(err?.message || 'មិនអាចអានឯកសារ Excel បានទេ', 'error');
      }
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const parsed = parseCSVText(String(ev.target.result));
        if (parsed.length === 0) {
          showToast('ឯកសារ CSV ទទេ មិនមានទិន្នន័យទេ', 'error');
          return;
        }
        const firstCell = String(parsed[0][0] || '').toLowerCase();
        const secondCell = String(parsed[0][1] || '').toLowerCase();
        const hasHeader =
          firstCell.includes('nº') ||
          firstCell === 'no' ||
          firstCell.includes('លេខ') ||
          firstCell.includes('name') ||
          secondCell.includes('name') ||
          secondCell.includes('ឈ្មោះ');
        const dataRows = hasHeader ? parsed.slice(1) : parsed;
        const imported = dataRows
          .map((cols, i) => {
            const offset = /^\d+$/.test(String(cols[0] || '').trim()) || (hasHeader && firstCell.includes('n')) ? 1 : 0;
            const nameKh = String(cols[offset] || '').trim();
            if (!nameKh) return null;
            const rawSex = String(cols[offset + 2] || '').trim();
            const gender = rawSex === 'F' || rawSex.toLowerCase() === 'female' || rawSex === 'ស្រី' ? 'ស្រី' : 'ប្រុស';
            return {
              id: `st-${Date.now()}-${i}`,
              studentCode: '',
              name: nameKh,
              englishName: String(cols[offset + 1] || '').trim().toUpperCase(),
              gender,
              dob: String(cols[offset + 3] || '').trim(),
              enrollmentDate: String(cols[offset + 4] || '').trim() || getTodayFormatted(),
              enrolledAt: String(cols[offset + 4] || '').trim() || getTodayFormatted(),
              parentPhone: String(cols[offset + 5] || '').trim(),
              other: String(cols[offset + 6] || '').trim()
            };
          })
          .filter(Boolean);

        if (imported.length === 0) {
          showToast('រកមិនឃើញឈ្មោះសិស្សត្រឹមត្រូវក្នុងឯកសារ CSV ទេ', 'error');
          return;
        }
        const nextList = [...allStudents, ...imported];
        updateClassRecord({
          ...currentClass,
          studentsList: nextList,
          currentStudents: nextList.length
        });
        showToast(`បាននាំចូលសិស្សចំនួន ${toKhmerNum(imported.length)} នាក់ដោយជោគជ័យ!`);
      } catch {
        showToast('មិនអាចអានឯកសារ CSV បានទេ', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Transfer student to another class (Director only)
  const openTransfer = (st) => {
    const others = getAllClasses().filter(c => c.id !== currentClass?.id);
    setTransferStudent(st);
    setTransferTargetId(others[0]?.id || '');
  };

  const handleConfirmTransfer = () => {
    if (!transferStudent || !currentClass || !transferTargetId) return;
    const ok = transferStudentBetweenClasses(transferStudent.id, currentClass.id, transferTargetId);
    if (ok) {
      const target = getAllClasses().find(c => c.id === transferTargetId);
      showToast(`បានផ្ទេរសិស្ស «${transferStudent.name}» ទៅថ្នាក់ «${target?.name || ''}» រួចរាល់!`);
    }
    setTransferStudent(null);
  };

  if (classes.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-3">
        <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
          <Users className="w-7 h-7" />
        </div>
        <h3 className="font-bold text-slate-900 text-base">
          មិនទាន់មានថ្នាក់រៀនត្រូវបានចាត់តាំងឱ្យអ្នកនៅឡើយទេ
        </h3>
        <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
          {isDirector
            ? 'សូមបង្កើតថ្នាក់រៀននៅក្នុងម៉ឺនុយ «ថ្នាក់រៀនទាំងអស់» ជាមុនសិន។'
            : `សូមទាក់ទងលោកនាយក ${directorInfo.name} ដើម្បីចាត់តាំងថ្នាក់ទទួលបន្ទុកបង្រៀនសម្រាប់គណនី ${user?.name || 'អ្នក'}។`}
        </p>
      </div>
    );
  }

  const transferTargets = getAllClasses().filter(c => c.id !== currentClass?.id);

  return (
    <div className="space-y-4">
      {toast && (
        <div
          className={`print-hide fixed top-20 right-4 z-50 text-white px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-2 text-xs sm:text-sm font-bold animate-in slide-in-from-top-3 duration-150 ${
            toast.type === 'error' ? 'bg-rose-600' : 'bg-emerald-600'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Class Selector + Action Controls */}
      <div className="print-hide bg-white rounded-2xl border border-slate-200/80 p-3.5 sm:p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full">
            {classes.map(cls => {
              const active = cls.id === currentClass?.id;
              return (
                <button
                  key={cls.id}
                  onClick={() => handleSelectClass(cls.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition shrink-0 flex items-center gap-1.5 border ${
                    active
                      ? 'bg-[#0B3673] text-white border-[#0B3673] shadow-xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span>{cls.name}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-md ${
                      active ? 'bg-white/20 text-white' : 'bg-white text-slate-600 border border-slate-200'
                    }`}
                  >
                    {toKhmerNum(cls.studentsList?.length || 0)}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            <button
              onClick={() => onNavigate('attendance', currentClass?.id)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#0B3673] border border-blue-200 text-xs font-bold transition"
            >
              <CalendarCheck className="w-4 h-4" />
              <span className="hidden sm:inline">វត្តមាន</span>
            </button>

            <ExportButtons
              filename={`RSR_Students_${currentClass?.name || 'Class'}`}
              target=".rsr-students-sheet"
              orientation="portrait"
              onDone={showToast}
              onError={m => showToast(m, 'error')}
            />

            <button
              disabled={isLocked}
              onClick={() => setIsAddFormOpen(!isAddFormOpen)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition shadow-xs ${
                isLocked
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  : isAddFormOpen
                    ? 'bg-slate-700 text-white hover:bg-slate-800'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              {isAddFormOpen ? <X className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
              <span>{isAddFormOpen ? 'បិទប្រអប់' : 'បញ្ចូលសិស្សថ្មី'}</span>
            </button>
          </div>
        </div>

        {/* Search, Sort & Live Counts */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-2 flex-1 max-w-md">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="ស្វែងរកឈ្មោះខ្មែរ/អង់គ្លេស/លេខទូរស័ព្ទ..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0B3673] focus:outline-none text-xs"
              />
            </div>
            <button
              onClick={() => setSortMode(m => (m === 'default' ? 'name' : 'default'))}
              className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border text-xs font-bold transition shrink-0 ${
                sortMode === 'name'
                  ? 'bg-[#0B3673] text-white border-[#0B3673]'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
              title="តម្រៀបតាមអក្ខរក្រមខ្មែរ"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>{sortMode === 'name' ? 'ក–អ' : 'លំដាប់'}</span>
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs font-bold flex-wrap">
            {isLocked && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200">
                <Lock className="w-3.5 h-3.5" /> ថ្នាក់ចាក់សោ
              </span>
            )}
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
              សរុប {toKhmerNum(allStudents.length)} នាក់
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200">
              ប្រុស {toKhmerNum(maleCount)}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-pink-50 text-pink-700 border border-pink-200">
              ស្រី {toKhmerNum(femaleCount)}
            </span>
          </div>
        </div>
      </div>

      {/* Add Student Form */}
      {isAddFormOpen && !isLocked && (
        <div className="print-hide bg-white rounded-2xl border-2 border-emerald-200 p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 text-sm sm:text-base flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                <UserPlus className="w-4 h-4" />
              </span>
              <span>បញ្ចូលសិស្សថ្មីទៅក្នុងថ្នាក់ «{currentClass?.name}»</span>
            </h3>
            <button
              onClick={() => setIsAddFormOpen(false)}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleAddStudent} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 font-battambang">
                  ១. ឈ្មោះជាភាសាខ្មែរ <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newForm.name}
                  onChange={e => setNewForm({ ...newForm, name: e.target.value })}
                  placeholder="ឧ. អ៊ី សុទ្ធានី"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0B3673] focus:outline-none text-sm font-bold font-battambang"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 font-battambang">
                  ២. ឈ្មោះជាភាសាអង់គ្លេស
                </label>
                <input
                  type="text"
                  value={newForm.englishName}
                  onChange={e => setNewForm({ ...newForm, englishName: e.target.value })}
                  placeholder="e.g. Y SOTHEANY"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0B3673] focus:outline-none text-sm font-semibold font-sans uppercase"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 font-battambang">
                  ៣. ភេទ <span className="text-rose-500">*</span>
                </label>
                <select
                  value={newForm.gender}
                  onChange={e => setNewForm({ ...newForm, gender: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0B3673] focus:outline-none text-sm font-bold font-battambang bg-white"
                >
                  <option value="ប្រុស">ប្រុស (Male)</option>
                  <option value="ស្រី">ស្រី (Female)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 font-battambang">
                  ៤. ថ្ងៃខែឆ្នាំកំណើត (Date of Birth)
                </label>
                <input
                  type="text"
                  value={newForm.dob}
                  onChange={e => setNewForm({ ...newForm, dob: e.target.value })}
                  placeholder="ឧ. 15/03/2018"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0B3673] focus:outline-none text-sm font-battambang"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 font-battambang">
                  ៥. ថ្ងៃចូលរៀន (Date of Enrollment)
                </label>
                <input
                  type="text"
                  value={newForm.enrollmentDate}
                  onChange={e => setNewForm({ ...newForm, enrollmentDate: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0B3673] focus:outline-none text-sm font-battambang"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 font-battambang">
                  ៦. លេខទូរស័ព្ទអាណាព្យាបាល
                </label>
                <input
                  type="tel"
                  value={newForm.parentPhone}
                  onChange={e => setNewForm({ ...newForm, parentPhone: e.target.value })}
                  placeholder="ឧ. 012 345 678"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0B3673] focus:outline-none text-sm font-sans"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-3 grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 font-battambang">
                    I.D (លេខកូដសិស្ស)
                  </label>
                  <input
                    type="text"
                    value={newForm.studentCode}
                    onChange={e => setNewForm({ ...newForm, studentCode: e.target.value })}
                    placeholder="ឧ. RSR-001"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0B3673] focus:outline-none text-sm font-sans uppercase"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-bold text-slate-700 mb-1 font-battambang">
                    ៧. ផ្សេងៗ (Other)
                  </label>
                  <input
                    type="text"
                    value={newForm.other}
                    onChange={e => setNewForm({ ...newForm, other: e.target.value })}
                    placeholder="សម្គាល់ផ្សេងៗ..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0B3673] focus:outline-none text-sm font-battambang"
                  />
                </div>
              </div>
              <div className="sm:col-span-2 lg:col-span-3 flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="w-12 aspect-[4/6] rounded-lg overflow-hidden border-2 border-dashed border-slate-300 bg-white flex items-center justify-center shrink-0">
                  {newForm.photo ? (
                    <img src={newForm.photo} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-[9px] font-bold text-slate-400 text-center leading-tight">4×6</span>
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-xs font-bold text-slate-700">៨. រូបថតសិស្ស 4×6 (ស្រេចចិត្ត)</p>
                  <p className="text-[11px] text-slate-500">កាត់តម្រឹមទំហំ 4×6 ស្វ័យប្រវត្តិ សម្រាប់ប្រើលើកាតសិស្ស</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B3673] hover:bg-[#082856] text-white text-xs font-bold transition">
                      <Camera className="w-3.5 h-3.5" />
                      <span>{newForm.photo ? 'ប្តូររូបថត' : 'ជ្រើសរើសរូប 4×6'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={e => {
                          handleStudentPhotoChange(e.target.files?.[0], 'new');
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {newForm.photo && (
                      <button
                        type="button"
                        onClick={() => setNewForm(prev => ({ ...prev, photo: null }))}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold border border-rose-200"
                      >
                        លុបរូប
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsAddFormOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
              >
                បោះបង់
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-xs"
              >
                <UserPlus className="w-4 h-4" />
                <span>+ បញ្ចូលសិស្សទៅក្នុងតារាង</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* QUICK JUMP BAR TO DEDICATED OFFICIAL A4 MODULES (Single source of truth!) */}
      {onNavigate && (
        <div className="print-hide bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-2 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-slate-500 px-2">
            បញ្ជីផ្លូវការផ្សេងៗសម្រាប់ថ្នាក់ «{currentClass?.name || ''}»៖
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (onSelectClassId && currentClass?.id) onSelectClassId(currentClass.id);
                onNavigate('attendance');
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-[11px] font-bold transition whitespace-nowrap"
            >
              <CalendarCheck className="w-3.5 h-3.5" />
              <span>វត្តមាន A4</span>
              <ArrowRight className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('tuition')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-[11px] font-bold transition whitespace-nowrap"
            >
              <DollarSign className="w-3.5 h-3.5" />
              <span>ថ្លៃសិក្សា A4</span>
              <ArrowRight className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (onSelectClassId && currentClass?.id) onSelectClassId(currentClass.id);
                onNavigate('grades');
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold transition whitespace-nowrap"
            >
              <Award className="w-3.5 h-3.5" />
              <span>ពិន្ទុ & ប្រឡង</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}

      {/* OFFICIAL A4 PAPER PREVIEW DESK */}
      <A4SheetFrame
        title={`បញ្ជីរាយនាមសិស្ស — ថ្នាក់ ${currentClass?.name || ''}`}
        subtitle="A4 បញ្ឈរ"
        orientation="portrait"
        targetSelector=".rsr-students-sheet"
        filename={`RSR_Students_${currentClass?.name || 'Class'}`}
      >
      <div
        className="rsr-students-sheet rsr-print-fill rsr-a4-page print-sheet bg-white mx-auto rounded-xl print:rounded-none border border-slate-200/90 print:border-0 shadow-[0_12px_36px_rgba(5,52,99,0.12)] print:shadow-none px-7 py-6 flex flex-col gap-4 transition-all w-[210mm] max-w-full"
      >
        {/* Unified Royal RSR Letterhead + Metadata Strip */}
        <div className="space-y-3">
          <SheetLetterhead
            settings={settings}
            titleKh={`បញ្ជីរាយនាមសិស្ស (${settings.academicYear})`}
            subtitleEn="Official Student Roster"
          />
          <div className="bg-[#fef3c7] border border-[#053463]/30 rounded-lg px-3.5 py-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs font-tnr text-[#053463] font-bold">
            <span>
              Teacher&apos;s Name:{' '}
              <span className="text-[#c81e1e] font-doc-body font-bold">
                {currentClass?.teacher && currentClass.teacher !== 'គ្មានគ្រូបង្រៀន' ? currentClass.teacher : '—'}
              </span>
            </span>
            <span>Coursebook: <span className="text-[#c81e1e]">{currentClass?.courseBook || currentClass?.code || currentClass?.name || '—'}</span></span>
            <span>Room: <span className="text-[#c81e1e]">{currentClass?.room || '—'}</span></span>
            <span>Time: <span className="text-[#c81e1e]">{currentClass?.timeLabel || currentClass?.shift || '—'}</span></span>
            <span className="font-doc-body">
              សរុប៖ <span className="text-[#053463]">{toKhmerNum(filteredStudents.length)}</span>
              <span className="text-rose-700 ml-1">(ស្រី {toKhmerNum(filteredStudents.filter(s => s.gender === 'ស្រី').length)})</span>
            </span>
          </div>
        </div>

        {/* OFFICIAL STUDENT ROSTER TABLE (Exact dynamic row count = actual students!) */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs font-doc-body">
              <thead>
                <tr className="print-table-header bg-[#0B3673] text-[#FFDE59]">
                  <th className="border border-[#07244f] py-2 px-1.5 w-9 text-center font-bold font-sans">Nº</th>
                  <th className="border border-[#07244f] py-2 px-2 w-16 text-center font-bold font-sans">I.D</th>
                  <th className="border border-[#07244f] py-2 px-3 text-left font-bold min-w-[140px]">
                    <div>ឈ្មោះភាសាខ្មែរ</div>
                    <div className="text-[9.5px] font-sans font-normal text-blue-200">Names in Khmer</div>
                  </th>
                  <th className="border border-[#07244f] py-2 px-3 text-left font-bold min-w-[130px]">
                    <div>ឈ្មោះឡាតាំង</div>
                    <div className="text-[9.5px] font-sans font-normal text-blue-200">Names in Latin</div>
                  </th>
                  <th className="border border-[#07244f] py-2 px-1 w-11 text-center font-bold font-sans">Sex</th>
                  <th className="border border-[#07244f] py-2 px-2 w-24 text-center font-bold">
                    <div>ថ្ងៃកំណើត</div>
                    <div className="text-[9.5px] font-sans font-normal text-blue-200">Date of Birth</div>
                  </th>
                  <th className="border border-[#07244f] py-2 px-2 w-24 text-center font-bold">
                    <div>ថ្ងៃចូលរៀន</div>
                    <div className="text-[9.5px] font-sans font-normal text-blue-200">Started date</div>
                  </th>
                  <th className="border border-[#07244f] py-2 px-2 min-w-[90px] text-center font-bold">
                    <div>ផ្សេងៗ</div>
                    <div className="text-[9.5px] font-sans font-normal text-blue-200">Others</div>
                  </th>
                  <th className="border border-[#07244f] py-2 px-2 w-24 text-center font-bold bg-[#1757ad] text-white print-hide">
                    សកម្មភាព
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map((st, idx) => (
                  <tr key={st.id || idx} className="even:bg-[#f8fafd] hover:bg-blue-50/40 transition h-8">
                    <td className="border border-slate-300 py-1 px-1.5 text-center font-bold text-[#0B3673] font-sans">
                      {idx + 1}
                    </td>
                    <td className="border border-slate-300 py-1 px-2 text-center font-sans text-[11px] text-slate-600">
                      {st.studentCode || ''}
                    </td>
                    <td className="border border-slate-300 py-1 px-3 font-bold text-slate-900">
                      <div className="flex items-center gap-2">
                        {st.photo && (
                          <img
                            src={st.photo}
                            alt={st.name}
                            className="print-hide w-4 aspect-[4/6] rounded object-cover border border-slate-200 shrink-0"
                          />
                        )}
                        <div className="flex items-center gap-2">
                          <span>{st.name}</span>
                          {st.parentPhone && (
                            <a
                              href={`tel:${st.parentPhone}`}
                              title={st.parentPhone}
                              aria-label={`ទូរសព្ទ ${st.parentPhone}`}
                              className="print-hide inline-flex items-center gap-1 text-[10px] font-sans font-semibold text-emerald-700 hover:underline"
                            >
                              <Phone className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="border border-slate-300 py-1 px-3 font-sans text-[11px] font-semibold text-slate-700 uppercase">
                      {st.englishName || ''}
                    </td>
                    <td className="border border-slate-300 py-1 px-1 text-center font-sans font-bold text-[11px]">
                      <span className={st.gender === 'ស្រី' ? 'text-rose-600' : 'text-[#0B3673]'}>
                        {st.gender === 'ស្រី' ? 'F' : 'M'}
                      </span>
                    </td>
                    <td className="border border-slate-300 py-1 px-2 text-center font-sans text-[11px] text-slate-700">
                      {st.dob || ''}
                    </td>
                    <td className="border border-slate-300 py-1 px-2 text-center font-sans text-[11px] text-slate-700">
                      {st.enrollmentDate || st.enrolledAt || ''}
                    </td>
                    <td className="border border-slate-300 py-1 px-2 text-[11px] text-slate-600">
                      {st.other || ''}
                    </td>
                    <td className="border border-slate-300 py-1 px-1.5 text-center print-hide">
                      <div className="flex items-center justify-center gap-0.5">
                        {isDirector && transferTargets.length > 0 && (
                          <button
                            onClick={() => openTransfer(st)}
                            className="p-1.5 rounded-lg hover:bg-amber-100 text-amber-600"
                            title="ផ្ទេរថ្នាក់"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          disabled={isLocked}
                          onClick={() => openEditStudent(st)}
                          className="p-1.5 rounded-lg hover:bg-blue-100 text-blue-600 disabled:opacity-40"
                          title="កែប្រែ"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          disabled={isLocked}
                          onClick={() => handleDeleteStudent(st)}
                          className="p-1.5 rounded-lg hover:bg-rose-100 text-rose-500 disabled:opacity-40"
                          title="លុប"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {filteredStudents.length === 0 && (
                  <tr className="print-hide">
                    <td colSpan={9} className="border border-slate-300 py-10 px-4 text-center bg-slate-50/50">
                      <div className="max-w-md mx-auto space-y-2">
                        <Users className="w-9 h-9 mx-auto text-slate-300" />
                        <p className="font-bold text-slate-700 text-sm">
                          មិនទាន់មានសិស្សក្នុងថ្នាក់ «{currentClass?.name}» នៅឡើយទេ
                        </p>
                        <p className="text-xs text-slate-500">
                          ចុច <strong className="text-emerald-700">«បញ្ចូលសិស្សថ្មី»</strong> ឬ <strong className="text-slate-700">«Import Excel»</strong> ខាងលើ។
                        </p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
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

      {/* Edit Student Modal */}
      {editingStudent && (
        <div className="print-hide fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="fixed inset-0" onClick={() => setEditingStudent(null)} />
          <div className="relative bg-white rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl z-10 space-y-4 font-battambang">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                កែប្រែព័ត៌មានសិស្ស «{editingStudent.name}»
              </h3>
              <button
                onClick={() => setEditingStudent(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditStudent} className="space-y-3">
              {/* 4x6 Student Photo Picker */}
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="w-12 aspect-[4/6] rounded-lg overflow-hidden border-2 border-[#0B3673]/25 bg-white flex items-center justify-center shrink-0">
                  {editForm.photo ? (
                    <img src={editForm.photo} alt={editForm.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-[9px] font-bold text-slate-400">4×6</span>
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-xs font-bold text-slate-800">រូបថតសិស្ស (ទំហំ 4×6)</p>
                  <div className="flex flex-wrap gap-2">
                    <label className="cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0B3673] hover:bg-[#082856] text-white text-xs font-bold">
                      <Camera className="w-3.5 h-3.5" />
                      <span>{editForm.photo ? 'ផ្លាស់ប្តូររូប' : 'បញ្ចូលរូប 4×6'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={e => {
                          handleStudentPhotoChange(e.target.files?.[0], 'edit');
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {editForm.photo && (
                      <button
                        type="button"
                        onClick={() => setEditForm(prev => ({ ...prev, photo: null }))}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold border border-rose-200"
                      >
                        លុបរូប
                      </button>
                    )}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">I.D (កូដសិស្ស)</label>
                  <input
                    type="text"
                    value={editForm.studentCode}
                    onChange={e => setEditForm({ ...editForm, studentCode: e.target.value })}
                    placeholder="RSR-001"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0B3673] focus:outline-none font-sans uppercase text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">ឈ្មោះភាសាខ្មែរ *</label>
                  <input
                    type="text"
                    required
                    value={editForm.name}
                    onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0B3673] focus:outline-none font-bold text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ឈ្មោះភាសាអង់គ្លេស</label>
                <input
                  type="text"
                  value={editForm.englishName}
                  onChange={e => setEditForm({ ...editForm, englishName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0B3673] focus:outline-none font-sans uppercase text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">ភេទ</label>
                  <select
                    value={editForm.gender}
                    onChange={e => setEditForm({ ...editForm, gender: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-bold"
                  >
                    <option value="ប្រុស">ប្រុស</option>
                    <option value="ស្រី">ស្រី</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">ថ្ងៃកំណើត</label>
                  <input
                    type="text"
                    value={editForm.dob}
                    onChange={e => setEditForm({ ...editForm, dob: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">ថ្ងៃចូលរៀន</label>
                  <input
                    type="text"
                    value={editForm.enrollmentDate}
                    onChange={e => setEditForm({ ...editForm, enrollmentDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">លេខទូរស័ព្ទអាណាព្យាបាល</label>
                  <input
                    type="tel"
                    value={editForm.parentPhone}
                    onChange={e => setEditForm({ ...editForm, parentPhone: e.target.value })}
                    placeholder="012 345 678"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-sans"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ផ្សេងៗ</label>
                <input
                  type="text"
                  value={editForm.other}
                  onChange={e => setEditForm({ ...editForm, other: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
                >
                  បោះបង់
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#0B3673] text-white text-xs font-bold"
                >
                  រក្សាទុក
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Transfer Student Modal (Director only) */}
      {transferStudent && (
        <div className="print-hide fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="fixed inset-0" onClick={() => setTransferStudent(null)} />
          <div className="relative bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl z-10 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <ArrowRightLeft className="w-4 h-4 text-amber-600" />
                <span>ផ្ទេរថ្នាក់សិស្ស</span>
              </h3>
              <button onClick={() => setTransferStudent(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              ផ្ទេរសិស្ស <strong>«{transferStudent.name}»</strong> ពីថ្នាក់ <strong>{currentClass?.name}</strong> ទៅកាន់៖
            </p>
            <select
              value={transferTargetId}
              onChange={e => setTransferTargetId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-bold"
            >
              {transferTargets.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name} ({toKhmerNum(c.studentsList?.length || 0)} នាក់)
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <button
                onClick={() => setTransferStudent(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
              >
                បោះបង់
              </button>
              <button
                onClick={handleConfirmTransfer}
                className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold"
              >
                បញ្ជាក់ផ្ទេរ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Student Confirmation Modal */}
      {studentToDelete && (
        <div className="print-hide fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="fixed inset-0" onClick={() => setStudentToDelete(null)} />
          <div className="relative bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl z-10 space-y-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-slate-900 text-base">បញ្ជាក់ការលុបសិស្ស</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                តើអ្នកប្រាកដថាចង់លុបសិស្ស <strong>«{studentToDelete.name}»</strong> ចេញពីថ្នាក់{' '}
                <strong>{currentClass?.name}</strong> មែនទេ?
              </p>
            </div>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setStudentToDelete(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
              >
                បោះបង់
              </button>
              <button
                type="button"
                onClick={confirmDeleteStudent}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
              >
                លុបចេញ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
