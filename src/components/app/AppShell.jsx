import React, { useState, useEffect, useCallback, useRef, lazy, Suspense } from 'react';
import {
  Home,
  Users,
  CalendarCheck,
  Award,
  Calendar,
  DollarSign,
  CreditCard,
  UserCog,
  Settings,
  School,
  LogOut,
  ChevronDown,
  ChevronLeft,
  Menu,
  X,
  Crown,
  Laptop,
  BarChart3,
  BookOpenCheck,
  Bell,
  Library,
  CalendarDays,
  MessageSquare,
  Search,
  LayoutGrid,
  Globe,
  WifiOff
} from 'lucide-react';
import {
  getAllClasses,
  getStoredTeachers,
  getSchoolSettings,
  getStoredAnnouncements,
  getStoredAttendance,
  getStoredMessages,
  getStoredTeachingLogs,
  getStoredLeaveRequests,
  getTuitionDueStudents,
  getTodayISO,
  getAttendanceSummaryForClasses,
  isUserDirector,
  isUserDeveloper,
  isClassAssignedToTeacher,
  subscribeToSchoolData,
  toKhmerNum
} from '../../data/schoolData';
import { subscribeSyncState, clearSyncMessage } from '../../services/cloudSession';
import OverviewView from './OverviewView';
import GlobalSearchModal from './GlobalSearchModal';
import LocationGateBanner from './LocationGateBanner';

// Lazy-load secondary modules for fast mobile loading & smaller initial bundle
const ClassesView = lazy(() => import('./ClassesView'));
const StudentsView = lazy(() => import('./StudentsView'));
const AttendanceView = lazy(() => import('./AttendanceView'));
const GradesView = lazy(() => import('./GradesView'));
const TimetableView = lazy(() => import('./TimetableView'));
const TuitionView = lazy(() => import('./TuitionView'));
const IdCardsView = lazy(() => import('./IdCardsView'));
const AnalyticsView = lazy(() => import('./AnalyticsView'));
const TeachingLogsView = lazy(() => import('./TeachingLogsView'));
const LibraryView = lazy(() => import('./LibraryView'));
const CalendarView = lazy(() => import('./CalendarView'));
const CertificatesView = lazy(() => import('./CertificatesView'));
const MessagesView = lazy(() => import('./MessagesView'));
const SeatingView = lazy(() => import('./SeatingView'));
const SettingsView = lazy(() => import('./SettingsView'));
const TeacherListView = lazy(() => import('../TeacherListView'));

const PAGE_TITLES_KM = {
  overview: 'ទំព័រដើម',
  classes: 'ថ្នាក់រៀនទាំងអស់',
  students: 'បញ្ជីសិស្ស',
  attendance: 'វត្តមានប្រចាំថ្ងៃ',
  grades: 'ពិន្ទុ & ការប្រឡង',
  timetable: 'កាលវិភាគបង្រៀន',
  tuition: 'បង់ថ្លៃសិក្សា',
  idcards: 'កាតសិស្ស & គ្រូ',
  analytics: 'តាមដាន & វិភាគ',
  lessons: 'ខ្លឹមសារមេរៀន',
  library: 'បណ្ណាល័យឯកសារ',
  exams: 'តេស្ត & ការប្រឡង',
  calendar: 'ប្រតិទិនសាលា',
  certificates: 'ប័ណ្ណសរសើរ & វិញ្ញាបនបត្រ',
  messages: 'សារ & សំណើ',
  seating: 'ប្លង់អង្គុយសិស្ស',
  teachers: 'គ្រូបង្រៀន & គណនី',
  settings: 'គណនីខ្ញុំ & ការកំណត់'
};

const PAGE_TITLES_EN = {
  overview: 'Home',
  classes: 'All Classes',
  students: 'Students',
  attendance: 'Attendance',
  grades: 'Grades & Exams',
  timetable: 'Timetable',
  tuition: 'Tuition Fees',
  idcards: 'ID Cards',
  analytics: 'Analytics',
  lessons: 'Daily Lessons',
  library: 'Document Library',
  exams: 'Exams & Quizzes',
  calendar: 'School Calendar',
  certificates: 'Certificates',
  messages: 'Messages',
  seating: 'Seating Chart',
  teachers: 'Staff & Accounts',
  settings: 'Profile & Settings'
};

// Primary Top Navbar items (EXACT match to MoEYS ថ្នាលបឋម: ទំព័រដើម / តាមដាន / ពិន្ទុ / កិច្ចការផ្ទះ!)
const PRIMARY_NAV = [
  { id: 'overview', label: 'ទំព័រដើម', labelEn: 'Home', icon: Home, iconColor: 'text-[#0a4a8a]' },
  { id: 'analytics', label: 'តាមដាន', labelEn: 'Analytics', icon: BarChart3, iconColor: 'text-[#5448c0]' },
  { id: 'grades', label: 'ពិន្ទុ', labelEn: 'Grades', icon: Award, iconColor: 'text-[#0f766e]' },
  { id: 'lessons', label: 'ខ្លឹមសារមេរៀន', labelEn: 'Lessons', icon: BookOpenCheck, iconColor: 'text-[#e85700]' }
];

export default function AppShell({ user, onLogout }) {
  const [activePage, setActivePage] = useState('overview');
  const [selectedClassId, setSelectedClassId] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const [sync, setSync] = useState({ status: 'ok', pending: false, message: '' });
  useEffect(() => subscribeSyncState(setSync), []);
  const [lang, setLang] = useState(() => localStorage.getItem('rsr_lang') || 'km');
  const dropdownRef = useRef(null);
  const notifRef = useRef(null);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const PAGE_TITLES = lang === 'en' ? PAGE_TITLES_EN : PAGE_TITLES_KM;
  const switchLang = nextLang => {
    setLang(nextLang);
    try { localStorage.setItem('rsr_lang', nextLang); } catch { /* ignore */ }
  };

  // Ctrl+K / Cmd+K instant global search shortcut
  useEffect(() => {
    const onKeyDown = e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(s => !s);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Live synced state across entire app
  const [teachers, setTeachers] = useState(() => getStoredTeachers());
  const [classes, setClasses] = useState(() => getAllClasses());
  const [settings, setSettings] = useState(() => getSchoolSettings());
  const [dataVersion, setDataVersion] = useState(0);
  const [readNotifIds, setReadNotifIds] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('rsr_read_notifications') || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  const markNotifRead = useCallback((id) => {
    setReadNotifIds(prev => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id].slice(-100);
      try {
        localStorage.setItem('rsr_read_notifications', JSON.stringify(next));
      } catch { /* ignore */ }
      return next;
    });
  }, []);

  const markAllAnnouncementsRead = useCallback((ids) => {
    if (!ids.length) return;
    setReadNotifIds(prev => {
      const set = new Set([...prev, ...ids]);
      const next = Array.from(set).slice(-100);
      try {
        localStorage.setItem('rsr_read_notifications', JSON.stringify(next));
      } catch { /* ignore */ }
      return next;
    });
  }, []);

  const syncAll = useCallback(() => {
    setTeachers(getStoredTeachers());
    setClasses(getAllClasses());
    setSettings(getSchoolSettings());
    setDataVersion(v => v + 1);
  }, []);

  useEffect(() => subscribeToSchoolData(syncAll), [syncAll]);

  // Close dropdowns on outside click
  useEffect(() => {
    const onDocClick = e => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const [devModeActive, setDevModeActive] = useState(() => {
    try {
      return sessionStorage.getItem('rsr_dev_mode_active') === '1';
    } catch {
      return false;
    }
  });

  const toggleDevMode = useCallback(() => {
    setDevModeActive(prev => {
      const next = !prev;
      try {
        if (next) sessionStorage.setItem('rsr_dev_mode_active', '1');
        else sessionStorage.removeItem('rsr_dev_mode_active');
      } catch { /* ignore */ }
      return next;
    });
    setProfileOpen(false);
    setMobileDrawerOpen(false);
    setActivePage('overview');
  }, []);

  const matchedProfile = teachers.find(
    t =>
      (user?.id && t.id === user.id) ||
      (user?.username && t.username && t.username.toLowerCase() === user.username.toLowerCase()) ||
      (!user && t.isDirector)
  );
  const currentUser = matchedProfile ? { ...user, ...matchedProfile } : user;
  const isPureDeveloperAccount = isUserDeveloper(currentUser);
  const canSwitchDeveloper = Boolean(
    !isPureDeveloperAccount &&
    (currentUser?.canSwitchDeveloper || String(currentUser?.username || '').toLowerCase() === 'ysotheany_rsr123')
  );
  const isDeveloper = Boolean(isPureDeveloperAccount || (canSwitchDeveloper && devModeActive));
  const isDirector = !isDeveloper && isUserDirector(currentUser);
  const isAdminView = isDeveloper || isDirector;

  // Exclude system Developer account from all staff headcounts, attendance, teaching logs & dropdowns!
  const staffTeachers = teachers.filter(t => !isUserDeveloper(t));

  const myAssignedClasses = classes.filter(c => isClassAssignedToTeacher(c, currentUser));
  const accessibleClasses = isAdminView ? classes : myAssignedClasses;

  // Enforce role-restricted pages
  useEffect(() => {
    if (!isAdminView && ['classes', 'teachers'].includes(activePage)) {
      setActivePage('overview');
    }
  }, [isAdminView, activePage]);

  const navigateTo = useCallback((page, classId = null) => {
    if (classId) setSelectedClassId(classId);
    setActivePage(page);
    setProfileOpen(false);
    setMobileDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const roleText = isDeveloper
    ? lang === 'en' ? 'Developer (Super Admin)' : 'Developer • អ្នកគ្រប់គ្រង'
    : isDirector
      ? lang === 'en' ? 'School Director' : 'នាយកសាលា'
      : lang === 'en' ? 'Teacher' : 'គ្រូបង្រៀន';

  const roleSub = isDirector
    ? myAssignedClasses.length > 0
      ? `${lang === 'en' ? 'Director' : 'នាយកសាលា'} - ${myAssignedClasses[0].name}`
      : lang === 'en' ? 'School Director' : 'នាយកសាលា'
    : myAssignedClasses.length > 0
      ? `${lang === 'en' ? 'Teacher' : 'គ្រូបង្រៀន'} - ${myAssignedClasses[0].name}`
      : roleText;

  // Desktop Profile Dropdown: ONLY secondary tools NOT already shown on the navbar or home shortcuts!
  const dropdownMenuItems = [
    { id: 'certificates', label: PAGE_TITLES.certificates, icon: Award, color: 'text-[#d4a017]' },
    { id: 'calendar', label: PAGE_TITLES.calendar, icon: CalendarDays, color: 'text-[#be123c]' },
    { id: 'messages', label: PAGE_TITLES.messages, icon: MessageSquare, color: 'text-[#0a4a8a]' },
    { id: 'seating', label: PAGE_TITLES.seating, icon: LayoutGrid, color: 'text-[#0d5ea8]' },
    ...(isAdminView
      ? [{ id: 'idcards', label: PAGE_TITLES.idcards, icon: CreditCard, color: 'text-[#15803d]' }]
      : [{ id: 'tuition', label: PAGE_TITLES.tuition, icon: DollarSign, color: 'text-[#5448c0]' }]),
    { id: 'settings', label: PAGE_TITLES.settings, icon: Settings, color: 'text-slate-600' }
  ];

  // Mobile Drawer: keep full list so phone users can reach every module cleanly
  const mobileMenuItems = [
    ...(isAdminView ? [{ id: 'classes', label: PAGE_TITLES.classes, icon: School, color: 'text-[#a21caf]' }] : []),
    { id: 'students', label: PAGE_TITLES.students, icon: Users, color: 'text-[#0077b6]' },
    { id: 'attendance', label: PAGE_TITLES.attendance, icon: CalendarCheck, color: 'text-[#b45309]' },
    { id: 'grades', label: PAGE_TITLES.grades, icon: Award, color: 'text-[#0f766e]' },
    { id: 'timetable', label: PAGE_TITLES.timetable, icon: Calendar, color: 'text-[#e85700]' },
    { id: 'tuition', label: PAGE_TITLES.tuition, icon: DollarSign, color: 'text-[#5448c0]' },
    ...(isAdminView ? [{ id: 'teachers', label: PAGE_TITLES.teachers, icon: UserCog, color: 'text-[#0284c7]' }] : []),
    { id: 'idcards', label: isAdminView ? PAGE_TITLES.idcards : lang === 'en' ? 'Student ID Cards' : 'កាតសិស្ស', icon: CreditCard, color: 'text-[#15803d]' },
    { id: 'library', label: PAGE_TITLES.library, icon: Library, color: 'text-[#b45309]' },
    { id: 'certificates', label: PAGE_TITLES.certificates, icon: Award, color: 'text-[#d4a017]' },
    { id: 'calendar', label: PAGE_TITLES.calendar, icon: CalendarDays, color: 'text-[#be123c]' },
    { id: 'messages', label: PAGE_TITLES.messages, icon: MessageSquare, color: 'text-[#0a4a8a]' },
    { id: 'seating', label: PAGE_TITLES.seating, icon: LayoutGrid, color: 'text-[#0d5ea8]' },
    { id: 'settings', label: PAGE_TITLES.settings, icon: Settings, color: 'text-slate-600' }
  ];

  // Live actionable notifications (Director vs Teacher)
  const notifications = (() => {
    const list = [];
    const todayISO = getTodayISO();
    const announcements = getStoredAnnouncements();

    if (isAdminView) {
      const unassigned = classes.filter(c => !c.teacher || c.teacher === 'គ្មានគ្រូបង្រៀន').length;
      if (unassigned > 0) {
        list.push({ id: 'n-unassigned', text: `មាន ${toKhmerNum(unassigned)} ថ្នាក់មិនទាន់ចាត់តាំងគ្រូ`, page: 'classes', tone: 'amber' });
      }
      const pendingMsgs = getStoredMessages().filter(m => m.status === 'pending').length;
      if (pendingMsgs > 0) {
        list.push({ id: 'n-msgs', text: `មានសារ/សំណើថ្មី ${toKhmerNum(pendingMsgs)} ពីគ្រូបង្រៀន`, page: 'messages', tone: 'rose' });
      }
      const attToday = getStoredAttendance()[todayISO] || {};
      const pendingApprovals = classes.reduce((sum, c) => {
        const keys = [c.id, `${c.id}__noon`, `${c.id}__pm`];
        return (
          sum +
          keys.filter(k => {
            const rec = attToday[k];
            return rec?.records && Object.keys(rec.records).length > 0 && rec.approval?.status !== 'approved';
          }).length
        );
      }, 0);
      if (pendingApprovals > 0) {
        list.push({ id: 'n-att-approve', text: `វត្តមាន ${toKhmerNum(pendingApprovals)} វេនរង់ចាំការឯកភាព`, page: 'attendance', tone: 'blue' });
      }
      const pendingLessons = getStoredTeachingLogs().filter(l => l.review?.status !== 'approved' && l.review?.status !== 'rejected').length;
      if (pendingLessons > 0) {
        list.push({ id: 'n-lessons-review', text: `ខ្លឹមសារមេរៀន ${toKhmerNum(pendingLessons)} រង់ចាំការពិនិត្យ`, page: 'lessons', tone: 'amber' });
      }
      const pendingLeaves = getStoredLeaveRequests().filter(l => l.status === 'pending').length;
      if (pendingLeaves > 0) {
        list.push({ id: 'n-leaves-review', text: `សំណើសុំច្បាប់ ${toKhmerNum(pendingLeaves)} រង់ចាំការអនុញ្ញាត`, page: 'attendance', tone: 'rose' });
      }
    } else {
      const myAtt = getAttendanceSummaryForClasses(accessibleClasses, todayISO);
      if (myAtt.totalClassesWithStudents > myAtt.markedClasses) {
        list.push({ id: 'n-att', text: `កុំភ្លេចកត់វត្តមានថ្ងៃនេះ (${toKhmerNum(myAtt.markedClasses)}/${toKhmerNum(myAtt.totalClassesWithStudents)} ថ្នាក់)`, page: 'attendance', tone: 'amber' });
      }
    }

    // Monthly tuition reminders: teachers see their own classes only.
    const dueInfo = getTuitionDueStudents(accessibleClasses, todayISO);
    if (dueInfo.overdue.length > 0) {
      const sampleNames = dueInfo.overdue.slice(0, 2).map(x => x.student.name).join(', ');
      list.push({
        id: 'n-tuition-overdue',
        text: `💵 ហួសថ្ងៃបង់ថ្លៃសិក្សា ${toKhmerNum(dueInfo.overdue.length)} នាក់ (${sampleNames}${dueInfo.overdue.length > 2 ? '...' : ''})`,
        page: 'tuition',
        tone: 'rose'
      });
    }
    if (dueInfo.dueToday.length > 0) {
      const sampleNames = dueInfo.dueToday.slice(0, 2).map(x => x.student.name).join(', ');
      list.push({
        id: 'n-tuition-today',
        text: `💵 ដល់ថ្ងៃបង់ថ្លៃសិក្សាថ្ងៃនេះ ${toKhmerNum(dueInfo.dueToday.length)} នាក់ (${sampleNames}${dueInfo.dueToday.length > 2 ? '...' : ''})`,
        page: 'tuition',
        tone: 'amber'
      });
    }
    if (dueInfo.dueSoon.length > 0) {
      list.push({
        id: 'n-tuition-soon',
        text: `💵 ជិតដល់ថ្ងៃបង់ថ្លៃសិក្សា (≤៣ ថ្ងៃ)៖ ${toKhmerNum(dueInfo.dueSoon.length)} នាក់`,
        page: 'tuition',
        tone: 'blue'
      });
    }

    announcements.slice(0, 3).forEach(a => {
      if (!readNotifIds.includes(a.id)) {
        list.push({ id: a.id, text: `📢 ${a.title}`, page: 'overview', tone: a.priority === 'urgent' ? 'rose' : 'slate', dismissible: true });
      }
    });
    return list;
  })();

  const dismissibleNotifIds = notifications.filter(n => n.dismissible).map(n => n.id);

  return (
    <div className="min-h-screen bg-[#f4f7fb] print:bg-white font-khmer text-[#1f2937] flex flex-col selection:bg-[#053463] selection:text-white">
      {/* ================================================================ */}
      {/* FIXED WHITE TOP NAVBAR (Matches ថ្នាលបឋម MoEYS PLP style!)       */}
      {/* ================================================================ */}
      {sync.message && (
        <div className="print-hide fixed bottom-4 left-1/2 -translate-x-1/2 z-[1500] w-[calc(100%-1.5rem)] max-w-md bg-rose-600 text-white rounded-2xl px-4 py-3 shadow-2xl flex items-center justify-between gap-3 text-xs font-bold">
          <span>{sync.message}</span>
          <button type="button" onClick={clearSyncMessage} aria-label="Close"><X className="w-4 h-4" /></button>
        </div>
      )}
      <header className="print-hide fixed top-0 inset-x-0 z-40 bg-white/98 backdrop-blur-md border-b border-[#e8edf5] shadow-[0_1px_4px_rgba(5,52,99,0.06)] h-16">
        <div className="w-full h-full px-3.5 sm:px-6 lg:px-[1.75cm] flex items-center justify-between gap-3">
          {/* Left: RSR School Brand (Logo + Name) */}
          <button
            onClick={() => navigateTo('overview')}
            className="flex items-center gap-2.5 text-left shrink-0 focus:outline-none group"
          >
            <img
              src="./logo.png"
              alt="RSR Logo"
              className="w-10 h-10 object-contain group-hover:scale-105 transition shrink-0"
            />
            <div className="leading-normal whitespace-nowrap overflow-visible">
              <div className="font-moul text-xs sm:text-sm text-[#053463] leading-[1.8] py-0.5">
                {settings.schoolNameKh}
              </div>
              <div className="text-[9px] sm:text-[10px] font-sans font-bold text-[#0d5ea8] tracking-wider uppercase">
                {settings.schoolNameEn}
              </div>
            </div>
          </button>

          {/* Center: Clean Single-Line Primary Links (Desktop) */}
          <nav className="hidden lg:flex items-center gap-1.5 shrink-0">
            {PRIMARY_NAV.map(item => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => navigateTo(item.id)}
                  className={`flex items-center gap-2 px-3.5 xl:px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap shrink-0 transition ${
                    isActive
                      ? 'bg-[#e6eef8] text-[#053463] font-bold'
                      : 'text-[#4b5563] hover:bg-[#f4f7fb] hover:text-[#053463]'
                  }`}
                >
                  <Icon className={`w-[18px] h-[18px] shrink-0 ${isActive ? 'text-[#053463]' : item.iconColor}`} />
                  <span>{lang === 'en' ? item.labelEn : item.label}</span>
                </button>
              );
            })}
            {isAdminView && (
              <button
                onClick={() => navigateTo('classes')}
                className={`flex items-center gap-2 px-3.5 xl:px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap shrink-0 transition ${
                  activePage === 'classes'
                    ? 'bg-[#e6eef8] text-[#053463] font-bold'
                    : 'text-[#4b5563] hover:bg-[#f4f7fb] hover:text-[#053463]'
                }`}
              >
                <School className={`w-[18px] h-[18px] shrink-0 ${activePage === 'classes' ? 'text-[#053463]' : 'text-[#a21caf]'}`} />
                <span>{lang === 'en' ? 'Classes' : 'ថ្នាក់រៀន'}</span>
              </button>
            )}
          </nav>

          {/* Right: Offline Pill + Search + Notification Bell + Circular Avatar + Dropdown */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {isOnline && (sync.pending || sync.status === 'error' || sync.status === 'auth') && (
              <span
                className={`inline-flex items-center px-2.5 py-1 rounded-full border text-[10px] font-bold shrink-0 ${
                  sync.status === 'error' || sync.status === 'auth'
                    ? 'bg-rose-50 text-rose-700 border-rose-300'
                    : 'bg-sky-50 text-sky-800 border-sky-200'
                }`}
              >
                {sync.status === 'auth'
                  ? lang === 'en' ? 'Please sign in again' : 'សូមចាកចេញ រួចចូលម្តងទៀត'
                  : sync.status === 'error'
                    ? lang === 'en' ? 'Not saved online' : 'មិនទាន់រក្សាទុកអនឡាញ'
                    : lang === 'en' ? 'Saving...' : 'កំពុងរក្សាទុក...'}
              </span>
            )}
            {!isOnline && (
              <span
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold shrink-0"
                title={lang === 'en' ? 'Working offline — data saved locally' : 'កំពុងប្រើ Offline — ទិន្នន័យរក្សាទុកក្នុងឧបករណ៍'}
              >
                <WifiOff className="w-3 h-3" />
                <span className="hidden sm:inline">{lang === 'en' ? 'Offline' : 'គ្មានអ៊ីនធឺណិត'}</span>
              </span>
            )}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="hidden md:inline-flex items-center gap-2 rounded-full border border-[#dce4ef] bg-[#f8fafd] hover:bg-white hover:border-[#0a4a8a]/40 px-3 py-1.5 text-xs text-[#6b7280] hover:text-[#053463] transition shadow-2xs shrink-0"
              title={lang === 'en' ? 'Search (Ctrl+K)' : 'ស្វែងរក (Ctrl+K)'}
              aria-label={lang === 'en' ? 'Search' : 'ស្វែងរក'}
            >
              <Search className="w-3.5 h-3.5 text-[#0a4a8a] shrink-0" />
              <span className="whitespace-nowrap">{lang === 'en' ? 'Search...' : 'ស្វែងរក...'}</span>
              <kbd className="hidden xl:inline-flex items-center rounded border border-[#dce4ef] bg-white px-1.5 py-0.5 text-[10px] font-mono font-semibold text-slate-500">
                Ctrl K
              </kbd>
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="md:hidden p-2 rounded-full hover:bg-[#f4f7fb] text-[#4b5563] hover:text-[#053463] transition"
              title={lang === 'en' ? 'Search (Ctrl+K)' : 'ស្វែងរក (Ctrl+K)'}
              aria-label={lang === 'en' ? 'Search' : 'ស្វែងរក'}
            >
              <Search className="w-5 h-5" />
            </button>

            {/* Live Notification Bell */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => { setNotifOpen(o => !o); setProfileOpen(false); }}
                className="relative p-2 rounded-full hover:bg-[#f4f7fb] text-[#4b5563] hover:text-[#053463] transition"
                aria-label={lang === 'en' ? 'Notifications' : 'ការជូនដំណឹង'}
              >
                <Bell className="w-5 h-5" />
                {notifications.length > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-rose-600 text-white text-[9px] font-bold flex items-center justify-center border-2 border-white">
                    {notifications.length > 9 ? '9+' : notifications.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-11 w-72 bg-white rounded-2xl shadow-[0_12px_32px_rgba(5,52,99,0.16)] border border-[#e8edf5] p-3 z-50 space-y-2 animate-in fade-in zoom-in-95 duration-150">
                  <div className="flex items-center justify-between gap-2 px-1">
                    <p className="text-xs font-bold text-[#053463]">
                      {lang === 'en' ? `Notifications (${notifications.length})` : `ការជូនដំណឹង (${toKhmerNum(notifications.length)})`}
                    </p>
                    {dismissibleNotifIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => markAllAnnouncementsRead(dismissibleNotifIds)}
                        className="text-[10px] font-bold text-[#0d5ea8] hover:text-[#053463] hover:underline"
                      >
                        {lang === 'en' ? 'Mark read' : 'អានរួចទាំងអស់'}
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-xs text-[#6b7280] py-4 text-center">
                      {lang === 'en' ? '✓ No new notifications' : '✓ គ្មានការជូនដំណឹងថ្មីទេ'}
                    </p>
                  ) : (
                    <div className="space-y-1.5 max-h-64 overflow-y-auto custom-scrollbar">
                      {notifications.map(n => (
                        <button
                          key={n.id}
                          onClick={() => {
                            if (n.dismissible) markNotifRead(n.id);
                            setNotifOpen(false);
                            navigateTo(n.page);
                          }}
                          className={`w-full text-left p-2.5 rounded-xl text-xs font-semibold border transition hover:brightness-95 ${
                            n.tone === 'rose' ? 'bg-rose-50 border-rose-200 text-rose-800'
                              : n.tone === 'amber' ? 'bg-amber-50 border-amber-200 text-amber-900'
                              : n.tone === 'blue' ? 'bg-blue-50 border-blue-200 text-[#053463]'
                              : 'bg-[#f8fafd] border-[#e8edf5] text-slate-700'
                          }`}
                        >
                          {n.text}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="relative flex items-center gap-2" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setProfileOpen(o => !o)}
              className="hidden sm:flex items-center gap-2.5 pl-1 pr-2.5 py-1 rounded-full hover:bg-[#f4f7fb] transition focus:outline-none border border-transparent hover:border-[#e3e9f2]"
            >
              <span className="rsr-avatar-chip w-9 h-10 flex items-center justify-center shrink-0">
                <span className="w-full h-full rounded-[8px] overflow-hidden bg-[#053463] flex items-center justify-center">
                  {currentUser?.photo ? (
                    <img
                      src={currentUser.photo}
                      alt={currentUser.name}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <span className="text-sm text-white font-bold">
                      {isDeveloper ? '🛠️' : isDirector ? '👑' : currentUser?.name?.charAt(0) || 'គ'}
                    </span>
                  )}
                </span>
              </span>
              <span className="text-left leading-tight max-w-[160px]">
                <span className="block text-xs font-bold text-[#1f2937] truncate">
                  {currentUser?.name}
                </span>
                <span className="block text-[10px] text-[#6b7280] truncate">{roleSub}</span>
              </span>
              <ChevronDown className={`w-4 h-4 text-slate-400 transition ${profileOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Compact mobile avatar button with overlapping role pill (exact PLP mobile style!) */}
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="sm:hidden relative flex flex-col items-center focus:outline-none"
              aria-label="ផ្សេងៗ"
            >
              <span className="rsr-avatar-chip w-9 h-10 flex items-center justify-center">
                <span className="w-full h-full rounded-[8px] overflow-hidden bg-[#053463] flex items-center justify-center">
                  {currentUser?.photo ? (
                    <img
                      src={currentUser.photo}
                      alt={currentUser.name}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <span className="text-xs text-white font-bold">
                      {isDeveloper ? '🛠️' : isDirector ? '👑' : currentUser?.name?.charAt(0) || 'គ'}
                    </span>
                  )}
                </span>
              </span>
              <span className={`absolute -bottom-2 left-1/2 -translate-x-1/2 text-[9px] font-bold px-2 py-0.5 rounded-full border border-white whitespace-nowrap leading-none ${
                isDeveloper ? 'bg-violet-900 text-amber-300' : 'bg-[#053463] text-white'
              }`}>
                {isDeveloper ? 'Dev' : isDirector ? (lang === 'en' ? 'Director' : 'នាយក') : (lang === 'en' ? 'Teacher' : 'គ្រូ')}
              </span>
            </button>

            {/* Profile Dropdown Menu (Matches PLP dropdown exactly!) */}
            {profileOpen && (
              <div className="hidden sm:block absolute right-0 top-12 w-64 bg-white rounded-2xl shadow-[0_12px_32px_rgba(5,52,99,0.16)] border border-[#e8edf5] p-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="px-3 py-2.5 mb-1 border-b border-[#eef1f4] flex items-center gap-2.5">
                  <div className="rsr-avatar-chip w-10 h-12 shrink-0 flex items-center justify-center">
                    <div className="w-full h-full rounded-[8px] overflow-hidden bg-[#053463] flex items-center justify-center">
                      {currentUser?.photo ? (
                        <img src={currentUser.photo} alt="" className="w-full h-full object-cover object-top" />
                      ) : (
                        <span className="text-white text-sm">{isDeveloper ? '🛠️' : isDirector ? '👑' : '👤'}</span>
                      )}
                    </div>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#053463] truncate">{currentUser?.name}</p>
                    <p className="text-[10px] text-[#6b7280] flex items-center gap-1 truncate">
                      {isDirector ? (
                        <Crown className="w-3 h-3 text-amber-500" />
                      ) : currentUser?.isCreator ? (
                        <Laptop className="w-3 h-3 text-indigo-500" />
                      ) : (
                        <GraduationCap className="w-3 h-3 text-blue-500" />
                      )}
                      <span>{roleText}</span>
                    </p>
                  </div>
                </div>

                <div className="space-y-0.5">
                  {dropdownMenuItems.map(item => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        onClick={() => navigateTo(item.id)}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#1f2937] hover:bg-[#f4f7fb] transition"
                      >
                        <Icon className={`w-4 h-4 ${item.color}`} />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-1 pt-1 border-t border-[#eef1f4] space-y-1">
                  {canSwitchDeveloper && (
                    <button
                      type="button"
                      onClick={toggleDevMode}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-bold transition ${
                        isDeveloper
                          ? 'bg-sky-50 hover:bg-sky-100 text-[#053463] border border-sky-200'
                          : 'bg-violet-50 hover:bg-violet-100 text-violet-900 border border-violet-200'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <span>{isDeveloper ? '👩🏻‍🏫' : '🛠️'}</span>
                        <span>
                          {isDeveloper
                            ? lang === 'en' ? 'Switch to Teacher' : 'ត្រឡប់ទៅរបៀបគ្រូបង្រៀន'
                            : lang === 'en' ? 'Switch to Developer' : 'ប្តូរទៅរបៀប Developer'}
                        </span>
                      </span>
                      <span className="text-[10px] opacity-70">⇄</span>
                    </button>
                  )}
                  {/* Language Switch (EXACT match to MoEYS ថ្នាលបឋម dropdown!) */}
                  <div className="px-3 py-1.5 flex items-center justify-between text-xs text-[#4b5563]">
                    <span className="inline-flex items-center gap-2 font-semibold">
                      <Globe className="w-4 h-4 text-[#0a4a8a]" />
                      <span>{lang === 'en' ? 'Language' : 'ភាសា'}</span>
                    </span>
                    <div className="inline-flex bg-[#f4f7fb] p-0.5 rounded-full border border-[#e3e9f2]">
                      <button
                        type="button"
                        onClick={() => switchLang('km')}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold transition ${lang === 'km' ? 'bg-[#053463] text-white' : 'text-slate-600'}`}
                      >
                        ខ្មែរ
                      </button>
                      <button
                        type="button"
                        onClick={() => switchLang('en')}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold transition font-sans ${lang === 'en' ? 'bg-[#053463] text-white' : 'text-slate-600'}`}
                      >
                        EN
                      </button>
                    </div>
                  </div>
                  <button
                    onClick={onLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 transition"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>{lang === 'en' ? 'Log Out' : 'ចាកចេញ'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
          </div>
        </div>
      </header>

      {/* ================================================================ */}
      {/* MOBILE "ផ្សេងៗ" FULL DRAWER                                       */}
      {/* ================================================================ */}
      {mobileDrawerOpen && (
        <div className="print-hide fixed inset-0 z-50 lg:hidden flex justify-end">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full shadow-2xl flex flex-col z-10 animate-in slide-in-from-right duration-200">
            <div className="rsr-drawer-head bg-gradient-to-br from-[#053463] to-[#0d5ea8] text-white p-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="rsr-avatar-chip w-11 h-12 shrink-0 flex items-center justify-center">
                  <div className="w-full h-full rounded-[8px] overflow-hidden bg-[#053463] flex items-center justify-center">
                    {currentUser?.photo ? (
                      <img src={currentUser.photo} alt="" className="w-full h-full object-cover object-top" />
                    ) : (
                      <span>{isDeveloper ? '🛠️' : isDirector ? '👑' : '👤'}</span>
                    )}
                  </div>
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-sm truncate">{currentUser?.name}</p>
                  <p className="text-[11px] text-amber-200 truncate">{roleText}</p>
                </div>
              </div>
              <button
                onClick={() => setMobileDrawerOpen(false)}
                className="p-1.5 rounded-full hover:bg-white/15"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              {[...PRIMARY_NAV.map(i => ({ ...i, label: PAGE_TITLES[i.id] || i.label })), ...mobileMenuItems.filter(m => !PRIMARY_NAV.some(p => p.id === m.id))].map(item => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => navigateTo(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                      isActive ? 'bg-[#e6eef8] text-[#053463] font-bold' : 'text-[#1f2937] hover:bg-[#f4f7fb]'
                    }`}
                  >
                    <Icon className={`w-5 h-5 ${item.iconColor || item.color || 'text-[#053463]'}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="p-3 border-t border-[#e8edf5] space-y-2">
              {canSwitchDeveloper && (
                <button
                  type="button"
                  onClick={toggleDevMode}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition ${
                    isDeveloper
                      ? 'bg-sky-50 hover:bg-sky-100 text-[#053463] border border-sky-200'
                      : 'bg-violet-50 hover:bg-violet-100 text-violet-900 border border-violet-200'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <span>{isDeveloper ? '👩🏻‍🏫' : '🛠️'}</span>
                    <span>
                      {isDeveloper
                        ? lang === 'en' ? 'Switch to Teacher' : 'ត្រឡប់ទៅរបៀបគ្រូបង្រៀន'
                        : lang === 'en' ? 'Switch to Developer' : 'ប្តូរទៅរបៀប Developer'}
                    </span>
                  </span>
                  <span className="text-[11px] opacity-70">⇄</span>
                </button>
              )}
              <div className="flex items-center justify-between px-2 text-xs font-semibold text-[#4b5563]">
                <span className="inline-flex items-center gap-2">
                  <Globe className="w-4 h-4 text-[#0a4a8a]" />
                  <span>{lang === 'en' ? 'Language' : 'ភាសា'}</span>
                </span>
                <div className="inline-flex bg-[#f4f7fb] p-0.5 rounded-full border border-[#e3e9f2]">
                  <button
                    type="button"
                    onClick={() => switchLang('km')}
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold transition ${lang === 'km' ? 'bg-[#053463] text-white' : 'text-slate-600'}`}
                  >
                    ខ្មែរ
                  </button>
                  <button
                    type="button"
                    onClick={() => switchLang('en')}
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold transition font-sans ${lang === 'en' ? 'bg-[#053463] text-white' : 'text-slate-600'}`}
                  >
                    EN
                  </button>
                </div>
              </div>
              <button
                onClick={onLogout}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-rose-50 text-rose-600 font-bold text-sm"
              >
                <LogOut className="w-4 h-4" />
                <span>{lang === 'en' ? 'Log Out' : 'ចាកចេញ'}</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* ================================================================ */}
      {/* MAIN CONTENT (Full-width responsive container up to 1600px)       */}
      {/* ================================================================ */}
      <main className="flex-1 pt-[76px] pb-24 lg:pb-8 px-3 sm:px-6 lg:px-[1.75cm] w-full print-main">
        {/* Smart App-Wide Location Readiness Banner (Teachers & Director; hidden once GPS is active or for Developer) */}
        <LocationGateBanner
          isDeveloper={isDeveloper}
          enforceGeofence={Boolean(settings?.enforceGeofence ?? true)}
        />
        {/* Clean Back Header Bar on Sub-pages (matches PLP BackButton + PageHeader!) */}
        {activePage !== 'overview' && (
          <div className="print-hide mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                onClick={() => navigateTo('overview')}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white hover:bg-[#e6eef8] text-[#053463] border border-[#e3e9f2] text-xs font-bold shadow-[0_1px_2px_rgba(5,52,99,0.06)] transition shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>{lang === 'en' ? 'Home' : 'ទំព័រដើម'}</span>
              </button>
              <h1 className="text-base sm:text-xl font-bold text-[#053463] truncate">
                {PAGE_TITLES[activePage]}
              </h1>
            </div>
            <span className="hidden sm:inline-flex items-center px-3 py-1 rounded-full bg-white border border-[#e3e9f2] text-[#053463] text-xs font-bold shadow-2xs shrink-0">
              {lang === 'en' ? `AY ${settings.academicYear}` : `ឆ្នាំសិក្សា ${settings.academicYear}`}
            </span>
          </div>
        )}

        {activePage === 'overview' && (
          <OverviewView
            user={currentUser}
            isDirector={isAdminView}
            isDeveloper={isDeveloper}
            classes={classes}
            accessibleClasses={accessibleClasses}
            myAssignedClasses={myAssignedClasses}
            teachers={staffTeachers}
            settings={settings}
            dataVersion={dataVersion}
            lang={lang}
            onNavigate={navigateTo}
          />
        )}

        <Suspense
          fallback={
            <div className="plp-card p-12 text-center text-sm font-bold text-[#053463]">
              {lang === 'en' ? 'Loading...' : 'កំពុងផ្ទុក...'}
            </div>
          }
        >
        {activePage === 'classes' && isAdminView && (
          <ClassesView
            classes={classes}
            teachers={staffTeachers}
            settings={settings}
            onNavigate={navigateTo}
          />
        )}

        {activePage === 'students' && (
          <StudentsView
            user={currentUser}
            isDirector={isAdminView}
            classes={accessibleClasses}
            teachers={staffTeachers}
            settings={settings}
            initialClassId={selectedClassId}
            onSelectClassId={setSelectedClassId}
            onNavigate={navigateTo}
          />
        )}

        {activePage === 'attendance' && (
          <AttendanceView
            user={currentUser}
            isDirector={isAdminView}
            isDeveloper={isDeveloper}
            classes={accessibleClasses}
            teachers={staffTeachers}
            settings={settings}
            initialClassId={selectedClassId}
            onSelectClassId={setSelectedClassId}
            dataVersion={dataVersion}
            onNavigate={navigateTo}
          />
        )}

        {(activePage === 'grades' || activePage === 'exams') && (
          <GradesView
            user={currentUser}
            isDirector={isAdminView}
            classes={accessibleClasses}
            teachers={staffTeachers}
            settings={settings}
            initialClassId={selectedClassId}
            initialMode={activePage === 'exams' ? 'exams' : 'entry'}
            onSelectClassId={setSelectedClassId}
            dataVersion={dataVersion}
            onNavigate={navigateTo}
          />
        )}

        {activePage === 'timetable' && (
          <TimetableView
            user={currentUser}
            isDirector={isAdminView}
            classes={accessibleClasses}
            teachers={staffTeachers}
            settings={settings}
            initialClassId={selectedClassId}
            onSelectClassId={setSelectedClassId}
            dataVersion={dataVersion}
          />
        )}

        {activePage === 'tuition' && (
          <TuitionView
            user={currentUser}
            isAdmin={isAdminView}
            classes={accessibleClasses}
            teachers={staffTeachers}
            settings={settings}
            dataVersion={dataVersion}
          />
        )}

        {activePage === 'idcards' && (
          <IdCardsView
            classes={accessibleClasses}
            teachers={staffTeachers}
            settings={settings}
            isDirector={isAdminView}
          />
        )}

        {activePage === 'analytics' && (
          <AnalyticsView
            isDirector={isAdminView}
            classes={accessibleClasses}
            teachers={staffTeachers}
            dataVersion={dataVersion}
            onNavigate={navigateTo}
          />
        )}

        {activePage === 'lessons' && (
          <TeachingLogsView
            user={currentUser}
            isDirector={isAdminView}
            classes={accessibleClasses}
            teachers={staffTeachers}
            settings={settings}
            dataVersion={dataVersion}
          />
        )}

        {activePage === 'library' && (
          <LibraryView user={currentUser} dataVersion={dataVersion} />
        )}

        {activePage === 'calendar' && (
          <CalendarView isDirector={isAdminView} settings={settings} dataVersion={dataVersion} />
        )}

        {activePage === 'certificates' && (
          <CertificatesView
            isAdmin={isAdminView}
            classes={accessibleClasses}
            teachers={staffTeachers}
            settings={settings}
            dataVersion={dataVersion}
          />
        )}

        {activePage === 'messages' && (
          <MessagesView
            user={currentUser}
            isDirector={isAdminView}
            dataVersion={dataVersion}
            onNavigate={navigateTo}
          />
        )}

        {activePage === 'seating' && (
          <SeatingView
            classes={accessibleClasses}
            teachers={staffTeachers}
            settings={settings}
            dataVersion={dataVersion}
          />
        )}

        {activePage === 'teachers' && isAdminView && (
          <TeacherListView
            embedded
            isDeveloper={isDeveloper}
            onNavigateToClass={clsId => navigateTo('students', clsId)}
          />
        )}

        {activePage === 'settings' && (
          <SettingsView
            user={currentUser}
            isDirector={isAdminView}
            isDeveloper={isDeveloper}
            settings={settings}
            onLogout={onLogout}
          />
        )}
        </Suspense>
      </main>

      {/* Subtle Official Footer Credit */}
      <footer className="print-hide hidden lg:block border-t border-[#e8edf5] bg-white/70 py-3 px-6 lg:px-[1.75cm]">
        <div className="w-full flex items-center justify-between text-[11px] text-[#6b7280]">
          <span>© {lang === 'en' ? new Date().getFullYear() : toKhmerNum(new Date().getFullYear())} {settings.schoolNameKh} ({settings.schoolNameEn})</span>
          <span>{lang === 'en' ? 'Developed by: ' : 'អភិវឌ្ឍប្រព័ន្ធដោយ៖ '}<strong className="text-[#053463]">អ៊ី សុទ្ធានី (Y SoTheany)</strong></span>
        </div>
      </footer>

      {/* ================================================================ */}
      {/* MOBILE BOTTOM NAVIGATION BAR (5 items matching ថ្នាលបឋម!)         */}
      {/* ================================================================ */}
      <nav className="print-hide lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/98 backdrop-blur-md border-t border-[#e8edf5] px-1 py-1.5 flex items-center justify-around shadow-[0_-4px_16px_rgba(5,52,99,0.06)]">
        {PRIMARY_NAV.map(item => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => navigateTo(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 rounded-xl min-w-[56px] transition ${
                isActive ? 'text-[#053463] bg-[#e6eef8]' : 'text-[#6b7280]'
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : 'stroke-[1.9]'}`} />
              <span className={`text-[10px] leading-tight whitespace-nowrap ${isActive ? 'font-bold' : 'font-medium'}`}>
                {lang === 'en' ? item.labelEn : item.label}
              </span>
            </button>
          );
        })}
        <button
          onClick={() => setMobileDrawerOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 rounded-xl min-w-[56px] text-[#6b7280]"
        >
          <Menu className="w-5 h-5" />
          <span className="text-[10px] font-medium">{lang === 'en' ? 'More' : 'ផ្សេងៗ'}</span>
        </button>
      </nav>

      <GlobalSearchModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        isDirector={isAdminView}
        classes={accessibleClasses}
        teachers={staffTeachers}
        pageTitles={PAGE_TITLES}
        onNavigate={navigateTo}
      />
    </div>
  );
}
