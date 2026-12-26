import React, { useState, useEffect } from 'react';
import TeacherListView from './TeacherListView';
import KhmerClassesView from './KhmerClassesView';
import ForeignClassesView from './ForeignClassesView';
import ComputerClassesView from './ComputerClassesView';
import StudentManagementView from './StudentManagementView';
import { 
  getStoredTeachers, 
  getStoredStudents, 
  getStoredClasses, 
  toKhmerNum 
} from '../data/schoolData';
import { 
  ClipboardList,
  Contact,
  CalendarCheck,
  ClipboardCheck,
  CreditCard,
  CircleDollarSign,
  BookOpen,
  Languages,
  Monitor,
  Search, 
  ArrowLeft, 
  CheckCircle2, 
  X, 
  Plus, 
  UserPlus, 
  Printer, 
  FileSpreadsheet,
  ChevronRight,
  Users,
  GraduationCap,
  Sparkles,
  School,
  ArrowUpRight,
  Check,
  BarChart2,
  Clock,
  ShieldCheck
} from 'lucide-react';

export default function DirectorPortalView({ onBack }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeItem, setActiveItem] = useState(null);
  const [activeSubModule, setActiveSubModule] = useState(null);

  // Real-time system data from storage
  const [teachers, setTeachers] = useState(() => getStoredTeachers());
  const [students, setStudents] = useState(() => getStoredStudents());
  const [classes, setClasses] = useState(() => getStoredClasses());

  // Sync real-time data across components
  useEffect(() => {
    const syncRealData = () => {
      setTeachers(getStoredTeachers());
      setStudents(getStoredStudents());
      setClasses(getStoredClasses());
    };

    window.addEventListener('rsr_teachers_updated', syncRealData);
    window.addEventListener('storage', syncRealData);

    return () => {
      window.removeEventListener('rsr_teachers_updated', syncRealData);
      window.removeEventListener('storage', syncRealData);
    };
  }, []);

  // Compute accurate real-time statistics
  const totalStaffCount = teachers.length;
  const teachersOnlyCount = teachers.filter(t => !t.isDirector).length;
  const directorsCount = teachers.filter(t => t.isDirector).length;
  const studentsCount = students.length;
  const classesCount = classes.length;

  // 3 Sections and their tailored meaningful sub-functions with REAL accurate descriptions
  const sections = [
    {
      id: 'teachers',
      title: 'គ្រប់គ្រងគ្រូបង្រៀន',
      englishTitle: 'Teacher Management & Staffing',
      icon: <Users className="w-4 h-4 sm:w-5 sm:h-5 text-white" />,
      headerGradient: 'from-[#0B3673] via-[#0f4c9c] to-[#1a62c4]',
      badgeText: '៣ មុខងារស្នូល',
      items: [
        {
          id: 'teacher-list',
          title: 'គណនីគ្រូបង្រៀន',
          englishTitle: 'Teacher Accounts',
          stats: `គ្រប់គ្រងគណនីគ្រូ និងនាយកសរុប ${toKhmerNum(totalStaffCount)} នាក់ (នាយក ${toKhmerNum(directorsCount)} នាក់, គ្រូ ${toKhmerNum(teachersOnlyCount)} នាក់)`,
          badge: `គណនីគ្រូ (${toKhmerNum(totalStaffCount)})`,
          badgeColor: 'bg-blue-50 text-blue-700 border-blue-200/80',
          icon: <ClipboardList className="w-5 h-5 sm:w-6 sm:h-6 lg:w-7 lg:h-7 stroke-[2.2]" />,
          iconBg: 'bg-gradient-to-tr from-blue-700 via-indigo-600 to-blue-500 text-white shadow-blue-500/30'
        },
        {
          id: 'teacher-card',
          title: 'កាតគ្រូបង្រៀន',
          englishTitle: 'Teacher ID Cards',
          stats: 'បោះពុម្ពកាត QR Code សម្គាល់ខ្លួនគ្រូក្នុងប្រព័ន្ធ',
          badge: 'កាតសម្គាល់',
          badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
          icon: <Contact className="w-5 h-5 sm:w-6 sm:h-6 lg:w-7 lg:h-7 stroke-[2.2]" />,
          iconBg: 'bg-gradient-to-tr from-indigo-700 via-blue-600 to-indigo-500 text-white shadow-indigo-500/30'
        },
        {
          id: 'teacher-attendance',
          title: 'វត្តមានប្រចាំថ្ងៃ',
          englishTitle: 'Daily Attendance',
          stats: 'កត់ត្រា និងគ្រប់គ្រងវត្តមានគ្រូបង្រៀនប្រចាំថ្ងៃ',
          badge: 'វត្តមានគ្រូ',
          badgeColor: 'bg-sky-50 text-sky-700 border-sky-200/80',
          icon: <CalendarCheck className="w-5 h-5 sm:w-6 sm:h-6 lg:w-7 lg:h-7 stroke-[2.2]" />,
          iconBg: 'bg-gradient-to-tr from-sky-600 via-blue-600 to-cyan-500 text-white shadow-sky-500/30'
        }
      ]
    },
    {
      id: 'students',
      title: 'គ្រប់គ្រងសិស្ស',
      englishTitle: 'Student Affairs & Services',
      icon: <GraduationCap className="w-4 h-4 sm:w-5 sm:h-5 text-white" />,
      headerGradient: 'from-[#056345] via-[#047857] to-[#0f9f74]',
      badgeText: '៤ មុខងារស្នូល',
      items: [
        {
          id: 'student-manage',
          title: 'គ្រប់គ្រងសិស្ស',
          englishTitle: 'Student Directory & Records',
          stats: 'បញ្ចូលឈ្មោះសិស្សថ្មី និងតារាងបញ្ជីឈ្មោះសិស្សគ្រប់ថ្នាក់',
          badge: 'បញ្ជីឈ្មោះសិស្ស',
          badgeColor: 'bg-blue-50 text-blue-700 border-blue-200/80',
          icon: <UserPlus className="w-5 h-5 sm:w-6 sm:h-6 lg:w-7 lg:h-7 stroke-[2.2]" />,
          iconBg: 'bg-gradient-to-tr from-blue-700 via-blue-600 to-sky-500 text-white shadow-blue-500/30'
        },
        {
          id: 'student-attendance',
          title: 'វត្តមានសិស្ស',
          englishTitle: 'Student Attendance',
          stats: 'កត់ត្រា និងតាមដានវត្តមានសិស្សានុសិស្សតាមថ្នាក់',
          badge: 'វត្តមានសិស្ស',
          badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
          icon: <ClipboardCheck className="w-5 h-5 sm:w-6 sm:h-6 lg:w-7 lg:h-7 stroke-[2.2]" />,
          iconBg: 'bg-gradient-to-tr from-teal-600 via-emerald-600 to-green-500 text-white shadow-teal-500/30'
        },
        {
          id: 'student-card',
          title: 'កាតសិស្ស',
          englishTitle: 'Student ID Cards',
          stats: 'កាតឌីជីថល & QR Code សម្គាល់ខ្លួនសិស្ស',
          badge: 'កាតសិស្ស',
          badgeColor: 'bg-purple-50 text-purple-700 border-purple-200/80',
          icon: <CreditCard className="w-5 h-5 sm:w-6 sm:h-6 lg:w-7 lg:h-7 stroke-[2.2]" />,
          iconBg: 'bg-gradient-to-tr from-purple-700 via-indigo-600 to-violet-500 text-white shadow-purple-500/30'
        },
        {
          id: 'student-fee',
          title: 'បង់ថ្លៃសិក្សា',
          englishTitle: 'Tuition Fee Payment',
          stats: 'តាមដានវិក្កយបត្រ & ការបង់ថ្លៃសិក្សារបស់សិស្ស',
          badge: 'ហិរញ្ញវត្ថុ',
          badgeColor: 'bg-amber-50 text-amber-700 border-amber-200/80',
          icon: <CircleDollarSign className="w-5 h-5 sm:w-6 sm:h-6 lg:w-7 lg:h-7 stroke-[2.2]" />,
          iconBg: 'bg-gradient-to-tr from-amber-600 via-orange-500 to-yellow-500 text-white shadow-amber-500/30'
        }
      ]
    },
    {
      id: 'classes',
      title: 'គ្រប់គ្រងថ្នាក់រៀន',
      englishTitle: 'Curriculum & Programs',
      icon: <BookOpen className="w-4 h-4 sm:w-5 sm:h-5 text-white" />,
      headerGradient: 'from-[#432371] via-[#5c2a9d] to-[#7936c5]',
      badgeText: '៣ មុខងារស្នូល',
      items: [
        {
          id: 'class-khmer',
          title: 'ថ្នាក់ភាសាខ្មែរ',
          englishTitle: 'Khmer Language Classes',
          stats: 'កម្មវិធីសិក្សាភាសាខ្មែរ ចំណេះទូទៅ (ថ្នាក់ទី១ ដល់ ទី៦)',
          badge: 'ភាសាជាតិ',
          badgeColor: 'bg-orange-50 text-orange-700 border-orange-200/80',
          icon: <BookOpen className="w-5 h-5 sm:w-6 sm:h-6 lg:w-7 lg:h-7 stroke-[2.2]" />,
          iconBg: 'bg-gradient-to-tr from-orange-600 via-amber-500 to-yellow-500 text-white shadow-orange-500/30'
        },
        {
          id: 'class-foreign',
          title: 'ថ្នាក់ភាសាបរទេស',
          englishTitle: 'Foreign Language Classes',
          stats: 'កម្មវិធីសិក្សាភាសាអង់គ្លេស និងភាសាចិន',
          badge: 'ភាសាអន្តរជាតិ',
          badgeColor: 'bg-violet-50 text-violet-700 border-violet-200/80',
          icon: <Languages className="w-5 h-5 sm:w-6 sm:h-6 lg:w-7 lg:h-7 stroke-[2.2]" />,
          iconBg: 'bg-gradient-to-tr from-violet-700 via-purple-600 to-indigo-500 text-white shadow-violet-500/30'
        },
        {
          id: 'class-computer',
          title: 'ថ្នាក់កុំព្យូទ័រ',
          englishTitle: 'Computer & Coding Classes',
          stats: 'កម្មវិធីសិក្សាបច្ចេកវិទ្យា EdTech & Scratch Coding',
          badge: 'បច្ចេកវិទ្យា',
          badgeColor: 'bg-cyan-50 text-cyan-700 border-cyan-200/80',
          icon: <Monitor className="w-5 h-5 sm:w-6 sm:h-6 lg:w-7 lg:h-7 stroke-[2.2]" />,
          iconBg: 'bg-gradient-to-tr from-blue-600 via-cyan-600 to-teal-500 text-white shadow-blue-500/30'
        }
      ]
    }
  ];

  // Filter sections by search query
  const filteredSections = sections.map(section => ({
    ...section,
    items: section.items.filter(item => 
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      section.title.toLowerCase().includes(searchQuery.toLowerCase())
    )
  })).filter(section => section.items.length > 0);

  // If activeSubModule is 'teacher-list', display the TeacherListView component
  if (activeSubModule === 'teacher-list') {
    return <TeacherListView onBack={() => setActiveSubModule(null)} />;
  }

  // If activeSubModule is 'student-manage', display the StudentManagementView component
  if (activeSubModule === 'student-manage') {
    return <StudentManagementView onBack={() => setActiveSubModule(null)} user={null} />;
  }

  // If activeSubModule is 'class-khmer', display the KhmerClassesView component
  if (activeSubModule === 'class-khmer') {
    return <KhmerClassesView onBack={() => setActiveSubModule(null)} />;
  }

  // If activeSubModule is 'class-foreign', display the ForeignClassesView component
  if (activeSubModule === 'class-foreign') {
    return <ForeignClassesView onBack={() => setActiveSubModule(null)} />;
  }

  // If activeSubModule is 'class-computer', display the ComputerClassesView component
  if (activeSubModule === 'class-computer') {
    return <ComputerClassesView onBack={() => setActiveSubModule(null)} />;
  }

  return (
    <div className="space-y-4 sm:space-y-6 animate-in fade-in duration-200">
      {/* 1. Top Executive Command & Navigation Bar */}
      <div className="bg-white/95 backdrop-blur-md rounded-2xl sm:rounded-3xl p-3 sm:p-4 lg:p-5 border border-slate-200/90 shadow-[0_4px_20px_-4px_rgba(11,54,115,0.06)] flex flex-col md:flex-row md:items-center justify-between gap-3.5">
        {/* Left: Navigation Button & Portal Title */}
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="group flex items-center gap-2 px-3 sm:px-4 py-2 sm:py-2.5 bg-slate-50 hover:bg-blue-50 active:scale-95 text-[#0B3673] border border-slate-200/90 hover:border-blue-300 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-bold shadow-2xs transition-all duration-200 shrink-0"
            title="ត្រឡប់ទៅថ្នាលទាំងអស់វិញ"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
            <span>ថ្នាលទាំងអស់</span>
          </button>

          <div className="h-7 w-px bg-slate-200 hidden sm:block" />

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-xl bg-gradient-to-tr from-amber-400 to-amber-500 text-white shadow-xs font-bold text-xs shrink-0">
                👑
              </span>
              <h2 className="text-sm sm:text-lg lg:text-xl font-extrabold text-slate-900 tracking-tight truncate">
                ថ្នាលនាយក/នាយិកាសាលារៀន
              </h2>
            </div>
            <p className="text-[10px] sm:text-xs text-slate-500 font-medium hidden sm:block mt-0.5">
              ផ្ទាំងគ្រប់គ្រងកិច្ចការទូទៅ និងទិន្នន័យជាក់ស្តែងក្នុងប្រព័ន្ធ
            </p>
          </div>
        </div>

        {/* Right: Search Input */}
        <div className="relative w-full md:w-72">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ស្វែងរកមុខងារក្នុងថ្នាល..."
            className="w-full pl-10 pr-8 py-2 sm:py-2.5 bg-slate-50 hover:bg-white focus:bg-white border border-slate-200/90 focus:border-[#0B3673] rounded-xl sm:rounded-2xl text-xs sm:text-sm placeholder-slate-400 text-slate-800 focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all duration-200 shadow-2xs"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 transition"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 2. The 3 Sections & Cards with Premium Styling */}
      <div className="space-y-6 sm:space-y-7">
        {filteredSections.map((section) => (
          <div key={section.id} className="space-y-3">
            {/* Section Ribbon Header with Modern Gradient & Depth */}
            <div className={`relative overflow-hidden rounded-2xl bg-gradient-to-r ${section.headerGradient} text-white px-3.5 sm:px-5 py-2.5 sm:py-3 shadow-md flex items-center justify-between border border-white/10`}>
              {/* Soft background ambient light */}
              <div className="absolute right-0 top-0 w-32 h-32 bg-white/10 rounded-full blur-2xl pointer-events-none" />

              {/* Left: Icon + Title */}
              <div className="flex items-center gap-2.5 sm:gap-3 z-10">
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/20 shadow-inner shrink-0">
                  {section.icon}
                </div>
                <div>
                  <h3 className="font-bold text-white text-xs sm:text-base tracking-normal drop-shadow-xs leading-tight">
                    {section.title}
                  </h3>
                  <span className="text-[9px] sm:text-xs text-white/80 font-sans tracking-wide hidden sm:block">
                    {section.englishTitle}
                  </span>
                </div>
              </div>

              {/* Right: Count Badge */}
              <div className="z-10 flex items-center gap-1.5 bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/20 px-2.5 sm:px-3 py-1 rounded-full text-[9px] sm:text-xs font-semibold text-white shadow-2xs">
                <Sparkles className="w-3 h-3 text-amber-300" />
                <span>{section.badgeText}</span>
              </div>
            </div>

            {/* Cards Grid: Responsive 2-4 Columns */}
            <div className={`grid gap-2 sm:gap-4 lg:gap-5 ${
              section.items.length >= 4 
                ? 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4' 
                : 'grid-cols-2 sm:grid-cols-3'
            }`}>
              {section.items.map((item) => {
                const isItemAvailable = ['teacher-list', 'student-manage', 'class-khmer', 'class-foreign', 'class-computer'].includes(item.id);

                return (
                <div
                  key={item.id}
                  onClick={() => {
                    if (isItemAvailable) {
                      setActiveSubModule(item.id);
                    } else {
                      setActiveItem({ ...item, sectionTitle: section.title });
                    }
                  }}
                  className="group relative bg-white hover:bg-gradient-to-b hover:from-white hover:to-blue-50/30 active:scale-[0.98] rounded-xl sm:rounded-3xl p-2.5 sm:p-5 lg:p-6 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] hover:shadow-[0_16px_36px_-6px_rgba(11,54,115,0.18)] border border-slate-200/90 hover:border-blue-400/90 transition-all duration-300 cursor-pointer flex flex-col justify-between overflow-hidden"
                >
                  {/* Top glowing accent bar on hover */}
                  <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-[#0B3673]/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                  <div>
                    {/* Top Row: Icon + Badge */}
                    <div className="flex flex-col sm:flex-row items-center sm:justify-between gap-1.5 sm:gap-2 mb-2 sm:mb-3.5">
                      {/* Tailored Icon with glowing 3D-like styling */}
                      <div className={`w-10 h-10 sm:w-13 sm:h-13 lg:w-14 lg:h-14 rounded-xl sm:rounded-2xl flex items-center justify-center shadow-md group-hover:scale-110 group-hover:rotate-1 transition-all duration-300 shrink-0 ring-4 ring-slate-50 group-hover:ring-blue-100/80 ${item.iconBg}`}>
                        <div className="scale-90 sm:scale-100 flex items-center justify-center">
                          {item.icon}
                        </div>
                      </div>

                      {/* Floating Badge */}
                      <span className={`text-[8px] sm:text-[10px] lg:text-[11px] font-semibold px-1.5 sm:px-2.5 py-0.5 rounded-full border shadow-2xs truncate max-w-full text-center ${item.badgeColor || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                        {item.badge}
                      </span>
                    </div>

                    {/* Card Title in Ultra-Readable Bold Font */}
                    <h4 className="text-center sm:text-left text-[11px] sm:text-base lg:text-lg font-bold text-slate-900 group-hover:text-[#0B3673] transition-colors leading-tight sm:leading-snug line-clamp-2 min-h-[1.75rem] sm:min-h-0">
                      {item.title}
                    </h4>

                    {/* English Subtitle */}
                    <p className="text-center sm:text-left text-[8px] sm:text-xs text-slate-400 font-sans mt-0.5 tracking-wide truncate max-w-full">
                      {item.englishTitle}
                    </p>

                    {/* Accurate Description snippet (hidden on tiny screens, shown on sm+) */}
                    <p className="text-[10px] sm:text-xs text-slate-500 font-medium mt-1.5 leading-relaxed line-clamp-1 hidden sm:block">
                      {item.stats}
                    </p>
                  </div>

                  {/* Bottom Action Row */}
                  <div className="mt-2.5 sm:mt-4 pt-2 sm:pt-3 border-t border-slate-100 flex items-center justify-between text-[9px] sm:text-xs font-semibold text-slate-500 group-hover:text-[#0B3673] transition-colors">
                    <div className="flex items-center gap-1 font-medium">
                      {isItemAvailable ? (
                        <>
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          <span className="hidden sm:inline text-[10px] text-emerald-700">ដំណើរការ</span>
                        </>
                      ) : (
                        <>
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                          <span className="hidden sm:inline text-[10px] text-amber-700">មកដល់ឆាប់ៗ</span>
                        </>
                      )}
                    </div>

                    {isItemAvailable ? (
                      <div className="flex items-center gap-0.5 sm:gap-1 text-[#0B3673] font-bold group-hover:translate-x-1 transition-transform shrink-0">
                        <span className="text-[10px] sm:text-xs">ចូលប្រើ</span>
                        <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.5]" />
                      </div>
                    ) : (
                      <div className="flex items-center gap-0.5 sm:gap-1 text-amber-800 font-bold shrink-0">
                        <Clock className="w-3 h-3 text-amber-600" />
                        <span className="text-[9px] sm:text-[10px]">ព័ត៌មានលម្អិត</span>
                      </div>
                    )}
                  </div>
                </div>
              );
              })}
            </div>
          </div>
        ))}

        {filteredSections.length === 0 && (
          <div className="py-12 text-center text-slate-400 bg-white rounded-3xl border border-slate-200 shadow-xs">
            <Search className="w-10 h-10 mx-auto text-slate-300 mb-2" />
            <p className="text-sm font-semibold">មិនមានមុខងារត្រូវនឹងពាក្យស្វែងរក "{searchQuery}" ឡើយ</p>
            <button
              onClick={() => setSearchQuery('')}
              className="mt-2 text-xs text-[#0B3673] hover:underline font-bold"
            >
              សម្អាតការស្វែងរក
            </button>
          </div>
        )}
      </div>

      {/* 5. Interactive Sub-Function Modal (Official Coming Soon Notice) */}
      {activeItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="fixed inset-0" onClick={() => setActiveItem(null)} />
          <div className="relative bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl z-10 animate-in zoom-in-95 duration-150 overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-md ${activeItem.iconBg}`}>
                  {activeItem.icon}
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                    {activeItem.sectionTitle}
                  </span>
                  <h3 className="font-bold text-lg text-slate-900 mt-0.5">
                    {activeItem.title}
                  </h3>
                  <p className="text-xs text-slate-400 font-sans">{activeItem.englishTitle}</p>
                </div>
              </div>
              <button 
                onClick={() => setActiveItem(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content Details: Official Formal Coming Soon Notice */}
            <div className="mt-5 space-y-4 text-xs sm:text-sm">
              {/* Formal Notice Alert Banner */}
              <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-amber-50/90 via-orange-50/40 to-yellow-50/80 border border-amber-200/90 shadow-xs space-y-2">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] sm:text-xs font-bold border border-amber-300/80 tracking-wide">
                    មកដល់ឆាប់ៗ • COMING SOON
                  </span>
                </div>
                
                <h4 className="font-bold text-sm sm:text-base text-amber-950">
                  សេចក្តីជូនដំណឹងផ្លូវការស្តីពីការអភិវឌ្ឍមុខងារ
                </h4>
                
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-medium">
                  មុខងារ <strong className="text-[#0B3673]">«{activeItem.title}»</strong> នឹងមកដល់ក្នុងពេលឆាប់ៗខាងមុខនេះ។ បច្ចុប្បន្ន មុខងារនេះកំពុងតែស្ថិតក្នុងដំណើរការរៀបចំ និងអភិវឌ្ឍយ៉ាងយកចិត្តទុកដាក់ដោយក្រុមការងារបច្ចេកវិទ្យា ដើម្បីធានាបាននូវគុណភាព ប្រសិទ្ធភាពការងារ និងបទដ្ឋានគរុកោសល្យត្រឹមត្រូវសម្រាប់សាលាចំណេះទូទៅ អ.អេស.អ។
                </p>

                <p className="text-[11px] sm:text-xs text-amber-800/90 italic">
                  * ប្រព័ន្ធនឹងដាក់ឱ្យដំណើរការជាផ្លូវការ បន្ទាប់ពីការធ្វើតេស្តសាកល្បងបានជោគជ័យពេញលេញ។
                </p>
              </div>

              {/* Status and Specifications Grid */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
                  <span className="text-slate-500 font-medium block">ស្ថានភាពមុខងារ</span>
                  <span className="text-amber-700 font-bold flex items-center gap-1.5 mt-1">
                    <Clock className="w-3.5 h-3.5" /> កំពុងអភិវឌ្ឍ (In Development)
                  </span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
                  <span className="text-slate-500 font-medium block">សិទ្ធិគ្រប់គ្រង</span>
                  <span className="text-[#0B3673] font-bold flex items-center gap-1 mt-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-blue-600" /> នាយក/នាយិកាសាលា
                  </span>
                </div>
              </div>

              {/* Planned Scope */}
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200/70 text-xs">
                <span className="font-bold text-slate-800 block mb-1">
                  ទិសដៅ និងទិន្នន័យជាក់ស្តែងនៃមុខងារនេះ៖
                </span>
                <p className="text-slate-600 leading-relaxed font-normal">{activeItem.stats}</p>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex gap-2.5">
                <button
                  onClick={() => setActiveItem(null)}
                  className="flex-1 bg-[#0B3673] hover:bg-[#072552] text-white py-3 rounded-xl text-xs sm:text-sm font-bold transition shadow-sm flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>ទទួលជ្រាបជាផ្លូវការ (Acknowledge)</span>
                </button>
                <button
                  onClick={() => setActiveItem(null)}
                  className="px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs sm:text-sm font-semibold transition"
                >
                  បិទ (Close)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
