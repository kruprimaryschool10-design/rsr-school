import React, { useState, useEffect } from 'react';
import { 
  ArrowLeft, 
  Search, 
  Plus, 
  Users, 
  Edit3, 
  Lock, 
  Unlock, 
  X, 
  CheckCircle2, 
  Trash2, 
  BookOpen, 
  GraduationCap, 
  UserCheck, 
  Sparkles,
  ChevronDown,
  Printer,
  FileSpreadsheet,
  AlertCircle,
  Building,
  Clock,
  UserPlus,
  RefreshCw
} from 'lucide-react';
import { 
  getStoredKhmerClasses, 
  saveStoredKhmerClasses, 
  getStoredTeachers, 
  saveStoredTeachers,
  toKhmerNum 
} from '../data/schoolData';

export default function KhmerClassesView({ onBack }) {
  const [classes, setClasses] = useState(() => getStoredKhmerClasses());
  const [teachers, setTeachers] = useState(() => getStoredTeachers());

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [gradeFilter, setGradeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState(null);
  const [rosterClass, setRosterClass] = useState(null);
  const [classToDelete, setClassToDelete] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  // Form data for adding a class
  const [newClassData, setNewClassData] = useState({
    name: '',
    subName: '',
    code: '',
    grade: 'ថ្នាក់ទី១',
    capacity: 30,
    currentStudents: 0,
    teacher: 'គ្មានគ្រូបង្រៀន',
    room: 'បន្ទប់ A-01',
    shift: 'ព្រឹក',
    status: 'active'
  });

  // Form data for editing a class
  const [editFormData, setEditFormData] = useState({
    name: '',
    subName: '',
    code: '',
    grade: 'ថ្នាក់ទី១',
    capacity: 30,
    currentStudents: 0,
    teacher: 'គ្មានគ្រូបង្រៀន',
    room: 'បន្ទប់ A-01',
    shift: 'ព្រឹក',
    status: 'active'
  });

  // New student form inside roster modal
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentGender, setNewStudentGender] = useState('ប្រុស');

  // Real-time synchronization with Teacher Accounts (គណនីគ្រូបង្រៀន)
  useEffect(() => {
    const syncTeacherAccounts = () => {
      const latestTeachers = getStoredTeachers();
      setTeachers(latestTeachers);

      // Verify that all assigned teachers currently exist in Teacher Accounts (including Director រិន សារ៉ន who also teaches)
      const validNames = latestTeachers.map(t => t.name);
      setClasses(prevClasses => {
        let hasMismatches = false;
        const cleaned = prevClasses.map(c => {
          if (c.teacher && c.teacher !== 'គ្មានគ្រូបង្រៀន' && !validNames.some(name => c.teacher === name || c.teacher.includes(name))) {
            hasMismatches = true;
            return {
              ...c,
              teacher: 'គ្មានគ្រូបង្រៀន',
              teacherId: null,
              teacherUsername: null,
              currentStudents: 0
            };
          }
          return c;
        });

        if (hasMismatches) {
          saveStoredKhmerClasses(cleaned);
          return cleaned;
        }
        return prevClasses;
      });
    };

    syncTeacherAccounts();
    window.addEventListener('rsr_teachers_updated', syncTeacherAccounts);
    window.addEventListener('storage', syncTeacherAccounts);

    return () => {
      window.removeEventListener('rsr_teachers_updated', syncTeacherAccounts);
      window.removeEventListener('storage', syncTeacherAccounts);
    };
  }, []);

  // Save classes to localStorage
  useEffect(() => {
    saveStoredKhmerClasses(classes);
  }, [classes]);

  // Toast trigger
  const triggerToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  // All registered staff from 'គណនីគ្រូបង្រៀន' (including Director រិន សារ៉ន who also teaches classes)
  const registeredTeachers = teachers;

  // Grade options
  const gradeOptions = [
    'មត្តេយ្យ',
    'ថ្នាក់ទី១',
    'ថ្នាក់ទី២',
    'ថ្នាក់ទី៣',
    'ថ្នាក់ទី៤',
    'ថ្នាក់ទី៥',
    'ថ្នាក់ទី៦'
  ];

  // Filtered classes logic
  const filteredClasses = classes.filter((cls) => {
    const matchesSearch = 
      cls.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cls.subName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cls.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cls.teacher.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesGrade = gradeFilter === 'all' || cls.grade === gradeFilter;
    const matchesStatus = statusFilter === 'all' || cls.status === statusFilter;

    return matchesSearch && matchesGrade && matchesStatus;
  });

  // Summary KPIs
  const totalClassesCount = classes.length;
  const activeClassesCount = classes.filter(c => c.status === 'active').length;
  const totalStudentsCount = classes.reduce((sum, c) => sum + (Number(c.currentStudents) || 0), 0);
  const totalCapacityCount = classes.reduce((sum, c) => sum + (Number(c.capacity) || 0), 0);

  // Toggle Lock/Unlock Status
  const toggleLockStatus = (cls) => {
    const newStatus = cls.status === 'active' ? 'locked' : 'active';
    const updated = classes.map(c => 
      c.id === cls.id ? { ...c, status: newStatus } : c
    );
    setClasses(updated);
    triggerToast(newStatus === 'locked' ? `បានចាក់សោ «${cls.name}»` : `បានបើកដំណើរការ «${cls.name}»`);
  };

  // Open Edit Modal
  const handleOpenEdit = (cls) => {
    setEditingClass(cls);
    setEditFormData({
      name: cls.name,
      subName: cls.subName,
      code: cls.code,
      grade: cls.grade,
      capacity: cls.capacity,
      currentStudents: cls.currentStudents,
      teacher: cls.teacher || 'គ្មានគ្រូបង្រៀន',
      room: cls.room || 'បន្ទប់ A-01',
      shift: cls.shift || 'ព្រឹក',
      status: cls.status
    });
  };

  // Save Edit - ONLY from registered teacher accounts
  const handleSaveEdit = (e) => {
    e.preventDefault();
    if (!editFormData.name.trim()) return;

    // Find the teacher strictly from registered teacher accounts
    const selectedTeacher = registeredTeachers.find(t => t.name === editFormData.teacher);

    const updated = classes.map(c => {
      if (c.id === editingClass.id) {
        return {
          ...c,
          ...editFormData,
          teacher: selectedTeacher ? selectedTeacher.name : 'គ្មានគ្រូបង្រៀន',
          teacherId: selectedTeacher ? selectedTeacher.id : null,
          teacherUsername: selectedTeacher ? selectedTeacher.username : null,
          capacity: Math.max(1, Number(editFormData.capacity) || 30),
          currentStudents: Math.max(0, Number(editFormData.currentStudents) || 0)
        };
      }
      return c;
    });

    // Synchronize to teacher account in 'គណនីគ្រូបង្រៀន'
    try {
      const storedTeachers = getStoredTeachers();
      const updatedTeachers = storedTeachers.map(t => {
        if (selectedTeacher && (t.id === selectedTeacher.id || t.name === selectedTeacher.name)) {
          return { ...t, assignedClass: editFormData.name, classRole: `គ្រូបន្ទុក${editFormData.name}` };
        }
        // If this teacher previously held this class but was replaced, clear it
        if (t.assignedClass === editFormData.name && (!selectedTeacher || t.id !== selectedTeacher.id)) {
          return { ...t, assignedClass: null, classRole: 'គ្រូបន្ទុកថ្នាក់' };
        }
        return t;
      });
      saveStoredTeachers(updatedTeachers);
    } catch (err) {
      console.error(err);
    }

    setClasses(updated);
    saveStoredKhmerClasses(updated);
    setEditingClass(null);
    triggerToast(selectedTeacher 
      ? `បានចាត់តាំងលោកគ្រូ/អ្នកគ្រូ «${selectedTeacher.name}» ឱ្យកាន់ «${editFormData.name}» រួចរាល់!`
      : `បានកែប្រែព័ត៌មាន «${editFormData.name}» ដោយជោគជ័យ!`);
  };

  // Add Class - ONLY from registered teacher accounts
  const handleAddClass = (e) => {
    e.preventDefault();
    if (!newClassData.name.trim()) return;

    const selectedTeacher = registeredTeachers.find(t => t.name === newClassData.teacher);
    const newId = `kc-${Date.now()}`;
    const newEntry = {
      id: newId,
      name: newClassData.name.trim(),
      subName: newClassData.subName.trim() || `ថ្នាក់ទី ${newClassData.code || '1-ក'}`,
      code: newClassData.code.trim() || '1-ក',
      grade: newClassData.grade,
      capacity: Math.max(1, Number(newClassData.capacity) || 30),
      currentStudents: Math.max(0, Number(newClassData.currentStudents) || 0),
      teacher: selectedTeacher ? selectedTeacher.name : 'គ្មានគ្រូបង្រៀន',
      teacherId: selectedTeacher ? selectedTeacher.id : null,
      teacherUsername: selectedTeacher ? selectedTeacher.username : null,
      room: newClassData.room.trim() || 'បន្ទប់ A-01',
      shift: newClassData.shift,
      status: 'active',
      studentsList: []
    };

    if (selectedTeacher) {
      try {
        const storedTeachers = getStoredTeachers();
        const updatedTeachers = storedTeachers.map(t => {
          if (t.id === selectedTeacher.id || t.name === selectedTeacher.name) {
            return { ...t, assignedClass: newEntry.name, classRole: `គ្រូបន្ទុក${newEntry.name}` };
          }
          return t;
        });
        saveStoredTeachers(updatedTeachers);
      } catch (err) {
        console.error(err);
      }
    }

    const updated = [...classes, newEntry];
    setClasses(updated);
    saveStoredKhmerClasses(updated);
    setIsAddModalOpen(false);
    setNewClassData({
      name: '',
      subName: '',
      code: '',
      grade: 'ថ្នាក់ទី១',
      capacity: 30,
      currentStudents: 0,
      teacher: 'គ្មានគ្រូបង្រៀន',
      room: 'បន្ទប់ A-01',
      shift: 'ព្រឹក',
      status: 'active'
    });
    triggerToast(`បានបង្កើត «${newEntry.name}» ដោយជោគជ័យ!`);
  };

  // Delete Class
  const confirmDeleteClass = () => {
    if (!classToDelete) return;
    const updated = classes.filter(c => c.id !== classToDelete.id);
    setClasses(updated);
    saveStoredKhmerClasses(updated);
    triggerToast(`បានលុបថ្នាក់ «${classToDelete.name}» ចេញពីប្រព័ន្ធ`);
    setClassToDelete(null);
    if (editingClass?.id === classToDelete.id) {
      setEditingClass(null);
    }
  };

  // Add student directly in roster
  const handleAddStudentToRoster = (e) => {
    e.preventDefault();
    if (!newStudentName.trim() || !rosterClass) return;

    const currentCount = Number(rosterClass.currentStudents) || 0;
    if (currentCount >= rosterClass.capacity) {
      alert('ថ្នាក់នេះបានពេញចំនួនសិស្សអតិបរមាហើយ!');
      return;
    }

    const newStudent = {
      id: `st-${Date.now()}`,
      name: newStudentName.trim(),
      gender: newStudentGender,
      enrolledAt: new Date().toLocaleDateString('km-KH')
    };

    const updated = classes.map(c => {
      if (c.id === rosterClass.id) {
        const nextList = [...(c.studentsList || []), newStudent];
        return {
          ...c,
          currentStudents: nextList.length,
          studentsList: nextList
        };
      }
      return c;
    });

    setClasses(updated);
    saveStoredKhmerClasses(updated);
    setRosterClass({
      ...rosterClass,
      currentStudents: (rosterClass.studentsList?.length || 0) + 1,
      studentsList: [...(rosterClass.studentsList || []), newStudent]
    });
    setNewStudentName('');
    triggerToast(`បានបញ្ចូលសិស្ស «${newStudent.name}» ទៅក្នុង ${rosterClass.name}!`);
  };

  return (
    <div className="space-y-3 sm:space-y-6 animate-in fade-in duration-200 font-khmer pb-12">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-[#0B3673] text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 animate-in slide-in-from-top-4 duration-200 border border-blue-400/40 text-xs sm:text-sm">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. TOP HEADER & NAVIGATION BAR (Responsive on Mobile & Desktop) */}
      <div className="bg-white/95 backdrop-blur-md rounded-2xl sm:rounded-3xl p-3 sm:p-5 border border-slate-200/90 shadow-[0_4px_20px_-4px_rgba(11,54,115,0.06)] flex flex-col gap-2.5 sm:gap-3.5">
        {/* Row 1: Back Button & Add Class Button */}
        <div className="flex items-center justify-between gap-2">
          <button
            onClick={onBack}
            className="group flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-1.5 sm:py-2.5 bg-slate-50 hover:bg-blue-50 active:scale-95 text-[#0B3673] border border-slate-200/90 hover:border-blue-300 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-bold shadow-2xs transition-all duration-200 shrink-0"
            title="ត្រឡប់ទៅថ្នាលនាយកសាលាវិញ"
          >
            <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 group-hover:-translate-x-0.5 transition-transform" />
            <span>ថ្នាលនាយកសាលា</span>
          </button>

          {/* Quick Add Class Button */}
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2.5 bg-[#0B3673] hover:bg-[#082855] text-white rounded-xl sm:rounded-2xl text-xs sm:text-sm font-bold shadow-md hover:shadow-lg transition-all duration-200 active:scale-95 shrink-0"
          >
            <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.5]" />
            <span>បង្កើតថ្នាក់ថ្មី</span>
          </button>
        </div>

        {/* Row 2: Title and Summary Badges */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 sm:pt-0 border-t sm:border-t-0 border-slate-100">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-gradient-to-tr from-orange-500 to-amber-500 text-white shadow-xs font-bold text-xs sm:text-sm shrink-0">
              <BookOpen className="w-4 h-4 stroke-[2.2]" />
            </span>
            <div className="min-w-0">
              <h2 className="text-xs sm:text-lg lg:text-xl font-extrabold text-slate-900 tracking-tight truncate">
                ថ្នាក់ភាសាខ្មែរ (Khmer Language Classes)
              </h2>
              <p className="text-[10px] sm:text-xs text-slate-500 font-medium truncate">
                កម្មវិធីសិក្សាភាសាខ្មែរ ចំណេះទូទៅ (ថ្នាក់ទី១ ដល់ ទី៦)
              </p>
            </div>
          </div>

          {/* KPI Chips */}
          <div className="flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-xs">
            <div className="px-2 sm:px-3 py-1 rounded-lg sm:rounded-xl bg-slate-50 border border-slate-200 text-slate-700">
              <span className="text-slate-400">ថ្នាក់សរុប: </span>
              <strong className="text-[#0B3673] font-black">{toKhmerNum(totalClassesCount)}</strong>
            </div>
            <div className="px-2 sm:px-3 py-1 rounded-lg sm:rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800">
              <span className="text-emerald-600/70">សិស្សសរុប: </span>
              <strong className="font-black">{toKhmerNum(totalStudentsCount)}/{toKhmerNum(totalCapacityCount)}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* 2. SEARCH & FILTER CONTROLS (Compact on Mobile) */}
      <div className="bg-white rounded-2xl p-2.5 sm:p-4 border border-slate-200/90 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2 sm:gap-3">
        {/* Search input with purple button */}
        <div className="relative flex-1 flex items-center">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ស្វែងរកថ្នាក់តាមឈ្មោះ..."
            className="w-full pl-9 pr-11 py-1.5 sm:py-2.5 bg-slate-50 hover:bg-white focus:bg-white border border-slate-200/90 focus:border-[#5c2a9d] rounded-xl text-xs sm:text-sm placeholder-slate-400 text-slate-800 focus:outline-none focus:ring-4 focus:ring-purple-500/10 transition-all shadow-2xs"
          />
          <button 
            className="absolute right-1 px-2.5 py-1 bg-[#5c2a9d] hover:bg-[#4a2180] text-white rounded-lg text-xs font-bold transition shadow-xs flex items-center justify-center"
            title="ស្វែងរក"
          >
            <Search className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Filter Dropdowns: 2 Columns on Mobile, horizontal on Desktop */}
        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2">
          {/* Dropdown 1: Grade / All Classes */}
          <div className="relative">
            <select
              value={gradeFilter}
              onChange={(e) => setGradeFilter(e.target.value)}
              className="w-full sm:w-40 appearance-none pl-2.5 pr-7 py-1.5 sm:py-2.5 bg-slate-50 hover:bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 font-semibold focus:outline-none focus:border-[#5c2a9d] cursor-pointer shadow-2xs truncate"
            >
              <option value="all">ថ្នាក់ទាំងអស់</option>
              {gradeOptions.map(g => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Dropdown 2: Status */}
          <div className="relative">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full sm:w-36 appearance-none pl-2.5 pr-7 py-1.5 sm:py-2.5 bg-slate-50 hover:bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 font-semibold focus:outline-none focus:border-[#5c2a9d] cursor-pointer shadow-2xs truncate"
            >
              <option value="all">ស្ថានភាពទាំងអស់</option>
              <option value="active">ដំណើរការ</option>
              <option value="locked">ផ្អាក / ចាក់សោ</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* 3. CLASS CARDS GRID: EXACTLY 2 COLUMNS ON MOBILE (១ជួរ ២មុខងារ) & 3 COLUMNS ON DESKTOP */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4 lg:gap-5">
        {filteredClasses.map((cls) => {
          const capacity = Number(cls.capacity) || 30;
          const current = Number(cls.currentStudents) || 0;
          const percentage = Math.min(100, Math.round((current / capacity) * 100));
          const hasStudents = current > 0;
          const isLocked = cls.status === 'locked';
          const hasTeacher = cls.teacher && cls.teacher !== 'គ្មានគ្រូបង្រៀន';

          return (
            <div
              key={cls.id}
              className={`group relative bg-white rounded-2xl sm:rounded-3xl p-2.5 sm:p-4 lg:p-5 border transition-all duration-300 flex flex-col justify-between shadow-[0_2px_12px_-3px_rgba(0,0,0,0.04)] hover:shadow-[0_12px_28px_-6px_rgba(92,42,157,0.14)] ${
                isLocked 
                  ? 'border-slate-200/60 bg-slate-50/50 opacity-80' 
                  : 'border-slate-200/90 hover:border-purple-300'
              }`}
            >
              {/* TOP ROW: Class Name, SubName & Ratio Badge */}
              <div>
                <div className="flex items-start justify-between gap-1 mb-1.5 sm:mb-2.5">
                  <div className="min-w-0 flex-1">
                    <h3 className="text-xs sm:text-base lg:text-lg font-black text-slate-900 leading-tight group-hover:text-[#5c2a9d] transition-colors truncate">
                      {cls.name}
                    </h3>
                    <p className="text-[9px] sm:text-xs text-slate-400 font-medium truncate mt-0.5">
                      {cls.subName}
                    </p>
                  </div>

                  {/* Student Count Ratio Badge */}
                  <span className={`px-1.5 sm:px-2.5 py-0.5 rounded-full text-[9px] sm:text-xs font-bold shrink-0 border shadow-2xs ${
                    hasStudents
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                      : 'bg-rose-50 text-rose-600 border-rose-200/80'
                  }`}>
                    {toKhmerNum(current)}/{toKhmerNum(capacity)}
                  </span>
                </div>

                {/* MIDDLE: Progress Bar & Percentage indicator */}
                <div className="my-1.5 sm:my-2.5 space-y-1">
                  <div className="flex items-center justify-between text-[8px] sm:text-[11px] font-semibold">
                    <span className="text-slate-400 text-[8px] sm:text-[10px]">អត្រាសិស្ស</span>
                    <span className={hasStudents ? 'text-emerald-700 font-bold' : 'text-slate-400 font-medium'}>
                      {toKhmerNum(percentage)}%
                    </span>
                  </div>

                  {/* Track Bar */}
                  <div className="h-1.5 sm:h-2 w-full rounded-full overflow-hidden bg-slate-100 p-0.5">
                    <div
                      style={{ width: `${Math.max(percentage, percentage === 0 ? 0 : 4)}%` }}
                      className={`h-full rounded-full transition-all duration-500 ${
                        hasStudents
                          ? 'bg-gradient-to-r from-emerald-500 to-green-500'
                          : 'bg-rose-200/60'
                      }`}
                    />
                  </div>
                </div>
              </div>

              {/* BOTTOM ROW: Teacher Tag & 3 Action Buttons (Users, Edit, Lock) */}
              <div className="pt-2 sm:pt-3 border-t border-slate-100 space-y-2">
                {/* Teacher pill */}
                <div 
                  className={`px-2 py-0.5 sm:py-1 rounded-lg text-[9px] sm:text-xs font-semibold border truncate max-w-full text-center sm:text-left ${
                    hasTeacher
                      ? 'bg-blue-50/80 border-blue-200 text-[#0B3673]'
                      : 'bg-slate-50 border-dashed border-slate-200 text-slate-400'
                  }`}
                  title={hasTeacher ? `គ្រូបន្ទុក៖ ${cls.teacher}` : 'មិនទាន់មានគ្រូបន្ទុកថ្នាក់'}
                >
                  <span className="truncate">
                    {hasTeacher ? cls.teacher : 'គ្មានគ្រូបង្រៀន'}
                  </span>
                </div>

                {/* The 3 Dedicated Action Buttons */}
                <div className="flex items-center justify-between gap-1 sm:gap-1.5">
                  {/* Button 1: Green Button (Users / Roster) */}
                  <button
                    onClick={() => setRosterClass(cls)}
                    className="flex-1 sm:flex-initial flex items-center justify-center p-1.5 sm:p-2.5 rounded-lg sm:rounded-xl bg-emerald-100/90 hover:bg-emerald-200 active:scale-95 text-emerald-800 transition shadow-2xs"
                    title="មើលបញ្ជីសិស្សក្នុងថ្នាក់"
                  >
                    <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.2]" />
                  </button>

                  {/* Button 2: Indigo Button (Edit) */}
                  <button
                    onClick={() => handleOpenEdit(cls)}
                    className="flex-1 sm:flex-initial flex items-center justify-center p-1.5 sm:p-2.5 rounded-lg sm:rounded-xl bg-indigo-100/90 hover:bg-indigo-200 active:scale-95 text-indigo-800 transition shadow-2xs"
                    title="កែប្រែព័ត៌មានថ្នាក់"
                  >
                    <Edit3 className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.2]" />
                  </button>

                  {/* Button 3: Red Button (Lock/Unlock) */}
                  <button
                    onClick={() => toggleLockStatus(cls)}
                    className={`flex-1 sm:flex-initial flex items-center justify-center p-1.5 sm:p-2.5 rounded-lg sm:rounded-xl active:scale-95 transition shadow-2xs ${
                      isLocked
                        ? 'bg-amber-100/90 hover:bg-amber-200 text-amber-900'
                        : 'bg-rose-100/90 hover:bg-rose-200 text-rose-800'
                    }`}
                    title={isLocked ? "បើកដំណើរការថ្នាក់ឡើងវិញ" : "ចាក់សោថ្នាក់"}
                  >
                    {isLocked ? (
                      <Unlock className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.2]" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.2]" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Empty Search / Filter State */}
      {filteredClasses.length === 0 && (
        <div className="py-12 text-center bg-white rounded-3xl border border-slate-200 shadow-xs space-y-2.5">
          <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
          <h4 className="font-bold text-slate-700 text-sm sm:text-base">មិនមានថ្នាក់រៀនដែលត្រូវនឹងលក្ខខណ្ឌស្វែងរក</h4>
          <p className="text-[11px] sm:text-xs text-slate-400">សូមសាកល្បងស្វែងរកឈ្មោះផ្សេង ឬជ្រើសរើស «ថ្នាក់ទាំងអស់»</p>
          <button
            onClick={() => { setSearchQuery(''); setGradeFilter('all'); setStatusFilter('all'); }}
            className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition"
          >
            កំណត់ឡើងវិញ
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. MODAL: ADD NEW CLASS                                                    */}
      {/* ========================================================================= */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="fixed inset-0" onClick={() => setIsAddModalOpen(false)} />
          <div className="relative bg-white rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl z-10 animate-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-100 text-[#5c2a9d] flex items-center justify-center font-bold">
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                </div>
                <div>
                  <h3 className="font-bold text-sm sm:text-base text-slate-900">បង្កើតថ្នាក់រៀនថ្មី</h3>
                  <p className="text-[10px] sm:text-xs text-slate-400">បន្ថែមថ្នាក់ភាសាខ្មែរក្នុងប្រព័ន្ធ</p>
                </div>
              </div>
              <button 
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleAddClass} className="mt-4 space-y-3 text-xs sm:text-sm">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">ឈ្មោះថ្នាក់ *</label>
                  <input
                    type="text"
                    required
                    value={newClassData.name}
                    onChange={(e) => setNewClassData({ ...newClassData, name: e.target.value })}
                    placeholder="ឧ. ថ្នាក់ទី១(ខ)"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-[#5c2a9d]"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">កូដ/បន្ទុកថ្នាក់</label>
                  <input
                    type="text"
                    value={newClassData.code}
                    onChange={(e) => setNewClassData({ 
                      ...newClassData, 
                      code: e.target.value,
                      subName: e.target.value ? `ថ្នាក់ទី ${e.target.value}` : newClassData.subName 
                    })}
                    placeholder="ឧ. 1-ខ"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-[#5c2a9d]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">កម្រិតថ្នាក់</label>
                  <select
                    value={newClassData.grade}
                    onChange={(e) => setNewClassData({ ...newClassData, grade: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-[#5c2a9d]"
                  >
                    {gradeOptions.map(g => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">ចំណុះកៅអីអតិបរមា</label>
                  <input
                    type="number"
                    min="1"
                    max="60"
                    value={newClassData.capacity}
                    onChange={(e) => setNewClassData({ ...newClassData, capacity: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-[#5c2a9d]"
                  />
                </div>
              </div>

              {/* STRICT TEACHER SELECTION ONLY FROM គណនីគ្រូបង្រៀន */}
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  គ្រូបន្ទុកថ្នាក់ (ជ្រើសរើសពីគណនីគ្រូបង្រៀនផ្លូវការ)
                </label>
                <select
                  value={newClassData.teacher}
                  onChange={(e) => setNewClassData({ ...newClassData, teacher: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-[#5c2a9d]"
                >
                  <option value="គ្មានគ្រូបង្រៀន">-- គ្មានគ្រូបង្រៀន (មិនទាន់ចាត់តាំង) --</option>
                  {registeredTeachers.map(t => (
                    <option key={t.id} value={t.name}>
                      {t.isDirector ? `👑 ${t.name} (នាយកសាលា • គ្រូបង្រៀន)` : `${t.name} (គណនី: ${t.username})`}
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-slate-400 mt-1">
                  * ឈ្មោះគ្រូទាំងអស់ត្រូវលោតស្វ័យប្រវត្តិចេញពីបញ្ជីក្នុងមុខងារ «គណនីគ្រូបង្រៀន»
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">បន្ទប់រៀន</label>
                  <input
                    type="text"
                    value={newClassData.room}
                    onChange={(e) => setNewClassData({ ...newClassData, room: e.target.value })}
                    placeholder="បន្ទប់ A-01"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-[#5c2a9d]"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">វេនសិក្សា</label>
                  <select
                    value={newClassData.shift}
                    onChange={(e) => setNewClassData({ ...newClassData, shift: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-[#5c2a9d]"
                  >
                    <option value="ព្រឹក">វេនព្រឹក (7:00 - 11:00)</option>
                    <option value="រសៀល">វេនរសៀល (13:00 - 17:00)</option>
                    <option value="ពេញមួយថ្ងៃ">ពេញមួយថ្ងៃ</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-[#0B3673] hover:bg-[#07244f] text-white rounded-xl font-bold shadow-sm transition"
                >
                  រក្សាទុកថ្នាក់ថ្មី
                </button>
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold transition"
                >
                  បោះបង់
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. MODAL: EDIT CLASS                                                       */}
      {/* ========================================================================= */}
      {editingClass && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="fixed inset-0" onClick={() => setEditingClass(null)} />
          <div className="relative bg-white rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl z-10 animate-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
                  <Edit3 className="w-4 h-4 stroke-[2.2]" />
                </div>
                <div>
                  <h3 className="font-bold text-sm sm:text-base text-slate-900">កែប្រែព័ត៌មានថ្នាក់រៀន</h3>
                  <p className="text-[10px] sm:text-xs text-slate-400">{editingClass.name}</p>
                </div>
              </div>
              <button 
                onClick={() => setEditingClass(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSaveEdit} className="mt-4 space-y-3 text-xs sm:text-sm">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">ឈ្មោះថ្នាក់ *</label>
                  <input
                    type="text"
                    required
                    value={editFormData.name}
                    onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-[#5c2a9d]"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">កូដ/បន្ទុកថ្នាក់</label>
                  <input
                    type="text"
                    value={editFormData.code}
                    onChange={(e) => setEditFormData({ 
                      ...editFormData, 
                      code: e.target.value,
                      subName: `ថ្នាក់ទី ${e.target.value}`
                    })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-[#5c2a9d]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">កម្រិតថ្នាក់</label>
                  <select
                    value={editFormData.grade}
                    onChange={(e) => setEditFormData({ ...editFormData, grade: e.target.value })}
                    className="w-full px-2 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none"
                  >
                    {gradeOptions.map(g => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">សិស្សបច្ចុប្បន្ន</label>
                  <input
                    type="number"
                    min="0"
                    value={editFormData.currentStudents}
                    onChange={(e) => setEditFormData({ ...editFormData, currentStudents: e.target.value })}
                    className="w-full px-2 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">ចំណុះកៅអី</label>
                  <input
                    type="number"
                    min="1"
                    value={editFormData.capacity}
                    onChange={(e) => setEditFormData({ ...editFormData, capacity: e.target.value })}
                    className="w-full px-2 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none"
                  />
                </div>
              </div>

              {/* STRICT TEACHER SELECTION ONLY FROM គណនីគ្រូបង្រៀន */}
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  គ្រូបន្ទុកថ្នាក់ (ជ្រើសរើសពីគណនីគ្រូបង្រៀនផ្លូវការ)
                </label>
                <select
                  value={editFormData.teacher}
                  onChange={(e) => setEditFormData({ ...editFormData, teacher: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-[#5c2a9d]"
                >
                  <option value="គ្មានគ្រូបង្រៀន">-- គ្មានគ្រូបង្រៀន (មិនទាន់ចាត់តាំង) --</option>
                  {registeredTeachers.map(t => (
                    <option key={t.id} value={t.name}>
                      {t.isDirector ? `👑 ${t.name} (នាយកសាលា • គ្រូបង្រៀន)` : `${t.name} (គណនី: ${t.username})`}
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-slate-400 mt-1">
                  * ឈ្មោះគ្រូដែលបានជ្រើសរើស នឹងលោតចូលមុខងារ «ថ្នាក់ខ្ញុំ» នៃគណនីរបស់គ្រូនោះដោយស្វ័យប្រវត្តិ
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">បន្ទប់រៀន</label>
                  <input
                    type="text"
                    value={editFormData.room}
                    onChange={(e) => setEditFormData({ ...editFormData, room: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">ស្ថានភាព</label>
                  <select
                    value={editFormData.status}
                    onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none"
                  >
                    <option value="active">ដំណើរការ (Active)</option>
                    <option value="locked">ផ្អាក / ចាក់សោ (Locked)</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setClassToDelete(editingClass)}
                  className="px-2.5 py-2 text-rose-600 hover:bg-rose-50 rounded-xl font-bold transition flex items-center gap-1 text-xs"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>លុបថ្នាក់</span>
                </button>

                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#0B3673] hover:bg-[#07244f] text-white rounded-xl font-bold shadow-sm transition text-xs sm:text-sm"
                  >
                    រក្សាទុក
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingClass(null)}
                    className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold transition text-xs sm:text-sm"
                  >
                    បិទ
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 6. MODAL: CLASS ROSTER / STUDENT LIST (Green Users Button)                 */}
      {/* ========================================================================= */}
      {rosterClass && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="fixed inset-0" onClick={() => setRosterClass(null)} />
          <div className="relative bg-white rounded-3xl max-w-2xl w-full p-4 sm:p-6 shadow-2xl z-10 animate-in zoom-in-95 duration-150 max-h-[90vh] flex flex-col justify-between">
            <div>
              {/* Header */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                    <Users className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.2]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-sm sm:text-lg text-slate-900">
                        បញ្ជីសិស្ស • {rosterClass.name}
                      </h3>
                      <span className="px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {toKhmerNum(rosterClass.currentStudents)}/{toKhmerNum(rosterClass.capacity)} នាក់
                      </span>
                    </div>
                    <p className="text-[10px] sm:text-xs text-slate-500 mt-0.5">
                      បន្ទុកថ្នាក់៖ <strong className="text-slate-700">{rosterClass.teacher}</strong> | បន្ទប់៖ {rosterClass.room || 'បន្ទប់ A-01'}
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => setRosterClass(null)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Quick Add Student to this class */}
              <form onSubmit={handleAddStudentToRoster} className="mt-3 p-2.5 sm:p-3 bg-slate-50 rounded-2xl border border-slate-200/80 flex flex-col sm:flex-row items-center gap-2">
                <input
                  type="text"
                  required
                  value={newStudentName}
                  onChange={(e) => setNewStudentName(e.target.value)}
                  placeholder="វាយបញ្ចូលឈ្មោះសិស្សថ្មី..."
                  className="flex-1 w-full px-3 py-1.5 sm:py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-emerald-600"
                />
                <select
                  value={newStudentGender}
                  onChange={(e) => setNewStudentGender(e.target.value)}
                  className="w-full sm:w-auto px-3 py-1.5 sm:py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-700 focus:outline-none"
                >
                  <option value="ប្រុស">ប្រុស (M)</option>
                  <option value="ស្រី">ស្រី (F)</option>
                </select>
                <button
                  type="submit"
                  className="w-full sm:w-auto px-4 py-1.5 sm:py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-bold shadow-xs transition flex items-center justify-center gap-1.5 shrink-0"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>បញ្ចូលសិស្ស</span>
                </button>
              </form>

              {/* Roster Table / Records matching Official RSR branding */}
              <div className="mt-3 overflow-y-auto max-h-[35vh] sm:max-h-[40vh] border border-slate-700 rounded-2xl overflow-hidden shadow-xs">
                <table className="w-full text-left text-xs sm:text-sm border-collapse">
                  <thead className="bg-[#0B3673] text-[#FFFF00] sticky top-0 font-bold">
                    <tr>
                      <th className="py-2.5 px-3 text-center border-r border-slate-600/50 w-12">Nº</th>
                      <th className="py-2.5 px-3 border-r border-slate-600/50">Name in khmer</th>
                      <th className="py-2.5 px-3 border-r border-slate-600/50">Name in English</th>
                      <th className="py-2.5 px-3 text-center border-r border-slate-600/50 w-16">Sex</th>
                      <th className="py-2.5 px-3 text-center">Date of Enrollment</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {rosterClass.studentsList && rosterClass.studentsList.length > 0 ? (
                      rosterClass.studentsList.map((st, idx) => (
                        <tr key={st.id || idx} className="hover:bg-blue-50/50 transition">
                          <td className="py-2 px-3 text-center text-slate-500 font-bold border-r border-slate-100">{idx + 1}</td>
                          <td className="py-2 px-3 font-bold text-slate-900 border-r border-slate-100">{st.name}</td>
                          <td className="py-2 px-3 text-slate-700 border-r border-slate-100">{st.englishName || '-'}</td>
                          <td className="py-2 px-3 text-center border-r border-slate-100">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              st.gender === 'ស្រី' ? 'bg-pink-50 text-pink-700 border border-pink-200' : 'bg-blue-50 text-blue-700 border border-blue-200'
                            }`}>
                              {st.gender}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-center text-slate-500 text-xs">
                            {st.enrollmentDate || st.enrolledAt || 'ថ្ងៃនេះ'}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-400 text-xs">
                          ថ្នាក់នេះមិនទាន់មានទិន្នន័យសិស្សនៅឡើយទេ។ លោកអ្នកអាចវាយបញ្ចូលឈ្មោះសិស្សខាងលើបានភ្លាមៗ។
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 mt-3">
              <button
                onClick={() => window.print()}
                className="px-3 py-1.5 sm:py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>បោះពុម្ពបញ្ជី</span>
              </button>

              <button
                onClick={() => setRosterClass(null)}
                className="px-4 py-1.5 sm:py-2 bg-[#0B3673] hover:bg-[#07244f] text-white rounded-xl text-xs sm:text-sm font-bold transition"
              >
                បិទផ្ទាំងនេះ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 7. MODAL: DELETE CONFIRMATION                                              */}
      {/* ========================================================================= */}
      {classToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="fixed inset-0" onClick={() => setClassToDelete(null)} />
          <div className="relative bg-white rounded-3xl max-w-sm w-full p-5 sm:p-6 text-center shadow-2xl z-10 animate-in zoom-in-95 duration-150 space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto text-xl">
              <Trash2 className="w-5 h-5 stroke-[2.2]" />
            </div>
            <h3 className="font-bold text-sm sm:text-base text-slate-900">តើលោកអ្នកពិតជាចង់លុបថ្នាក់នេះមែនទេ?</h3>
            <p className="text-xs text-slate-500">
              ការលុប <strong className="text-slate-800">«{classToDelete.name}»</strong> នឹងដកចេញពីប្រព័ន្ធទាំងស្រុង។
            </p>
            <div className="pt-2 flex gap-2">
              <button
                onClick={confirmDeleteClass}
                className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition shadow-sm"
              >
                យល់ព្រមលុប
              </button>
              <button
                onClick={() => setClassToDelete(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition"
              >
                បោះបង់
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
