import React, { useState, useEffect, useMemo } from 'react';
import { 
  ArrowLeft, 
  Users, 
  UserPlus, 
  Search, 
  Printer, 
  Edit3, 
  Trash2, 
  CheckCircle2, 
  X, 
  ChevronDown, 
  BookOpen, 
  GraduationCap, 
  Lock, 
  Sparkles, 
  School, 
  AlertCircle,
  ShieldCheck,
  Check,
  Palette,
  Monitor,
  Languages,
  Filter
} from 'lucide-react';
import { 
  getAllClasses,
  saveStoredKhmerClasses, 
  saveStoredForeignClasses, 
  saveStoredComputerClasses,
  isUserDirector,
  isClassAssignedToTeacher,
  toKhmerNum 
} from '../data/schoolData';

export default function StudentManagementView({ onBack, user }) {
  const [classes, setClasses] = useState(() => getAllClasses());
  const [searchStudent, setSearchStudent] = useState('');
  const [curriculumFilter, setCurriculumFilter] = useState('all'); // for Director: 'all' | 'khmer' | 'foreign' | 'computer'
  const [toastMessage, setToastMessage] = useState(null);

  const isDirector = isUserDirector(user);

  // STRICT ACCESS CONTROL:
  // For Director: Can view and enter students into ALL classes across the whole school
  // For Teacher: Can ONLY view and enter students into classes they are assigned to teach
  const myAssignedClasses = useMemo(() => {
    return classes.filter(c => isClassAssignedToTeacher(c, user));
  }, [classes, user]);

  const availableClasses = isDirector ? classes : myAssignedClasses;

  // Selected Class ID
  const [selectedClassId, setSelectedClassId] = useState(() => {
    if (!isDirector) {
      return myAssignedClasses[0]?.id || null;
    }
    const firstAssigned = classes.find(c => c.teacher && c.teacher !== 'គ្មានគ្រូបង្រៀន');
    return firstAssigned ? firstAssigned.id : (classes[0]?.id || null);
  });

  // Keep selectedClassId valid when availableClasses changes
  useEffect(() => {
    if (availableClasses.length > 0) {
      const exists = availableClasses.some(c => c.id === selectedClassId);
      if (!exists) {
        setSelectedClassId(availableClasses[0].id);
      }
    }
  }, [availableClasses, selectedClassId]);

  // Current active class object
  const currentClass = availableClasses.find(c => c.id === selectedClassId) || availableClasses[0] || null;

  // Sync real-time updates from storage
  useEffect(() => {
    const handleSync = () => {
      setClasses(getAllClasses());
    };
    window.addEventListener('rsr_khmer_classes_updated', handleSync);
    window.addEventListener('rsr_foreign_classes_updated', handleSync);
    window.addEventListener('rsr_computer_classes_updated', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('rsr_khmer_classes_updated', handleSync);
      window.removeEventListener('rsr_foreign_classes_updated', handleSync);
      window.removeEventListener('rsr_computer_classes_updated', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  const triggerToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Helper to persist class updates to proper storage bucket
  const persistClassUpdate = (updatedClasses, targetClassId) => {
    setClasses(updatedClasses);
    if (targetClassId.startsWith('fc-')) {
      const foreignOnly = updatedClasses.filter(c => c.id.startsWith('fc-'));
      saveStoredForeignClasses(foreignOnly);
    } else if (targetClassId.startsWith('cc-')) {
      const compOnly = updatedClasses.filter(c => c.id.startsWith('cc-'));
      saveStoredComputerClasses(compOnly);
    } else {
      const khmerOnly = updatedClasses.filter(c => !c.id.startsWith('fc-') && !c.id.startsWith('cc-'));
      saveStoredKhmerClasses(khmerOnly);
    }
  };

  // Student Form State (6 Fields matching official RSR template)
  const [newStudentKhmer, setNewStudentKhmer] = useState('');
  const [newStudentEnglish, setNewStudentEnglish] = useState('');
  const [newStudentSex, setNewStudentSex] = useState('ប្រុស');
  const [newStudentDob, setNewStudentDob] = useState('');
  const [newStudentEnrollment, setNewStudentEnrollment] = useState(() => {
    const today = new Date();
    const d = String(today.getDate()).padStart(2, '0');
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const y = today.getFullYear();
    return `${d}/${m}/${y}`;
  });
  const [newStudentOther, setNewStudentOther] = useState('');
  const [isAddFormOpen, setIsAddFormOpen] = useState(true);

  // Edit Student Modal State
  const [editingStudent, setEditingStudent] = useState(null);
  const [editStudentData, setEditStudentData] = useState({
    name: '',
    englishName: '',
    gender: 'ប្រុស',
    dob: '',
    enrollmentDate: '',
    other: ''
  });

  // Handle Add Student to current class
  const handleAddStudent = (e) => {
    e.preventDefault();
    if (!newStudentKhmer.trim() || !currentClass) {
      alert('សូមបំពេញឈ្មោះសិស្សជាភាសាខ្មែរ (Name in khmer)!');
      return;
    }

    const currentCount = (currentClass.studentsList || []).length;
    if (currentCount >= currentClass.capacity) {
      alert('ថ្នាក់នេះបានពេញចំណុះកៅអីអតិបរមាហើយ!');
      return;
    }

    const newStudentEntry = {
      id: `st-${Date.now()}`,
      name: newStudentKhmer.trim(),
      englishName: newStudentEnglish.trim(),
      gender: newStudentSex,
      dob: newStudentDob.trim() || '-',
      enrollmentDate: newStudentEnrollment.trim() || new Date().toLocaleDateString('km-KH'),
      other: newStudentOther.trim() || '',
      status: 'កំពុងសិក្សា'
    };

    const updated = classes.map(c => {
      if (c.id === currentClass.id) {
        const nextList = [...(c.studentsList || []), newStudentEntry];
        return {
          ...c,
          currentStudents: nextList.length,
          studentsList: nextList
        };
      }
      return c;
    });

    persistClassUpdate(updated, currentClass.id);
    setNewStudentKhmer('');
    setNewStudentEnglish('');
    setNewStudentDob('');
    setNewStudentOther('');
    triggerToast(`បានបញ្ចូលសិស្ស «${newStudentEntry.name}» ទៅក្នុង ${currentClass.name}!`);
  };

  // Handle Open Edit Student
  const handleOpenEditStudent = (student) => {
    setEditingStudent(student);
    setEditStudentData({
      name: student.name || '',
      englishName: student.englishName || '',
      gender: student.gender || 'ប្រុស',
      dob: student.dob !== '-' ? (student.dob || '') : '',
      enrollmentDate: student.enrollmentDate !== '-' ? (student.enrollmentDate || student.enrolledAt || '') : '',
      other: student.other !== '-' ? (student.other || '') : ''
    });
  };

  // Handle Save Edit Student
  const handleSaveEditStudent = (e) => {
    e.preventDefault();
    if (!editingStudent || !editStudentData.name.trim() || !currentClass) return;

    const updated = classes.map(c => {
      if (c.id === currentClass.id) {
        const nextList = (c.studentsList || []).map(st => {
          if (st.id === editingStudent.id) {
            return {
              ...st,
              name: editStudentData.name.trim(),
              englishName: editStudentData.englishName.trim(),
              gender: editStudentData.gender,
              dob: editStudentData.dob.trim() || '-',
              enrollmentDate: editStudentData.enrollmentDate.trim() || '-',
              other: editStudentData.other.trim() || ''
            };
          }
          return st;
        });
        return {
          ...c,
          studentsList: nextList
        };
      }
      return c;
    });

    persistClassUpdate(updated, currentClass.id);
    setEditingStudent(null);
    triggerToast('បានកែប្រែទិន្នន័យសិស្សជោគជ័យ!');
  };

  // Handle Delete Student
  const handleDeleteStudent = (studentId, studentName) => {
    if (!currentClass) return;
    if (!window.confirm(`តើអ្នកពិតជាចង់លុបសិស្ស «${studentName}» មែនទេ?`)) return;

    const updated = classes.map(c => {
      if (c.id === currentClass.id) {
        const nextList = (c.studentsList || []).filter(st => st.id !== studentId);
        return {
          ...c,
          currentStudents: nextList.length,
          studentsList: nextList
        };
      }
      return c;
    });

    persistClassUpdate(updated, currentClass.id);
    triggerToast(`បានលុបសិស្ស «${studentName}» ចេញពីបញ្ជី`);
  };

  // Filter students
  const studentsList = currentClass?.studentsList || [];
  const filteredStudents = studentsList.filter(st => 
    (st.name && st.name.toLowerCase().includes(searchStudent.toLowerCase())) ||
    (st.englishName && st.englishName.toLowerCase().includes(searchStudent.toLowerCase())) ||
    (st.gender && st.gender.toLowerCase().includes(searchStudent.toLowerCase())) ||
    (st.other && st.other.toLowerCase().includes(searchStudent.toLowerCase()))
  );

  // Filter classes for pills
  const displayedClasses = availableClasses.filter(c => {
    if (!isDirector || curriculumFilter === 'all') return true;
    if (curriculumFilter === 'khmer') return !c.id.startsWith('fc-') && !c.id.startsWith('cc-');
    if (curriculumFilter === 'foreign') return c.id.startsWith('fc-');
    if (curriculumFilter === 'computer') return c.id.startsWith('cc-');
    return true;
  });

  return (
    <div className="space-y-4 sm:space-y-6 animate-in fade-in duration-200 font-khmer pb-12">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-[#0B3673] text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 animate-in slide-in-from-top-4 duration-200 border border-blue-400/40 text-xs sm:text-sm font-battambang">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. TOP HEADER & EXECUTIVE COMMAND BAR (Screen only) */}
      <div className="print-hide bg-white/95 backdrop-blur-md rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 border border-slate-200/90 shadow-[0_4px_20px_-4px_rgba(11,54,115,0.06)] flex flex-col md:flex-row md:items-center justify-between gap-3.5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="group flex items-center gap-2 px-3 sm:px-4 py-2 sm:py-2.5 bg-slate-50 hover:bg-blue-50 active:scale-95 text-[#0B3673] border border-slate-200/90 hover:border-blue-300 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-bold shadow-2xs transition-all duration-200 shrink-0"
            title="ត្រឡប់ក្រោយ"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
            <span className="font-battambang font-bold">ថយក្រោយ</span>
          </button>

          <div className="h-8 w-px bg-slate-200 hidden sm:block" />

          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-[#0B3673] to-blue-600 text-white shadow-sm font-bold shrink-0">
                <UserPlus className="w-4 h-4 sm:w-5 sm:h-5" />
              </span>
              <div>
                <h2 className="text-sm sm:text-lg lg:text-xl font-bold text-slate-900 tracking-tight truncate flex items-center gap-2">
                  <span className="font-battambang font-bold">គ្រប់គ្រងសិស្ស</span>
                  <span className="text-xs sm:text-sm font-sans font-medium text-slate-500 hidden sm:inline">(Student Directory & Records)</span>
                </h2>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className={`inline-flex items-center gap-1 text-[10px] sm:text-[11px] px-2.5 py-0.5 rounded-full font-battambang font-semibold border ${
                    isDirector 
                      ? 'bg-amber-50 text-amber-900 border-amber-200' 
                      : 'bg-blue-50 text-[#0B3673] border-blue-200'
                  }`}>
                    {isDirector ? `👑 នាយកសាលា (${user?.name || 'រិន សារ៉ន'})` : '👨‍🏫 សិទ្ធិគ្រូបង្រៀន'}
                  </span>
                  <span className="text-[10px] sm:text-xs text-slate-500 font-battambang truncate hidden sm:inline">
                    {isDirector 
                      ? `លោកនាយក ${user?.name || 'រិន សារ៉ន'} អាចពិនិត្យ និងបញ្ចូលសិស្សក្នុងគ្រប់ថ្នាក់ទូទាំងសាលា` 
                      : `អាចបញ្ចូលសិស្សបានតែក្នុងថ្នាក់ទទួលបន្ទុកបង្រៀន (${user?.name || currentClass?.teacher || 'លោកគ្រូ/អ្នកគ្រូ'})`}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Action Controls: Print + Toggle Form */}
        <div className="flex items-center gap-2 self-end md:self-auto shrink-0 font-battambang">
          <button
            type="button"
            onClick={() => setIsAddFormOpen(!isAddFormOpen)}
            className={`px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition flex items-center gap-1.5 shadow-xs border ${
              isAddFormOpen 
                ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300/80' 
                : 'bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white border-emerald-700 shadow-emerald-600/20'
            }`}
          >
            {isAddFormOpen ? <X className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
            <span>{isAddFormOpen ? 'បិទប្រអប់បញ្ចូល' : '+ បញ្ចូលសិស្សថ្មី'}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2.5 bg-[#0B3673] hover:bg-[#07244f] active:scale-95 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md transition flex items-center gap-2 border border-blue-900/60"
            title="បោះពុម្ពសន្លឹកបញ្ជីរាយនាមសិស្សជាក្រដាស A4"
          >
            <Printer className="w-4 h-4" />
            <span>បោះពុម្ព (Print A4)</span>
          </button>
        </div>
      </div>

      {/* ACCESS CONTROL CHECK FOR TEACHER WITH NO CLASS */}
      {!isDirector && myAssignedClasses.length === 0 ? (
        <div className="bg-white rounded-3xl p-6 sm:p-12 text-center border border-slate-200/90 shadow-sm space-y-4 max-w-xl mx-auto my-8 font-battambang">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-200 shadow-inner">
            <Lock className="w-8 h-8 stroke-[1.8]" />
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            <span>រង់ចាំការចាត់តាំងថ្នាក់ពីនាយកសាលា</span>
          </div>

          <h3 className="font-moul text-base sm:text-lg text-slate-900 leading-relaxed">
            មិនទាន់មានថ្នាក់ដែលលោកគ្រូ/អ្នកគ្រូទទួលបន្ទុកនៅឡើយទេ
          </h3>

          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-left text-xs text-slate-600 leading-relaxed space-y-2">
            <p>
              សូមគោរពជម្រាបជូនលោកគ្រូ/អ្នកគ្រូ <strong className="text-[#0B3673] font-bold">{user?.name}</strong> ៖
            </p>
            <p>
              តាមគោលការណ៍រដ្ឋបាលរបស់សាលា លោកគ្រូ/អ្នកគ្រូអាចមើល និងបញ្ចូលឈ្មោះសិស្សបានតែក្នុង <strong>«ថ្នាក់ដែលខ្លួនទទួលបន្ទុកបង្រៀនផ្ទាល់តែប៉ុណ្ណោះ»</strong>។
            </p>
            <p>
              សូមទាក់ទងលោកនាយកសាលា ដើម្បីចាត់តាំងថ្នាក់បង្រៀនជូនលោកគ្រូ/អ្នកគ្រូ។
            </p>
          </div>

          <button
            type="button"
            onClick={onBack}
            className="px-5 py-2.5 bg-[#0B3673] hover:bg-[#082b5d] text-white rounded-xl text-xs sm:text-sm font-bold shadow-md transition"
          >
            ត្រឡប់ក្រោយ
          </button>
        </div>
      ) : (
        <>
          {/* 2. CLASS SELECTOR BAR (For Director: All Classes; For Teacher: Assigned Classes Only) */}
          <div className="print-hide bg-white rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 border border-slate-200/90 shadow-2xs space-y-3 font-battambang">
            <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2.5 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <GraduationCap className="w-4 h-4 text-[#0B3673]" />
                  <span>ជ្រើសរើសថ្នាក់គ្រប់គ្រងសិស្ស៖</span>
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-800 border border-blue-200">
                  {isDirector ? 'សិទ្ធិនាយក (គ្រប់ថ្នាក់)' : `ថ្នាក់បន្ទុក៖ ${currentClass?.name}`}
                </span>
              </div>

              {/* Curriculum Filters (For Director) */}
              {isDirector && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                  {[
                    { id: 'all', label: 'ថ្នាក់ទាំងអស់' },
                    { id: 'khmer', label: 'ភាសាខ្មែរ' },
                    { id: 'foreign', label: 'ភាសាបរទេស' },
                    { id: 'computer', label: 'កុំព្យូទ័រ' }
                  ].map(tab => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setCurriculumFilter(tab.id)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                        curriculumFilter === tab.id
                          ? 'bg-[#0B3673] text-white shadow-2xs'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Class Pill Carousel / Selector */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1.5 scrollbar-thin">
              {displayedClasses.map(c => {
                const isSelected = c.id === currentClass?.id;
                const studentCount = (c.studentsList || []).length;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedClassId(c.id)}
                    className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition flex items-center gap-2 whitespace-nowrap shrink-0 border ${
                      isSelected
                        ? 'bg-gradient-to-r from-[#0B3673] to-[#0d47a1] text-white border-[#0B3673] shadow-md ring-2 ring-blue-300'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    <span>{c.name}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                    }`}>
                      {toKhmerNum(studentCount)} នាក់
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. COLLAPSIBLE ADD STUDENT FORM (MATCHING OFFICIAL TEMPLATE) */}
          {isAddFormOpen && (
            <div className="print-hide bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-emerald-300/70 shadow-[0_4px_25px_-4px_rgba(16,185,129,0.12)] space-y-4 animate-in slide-in-from-top-3 duration-200 font-battambang bg-gradient-to-b from-emerald-50/30 via-white to-white">
              <div className="flex items-center justify-between pb-3 border-b border-emerald-100">
                <div className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center font-bold shadow-xs">
                    <UserPlus className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="font-bold text-sm sm:text-base text-slate-900 flex items-center gap-2">
                      <span>បញ្ចូលសិស្សថ្មីទៅក្នុងថ្នាក់</span>
                      <span className="text-[#0B3673] font-bold px-2.5 py-0.5 rounded-lg bg-blue-50 border border-blue-200">{currentClass?.name}</span>
                    </h3>
                    <p className="text-[11px] sm:text-xs text-slate-500 font-normal mt-0.5">បំពេញព័ត៌មានតាមទម្រង់រដ្ឋបាលផ្លូវការរបស់សាលា អ.អេស.អ</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddFormOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition"
                  title="បិទផ្ទាំង"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleAddStudent} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                  {/* 1. Name in khmer */}
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1.5 font-battambang">
                      ១. ឈ្មោះជាភាសាខ្មែរ (Name in khmer) <span className="text-rose-500 font-bold">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={newStudentKhmer}
                      onChange={(e) => setNewStudentKhmer(e.target.value)}
                      placeholder="ឧ. អ៊ី សុទ្ធានី"
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-300 hover:border-slate-400 focus:border-[#0B3673] rounded-xl text-xs sm:text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B3673]/20 shadow-2xs transition font-battambang"
                    />
                  </div>

                  {/* 2. Name in English */}
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1.5 font-battambang">
                      ២. ឈ្មោះជាភាសាអង់គ្លេស (Name in English)
                    </label>
                    <input
                      type="text"
                      value={newStudentEnglish}
                      onChange={(e) => setNewStudentEnglish(e.target.value)}
                      placeholder="e.g. Y SOTHEANY"
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-300 hover:border-slate-400 focus:border-[#0B3673] rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0B3673]/20 shadow-2xs transition font-sans uppercase"
                    />
                  </div>

                  {/* 3. Sex */}
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1.5 font-battambang">
                      ៣. ភេទ (Sex) <span className="text-rose-500 font-bold">*</span>
                    </label>
                    <select
                      value={newStudentSex}
                      onChange={(e) => setNewStudentSex(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-300 hover:border-slate-400 focus:border-[#0B3673] rounded-xl text-xs sm:text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B3673]/20 shadow-2xs transition cursor-pointer font-battambang"
                    >
                      <option value="ប្រុស">ប្រុស (Male)</option>
                      <option value="ស្រី">ស្រី (Female)</option>
                    </select>
                  </div>

                  {/* 4. Date of Birth */}
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1.5 font-battambang">
                      ៤. ថ្ងៃខែឆ្នាំកំណើត (Date of Birth)
                    </label>
                    <input
                      type="text"
                      value={newStudentDob}
                      onChange={(e) => setNewStudentDob(e.target.value)}
                      placeholder="ឧ. 15/03/2018 ឬ 15 មីនា 2018"
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-300 hover:border-slate-400 focus:border-[#0B3673] rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0B3673]/20 shadow-2xs transition font-battambang"
                    />
                  </div>

                  {/* 5. Date of Enrollment */}
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1.5 font-battambang">
                      ៥. ថ្ងៃចូលរៀន (Date of Enrollment)
                    </label>
                    <input
                      type="text"
                      value={newStudentEnrollment}
                      onChange={(e) => setNewStudentEnrollment(e.target.value)}
                      placeholder="DD/MM/YYYY"
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-300 hover:border-slate-400 focus:border-[#0B3673] rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0B3673]/20 shadow-2xs transition font-battambang"
                    />
                  </div>

                  {/* 6. Other */}
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1.5 font-battambang">
                      ៦. ផ្សេងៗ (Other)
                    </label>
                    <input
                      type="text"
                      value={newStudentOther}
                      onChange={(e) => setNewStudentOther(e.target.value)}
                      placeholder="សម្គាល់ផ្សេងៗ..."
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-300 hover:border-slate-400 focus:border-[#0B3673] rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0B3673]/20 shadow-2xs transition font-battambang"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setNewStudentKhmer('');
                      setNewStudentEnglish('');
                      setNewStudentDob('');
                      setNewStudentOther('');
                    }}
                    className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs sm:text-sm font-bold transition font-battambang"
                  >
                    បោះបង់
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 active:scale-95 text-white rounded-xl text-xs sm:text-sm font-bold transition shadow-md shadow-emerald-700/20 flex items-center gap-2 font-battambang"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>+ បញ្ចូលសិស្សទៅក្នុងតារាង</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* 4. SEARCH & STATS ROW (Screen only) */}
          <div className="print-hide flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl p-3 sm:p-3.5 border border-slate-200/90 shadow-2xs font-battambang">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchStudent}
                onChange={(e) => setSearchStudent(e.target.value)}
                placeholder="ស្វែងរកតាមឈ្មោះ/ភេទ/ផ្សេងៗ..."
                className="w-full pl-9 pr-3.5 py-2 bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 focus:border-[#0B3673] rounded-xl text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#0B3673]/15 transition"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-700">
              <span className="px-3 py-1.5 bg-blue-50 text-[#0B3673] rounded-xl border border-blue-200/80 font-bold shadow-2xs">
                ថ្នាក់៖ <strong>{currentClass?.name}</strong>
              </span>
              <span className="px-3 py-1.5 bg-slate-100 text-slate-800 rounded-xl shadow-2xs">
                សរុប៖ <strong>{toKhmerNum(studentsList.length)}</strong> នាក់
              </span>
              <span className="px-3 py-1.5 bg-pink-50 text-pink-700 rounded-xl border border-pink-200/80 shadow-2xs">
                ស្រី៖ <strong>{toKhmerNum(studentsList.filter(s => s.gender === 'ស្រី').length)}</strong>
              </span>
              <span className="px-3 py-1.5 bg-sky-50 text-sky-700 rounded-xl border border-sky-200/80 shadow-2xs">
                ប្រុស៖ <strong>{toKhmerNum(studentsList.filter(s => s.gender === 'ប្រុស').length)}</strong>
              </span>
            </div>
          </div>

          {/* 5. THE OFFICIAL SCHOOL ROSTER DOCUMENT (A4 SHEET) */}
          <div className="bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-10 border border-slate-300 shadow-[0_8px_30px_rgb(0,0,0,0.06)] print:border-none print:p-0 print:shadow-none print-sheet space-y-6">
            {/* Header Block with Official Moul Font */}
            <div className="relative flex items-center justify-between pb-4 border-b-2 border-slate-200">
              {/* Circular Official Seal on Left */}
              <div className="w-20 sm:w-28 shrink-0 flex items-center justify-start">
                <img 
                  src="./logo.png" 
                  alt="RSR International School" 
                  className="w-16 h-16 sm:w-24 sm:h-24 object-contain drop-shadow-xs" 
                />
              </div>

              {/* Centered School Titles with Official Muol Font */}
              <div className="flex-1 text-center px-2">
                <h2 className="font-moul text-base sm:text-2xl text-[#0B3673] tracking-wide leading-relaxed drop-shadow-xs">
                  សាលាចំណេះទូទៅ អ.អេស.អ
                </h2>
                <h3 className="text-xs sm:text-sm font-sans font-black text-[#0B3673] tracking-[0.25em] uppercase mt-0.5">
                  R.S.R GENERAL EDUCATION SCHOOL
                </h3>
                <p className="text-xs sm:text-lg text-[#5B21B6] mt-2.5 tracking-wide leading-relaxed">
                  <span className="font-moul">បញ្ជីរាយនាមសិស្សសម្រាប់ថ្នាក់</span>{' '}
                  <span className="font-battambang font-bold underline decoration-dotted underline-offset-4 px-2 text-base sm:text-xl text-[#0B3673]">
                    {currentClass?.name || '....................'}
                  </span>{' '}
                  <span className="font-moul">ឆ្នាំសិក្សា</span>{' '}
                  <span className="font-battambang font-bold underline decoration-dotted underline-offset-4 px-2 text-base sm:text-xl text-[#0B3673]">
                    ២០២៦-២០២៧
                  </span>
                </p>
              </div>

              {/* Right Spacer / Badge */}
              <div className="w-20 sm:w-28 shrink-0 flex items-center justify-end print:hidden">
                <span className="text-[10px] font-battambang font-bold text-slate-500 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-lg">
                  ទម្រង់ផ្លូវការ RSR
                </span>
              </div>
            </div>

            {/* Official Table with Battambang Font & Blue/Yellow Header */}
            <div className="overflow-x-auto rounded-2xl border border-slate-300/90 shadow-2xs">
              <table className="w-full border-collapse text-xs sm:text-sm font-battambang">
                <thead>
                  <tr className="bg-gradient-to-r from-[#0B3673] via-[#0d47a1] to-[#0B3673] print-table-header text-[#FFF176] font-battambang font-bold text-center border-b-2 border-amber-400">
                    <th className="border border-blue-900/50 py-3 px-2 w-14 text-center font-bold whitespace-nowrap">
                      <div className="text-xs font-bold text-[#FFDE59]">Nº</div>
                      <div className="text-[10px] text-blue-200 font-sans font-normal">No.</div>
                    </th>
                    <th className="border border-blue-900/50 py-3 px-3 text-left font-bold min-w-[150px]">
                      <div className="text-xs sm:text-sm font-bold text-[#FFDE59]">ឈ្មោះជាភាសាខ្មែរ</div>
                      <div className="text-[10px] text-blue-200 font-sans font-normal uppercase tracking-wider">Name in khmer</div>
                    </th>
                    <th className="border border-blue-900/50 py-3 px-3 text-left font-bold min-w-[150px]">
                      <div className="text-xs sm:text-sm font-bold text-[#FFDE59]">ឈ្មោះជាឡាតាំង</div>
                      <div className="text-[10px] text-blue-200 font-sans font-normal uppercase tracking-wider">Name in English</div>
                    </th>
                    <th className="border border-blue-900/50 py-3 px-2 w-20 text-center font-bold whitespace-nowrap">
                      <div className="text-xs sm:text-sm font-bold text-[#FFDE59]">ភេទ</div>
                      <div className="text-[10px] text-blue-200 font-sans font-normal uppercase tracking-wider">Sex</div>
                    </th>
                    <th className="border border-blue-900/50 py-3 px-3 w-32 text-center font-bold whitespace-nowrap">
                      <div className="text-xs sm:text-sm font-bold text-[#FFDE59]">ថ្ងៃខែឆ្នាំកំណើត</div>
                      <div className="text-[10px] text-blue-200 font-sans font-normal uppercase tracking-wider">Date of Birth</div>
                    </th>
                    <th className="border border-blue-900/50 py-3 px-3 w-36 text-center font-bold whitespace-nowrap">
                      <div className="text-xs sm:text-sm font-bold text-[#FFDE59]">ថ្ងៃចូលរៀន</div>
                      <div className="text-[10px] text-blue-200 font-sans font-normal uppercase tracking-wider">Date of Enrollment</div>
                    </th>
                    <th className="border border-blue-900/50 py-3 px-3 min-w-[110px] text-left font-bold">
                      <div className="text-xs sm:text-sm font-bold text-[#FFDE59]">ផ្សេងៗ</div>
                      <div className="text-[10px] text-blue-200 font-sans font-normal uppercase tracking-wider">Other</div>
                    </th>
                    <th className="border border-blue-900/50 py-3 px-2 w-24 text-center font-bold print-hide">
                      <div className="text-xs text-[#FFDE59]">សកម្មភាព</div>
                      <div className="text-[10px] text-blue-200 font-sans font-normal uppercase tracking-wider">Action</div>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {/* Actual Registered Students - Sequence number ONLY counts up to registered students */}
                  {filteredStudents.map((st, idx) => (
                    <tr key={st.id || idx} className="hover:bg-blue-50/60 even:bg-slate-50/50 transition-colors border-b border-slate-200">
                      <td className="border border-slate-300 py-3 px-2 text-center">
                        <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-blue-50 text-[#0B3673] font-bold text-xs border border-blue-200/90 shadow-2xs font-battambang">
                          {idx + 1}
                        </span>
                      </td>
                      <td className="border border-slate-300 py-3 px-3 font-battambang font-bold text-slate-900 text-sm">
                        {st.name}
                      </td>
                      <td className="border border-slate-300 py-3 px-3 font-sans font-semibold text-slate-800 text-xs sm:text-sm uppercase tracking-wide">
                        {st.englishName || '-'}
                      </td>
                      <td className="border border-slate-300 py-3 px-2 text-center font-battambang">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
                          st.gender === 'ស្រី'
                            ? 'bg-pink-50 text-pink-700 border border-pink-200'
                            : 'bg-blue-50 text-blue-700 border border-blue-200'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${st.gender === 'ស្រី' ? 'bg-pink-500' : 'bg-blue-500'}`} />
                          <span>{st.gender}</span>
                        </span>
                      </td>
                      <td className="border border-slate-300 py-3 px-3 text-center text-xs sm:text-sm font-battambang text-slate-700">
                        {st.dob && st.dob !== '-' ? st.dob : '-'}
                      </td>
                      <td className="border border-slate-300 py-3 px-3 text-center text-xs sm:text-sm font-battambang text-slate-700">
                        {st.enrollmentDate || st.enrolledAt || '-'}
                      </td>
                      <td className="border border-slate-300 py-3 px-3 text-xs font-battambang text-slate-600">
                        {st.other || '-'}
                      </td>
                      <td className="border border-slate-300 py-3 px-2 text-center print-hide">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEditStudent(st)}
                            className="p-1.5 hover:bg-blue-100 text-blue-600 hover:text-blue-800 rounded-lg transition"
                            title="កែសម្រួលទិន្នន័យសិស្ស"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteStudent(st.id, st.name)}
                            className="p-1.5 hover:bg-rose-100 text-rose-500 hover:text-rose-700 rounded-lg transition"
                            title="លុបសិស្ស"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {/* Empty state when NO students are entered yet */}
                  {filteredStudents.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-12 px-4 text-center bg-slate-50/50 border border-slate-300">
                        <div className="flex flex-col items-center justify-center gap-2.5 max-w-md mx-auto text-slate-500 font-battambang">
                          <div className="w-14 h-14 rounded-2xl bg-blue-50 border border-blue-200/80 text-[#0B3673] flex items-center justify-center shadow-xs">
                            <Users className="w-7 h-7 stroke-[1.8]" />
                          </div>
                          <p className="font-bold text-slate-800 text-sm sm:text-base">
                            មិនទាន់មានសិស្សក្នុងបញ្ជីថ្នាក់ «{currentClass?.name}» នៅឡើយទេ
                          </p>
                          <p className="text-xs text-slate-500 leading-relaxed">
                            ចំនួនលេខរៀងនឹងលោតស្វ័យប្រវត្តិតាមសិស្សដែលបានបញ្ចូលជាក់ស្តែង។ សូមបំពេញព័ត៌មានខាងលើ រួចចុចប៊ូតុង <strong className="text-emerald-700 font-bold">«+ បញ្ចូលសិស្សទៅក្នុងតារាង»</strong>។
                          </p>
                        </div>
                      </td>
                    </tr>
                  )}

                  {/* Print-only template rows (for handwritten additions if printed), with NO sequence numbers in Nº */}
                  {Array.from({ length: Math.max(0, 10 - filteredStudents.length) }).map((_, i) => (
                    <tr key={`blank-${i}`} className="hidden print:table-row h-9">
                      <td className="border border-slate-700 py-2 px-2 text-center"></td>
                      <td className="border border-slate-700 py-2 px-3"></td>
                      <td className="border border-slate-700 py-2 px-3"></td>
                      <td className="border border-slate-700 py-2 px-2"></td>
                      <td className="border border-slate-700 py-2 px-3"></td>
                      <td className="border border-slate-700 py-2 px-3"></td>
                      <td className="border border-slate-700 py-2 px-3"></td>
                      <td className="border border-slate-700 py-2 px-2 print-hide"></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Document Footer with Signatures for Print */}
            <div className="pt-8 grid grid-cols-2 gap-8 text-xs sm:text-sm font-battambang text-slate-900">
              <div className="text-center space-y-1.5">
                <p className="font-moul text-sm text-[#0B3673]">បានឃើញ និងឯកភាព</p>
                <p className="font-bold text-xs text-slate-700">នាយកសាលា</p>
                <div className="h-16"></div>
                <p className="font-bold text-slate-900 font-battambang">រិន សារ៉ន</p>
              </div>
              <div className="text-center space-y-1.5">
                <p className="text-xs text-slate-600">ថ្ងៃទី........ ខែ........ ឆ្នាំ២០២៦</p>
                <p className="font-bold text-sm text-[#0B3673]">គ្រូទទួលបន្ទុកថ្នាក់</p>
                <div className="h-16"></div>
                <p className="font-bold text-slate-900">{currentClass?.teacher || '................................................'}</p>
              </div>
            </div>
          </div>
        </>
      )}

      {/* EDIT STUDENT MODAL */}
      {editingStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150 font-battambang">
          <div className="fixed inset-0" onClick={() => setEditingStudent(null)} />
          <div className="relative bg-white rounded-3xl max-w-lg w-full p-5 sm:p-7 shadow-2xl z-10 animate-in zoom-in-95 duration-150 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-blue-100 text-[#0B3673] flex items-center justify-center font-bold">
                  <Edit3 className="w-4 h-4" />
                </span>
                <div>
                  <h4 className="font-bold text-sm sm:text-base text-slate-900">
                    កែប្រែព័ត៌មានសិស្ស «{editingStudent.name}»
                  </h4>
                  <p className="text-[11px] text-slate-500">ថ្នាក់៖ {currentClass?.name}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditStudent} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  ១. ឈ្មោះជាភាសាខ្មែរ (Name in khmer) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editStudentData.name}
                  onChange={(e) => setEditStudentData({ ...editStudentData, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-bold text-slate-900 focus:outline-none focus:border-[#0B3673]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  ២. ឈ្មោះជាភាសាអង់គ្លេស (Name in English)
                </label>
                <input
                  type="text"
                  value={editStudentData.englishName}
                  onChange={(e) => setEditStudentData({ ...editStudentData, englishName: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#0B3673] font-sans"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    ៣. ភេទ (Sex)
                  </label>
                  <select
                    value={editStudentData.gender}
                    onChange={(e) => setEditStudentData({ ...editStudentData, gender: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-bold text-slate-900 focus:outline-none focus:border-[#0B3673]"
                  >
                    <option value="ប្រុស">ប្រុស (Male)</option>
                    <option value="ស្រី">ស្រី (Female)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    ៤. ថ្ងៃខែឆ្នាំកំណើត (DOB)
                  </label>
                  <input
                    type="text"
                    value={editStudentData.dob}
                    onChange={(e) => setEditStudentData({ ...editStudentData, dob: e.target.value })}
                    placeholder="DD/MM/YYYY"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#0B3673]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    ៥. ថ្ងៃចូលរៀន (Enrollment)
                  </label>
                  <input
                    type="text"
                    value={editStudentData.enrollmentDate}
                    onChange={(e) => setEditStudentData({ ...editStudentData, enrollmentDate: e.target.value })}
                    placeholder="DD/MM/YYYY"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#0B3673]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    ៦. ផ្សេងៗ (Other)
                  </label>
                  <input
                    type="text"
                    value={editStudentData.other}
                    onChange={(e) => setEditStudentData({ ...editStudentData, other: e.target.value })}
                    placeholder="សម្គាល់..."
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#0B3673]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
                >
                  បោះបង់
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0B3673] hover:bg-[#082b5d] text-white rounded-xl text-xs font-bold shadow-md transition"
                >
                  រក្សាទុកការកែប្រែ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
