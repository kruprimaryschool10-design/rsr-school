import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Search,
  Plus,
  X,
  CheckCircle2,
  Trash2,
  Edit3,
  QrCode,
  UserCheck,
  Sparkles,
  AlertCircle,
  Camera,
  Upload
} from 'lucide-react';
import {
  getStoredTeachers,
  saveStoredTeachers,
  getAllClasses,
  isClassAssignedToTeacher,
  isUserDeveloper,
  TEACHER_SHIFT_TYPES,
  getTeacherShiftType,
  toKhmerNum
} from '../data/schoolData';
import { resizeImageTo4x6 } from '../utils/imageUtils';
import StaffQrModal from './StaffQrModal';
import { saveStaffAccount, deleteStaffAccount, listAccountIds } from '../services/cloudSession';

export default function TeacherListView({ onBack, embedded = false, isDeveloper = false, onNavigateToClass }) {
  // Load teachers from localStorage or defaults
  const [teachers, setTeachers] = useState(() => getStoredTeachers());
  const [allClasses, setAllClasses] = useState(() => getAllClasses());

  useEffect(() => {
    const syncCls = () => setAllClasses(getAllClasses());
    window.addEventListener('rsr_khmer_classes_updated', syncCls);
    window.addEventListener('rsr_foreign_classes_updated', syncCls);
    window.addEventListener('rsr_computer_classes_updated', syncCls);
    window.addEventListener('rsr_all_classes_updated', syncCls);
    return () => {
      window.removeEventListener('rsr_khmer_classes_updated', syncCls);
      window.removeEventListener('rsr_foreign_classes_updated', syncCls);
      window.removeEventListener('rsr_computer_classes_updated', syncCls);
      window.removeEventListener('rsr_all_classes_updated', syncCls);
    };
  }, []);

  // Search and filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState('all');

  // Staff who already have a login (null = not known, for example offline)
  const [accountIds, setAccountIds] = useState(null);
  const [accountBusy, setAccountBusy] = useState(false);
  useEffect(() => {
    listAccountIds().then(setAccountIds);
  }, []);

  // Show changes made on other devices, and never write an outdated list over them
  useEffect(() => {
    const refresh = () => {
      const stored = getStoredTeachers();
      setTeachers(prev => (JSON.stringify(prev) === JSON.stringify(stored) ? prev : stored));
    };
    window.addEventListener('rsr_teachers_updated', refresh);
    return () => window.removeEventListener('rsr_teachers_updated', refresh);
  }, []);

  /** Saves the login first; the staff list changes only when that worked. */
  const withAccount = async action => {
    if (accountBusy) return false;
    setAccountBusy(true);
    try {
      await action();
      setAccountIds(await listAccountIds());
      return true;
    } catch (err) {
      alert(err.message);
      return false;
    } finally {
      setAccountBusy(false);
    }
  };

  // Edit Modal State
  const [editingTeacher, setEditingTeacher] = useState(null);
  const [editFormData, setEditFormData] = useState({
    name: '',
    englishName: '',
    staffCode: '',
    username: '',
    password: '',
    role: 'Teacher',
    classRole: 'គ្រូបន្ទុកថ្នាក់',
    shiftType: 'full',
    photo: null
  });

  // Add Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newTeacherData, setNewTeacherData] = useState({
    name: '',
    englishName: '',
    username: '',
    password: '',
    classRole: 'គ្រូបន្ទុកថ្នាក់',
    role: 'Teacher',
    shiftType: 'full',
    photo: null
  });

  // Delete Confirmation State
  const [teacherToDelete, setTeacherToDelete] = useState(null);

  // Sign-in QR: { teacher, auto }. Opens by itself for a new account or a new password.
  const [qrTarget, setQrTarget] = useState(null);

  // Director-only Credentials Reset Modal State (Username + Password for regular Teachers only; never Developer/Director)
  const [pwEditTeacher, setPwEditTeacher] = useState(null);
  const [pwEditUsername, setPwEditUsername] = useState('');
  const [pwEditValue, setPwEditValue] = useState('');

  // Success Notification banner
  const [toastMessage, setToastMessage] = useState(null);

  // Helper to process uploaded photo into high-quality 4:6 aspect ratio JPEG
  const processPhotoTo4x6 = (file, callback) => {
    if (!file) return;
    resizeImageTo4x6(file, { width: 400, height: 600, quality: 0.88 })
      .then(callback)
      .catch(err => triggerToast(err?.message || 'មិនអាចបង្ហោះរូបភាពបានទេ'));
  };

  // Direct 1-click photo upload from card (Developer only!)
  const handleDirectPhotoUpload = (teacherId, file) => {
    if (!isDeveloper || !file) return;
    processPhotoTo4x6(file, (dataUrl) => {
      setTeachers(prev => prev.map(t => {
        if (t.id === teacherId) {
          return { ...t, photo: dataUrl };
        }
        return t;
      }));
      triggerToast('បានដាក់រូបថតទំហំ 4 x 6 ដោយជោគជ័យ!');
    });
  };

  // Sync to localStorage and sync current user session in real-time
  useEffect(() => {
    try {
      saveStoredTeachers(teachers);

      // If current logged-in user matches any teacher in this list, sync photo and details
      const currentSaved = localStorage.getItem('rsr_current_user');
      if (currentSaved) {
        const cur = JSON.parse(currentSaved);
        const matched = teachers.find(t => 
          (cur.id && t.id === cur.id) ||
          (cur.username && t.username && t.username.toLowerCase() === cur.username.toLowerCase()) ||
          (cur.isDirector && !cur.isDeveloper && (t.isDirector || t.username === 'director_rsr123'))
        );
        if (matched && (matched.photo !== cur.photo || matched.name !== cur.name || (matched.englishName || '') !== (cur.englishName || '') || !!matched.isDirector !== !!cur.isDirector || !!matched.isDeveloper !== !!cur.isDeveloper || matched.classRole !== cur.classRole || !!matched.isCreator !== !!cur.isCreator)) {
          const matchedIsDev = !!matched.isDeveloper || matched.role === 'Developer';
          const matchedIsDir = !matchedIsDev && !!matched.isDirector;
          const updatedCur = { 
            ...cur, 
            id: matched.id,
            username: matched.username,
            role: matchedIsDev ? 'developer' : matchedIsDir ? 'director' : 'teacher',
            isDeveloper: matchedIsDev,
            isDirector: matchedIsDir,
            isCreator: matchedIsDev || !!matched.isCreator,
            canSwitchDeveloper: matchedIsDev || !!matched.canSwitchDeveloper,
            shiftType: matched.shiftType || 'full',
            photo: matched.photo, 
            name: matched.name, 
            englishName: matched.englishName || cur.englishName,
            classRole: matched.classRole,
            avatarBg: matched.avatarBg 
          };
          localStorage.setItem('rsr_current_user', JSON.stringify(updatedCur));
          window.dispatchEvent(new Event('rsr_current_user_updated'));
        }
      }
    } catch (e) {
      console.error(e);
    }
  }, [teachers]);

  // Show toast notification
  const triggerToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  // Open Edit Modal (Developer only; auto-splits legacy combined Khmer + English names if englishName is empty)
  const handleOpenEdit = (teacher) => {
    if (!isDeveloper) return;
    let khmerName = teacher.name || '';
    let engName = teacher.englishName || '';
    if (!engName && /[A-Za-z]/.test(khmerName) && /[\u1780-\u17FF]/.test(khmerName)) {
      const engMatch = khmerName.match(/[A-Za-z][A-Za-z\s.'-]*$/);
      if (engMatch) {
        engName = engMatch[0].trim();
        khmerName = khmerName.slice(0, engMatch.index).trim();
      }
    }
    setEditingTeacher(teacher);
    setEditFormData({
      name: khmerName,
      englishName: engName,
      staffCode: teacher.staffCode || '',
      username: teacher.username,
      password: '',
      role: teacher.role || (teacher.isDirector ? 'Director' : 'Teacher'),
      classRole: teacher.classRole || (teacher.isDirector ? 'នាយក/នាយិកាសាលា' : 'គ្រូបន្ទុកថ្នាក់'),
      shiftType: getTeacherShiftType(teacher),
      photo: teacher.photo || null
    });
  };

  // Save Teacher Changes (Developer only)
  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!isDeveloper) return;
    if (!editFormData.name.trim() || !editFormData.username.trim()) {
      alert('សូមបំពេញព័ត៌មានអោយបានគ្រប់គ្រាន់!');
      return;
    }

    const cleanUname = editFormData.username.trim().toLowerCase();
    const buildRecord = t => {
        const isDev = !!t.isDeveloper || t.role === 'Developer' || t.id === 't-developer';
        const isDir = !isDev && (editFormData.role === 'Director' || editFormData.classRole === 'នាយក/នាយិកាសាលា' || editFormData.classRole === 'នាយកសាលា');
        return {
          ...t,
          name: editFormData.name.trim(),
          englishName: editFormData.englishName.trim(),
          staffCode: editFormData.staffCode.trim(),
          username: cleanUname,
          role: isDev ? 'Developer' : isDir ? 'Director' : 'Teacher',
          classRole: isDev ? (editFormData.classRole || 'Developer • អ្នកគ្រប់គ្រងប្រព័ន្ធ') : editFormData.classRole,
          isDeveloper: isDev,
          isDirector: isDir,
          isCreator: isDev || (!isDir && (t.isCreator || editFormData.classRole === 'គ្រូបង្រៀន & អ្នកបង្កើតប្រព័ន្ធ')),
          canSwitchDeveloper: isDev || !!t.canSwitchDeveloper,
          excludeFromStaff: isDev,
          shiftType: isDev ? 'full' : (editFormData.shiftType || 'full'),
          photo: editFormData.photo,
          avatarBg: isDev ? 'bg-violet-700' : isDir ? 'bg-[#0B3673]' : (t.avatarBg || 'bg-blue-600')
        };
    };

    const updated = buildRecord(editingTeacher);
    const newPassword = editFormData.password.trim();
    const hasAccount = !accountIds || accountIds.has(updated.id);
    const loginChanged =
      newPassword ||
      (hasAccount && (cleanUname !== editingTeacher.username || updated.isDirector !== Boolean(editingTeacher.isDirector)));
    if (loginChanged && !(await withAccount(() => saveStaffAccount(updated, newPassword)))) return;
    setTeachers(prev => prev.map(t => (t.id === updated.id ? buildRecord(t) : t)));

    triggerToast(`បានកែប្រែគណនី «${editFormData.name}» ដោយជោគជ័យ!`);
    setEditingTeacher(null);
    if (newPassword) setQrTarget({ teacher: updated, auto: true });
  };

  // Director & Developer: assign teaching shift ('morning' | 'afternoon' | 'full') to a staff member
  const handleChangeShift = (teacher, nextShift) => {
    if (!teacher || isUserDeveloper(teacher)) return;
    setTeachers(prev => prev.map(t => (t.id === teacher.id ? { ...t, shiftType: nextShift } : t)));
    const label = TEACHER_SHIFT_TYPES.find(s => s.id === nextShift)?.label || 'វេនពេញម៉ោង';
    triggerToast(`បានកំណត់ «${teacher.name}» បង្រៀន ${label}!`);
  };

  // Director-only: update Username & Password of a regular Teacher (NEVER Developer or Director!)
  const handleSavePasswordOnly = async (e) => {
    e.preventDefault();
    if (!pwEditTeacher || isUserDeveloper(pwEditTeacher) || pwEditTeacher.isDirector) return;
    const cleanUname = pwEditUsername.trim().toLowerCase();
    const cleanPw = pwEditValue.trim();
    if (!cleanUname || !cleanPw) {
      alert('សូមបញ្ចូលឈ្មោះអ្នកប្រើប្រាស់ និងលេខសម្ងាត់ថ្មី!');
      return;
    }
    if (
      cleanUname === 'dev_rsr123' ||
      cleanUname === 'director_rsr123' ||
      cleanUname === 'rinsarorn_rsr123' ||
      teachers.some(t => t.id !== pwEditTeacher.id && String(t.username || '').toLowerCase() === cleanUname)
    ) {
      alert('ឈ្មោះអ្នកប្រើប្រាស់ (Username) នេះមានរួចហើយ ឬត្រូវបានការពារ! សូមប្រើឈ្មោះផ្សេង។');
      return;
    }
    if (!(await withAccount(() => saveStaffAccount({ ...pwEditTeacher, username: cleanUname }, cleanPw)))) return;
    setTeachers(prev => prev.map(t => (t.id === pwEditTeacher.id ? { ...t, username: cleanUname } : t)));
    triggerToast(`បានប្តូរ Username & Password របស់ «${pwEditTeacher.name}» ដោយជោគជ័យ!`);
    setQrTarget({ teacher: pwEditTeacher, auto: true });
    setPwEditTeacher(null);
    setPwEditUsername('');
    setPwEditValue('');
  };

  // Add New Teacher (Developer can create any staff role; Director can create regular Teachers only)
  const handleAddNewTeacher = async (e) => {
    e.preventDefault();
    if (!newTeacherData.name.trim() || !newTeacherData.username.trim() || !newTeacherData.password.trim()) {
      alert('សូមបំពេញឈ្មោះ, គណនី និងលេខសម្ងាត់!');
      return;
    }
    const cleanUname = newTeacherData.username.trim().toLowerCase();
    if (cleanUname === 'dev_rsr123' || teachers.some(t => String(t.username || '').toLowerCase() === cleanUname)) {
      alert('ឈ្មោះគណនី (Username) នេះមានរួចហើយ! សូមប្រើឈ្មោះផ្សេង។');
      return;
    }

    const isDir = isDeveloper && (newTeacherData.classRole === 'នាយក/នាយិកាសាលា' || newTeacherData.classRole === 'នាយកសាលា' || newTeacherData.role === 'Director');
    const safeClassRole = !isDeveloper && (newTeacherData.classRole === 'នាយកសាលា' || newTeacherData.classRole === 'នាយក/នាយិកាសាលា' || newTeacherData.classRole === 'គ្រូបង្រៀន & អ្នកបង្កើតប្រព័ន្ធ')
      ? 'គ្រូបន្ទុកថ្នាក់'
      : newTeacherData.classRole;
    const newTeacher = {
      id: `t-${Date.now()}`,
      name: newTeacherData.name.trim(),
      englishName: newTeacherData.englishName.trim(),
      username: cleanUname,
      role: isDir ? 'Director' : 'Teacher',
      classRole: safeClassRole,
      isDirector: isDir,
      isDeveloper: false,
      shiftType: newTeacherData.shiftType || 'full',
      photo: newTeacherData.photo || null,
      avatarBg: isDir ? 'bg-[#0B3673]' : 'bg-blue-600'
    };

    if (!(await withAccount(() => saveStaffAccount(newTeacher, newTeacherData.password.trim())))) return;
    setTeachers(prev => [newTeacher, ...prev]);
    setIsAddModalOpen(false);
    setQrTarget({ teacher: newTeacher, auto: true });
    setNewTeacherData({
      name: '',
      englishName: '',
      username: '',
      password: '',
      classRole: 'គ្រូបន្ទុកថ្នាក់',
      role: 'Teacher',
      shiftType: 'full',
      photo: null
    });
    triggerToast(`បានបង្កើតគណនីគ្រូបង្រៀនថ្មី «${newTeacher.name}» ដោយជោគជ័យ!`);
  };

  // Delete Teacher (Developer only)
  const handleConfirmDelete = async () => {
    if (!isDeveloper || !teacherToDelete || isUserDeveloper(teacherToDelete)) return;
    if (!(await withAccount(() => deleteStaffAccount(teacherToDelete.id)))) return;
    setTeachers(prev => prev.filter(t => t.id !== teacherToDelete.id));
    setTimeout(() => window.dispatchEvent(new Event('rsr_all_classes_updated')), 0);
    triggerToast(`បានលុបលោកគ្រូ/អ្នកគ្រូ «${teacherToDelete.name}» រួចរាល់!`);
    setTeacherToDelete(null);
  };

  // Real school staff count (excludes system Developer account!)
  const staffOnlyCount = teachers.filter(t => !isUserDeveloper(t)).length;

  // Filter teachers
  const filteredTeachers = teachers.filter(t => {
    const q = searchQuery.toLowerCase();
    const isDev = isUserDeveloper(t);
    // Director cannot see the system Developer account at all
    if (isDev && !isDeveloper) return false;
    const matchSearch =
      t.name.toLowerCase().includes(q) ||
      (t.englishName && t.englishName.toLowerCase().includes(q)) ||
      t.username.toLowerCase().includes(q) ||
      (t.classRole && t.classRole.toLowerCase().includes(q));

    if (selectedRoleFilter === 'developer') {
      return matchSearch && isDev;
    }
    if (selectedRoleFilter === 'director') {
      return matchSearch && t.isDirector && !isDev;
    }
    if (selectedRoleFilter === 'teacher') {
      return matchSearch && !t.isDirector && !isDev;
    }
    if (selectedRoleFilter === 'unassigned') {
      if (isDev) return false;
      const assigned = allClasses.filter(c => isClassAssignedToTeacher(c, t));
      return matchSearch && assigned.length === 0;
    }
    return matchSearch;
  });

  return (
    <div className="space-y-4 sm:space-y-5 animate-in fade-in duration-200">
      {/* 1. Top Navigation & Action Controls Bar */}
      <div className="bg-white rounded-2xl p-3 sm:p-4 border border-slate-200/90 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Left: Back Button (standalone only) & Sub-Module Count */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          {!embedded && (
            <>
              <button
                onClick={onBack}
                className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 active:scale-95 text-[#0B3673] rounded-xl text-xs sm:text-sm font-bold transition shrink-0"
                title="ត្រឡប់ទៅថ្នាលនាយកសាលាវិញ"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>ថ្នាលនាយក/នាយិកាសាលា</span>
              </button>
              <div className="h-5 w-px bg-slate-200 hidden sm:block" />
            </>
          )}

          <div className="flex items-center gap-1.5 overflow-x-auto">
            {[
              { id: 'all', label: `បុគ្គលិក (${toKhmerNum(staffOnlyCount)})` },
              { id: 'director', label: 'នាយក' },
              { id: 'teacher', label: 'គ្រូបង្រៀន' },
              { id: 'unassigned', label: 'មិនទាន់មានថ្នាក់' },
              ...(isDeveloper ? [{ id: 'developer', label: '🛠️ Developer' }] : [])
            ].map(f => (
              <button
                key={f.id}
                onClick={() => setSelectedRoleFilter(f.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition shrink-0 ${
                  selectedRoleFilter === f.id
                    ? 'bg-[#0B3673] text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Right: Search Input & Add Teacher Button */}
        <div className="flex items-center gap-2 w-full md:w-auto">
          {/* Search Input */}
          <div className="relative flex-1 md:w-64">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ស្វែងរកឈ្មោះ ឬ Username..."
              className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm placeholder-slate-400 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0B3673]/30 focus:border-[#0B3673] transition"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Add Teacher Button (Both Developer and Director can add regular Teachers!) */}
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-1.5 bg-[#05b874] hover:bg-[#049d63] active:scale-95 text-white px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold shadow-sm transition shrink-0"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span className="hidden sm:inline">{isDeveloper ? 'បង្កើតគណនីថ្មី' : 'បញ្ចូលគ្រូថ្មី'}</span>
            <span className="sm:hidden">{isDeveloper ? 'បង្កើតគណនី' : 'បញ្ចូលគ្រូ'}</span>
          </button>
        </div>
      </div>

      {/* 3. Success Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-4 z-50 bg-emerald-600 text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2 text-xs sm:text-sm font-semibold animate-in slide-in-from-top-4 duration-200">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 4. MAIN GOLDEN TITLE PILL (Standalone only) */}
      {!embedded && (
        <div className="text-center pt-2 pb-1">
          <div className="inline-block bg-[#f59e0b] shadow-md px-8 sm:px-12 py-2 sm:py-2.5 rounded-full border border-amber-300">
            <h2 className="text-lg sm:text-2xl font-bold text-[#0B3673] tracking-normal drop-shadow-2xs">
              គណនីគ្រូបង្រៀន
            </h2>
          </div>
        </div>
      )}

      {/* 5. TEACHER CARDS GRID: 2 Columns on Mobile (១ជួរ ២), 3 Columns on Desktop */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-4 lg:gap-5">
        {filteredTeachers.map((teacher) => {
          const isCardDev = !!teacher.isDeveloper || teacher.role === 'Developer';

          return (
            <div
              key={teacher.id}
              className={`rounded-2xl sm:rounded-3xl p-2.5 sm:p-4 lg:p-5 shadow-md hover:shadow-xl transition-all duration-200 border relative overflow-hidden flex flex-col justify-between ${
                isCardDev
                  ? 'bg-gradient-to-br from-violet-200 via-sky-200 to-indigo-200 border-violet-300'
                  : 'bg-[#67c5fc] border-sky-300'
              }`}
            >
              <div>
                {/* Header Row: Class Role (Left) & Colored Window Dots 🟡 🟢 🔴 (Right) */}
                <div className="flex items-center justify-between gap-1">
                  <span className={`font-bold text-xs sm:text-base tracking-tight truncate flex items-center gap-1 ${
                    isCardDev ? 'text-violet-950' : teacher.isDirector ? 'text-[#0B3673]' : 'text-slate-900'
                  }`}>
                    {isCardDev && <span className="text-sm">🛠️</span>}
                    {!isCardDev && teacher.isDirector && <span className="text-sm">👑</span>}
                    {!isCardDev && !teacher.isDirector && teacher.isCreator && <span className="text-sm">💻</span>}
                    <span className="truncate">{teacher.classRole || 'គ្រូបន្ទុកថ្នាក់'}</span>
                  </span>

                  {/* 3 Colored Dots matching user mockup */}
                  <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                    <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-amber-400 shadow-2xs inline-block" />
                    <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-emerald-500 shadow-2xs inline-block" />
                    <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-rose-500 shadow-2xs inline-block" />
                  </div>
                </div>

                {/* Subtle horizontal divider line */}
                <div className="border-t border-sky-200/80 my-2 sm:my-3" />

                {/* Card Content: 2-Column Layout */}
                <div className="grid grid-cols-12 gap-2 sm:gap-4 items-start">
                  {/* Left Column: Teacher Photo & Action Buttons */}
                  <div className="col-span-5 flex flex-col items-center">
                    {/* Teacher Photo (Standard 4 x 6 Ratio) */}
                    <div className="w-full flex justify-center">
                      <div
                        onClick={isDeveloper ? () => document.getElementById(`photo-upload-${teacher.id}`)?.click() : undefined}
                        className={`w-full max-w-[80px] sm:max-w-[100px] lg:max-w-[110px] aspect-[4/6] rounded-xl overflow-hidden shadow-sm bg-blue-600 border-2 border-white/90 relative group/photo flex items-center justify-center transition-all duration-200 ${
                          isDeveloper ? 'cursor-pointer hover:shadow-md hover:ring-2 hover:ring-blue-300' : ''
                        }`}
                        title={isDeveloper ? 'ចុចដើម្បីដាក់ ឬប្តូររូបថត 4 x 6' : teacher.name}
                      >
                        {teacher.photo ? (
                          <img
                            src={teacher.photo}
                            alt={teacher.name}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover/photo:scale-105"
                            onError={(e) => {
                              // fallback if image path missing
                              e.target.style.display = 'none';
                              if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                            }}
                          />
                        ) : null}

                        <div
                          className={`w-full h-full flex flex-col items-center justify-center text-white p-1 text-center ${teacher.avatarBg || (teacher.isDirector ? 'bg-[#0B3673]' : 'bg-blue-600')}`}
                          style={{ display: teacher.photo ? 'none' : 'flex' }}
                        >
                          {teacher.isDirector ? (
                            <>
                              <span className="text-xl sm:text-2xl">👑</span>
                              <span className="text-[7px] sm:text-[9px] font-bold mt-1 text-amber-300">នាយកសាលា</span>
                            </>
                          ) : (
                            <>
                              <UserCheck className="w-6 h-6 sm:w-8 sm:h-8 mb-1 opacity-90" />
                              <span className="text-[8px] sm:text-[10px] font-bold">គ្រូបង្រៀន</span>
                            </>
                          )}
                        </div>

                        {/* Standard 4x6 Ratio Badge */}
                        <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded-md bg-black/60 text-white text-[8px] font-bold tracking-wider backdrop-blur-xs pointer-events-none shadow-2xs">
                          4x6
                        </span>

                        {/* Hover Overlay with Camera Icon (Developer only!) */}
                        {isDeveloper && (
                          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-[1px] opacity-0 group-hover/photo:opacity-100 transition-opacity flex flex-col items-center justify-center text-white gap-1 p-1">
                            <Camera className="w-5 h-5 text-amber-300" />
                            <span className="text-[8px] sm:text-[9px] font-bold text-center leading-tight">
                              {teacher.photo ? 'ប្តូររូប 4x6' : 'ដាក់រូប 4x6'}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Hidden File Input for Direct 1-Click Upload (Developer only!) */}
                      {isDeveloper && (
                        <input
                          type="file"
                          id={`photo-upload-${teacher.id}`}
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            if (e.target.files?.[0]) {
                              handleDirectPhotoUpload(teacher.id, e.target.files[0]);
                              e.target.value = '';
                            }
                          }}
                        />
                      )}
                    </div>

                    {/* Action Buttons: Developer full control; Director can only reset Teacher passwords */}
                    <div className="w-full mt-2 space-y-1 sm:space-y-1.5">
                      {isDeveloper && (
                        <button
                          onClick={() => handleOpenEdit(teacher)}
                          className="w-full bg-white hover:bg-slate-50 active:scale-95 text-slate-800 font-bold py-1 px-1 sm:px-3 rounded-full shadow-xs text-[10px] sm:text-xs text-center border border-white/90 transition flex items-center justify-center gap-1"
                        >
                          <Edit3 className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-slate-500 shrink-0" />
                          <span className="truncate">កែប្រែ</span>
                        </button>
                      )}

                      {!isDeveloper && !isCardDev && !teacher.isDirector && (
                        <button
                          onClick={() => {
                            setPwEditTeacher(teacher);
                            setPwEditUsername(teacher.username || '');
                            setPwEditValue('');
                          }}
                          className="w-full bg-white hover:bg-amber-50 active:scale-95 text-[#0B3673] font-bold py-1 px-1 sm:px-2.5 rounded-full shadow-xs text-[9px] sm:text-[11px] text-center border border-amber-200 transition flex items-center justify-center gap-1"
                        >
                          <span>🔑</span>
                          <span className="truncate">ប្តូរគណនី</span>
                        </button>
                      )}

                      {(isDeveloper || (!isCardDev && !teacher.isDirector)) && (!accountIds || accountIds.has(teacher.id)) && (
                        <button
                          onClick={() => setQrTarget({ teacher, auto: false })}
                          className="w-full bg-white hover:bg-blue-50 active:scale-95 text-[#0B3673] font-bold py-1 px-1 sm:px-2.5 rounded-full shadow-xs text-[9px] sm:text-[11px] text-center border border-blue-200 transition flex items-center justify-center gap-1"
                        >
                          <QrCode className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
                          <span>QR ចូលគណនី</span>
                        </button>
                      )}

                      {isCardDev ? (
                        <div className="w-full bg-violet-900 text-amber-300 font-bold py-1 px-1 sm:px-2 rounded-full text-[9px] sm:text-[10px] text-center border border-violet-700 shadow-2xs flex items-center justify-center gap-1">
                          <span>{isDeveloper ? '🛠️ Developer' : '🔒 ការពារ (Dev)'}</span>
                        </div>
                      ) : teacher.isDirector ? (
                        <div className="w-full bg-amber-50 text-amber-800 font-bold py-1 px-1 sm:px-2 rounded-full text-[9px] sm:text-[10px] text-center border border-amber-200/80 shadow-2xs flex items-center justify-center gap-1">
                          <span>👑 គណនីនាយក</span>
                        </div>
                      ) : teacher.isCreator ? (
                        <div className="w-full bg-indigo-50 text-indigo-800 font-bold py-1 px-1 sm:px-2 rounded-full text-[9px] sm:text-[10px] text-center border border-indigo-200/80 shadow-2xs flex items-center justify-center gap-1">
                          <span>💻 គ្រូបង្រៀន</span>
                        </div>
                      ) : isDeveloper ? (
                        <button
                          onClick={() => setTeacherToDelete(teacher)}
                          className="w-full bg-white hover:bg-rose-50 active:scale-95 text-rose-600 font-bold py-1 px-1 sm:px-3 rounded-full shadow-xs text-[10px] sm:text-xs text-center border border-rose-100 transition flex items-center justify-center gap-1"
                        >
                          <Trash2 className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-rose-500 shrink-0" />
                          <span className="truncate">លុប</span>
                        </button>
                      ) : null}
                    </div>
                  </div>

                  {/* Right Column: Teacher Information Details */}
                  <div className="col-span-7 flex flex-col justify-center space-y-1 sm:space-y-1.5 pt-0 text-[10px] sm:text-xs lg:text-sm">
                    {/* Row 1: Name */}
                    <div className="space-y-0.5">
                      <span className="text-slate-800 font-medium text-[9px] sm:text-xs block">
                        ឈ្មោះ:
                      </span>
                      <div className="font-bold text-slate-900 text-xs sm:text-sm lg:text-base leading-tight">
                        {teacher.name}
                      </div>
                      {teacher.englishName && (
                        <div className="text-[9px] sm:text-xs font-sans font-bold text-slate-700 leading-tight truncate">
                          {teacher.englishName}
                        </div>
                      )}
                    </div>

                    {/* Row 2: Username */}
                    <div className="space-y-0.5 font-sans">
                      <span className="text-slate-800 font-medium text-[9px] sm:text-xs block">
                        Username:
                      </span>
                      <div className="font-medium text-slate-900 text-[10px] sm:text-xs truncate" title={teacher.username}>
                        {teacher.username}
                      </div>
                    </div>

                    {/* Row 3: whether this person can sign in (passwords are never shown) */}
                    {accountIds && (
                      <div className={`text-[9px] sm:text-[11px] font-bold ${accountIds.has(teacher.id) ? 'text-emerald-800' : 'text-rose-700'}`}>
                        {accountIds.has(teacher.id) ? '✓ មានគណនីចូល' : '⚠ មិនទាន់មានលេខសម្ងាត់'}
                      </div>
                    )}

                    {/* Row 4: Role Badge */}
                    <div className="flex items-center gap-1 pt-0.5 font-sans">
                      <span className="text-slate-800 font-medium text-[9px] sm:text-xs shrink-0">
                        Role:
                      </span>
                      <span className={`font-semibold text-[9px] sm:text-[11px] px-2 py-0.5 rounded-full border shadow-2xs truncate ${
                        isCardDev
                          ? 'bg-violet-900 text-amber-300 border-violet-700 font-bold'
                          : teacher.role === 'Director'
                            ? 'bg-amber-100 text-amber-900 border-amber-300 font-bold'
                            : 'bg-[#cbe8fd] text-blue-900 border-blue-200/60'
                      }`}>
                        {teacher.role || 'Teacher'}
                      </span>
                    </div>

                    {/* Row 4B: Teaching Shift Selector (Director & Developer can assign!) */}
                    {!isCardDev && (
                      <div className="flex items-center gap-1 pt-0.5">
                        <span className="text-slate-800 font-medium text-[9px] sm:text-xs shrink-0 font-khmer">
                          វេន:
                        </span>
                        <select
                          value={getTeacherShiftType(teacher)}
                          onChange={e => handleChangeShift(teacher, e.target.value)}
                          className={`flex-1 min-w-0 px-1.5 py-0.5 rounded-lg border text-[9px] sm:text-[11px] font-bold font-khmer focus:outline-none focus:ring-2 focus:ring-[#0B3673]/25 cursor-pointer ${
                            getTeacherShiftType(teacher) === 'morning'
                              ? 'bg-amber-50 text-amber-900 border-amber-300'
                              : getTeacherShiftType(teacher) === 'afternoon'
                                ? 'bg-indigo-50 text-indigo-900 border-indigo-300'
                                : 'bg-emerald-50 text-emerald-900 border-emerald-300'
                          }`}
                          title="កំណត់វេនបង្រៀន"
                        >
                          {TEACHER_SHIFT_TYPES.map(st => (
                            <option key={st.id} value={st.id}>
                              {st.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {/* Row 5: Subject (Sub-detail) */}
                    {teacher.subject && (
                      <div className="pt-0.5 text-[9px] sm:text-[11px] text-slate-700 line-clamp-1 border-t border-sky-300/40 hidden sm:block">
                        <span className="text-slate-600 font-khmer">មុខវិជ្ជា៖</span> {teacher.subject}
                      </div>
                    )}

                    {/* Row 6: Live Assigned Classes (hidden for Developer system account) */}
                    {isCardDev ? (
                      <div className="pt-1 border-t border-violet-300/60">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-violet-900/15 border border-violet-400/50 text-violet-950 text-[9px] sm:text-[10px] font-bold">
                          ℹ️ មិនរាប់ក្នុងចំនួនបុគ្គលិក
                        </span>
                      </div>
                    ) : (() => {
                      const assigned = allClasses.filter(c => isClassAssignedToTeacher(c, teacher));
                      if (assigned.length === 0) {
                        return (
                          <div className="pt-1 border-t border-sky-300/40 text-[9px] sm:text-[10px] text-slate-700/80 italic">
                            មិនទាន់មានថ្នាក់ទទួលបន្ទុក
                          </div>
                        );
                      }
                      const totalSt = assigned.reduce((sum, c) => sum + (c.studentsList?.length || 0), 0);
                      return (
                        <div className="pt-1 border-t border-sky-300/40 space-y-1">
                          <div className="text-[9px] sm:text-[10px] text-slate-800 font-semibold">
                            បន្ទុក៖ {toKhmerNum(assigned.length)} ថ្នាក់ ({toKhmerNum(totalSt)} សិស្ស)
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {assigned.map(cls => (
                              <button
                                key={cls.id}
                                type="button"
                                onClick={() => onNavigateToClass && onNavigateToClass(cls.id)}
                                className="text-[9px] sm:text-[10px] font-bold px-2 py-0.5 rounded-md bg-white/90 hover:bg-[#0B3673] hover:text-white text-[#0B3673] border border-white transition shadow-2xs truncate max-w-full"
                                title={`បើកបញ្ជីសិស្សថ្នាក់ ${cls.name}`}
                              >
                                🏫 {cls.name} ({toKhmerNum(cls.studentsList?.length || 0)})
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredTeachers.length === 0 && (
        <div className="py-12 text-center text-slate-500 bg-white rounded-3xl border border-slate-200 shadow-xs">
          <Search className="w-10 h-10 mx-auto text-slate-300 mb-2" />
          <p className="text-sm font-semibold">មិនមានលោកគ្រូ/អ្នកគ្រូត្រូវនឹងការស្វែងរក "{searchQuery}" ឡើយ</p>
          <button
            onClick={() => setSearchQuery('')}
            className="mt-2 text-xs text-[#0B3673] hover:underline font-bold"
          >
            សម្អាតការស្វែងរក
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 6. EDIT TEACHER MODAL (Exact match to Mockup Image 2)                      */}
      {/* ========================================================================= */}
      {editingTeacher && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="fixed inset-0" onClick={() => setEditingTeacher(null)} />
          <div className="relative bg-white rounded-3xl max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl z-10 animate-in zoom-in-95 duration-150">
            {/* Sticky Header */}
            <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
              <h3 className="text-lg sm:text-xl font-bold text-[#0B3673] font-khmer">
                កែប្រែគណនីគ្រូបង្រៀន
              </h3>
              <button
                type="button"
                onClick={() => setEditingTeacher(null)}
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 transition"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="flex flex-col flex-1 min-h-0">
              {/* Scrollable Horizontal Body */}
              <div className="p-5 sm:p-6 overflow-y-auto flex-1">
                <div className="flex flex-col md:flex-row gap-5">
                  {/* Left: 4x6 Photo Column */}
                  <div className="md:w-[180px] shrink-0 p-3.5 bg-slate-50 rounded-2xl border border-slate-200/90 flex flex-row md:flex-col items-center gap-3">
                    <div className="w-20 md:w-28 aspect-[4/6] rounded-xl overflow-hidden shadow-sm border-2 border-white bg-slate-200 relative flex items-center justify-center shrink-0">
                      {editFormData.photo ? (
                        <img src={editFormData.photo} alt="4x6 Preview" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 p-1 text-center bg-slate-100">
                          <Camera className="w-6 h-6 mb-1 text-slate-300" />
                          <span className="text-[9px] font-bold text-slate-400 leading-tight">គ្មានរូបថត</span>
                        </div>
                      )}
                      <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded-md bg-black/60 text-white text-[8px] font-bold tracking-wider">
                        4x6
                      </span>
                    </div>

                    <div className="flex-1 md:w-full text-left md:text-center space-y-2">
                      <div>
                        <h4 className="font-bold text-xs text-slate-900 font-khmer">
                          រូបថត 4×6
                        </h4>
                        <p className="text-[10px] text-slate-500 font-khmer mt-0.5">
                          កាត់តម្រឹមស្វ័យប្រវត្តិ
                        </p>
                      </div>
                      <div className="flex flex-wrap md:flex-col items-start md:items-stretch gap-1.5">
                        <label className="cursor-pointer inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0B3673] hover:bg-[#07244f] text-white text-[11px] font-bold transition shadow-xs">
                          <Camera className="w-3.5 h-3.5 text-amber-300" />
                          <span>{editFormData.photo ? 'ប្តូររូបថត' : 'ជ្រើសរូប 4×6'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              if (e.target.files?.[0]) {
                                processPhotoTo4x6(e.target.files[0], (dataUrl) => {
                                  setEditFormData(prev => ({ ...prev, photo: dataUrl }));
                                });
                                e.target.value = '';
                              }
                            }}
                          />
                        </label>
                        {editFormData.photo && (
                          <button
                            type="button"
                            onClick={() => setEditFormData(prev => ({ ...prev, photo: null }))}
                            className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-[11px] font-bold transition"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>លុបរូប</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: Horizontal 2-Column Fields Grid */}
                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3.5 content-start font-sans">
                    <div>
                      <label className="block text-slate-700 text-xs font-bold mb-1 font-khmer">
                        ឈ្មោះភាសាខ្មែរ / Khmer Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={editFormData.name}
                        onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition font-khmer"
                        placeholder="ឧ. អ៊ី សុទ្ធានី"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 text-xs font-bold mb-1 font-khmer">
                        ឈ្មោះភាសាអង់គ្លេស / English Name
                      </label>
                      <input
                        type="text"
                        value={editFormData.englishName}
                        onChange={(e) => setEditFormData({ ...editFormData, englishName: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition font-sans"
                        placeholder="e.g. Y SoTheany"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 text-xs font-bold mb-1 font-khmer">
                        លេខកាតបុគ្គលិក / Staff ID
                      </label>
                      <input
                        type="text"
                        value={editFormData.staffCode}
                        onChange={(e) => setEditFormData({ ...editFormData, staffCode: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition font-sans"
                        placeholder="ឧ. T001 (ដាក់លើកាតគ្រូ)"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 text-xs font-bold mb-1 font-khmer">
                        គណនី / Username
                      </label>
                      <input
                        type="text"
                        value={editFormData.username}
                        onChange={(e) => setEditFormData({ ...editFormData, username: e.target.value })}
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                        placeholder="ឧ. ysotheany"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 text-xs font-bold mb-1 font-khmer">
                        លេខសម្ងាត់ / Password
                      </label>
                      <input
                        type="text"
                        value={editFormData.password}
                        onChange={(e) => setEditFormData({ ...editFormData, password: e.target.value })}
                        minLength={8}
                        autoComplete="off"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-rose-400 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-rose-300 transition"
                        placeholder="ទុកទទេ បើមិនចង់ប្តូរ"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 text-xs font-bold mb-1 font-khmer">
                        តួនាទី / Role
                      </label>
                      <select
                        value={editFormData.classRole}
                        onChange={(e) => {
                          const val = e.target.value;
                          setEditFormData({
                            ...editFormData,
                            classRole: val,
                            role: (val === 'នាយក/នាយិកាសាលា' || val === 'នាយកសាលា') ? 'Director' : 'Teacher'
                          });
                        }}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition font-khmer bg-white"
                      >
                        <option value="នាយកសាលា">នាយកសាលា (Director)</option>
                        <option value="នាយក/នាយិកាសាលា">នាយក/នាយិកាសាលា (Director)</option>
                        <option value="អនុប្រធានសាលា">អនុប្រធានសាលា (Vice Director)</option>
                        <option value="គណនេយ្យករ / បេឡាធិការសាលា">គណនេយ្យករ / បេឡាធិការសាលា (Cashier)</option>
                        <option value="រដ្ឋបាលសាលា">រដ្ឋបាលសាលា (Admin)</option>
                        <option value="គ្រូបន្ទុកថ្នាក់">គ្រូបន្ទុកថ្នាក់</option>
                        <option value="គ្រូភាសាខ្មែរ">គ្រូភាសាខ្មែរ</option>
                        <option value="គ្រូភាសាអង់គ្លេស">គ្រូភាសាអង់គ្លេស</option>
                        <option value="គ្រូភាសាចិន">គ្រូភាសាចិន</option>
                        <option value="គ្រូបច្ចេកវិទ្យា">គ្រូបច្ចេកវិទ្យា (EdTech)</option>
                        <option value="គ្រូជំនួយការ">គ្រូជំនួយការ</option>
                      </select>
                      {editFormData.classRole === 'គណនេយ្យករ / បេឡាធិការសាលា' && (
                        <p className="text-[10.5px] text-emerald-700 font-semibold mt-1 font-khmer">
                          ✓ ឈ្មោះនេះនឹងបង្ហាញលើបង្កាន់ដៃបង់ប្រាក់ (Cashier / Receiver)
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-slate-700 text-xs font-bold mb-1 font-khmer">
                        វេនបង្រៀន / Teaching Shift
                      </label>
                      <select
                        value={editFormData.shiftType || 'full'}
                        onChange={(e) => setEditFormData({ ...editFormData, shiftType: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition font-khmer bg-white"
                      >
                        {TEACHER_SHIFT_TYPES.map(st => (
                          <option key={st.id} value={st.id}>
                            {st.label} ({st.hours})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sticky Footer — Always Visible! */}
              <div className="px-5 sm:px-6 py-3.5 border-t border-slate-200 bg-slate-50/90 flex items-center justify-end gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditingTeacher(null)}
                  className="px-5 py-2.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs sm:text-sm transition font-khmer"
                >
                  បោះបង់ (Cancel)
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-[#05b874] hover:bg-[#049d63] text-white font-bold text-xs sm:text-sm transition shadow-md font-khmer"
                >
                  រក្សាទុក (Save)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 7. ADD NEW TEACHER MODAL                                                  */}
      {/* ========================================================================= */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="fixed inset-0" onClick={() => setIsAddModalOpen(false)} />
          <div className="relative bg-white rounded-3xl max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl z-10 animate-in zoom-in-95 duration-150">
            {/* Sticky Header */}
            <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
              <h3 className="text-lg sm:text-xl font-bold text-[#0B3673] font-khmer">
                បង្កើតគណនីគ្រូបង្រៀនថ្មី
              </h3>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 transition"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddNewTeacher} className="flex flex-col flex-1 min-h-0">
              {/* Scrollable Horizontal Body */}
              <div className="p-5 sm:p-6 overflow-y-auto flex-1">
                <div className="flex flex-col md:flex-row gap-5">
                  {/* Left: 4x6 Photo Column */}
                  <div className="md:w-[180px] shrink-0 p-3.5 bg-slate-50 rounded-2xl border border-slate-200/90 flex flex-row md:flex-col items-center gap-3">
                    <div className="w-20 md:w-28 aspect-[4/6] rounded-xl overflow-hidden shadow-sm border-2 border-white bg-slate-200 relative flex items-center justify-center shrink-0">
                      {newTeacherData.photo ? (
                        <img src={newTeacherData.photo} alt="4x6 Preview" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 p-1 text-center bg-slate-100">
                          <Camera className="w-6 h-6 mb-1 text-slate-300" />
                          <span className="text-[9px] font-bold text-slate-400 leading-tight">គ្មានរូបថត</span>
                        </div>
                      )}
                      <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded-md bg-black/60 text-white text-[8px] font-bold tracking-wider">
                        4x6
                      </span>
                    </div>

                    <div className="flex-1 md:w-full text-left md:text-center space-y-2">
                      <div>
                        <h4 className="font-bold text-xs text-slate-900 font-khmer">
                          រូបថត 4×6
                        </h4>
                        <p className="text-[10px] text-slate-500 font-khmer mt-0.5">
                          កាត់តម្រឹមស្វ័យប្រវត្តិ
                        </p>
                      </div>
                      <div className="flex flex-wrap md:flex-col items-start md:items-stretch gap-1.5">
                        <label className="cursor-pointer inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0B3673] hover:bg-[#07244f] text-white text-[11px] font-bold transition shadow-xs">
                          <Camera className="w-3.5 h-3.5 text-amber-300" />
                          <span>{newTeacherData.photo ? 'ប្តូររូបថត' : 'ជ្រើសរូប 4×6'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              if (e.target.files?.[0]) {
                                processPhotoTo4x6(e.target.files[0], (dataUrl) => {
                                  setNewTeacherData(prev => ({ ...prev, photo: dataUrl }));
                                });
                                e.target.value = '';
                              }
                            }}
                          />
                        </label>
                        {newTeacherData.photo && (
                          <button
                            type="button"
                            onClick={() => setNewTeacherData(prev => ({ ...prev, photo: null }))}
                            className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-[11px] font-bold transition"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>លុបរូប</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: Horizontal 2-Column Fields Grid */}
                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3.5 content-start font-sans">
                    <div>
                      <label className="block text-slate-700 text-xs font-bold mb-1 font-khmer">
                        ឈ្មោះភាសាខ្មែរ / Khmer Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={newTeacherData.name}
                        onChange={(e) => setNewTeacherData({ ...newTeacherData, name: e.target.value })}
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#0B3673]/20 focus:border-[#0B3673] transition font-khmer"
                        placeholder="ឧ. អ៊ី សុទ្ធានី"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 text-xs font-bold mb-1 font-khmer">
                        ឈ្មោះភាសាអង់គ្លេស / English Name
                      </label>
                      <input
                        type="text"
                        value={newTeacherData.englishName}
                        onChange={(e) => setNewTeacherData({ ...newTeacherData, englishName: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#0B3673]/20 focus:border-[#0B3673] transition font-sans"
                        placeholder="e.g. Y SoTheany"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 text-xs font-bold mb-1 font-khmer">
                        គណនី / Username
                      </label>
                      <input
                        type="text"
                        value={newTeacherData.username}
                        onChange={(e) => setNewTeacherData({ ...newTeacherData, username: e.target.value })}
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B3673]/20 focus:border-[#0B3673] transition"
                        placeholder="ឧ. ysotheany"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 text-xs font-bold mb-1 font-khmer">
                        លេខសម្ងាត់ / Password
                      </label>
                      <input
                        type="text"
                        value={newTeacherData.password}
                        onChange={(e) => setNewTeacherData({ ...newTeacherData, password: e.target.value })}
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B3673]/20 focus:border-[#0B3673] transition"
                        minLength={8}
                        autoComplete="off"
                        placeholder="យ៉ាងតិច ៨ តួ"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 text-xs font-bold mb-1 font-khmer">
                        តួនាទី / Class Role
                      </label>
                      <select
                        value={newTeacherData.classRole}
                        onChange={(e) => setNewTeacherData({ ...newTeacherData, classRole: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B3673]/20 focus:border-[#0B3673] transition font-khmer bg-white"
                      >
                        {isDeveloper && (
                          <>
                            <option value="នាយកសាលា">នាយកសាលា (Director)</option>
                            <option value="នាយក/នាយិកាសាលា">នាយក/នាយិកាសាលា (Director)</option>
                          </>
                        )}
                        <option value="អនុប្រធានសាលា">អនុប្រធានសាលា (Vice Director)</option>
                        <option value="គណនេយ្យករ / បេឡាធិការសាលា">គណនេយ្យករ / បេឡាធិការសាលា (Cashier)</option>
                        <option value="រដ្ឋបាលសាលា">រដ្ឋបាលសាលា (Admin)</option>
                        <option value="គ្រូបន្ទុកថ្នាក់">គ្រូបន្ទុកថ្នាក់</option>
                        <option value="គ្រូភាសាខ្មែរ">គ្រូភាសាខ្មែរ</option>
                        <option value="គ្រូភាសាអង់គ្លេស">គ្រូភាសាអង់គ្លេស</option>
                        <option value="គ្រូភាសាចិន">គ្រូភាសាចិន</option>
                        <option value="គ្រូបច្ចេកវិទ្យា">គ្រូបច្ចេកវិទ្យា (EdTech)</option>
                        <option value="គ្រូជំនួយការ">គ្រូជំនួយការ</option>
                      </select>
                      {newTeacherData.classRole === 'គណនេយ្យករ / បេឡាធិការសាលា' && (
                        <p className="text-[10.5px] text-emerald-700 font-semibold mt-1 font-khmer">
                          ✓ ឈ្មោះនេះនឹងបង្ហាញលើបង្កាន់ដៃបង់ប្រាក់ (Cashier / Receiver)
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-slate-700 text-xs font-bold mb-1 font-khmer">
                        វេនបង្រៀន / Teaching Shift
                      </label>
                      <select
                        value={newTeacherData.shiftType || 'full'}
                        onChange={(e) => setNewTeacherData({ ...newTeacherData, shiftType: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B3673]/20 focus:border-[#0B3673] transition font-khmer bg-white"
                      >
                        {TEACHER_SHIFT_TYPES.map(st => (
                          <option key={st.id} value={st.id}>
                            {st.label} ({st.hours})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sticky Footer — Always Visible! */}
              <div className="px-5 sm:px-6 py-3.5 border-t border-slate-200 bg-slate-50/90 flex items-center justify-end gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs sm:text-sm transition font-khmer"
                >
                  បោះបង់ (Cancel)
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-[#05b874] hover:bg-[#049d63] text-white font-bold text-xs sm:text-sm transition shadow-md font-khmer"
                >
                  បញ្ចូលគ្រូថ្មី (Save)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 7B. DIRECTOR-ONLY: CHANGE TEACHER USERNAME & PASSWORD MODAL               */}
      {/* ========================================================================= */}
      {pwEditTeacher && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="fixed inset-0" onClick={() => setPwEditTeacher(null)} />
          <div className="relative bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl z-10 animate-in zoom-in-95 duration-150">
            <div className="text-left pb-3 mb-4 border-b border-slate-200">
              <h3 className="text-lg sm:text-xl font-bold text-[#0B3673]">
                🔑 ប្តូរគណនី & លេខសម្ងាត់គ្រូ
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                {pwEditTeacher.name}
                {pwEditTeacher.englishName ? <span className="font-sans text-slate-400"> ({pwEditTeacher.englishName})</span> : null}
              </p>
            </div>
            <form onSubmit={handleSavePasswordOnly} className="space-y-4">
              <div>
                <label className="block text-xs sm:text-sm font-bold text-slate-700 mb-1.5">
                  ឈ្មោះអ្នកប្រើប្រាស់ / Username
                </label>
                <input
                  type="text"
                  required
                  value={pwEditUsername}
                  onChange={e => setPwEditUsername(e.target.value)}
                  placeholder="ឧ. ysotheany_rsr123"
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 font-sans text-sm sm:text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B3673]/25 focus:border-[#0B3673]"
                />
              </div>
              <div>
                <label className="block text-xs sm:text-sm font-bold text-slate-700 mb-1.5">
                  លេខសម្ងាត់ថ្មី / New Password
                </label>
                <input
                  type="text"
                  required
                  value={pwEditValue}
                  onChange={e => setPwEditValue(e.target.value)}
                  minLength={8}
                        autoComplete="off"
                        placeholder="យ៉ាងតិច ៨ តួ"
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 font-mono text-sm sm:text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B3673]/25 focus:border-[#0B3673]"
                />
              </div>
              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setPwEditTeacher(null)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 px-4 rounded-xl text-xs sm:text-sm transition"
                >
                  បោះបង់
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-[#05b874] hover:bg-[#049d63] text-white font-bold py-2.5 px-4 rounded-xl text-xs sm:text-sm transition shadow-sm"
                >
                  រក្សាទុក
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 8. DELETE CONFIRMATION MODAL                                              */}
      {/* ========================================================================= */}
      {teacherToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="fixed inset-0" onClick={() => setTeacherToDelete(null)} />
          <div className="relative bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl z-10 animate-in zoom-in-95 duration-150 text-center">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-3">
              <AlertCircle className="w-6 h-6" />
            </div>

            <h3 className="text-lg font-bold text-slate-900 mb-1">
              តើអ្នកពិតជាចង់លុបឬ?
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              ទិន្នន័យលោកគ្រូ/អ្នកគ្រូ <strong className="text-slate-900">«{teacherToDelete.name}»</strong> នឹងត្រូវបានលុបចេញពីបញ្ជីគ្រូបង្រៀន។
            </p>

            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setTeacherToDelete(null)}
                className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 px-4 rounded-xl text-xs transition"
              >
                ទេ (បោះបង់)
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs transition shadow-sm"
              >
                យល់ព្រមលុប
              </button>
            </div>
          </div>
        </div>
      )}

      {qrTarget && (
        <StaffQrModal
          key={qrTarget.teacher.id}
          teacher={qrTarget.teacher}
          auto={qrTarget.auto}
          onClose={() => setQrTarget(null)}
        />
      )}
    </div>
  );
}