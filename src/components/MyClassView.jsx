import React, { useState, useEffect } from 'react';
import { 
  ArrowLeft, 
  Users, 
  UserPlus, 
  Calendar, 
  Clock, 
  CheckCircle2, 
  Search, 
  Printer, 
  FileSpreadsheet, 
  Sparkles, 
  BookOpen, 
  GraduationCap, 
  School, 
  AlertCircle, 
  Edit3, 
  Layers,
  CalendarCheck,
  ChevronRight,
  ShieldCheck,
  Award,
  Trash2,
  LayoutGrid,
  Check,
  ChevronDown,
  Lock,
  Unlock,
  X,
  Plus
} from 'lucide-react';
import { 
  getAllClasses,
  saveStoredKhmerClasses, 
  saveStoredForeignClasses,
  saveStoredComputerClasses,
  getStoredTeachers, 
  saveStoredTeachers,
  isUserDirector,
  isClassAssignedToTeacher,
  toKhmerNum 
} from '../data/schoolData';

export default function MyClassView({ onBack, user }) {
  const [classes, setClasses] = useState(() => getAllClasses());
  const [teachers, setTeachers] = useState(() => getStoredTeachers());
  const [searchQuery, setSearchQuery] = useState('');
  const [searchStudent, setSearchStudent] = useState('');
  const [activeTab, setActiveTab] = useState('roster'); // 'roster' | 'schedule' | 'seating'
  const [curriculumFilter, setCurriculumFilter] = useState('all'); // for Director: 'all' | 'khmer' | 'foreign' | 'computer'

  const isDirector = isUserDirector(user);

  // Both Director and Teacher start in 'grid' view mode (matches Image 1)
  // Clicking any card opens 'detail' mode (classroom workspace)
  const [viewMode, setViewMode] = useState('grid');

  // Student form state matching official RSR template (Name in khmer, Name in English, Sex, Date of Birth, Date of Enrollment, Other)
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
  const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [editStudentData, setEditStudentData] = useState({
    name: '',
    englishName: '',
    gender: 'ប្រុស',
    dob: '',
    enrollmentDate: '',
    other: ''
  });
  const [toastMessage, setToastMessage] = useState(null);

  // Modals for editing classes directly from MyClassView grid
  const [editingClass, setEditingClass] = useState(null);
  const [editFormData, setEditFormData] = useState({
    name: '',
    subName: '',
    code: '',
    capacity: 30,
    teacher: 'គ្មានគ្រូបង្រៀន',
    room: 'បន្ទប់ A-01',
    shift: 'ព្រឹក',
    status: 'active'
  });
  const [classToDelete, setClassToDelete] = useState(null);

  // Sync real-time updates from storage
  useEffect(() => {
    const handleSync = () => {
      setClasses(getAllClasses());
      setTeachers(getStoredTeachers());
    };
    window.addEventListener('rsr_khmer_classes_updated', handleSync);
    window.addEventListener('rsr_foreign_classes_updated', handleSync);
    window.addEventListener('rsr_computer_classes_updated', handleSync);
    window.addEventListener('rsr_teachers_updated', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('rsr_khmer_classes_updated', handleSync);
      window.removeEventListener('rsr_foreign_classes_updated', handleSync);
      window.removeEventListener('rsr_computer_classes_updated', handleSync);
      window.removeEventListener('rsr_teachers_updated', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  const triggerToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // All registered staff from 'គណនីគ្រូបង្រៀន' (including Director រិន សារ៉ន who also teaches classes)
  const registeredTeachers = teachers;

  // STRICT ACCESS CONTROL:
  // For Teacher: ONLY classes assigned to this specific teacher
  // For Director: ALL classes across the entire school
  const myAssignedClasses = classes.filter(c => isClassAssignedToTeacher(c, user));

  const availableClasses = isDirector ? classes : myAssignedClasses;

  // Active selected class ID
  const [selectedClassId, setSelectedClassId] = useState(() => {
    if (!isDirector) {
      return myAssignedClasses[0]?.id || null;
    }
    const firstAssigned = getAllClasses().find(c => c.teacher && c.teacher !== 'គ្មានគ្រូបង្រៀន');
    return firstAssigned ? firstAssigned.id : (getAllClasses()[0]?.id || null);
  });

  // Ensure selectedClassId stays valid within availableClasses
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

  // Classes to show in Grid View
  const baseClassesForGrid = isDirector ? classes : myAssignedClasses;
  const filteredGridClasses = baseClassesForGrid.filter(c => {
    const matchesCurriculum = 
      !isDirector ||
      curriculumFilter === 'all' ||
      (curriculumFilter === 'khmer' && !c.id.startsWith('fc-') && !c.id.startsWith('cc-')) ||
      (curriculumFilter === 'foreign' && c.id.startsWith('fc-')) ||
      (curriculumFilter === 'computer' && c.id.startsWith('cc-'));

    const matchesSearch = 
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.subName && c.subName.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (c.teacher && c.teacher.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesCurriculum && matchesSearch;
  });

  // Helper to persist class updates to the proper storage bucket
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

  // Toggle active/locked status
  const toggleLockStatus = (cls) => {
    const updated = classes.map(c => {
      if (c.id === cls.id) {
        const nextStatus = c.status === 'locked' ? 'active' : 'locked';
        return { ...c, status: nextStatus };
      }
      return c;
    });
    persistClassUpdate(updated, cls.id);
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
      capacity: cls.capacity,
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
          capacity: Math.max(1, Number(editFormData.capacity) || 30),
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

    persistClassUpdate(updated, editingClass.id);
    setEditingClass(null);
    triggerToast(selectedTeacher 
      ? `បានចាត់តាំងលោកគ្រូ/អ្នកគ្រូ «${selectedTeacher.name}» ឱ្យកាន់ «${editFormData.name}» រួចរាល់!` 
      : `បានកែប្រែព័ត៌មាន «${editFormData.name}» ដោយជោគជ័យ!`);
  };

  // Confirm delete class
  const confirmDeleteClass = () => {
    if (!classToDelete) return;
    const targetId = classToDelete.id;
    const updated = classes.filter(c => c.id !== targetId);
    persistClassUpdate(updated, targetId);
    triggerToast(`បានលុបថ្នាក់ «${classToDelete.name}» ចេញពីប្រព័ន្ធ`);
    setClassToDelete(null);
    if (editingClass?.id === targetId) {
      setEditingClass(null);
    }
    if (selectedClassId === targetId) {
      setSelectedClassId(updated[0]?.id || null);
    }
  };

  // Handle Add Student to this class matching official RSR template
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
    setIsAddStudentOpen(false);
    triggerToast(`បានបញ្ចូលសិស្ស «${newStudentEntry.name}» ទៅក្នុង ${currentClass.name}!`);
  };

  // Handle Open Edit Student Modal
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

  // Handle Delete Student from class
  const handleDeleteStudent = (studentId, studentName) => {
    if (!currentClass) return;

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

  // Filter students in current class
  const studentsList = currentClass?.studentsList || [];
  const filteredStudents = studentsList.filter(st => 
    (st.name && st.name.toLowerCase().includes(searchStudent.toLowerCase())) ||
    (st.englishName && st.englishName.toLowerCase().includes(searchStudent.toLowerCase())) ||
    (st.gender && st.gender.toLowerCase().includes(searchStudent.toLowerCase())) ||
    (st.other && st.other.toLowerCase().includes(searchStudent.toLowerCase()))
  );

  // Counts for Director curriculum filters
  const khmerCount = classes.filter(c => !c.id.startsWith('fc-') && !c.id.startsWith('cc-')).length;
  const foreignCount = classes.filter(c => c.id.startsWith('fc-')).length;
  const computerCount = classes.filter(c => c.id.startsWith('cc-')).length;

  return (
    <div className="space-y-3 sm:space-y-6 animate-in fade-in duration-200 font-khmer pb-12">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-[#0B3673] text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 animate-in slide-in-from-top-4 duration-200 border border-blue-400/40 text-xs sm:text-sm">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* CASE 1: CARDS GRID OVERVIEW (EXACTLY MATCHING IMAGE 1)                     */}
      {/* Active for BOTH Director (all classes) and Teacher (their assigned classes) */}
      {/* ========================================================================= */}
      {viewMode === 'grid' ? (
        !isDirector && myAssignedClasses.length === 0 ? (
          /* IF TEACHER HAS NO CLASS ASSIGNED YET */
          <div className="bg-white rounded-3xl p-6 sm:p-12 text-center border border-slate-200/90 shadow-sm space-y-3.5 max-w-xl mx-auto my-6">
            <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-200 shadow-inner">
              <School className="w-8 h-8 stroke-[1.8]" />
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              <span>រង់ចាំការចាត់តាំងថ្នាក់ពីនាយកសាលា</span>
            </div>

            <h3 className="font-extrabold text-base sm:text-xl text-slate-900">
              មិនទាន់មានថ្នាក់បន្ទុកនៅឡើយទេ
            </h3>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-left text-xs text-slate-600 leading-relaxed space-y-2">
              <p>
                សូមគោរពជម្រាបជូនលោកគ្រូ/អ្នកគ្រូ <strong className="text-[#0B3673]">{user?.name}</strong> ៖
              </p>
              <p>
                គណនីរបស់លោកគ្រូ/អ្នកគ្រូ <strong>មិនទាន់ទទួលបានការចាត់តាំងឱ្យកាន់បន្ទុកថ្នាក់ណាមួយ</strong> ពីគណៈគ្រប់គ្រងសាលានៅឡើយទេ។ មុខងារ «ថ្នាក់ខ្ញុំ» នឹងបង្ហាញតែថ្នាក់ដែលខ្លួនទទួលបន្ទុកបង្រៀនជាក់ស្តែងប៉ុណ្ណោះ។
              </p>
              <p className="font-semibold text-slate-800">
                👉 នៅពេលលោកនាយកសាលាធ្វើការជ្រើសរើសចាត់តាំងលោកគ្រូ/អ្នកគ្រូក្នុងមុខងារ <strong>«ថ្នាក់ភាសាខ្មែរ»</strong> <strong>«ថ្នាក់ភាសាបរទេស»</strong> ឬ <strong>«ថ្នាក់កុំព្យូទ័រ»</strong> នោះព័ត៌មានថ្នាក់បន្ទុក បញ្ជីសិស្ស និងកាលវិភាគ នឹងលោតមកបង្ហាញនៅក្នុងទំព័រនេះដោយស្វ័យប្រវត្តិ។
              </p>
            </div>

            <button
              onClick={onBack}
              className="px-6 py-2.5 bg-[#0B3673] hover:bg-[#07244f] text-white rounded-xl text-xs sm:text-sm font-bold transition shadow-xs"
            >
              ត្រឡប់ទៅផ្ទាំងដើមវិញ
            </button>
          </div>
        ) : (
          <div className="space-y-3.5 sm:space-y-5 animate-in fade-in duration-200">
            {/* Top Command & Navigation Bar */}
            <div className="bg-white/95 backdrop-blur-md rounded-2xl sm:rounded-3xl p-3 sm:p-5 border border-slate-200/90 shadow-[0_4px_20px_-4px_rgba(11,54,115,0.06)] flex flex-col gap-2.5 sm:gap-3.5">
              {/* Row 1: Back Button & Right Badges */}
              <div className="flex items-center justify-between gap-2">
                <button
                  onClick={onBack}
                  className="group flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-1.5 sm:py-2.5 bg-slate-50 hover:bg-blue-50 active:scale-95 text-[#0B3673] border border-slate-200/90 hover:border-blue-300 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-bold shadow-2xs transition-all duration-200 shrink-0"
                  title="ត្រឡប់ក្រោយ"
                >
                  <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 group-hover:-translate-x-0.5 transition-transform" />
                  <span>ថយក្រោយ</span>
                </button>

                <div className="flex items-center gap-2">
                  {isDirector ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#0B3673] text-xs font-bold shadow-2xs">
                      <span>👑 គណនីនាយកសាលា</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold shadow-2xs">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      <span>បន្ទុកផ្ទាល់៖ {user?.name || 'លោកគ្រូ/អ្នកគ្រូ'}</span>
                    </span>
                  )}
                  <button
                    onClick={() => window.print()}
                    className="flex items-center gap-1.5 px-3 py-1.5 sm:py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition shadow-2xs shrink-0"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">បោះពុម្ព</span>
                  </button>
                </div>
              </div>

              {/* Row 2: Title and Subtitle */}
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-gradient-to-tr from-purple-700 via-indigo-600 to-violet-500 flex items-center justify-center text-white shadow-md shadow-purple-500/20 shrink-0">
                  <Users className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.2]" />
                </div>
                <div className="min-w-0">
                  <h1 className="text-sm sm:text-lg lg:text-xl font-black text-slate-900 tracking-tight flex items-center gap-2 truncate">
                    <span>{isDirector ? 'ថ្នាក់ខ្ញុំ • គ្រប់គ្រងថ្នាក់រៀនទាំងអស់' : 'ថ្នាក់ខ្ញុំ • ថ្នាក់ទទួលបន្ទុក'}</span>
                    <span className="text-[10px] sm:text-xs font-semibold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200/80 hidden sm:inline-block">
                      សរុប {toKhmerNum(baseClassesForGrid.length)} ថ្នាក់
                    </span>
                  </h1>
                  <p className="text-[10px] sm:text-xs text-slate-500 font-medium truncate">
                    {isDirector 
                      ? 'ពិនិត្យមើល និងចាត់ចែងគ្រប់ថ្នាក់រៀនទាំងអស់ក្នុងសាលា អ.អេស.អ' 
                      : `លោកគ្រូ/អ្នកគ្រូទទួលបន្ទុកបង្រៀនសរុប ${toKhmerNum(baseClassesForGrid.length)} ថ្នាក់ (ជ្រើសរើសថ្នាក់ដើម្បីពិនិត្យបញ្ជីសិស្ស)`}
                  </p>
                </div>
              </div>

              {/* Row 3: Curriculum Filter Tabs (for Director) or Search Bar */}
              <div className="pt-2 border-t border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-2.5">
                {isDirector ? (
                  /* Filter Tabs for Director */
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
                    <button
                      onClick={() => setCurriculumFilter('all')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 ${
                        curriculumFilter === 'all'
                          ? 'bg-[#0B3673] text-white shadow-2xs'
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200'
                      }`}
                    >
                      ថ្នាក់ទាំងអស់ ({toKhmerNum(classes.length)})
                    </button>
                    <button
                      onClick={() => setCurriculumFilter('khmer')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 ${
                        curriculumFilter === 'khmer'
                          ? 'bg-[#0B3673] text-white shadow-2xs'
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200'
                      }`}
                    >
                      ភាសាខ្មែរ ({toKhmerNum(khmerCount)})
                    </button>
                    <button
                      onClick={() => setCurriculumFilter('foreign')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 ${
                        curriculumFilter === 'foreign'
                          ? 'bg-[#0B3673] text-white shadow-2xs'
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200'
                      }`}
                    >
                      ភាសាបរទេស ({toKhmerNum(foreignCount)})
                    </button>
                    <button
                      onClick={() => setCurriculumFilter('computer')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 ${
                        curriculumFilter === 'computer'
                          ? 'bg-[#0B3673] text-white shadow-2xs'
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200'
                      }`}
                    >
                      កុំព្យូទ័រ ({toKhmerNum(computerCount)})
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-700">
                      ថ្នាក់ដែលបានចាត់តាំងជូនលោកគ្រូ/អ្នកគ្រូ ({toKhmerNum(myAssignedClasses.length)} ថ្នាក់)
                    </span>
                  </div>
                )}

                {/* Search Bar */}
                <div className="relative w-full md:w-64">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Search className="w-3.5 h-3.5" />
                  </div>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ស្វែងរកថ្នាក់តាមឈ្មោះ..."
                    className="w-full pl-8 pr-8 py-1.5 bg-slate-50 hover:bg-white focus:bg-white border border-slate-200/90 focus:border-[#0B3673] rounded-xl text-xs placeholder-slate-400 text-slate-800 focus:outline-none transition shadow-2xs"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* CLASS CARDS GRID: EXACTLY MATCHING IMAGE 1 (2 Columns on Mobile, 3 on Desktop) */}
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4 lg:gap-5">
              {filteredGridClasses.map((cls) => {
                const capacity = Number(cls.capacity) || 30;
                const current = Number(cls.currentStudents) || 0;
                const percentage = Math.min(100, Math.round((current / capacity) * 100));
                const hasStudents = current > 0;
                const isLocked = cls.status === 'locked';
                const hasTeacher = cls.teacher && cls.teacher !== 'គ្មានគ្រូបង្រៀន';

                return (
                  <div
                    key={cls.id}
                    className={`group relative bg-white rounded-2xl sm:rounded-3xl p-3 sm:p-5 border transition-all duration-300 flex flex-col justify-between shadow-[0_2px_12px_-3px_rgba(0,0,0,0.04)] hover:shadow-[0_12px_28px_-6px_rgba(11,54,115,0.14)] ${
                      isLocked 
                        ? 'border-slate-200/60 bg-slate-50/50 opacity-80' 
                        : 'border-slate-200/90 hover:border-blue-300'
                    }`}
                  >
                    {/* TOP ROW: Class Name, SubName & Ratio Badge (Like Image 1) */}
                    <div>
                      <div className="flex items-start justify-between gap-1 mb-1.5 sm:mb-2.5">
                        <div className="min-w-0 flex-1">
                          <h3 className="text-xs sm:text-base lg:text-lg font-black text-slate-900 leading-tight group-hover:text-[#0B3673] transition-colors truncate">
                            {cls.name}
                          </h3>
                          <p className="text-[9px] sm:text-xs text-slate-400 font-sans truncate mt-0.5">
                            {cls.subName || cls.code}
                          </p>
                        </div>

                        {/* Student Count Ratio Badge (Pink pill like Image 1) */}
                        <span className={`px-2 sm:px-2.5 py-0.5 rounded-full text-[9px] sm:text-xs font-bold shrink-0 border shadow-2xs ${
                          hasStudents
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                            : 'bg-rose-50 text-rose-600 border-rose-200/80'
                        }`}>
                          {toKhmerNum(current)}/{toKhmerNum(capacity)}
                        </span>
                      </div>

                      {/* MIDDLE: Progress Bar & Percentage indicator (Like Image 1) */}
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

                    {/* BOTTOM ROW: Teacher Tag & 3 Action Buttons (Users, Edit, Lock - Like Image 1) */}
                    <div className="pt-2 sm:pt-3 border-t border-slate-100 space-y-2">
                      {/* Teacher pill */}
                      <div 
                        className={`px-2 py-0.5 sm:py-1 rounded-xl text-[9px] sm:text-xs font-semibold border truncate max-w-full text-center ${
                          hasTeacher
                            ? 'bg-blue-50/80 border-blue-200 text-[#0B3673]'
                            : 'bg-slate-50 border-dashed border-slate-200 text-slate-400'
                        }`}
                        title={hasTeacher ? `គ្រូបង្រៀន៖ ${cls.teacher}` : 'មិនទាន់មានគ្រូបង្រៀន'}
                      >
                        <span className="truncate">
                          {hasTeacher ? cls.teacher : 'គ្មានគ្រូបង្រៀន'}
                        </span>
                      </div>

                      {/* The Action Buttons: For Director shows all 3 buttons; for Teacher shows Classroom button */}
                      <div className="flex items-center justify-between gap-1 sm:gap-2">
                        {/* Button 1: Green Button (Users / Classroom Details) */}
                        <button
                          onClick={() => {
                            setSelectedClassId(cls.id);
                            setViewMode('detail');
                          }}
                          className={`${isDirector ? 'flex-1' : 'w-full'} flex items-center justify-center p-2 sm:p-2.5 rounded-xl bg-[#ecfdf5] hover:bg-emerald-100 text-[#059669] transition shadow-2xs active:scale-95 font-bold text-xs gap-1.5`}
                          title="ចូលពិនិត្យថ្នាក់ និងបញ្ជីសិស្ស"
                        >
                          <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.2]" />
                          {!isDirector && <span>ចូលបន្ទប់រៀន & បញ្ជីសិស្ស</span>}
                        </button>

                        {/* Button 2 & 3: Only visible for Director (Edit & Lock/Unlock) */}
                        {isDirector && (
                          <>
                            {/* Button 2: Light Cyan Button (Edit) */}
                            <button
                              onClick={() => handleOpenEdit(cls)}
                              className="flex-1 flex items-center justify-center p-2 sm:p-2.5 rounded-xl bg-[#ecfeff] hover:bg-cyan-100 text-[#0891b2] transition shadow-2xs active:scale-95"
                              title="កែប្រែព័ត៌មានថ្នាក់"
                            >
                              <Edit3 className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.2]" />
                            </button>

                            {/* Button 3: Light Red Button (Lock/Unlock) */}
                            <button
                              onClick={() => toggleLockStatus(cls)}
                              className={`flex-1 flex items-center justify-center p-2 sm:p-2.5 rounded-xl active:scale-95 transition shadow-2xs ${
                                isLocked 
                                  ? 'bg-amber-50 hover:bg-amber-100 text-amber-700' 
                                  : 'bg-[#fff1f2] hover:bg-rose-100 text-[#e11d48]'
                              }`}
                              title={isLocked ? 'បើកដំណើរការថ្នាក់' : 'ផ្អាកថ្នាក់ជាបណ្ដោះអាសន្ន'}
                            >
                              {isLocked ? (
                                <Unlock className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.2]" />
                              ) : (
                                <Lock className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.2]" />
                              )}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {filteredGridClasses.length === 0 && (
              <div className="py-12 text-center text-slate-400 bg-white rounded-3xl border border-slate-200 shadow-xs">
                <BookOpen className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                <p className="text-sm font-semibold">មិនមានថ្នាក់រៀនត្រូវនឹងលក្ខខណ្ឌស្វែងរកឡើយ</p>
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setCurriculumFilter('all');
                  }}
                  className="mt-2 text-xs text-[#0B3673] hover:underline font-bold"
                >
                  សម្អាតការស្វែងរក
                </button>
              </div>
            )}
          </div>
        )
      ) : (
        /* ========================================================================= */
        /* CASE 2: SINGLE CLASSROOM WORKSPACE VIEW (WHEN CLICKED FROM THE GRID)      */
        /* ========================================================================= */
        <div>
          {/* 1. TOP COMMAND & NAVIGATION BAR */}
          <div className="bg-white/95 backdrop-blur-md rounded-2xl sm:rounded-3xl p-3 sm:p-5 border border-slate-200/90 shadow-[0_4px_20px_-4px_rgba(11,54,115,0.06)] flex flex-col gap-2.5 sm:gap-3.5">
            {/* Row 1: Back Button & Actions */}
            <div className="flex items-center justify-between gap-2">
              <button
                onClick={() => setViewMode('grid')}
                className="group flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-1.5 sm:py-2.5 bg-slate-50 hover:bg-blue-50 active:scale-95 text-[#0B3673] border border-slate-200/90 hover:border-blue-300 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-bold shadow-2xs transition-all duration-200 shrink-0"
                title={isDirector ? "ថយទៅថ្នាក់ទាំងអស់" : "ថយទៅថ្នាក់របស់ខ្ញុំ"}
              >
                <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 group-hover:-translate-x-0.5 transition-transform" />
                <span>{isDirector ? "ថ្នាក់ទាំងអស់" : "ថ្នាក់របស់ខ្ញុំ"}</span>
              </button>

              <div className="flex items-center gap-2">
                {isDirector ? (
                  <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#0B3673] text-xs font-bold">
                    <span>👑 សិទ្ធិនាយកសាលា</span>
                  </span>
                ) : (
                  <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span>បន្ទុកផ្ទាល់របស់លោកគ្រូ/អ្នកគ្រូ</span>
                  </span>
                )}

                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-1.5 px-3 py-1.5 sm:py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition shadow-2xs shrink-0"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">បោះពុម្ព</span>
                </button>
              </div>
            </div>

            {/* Row 2: Title, Homeroom Info & Quick Switcher */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 sm:pt-0 border-t sm:border-t-0 border-slate-100">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-gradient-to-tr from-purple-700 via-indigo-600 to-violet-500 text-white shadow-xs font-bold text-xs sm:text-sm shrink-0">
                  <Users className="w-4 h-4 stroke-[2.2]" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-xs sm:text-lg lg:text-xl font-extrabold text-slate-900 tracking-tight truncate">
                    {currentClass ? `ថ្នាក់ខ្ញុំ • ${currentClass.name}` : 'ថ្នាក់ខ្ញុំ (My Classroom & Roster)'}
                  </h2>
                  <p className="text-[10px] sm:text-xs text-slate-500 font-medium truncate">
                    {currentClass 
                      ? `${currentClass.subName || currentClass.code} | ${currentClass.room || 'បន្ទប់ A-01'} | វេន ${currentClass.shift || 'ព្រឹក'}`
                      : 'ផ្ទាំងគ្រប់គ្រងថ្នាក់បន្ទុក'}
                  </p>
                </div>
              </div>

              {/* Class Switcher */}
              {isDirector ? (
                /* Director Quick Class Dropdown (Clean, minimal, no messy horizontal scrollbar) */
                <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200/90 rounded-xl px-2.5 py-1 text-xs">
                  <span className="text-slate-500 font-medium text-[11px] whitespace-nowrap">ប្តូរថ្នាក់៖</span>
                  <select
                    value={selectedClassId || ''}
                    onChange={(e) => setSelectedClassId(e.target.value)}
                    className="bg-transparent font-bold text-[#0B3673] focus:outline-none cursor-pointer text-xs max-w-[180px] sm:max-w-[240px] truncate"
                  >
                    {classes.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.teacher && c.teacher !== 'គ្មានគ្រូបង្រៀន' ? `(គ្រូ ${c.teacher})` : '(គ្មានគ្រូ)'}
                      </option>
                    ))}
                  </select>
                </div>
              ) : myAssignedClasses.length > 1 ? (
                /* Teacher with multiple classes: Clean dropdown */
                <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200/90 rounded-xl px-2.5 py-1 text-xs">
                  <span className="text-slate-500 font-medium text-[11px] whitespace-nowrap">ប្តូរថ្នាក់៖</span>
                  <select
                    value={selectedClassId || ''}
                    onChange={(e) => setSelectedClassId(e.target.value)}
                    className="bg-transparent font-bold text-[#0B3673] focus:outline-none cursor-pointer text-xs truncate"
                  >
                    {myAssignedClasses.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.subName || c.room})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                /* Teacher with 1 class: Homeroom teacher badge */
                <span className="px-2.5 py-1 rounded-xl bg-purple-50 text-purple-700 border border-purple-200 text-xs font-bold shrink-0 self-start sm:self-auto">
                  គ្រូបន្ទុក៖ {user?.name || currentClass?.teacher || 'គ្រូបង្រៀន'}
                </span>
              )}
            </div>
          </div>

          {/* 3. ACTIVE CLASS DETAILS */}
          <div className="space-y-3 sm:space-y-6 mt-3 sm:mt-6">
            {/* Top 4 KPI Metric Cards (1 Row 2 Cards on Mobile) */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
              {/* Card 1: Students Count */}
              <div className="bg-white rounded-2xl sm:rounded-3xl p-3 sm:p-4 border border-slate-200/90 shadow-2xs">
                <div className="flex items-center justify-between text-slate-400 mb-1.5 sm:mb-2">
                  <span className="text-[10px] sm:text-[11px] font-bold text-slate-500">សិស្សក្នុងថ្នាក់</span>
                  <span className="p-1 rounded-lg bg-emerald-50 text-emerald-700">
                    <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </span>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-xl sm:text-3xl font-black text-slate-900">
                    {toKhmerNum(currentClass?.currentStudents || 0)}
                  </span>
                  <span className="text-[10px] sm:text-xs font-bold text-slate-400">
                    /{toKhmerNum(currentClass?.capacity || 30)} នាក់
                  </span>
                </div>
                <div className="mt-1.5 text-[9px] sm:text-[10px] text-emerald-700 font-semibold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span>ចំណុះកៅអី {toKhmerNum(currentClass?.capacity || 30)} នាក់</span>
                </div>
              </div>

              {/* Card 2: Homeroom Teacher */}
              <div className="bg-white rounded-2xl sm:rounded-3xl p-3 sm:p-4 border border-slate-200/90 shadow-2xs">
                <div className="flex items-center justify-between text-slate-400 mb-1.5 sm:mb-2">
                  <span className="text-[10px] sm:text-[11px] font-bold text-slate-500">គ្រូបន្ទុកថ្នាក់</span>
                  <span className="p-1 rounded-lg bg-blue-50 text-blue-700">
                    <GraduationCap className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {(() => {
                    const assignedTeacher = teachers.find(t => 
                      t.name === currentClass?.teacher || 
                      t.id === currentClass?.teacherId || 
                      t.username === currentClass?.teacherUsername
                    );
                    return assignedTeacher?.photo ? (
                      <img 
                        src={assignedTeacher.photo} 
                        alt={assignedTeacher.name} 
                        className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl object-cover border border-blue-200 shrink-0 shadow-2xs" 
                      />
                    ) : null;
                  })()}
                  <div className="font-extrabold text-xs sm:text-base text-slate-900 truncate">
                    {currentClass?.teacher || 'គ្មានគ្រូបង្រៀន'}
                  </div>
                </div>
                <div className="mt-1.5 text-[9px] sm:text-[10px] text-blue-700 font-semibold truncate">
                  {isDirector ? (
                    currentClass?.teacher && currentClass.teacher !== 'គ្មានគ្រូបង្រៀន'
                      ? '★ បានចាត់តាំងគ្រូរួចរាល់'
                      : '⚠ មិនទាន់មានគ្រូបន្ទុក'
                  ) : (
                    currentClass?.teacher === user?.name 
                      ? '★ បន្ទុកផ្ទាល់របស់លោកអ្នក' 
                      : 'ចាត់តាំងដោយនាយកសាលា'
                  )}
                </div>
              </div>

              {/* Card 3: Room & Shift */}
              <div className="bg-white rounded-2xl sm:rounded-3xl p-3 sm:p-4 border border-slate-200/90 shadow-2xs">
                <div className="flex items-center justify-between text-slate-400 mb-1.5 sm:mb-2">
                  <span className="text-[10px] sm:text-[11px] font-bold text-slate-500">បន្ទប់ & វេនសិក្សា</span>
                  <span className="p-1 rounded-lg bg-purple-50 text-purple-700">
                    <School className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </span>
                </div>
                <div className="font-extrabold text-xs sm:text-base text-slate-900 truncate">
                  {currentClass?.room || 'បន្ទប់ A-01'}
                </div>
                <div className="mt-1.5 text-[9px] sm:text-[10px] text-purple-700 font-semibold truncate">
                  វេន {currentClass?.shift || 'ព្រឹក'} (7:00 - 11:00)
                </div>
              </div>

              {/* Card 4: Program */}
              <div className="bg-white rounded-2xl sm:rounded-3xl p-3 sm:p-4 border border-slate-200/90 shadow-2xs">
                <div className="flex items-center justify-between text-slate-400 mb-1.5 sm:mb-2">
                  <span className="text-[10px] sm:text-[11px] font-bold text-slate-500">កម្មវិធីសិក្សា</span>
                  <span className="p-1 rounded-lg bg-amber-50 text-amber-700">
                    <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </span>
                </div>
                <div className="font-extrabold text-xs sm:text-base text-slate-900 truncate">
                  {currentClass?.id?.startsWith('fc-') 
                    ? (currentClass?.language || 'ភាសាបរទេស') 
                    : currentClass?.id?.startsWith('cc-') 
                      ? (currentClass?.category || 'បច្ចេកវិទ្យា & IT') 
                      : 'ភាសាខ្មែរ ចំណេះទូទៅ'}
                </div>
                <div className="mt-1.5 text-[9px] sm:text-[10px] text-amber-700 font-semibold truncate">
                  {currentClass?.subName || currentClass?.code || 'កម្មវិធីសិក្សា'}
                </div>
              </div>
            </div>

            {/* Navigation Tabs (Roster / Schedule / Seating Plan) */}
            <div className="flex items-center gap-1.5 sm:gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
              <button
                onClick={() => setActiveTab('roster')}
                className={`flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-bold transition shrink-0 ${
                  activeTab === 'roster'
                    ? 'bg-[#0B3673] text-white shadow-xs'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>បញ្ជីឈ្មោះសិស្ស ({toKhmerNum(studentsList.length)})</span>
              </button>

              <button
                onClick={() => setActiveTab('schedule')}
                className={`flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-bold transition shrink-0 ${
                  activeTab === 'schedule'
                    ? 'bg-[#0B3673] text-white shadow-xs'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>កាលវិភាគបង្រៀន</span>
                <span className={`text-[9px] px-1.5 py-0.5 rounded-md font-bold transition ${
                  activeTab === 'schedule'
                    ? 'bg-white/20 text-white'
                    : 'bg-amber-100 text-amber-800 border border-amber-200'
                }`}>
                  ឆាប់ៗនេះ
                </span>
              </button>

              <button
                onClick={() => setActiveTab('seating')}
                className={`flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-bold transition shrink-0 ${
                  activeTab === 'seating'
                    ? 'bg-[#0B3673] text-white shadow-xs'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>ប្លង់អង្គុយសិស្ស</span>
                <span className={`text-[9px] px-1.5 py-0.5 rounded-md font-bold transition ${
                  activeTab === 'seating'
                    ? 'bg-white/20 text-white'
                    : 'bg-amber-100 text-amber-800 border border-amber-200'
                }`}>
                  ឆាប់ៗនេះ
                </span>
              </button>
            </div>

            {/* TAB 1: STUDENT ROSTER (បញ្ជីឈ្មោះសិស្ស) MATCHING OFFICIAL TEMPLATE */}
            {activeTab === 'roster' && (
              <div className="space-y-4">
                {/* Action Toolbar (Screen only, hidden on print) */}
                <div className="print-hide bg-white rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 border border-slate-200/90 shadow-2xs flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsAddStudentOpen(!isAddStudentOpen)}
                      className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition shadow-xs flex items-center gap-2 ${
                        isAddStudentOpen
                          ? 'bg-slate-200 text-slate-800 hover:bg-slate-300'
                          : 'bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white'
                      }`}
                    >
                      {isAddStudentOpen ? <X className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                      <span>{isAddStudentOpen ? 'បិទផ្ទាំងបញ្ចូល' : '+ បញ្ចូលសិស្សថ្មី'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-[#0B3673] hover:bg-[#082b5d] active:scale-95 text-white transition shadow-xs flex items-center gap-2"
                      title="បោះពុម្ពបញ្ជីឈ្មោះសិស្សជាក្រដាស A4"
                    >
                      <Printer className="w-4 h-4" />
                      <span>បោះពុម្ព (Print A4)</span>
                    </button>
                  </div>

                  {/* Search and Summary */}
                  <div className="flex items-center gap-3 ml-auto">
                    <div className="relative w-48 sm:w-64">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchStudent}
                        onChange={(e) => setSearchStudent(e.target.value)}
                        placeholder="ស្វែងរកតាមឈ្មោះ/ភេទ..."
                        className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-[#0B3673]"
                      />
                    </div>
                    <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 border border-blue-200 rounded-xl text-xs text-[#0B3673] font-bold">
                      <span>សរុប៖ <strong>{toKhmerNum(studentsList.length)}</strong> នាក់</span>
                      <span className="text-slate-300">|</span>
                      <span>ស្រី៖ <strong>{toKhmerNum(studentsList.filter(s => s.gender === 'ស្រី').length)}</strong></span>
                      <span className="text-slate-300">|</span>
                      <span>ប្រុស៖ <strong>{toKhmerNum(studentsList.filter(s => s.gender === 'ប្រុស').length)}</strong></span>
                    </div>
                  </div>
                </div>

                {/* Collapsible Form: Add Student with 6 template fields (Hidden on print) */}
                {isAddStudentOpen && (
                  <div className="print-hide bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border-2 border-emerald-500/40 shadow-md space-y-4 animate-in slide-in-from-top-3 duration-200">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                      <div className="flex items-center gap-2">
                        <span className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                          <UserPlus className="w-4 h-4" />
                        </span>
                        <div>
                          <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
                            បញ្ចូលសិស្សថ្មីទៅក្នុងថ្នាក់ {currentClass?.name}
                          </h3>
                          <p className="text-[11px] text-slate-500">បំពេញព័ត៌មានតាមទម្រង់ផ្លូវការរបស់សាលា អ.អេស.អ</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsAddStudentOpen(false)}
                        className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <form onSubmit={handleAddStudent} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                        {/* 1. Name in khmer */}
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            ១. ឈ្មោះជាភាសាខ្មែរ (Name in khmer) <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            value={newStudentKhmer}
                            onChange={(e) => setNewStudentKhmer(e.target.value)}
                            placeholder="ឧ. អ៊ី សុទ្ធានី"
                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#0B3673] focus:bg-white transition"
                          />
                        </div>

                        {/* 2. Name in English */}
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            ២. ឈ្មោះជាភាសាអង់គ្លេស (Name in English)
                          </label>
                          <input
                            type="text"
                            value={newStudentEnglish}
                            onChange={(e) => setNewStudentEnglish(e.target.value)}
                            placeholder="e.g. Y SOTHEANY"
                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#0B3673] focus:bg-white transition uppercase font-sans"
                          />
                        </div>

                        {/* 3. Sex */}
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            ៣. ភេទ (Sex) <span className="text-rose-500">*</span>
                          </label>
                          <select
                            value={newStudentSex}
                            onChange={(e) => setNewStudentSex(e.target.value)}
                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-bold text-slate-800 focus:outline-none focus:border-[#0B3673] focus:bg-white transition cursor-pointer"
                          >
                            <option value="ប្រុស">ប្រុស (Male)</option>
                            <option value="ស្រី">ស្រី (Female)</option>
                          </select>
                        </div>

                        {/* 4. Date of Birth */}
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            ៤. ថ្ងៃខែឆ្នាំកំណើត (Date of Birth)
                          </label>
                          <input
                            type="text"
                            value={newStudentDob}
                            onChange={(e) => setNewStudentDob(e.target.value)}
                            placeholder="ឧ. 15/03/2018 ឬ 15 មីនា 2018"
                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#0B3673] focus:bg-white transition"
                          />
                        </div>

                        {/* 5. Date of Enrollment */}
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            ៥. ថ្ងៃចូលរៀន (Date of Enrollment)
                          </label>
                          <input
                            type="text"
                            value={newStudentEnrollment}
                            onChange={(e) => setNewStudentEnrollment(e.target.value)}
                            placeholder="DD/MM/YYYY"
                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#0B3673] focus:bg-white transition"
                          />
                        </div>

                        {/* 6. Other */}
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            ៦. ផ្សេងៗ (Other)
                          </label>
                          <input
                            type="text"
                            value={newStudentOther}
                            onChange={(e) => setNewStudentOther(e.target.value)}
                            placeholder="សម្គាល់ផ្សេងៗ..."
                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#0B3673] focus:bg-white transition"
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2.5 pt-2">
                        <button
                          type="button"
                          onClick={() => setIsAddStudentOpen(false)}
                          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
                        >
                          បោះបង់
                        </button>
                        <button
                          type="submit"
                          className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-xl text-xs sm:text-sm font-bold transition shadow-sm flex items-center gap-1.5"
                        >
                          <UserPlus className="w-4 h-4" />
                          <span>+ បញ្ចូលសិស្សទៅក្នុងតារាង</span>
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {/* THE OFFICIAL SCHOOL ROSTER DOCUMENT (Matching media_1795686377580_1ac41170.png) */}
                <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-8 border border-slate-300 shadow-sm print:border-none print:p-0 print:shadow-none print-sheet space-y-6">
                  {/* Official Header matching User Image */}
                  <div className="relative flex items-center justify-between pb-4 border-b-2 border-slate-200">
                    {/* Official Circular Logo on Left */}
                    <div className="w-20 sm:w-28 shrink-0 flex items-center justify-start">
                      <img 
                        src="./logo.png" 
                        alt="RSR International School" 
                        className="w-16 h-16 sm:w-24 sm:h-24 object-contain drop-shadow-xs" 
                      />
                    </div>

                    {/* Centered School Titles & Purple Class Line */}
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

                    {/* Right Spacer / Print Badge */}
                    <div className="w-20 sm:w-28 shrink-0 flex items-center justify-end print:hidden">
                      <span className="text-[10px] font-battambang font-bold text-slate-500 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-lg">
                        ទម្រង់ផ្លូវការ RSR
                      </span>
                    </div>
                  </div>

                  {/* Table with Deep Blue Header and Yellow Text */}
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
                        {/* 1. Actual Registered Students - Sequence number ONLY counts up to registered students */}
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
                                  title="កែសម្រួលទិន្នន័យ"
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
                                  ចំនួនលេខរៀងនឹងលោតស្វ័យប្រវត្តិតាមសិស្សដែលបានបញ្ចូលជាក់ស្តែង។ សូមបំពេញព័ត៌មានក្នុងទម្រង់ខាងលើដើម្បីបញ្ចូលឈ្មោះសិស្ស។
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
              </div>
            )}

            {/* TAB 2: SCHEDULE (កាលវិភាគបង្រៀន) - ឆាប់ៗនេះ */}
            {activeTab === 'schedule' && (
              <div className="bg-white rounded-2xl sm:rounded-3xl p-6 sm:p-10 border border-slate-200/90 shadow-2xs space-y-4 max-w-2xl mx-auto text-center animate-in fade-in duration-200">
                <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200/80 text-amber-600 flex items-center justify-center mx-auto shadow-inner">
                  <Calendar className="w-8 h-8 stroke-[1.8]" />
                </div>

                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                  <span>ឆាប់ៗនេះ • COMING SOON</span>
                </div>

                <h3 className="font-extrabold text-base sm:text-xl text-slate-900">
                  មុខងារ «កាលវិភាគបង្រៀន» នឹងមកដល់ឆាប់ៗនេះ
                </h3>

                <div className="p-4 sm:p-5 bg-slate-50 rounded-2xl border border-slate-200/80 text-left text-xs sm:text-sm text-slate-600 leading-relaxed space-y-2">
                  <p className="font-bold text-slate-800">
                    📢 សេចក្តីជូនដំណឹងស្តីពីមុខងារកាលវិភាគបង្រៀន៖
                  </p>
                  <p>
                    មុខងាររៀបចំ <strong>«កាលវិភាគបង្រៀនប្រចាំសប្តាហ៍»</strong> សម្រាប់ថ្នាក់ <strong>{currentClass?.name || 'នេះ'}</strong> នឹងមកដល់ឆាប់ៗនេះ ដើម្បីរង់ចាំការណែនាំ និងការអនុញ្ញាតជាផ្លូវការពីគណៈគ្រប់គ្រងសាលា។
                  </p>
                  <p className="text-slate-500 text-xs">
                    👉 នៅពេលមុខងារនេះត្រូវបានបើកដំណើរការ លោកគ្រូ/អ្នកគ្រូ និងលោកនាយក នឹងអាចរៀបចំតារាងម៉ោងបង្រៀន មុខវិជ្ជា និងបន្ទុកម៉ោងជាក់ស្តែងបានដោយផ្ទាល់។
                  </p>
                </div>

                <button
                  onClick={() => setActiveTab('roster')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B3673] hover:bg-[#07244f] active:scale-95 text-white rounded-xl text-xs sm:text-sm font-bold transition shadow-xs"
                >
                  <Users className="w-4 h-4" />
                  <span>ត្រឡប់ទៅផ្ទាំងបញ្ជីឈ្មោះសិស្សវិញ</span>
                </button>
              </div>
            )}

            {/* TAB 3: SEATING PLAN (ប្លង់អង្គុយសិស្ស) - ឆាប់ៗនេះ */}
            {activeTab === 'seating' && (
              <div className="bg-white rounded-2xl sm:rounded-3xl p-6 sm:p-10 border border-slate-200/90 shadow-2xs space-y-4 max-w-2xl mx-auto text-center animate-in fade-in duration-200">
                <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200/80 text-amber-600 flex items-center justify-center mx-auto shadow-inner">
                  <LayoutGrid className="w-8 h-8 stroke-[1.8]" />
                </div>

                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                  <span>ឆាប់ៗនេះ • COMING SOON</span>
                </div>

                <h3 className="font-extrabold text-base sm:text-xl text-slate-900">
                  មុខងារ «ប្លង់អង្គុយសិស្ស» នឹងមកដល់ឆាប់ៗនេះ
                </h3>

                <div className="p-4 sm:p-5 bg-slate-50 rounded-2xl border border-slate-200/80 text-left text-xs sm:text-sm text-slate-600 leading-relaxed space-y-2">
                  <p className="font-bold text-slate-800">
                    📢 សេចក្តីជូនដំណឹងស្តីពីមុខងារប្លង់អង្គុយសិស្ស៖
                  </p>
                  <p>
                    មុខងាររៀបចំ <strong>«ប្លង់អង្គុយសិស្សក្នុងបន្ទប់រៀន»</strong> សម្រាប់ថ្នាក់ <strong>{currentClass?.name || 'នេះ'}</strong> នឹងមកដល់ឆាប់ៗនេះ ដើម្បីរង់ចាំការណែនាំ និងការអនុញ្ញាតជាផ្លូវការពីគណៈគ្រប់គ្រងសាលា។
                  </p>
                  <p className="text-slate-500 text-xs">
                    👉 នៅពេលមុខងារនេះត្រូវបានបើកដំណើរការ លោកគ្រូ/អ្នកគ្រូ នឹងអាចរៀបចំកៅអីសិស្ស ជួរតុ និងទីតាំងអង្គុយរបស់សិស្សម្នាក់ៗតាមប្លង់ជាក់ស្តែង។
                  </p>
                </div>

                <button
                  onClick={() => setActiveTab('roster')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B3673] hover:bg-[#07244f] active:scale-95 text-white rounded-xl text-xs sm:text-sm font-bold transition shadow-xs"
                >
                  <Users className="w-4 h-4" />
                  <span>ត្រឡប់ទៅផ្ទាំងបញ្ជីឈ្មោះសិស្សវិញ</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL: EDIT CLASS */}
      {editingClass && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="fixed inset-0" onClick={() => setEditingClass(null)} />
          <div className="relative bg-white rounded-2xl sm:rounded-3xl max-w-lg w-full p-4 sm:p-6 shadow-2xl z-10 animate-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-100 text-[#0B3673] flex items-center justify-center font-bold">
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
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#0B3673]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">ឈ្មោះរង (អង់គ្លេស)</label>
                  <input
                    type="text"
                    value={editFormData.subName}
                    onChange={(e) => setEditFormData({ ...editFormData, subName: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#0B3673]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">ចំណុះសិស្សអតិបរមា</label>
                  <input
                    type="number"
                    min="1"
                    max="60"
                    value={editFormData.capacity}
                    onChange={(e) => setEditFormData({ ...editFormData, capacity: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#0B3673]"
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
                    className="w-full appearance-none px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#0B3673]"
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
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">បន្ទប់សិក្សា</label>
                  <input
                    type="text"
                    value={editFormData.room}
                    onChange={(e) => setEditFormData({ ...editFormData, room: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#0B3673]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">វេនសិក្សា</label>
                  <select
                    value={editFormData.shift}
                    onChange={(e) => setEditFormData({ ...editFormData, shift: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#0B3673]"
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
                    className="px-5 py-2 bg-[#0B3673] hover:bg-[#082b5d] text-white rounded-xl text-xs font-bold shadow-md transition"
                  >
                    រក្សាទុកការកែប្រែ
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONFIRM DELETE MODAL */}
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
      {/* EDIT STUDENT MODAL */}
      {editingStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="fixed inset-0" onClick={() => setEditingStudent(null)} />
          <div className="relative bg-white rounded-3xl max-w-lg w-full p-5 sm:p-7 shadow-2xl z-10 animate-in zoom-in-95 duration-150 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-blue-100 text-[#0B3673] flex items-center justify-center font-bold">
                  <Edit3 className="w-4 h-4" />
                </span>
                <div>
                  <h4 className="font-extrabold text-sm sm:text-base text-slate-900">
                    កែប្រែព័ត៌មានសិស្ស «{editingStudent.name}»
                  </h4>
                  <p className="text-[11px] text-slate-500">ទម្រង់ផ្លូវការ R.S.R General Education School</p>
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
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#0B3673]"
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
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#0B3673]"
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
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-bold text-slate-800 focus:outline-none focus:border-[#0B3673]"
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
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#0B3673]"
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
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#0B3673]"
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
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#0B3673]"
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
