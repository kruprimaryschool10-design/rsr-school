import React, { useState, useEffect } from 'react';
import SchoolBrandBanner from './SchoolBrandBanner';
import DirectorPortalView from './DirectorPortalView';
import TeacherPortalView from './TeacherPortalView';
import MyClassView from './MyClassView';
import StudentManagementView from './StudentManagementView';
import { isUserDirector, getStoredTeachers } from '../data/schoolData';
import { 
  Building2, 
  BookOpen, 
  GraduationCap, 
  Monitor, 
  Library, 
  Home, 
  BarChart3, 
  FileCheck, 
  Briefcase, 
  Grid, 
  LogOut, 
  ChevronRight, 
  X, 
  CheckCircle2, 
  Clock, 
  Users, 
  Award,
  Sparkles,
  ShieldCheck,
  ShieldAlert,
  Lock,
  User,
  ArrowRight,
  Languages,
  Layers,
  ArrowUpRight
} from 'lucide-react';

export default function DirectorDashboard({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState('home');
  const [selectedPlatform, setSelectedPlatform] = useState(null);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [activePortal, setActivePortal] = useState(null);
  const [permissionDeniedModal, setPermissionDeniedModal] = useState(false);

  // Retrieve up-to-date user profile with photo from getStoredTeachers() in localStorage
  const [currentUserProfile, setCurrentUserProfile] = useState(() => {
    try {
      const stored = getStoredTeachers();
      const matched = stored.find(t => 
        (user?.id && t.id === user.id) ||
        (user?.username && t.username && t.username.toLowerCase() === user.username.toLowerCase()) ||
        (!user && (t.isDirector || t.username === 'director_rsr123'))
      );
      if (matched) {
        return { ...user, ...matched };
      }
    } catch (e) {
      console.error(e);
    }
    return user || {
      name: 'រិន សារ៉ន',
      englishName: 'RIN SARORN',
      username: 'director_rsr123',
      role: 'Director',
      classRole: 'នាយកសាលា',
      photo: null
    };
  });

  // Keep user profile and photo in sync in real-time
  useEffect(() => {
    const syncProfile = () => {
      try {
        const stored = getStoredTeachers();
        const matched = stored.find(t => 
          (user?.id && t.id === user.id) ||
          (user?.username && t.username && t.username.toLowerCase() === user.username.toLowerCase()) ||
          (!user && (t.isDirector || t.username === 'director_rsr123'))
        );
        if (matched) {
          setCurrentUserProfile(prev => ({ ...prev, ...matched }));
        }
      } catch (e) {
        console.error(e);
      }
    };

    window.addEventListener('rsr_teachers_updated', syncProfile);
    window.addEventListener('rsr_current_user_updated', syncProfile);
    window.addEventListener('storage', syncProfile);
    return () => {
      window.removeEventListener('rsr_teachers_updated', syncProfile);
      window.removeEventListener('rsr_current_user_updated', syncProfile);
      window.removeEventListener('storage', syncProfile);
    };
  }, [user]);

  const isTeacher = !isUserDirector(currentUserProfile || user);

  // The 4 platforms requested by user (Director, Teachers, Library, Meeting & Feedback)
  const platforms = [
    {
      id: 'director',
      title: 'ថ្នាលនាយក/នាយិកាសាលារៀន',
      englishTitle: 'School Principal & Director Portal',
      englishCategory: 'EXECUTIVE & ADMINISTRATION',
      description: 'ការគ្រប់គ្រងរដ្ឋបាលទូទៅ របាយការណ៍សាលា គណនីគ្រូ និងសិស្សានុសិស្ស',
      icon: (
        <svg viewBox="0 0 24 24" className="w-6 h-6 sm:w-7 sm:h-7 stroke-[2.2]" fill="none" stroke="currentColor">
          <path d="M12 3L4 9v12h16V9l-8-6z" />
          <path d="M9 21V12h6v9" />
          <circle cx="12" cy="7" r="1.5" />
        </svg>
      ),
      iconGradient: 'bg-gradient-to-tr from-rose-600 via-pink-600 to-rose-500 text-white shadow-rose-500/30',
      ringColor: 'group-hover:ring-rose-100',
      topGradient: 'from-rose-500 via-pink-500 to-rose-600',
      ambientBg: 'bg-rose-500/15',
      accentBorder: 'hover:border-rose-400 hover:shadow-rose-500/20',
      badge: 'រដ្ឋបាល & គ្រប់គ្រង',
      badgeStyle: 'bg-rose-50 text-rose-700 border-rose-200',
      pulseDot: 'bg-rose-500',
      tags: ['៩ មុខងារស្នូល', 'ទិន្នន័យគ្រូ-សិស្ស']
    },
    {
      id: 'teacher',
      title: 'ថ្នាលគ្រូបង្រៀន',
      englishTitle: 'Teachers & Faculty Portal',
      englishCategory: 'FACULTY & CURRICULUM',
      description: 'កម្មវិធីសិក្សា កិច្ចតែងការបង្រៀន សៀវភៅគោល និងការគ្រប់គ្រងថ្នាក់រៀន',
      icon: <GraduationCap className="w-6 h-6 sm:w-7 sm:h-7 stroke-[2.2]" />,
      iconGradient: 'bg-gradient-to-tr from-blue-700 via-indigo-600 to-sky-500 text-white shadow-blue-500/30',
      ringColor: 'group-hover:ring-blue-100',
      topGradient: 'from-blue-500 via-indigo-500 to-sky-500',
      ambientBg: 'bg-blue-500/15',
      accentBorder: 'hover:border-blue-400 hover:shadow-blue-500/20',
      badge: 'គរុកោសល្យ & បង្រៀន',
      badgeStyle: 'bg-blue-50 text-blue-700 border-blue-200',
      pulseDot: 'bg-blue-500',
      tags: ['កិច្ចតែងការ', 'សៀវភៅគោល', 'គ្រប់គ្រងថ្នាក់']
    },
    {
      id: 'library',
      title: 'ថ្នាលបណ្ណាល័យ',
      englishTitle: 'School Digital Library Portal',
      englishCategory: 'DIGITAL RESOURCES',
      description: 'បណ្ណាល័យឌីជីថល សៀវភៅអានអេឡិចត្រូនិច និងឯកសារស្រាវជ្រាវគរុកោសល្យ',
      icon: <Library className="w-6 h-6 sm:w-7 sm:h-7 stroke-[2.2]" />,
      iconGradient: 'bg-gradient-to-tr from-emerald-600 via-teal-600 to-green-500 text-white shadow-emerald-500/30',
      ringColor: 'group-hover:ring-emerald-100',
      topGradient: 'from-emerald-500 via-teal-500 to-green-500',
      ambientBg: 'bg-emerald-500/15',
      accentBorder: 'hover:border-emerald-400 hover:shadow-emerald-500/20',
      badge: 'បណ្ណាល័យឌីជីថល',
      badgeStyle: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      pulseDot: 'bg-emerald-500',
      tags: ['E-Books', 'ឯកសារស្រាវជ្រាវ']
    },
    {
      id: 'meeting',
      title: 'ថ្នាលប្រជុំបច្ចេកទេស និងសំណូមពរ',
      englishTitle: 'Technical Meeting & Feedback Portal',
      englishCategory: 'FACULTY COLLABORATION',
      description: 'ការប្រជុំបច្ចេកទេស ការចែករំលែកវិធីសាស្ត្របង្រៀន និងការទទួលសំណូមពរពីគ្រូ-បុគ្គលិក',
      icon: <Users className="w-6 h-6 sm:w-7 sm:h-7 stroke-[2.2]" />,
      iconGradient: 'bg-gradient-to-tr from-teal-700 via-cyan-600 to-blue-600 text-white shadow-teal-500/30',
      ringColor: 'group-hover:ring-teal-100',
      topGradient: 'from-teal-500 via-cyan-500 to-blue-500',
      ambientBg: 'bg-teal-500/15',
      accentBorder: 'hover:border-teal-400 hover:shadow-teal-500/20',
      badge: 'បច្ចេកទេស & សំណូមពរ',
      badgeStyle: 'bg-teal-50 text-teal-700 border-teal-200',
      pulseDot: 'bg-teal-500',
      tags: ['របៀបវារៈ', 'សំណូមពរគ្រូ']
    }
  ];

  return (
    <div className="min-h-screen bg-[#f1f5f9] flex flex-col justify-between font-khmer pb-20 lg:pb-10 selection:bg-[#0B3673] selection:text-white">
      {/* 1. TOP HEADER BAR */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-xs px-4 sm:px-6 lg:px-8 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          {/* Left: School Logo & Title */}
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full p-0.5 bg-gradient-to-tr from-amber-400 to-yellow-200 shadow-sm flex items-center justify-center shrink-0">
              <img 
                src="./logo.png" 
                alt="RSR Logo" 
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-[#0B3673] text-sm sm:text-base lg:text-lg leading-tight">
                  សាលាចំណេះទូទៅ អ.អេស.អ
                </span>
                <span className="bg-[#dc2626] text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-2xs">
                  ប្រព័ន្ធគ្រប់គ្រង
                </span>
              </div>
              <p className="font-sans font-semibold text-[#1e40af] text-[10px] sm:text-xs tracking-wider uppercase mt-0.5">
                R.S.R GENERAL EDUCATION SCHOOL
              </p>
            </div>
          </div>

          {/* Desktop Navigation Tabs (Header) */}
          <nav className="hidden lg:flex items-center gap-1 bg-slate-100/90 p-1 rounded-xl border border-slate-200">
            <button
              onClick={() => { setActivePortal(null); setActiveTab('home'); }}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'home' && !activePortal ? 'bg-[#0B3673] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>📚</span>
              <span>ទំព័រដើម</span>
            </button>
            <button
              onClick={() => setActiveTab('students')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'students' ? 'bg-[#0B3673] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>👥</span>
              <span>បញ្ជីសិស្ស</span>
            </button>
            <button
              onClick={() => setActiveTab('myclass')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'myclass' ? 'bg-[#0B3673] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>🏫</span>
              <span>ថ្នាក់ខ្ញុំ</span>
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'settings' ? 'bg-[#0B3673] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>⚙️</span>
              <span>ការកំណត់</span>
            </button>
          </nav>

          {/* Right: User Profile (Director or Teacher) */}
          <div className="relative flex items-center gap-2 sm:gap-3">
            <div className="hidden sm:flex flex-col text-right">
              <span className="text-xs font-bold text-slate-800">
                {currentUserProfile?.name || (isTeacher ? 'គ្រូបង្រៀន' : 'រិន សារ៉ន')}
              </span>
              <span className="text-[10px] text-slate-500 font-sans">{currentUserProfile?.username || (isTeacher ? '' : 'director_rsr123')}</span>
            </div>

            <button
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className="flex flex-col items-center group focus:outline-none"
              title={isTeacher ? 'គណនីគ្រូបង្រៀន' : 'គណនីនាយកសាលា'}
            >
              <div className="relative w-10 h-10 rounded-full border-2 border-[#0B3673] overflow-hidden bg-slate-100 shadow-sm flex items-center justify-center group-hover:ring-2 group-hover:ring-blue-400 transition shrink-0">
                {currentUserProfile?.photo ? (
                  <img
                    src={currentUserProfile.photo}
                    alt={currentUserProfile.name || 'Profile'}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      // fallback if image path missing
                      e.target.style.display = 'none';
                      if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                    }}
                  />
                ) : null}
                <div 
                  className="w-full h-full bg-gradient-to-tr from-[#0B3673] via-blue-700 to-sky-500 flex items-center justify-center text-white"
                  style={{ display: currentUserProfile?.photo ? 'none' : 'flex' }}
                >
                  {isTeacher ? (
                    <User className="w-5 h-5 text-white" />
                  ) : (
                    <span className="text-sm">👑</span>
                  )}
                </div>
              </div>
              <span className={`text-white text-[9px] font-bold px-2 py-0.5 rounded-full -mt-2 shadow-xs border border-white z-10 whitespace-nowrap ${
                isTeacher ? 'bg-emerald-600' : 'bg-[#0B3673]'
              }`}>
                {isTeacher ? 'គ្រូបង្រៀន' : 'នាយកសាលា'}
              </span>
            </button>

            {/* Profile Dropdown Menu */}
            {showProfileMenu && (
              <div className="absolute right-0 top-12 w-64 bg-white rounded-2xl shadow-2xl border border-slate-200 p-4 z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
                  <div className="relative w-11 h-11 rounded-2xl overflow-hidden border border-slate-200 shrink-0 bg-slate-100 flex items-center justify-center shadow-xs">
                    {currentUserProfile?.photo ? (
                      <img 
                        src={currentUserProfile.photo} 
                        alt={currentUserProfile.name || 'Profile'} 
                        className="w-full h-full object-cover" 
                      />
                    ) : (
                      <div className={`w-full h-full flex items-center justify-center font-bold text-sm ${
                        isTeacher ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-[#0B3673]'
                      }`}>
                        {isTeacher ? (currentUserProfile?.name?.charAt(0) || 'គ្រូ') : '👑'}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="font-bold text-slate-800 text-xs truncate">
                      {currentUserProfile?.name || (isTeacher ? 'គ្រូបង្រៀន' : 'រិន សារ៉ន')}
                    </h4>
                    <p className="text-[11px] text-slate-500 font-sans truncate">{currentUserProfile?.username || (isTeacher ? '' : 'director_rsr123')}</p>
                    <span className={`inline-block mt-0.5 text-[9px] px-2 py-0.5 rounded-full font-semibold ${
                      currentUserProfile?.isCreator
                        ? 'bg-indigo-100 text-indigo-800'
                        : isTeacher ? 'bg-blue-100 text-blue-800' : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {currentUserProfile?.isCreator
                        ? '💻 អ្នកបង្កើតប្រព័ន្ធ'
                        : isTeacher ? (currentUserProfile?.classRole || 'គ្រូបន្ទុកថ្នាក់') : 'សិទ្ធិគ្រប់គ្រងពេញលេញ'}
                    </span>
                  </div>
                </div>

                <div className="py-2.5 space-y-1.5 text-xs text-slate-600">
                  <div className="flex items-center justify-between py-1 px-2 rounded-lg bg-slate-50">
                    <span>តួនាទី:</span>
                    <strong className="text-[#0B3673]">
                      {currentUserProfile?.isCreator
                        ? 'គ្រូបង្រៀន & អ្នកបង្កើតប្រព័ន្ធ'
                        : isTeacher ? `គ្រូបង្រៀន (${currentUserProfile?.classRole || 'Teacher'})` : 'នាយកសាលា • គ្រូបង្រៀន'}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between py-1 px-2 rounded-lg bg-slate-50">
                    <span>ឆ្នាំសិក្សា:</span>
                    <strong>២០២៦ - ២០២៧</strong>
                  </div>
                </div>

                <button
                  onClick={onLogout}
                  className="w-full mt-2 pt-2 border-t border-slate-100 flex items-center justify-center gap-2 text-xs font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 py-2 rounded-xl transition"
                >
                  <LogOut className="w-4 h-4" />
                  <span>ចាកចេញពីគណនី (Log Out)</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* 2. MAIN BODY CONTAINER */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-2.5 sm:px-6 lg:px-8 py-3.5 sm:py-6 space-y-4 sm:space-y-6">
        {activePortal === 'director' ? (
          <DirectorPortalView onBack={() => setActivePortal(null)} />
        ) : activePortal === 'teacher' ? (
          <TeacherPortalView onBack={() => setActivePortal(null)} user={currentUserProfile || user} />
        ) : activeTab === 'myclass' ? (
          <MyClassView onBack={() => setActiveTab('home')} user={currentUserProfile || user} />
        ) : activeTab === 'students' ? (
          <StudentManagementView onBack={() => setActiveTab('home')} user={currentUserProfile || user} />
        ) : (
          <>
            {/* RSR School Branding Banner */}
            <SchoolBrandBanner />

            {/* 3. PLATFORM CARDS SECTION (4 Main Platforms) */}
            <div>
              {/* Cards Grid: 2 Columns on Mobile (១ជួរ ២មុខងារ), 4 Columns on Computer (១ជួរ ៤មុខងារ) */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5">
                {platforms.map((platform) => {
                  const isRestrictedForTeacher = platform.id === 'director' && isTeacher;

                  return (
                    <div
                      key={platform.id}
                      onClick={() => {
                        if (isRestrictedForTeacher) {
                          setPermissionDeniedModal(true);
                          return;
                        }
                        if (platform.id === 'director') {
                          setActivePortal('director');
                        } else if (platform.id === 'teacher') {
                          setActivePortal('teacher');
                        } else {
                          setSelectedPlatform(platform);
                        }
                      }}
                      className={`group relative bg-white hover:bg-gradient-to-b hover:from-white hover:to-slate-50/70 active:scale-[0.98] rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 lg:p-6 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] hover:shadow-[0_20px_40px_-8px_rgba(11,54,115,0.18)] border border-slate-200/90 ${
                        isRestrictedForTeacher
                          ? 'hover:border-rose-300'
                          : platform.accentBorder
                      } transition-all duration-300 cursor-pointer flex flex-col justify-between overflow-hidden`}
                    >
                      {/* Top glowing ambient gradient line */}
                      <div className={`absolute top-0 inset-x-0 h-1 sm:h-1.5 bg-gradient-to-r ${platform.topGradient} opacity-0 group-hover:opacity-100 transition-opacity duration-300`} />

                      {/* Soft ambient background glow on hover */}
                      <div className={`absolute -right-4 -bottom-4 w-24 h-24 sm:w-32 sm:h-32 rounded-full ${platform.ambientBg} blur-2xl opacity-0 group-hover:opacity-60 transition-opacity duration-500 pointer-events-none`} />

                      <div>
                        {/* Top row of card: 3D Gradient Icon + Floating Badge */}
                        <div className="flex items-center justify-between gap-2 mb-2.5 sm:mb-3.5">
                          {/* 3D Gradient Icon Container */}
                          <div className={`w-10 h-10 sm:w-13 sm:h-13 lg:w-14 lg:h-14 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 shadow-md ${platform.iconGradient} group-hover:scale-110 group-hover:rotate-1 transition-all duration-300 ring-4 ring-slate-50 ${platform.ringColor}`}>
                            <div className="scale-90 sm:scale-100 flex items-center justify-center">
                              {platform.icon}
                            </div>
                          </div>

                          {/* Floating Status Badge */}
                          <span className={`text-[8px] sm:text-[10px] lg:text-[11px] font-semibold px-2 sm:px-2.5 py-0.5 rounded-full border shadow-2xs flex items-center gap-1.5 shrink-0 ${
                            isRestrictedForTeacher
                              ? 'bg-rose-50 text-rose-700 border-rose-300 font-bold'
                              : platform.badgeStyle
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${isRestrictedForTeacher ? 'bg-rose-500 animate-pulse' : platform.pulseDot}`} />
                            <span className="truncate max-w-[85px] sm:max-w-none">
                              {isRestrictedForTeacher ? '🔒 នាយកសាលា' : platform.badge}
                            </span>
                          </span>
                        </div>

                        {/* English Category Tag */}
                        <span className="text-[8px] sm:text-[10px] font-bold text-slate-400 font-sans tracking-wider uppercase block truncate">
                          {platform.englishCategory}
                        </span>

                        {/* Title in Ultra-Readable Bold Khmer Font */}
                        <h4 className="text-xs sm:text-base lg:text-lg font-bold text-slate-900 group-hover:text-[#0B3673] transition-colors leading-tight sm:leading-snug mt-1 line-clamp-2 min-h-[2rem] sm:min-h-0">
                          {platform.title}
                        </h4>

                        {/* English Title - Fully visible without arbitrary clipping */}
                        <p className="text-[9px] sm:text-xs text-slate-400 font-sans mt-0.5 tracking-wide truncate">
                          {platform.englishTitle}
                        </p>

                        {/* Quick Feature Chips */}
                        <div className="flex flex-wrap gap-1 mt-2">
                          {platform.tags.map((tag, idx) => (
                            <span key={idx} className="text-[8px] sm:text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-slate-100/90 text-slate-600 border border-slate-200/60 truncate">
                              {tag}
                            </span>
                          ))}
                        </div>

                        {/* Description on sm+ screens */}
                        <p className="text-[10px] sm:text-xs text-slate-500 mt-2 leading-relaxed line-clamp-2 hidden sm:block">
                          {platform.description}
                        </p>
                      </div>

                      {/* Bottom Action Row */}
                      <div className="mt-3 sm:mt-4 pt-2.5 sm:pt-3 border-t border-slate-100 flex items-center justify-between text-[10px] sm:text-xs">
                        {/* Status indicator on the left */}
                        <div className="flex items-center gap-1.5 font-medium">
                          {(platform.id === 'director' || platform.id === 'teacher') ? (
                            <>
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                              <span className="text-[9px] sm:text-[10px] font-semibold text-emerald-700">ដំណើរការ</span>
                            </>
                          ) : (
                            <>
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                              <span className="text-[9px] sm:text-[10px] font-semibold text-amber-700">មកដល់ឆាប់ៗ</span>
                            </>
                          )}
                        </div>

                        {/* Action Link / Button on the right */}
                        {isRestrictedForTeacher ? (
                          <div className="flex items-center gap-1 text-rose-600 font-bold px-2 py-1 rounded-full bg-rose-50 border border-rose-200 text-[9px] sm:text-xs shrink-0">
                            <Lock className="w-3 h-3" />
                            <span>សិទ្ធិនាយកសាលា</span>
                          </div>
                        ) : (platform.id === 'director' || platform.id === 'teacher') ? (
                          <div className="flex items-center gap-1 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl bg-slate-100 group-hover:bg-[#0B3673] group-hover:text-white text-[#0B3673] font-bold text-[10px] sm:text-xs transition-all duration-300 shadow-2xs group-hover:shadow-md shrink-0">
                            <span>ចូលប្រើ</span>
                            <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform stroke-[2.5]" />
                          </div>
                        ) : (
                          <div className="flex items-center gap-1 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl bg-amber-50 group-hover:bg-amber-100 text-amber-800 font-bold text-[10px] sm:text-xs transition-all duration-300 shadow-2xs shrink-0 border border-amber-200/80">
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
          </>
        )}
      </main>

      {/* 4. BOTTOM NAVIGATION TAB BAR (Only on Mobile screens < lg) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] px-2 py-1.5">
        <div className="max-w-md mx-auto grid grid-cols-4 gap-1 text-center">
          {/* Tab 1: Home (Active) */}
          <button
            onClick={() => { setActivePortal(null); setActiveTab('home'); }}
            className={`flex flex-col items-center py-1 px-1 rounded-xl transition ${
              activeTab === 'home' && !activePortal ? 'text-blue-600 font-bold' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <div className="relative">
              <span className="text-xl">📚</span>
              {activeTab === 'home' && !activePortal && (
                <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-blue-600" />
              )}
            </div>
            <span className="text-[11px] mt-0.5 font-medium">ទំព័រដើម</span>
          </button>

          {/* Tab 2: Students (បញ្ជីសិស្ស) */}
          <button
            onClick={() => setActiveTab('students')}
            className={`flex flex-col items-center py-1 px-1 rounded-xl transition ${
              activeTab === 'students' ? 'text-blue-600 font-bold' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <span className="text-xl">👥</span>
            <span className="text-[11px] mt-0.5 font-medium">បញ្ជីសិស្ស</span>
          </button>

          {/* Tab 3: My Class (ថ្នាក់ខ្ញុំ) */}
          <button
            onClick={() => setActiveTab('myclass')}
            className={`flex flex-col items-center py-1 px-1 rounded-xl transition ${
              activeTab === 'myclass' ? 'text-blue-600 font-bold' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <span className="text-xl">🏫</span>
            <span className="text-[11px] mt-0.5 font-medium">ថ្នាក់ខ្ញុំ</span>
          </button>

          {/* Tab 4: Settings (ការកំណត់) */}
          <button
            onClick={() => setActiveTab('settings')}
            className={`flex flex-col items-center py-1 px-1 rounded-xl transition ${
              activeTab === 'settings' ? 'text-blue-600 font-bold' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <span className="text-xl">⚙️</span>
            <span className="text-[11px] mt-0.5 font-medium">ការកំណត់</span>
          </button>
        </div>
      </nav>

      {/* 5. INTERACTIVE PLATFORM DETAIL MODAL (Official Coming Soon Notice) */}
      {selectedPlatform && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="fixed inset-0" onClick={() => setSelectedPlatform(null)} />
          <div className="relative bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl z-10 animate-in zoom-in-95 duration-150 overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3.5">
                <div className={`w-13 h-13 rounded-2xl flex items-center justify-center ${selectedPlatform.iconGradient}`}>
                  {selectedPlatform.icon}
                </div>
                <div>
                  <h3 className="font-bold text-lg sm:text-xl text-[#0B3673]">
                    {selectedPlatform.title}
                  </h3>
                  <p className="text-xs text-slate-400 font-sans">{selectedPlatform.englishTitle}</p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedPlatform(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content Details: Official Formal Coming Soon Notice */}
            <div className="mt-5 space-y-4">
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
                  មុខងារ <strong className="text-[#0B3673]">«{selectedPlatform.title}»</strong> នឹងមកដល់ក្នុងពេលឆាប់ៗខាងមុខនេះ។ បច្ចុប្បន្ន មុខងារនេះកំពុងតែស្ថិតក្នុងដំណើរការរៀបចំ និងអភិវឌ្ឍយ៉ាងយកចិត្តទុកដាក់ដោយក្រុមការងារបច្ចេកវិទ្យា ដើម្បីធានាបាននូវគុណភាព ប្រសិទ្ធភាពការងារ និងបទដ្ឋានគរុកោសល្យត្រឹមត្រូវសម្រាប់សាលាចំណេះទូទៅ អ.អេស.អ។
                </p>

                <p className="text-[11px] sm:text-xs text-amber-800/90 italic">
                  * គណៈគ្រប់គ្រងសាលានឹងធ្វើការប្រកាសជូនដំណឹងជាផ្លូវការ នៅពេលដែលមុខងារនេះត្រូវបានដាក់ឱ្យដំណើរការពេញលេញ។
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
                  <span className="text-slate-500 font-medium block">ការកំណត់សិទ្ធិប្រើប្រាស់</span>
                  <span className="text-[#0B3673] font-bold flex items-center gap-1 mt-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-blue-600" /> គណៈគ្រប់គ្រង & គ្រូបង្រៀន
                  </span>
                </div>
              </div>

              {/* Planned Scope */}
              <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/70 text-xs">
                <span className="font-bold text-slate-800 block mb-1">
                  ទំហំការងារ និងមុខងារគ្រោងនឹងដាក់ឱ្យប្រើប្រាស់៖
                </span>
                <p className="text-slate-600 leading-relaxed font-normal">{selectedPlatform.description}</p>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex gap-2.5">
                <button
                  onClick={() => setSelectedPlatform(null)}
                  className="flex-1 bg-[#0B3673] hover:bg-[#072552] text-white py-3 rounded-xl text-xs sm:text-sm font-bold transition shadow-sm flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>ទទួលជ្រាបជាផ្លូវការ (Acknowledge)</span>
                </button>
                <button
                  onClick={() => setSelectedPlatform(null)}
                  className="px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs sm:text-sm font-semibold transition"
                >
                  បិទ (Close)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. TAB CONTENT PREVIEW MODAL (Official Formal Notice) */}
      {activeTab !== 'home' && activeTab !== 'myclass' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="fixed inset-0" onClick={() => setActiveTab('home')} />
          <div className="relative bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl z-10 animate-in zoom-in-95 duration-150 text-center space-y-3.5">
            <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto text-2xl shadow-inner border border-amber-200">
              {activeTab === 'students' && '👥'}
              {activeTab === 'myclass' && '🏫'}
              {activeTab === 'settings' && '⚙️'}
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              <span>មកដល់ឆាប់ៗ • COMING SOON</span>
            </div>

            <h3 className="font-bold text-lg sm:text-xl text-slate-900">
              មុខងារ «{activeTab === 'students' ? 'បញ្ជីសិស្ស' : activeTab === 'myclass' ? 'ថ្នាក់ខ្ញុំ' : 'ការកំណត់'}» កំពុងតែអភិវឌ្ឍ
            </h3>

            <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl text-left text-xs text-slate-600 leading-relaxed space-y-1.5">
              <span className="font-bold text-slate-800 block">សេចក្តីជូនដំណឹងផ្លូវការ៖</span>
              <p>
                ប្រព័ន្ធគ្រប់គ្រងសាលាចំណេះទូទៅ អ.អេស.អ សូមជម្រាបជូនថា មុខងារនេះកំពុងស្ថិតក្នុងដំណាក់កាលអភិវឌ្ឍ និងរៀបចំបច្ចេកវិទ្យាដើម្បីភ្ជាប់ទិន្នន័យជាក់ស្តែង។ ប្រព័ន្ធនឹងដាក់ឱ្យដំណើរការជាផ្លូវការក្នុងពេលឆាប់ៗខាងមុខនេះ។
              </p>
            </div>

            <button
              onClick={() => setActiveTab('home')}
              className="w-full bg-[#0B3673] hover:bg-[#072552] text-white py-2.5 rounded-xl text-xs sm:text-sm font-bold transition shadow-sm"
            >
              ត្រឡប់មកទំព័រដើមវិញ (Back to Home)
            </button>
          </div>
        </div>
      )}

      {/* 7. PERMISSION DENIED MODAL FOR TEACHERS */}
      {permissionDeniedModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="fixed inset-0" onClick={() => setPermissionDeniedModal(false)} />
          <div className="relative bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl z-10 animate-in zoom-in-95 duration-150 text-center">
            <div className="w-14 h-14 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-3 shadow-inner">
              <Lock className="w-7 h-7 stroke-[2.2]" />
            </div>

            <h3 className="text-lg sm:text-xl font-bold text-slate-900 mb-1.5 tracking-tight">
              ការកំណត់សិទ្ធិចូលប្រើប្រាស់
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
              មុខងារ <strong className="text-rose-600">«ថ្នាលនាយក/នាយិកាសាលារៀន»</strong> ត្រូវបានរក្សាទុកសម្រាប់តែគណនីនាយក/នាយិកាសាលាតែប៉ុណ្ណោះ!
            </p>

            <div className="my-4 p-3.5 bg-blue-50/80 rounded-2xl border border-blue-100 text-left text-xs space-y-1.5">
              <span className="font-bold text-blue-900 block">
                លោកគ្រូ/អ្នកគ្រូ ({user?.name || user?.username}) អាចចូលប្រើប្រាស់មុខងារផ្សេងៗទាំងអស់ដូចជា៖
              </span>
              <div className="grid grid-cols-1 gap-1.5 text-blue-800 font-medium pl-1">
                <span>✓ ថ្នាលគ្រូបង្រៀន (Teachers & Faculty)</span>
                <span>✓ ថ្នាលបណ្ណាល័យ (Digital Library)</span>
                <span>✓ ថ្នាលប្រជុំបច្ចេកទេស និងសំណូមពរ (Meeting & Feedback)</span>
              </div>
            </div>

            <button
              onClick={() => setPermissionDeniedModal(false)}
              className="w-full bg-[#0B3673] hover:bg-[#072552] text-white font-bold py-2.5 px-4 rounded-xl text-xs sm:text-sm transition shadow-sm"
            >
              យល់ព្រម (OK)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
