import React, { useState, useMemo } from 'react';
import {
  School,
  Users,
  CalendarCheck,
  Award,
  Calendar,
  DollarSign,
  CreditCard,
  UserCog,
  Settings,
  ChevronLeft,
  ChevronRight,
  Check,
  Megaphone,
  Pin,
  Plus,
  Trash2,
  X,
  Phone,
  BarChart3,
  BookOpenCheck,
  GraduationCap,
  MessageSquare,
  CalendarDays,
  Quote,
  Library
} from 'lucide-react';
import {
  getTodayISO,
  KHMER_MONTHS,
  formatDisplayDate,
  getAttendanceSummaryForClasses,
  getStoredAnnouncements,
  addAnnouncement,
  deleteAnnouncement,
  getStoredTuition,
  getStoredTeachingLogs,
  getStoredExams,
  getStoredMessages,
  getStoredCalendarEvents,
  getStoredGrades,
  toKhmerNum
} from '../../data/schoolData';

const KHMER_WEEKDAYS = ['អាទិត្យ', 'ចន្ទ', 'អង្គារ', 'ពុធ', 'ព្រហស្បតិ៍', 'សុក្រ', 'សៅរ៍'];

const EDUCATION_QUOTES = [
  {
    km: 'គ្រូបង្រៀន គឺជាពន្លឺបំភ្លឺផ្លូវអនាគត និងជាស្ថាបត្យករនៃព្រលឹងមនុស្សជាតិ។',
    en: 'A teacher is a guiding light for the future and an architect of the human soul.',
    authorKm: 'ឧត្តមគតិគ្រូបង្រៀន',
    authorEn: 'Educator Wisdom'
  },
  {
    km: 'ការអប់រំ គឺជាអាវុធដ៏មានឥទ្ធិពលបំផុត ដើម្បីផ្លាស់ប្តូរពិភពលោក។',
    en: 'Education is the most powerful weapon which you can use to change the world.',
    authorKm: 'ណែលសុន ម៉ង់ដេឡា',
    authorEn: 'Nelson Mandela'
  },
  {
    km: 'គ្រូល្អម្នាក់ បង្រៀនដោយចិត្តស្រឡាញ់ ហើយបង្កើតមនុស្សល្អរាប់ពាន់នាក់។',
    en: 'A great teacher teaches with love and inspires thousands of good hearts.',
    authorKm: 'ទស្សនៈអប់រំ',
    authorEn: 'Education Proverb'
  },
  {
    km: 'ចំណេះដឹងជាទ្រព្យសម្បត្តិដ៏ប្រសើរ ដែលគ្មាននរណាម្នាក់អាចដកយកបានឡើយ។',
    en: 'Knowledge is the finest treasure that no one can ever take away.',
    authorKm: 'សុភាសិតខ្មែរ',
    authorEn: 'Khmer Proverb'
  },
  {
    km: 'ការបង្រៀនដោយអំណត់ និងស្នាមញញឹម គឺជាកាដូដ៏មានតម្លៃបំផុតសម្រាប់សិស្ស។',
    en: 'Teaching with patience and a smile is the greatest gift to every student.',
    authorKm: 'សាលាចំណេះទូទៅ អ.អេស.អ',
    authorEn: 'R.S.R School'
  }
];

function getInitialQuoteIndex() {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((now - start) / 86400000);
  return dayOfYear % EDUCATION_QUOTES.length;
}

function getGreeting(lang) {
  const h = new Date().getHours();
  if (lang === 'en') {
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  }
  if (h < 12) return 'អរុណសួស្តី';
  if (h < 17) return 'ទិវាសួស្តី';
  return 'សាយ័ណ្ហសួស្តី';
}

function getFullDateString(lang) {
  const d = new Date();
  if (lang === 'en') {
    return d.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }
  const wk = KHMER_WEEKDAYS[d.getDay()];
  const day = toKhmerNum(d.getDate());
  const month = KHMER_MONTHS[d.getMonth()];
  const year = toKhmerNum(d.getFullYear());
  return `${wk} ទី${day} ខែ${month} ឆ្នាំ${year}`;
}

export default function OverviewView({
  user,
  isDirector,
  isDeveloper = false,
  classes,
  accessibleClasses,
  myAssignedClasses,
  teachers,
  settings,
  dataVersion,
  lang = 'km',
  onNavigate
}) {
  const en = lang === 'en';
  const fmtNum = n => (en ? String(n) : toKhmerNum(n));
  const todayISO = getTodayISO();
  const [classIdx, setClassIdx] = useState(0);
  const [quoteIdx, setQuoteIdx] = useState(() => getInitialQuoteIndex());
  const activeQuote = EDUCATION_QUOTES[quoteIdx % EDUCATION_QUOTES.length];
  const [isNoticeFormOpen, setIsNoticeFormOpen] = useState(false);

  const renderQuoteCard = (extraClass = '', compact = false) => (
    <button
      type="button"
      onClick={() => setQuoteIdx(i => (i + 1) % EDUCATION_QUOTES.length)}
      title={en ? 'Tap for next quote' : 'ចុចដើម្បីមើលពាក្យស្លោកបន្ទាប់'}
      aria-label={en ? 'Education quote — tap for next' : 'ពាក្យស្លោកអប់រំ — ចុចដើម្បីមើលបន្ទាប់'}
      className={`rsr-quote-card group text-left min-w-0 rounded-2xl border border-white/20 border-l-[3px] border-l-[#FFD400] bg-white/[0.08] hover:bg-white/[0.13] backdrop-blur-sm transition-all duration-200 active:scale-[0.99] cursor-pointer ${
        compact ? 'px-4 py-2' : 'px-3.5 py-2.5 sm:px-4 sm:py-3'
      } ${extraClass}`}
    >
      <div
        key={quoteIdx}
        className={`rsr-quote-fade ${
          compact ? 'flex items-center justify-between gap-4' : 'space-y-1.5'
        }`}
      >
        <div className={`flex ${compact ? 'items-center' : 'items-start'} gap-2 min-w-0`}>
          <Quote
            className={`w-4 h-4 text-[#FFD400] fill-[#FFD400]/20 shrink-0 ${compact ? '' : 'mt-1'}`}
            aria-hidden="true"
          />
          <p className="text-[11.5px] sm:text-[12.5px] text-white/95 font-medium leading-[1.7] py-0.5">
            {en ? activeQuote.en : activeQuote.km}
          </p>
        </div>
        <div
          className={`flex items-center gap-2 shrink-0 ${
            compact ? '' : 'justify-between pl-6'
          }`}
        >
          <span className="text-[9.5px] sm:text-[10.5px] text-[#FFE875] font-semibold truncate whitespace-nowrap">
            — {en ? activeQuote.authorEn : activeQuote.authorKm}
          </span>
          <span className="flex items-center gap-1 shrink-0" aria-hidden="true">
            {EDUCATION_QUOTES.map((_, idx) => (
              <span
                key={idx}
                className={`h-1 rounded-full transition-all duration-300 ${
                  idx === quoteIdx
                    ? 'w-3 bg-[#FFD400]'
                    : 'w-1 bg-white/35 group-hover:bg-white/55'
                }`}
              />
            ))}
          </span>
        </div>
      </div>
    </button>
  );
  const [noticeForm, setNoticeForm] = useState({
    title: '',
    body: '',
    priority: 'normal',
    pinned: true
  });

  const announcements = useMemo(() => getStoredAnnouncements(), [dataVersion]);

  const stats = useMemo(() => {
    const scope = isDirector ? classes : accessibleClasses;
    const allStudents = scope.flatMap(c => c.studentsList || []);
    const female = allStudents.filter(s => s.gender === 'ស្រី').length;
    const male = allStudents.length - female;
    const unassignedClasses = classes.filter(c => !c.teacher || c.teacher === 'គ្មានគ្រូបង្រៀន');
    const attendance = getAttendanceSummaryForClasses(scope, todayISO);
    return {
      totalClasses: scope.length,
      totalStudents: allStudents.length,
      male,
      female,
      totalTeachers: teachers.length,
      unassignedClasses,
      attendance
    };
  }, [classes, accessibleClasses, teachers, isDirector, todayISO, dataVersion]);

  // Active class for PLP-style Grade Switcher Card (◀ ថ្នាក់ទី ១ ▶)
  const switcherClasses = isDirector
    ? [
        ...myAssignedClasses,
        ...classes.filter(c => !myAssignedClasses.some(m => m.id === c.id))
      ]
    : accessibleClasses;
  const safeIdx = switcherClasses.length > 0 ? classIdx % switcherClasses.length : 0;
  const activeClass = switcherClasses[safeIdx] || null;
  const activeClassAtt = activeClass ? getAttendanceSummaryForClasses([activeClass], todayISO) : null;

  // Shortcut Tiles matching ថ្នាលបឋម (8 core tiles — Grades & Exams unified, Library promoted to main UI!)
  const shortcutTiles = isDirector
    ? [
        { id: 'classes', label: en ? 'Classes' : 'ថ្នាក់រៀន', icon: School, color: '#a21caf' },
        { id: 'students', label: en ? 'Students' : 'បញ្ជីសិស្ស', icon: Users, color: '#0077b6' },
        { id: 'attendance', label: en ? 'Attendance' : 'វត្តមាន', icon: CalendarCheck, color: '#b45309' },
        { id: 'grades', label: en ? 'Grades & Exams' : 'ពិន្ទុ & ប្រឡង', icon: Award, color: '#0f766e' },
        { id: 'timetable', label: en ? 'Timetable' : 'កាលវិភាគ', icon: Calendar, color: '#e85700' },
        { id: 'tuition', label: en ? 'Tuition' : 'ថ្លៃសិក្សា', icon: DollarSign, color: '#5448c0' },
        { id: 'teachers', label: en ? 'Staff' : 'គ្រូបង្រៀន', icon: UserCog, color: '#0284c7' },
        { id: 'library', label: en ? 'Library' : 'បណ្ណាល័យ', icon: Library, color: '#15803d' }
      ]
    : [
        { id: 'students', label: en ? 'My Students' : 'ថ្នាក់ & សិស្ស', icon: Users, color: '#a21caf' },
        { id: 'attendance', label: en ? 'Attendance' : 'វត្តមាន', icon: CalendarCheck, color: '#b45309' },
        { id: 'grades', label: en ? 'Grades & Exams' : 'ពិន្ទុ & ប្រឡង', icon: Award, color: '#0f766e' },
        { id: 'timetable', label: en ? 'Timetable' : 'កាលវិភាគ', icon: Calendar, color: '#e85700' },
        { id: 'analytics', label: en ? 'Analytics' : 'តាមដាន', icon: BarChart3, color: '#5448c0' },
        { id: 'idcards', label: en ? 'ID Cards' : 'កាតសិស្ស', icon: CreditCard, color: '#0077b6' },
        { id: 'lessons', label: en ? 'Lessons' : 'ខ្លឹមសារមេរៀន', icon: BookOpenCheck, color: '#15803d' },
        { id: 'library', label: en ? 'Library' : 'បណ្ណាល័យ', icon: Library, color: '#0284c7' }
      ];

  const handlePostNotice = (e) => {
    e.preventDefault();
    if (!noticeForm.title.trim()) return;
    addAnnouncement({
      title: noticeForm.title,
      body: noticeForm.body,
      priority: noticeForm.priority,
      pinned: noticeForm.pinned,
      author: user?.name || 'រិន សារ៉ន'
    });
    setNoticeForm({ title: '', body: '', priority: 'normal', pinned: true });
    setIsNoticeFormOpen(false);
  };

  // Live Important Feature Summaries (Replacing Agreements & Plans with real school ops!)
  const yearMonth = todayISO.slice(0, 7);
  const totalStudentsInScope = stats.totalStudents;

  const tuitionStats = useMemo(() => {
    const allTuition = getStoredTuition();
    const monthMap = allTuition[yearMonth] || {};
    let paid = 0;
    let totalUSD = 0;
    classes.forEach(cls => {
      (cls.studentsList || []).forEach(st => {
        const rec = monthMap[`${cls.id}__${st.id}`];
        if (rec) {
          if (rec.status === 'paid') paid += 1;
          if ((rec.currency || 'USD') === 'USD') totalUSD += Number(rec.amountPaid) || 0;
        }
      });
    });
    const pct = stats.totalStudents > 0 ? Math.round((paid / stats.totalStudents) * 100) : 0;
    return { paid, totalUSD, pct };
  }, [classes, yearMonth, stats.totalStudents, dataVersion]);

  const lessonAndExamStats = useMemo(() => {
    const logs = getStoredTeachingLogs().filter(
      l => l.teacherId === user?.id || (user?.name && l.teacherName === user.name)
    );
    const allowedIds = new Set(accessibleClasses.map(c => c.id));
    const exams = getStoredExams().filter(e => allowedIds.has(e.classId));
    const monthLogs = logs.filter(l => String(l.dateISO || '').startsWith(yearMonth));
    const approvedCount = monthLogs.filter(l => l.review?.status === 'approved').length;
    const pct = monthLogs.length > 0 ? Math.round((approvedCount / monthLogs.length) * 100) : 0;
    return { totalLogs: monthLogs.length, approvedCount, examCount: exams.length, pct };
  }, [accessibleClasses, user?.id, user?.name, yearMonth, dataVersion]);

  const messageStats = useMemo(() => {
    const allMsgs = getStoredMessages();
    const scoped = isDirector
      ? allMsgs
      : allMsgs.filter(m => m.senderId === user?.id || m.senderName === user?.name);
    const pending = scoped.filter(m => m.status !== 'resolved').length;
    return { total: scoped.length, pending };
  }, [isDirector, user?.id, user?.name, dataVersion]);

  const nextEvent = useMemo(() => {
    const events = getStoredCalendarEvents()
      .filter(e => e.date >= todayISO)
      .sort((a, b) => a.date.localeCompare(b.date));
    if (!events[0]) return null;
    const diffDays = Math.round(
      (new Date(`${events[0].date}T00:00:00`) - new Date(`${todayISO}T00:00:00`)) / 86400000
    );
    return { ...events[0], diffDays };
  }, [todayISO, dataVersion]);

  const missingGradesCount = useMemo(() => {
    const gradesMonth = getStoredGrades()[yearMonth] || {};
    let missing = 0;
    accessibleClasses.forEach(cls => {
      const scoreMap = gradesMonth[cls.id]?.scores || {};
      (cls.studentsList || []).forEach(st => {
        const entry = scoreMap[st.id];
        const hasAnyScore =
          entry &&
          Object.values(entry).some(v => v !== '' && v !== undefined && v !== null && !Number.isNaN(Number(v)));
        if (!hasAnyScore) missing += 1;
      });
    });
    return missing;
  }, [accessibleClasses, yearMonth, dataVersion]);

  const staffCounts = useMemo(() => {
    const staffOnly = teachers.filter(t => !t.isDeveloper && !t.excludeFromStaff && t.role !== 'Developer');
    const directors = staffOnly.filter(t => t.isDirector).length;
    const regularTeachers = staffOnly.length - directors;
    return { total: staffOnly.length, directors, regularTeachers };
  }, [teachers]);

  const ringRadius = 22;
  const ringCirc = 2 * Math.PI * ringRadius;
  const leftRingPct = isDirector ? tuitionStats.pct : lessonAndExamStats.pct;
  const leftRingOffset = ringCirc - (leftRingPct / 100) * ringCirc;

  return (
    <div className="space-y-3 sm:space-y-3.5">
      {/* ================================================================ */}
      {/* 1. ROYAL LOGIN-MATCHED HERO BANNER (Mobile Polished + Desktop!)   */}
      {/* ================================================================ */}
      <section className="rsr-hero-banner rounded-2xl sm:rounded-[22px] px-3.5 py-3.5 sm:px-6 sm:py-4 lg:px-7 lg:py-5 text-white border border-white/15">
        {/* MOBILE ONLY (< lg): Regal 3-Tier Compact Card Layout */}
        <div className="relative z-10 lg:hidden space-y-3">
          {/* Row 1: Mini School Logo + School Identity + Academic Year Pill */}
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/15">
            <div className="flex items-center gap-2 min-w-0">
              <img
                src="./logo.png"
                alt="RSR Logo"
                className="w-8 h-8 rounded-full bg-white p-0.5 object-contain shadow-[0_0_12px_rgba(255,212,0,0.45)] shrink-0"
              />
              <div className="min-w-0">
                <p className="font-moul text-[11px] sm:text-xs text-white leading-[1.85] pt-0.5 pb-0.5 whitespace-nowrap">
                  {settings.schoolNameKh}
                </p>
                <p className="text-[8.5px] sm:text-[9.5px] font-sans font-extrabold text-[#FFD400] tracking-wider uppercase truncate">
                  {settings.schoolNameEn}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFD400] text-[#053463] text-[9.5px] font-extrabold shadow-xs shrink-0 whitespace-nowrap">
              <span>★</span>
              <span>{settings.academicYear}</span>
            </span>
          </div>

          {/* Row 2: 4-Cornered Verified Blue Portrait Frame + User Identity + Teacher Quote */}
          <div className="flex flex-col min-[480px]:flex-row min-[480px]:items-center min-[480px]:justify-between gap-3 px-0.5">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="rsr-avatar-frame group w-[64px] h-[82px] shrink-0">
              <span className="rsr-avatar-corner tl" aria-hidden="true" />
              <span className="rsr-avatar-corner tr" aria-hidden="true" />
              <span className="rsr-avatar-corner bl" aria-hidden="true" />
              <span className="rsr-avatar-corner br" aria-hidden="true" />
              <div className="rsr-avatar-frame-inner relative flex items-center justify-center">
                {user?.photo ? (
                  <img
                    src={user.photo}
                    alt={user.name}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <span className="text-2xl">
                    {isDeveloper ? '🛠️' : isDirector ? '👑' : '👤'}
                  </span>
                )}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-4 bg-gradient-to-t from-[#042b57]/45 to-transparent"
                />
              </div>
              <span
                title={isDeveloper ? 'Verified Developer' : isDirector ? 'Verified Director' : 'Verified Teacher'}
                className="absolute -bottom-2 -right-2 z-10 w-6 h-6 rounded-full bg-[#062f60] p-[2px] shadow-md flex items-center justify-center"
              >
                <svg viewBox="0 0 24 24" className="w-full h-full" aria-label="Verified">
                  <path
                    fill="#1d9bf0"
                    d="M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.2-2.9-.81-3.91s-2.52-1.27-3.91-.81c-.66-1.31-1.91-2.19-3.34-2.19s-2.67.88-3.33 2.19c-1.4-.46-2.91-.2-3.92.81s-1.26 2.52-.8 3.91c-1.31.67-2.2 1.91-2.2 3.34s.89 2.67 2.2 3.34c-.46 1.39-.21 2.9.8 3.91s2.52 1.26 3.91.81c.67 1.31 1.91 2.19 3.34 2.19s2.68-.88 3.34-2.19c1.39.45 2.9.2 3.91-.81s1.27-2.52.81-3.91c1.31-.67 2.19-1.91 2.19-3.34z"
                  />
                  <path
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 12.2l2.1 2.1 4.4-4.6"
                  />
                </svg>
              </span>
            </div>

              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#dc2626] text-white text-[9.5px] font-bold shadow-xs">
                    {en ? 'EMIS' : 'ប្រព័ន្ធគ្រប់គ្រង'}
                  </span>
                  <span className="text-[10px] text-blue-100/90 font-medium truncate">
                    {getGreeting(lang)}
                  </span>
                </div>

                <h1 className="text-[20px] sm:text-2xl font-bold text-white leading-[1.45] py-0.5 drop-shadow-xs">
                  {user?.name || (isDirector ? 'រិន សារ៉ន' : en ? 'Teacher' : 'គ្រូបង្រៀន')}
                </h1>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[10px] font-bold backdrop-blur-xs ${
                    isDeveloper
                      ? 'bg-violet-900/70 border-violet-300/50 text-amber-200'
                      : 'bg-white/15 border-white/25 text-white'
                  }`}>
                    {isDeveloper
                      ? 'Developer'
                      : isDirector
                        ? en ? 'Director' : 'នាយកសាលា'
                        : en ? 'Teacher' : 'គ្រូបង្រៀន'}
                  </span>
                  {myAssignedClasses.length > 0 && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#FFD400]/15 border border-[#FFD400]/60 text-[#FFE875] text-[10px] font-bold">
                      {myAssignedClasses[0].name}
                      {myAssignedClasses.length > 1 ? ` +${fmtNum(myAssignedClasses.length - 1)}` : ''}
                    </span>
                  )}
                </div>

                <p className="text-[10px] text-blue-100/85 inline-flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-[#FFD400] shrink-0" />
                  <span>{getFullDateString(lang)}</span>
                </p>
              </div>
            </div>

            {/* Right (≥480px) / Below (<480px): Inspirational Teacher & Education Quote Card */}
            {renderQuoteCard(
              'w-full min-[480px]:w-auto min-[480px]:flex-1 min-[480px]:max-w-[290px] sm:max-w-[330px] md:max-w-[385px] min-[480px]:min-w-[185px]'
            )}
          </div>

          {/* Row 3: 3 Frosted Individual KPI Cards */}
          <div className="grid grid-cols-3 gap-2 pt-0.5">
            <div className="rounded-xl bg-white/12 backdrop-blur-xs border border-white/20 px-2 py-2 text-center shadow-inner">
              <div className="text-lg font-extrabold leading-tight text-white">
                {fmtNum(stats.totalStudents)}
              </div>
              <div className="text-[10px] text-blue-100/90 mt-0.5 font-medium">
                {en ? 'Students' : 'សិស្សសរុប'}
              </div>
            </div>
            <div className="rounded-xl bg-white/12 backdrop-blur-xs border border-white/20 px-2 py-2 text-center shadow-inner">
              <div className="text-lg font-extrabold leading-tight text-white">
                {fmtNum(stats.totalClasses)}
              </div>
              <div className="text-[10px] text-blue-100/90 mt-0.5 font-medium">
                {en ? 'Classes' : 'ថ្នាក់រៀន'}
              </div>
            </div>
            <div className="rounded-xl bg-[#FFD400]/16 backdrop-blur-xs border border-[#FFD400]/45 px-2 py-2 text-center shadow-inner">
              <div className="text-lg font-extrabold leading-tight text-[#FFD400]">
                {stats.attendance.rate !== null ? `${fmtNum(stats.attendance.rate)}%` : '—'}
              </div>
              <div className="text-[10px] text-amber-100 mt-0.5 font-medium">
                {en ? 'Today Att.' : 'វត្តមានថ្ងៃនេះ'}
              </div>
            </div>
          </div>
        </div>

        {/* DESKTOP (>= lg): Sleek Wide Royal Banner */}
        <div className="hidden lg:block relative z-10 space-y-3">
          <div className="flex items-center justify-between gap-4 xl:gap-5">
            {/* Left: Royal 4-Cornered Portrait Profile Frame + User Name + Login-Style Pills */}
            <div className="flex items-center gap-4 xl:gap-5 min-w-0 shrink-0">
            <div className="rsr-avatar-frame group w-[70px] h-[88px] shrink-0 transition-transform duration-300 hover:scale-[1.03]">
              <span className="rsr-avatar-corner tl" aria-hidden="true" />
              <span className="rsr-avatar-corner tr" aria-hidden="true" />
              <span className="rsr-avatar-corner bl" aria-hidden="true" />
              <span className="rsr-avatar-corner br" aria-hidden="true" />
              <div className="rsr-avatar-frame-inner relative flex items-center justify-center">
                {user?.photo ? (
                  <img
                    src={user.photo}
                    alt={user.name}
                    className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <span className="text-3xl">
                    {isDeveloper ? '🛠️' : isDirector ? '👑' : '👤'}
                  </span>
                )}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-4 bg-gradient-to-t from-[#042b57]/45 to-transparent"
                />
              </div>
              <span
                title={isDeveloper ? 'Verified Developer' : isDirector ? 'Verified Director' : 'Verified Teacher'}
                className="absolute -bottom-2 -right-2 z-10 w-[26px] h-[26px] rounded-full bg-[#062f60] p-[2px] shadow-md flex items-center justify-center"
              >
                <svg viewBox="0 0 24 24" className="w-full h-full" aria-label="Verified">
                  <path
                    fill="#1d9bf0"
                    d="M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.2-2.9-.81-3.91s-2.52-1.27-3.91-.81c-.66-1.31-1.91-2.19-3.34-2.19s-2.67.88-3.33 2.19c-1.4-.46-2.91-.2-3.92.81s-1.26 2.52-.8 3.91c-1.31.67-2.2 1.91-2.2 3.34s.89 2.67 2.2 3.34c-.46 1.39-.21 2.9.8 3.91s2.52 1.26 3.91.81c.67 1.31 1.91 2.19 3.34 2.19s2.68-.88 3.34-2.19c1.39.45 2.9.2 3.91-.81s1.27-2.52.81-3.91c1.31-.67 2.19-1.91 2.19-3.34z"
                  />
                  <path
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 12.2l2.1 2.1 4.4-4.6"
                  />
                </svg>
              </span>
            </div>

            <div className="min-w-0 space-y-1">
              {/* Top Login-Style Badges */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFD400] text-[#053463] text-[11px] font-extrabold shadow-xs">
                  <span>★</span>
                  <span>{en ? `AY ${settings.academicYear}` : `ឆ្នាំសិក្សា ${settings.academicYear}`}</span>
                </span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#dc2626] text-white text-[11px] font-bold shadow-xs">
                  {en ? 'Management System' : 'ប្រព័ន្ធគ្រប់គ្រង'}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-blue-100/90 font-medium pl-1">
                  <Calendar className="w-3 h-3 shrink-0" />
                  <span>{getFullDateString(lang)}</span>
                </span>
              </div>

              {/* Greeting & User Name */}
              <div className="flex items-baseline gap-2 min-w-0">
                <h1 className="text-2xl font-bold leading-[1.45] py-0.5 tracking-tight drop-shadow-xs whitespace-nowrap">
                  {user?.name || (isDirector ? 'រិន សារ៉ន' : en ? 'Teacher' : 'គ្រូបង្រៀន')}
                </h1>
                <span className="text-xs text-blue-100/80 font-medium shrink-0">
                  • {getGreeting(lang)}
                </span>
              </div>

              {/* Role + Class + School Code Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-bold backdrop-blur-xs ${
                  isDeveloper
                    ? 'bg-violet-900/70 border-violet-300/50 text-amber-200'
                    : 'bg-white/15 border-white/25 text-white'
                }`}>
                  {isDeveloper
                    ? en ? 'Developer (Super Admin)' : 'Developer • អ្នកគ្រប់គ្រងប្រព័ន្ធ'
                    : isDirector
                      ? en ? 'Director' : 'នាយកសាលា'
                      : en ? 'Teacher' : 'គ្រូបង្រៀន'}
                </span>
                {myAssignedClasses.length > 0 && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/12 border border-[#FFD400]/50 text-[#FFE875] text-[11px] font-bold">
                    {myAssignedClasses[0].name}
                    {myAssignedClasses.length > 1 ? ` +${fmtNum(myAssignedClasses.length - 1)}` : ''}
                  </span>
                )}
                {settings.schoolCode && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-white/10 border border-white/20 text-[10px] font-sans font-semibold text-blue-100">
                    ID: {settings.schoolCode}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Center (xl+): Inspirational Teacher & Education Quote Card */}
          <div className="hidden xl:flex flex-1 justify-center min-w-0 px-1">
            {renderQuoteCard('w-full max-w-[380px]')}
          </div>

          {/* Right: Login-Style School Identity + Live Stats Glass Card */}
          <div className="bg-white/10 backdrop-blur-xs border border-white/20 rounded-2xl px-4 xl:px-5 py-3 min-w-[295px] shrink-0 space-y-2">
            <div className="flex items-center justify-between gap-3 border-b border-white/15 pb-1.5">
              <div className="flex items-center gap-2 min-w-0">
                <img
                  src="./logo.png"
                  alt="RSR Logo"
                  className="w-7 h-7 rounded-full bg-white p-0.5 object-contain shadow-xs shrink-0"
                />
                <div className="min-w-0">
                  <p className="font-moul text-[12.5px] xl:text-[13px] text-white leading-[1.85] pt-0.5 pb-0.5 whitespace-nowrap">
                    {settings.schoolNameKh}
                  </p>
                  <p className="text-[10px] font-sans font-extrabold text-[#FFD400] tracking-wider uppercase truncate">
                    {settings.schoolNameEn}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="text-xl font-extrabold leading-tight text-white">
                  {fmtNum(stats.totalStudents)}
                </div>
                <div className="text-[10px] text-blue-100/85">{en ? 'Students' : 'សិស្សសរុប'}</div>
              </div>
              <div className="border-x border-white/15">
                <div className="text-xl font-extrabold leading-tight text-white">
                  {fmtNum(stats.totalClasses)}
                </div>
                <div className="text-[10px] text-blue-100/85">{en ? 'Classes' : 'ថ្នាក់រៀន'}</div>
              </div>
              <div>
                <div className="text-xl font-extrabold leading-tight text-[#FFD400]">
                  {stats.attendance.rate !== null ? `${fmtNum(stats.attendance.rate)}%` : '—'}
                </div>
                <div className="text-[10px] text-blue-100/85">{en ? 'Today Att.' : 'វត្តមានថ្ងៃនេះ'}</div>
              </div>
            </div>
          </div>
          </div>

          {/* Compact Desktop Quote Ribbon (1024px–1279px) */}
          <div className="xl:hidden pt-0.5">
            {renderQuoteCard('w-full', true)}
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* 2. PASTEL KHMER-PATTERNED SHORTCUT TILES (4×2 mobile, 8×1 desktop!) */}
      {/* ================================================================ */}
      <div className="grid gap-2 sm:gap-3 grid-cols-4 xl:grid-cols-8">
        {shortcutTiles.map(tile => {
          const Icon = tile.icon;
          return (
            <button
              key={tile.id}
              onClick={() => onNavigate(tile.id)}
              className="plp-shortcut focus:outline-none min-h-[76px] sm:min-h-[84px] px-1.5 sm:px-2"
              style={{ '--tile': tile.color }}
            >
              <Icon className="plp-shortcut-icon w-5 h-5 sm:w-7 sm:h-7 stroke-[2.2]" />
              <span className="relative z-10 text-[10px] sm:text-xs font-bold leading-snug text-center line-clamp-1">
                {tile.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* ================================================================ */}
      {/* 2B. PLP-SMS 4-CARD LIVE KPI STATS STRIP                           */}
      {/* ================================================================ */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        <button
          onClick={() => onNavigate(isDirector ? 'classes' : 'students')}
          className="plp-card p-3 sm:p-3.5 text-left hover:border-[#0a4a8a]/40 hover:shadow-md transition flex items-center gap-3"
        >
          <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center shrink-0">
            <School className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] text-[#6b7280] font-semibold truncate">
              {en ? 'Total Classes' : 'ថ្នាក់រៀនសរុប'}
            </p>
            <p className="text-base sm:text-xl font-extrabold text-[#053463] leading-tight">
              {fmtNum(stats.totalClasses)}
            </p>
          </div>
        </button>

        <button
          onClick={() => onNavigate('students')}
          className="plp-card p-3 sm:p-3.5 text-left hover:border-[#0a4a8a]/40 hover:shadow-md transition flex items-center gap-3"
        >
          <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-sky-50 text-[#0077b6] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] text-[#6b7280] font-semibold truncate">
              {en ? 'Total Students' : 'សិស្សសរុប'}
            </p>
            <p className="text-base sm:text-xl font-extrabold text-[#053463] leading-tight">
              {fmtNum(stats.totalStudents)}{' '}
              <span className="text-[10px] sm:text-[11px] font-bold text-pink-600">
                / {en ? 'F' : 'ស្រី'}: {fmtNum(stats.female)}
              </span>
            </p>
          </div>
        </button>

        <button
          onClick={() => onNavigate('grades')}
          className="plp-card p-3 sm:p-3.5 text-left hover:border-amber-400/60 hover:shadow-md transition flex items-center gap-3"
        >
          <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] text-[#6b7280] font-semibold truncate">
              {en ? 'Missing Grades' : 'សិស្សខ្វះពិន្ទុខែនេះ'}
            </p>
            <p className={`text-base sm:text-xl font-extrabold leading-tight ${missingGradesCount > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
              {fmtNum(missingGradesCount)}
            </p>
          </div>
        </button>

        <button
          onClick={() => onNavigate('attendance')}
          className="plp-card p-3 sm:p-3.5 text-left hover:border-emerald-400/60 hover:shadow-md transition flex items-center gap-3"
        >
          <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <CalendarCheck className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] text-[#6b7280] font-semibold truncate">
              {en ? 'Today Attendance' : 'វត្តមានសិស្សថ្ងៃនេះ'}
            </p>
            <p className="text-base sm:text-xl font-extrabold text-[#053463] leading-tight">
              {stats.attendance.rate !== null ? `${fmtNum(stats.attendance.rate)}%` : '—'}{' '}
              <span className="text-[10px] font-semibold text-[#6b7280]">
                ({fmtNum(stats.attendance.recorded)}/{fmtNum(stats.totalStudents)})
              </span>
            </p>
          </div>
        </button>
      </div>

      {/* ================================================================ */}
      {/* 3. INTERACTIVE CLASS SWITCHER CARD (PLP ◀ ថ្នាក់ទី ១ ▶ Card!)     */}
      {/* ================================================================ */}
      <section className="plp-card overflow-hidden">
        {activeClass ? (
          <>
            <div className="bg-gradient-to-r from-[#053463] via-[#0a4a8a] to-[#0d5ea8] text-white px-4 py-3 flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={switcherClasses.length <= 1}
                onClick={() => setClassIdx(i => (i - 1 + switcherClasses.length) % switcherClasses.length)}
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 disabled:opacity-35 flex items-center justify-center transition"
                aria-label="ថ្នាក់មុន"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <div className="text-center min-w-0">
                <h2 className="text-base sm:text-lg font-bold truncate flex items-center justify-center gap-2">
                  <span>{activeClass.name}</span>
                  {myAssignedClasses.some(m => m.id === activeClass.id) && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-400 text-[#053463]">
                      ថ្នាក់ខ្ញុំ
                    </span>
                  )}
                </h2>
                <p className="text-[11px] text-blue-100 truncate">
                  គ្រូ៖ {activeClass.teacher || 'មិនទាន់ចាត់តាំង'} • សិស្ស{' '}
                  {toKhmerNum(activeClass.studentsList?.length || 0)}/{toKhmerNum(activeClass.capacity || 30)} នាក់
                  {activeClassAtt?.markedClasses > 0 && ` • វត្តមាន ${toKhmerNum(activeClassAtt.rate)}%`}
                </p>
              </div>

              <button
                type="button"
                disabled={switcherClasses.length <= 1}
                onClick={() => setClassIdx(i => (i + 1) % switcherClasses.length)}
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 disabled:opacity-35 flex items-center justify-center transition"
                aria-label="ថ្នាក់បន្ទាប់"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { page: 'students', label: en ? 'Students' : 'បញ្ជីសិស្ស', desc: en ? `${activeClass.studentsList?.length || 0} students` : `${toKhmerNum(activeClass.studentsList?.length || 0)} នាក់`, icon: Users, color: '#0077b6' },
                { page: 'attendance', label: en ? 'Today Attendance' : 'វត្តមានថ្ងៃនេះ', desc: activeClassAtt?.markedClasses > 0 ? `✓ ${fmtNum(activeClassAtt.rate)}%` : en ? 'Not marked' : 'មិនទាន់កត់', icon: CalendarCheck, color: '#b45309' },
                { page: 'grades', label: en ? 'Grades & Exams' : 'ពិន្ទុ & ប្រឡង', desc: en ? 'Scores, Rank & Exams' : 'បញ្ចូល & ប្រឡង A4', icon: Award, color: '#0f766e' },
                { page: 'timetable', label: en ? 'Timetable' : 'កាលវិភាគ', desc: en ? 'Mon – Fri' : 'ចន្ទ – សុក្រ', icon: Calendar, color: '#a21caf' }
              ].map(act => {
                const Icon = act.icon;
                return (
                  <button
                    key={act.page}
                    onClick={() => onNavigate(act.page, activeClass.id)}
                    className="group rounded-2xl p-3.5 border border-[#e8edf5] hover:border-[#0a4a8a]/40 bg-[#f8fafd] hover:bg-white shadow-2xs hover:shadow-md transition flex flex-col items-center text-center gap-1.5"
                  >
                    <span
                      className="w-11 h-11 rounded-2xl flex items-center justify-center transition group-hover:scale-110"
                      style={{ backgroundColor: `${act.color}18`, color: act.color }}
                    >
                      <Icon className="w-6 h-6" />
                    </span>
                    <span className="text-xs sm:text-sm font-bold text-[#053463]">{act.label}</span>
                    <span className="text-[10px] sm:text-[11px] text-[#6b7280] font-semibold">{act.desc}</span>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <div className="p-8 text-center text-[#6b7280] space-y-1.5">
            <School className="w-10 h-10 mx-auto text-slate-300" />
            <p className="text-sm font-bold text-[#053463]">
              មិនទាន់មានថ្នាក់រៀនត្រូវបានចាត់តាំងឱ្យអ្នកនៅឡើយទេ
            </p>
            <p className="text-xs">សូមទាក់ទងលោកនាយកសាលា ដើម្បីចាត់តាំងថ្នាក់ទទួលបន្ទុក។</p>
          </div>
        )}
      </section>

      {/* ================================================================ */}
      {/* 4. CORE SCHOOL OPERATIONS CARDS (Replacing Agreements & Plans)   */}
      {/* ================================================================ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left Card: Director = Tuition & Staff/Attendance | Teacher = Homework & Exams */}
        {isDirector ? (
          <section className="plp-card p-4 sm:p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm sm:text-base font-bold text-[#053463] flex items-center gap-2">
                <span>{en ? 'Finance & Daily Status' : 'ថ្លៃសិក្សា & វត្តមានថ្ងៃនេះ'}</span>
              </h2>
              <button
                onClick={() => onNavigate('tuition')}
                className="text-xs font-bold text-[#0a4a8a] hover:underline inline-flex items-center gap-0.5"
              >
                <span>{en ? 'Open' : 'មើលទាំងអស់'}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              onClick={() => onNavigate(stats.unassignedClasses.length > 0 ? 'classes' : 'attendance')}
              className="w-full flex items-center gap-3 p-3 rounded-xl bg-[#f8fafd] hover:bg-[#eef3fa] border border-[#e8edf5] transition text-left"
            >
              <span
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                  stats.unassignedClasses.length === 0
                    ? 'bg-emerald-600 text-white'
                    : 'bg-amber-100 text-amber-800 border border-amber-300'
                }`}
              >
                {stats.unassignedClasses.length === 0 ? <Check className="w-4 h-4 stroke-[3]" /> : fmtNum(stats.unassignedClasses.length)}
              </span>
              <span className="flex-1 text-xs sm:text-sm font-semibold text-[#1f2937] truncate">
                {stats.unassignedClasses.length > 0
                  ? en
                    ? `${stats.unassignedClasses.length} classes need teacher`
                    : `ថ្នាក់មិនទាន់ចាត់តាំងគ្រូ (${toKhmerNum(stats.unassignedClasses.length)})`
                  : en
                    ? 'All classes assigned'
                    : 'គ្រប់ថ្នាក់មានគ្រូបង្រៀនរួច'}
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                  stats.attendance.markedClasses > 0
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                }`}
              >
                {en
                  ? `Att ${stats.attendance.markedClasses}/${stats.attendance.totalClassesWithStudents}`
                  : `វត្តមាន ${toKhmerNum(stats.attendance.markedClasses)}/${toKhmerNum(stats.attendance.totalClassesWithStudents)}`}
              </span>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            <button
              onClick={() => onNavigate('tuition')}
              className="mt-auto flex items-center gap-3.5 p-3 rounded-2xl bg-[#f4f7fb] hover:bg-[#e6eef8] border border-[#e3e9f2] transition text-left"
            >
              <svg width="54" height="54" viewBox="0 0 54 54" className="shrink-0 -rotate-90">
                <circle cx="27" cy="27" r={ringRadius} fill="none" stroke="#dbe5f1" strokeWidth="5" />
                <circle
                  cx="27"
                  cy="27"
                  r={ringRadius}
                  fill="none"
                  stroke={tuitionStats.pct === 100 && totalStudentsInScope > 0 ? '#15803d' : '#5448c0'}
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={leftRingOffset}
                />
              </svg>
              <div className="flex-1 min-w-0">
                <p className="text-xs sm:text-sm font-bold text-[#053463]">
                  {en ? 'Tuition Collection (This Month)' : 'ការប្រមូលថ្លៃសិក្សាខែនេះ'}
                </p>
                <p className="text-xs text-[#4b5563]">
                  <strong>{fmtNum(tuitionStats.paid)}</strong> / {fmtNum(totalStudentsInScope)}{' '}
                  {en ? `students (${tuitionStats.pct}%)` : `នាក់ (${toKhmerNum(tuitionStats.pct)}%)`}
                  {tuitionStats.totalUSD > 0 ? ` • $${tuitionStats.totalUSD.toFixed(2)}` : ''}
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          </section>
        ) : (
          <section className="plp-card p-4 sm:p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm sm:text-base font-bold text-[#053463]">
                {en ? 'Daily Lessons & Exams' : 'ខ្លឹមសារមេរៀន & ការប្រឡង'}
              </h2>
              <button
                onClick={() => onNavigate('lessons')}
                className="text-xs font-bold text-[#0a4a8a] hover:underline inline-flex items-center gap-0.5"
              >
                <span>{en ? 'Open' : 'មើលទាំងអស់'}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              onClick={() => onNavigate('exams')}
              className="w-full flex items-center gap-3 p-3 rounded-xl bg-[#f8fafd] hover:bg-[#eef3fa] border border-[#e8edf5] transition text-left"
            >
              <span className="w-7 h-7 rounded-full bg-teal-50 text-teal-700 border border-teal-200 flex items-center justify-center shrink-0">
                <GraduationCap className="w-4 h-4" />
              </span>
              <span className="flex-1 text-xs sm:text-sm font-semibold text-[#1f2937] truncate">
                {en ? 'Tests & Exams' : 'តេស្ត & ការប្រឡងក្នុងថ្នាក់'}
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200 shrink-0">
                {en ? `${lessonAndExamStats.examCount} exams` : `${toKhmerNum(lessonAndExamStats.examCount)} តេស្ត`}
              </span>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            <button
              onClick={() => onNavigate('lessons')}
              className="mt-auto flex items-center gap-3.5 p-3 rounded-2xl bg-[#f4f7fb] hover:bg-[#e6eef8] border border-[#e3e9f2] transition text-left"
            >
              <svg width="54" height="54" viewBox="0 0 54 54" className="shrink-0 -rotate-90">
                <circle cx="27" cy="27" r={ringRadius} fill="none" stroke="#dbe5f1" strokeWidth="5" />
                <circle
                  cx="27"
                  cy="27"
                  r={ringRadius}
                  fill="none"
                  stroke={lessonAndExamStats.pct === 100 && lessonAndExamStats.totalLogs > 0 ? '#15803d' : '#0284c7'}
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={leftRingOffset}
                />
              </svg>
              <div className="flex-1 min-w-0">
                <p className="text-xs sm:text-sm font-bold text-[#053463]">
                  {en ? `Daily Lessons (${lessonAndExamStats.totalLogs})` : `ខ្លឹមសារមេរៀនខែនេះ (${toKhmerNum(lessonAndExamStats.totalLogs)})`}
                </p>
                <p className="text-xs text-[#4b5563]">
                  <strong>{fmtNum(lessonAndExamStats.approvedCount)}</strong> / {fmtNum(lessonAndExamStats.totalLogs)}{' '}
                  {en ? `reviewed (${lessonAndExamStats.pct}%)` : `បានពិនិត្យ (${toKhmerNum(lessonAndExamStats.pct)}%)`}
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          </section>
        )}

        {/* Right Card: Messages & Upcoming School Calendar Event */}
        <section className="plp-card p-4 sm:p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-bold text-[#053463] flex items-center gap-2">
              <span>{en ? 'Messages & Calendar' : 'សារ & ប្រតិទិនសាលា'}</span>
              {messageStats.pending > 0 && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                  {en ? `${messageStats.pending} pending` : `${toKhmerNum(messageStats.pending)} រង់ចាំ`}
                </span>
              )}
            </h2>
            <button
              onClick={() => onNavigate('messages')}
              className="text-xs font-bold text-[#0a4a8a] hover:underline inline-flex items-center gap-0.5"
            >
              <span>{en ? 'Open' : 'មើលទាំងអស់'}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            onClick={() => onNavigate('messages')}
            className="w-full flex items-center gap-3 p-3 rounded-xl bg-[#f8fafd] hover:bg-[#eef3fa] border border-[#e8edf5] transition text-left"
          >
            <span className="w-7 h-7 rounded-full bg-blue-50 text-[#0a4a8a] border border-blue-200 flex items-center justify-center shrink-0">
              <MessageSquare className="w-4 h-4" />
            </span>
            <span className="flex-1 text-xs sm:text-sm font-semibold text-[#1f2937] truncate">
              {en ? 'Messages & Requests' : 'សារ & សំណើផ្ទៃក្នុង'}
            </span>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                messageStats.pending > 0
                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              }`}
            >
              {messageStats.pending > 0
                ? en ? `${messageStats.pending} pending` : `រង់ចាំ ${toKhmerNum(messageStats.pending)}`
                : en ? 'All clear' : 'គ្មានសំណើថ្មី'}
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>

          <button
            onClick={() => onNavigate('calendar')}
            className="mt-auto flex items-center gap-3.5 p-3 rounded-2xl bg-[#f4f7fb] hover:bg-[#e6eef8] border border-[#e3e9f2] transition text-left"
          >
            <span className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-700 border border-rose-200 flex items-center justify-center shrink-0">
              <CalendarDays className="w-6 h-6" />
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-xs sm:text-sm font-bold text-[#053463] truncate">
                {nextEvent ? nextEvent.title : en ? 'School Calendar' : 'ប្រតិទិនសាលា'}
              </p>
              <p className="text-xs text-[#4b5563]">
                {nextEvent
                  ? `${formatDisplayDate(nextEvent.date)} • ${
                      nextEvent.diffDays === 0
                        ? en ? 'Today!' : 'ថ្ងៃនេះ!'
                        : en ? `In ${nextEvent.diffDays} days` : `នៅសល់ ${toKhmerNum(nextEvent.diffDays)} ថ្ងៃ`
                    }`
                  : en ? 'View holidays & school events' : 'មើលថ្ងៃឈប់សម្រាក និងកម្មវិធីសាលា'}
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>
        </section>
      </div>

      {/* PLP-SMS Staff Summary Strip (Director Only) */}
      {isDirector && (
        <button
          onClick={() => onNavigate('teachers')}
          className="w-full plp-card px-4 py-3 sm:px-5 hover:border-[#0a4a8a]/40 hover:shadow-md transition flex flex-wrap items-center justify-between gap-3 text-left"
        >
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-[#e6eef8] text-[#053463] flex items-center justify-center shrink-0">
              <UserCog className="w-5 h-5" />
            </span>
            <div>
              <p className="text-xs sm:text-sm font-bold text-[#053463]">
                {en ? 'School Staff Statistics' : 'ស្ថិតិបុគ្គលិកក្នុងសាលារៀន'}
              </p>
              <p className="text-[11px] text-[#6b7280]">
                {settings.location}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <div className="text-center">
              <div className="text-base font-extrabold text-[#053463]">{fmtNum(staffCounts.total)}</div>
              <div className="text-[10px] text-[#6b7280]">{en ? 'Total Staff' : 'បុគ្គលិកសរុប'}</div>
            </div>
            <div className="text-center">
              <div className="text-base font-extrabold text-amber-700">{fmtNum(staffCounts.directors)}</div>
              <div className="text-[10px] text-[#6b7280]">{en ? 'Director' : 'នាយក'}</div>
            </div>
            <div className="text-center">
              <div className="text-base font-extrabold text-[#0a4a8a]">{fmtNum(staffCounts.regularTeachers)}</div>
              <div className="text-[10px] text-[#6b7280]">{en ? 'Teachers' : 'គ្រូបង្រៀន'}</div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </div>
        </button>
      )}

      {/* ================================================================ */}
      {/* 5. ANNOUNCEMENTS & ABSENT STUDENTS STRIP                          */}
      {/* ================================================================ */}
      <section className="plp-card p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm sm:text-base font-bold text-[#053463] flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-[#0a4a8a]" />
            <span>{en ? 'Announcements & Today Attendance' : 'សេចក្តីជូនដំណឹង & តាមដានវត្តមានថ្ងៃនេះ'}</span>
          </h2>
          {isDirector && (
            <button
              onClick={() => setIsNoticeFormOpen(o => !o)}
              className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full bg-[#e6eef8] hover:bg-[#d5e3f5] text-[#053463] transition"
            >
              {isNoticeFormOpen ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{isNoticeFormOpen ? (en ? 'Close' : 'បិទ') : (en ? 'New Notice' : 'ប្រកាសថ្មី')}</span>
            </button>
          )}
        </div>

        {isNoticeFormOpen && isDirector && (
          <form onSubmit={handlePostNotice} className="p-3 rounded-xl bg-[#f4f7fb] border border-[#e3e9f2] space-y-2 text-xs">
            <input
              type="text"
              required
              value={noticeForm.title}
              onChange={e => setNoticeForm({ ...noticeForm, title: e.target.value })}
              placeholder="ចំណងជើងសេចក្តីជូនដំណឹង..."
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white font-bold focus:outline-none focus:border-[#053463]"
            />
            <textarea
              rows={2}
              value={noticeForm.body}
              onChange={e => setNoticeForm({ ...noticeForm, body: e.target.value })}
              placeholder="ខ្លឹមសារលម្អិត..."
              className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white resize-none focus:outline-none focus:border-[#053463]"
            />
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <select
                  value={noticeForm.priority}
                  onChange={e => setNoticeForm({ ...noticeForm, priority: e.target.value })}
                  className="px-2 py-1 rounded-lg border border-slate-200 bg-white font-bold"
                >
                  <option value="normal">ធម្មតា</option>
                  <option value="urgent">បន្ទាន់</option>
                </select>
                <label className="inline-flex items-center gap-1 text-slate-600 font-semibold">
                  <input
                    type="checkbox"
                    checked={noticeForm.pinned}
                    onChange={e => setNoticeForm({ ...noticeForm, pinned: e.target.checked })}
                  />
                  ខ្ទាស់
                </label>
              </div>
              <button type="submit" className="px-3.5 py-1.5 rounded-lg bg-[#053463] text-white font-bold">
                ផ្សព្វផ្សាយ
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-2 max-h-40 overflow-y-auto custom-scrollbar">
            {announcements.length === 0 ? (
              <p className="text-center text-xs text-[#6b7280] py-4 bg-[#f8fafd] rounded-xl border border-dashed border-[#d8e1ec]">
                មិនទាន់មានសេចក្តីជូនដំណឹងថ្មីនៅឡើយទេ
              </p>
            ) : (
              announcements.map(ann => (
                <div
                  key={ann.id}
                  className={`rounded-xl p-2.5 border text-xs space-y-0.5 ${
                    ann.priority === 'urgent' ? 'bg-[#fde8ec] border-[#fecdd3]' : 'bg-[#f8fafd] border-[#e8edf5]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-bold text-[#053463] inline-flex items-center gap-1">
                      {ann.pinned && <Pin className="w-3 h-3 text-amber-500 shrink-0" />}
                      {ann.title}
                    </span>
                    {isDirector && (
                      <button onClick={() => deleteAnnouncement(ann.id)} className="text-slate-400 hover:text-rose-600 shrink-0">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  {ann.body && <p className="text-[#4b5563] leading-relaxed">{ann.body}</p>}
                </div>
              ))
            )}
          </div>

          <div>
            {stats.attendance.absentStudents.length === 0 ? (
              <div className="h-full min-h-[56px] flex items-center justify-center text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 font-semibold">
                {stats.attendance.recorded > 0 ? '✓ គ្មានសិស្សអវត្តមានថ្ងៃនេះទេ' : 'មិនទាន់មានកំណត់ត្រាវត្តមានថ្ងៃនេះ'}
              </div>
            ) : (
              <div className="space-y-1.5 max-h-40 overflow-y-auto custom-scrollbar">
                {stats.attendance.absentStudents.map((st, idx) => (
                  <div
                    key={`${st.classId}-${st.id}-${idx}`}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[#f8fafd] border border-[#e8edf5] text-xs"
                  >
                    <span className="font-bold text-[#1f2937] truncate">
                      {st.name} <span className="font-normal text-[#6b7280]">({st.className})</span>
                    </span>
                    <span className="flex items-center gap-1 shrink-0">
                      {st.parentPhone && (
                        <a href={`tel:${st.parentPhone}`} className="p-1 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <Phone className="w-3 h-3" />
                        </a>
                      )}
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${st.status === 'permission' ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700'}`}>
                        {st.status === 'permission' ? 'ច្បាប់' : 'អត់'}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
