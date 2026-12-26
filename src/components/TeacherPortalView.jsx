import React, { useState, useEffect } from 'react';
import MyClassView from './MyClassView';
import StudentManagementView from './StudentManagementView';
import { 
  getAllClasses, 
  isUserDirector,
  isClassAssignedToTeacher,
  toKhmerNum 
} from '../data/schoolData';
import { 
  UserPlus, 
  Users, 
  CalendarCheck, 
  Clock, 
  PenLine, 
  BarChart2, 
  Award, 
  FileText, 
  Search, 
  ArrowLeft, 
  CheckCircle2, 
  X, 
  Sparkles, 
  ChevronRight,
  ShieldAlert
} from 'lucide-react';

export default function TeacherPortalView({ onBack, user }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeItem, setActiveItem] = useState(null);
  const [activeSubModule, setActiveSubModule] = useState(null);
  const [allClasses, setAllClasses] = useState(() => getAllClasses());

  // Listen for real-time class assignments across all curriculums
  useEffect(() => {
    const handleSync = () => setAllClasses(getAllClasses());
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

  const isDirector = isUserDirector(user);

  // Find class assigned to this teacher
  const assignedClass = allClasses.find(c => isClassAssignedToTeacher(c, user));

  // If activeSubModule is 'my-class', display the MyClassView component
  if (activeSubModule === 'my-class') {
    return <MyClassView onBack={() => setActiveSubModule(null)} user={user} />;
  }

  // If activeSubModule is 'student-manage', display the StudentManagementView component
  if (activeSubModule === 'student-manage') {
    return <StudentManagementView onBack={() => setActiveSubModule(null)} user={user} />;
  }

  // The 2 Sections with dynamic 'My Class' link
  const sections = [
    {
      id: 'student-attendance',
      title: 'គ្រប់គ្រងសិស្ស និងរបាយការណ៍វត្តមាន',
      englishTitle: 'Student Affairs & Attendance Reporting',
      headerGradient: 'from-[#0B3673] via-[#0f4c9c] to-[#1a62c4]',
      badgeText: '៤ មុខងារស្នូល',
      items: [
        {
          id: 'student-manage',
          title: 'គ្រប់គ្រងសិស្ស',
          englishTitle: 'Student Directory & Records',
          description: 'គ្រប់គ្រងបញ្ជីឈ្មោះ ប្រវត្តិរូប និងព័ត៌មានលម្អិតរបស់សិស្សានុសិស្ស',
          icon: <UserPlus className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.2]" />,
          iconBg: 'bg-gradient-to-tr from-blue-700 via-blue-600 to-sky-500 text-white shadow-blue-500/30',
          badge: 'ព័ត៌មានសិស្ស',
          badgeColor: 'bg-blue-50 text-blue-700 border-blue-200'
        },
        {
          id: 'my-class',
          title: 'ថ្នាក់ខ្ញុំ',
          englishTitle: 'My Classroom & Roster',
          description: assignedClass 
            ? `បន្ទុកផ្លូវការ៖ ${assignedClass.name} (${assignedClass.subName}) | បន្ទប់ ${assignedClass.room || 'A-01'} | សិស្ស ${toKhmerNum(assignedClass.currentStudents)}/${toKhmerNum(assignedClass.capacity)} នាក់`
            : isDirector 
              ? 'ត្រួតពិនិត្យថ្នាក់រៀនទាំងអស់ និងបញ្ជីសិស្សតាមបន្ទុកគ្រូនីមួយៗ'
              : 'បន្ទុកថ្នាក់ដែលបានចាត់តាំងដោយនាយកសាលា (រង់ចាំការចាត់តាំង)',
          icon: <Users className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.2]" />,
          iconBg: 'bg-gradient-to-tr from-purple-700 via-indigo-600 to-violet-500 text-white shadow-purple-500/30',
          badge: assignedClass 
            ? `ថ្នាក់ ${assignedClass.name}` 
            : isDirector 
              ? 'ថ្នាក់ទាំងអស់' 
              : 'រង់ចាំការចាត់តាំង',
          badgeColor: assignedClass 
            ? 'bg-emerald-50 text-emerald-700 border-emerald-300 font-bold' 
            : isDirector 
              ? 'bg-purple-50 text-purple-700 border-purple-200 font-bold' 
              : 'bg-amber-50 text-amber-800 border-amber-200 font-medium'
        },
        {
          id: 'attendance',
          title: 'ចុះវត្តមាន',
          englishTitle: 'Daily Attendance System',
          description: 'កត់ត្រាវត្តមានសិស្សប្រចាំថ្ងៃ វត្តមាន អវត្តមាន និងច្បាប់អនុញ្ញាត',
          icon: <CalendarCheck className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.2]" />,
          iconBg: 'bg-gradient-to-tr from-orange-600 via-amber-500 to-yellow-500 text-white shadow-orange-500/30',
          badge: 'វត្តមានសិស្ស',
          badgeColor: 'bg-amber-50 text-amber-800 border-amber-200'
        },
        {
          id: 'ibm-time',
          title: 'សន្ទស្សន៍ម៉ោងកាយ(IBM)',
          englishTitle: 'Biometric Attendance Index (IBM)',
          description: 'ទិន្នន័យស្កេនម៉ោងបង្រៀន និងវត្តមានស្វ័យប្រវត្តតាមប្រព័ន្ធ IBM Machine',
          icon: <Clock className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.2]" />,
          iconBg: 'bg-gradient-to-tr from-pink-600 via-rose-600 to-red-500 text-white shadow-pink-500/30',
          badge: 'IBM Biometric',
          badgeColor: 'bg-rose-50 text-rose-700 border-rose-200'
        }
      ]
    },
    {
      id: 'grading-awards',
      title: 'សម្រង់ពិន្ទុ និងប័ណ្ណសរសើរ',
      englishTitle: 'Score Grading, Report Cards & Certificates',
      headerGradient: 'from-[#056345] via-[#047857] to-[#0f9f74]',
      badgeText: '៤ មុខងារស្នូល',
      items: [
        {
          id: 'score-entry',
          title: 'បញ្ចូលពិន្ទុសិស្ស',
          englishTitle: 'Score Grading Sheet',
          description: 'បញ្ចូលពិន្ទុប្រចាំខែ ប្រចាំឆមាស និងការវាយតម្លៃលទ្ធផលសិក្សាសិស្ស',
          icon: <PenLine className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.2]" />,
          iconBg: 'bg-gradient-to-tr from-emerald-600 via-teal-600 to-green-500 text-white shadow-emerald-500/30',
          badge: 'សម្រង់ពិន្ទុ',
          badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200'
        },
        {
          id: 'id-cards',
          title: 'កាតគ្រូ និងសិស្ស',
          englishTitle: 'Faculty & Student ID / Grade Cards',
          description: 'កាតសម្គាល់ឌីជីថល តារាងសមត្ថភាពសិស្ស និងប័ណ្ណតាមដានការសិក្សា',
          icon: <BarChart2 className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.2]" />,
          iconBg: 'bg-gradient-to-tr from-violet-700 via-purple-600 to-indigo-500 text-white shadow-violet-500/30',
          badge: 'កាតសម្គាល់',
          badgeColor: 'bg-violet-50 text-violet-700 border-violet-200'
        },
        {
          id: 'edu-games',
          title: 'ល្បែងសិក្សា',
          englishTitle: 'Educational Games & Quizzes',
          description: 'សំណួរប្រាជ្ញា ល្បែងអប់រំ និងការលើកទឹកចិត្តសិស្សពូកែក្នុងថ្នាក់',
          icon: <Award className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.2]" />,
          iconBg: 'bg-gradient-to-tr from-rose-600 via-red-600 to-orange-500 text-white shadow-rose-500/30',
          badge: 'កម្រងសំណួរ',
          badgeColor: 'bg-rose-50 text-rose-700 border-rose-200'
        },
        {
          id: 'daily-lesson',
          title: 'របាយការណ៍មេរៀនប្រចាំថ្ងៃ',
          englishTitle: 'Daily Lesson & Teaching Report',
          description: 'កត់ត្រាកិច្ចតែងការបង្រៀន មេរៀនដែលបានបង្រៀនចប់ និងកិច្ចការផ្ទះ',
          icon: <FileText className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.2]" />,
          iconBg: 'bg-gradient-to-tr from-amber-600 via-orange-500 to-yellow-500 text-white shadow-amber-500/30',
          badge: 'កិច្ចតែងការ',
          badgeColor: 'bg-amber-50 text-amber-800 border-amber-200'
        }
      ]
    }
  ];

  // Search filtering
  const filteredSections = sections.map(sec => ({
    ...sec,
    items: sec.items.filter(item => 
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sec.title.toLowerCase().includes(searchQuery.toLowerCase())
    )
  })).filter(sec => sec.items.length > 0);

  return (
    <div className="space-y-4 sm:space-y-6 animate-in fade-in duration-200 font-khmer">
      {/* 1. Top Executive Command & Navigation Bar */}
      <div className="bg-white/95 backdrop-blur-md rounded-2xl sm:rounded-3xl p-3 sm:p-4 lg:p-5 border border-slate-200/90 shadow-[0_4px_20px_-4px_rgba(11,54,115,0.06)] flex flex-col md:flex-row md:items-center justify-between gap-3.5">
        {/* Left: Back Button & Portal Title */}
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
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-xs font-bold text-xs shrink-0">
                🎓
              </span>
              <h2 className="text-sm sm:text-lg lg:text-xl font-extrabold text-slate-900 tracking-tight truncate">
                ថ្នាលគ្រូបង្រៀន
              </h2>
              <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200/60">
                {user?.name ? `លោកគ្រូ/អ្នកគ្រូ ${user.name}` : 'គរុកោសល្យ & បង្រៀន'}
              </span>
            </div>
            <p className="text-[10px] sm:text-xs text-slate-500 font-medium hidden sm:block mt-0.5">
              ផ្ទាំងគ្រប់គ្រងកិច្ចការបង្រៀន វត្តមាន និងការវាស់ស្ទង់ពិន្ទុសិស្ស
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

      {/* 2. The 2 Sections (Matching Image 2 Perfectly: 4 Cards in 1 Row) */}
      <div className="space-y-6 sm:space-y-8">
        {filteredSections.map((section) => (
          <div key={section.id} className="space-y-3 sm:space-y-4">
            {/* Ribbon Section Header */}
            <div className={`relative overflow-hidden rounded-2xl bg-gradient-to-r ${section.headerGradient} text-white px-3.5 sm:px-5 py-2.5 sm:py-3 shadow-md flex items-center justify-between border border-white/10`}>
              <div className="absolute right-0 top-0 w-32 h-32 bg-white/10 rounded-full blur-2xl pointer-events-none" />

              <div className="flex items-center gap-2.5 sm:gap-3 z-10">
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/20 shadow-inner shrink-0">
                  {section.id === 'student-attendance' ? (
                    <Users className="w-4 h-4 text-white" />
                  ) : (
                    <Award className="w-4 h-4 text-white" />
                  )}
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

              <div className="z-10 flex items-center gap-1.5 bg-white/15 backdrop-blur-md border border-white/20 px-2.5 sm:px-3 py-1 rounded-full text-[9px] sm:text-xs font-semibold text-white shadow-2xs">
                <Sparkles className="w-3 h-3 text-amber-300" />
                <span>{section.badgeText}</span>
              </div>
            </div>

            {/* Grid of 4 Cards in 1 Row on Desktop, 2 Columns on Mobile (១ជួរ ៤មុខងារ) */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 lg:gap-5">
              {section.items.map((item) => {
                const isMyClass = item.id === 'my-class';
                const isStudentManage = item.id === 'student-manage';

                return (
                  <div
                    key={item.id}
                    onClick={() => {
                      if (isMyClass) {
                        setActiveSubModule('my-class');
                      } else if (isStudentManage) {
                        setActiveSubModule('student-manage');
                      } else {
                        setActiveItem(item);
                      }
                    }}
                    className={`group relative bg-white hover:bg-gradient-to-b hover:from-white hover:to-amber-50/20 active:scale-[0.98] rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] hover:shadow-[0_16px_36px_-6px_rgba(245,158,11,0.18)] border transition-all duration-300 cursor-pointer flex flex-col justify-between overflow-hidden ${
                      (isMyClass || isStudentManage) && (assignedClass || isDirector)
                        ? 'border-emerald-300/80 hover:border-emerald-400' 
                        : 'border-slate-200/90 hover:border-amber-300'
                    }`}
                  >
                    <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-amber-400/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                    <div>
                      {/* Top Row: Icon Container + Floating Badge */}
                      <div className="flex items-center justify-between gap-1.5 mb-2.5 sm:mb-3.5">
                        <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 shadow-md ${item.iconBg} group-hover:scale-110 group-hover:rotate-1 transition-all duration-300 ring-4 ring-slate-50`}>
                          {item.icon}
                        </div>

                        <span className={`text-[8px] sm:text-[10px] font-bold px-2 py-0.5 rounded-full border shadow-2xs ${item.badgeColor} truncate max-w-[95px] sm:max-w-none`}>
                          {item.badge}
                        </span>
                      </div>

                      {/* Title & English Title */}
                      <h4 className="text-xs sm:text-base font-bold text-slate-900 group-hover:text-[#0B3673] transition-colors leading-tight line-clamp-1">
                        {item.title}
                      </h4>
                      <p className="text-[9px] sm:text-xs text-slate-400 font-sans mt-0.5 tracking-wide truncate">
                        {item.englishTitle}
                      </p>

                      {/* Description */}
                      <p className="text-[10px] sm:text-xs text-slate-500 mt-2 leading-relaxed line-clamp-2 hidden sm:block">
                        {item.description}
                      </p>
                    </div>

                    {/* Bottom Action Row */}
                    <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[10px] sm:text-xs">
                      {isMyClass || isStudentManage ? (
                        assignedClass || isDirector ? (
                          <div className="flex items-center gap-1 font-medium">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            <span className="text-[9px] sm:text-[10px] font-semibold text-emerald-700">ដំណើរការ</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1 font-medium">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                            <span className="text-[9px] sm:text-[10px] font-semibold text-amber-700">
                              {isStudentManage ? 'គ្រប់គ្រងសិស្ស' : 'រង់ចាំចាត់តាំង'}
                            </span>
                          </div>
                        )
                      ) : (
                        <div className="flex items-center gap-1 font-medium">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                          <span className="text-[9px] sm:text-[10px] font-semibold text-amber-700">មកដល់ឆាប់ៗ</span>
                        </div>
                      )}

                      {isMyClass || isStudentManage ? (
                        <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-blue-50 group-hover:bg-[#0B3673] group-hover:text-white text-[#0B3673] font-bold text-[10px] sm:text-xs transition-all duration-300 shadow-2xs shrink-0">
                          <span>ចូលប្រើ</span>
                          <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform stroke-[2.5]" />
                        </div>
                      ) : (
                        <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-50 group-hover:bg-amber-100 text-amber-800 font-bold text-[10px] sm:text-xs transition-all duration-300 shadow-2xs shrink-0 border border-amber-200/80">
                          <Clock className="w-3 h-3 text-amber-600" />
                          <span>ព័ត៌មានលម្អិត</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* ========================================================================= */}
      {/* 3. OFFICIAL FORMAL NOTICE MODAL (COMING SOON / UNDER DEVELOPMENT)         */}
      {/* ========================================================================= */}
      {activeItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="fixed inset-0" onClick={() => setActiveItem(null)} />
          <div className="relative bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl z-10 animate-in zoom-in-95 duration-150 text-center space-y-3.5">
            {/* Icon Header */}
            <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto text-2xl shadow-inner border border-white/40 ${activeItem.iconBg}`}>
              {activeItem.icon}
            </div>

            {/* Coming Soon Pill */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              <span>មកដល់ឆាប់ៗ • COMING SOON</span>
            </div>

            {/* Title & Subtitle */}
            <h3 className="font-bold text-lg sm:text-xl text-slate-900">
              មុខងារ «{activeItem.title}» កំពុងតែអភិវឌ្ឍ
            </h3>
            <p className="text-xs text-slate-500 font-sans tracking-wide">
              {activeItem.englishTitle}
            </p>

            {/* Official Formal Announcement Box */}
            <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl text-left text-xs text-slate-600 leading-relaxed space-y-1.5">
              <span className="font-bold text-slate-800 block">សេចក្តីជូនដំណឹងផ្លូវការ៖</span>
              <p>
                ប្រព័ន្ធគ្រប់គ្រងសាលាចំណេះទូទៅ អ.អេស.អ សូមជម្រាបជូនថា មុខងារនេះកំពុងស្ថិតក្នុងដំណាក់កាលអភិវឌ្ឍ និងរៀបចំបច្ចេកវិទ្យាដើម្បីភ្ជាប់ទិន្នន័យជាក់ស្តែង។ ប្រព័ន្ធនឹងដាក់ឱ្យដំណើរការជាផ្លូវការក្នុងពេលឆាប់ៗខាងមុខនេះ។
              </p>
            </div>

            {/* Scope / Planned Details */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 text-left text-xs">
              <span className="font-bold text-slate-700 block mb-0.5">ទំហំការងារ និងមុខងារគ្រោងនឹងដាក់ឱ្យប្រើប្រាស់៖</span>
              <p className="text-slate-500">{activeItem.description}</p>
            </div>

            {/* Action Buttons */}
            <div className="pt-2 flex gap-2">
              <button
                onClick={() => setActiveItem(null)}
                className="flex-1 bg-[#0B3673] hover:bg-[#072552] text-white py-2.5 rounded-xl text-xs sm:text-sm font-bold transition shadow-sm flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>ទទួលជ្រាបជាផ្លូវការ (Acknowledge)</span>
              </button>
              <button
                onClick={() => setActiveItem(null)}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs sm:text-sm font-semibold transition"
              >
                បិទ (Close)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
