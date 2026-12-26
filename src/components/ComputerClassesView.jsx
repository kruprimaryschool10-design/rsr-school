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
  Monitor, 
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
  RefreshCw,
  Cpu,
  Laptop
} from 'lucide-react';
import { 
  getStoredComputerClasses, 
  saveStoredComputerClasses, 
  getStoredTeachers, 
  saveStoredTeachers,
  toKhmerNum 
} from '../data/schoolData';

export default function ComputerClassesView({ onBack }) {
  const [classes, setClasses] = useState(() => getStoredComputerClasses());
  const [teachers, setTeachers] = useState(() => getStoredTeachers());

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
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
    category: 'Scratch Coding',
    capacity: 20,
    currentStudents: 0,
    teacher: 'គ្មានគ្រូបង្រៀន',
    room: 'បន្ទប់ Lab 01',
    shift: 'ព្រឹក',
    status: 'active'
  });

  // Form data for editing a class
  const [editFormData, setEditFormData] = useState({
    name: '',
    subName: '',
    code: '',
    category: 'Scratch Coding',
    capacity: 20,
    currentStudents: 0,
    teacher: 'គ្មានគ្រូបង្រៀន',
    room: 'បន្ទប់ Lab 01',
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
          saveStoredComputerClasses(cleaned);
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
    saveStoredComputerClasses(classes);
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

  // Category options
  const categoryOptions = [
    'កុំព្យូទ័រមូលដ្ឋាន',
    'រដ្ឋបាល & Office',
    'Scratch Coding',
    'EdTech & Design',
    'Web Coding'
  ];

  // Filtered classes logic
  const filteredClasses = classes.filter((cls) => {
    const matchesSearch = 
      cls.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cls.subName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cls.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cls.teacher.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCat = categoryFilter === 'all' || cls.category === categoryFilter;
    const matchesStatus = statusFilter === 'all' || cls.status === statusFilter;

    return matchesSearch && matchesCat && matchesStatus;
  });

  // Toggle active/locked status
  const toggleLockStatus = (cls) => {
    const updated = classes.map(c => {
      if (c.id === cls.id) {
        const nextStatus = c.status === 'locked' ? 'active' : 'locked';
        return { ...c, status: nextStatus };
      }
      return c;
    });
    setClasses(updated);
    saveStoredComputerClasses(updated);
    triggerToast(cls.status === 'locked' 
      ? `បានបើកដំណើរការ «${cls.name}» ឡើងវិញ!` 
      : `បានផ្អាកដំណើរការ «${cls.name}»!`);
  };

  // Open Edit Modal
  const handleOpenEdit = (cls) => {
    setEditingClass(cls);
    setEditFormData({
      name: cls.name,
      subName: cls.subName,
      code: cls.code,
      category: cls.category || 'Scratch Coding',
      capacity: cls.capacity,
      currentStudents: cls.currentStudents,
      teacher: cls.teacher,
      room: cls.room,
      shift: cls.shift,
      status: cls.status
    });
  };

  // Save Edited Class
  const handleSaveEdit = (e) => {
    e.preventDefault();
    if (!editingClass) return;

    const selectedTeacher = registeredTeachers.find(t => t.name === editFormData.teacher);

    const updated = classes.map(c => {
      if (c.id === editingClass.id) {
        return {
          ...c,
          name: editFormData.name.trim(),
          subName: editFormData.subName.trim(),
          code: editFormData.code.trim(),
          category: editFormData.category,
          capacity: Math.max(1, Number(editFormData.capacity) || 20),
          teacher: selectedTeacher ? selectedTeacher.name : 'គ្មានគ្រូបង្រៀន',
          teacherId: selectedTeacher ? selectedTeacher.id : null,
          teacherUsername: selectedTeacher ? selectedTeacher.username : null,
          room: editFormData.room.trim(),
          shift: editFormData.shift,
          status: editFormData.status
        };
      }
      return c;
    });

    if (selectedTeacher) {
      try {
        const storedTeachers = getStoredTeachers();
        const updatedTeachers = storedTeachers.map(t => {
          if (t.id === selectedTeacher.id || t.name === selectedTeacher.name) {
            return {
              ...t,
              assignedClass: editFormData.name.trim(),
              classRole: `គ្រូបង្រៀន ${editFormData.name.trim()}`
            };
          }
          return t;
        });
        saveStoredTeachers(updatedTeachers);
      } catch (err) {
        console.error(err);
      }
    }

    setClasses(updated);
    saveStoredComputerClasses(updated);
    setEditingClass(null);
    triggerToast(selectedTeacher 
      ? `បានចាត់តាំងលោកគ្រូ/អ្នកគ្រូ «${selectedTeacher.name}» ឱ្យកាន់ «${editFormData.name}» រួចរាល់!` 
      : `បានកែប្រែព័ត៌មាន «${editFormData.name}» ដោយជោគជ័យ!`);
  };

  // Add Class
  const handleAddClass = (e) => {
    e.preventDefault();
    if (!newClassData.name.trim()) return;

    const selectedTeacher = registeredTeachers.find(t => t.name === newClassData.teacher);
    const newId = `cc-${Date.now()}`;
    const newEntry = {
      id: newId,
      name: newClassData.name.trim(),
      subName: newClassData.subName.trim() || newClassData.name.trim(),
      code: newClassData.code.trim() || 'COMP-NEW',
      category: newClassData.category,
      capacity: Math.max(1, Number(newClassData.capacity) || 20),
      currentStudents: 0,
      teacher: selectedTeacher ? selectedTeacher.name : 'គ្មានគ្រូបង្រៀន',
      teacherId: selectedTeacher ? selectedTeacher.id : null,
      teacherUsername: selectedTeacher ? selectedTeacher.username : null,
      room: newClassData.room.trim() || 'បន្ទប់ Lab 01',
      shift: newClassData.shift,
      status: 'active',
      studentsList: []
    };

    if (selectedTeacher) {
      try {
        const storedTeachers = getStoredTeachers();
        const updatedTeachers = storedTeachers.map(t => {
          if (t.id === selectedTeacher.id || t.name === selectedTeacher.name) {
            return { ...t, assignedClass: newEntry.name, classRole: `គ្រូបង្រៀន ${newEntry.name}` };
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
    saveStoredComputerClasses(updated);
    setIsAddModalOpen(false);
    setNewClassData({
      name: '',
      subName: '',
      code: '',
      category: 'Scratch Coding',
      capacity: 20,
      currentStudents: 0,
      teacher: 'គ្មានគ្រូបង្រៀន',
      room: 'បន្ទប់ Lab 01',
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
    saveStoredComputerClasses(updated);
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
    saveStoredComputerClasses(updated);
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
        <div className="fixed top-5 right-5 z-50 bg-[#0B3673] text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 animate-in slide-in-from-top-4 duration-200 border border-cyan-400/40 text-xs sm:text-sm">
          <CheckCircle2 className="w-5 h-5 text-cyan-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. TOP HEADER & NAVIGATION BAR */}
      <div className="bg-white/95 backdrop-blur-md rounded-2xl sm:rounded-3xl p-3 sm:p-5 border border-slate-200/90 shadow-[0_4px_20px_-4px_rgba(11,54,115,0.06)] flex flex-col gap-2.5 sm:gap-3.5">
        {/* Row 1: Back Button & Add Class Button */}
        <div className="flex items-center justify-between gap-2">
          <button
            onClick={onBack}
            className="group flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-1.5 sm:py-2.5 bg-slate-50 hover:bg-cyan-50 active:scale-95 text-[#085a8a] border border-slate-200/90 hover:border-cyan-300 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-bold shadow-2xs transition-all duration-200 shrink-0"
            title="ត្រឡប់ទៅថ្នាលនាយកសាលាវិញ"
          >
            <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 group-hover:-translate-x-0.5 transition-transform" />
            <span>ថ្នាលនាយកសាលា</span>
          </button>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="group flex items-center gap-1.5 sm:gap-2 px-3 sm:px-5 py-1.5 sm:py-2.5 bg-gradient-to-r from-[#0B3673] via-[#0284c7] to-[#06b6d4] hover:from-[#092b5a] hover:to-[#0891b2] active:scale-95 text-white rounded-xl sm:rounded-2xl text-xs sm:text-sm font-bold shadow-md hover:shadow-cyan-500/25 transition-all duration-200 shrink-0"
          >
            <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[3] group-hover:rotate-90 transition-transform duration-200" />
            <span>បង្កើតថ្នាក់ថ្មី</span>
          </button>
        </div>

        {/* Row 2: Title and Subtitle */}
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-gradient-to-tr from-blue-600 via-cyan-600 to-teal-500 flex items-center justify-center text-white shadow-md shadow-cyan-500/20 shrink-0">
            <Monitor className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.2]" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-lg lg:text-xl font-black text-slate-900 tracking-tight flex items-center gap-2 truncate">
              <span>ថ្នាក់កុំព្យូទ័រ & កូដ</span>
              <span className="text-[10px] sm:text-xs font-semibold px-2 py-0.5 rounded-full bg-cyan-50 text-cyan-700 border border-cyan-200/80 hidden sm:inline-block">
                EdTech & Scratch Coding
              </span>
            </h1>
            <p className="text-[10px] sm:text-xs text-slate-500 font-medium truncate">
              គ្រប់គ្រងថ្នាក់កុំព្យូទ័រ Lab, មូលដ្ឋាន Office, Scratch និងការសរសេរកូដ
            </p>
          </div>
        </div>
      </div>

      {/* 2. SEARCH & FILTER CONTROLS */}
      <div className="bg-white/95 backdrop-blur-md rounded-2xl sm:rounded-3xl p-2.5 sm:p-4 border border-slate-200/90 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.04)] space-y-2 sm:space-y-3">
        {/* Search bar with cyan button */}
        <div className="relative flex items-center">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ស្វែងរកថ្នាក់តាមឈ្មោះ..."
            className="w-full pl-9 pr-11 py-1.5 sm:py-2.5 bg-slate-50 hover:bg-white focus:bg-white border border-slate-200/90 focus:border-[#0284c7] rounded-xl text-xs sm:text-sm placeholder-slate-400 text-slate-800 focus:outline-none focus:ring-4 focus:ring-cyan-500/10 transition-all shadow-2xs"
          />
          <button 
            className="absolute right-1 px-2.5 py-1 bg-[#0284c7] hover:bg-[#0369a1] text-white rounded-lg text-xs font-bold transition shadow-xs flex items-center justify-center"
            title="ស្វែងរក"
          >
            <Search className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Filter Dropdowns: 2 Columns on Mobile, horizontal on Desktop */}
        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2">
          {/* Dropdown 1: Category Filter */}
          <div className="relative">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full sm:w-48 appearance-none pl-2.5 pr-7 py-1.5 sm:py-2.5 bg-slate-50 hover:bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 font-semibold focus:outline-none focus:border-[#0284c7] cursor-pointer shadow-2xs truncate"
            >
              <option value="all">មុខវិជ្ជាទាំងអស់</option>
              {categoryOptions.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Dropdown 2: Status Filter */}
          <div className="relative">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full sm:w-36 appearance-none pl-2.5 pr-7 py-1.5 sm:py-2.5 bg-slate-50 hover:bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 font-semibold focus:outline-none focus:border-[#0284c7] cursor-pointer shadow-2xs truncate"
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
          const capacity = Number(cls.capacity) || 20;
          const current = Number(cls.currentStudents) || 0;
          const percentage = Math.min(100, Math.round((current / capacity) * 100));
          const hasStudents = current > 0;
          const isLocked = cls.status === 'locked';
          const hasTeacher = cls.teacher && cls.teacher !== 'គ្មានគ្រូបង្រៀន';

          return (
            <div
              key={cls.id}
              className={`group relative bg-white rounded-2xl sm:rounded-3xl p-2.5 sm:p-4 lg:p-5 border transition-all duration-300 flex flex-col justify-between shadow-[0_2px_12px_-3px_rgba(0,0,0,0.04)] hover:shadow-[0_12px_28px_-6px_rgba(2,132,199,0.14)] ${
                isLocked 
                  ? 'border-slate-200/60 bg-slate-50/50 opacity-80' 
                  : 'border-slate-200/90 hover:border-cyan-300'
              }`}
            >
              {/* TOP ROW: Class Name, SubName & Ratio Badge */}
              <div>
                <div className="flex items-start justify-between gap-1 mb-1.5 sm:mb-2.5">
                  <div className="min-w-0 flex-1">
                    <h3 className="text-xs sm:text-base lg:text-lg font-black text-slate-900 leading-tight group-hover:text-[#0284c7] transition-colors truncate">
                      {cls.name}
                    </h3>
                    <p className="text-[9px] sm:text-xs text-slate-400 font-medium truncate mt-0.5">
                      {cls.subName || cls.code}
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
                      ? 'bg-cyan-50/80 border-cyan-200 text-[#0e7490]'
                      : 'bg-slate-50 border-dashed border-slate-200 text-slate-400'
                  }`}
                  title={hasTeacher ? `គ្រូបង្រៀន៖ ${cls.teacher}` : 'មិនទាន់មានគ្រូបង្រៀន'}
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

                  {/* Button 2: Cyan/Indigo Button (Edit) */}
                  <button
                    onClick={() => handleOpenEdit(cls)}
                    className="flex-1 sm:flex-initial flex items-center justify-center p-1.5 sm:p-2.5 rounded-lg sm:rounded-xl bg-cyan-100/90 hover:bg-cyan-200 active:scale-95 text-cyan-800 transition shadow-2xs"
                    title="កែប្រែព័ត៌មានថ្នាក់"
                  >
                    <Edit3 className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.2]" />
                  </button>

                  {/* Button 3: Red Button (Lock/Unlock) */}
                  <button
                    onClick={() => toggleLockStatus(cls)}
                    className={`flex-1 sm:flex-initial flex items-center justify-center p-1.5 sm:p-2.5 rounded-lg sm:rounded-xl active:scale-95 transition shadow-2xs ${
                      isLocked 
                        ? 'bg-amber-100/90 hover:bg-amber-200 text-amber-800' 
                        : 'bg-rose-100/90 hover:bg-rose-200 text-rose-800'
                    }`}
                    title={isLocked ? 'បើកដំណើរការថ្នាក់' : 'ផ្អាកថ្នាក់ជាបណ្ដោះអាសន្ន'}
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

      {/* Empty Search State */}
      {filteredClasses.length === 0 && (
        <div className="py-12 text-center text-slate-400 bg-white rounded-3xl border border-slate-200 shadow-xs">
          <Monitor className="w-10 h-10 mx-auto text-slate-300 mb-2" />
          <p className="text-sm font-semibold">មិនមានថ្នាក់កុំព្យូទ័រត្រូវនឹងលក្ខខណ្ឌស្វែងរកឡើយ</p>
          <button
            onClick={() => {
              setSearchQuery('');
              setCategoryFilter('all');
              setStatusFilter('all');
            }}
            className="mt-2 text-xs text-[#0284c7] hover:underline font-bold"
          >
            សម្អាតការស្វែងរក
          </button>
        </div>
      )}

      {/* MODAL 1: ADD CLASS */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="fixed inset-0" onClick={() => setIsAddModalOpen(false)} />
          <div className="relative bg-white rounded-2xl sm:rounded-3xl max-w-lg w-full p-4 sm:p-6 shadow-2xl z-10 animate-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-cyan-100 text-[#0284c7] flex items-center justify-center font-bold">
                  <Plus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm sm:text-base text-slate-900">បង្កើតថ្នាក់កុំព្យូទ័រថ្មី</h3>
                  <p className="text-[10px] sm:text-xs text-slate-400">បំពេញព័ត៌មាន និងចាត់តាំងគ្រូបង្រៀន</p>
                </div>
              </div>
              <button 
                onClick={() => setIsAddModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddClass} className="space-y-3.5 mt-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ឈ្មោះថ្នាក់ *</label>
                <input
                  type="text"
                  required
                  placeholder="ឧ. Scratch Coding កម្រិត១ ឬ កុំព្យូទ័រមូលដ្ឋាន"
                  value={newClassData.name}
                  onChange={(e) => setNewClassData({ ...newClassData, name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#0284c7]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">ឈ្មោះរង (អង់គ្លេស)</label>
                  <input
                    type="text"
                    placeholder="Scratch Coding Level 1"
                    value={newClassData.subName}
                    onChange={(e) => setNewClassData({ ...newClassData, subName: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#0284c7]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">កូដថ្នាក់</label>
                  <input
                    type="text"
                    placeholder="CODE-SCR1"
                    value={newClassData.code}
                    onChange={(e) => setNewClassData({ ...newClassData, code: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#0284c7]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">ប្រភេទមុខវិជ្ជា</label>
                  <select
                    value={newClassData.category}
                    onChange={(e) => setNewClassData({ ...newClassData, category: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#0284c7]"
                  >
                    {categoryOptions.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">ចំណុះសិស្សអតិបរមា</label>
                  <input
                    type="number"
                    min="1"
                    max="60"
                    value={newClassData.capacity}
                    onChange={(e) => setNewClassData({ ...newClassData, capacity: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#0284c7]"
                  />
                </div>
              </div>

              {/* STRICT REGISTERED TEACHER SELECTOR */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  ចាត់តាំងគ្រូបង្រៀន (ជ្រើសពីបញ្ជីគណនីគ្រូ) *
                </label>
                <div className="relative">
                  <select
                    value={newClassData.teacher}
                    onChange={(e) => setNewClassData({ ...newClassData, teacher: e.target.value })}
                    className="w-full appearance-none px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#0284c7]"
                  >
                    <option value="គ្មានគ្រូបង្រៀន">-- គ្មានគ្រូបង្រៀន (មិនទាន់ចាត់តាំង) --</option>
                    {registeredTeachers.map(t => (
                      <option key={t.id} value={t.name}>
                        {t.isDirector ? `👑 ${t.name} (នាយកសាលា • គ្រូបង្រៀន)` : `${t.name} (${t.subject || 'គ្រូបង្រៀន'})`}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
                <p className="text-[10px] text-slate-400 mt-1">
                  * ឈ្មោះគ្រូត្រូវបានទាញយកដោយស្វ័យប្រវត្តិពី «គណនីគ្រូបង្រៀន» មិនអាចបន្ថែមឈ្មោះក្រៅបានទេ
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">បន្ទប់សិក្សា / Lab</label>
                  <input
                    type="text"
                    value={newClassData.room}
                    onChange={(e) => setNewClassData({ ...newClassData, room: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#0284c7]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">វេនសិក្សា</label>
                  <select
                    value={newClassData.shift}
                    onChange={(e) => setNewClassData({ ...newClassData, shift: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#0284c7]"
                  >
                    <option value="ព្រឹក">វេនព្រឹក</option>
                    <option value="រសៀល">វេនរសៀល</option>
                    <option value="ពេញមួយថ្ងៃ">ពេញមួយថ្ងៃ</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
                >
                  បោះបង់
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0284c7] hover:bg-[#0369a1] text-white rounded-xl text-xs font-bold shadow-md transition"
                >
                  យល់ព្រមបង្កើត
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: EDIT CLASS */}
      {editingClass && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="fixed inset-0" onClick={() => setEditingClass(null)} />
          <div className="relative bg-white rounded-2xl sm:rounded-3xl max-w-lg w-full p-4 sm:p-6 shadow-2xl z-10 animate-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-cyan-100 text-[#0284c7] flex items-center justify-center font-bold">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm sm:text-base text-slate-900">កែប្រែព័ត៌មាន «{editingClass.name}»</h3>
                  <p className="text-[10px] sm:text-xs text-slate-400">ចាត់តាំងគ្រូបង្រៀន ឬកែសម្រួលចំណុះ</p>
                </div>
              </div>
              <button 
                onClick={() => setEditingClass(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3.5 mt-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ឈ្មោះថ្នាក់ *</label>
                <input
                  type="text"
                  required
                  value={editFormData.name}
                  onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#0284c7]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">ឈ្មោះរង (អង់គ្លេស)</label>
                  <input
                    type="text"
                    value={editFormData.subName}
                    onChange={(e) => setEditFormData({ ...editFormData, subName: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#0284c7]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">កូដថ្នាក់</label>
                  <input
                    type="text"
                    value={editFormData.code}
                    onChange={(e) => setEditFormData({ ...editFormData, code: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#0284c7]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">ប្រភេទមុខវិជ្ជា</label>
                  <select
                    value={editFormData.category}
                    onChange={(e) => setEditFormData({ ...editFormData, category: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#0284c7]"
                  >
                    {categoryOptions.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">ចំណុះសិស្សអតិបរមា</label>
                  <input
                    type="number"
                    min="1"
                    max="60"
                    value={editFormData.capacity}
                    onChange={(e) => setEditFormData({ ...editFormData, capacity: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#0284c7]"
                  />
                </div>
              </div>

              {/* STRICT REGISTERED TEACHER SELECTOR */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  ចាត់តាំងគ្រូបង្រៀន (ជ្រើសពីបញ្ជីគណនីគ្រូ) *
                </label>
                <div className="relative">
                  <select
                    value={editFormData.teacher}
                    onChange={(e) => setEditFormData({ ...editFormData, teacher: e.target.value })}
                    className="w-full appearance-none px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#0284c7]"
                  >
                    <option value="គ្មានគ្រូបង្រៀន">-- គ្មានគ្រូបង្រៀន (មិនទាន់ចាត់តាំង) --</option>
                    {registeredTeachers.map(t => (
                      <option key={t.id} value={t.name}>
                        {t.isDirector ? `👑 ${t.name} (នាយកសាលា • គ្រូបង្រៀន)` : `${t.name} (${t.subject || 'គ្រូបង្រៀន'})`}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
                <p className="text-[10px] text-slate-400 mt-1">
                  * ថ្នាក់នេះនឹងលោតចូលទៅក្នុងមុខងារ «ថ្នាក់ខ្ញុំ» របស់គណនីគ្រូដែលបានជ្រើសរើសដោយស្វ័យប្រវត្តិ
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">បន្ទប់សិក្សា / Lab</label>
                  <input
                    type="text"
                    value={editFormData.room}
                    onChange={(e) => setEditFormData({ ...editFormData, room: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#0284c7]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">វេនសិក្សា</label>
                  <select
                    value={editFormData.shift}
                    onChange={(e) => setEditFormData({ ...editFormData, shift: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#0284c7]"
                  >
                    <option value="ព្រឹក">វេនព្រឹក</option>
                    <option value="រសៀល">វេនរសៀល</option>
                    <option value="ពេញមួយថ្ងៃ">ពេញមួយថ្ងៃ</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setClassToDelete(editingClass)}
                  className="flex items-center gap-1.5 px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl text-xs font-bold transition"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>លុបថ្នាក់</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingClass(null)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
                  >
                    បោះបង់
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-[#0284c7] hover:bg-[#0369a1] text-white rounded-xl text-xs font-bold shadow-md transition"
                  >
                    រក្សាទុកការកែប្រែ
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: CLASS ROSTER (បញ្ជីសិស្សក្នុងថ្នាក់) */}
      {rosterClass && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="fixed inset-0" onClick={() => setRosterClass(null)} />
          <div className="relative bg-white rounded-2xl sm:rounded-3xl max-w-2xl w-full p-4 sm:p-6 shadow-2xl z-10 animate-in zoom-in-95 duration-150 max-h-[90vh] flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm sm:text-base text-slate-900">
                    បញ្ជីសិស្ស «{rosterClass.name}»
                  </h3>
                  <p className="text-[10px] sm:text-xs text-slate-500">
                    គ្រូបង្រៀន៖ <span className="font-bold text-slate-800">{rosterClass.teacher}</span> | ចំណុះ៖ {toKhmerNum(rosterClass.currentStudents)}/{toKhmerNum(rosterClass.capacity)} នាក់
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => window.print()}
                  className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition flex items-center gap-1"
                  title="បោះពុម្ពបញ្ជី"
                >
                  <Printer className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => setRosterClass(null)}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Quick Add Student Form */}
            <form onSubmit={handleAddStudentToRoster} className="flex flex-col sm:flex-row items-center gap-2 py-3 border-b border-slate-100 shrink-0">
              <input
                type="text"
                placeholder="បញ្ចូលឈ្មោះសិស្សថ្មី..."
                value={newStudentName}
                onChange={(e) => setNewStudentName(e.target.value)}
                className="w-full sm:flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#0284c7]"
              />
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <select
                  value={newStudentGender}
                  onChange={(e) => setNewStudentGender(e.target.value)}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#0284c7]"
                >
                  <option value="ប្រុស">ប្រុស</option>
                  <option value="ស្រី">ស្រី</option>
                </select>
                <button
                  type="submit"
                  disabled={!newStudentName.trim()}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap shadow-xs"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>បញ្ចូលសិស្ស</span>
                </button>
              </div>
            </form>

            {/* Students Table */}
            <div className="flex-1 overflow-y-auto py-3">
              {(!rosterClass.studentsList || rosterClass.studentsList.length === 0) ? (
                <div className="text-center py-10 text-slate-400 space-y-2">
                  <Users className="w-10 h-10 mx-auto text-slate-300" />
                  <p className="text-xs sm:text-sm font-semibold">មិនទាន់មានសិស្សចុះឈ្មោះក្នុងថ្នាក់នេះនៅឡើយ</p>
                  <p className="text-[10px] sm:text-xs">សូមប្រើប្រអប់ខាងលើដើម្បីបញ្ចូលសិស្ស</p>
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-700 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#0B3673] text-[#FFFF00] font-bold">
                      <tr>
                        <th className="px-3 py-2 text-center w-12 border-r border-slate-600/50">Nº</th>
                        <th className="px-3 py-2 border-r border-slate-600/50">Name in khmer</th>
                        <th className="px-3 py-2 border-r border-slate-600/50">Name in English</th>
                        <th className="px-3 py-2 text-center w-16 border-r border-slate-600/50">Sex</th>
                        <th className="px-3 py-2 border-r border-slate-600/50">Date of Enrollment</th>
                        <th className="px-3 py-2 text-center w-16">Other</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {rosterClass.studentsList.map((st, idx) => (
                        <tr key={st.id || idx} className="hover:bg-slate-50/80 transition">
                          <td className="px-3 py-2 text-center font-bold text-slate-500">{toKhmerNum(idx + 1)}</td>
                          <td className="px-3 py-2 font-bold text-slate-900">{st.name}</td>
                          <td className="px-3 py-2 text-center">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              st.gender === 'ស្រី' 
                                ? 'bg-pink-50 text-pink-700 border border-pink-200' 
                                : 'bg-blue-50 text-blue-700 border border-blue-200'
                            }`}>
                              {st.gender}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-slate-500">{st.enrolledAt || 'ថ្ងៃនេះ'}</td>
                          <td className="px-3 py-2 text-center">
                            <button
                              onClick={() => {
                                const nextList = rosterClass.studentsList.filter(s => s.id !== st.id);
                                const updated = classes.map(c => {
                                  if (c.id === rosterClass.id) {
                                    return {
                                      ...c,
                                      currentStudents: nextList.length,
                                      studentsList: nextList
                                    };
                                  }
                                  return c;
                                });
                                setClasses(updated);
                                saveStoredComputerClasses(updated);
                                setRosterClass({
                                  ...rosterClass,
                                  currentStudents: nextList.length,
                                  studentsList: nextList
                                });
                                triggerToast(`បានលុបសិស្ស «${st.name}»`);
                              }}
                              className="p-1 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded transition"
                              title="លុបសិស្ស"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between shrink-0 text-xs">
              <span className="text-slate-500">
                សរុប៖ <span className="font-bold text-slate-800">{toKhmerNum(rosterClass.studentsList?.length || 0)} នាក់</span>
              </span>
              <button
                onClick={() => setRosterClass(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition"
              >
                បិទផ្ទាំង
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: CONFIRM DELETE CLASS */}
      {classToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="fixed inset-0" onClick={() => setClassToDelete(null)} />
          <div className="relative bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl z-10 text-center animate-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-3">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-base text-slate-900 mb-1">តើអ្នកពិតជាចង់លុបថ្នាក់នេះមែនទេ?</h4>
            <p className="text-xs text-slate-500 mb-4">
              «{classToDelete.name}» នឹងត្រូវលុបចេញពីប្រព័ន្ធ។ សកម្មភាពនេះមិនអាចត្រឡប់វិញបានទេ។
            </p>
            <div className="flex items-center justify-center gap-2">
              <button
                onClick={() => setClassToDelete(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
              >
                បោះបង់
              </button>
              <button
                onClick={confirmDeleteClass}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-md transition"
              >
                យល់ព្រមលុប
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
