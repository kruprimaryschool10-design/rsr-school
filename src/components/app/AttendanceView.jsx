import React, { useState, useEffect, useMemo } from 'react';
import {
  CheckCircle2,
  XCircle,
  FileText,
  Clock,
  Save,
  Calendar,
  CheckCheck,
  Users,
  Download,
  Printer,
  Phone,
  LogIn,
  LogOut,
  ShieldCheck,
  UserCheck,
  AlertCircle,
  Search,
  ChevronRight,
  Sun,
  Sunset,
  MapPin,
  RefreshCw,
  Settings2,
  School,
  Navigation,
  X,
  CheckSquare,
  ArrowLeft,
  User,
  LayoutGrid,
  List,
  ShieldAlert,
  AlertTriangle,
  Send,
  ExternalLink,
  Lock,
  Mail,
  Trash2,
  Plus,
  CalendarDays
} from 'lucide-react';
import { useGpsLocation } from '../../utils/gpsManager';
import { LocationGuideModal } from './LocationGateBanner';
import SheetLetterhead from './SheetLetterhead';
import {
  getTodayISO,
  formatDisplayDate,
  formatKhmerYearMonth,
  getStoredAttendance,
  saveClassAttendanceWithNotes,
  setClassAttendanceApproval,
  getMonthlyAttendanceReport,
  getStoredTeacherAttendance,
  saveTeacherAttendanceForDate,
  getStoredStaffCheckIns,
  saveStaffCheckIn,
  clearAttendanceForDate,
  getStoredLeaveRequests,
  addLeaveRequest,
  reviewLeaveRequest,
  deleteLeaveRequest,
  getStoredTeachers,
  saveStoredTeachers,
  TEACHER_SHIFT_TYPES,
  getTeacherShiftType,
  getTeacherShiftLabel,
  isTeacherAssignedToShift,
  getDirectorInfo,
  getSchoolSettings,
  saveSchoolSettings,
  normalizeShiftSchedules,
  addMessage,
  downloadCSV,
  toKhmerNum
} from '../../data/schoolData';
import SchoolLocationMap, { calcDistanceMeters } from './SchoolLocationMap';
import ExportButtons from './ExportButtons';
import SheetFooter from './SheetFooter';
import SignatureDate from './SignatureDate';
import A4SheetFrame from './A4SheetFrame';
import OfficialAttendanceSheet from './OfficialAttendanceSheet';
import LettersModal from './LettersModal';
import GuardianLetter from './GuardianLetter';
import StaffLeaveLetter, { leaveShiftLabel } from './StaffLeaveLetter';

function getNowTimeHHMM() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

function calcDurationLabel(inHHMM, outHHMM) {
  if (!inHHMM || !outHHMM || !inHHMM.includes(':') || !outHHMM.includes(':')) return '';
  const [ih, im] = inHHMM.split(':').map(Number);
  const [oh, om] = outHHMM.split(':').map(Number);
  const diff = oh * 60 + om - (ih * 60 + im);
  if (Number.isNaN(diff) || diff <= 0) return '';
  const hrs = Math.floor(diff / 60);
  const mins = diff % 60;
  return `${toKhmerNum(hrs)} ម៉ោង ${toKhmerNum(mins)} នាទី`;
}

function formatTimeShort(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  } catch {
    return '';
  }
}

// Morning keeps exact legacy key `classId` for 100% backward compatibility.
const SHIFT_DEFS = [
  { id: 'morning', label: 'វេនព្រឹក', short: 'ព្រឹក', hours: '07:30-10:30', defaultIn: '07:30', graceMins: 0, defaultOut: '10:30', suffix: '' },
  { id: 'noon', label: 'វេនថ្ងៃត្រង់', short: 'ថ្ងៃត្រង់', hours: '10:30-14:00', defaultIn: '10:30', graceMins: 0, defaultOut: '14:00', suffix: '__noon' },
  { id: 'afternoon', label: 'វេនរសៀល-ល្ងាច', short: 'រសៀល', hours: '13:00-19:00', defaultIn: '13:00', graceMins: 0, defaultOut: '19:00', suffix: '__pm' }
];

function buildShiftDefs(shiftSchedules) {
  const sc = normalizeShiftSchedules(shiftSchedules);
  return SHIFT_DEFS.map(s => {
    if (s.id === 'morning' || s.id === 'afternoon') {
      const cfg = sc[s.id];
      return {
        ...s,
        defaultIn: cfg.start || s.defaultIn,
        graceMins: Math.max(0, Number(cfg.graceMins ?? 0) || 0),
        defaultOut: cfg.end || s.defaultOut,
        hours: `${cfg.start || s.defaultIn}-${cfg.end || s.defaultOut}`
      };
    }
    return s;
  });
}

// Staff teaching shifts match school model: វេនព្រឹក / វេនរសៀល / វេនពេញម៉ោង (morning + afternoon)
const STAFF_SHIFT_DEFS = SHIFT_DEFS.filter(s => s.id === 'morning' || s.id === 'afternoon');

function parseMinutesHHMM(hhmm) {
  if (!hhmm || !String(hhmm).includes(':')) return null;
  const [h, m] = String(hhmm).split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
  return h * 60 + m;
}

function formatMinutesKhmer(totalMins) {
  const m = Math.max(0, Math.round(Number(totalMins) || 0));
  if (m === 0) return '០ នាទី';
  const hrs = Math.floor(m / 60);
  const mins = m % 60;
  if (hrs > 0 && mins > 0) return `${toKhmerNum(hrs)} ម៉ោង ${toKhmerNum(mins)} នាទី`;
  if (hrs > 0) return `${toKhmerNum(hrs)} ម៉ោង`;
  return `${toKhmerNum(mins)} នាទី`;
}

function getShiftTimingFlags(shiftDef, checkInTime, checkOutTime) {
  const startMins = parseMinutesHHMM(shiftDef?.defaultIn);
  const grace = Math.max(0, Number(shiftDef?.graceMins ?? 0) || 0);
  const endMins = parseMinutesHHMM(shiftDef?.defaultOut);
  const inMins = parseMinutesHHMM(checkInTime);
  const outMins = parseMinutesHHMM(checkOutTime);
  const lateMinutes = inMins !== null && startMins !== null && inMins > startMins + grace ? inMins - startMins : 0;
  const earlyMinutes = outMins !== null && endMins !== null && outMins < endMins ? endMins - outMins : 0;
  return { lateMinutes, earlyMinutes };
}

function getShiftDef(shift) {
  return SHIFT_DEFS.find(s => s.id === shift) || SHIFT_DEFS[0];
}

function getAttendanceKey(classId, shift) {
  return `${classId}${getShiftDef(shift).suffix}`;
}

// School operates Monday–Friday (Saturday & Sunday = weekend days off).
// No cutoff closes check-in during the same day; only past Mon–Fri days without check-in/leave auto-mark absent.
function isShiftExpired(dateISO) {
  if (!dateISO) return false;
  const parts = dateISO.split('-').map(Number);
  if (parts.length !== 3) return false;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  const dow = d.getDay();
  if (dow === 0 || dow === 6) return false; // Never auto-mark absent on Saturday/Sunday
  return dateISO < getTodayISO();
}

// Computes a teacher's immutable effective status for a shift:
// 1) Approved Leave -> permission
// 2) Self Check-In -> recorded present/late/permission
// 3) Past school day OR today past shift end -> automatic absent
// 4) Otherwise -> unmarked
function getEffectiveStaffEntry(teacher, dateISO, shiftDef, allCheckIns, allLeaveRequests) {
  // Respect teacher's assigned teaching shift (morning / afternoon / full)
  if (!isTeacherAssignedToShift(teacher, shiftDef.id)) {
    return {
      status: 'off',
      source: 'schedule',
      note: `កំណត់បង្រៀន ${getTeacherShiftLabel(teacher)}`,
      checkIn: null,
      lateMinutes: 0,
      earlyMinutes: 0
    };
  }
  const approvedLeave = (allLeaveRequests || []).find(
    lv =>
      lv.status === 'approved' &&
      (lv.teacherId === teacher.id || (teacher.name && lv.teacherName === teacher.name)) &&
      lv.startDate <= dateISO &&
      (lv.endDate || lv.startDate) >= dateISO &&
      (lv.shiftScope === 'full' || !lv.shiftScope || lv.shiftScope === shiftDef.id)
  );
  if (approvedLeave) {
    return {
      status: 'permission',
      source: 'leave',
      note: `${approvedLeave.leaveType || 'ច្បាប់'}${approvedLeave.reason ? `៖ ${approvedLeave.reason}` : ''}`,
      checkIn: null,
      lateMinutes: 0,
      earlyMinutes: 0
    };
  }
  const key = `${teacher.id}${shiftDef.suffix}`;
  const rec = allCheckIns?.[dateISO]?.[key] || null;
  if (rec && rec.status) {
    const flags = getShiftTimingFlags(shiftDef, rec.checkInTime, rec.checkOutTime);
    const lateMinutes = rec.lateMinutes ?? flags.lateMinutes;
    const earlyMinutes = rec.earlyMinutes ?? flags.earlyMinutes;
    const effStatus = rec.status === 'present' && lateMinutes > 0 ? 'late' : rec.status;
    return { status: effStatus, source: 'self', note: rec.note || '', checkIn: rec, lateMinutes, earlyMinutes };
  }
  if (isShiftExpired(dateISO, shiftDef)) {
    return {
      status: 'absent',
      source: 'auto',
      note: `ហួសម៉ោង${shiftDef.label} (${shiftDef.hours}) — អវត្តមានស្វ័យប្រវត្តិ`,
      checkIn: null,
      lateMinutes: 0,
      earlyMinutes: 0
    };
  }
  return { status: 'unmarked', source: 'pending', note: '', checkIn: null, lateMinutes: 0, earlyMinutes: 0 };
}

const STATUS_OPTIONS = [
  { key: 'present', code: 'P', label: 'វត្តមាន', short: 'មក', activeCls: 'bg-emerald-600 text-white border-emerald-600', icon: CheckCircle2 },
  { key: 'permission', code: 'E', label: 'ច្បាប់', short: 'ច្បាប់', activeCls: 'bg-amber-500 text-white border-amber-500', icon: FileText },
  { key: 'absent', code: 'A', label: 'អវត្តមាន', short: 'អត់', activeCls: 'bg-rose-600 text-white border-rose-600', icon: XCircle },
  { key: 'late', code: 'L', label: 'មកយឺត', short: 'យឺត', activeCls: 'bg-sky-600 text-white border-sky-600', icon: Clock }
];

const CAL_HEADERS = ['ចន្ទ', 'អង្គារ', 'ពុធ', 'ព្រហ', 'សុក្រ', 'សៅរ៍', 'អាទិត្យ'];

function parseLatLngInput(text) {
  const s = String(text || '').trim();
  if (!s) return null;
  // Matches Google Maps @lat,lng | ?q=lat,lng | !3dlat!4dlng | plain "lat, lng"
  const patterns = [
    /@(-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)/,
    /[?&](?:q|ll)=(-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)/,
    /!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/,
    /^\s*(-?\d{1,2}\.\d+)\s*[, ]\s*(-?\d{1,3}\.\d+)\s*$/
  ];
  for (const re of patterns) {
    const m = s.match(re);
    if (m) {
      const lat = Number(m[1]);
      const lng = Number(m[2]);
      if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
        return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
      }
    }
  }
  return null;
}

function formatTime12Parts(hhmmss) {
  if (!hhmmss || !hhmmss.includes(':')) return { hm: '--:--', sec: '00', period: 'AM' };
  const [hStr, mStr, sStr = '00'] = hhmmss.split(':');
  const h = Number(hStr);
  if (Number.isNaN(h)) return { hm: hhmmss.slice(0, 5), sec: sStr, period: '' };
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return { hm: `${String(h12).padStart(2, '0')}:${mStr}`, sec: sStr, period };
}

function formatTime12Label(hhmm) {
  if (!hhmm || !hhmm.includes(':')) return '';
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  if (Number.isNaN(h)) return hhmm;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${String(h12).padStart(2, '0')}:${mStr} ${period}`;
}

const KHMER_WEEKDAYS = ['ថ្ងៃអាទិត្យ', 'ថ្ងៃចន្ទ', 'ថ្ងៃអង្គារ', 'ថ្ងៃពុធ', 'ថ្ងៃព្រហស្បតិ៍', 'ថ្ងៃសុក្រ', 'ថ្ងៃសៅរ៍'];
const KHMER_MONTHS = ['មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា', 'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ'];

function formatKhmerFullDate(iso) {
  if (!iso) return '';
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3) return iso;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  if (Number.isNaN(d.getTime())) return iso;
  return `${KHMER_WEEKDAYS[d.getDay()]} ទី${parts[2]} ខែ${KHMER_MONTHS[d.getMonth()]} ឆ្នាំ${parts[0]}`;
}

export default function AttendanceView({
  user,
  isDirector,
  isDeveloper = false,
  classes,
  teachers = [],
  settings: settingsProp,
  initialClassId,
  onSelectClassId,
  dataVersion,
  onNavigate
}) {
  const schoolSettings = useMemo(() => settingsProp || getSchoolSettings(), [settingsProp, dataVersion]);
  const schoolLat = Number(schoolSettings.schoolLat ?? 11.864255);
  const schoolLng = Number(schoolSettings.schoolLng ?? 105.739841);
  const geofenceRadius = Math.max(20, Number(schoolSettings.geofenceRadius ?? 200));
  const enforceGeofence = Boolean(schoolSettings.enforceGeofence);
  const locationConfigured = Boolean(schoolSettings.locationConfigured);

  const directorInfo = getDirectorInfo(teachers);
  const [dateISO, setDateISO] = useState(() => getTodayISO());
  const [yearMonth, setYearMonth] = useState(() => getTodayISO().slice(0, 7));
  const [shift, setShift] = useState('morning'); // 'morning' | 'afternoon'
  const [mode, setMode] = useState('self'); // Always open Personal Self Attendance first!
  const [monthlyView, setMonthlyView] = useState('summary'); // 'summary' | 'matrix'
  const [approvalFilter, setApprovalFilter] = useState('all'); // 'all' | 'pending' | 'approved' | 'rejected' | 'unmarked'
  const [studentSearch, setStudentSearch] = useState('');
  const [studentFilter, setStudentFilter] = useState('all'); // 'all' | 'unmarked' | 'issue'
  const [isDirty, setIsDirty] = useState(false);

  const [selectedId, setSelectedId] = useState(() => {
    if (initialClassId && classes.some(c => c.id === initialClassId)) return initialClassId;
    const withStudents = classes.find(c => (c.studentsList?.length || 0) > 0);
    return withStudents?.id || classes[0]?.id || null;
  });

  useEffect(() => {
    if (initialClassId && classes.some(c => c.id === initialClassId)) {
      setSelectedId(initialClassId);
    }
  }, [initialClassId, classes]);

  const currentClass = classes.find(c => c.id === selectedId) || classes[0] || null;
  const students = currentClass?.studentsList || [];
  const shiftStorageKey = currentClass ? getAttendanceKey(currentClass.id, shift) : '';

  const [draft, setDraft] = useState({});
  const [notes, setNotes] = useState({});
  const [times, setTimes] = useState({});
  const [studentViewMode, setStudentViewMode] = useState('cards'); // 'cards' | 'table'
  const [staffViewMode, setStaffViewMode] = useState('cards'); // 'cards' | 'table'
  const [reportEntity, setReportEntity] = useState('student'); // 'student' | 'staff'
  const [lastMeta, setLastMeta] = useState(null);
  const [staffDraft, setStaffDraft] = useState({});
  const [selfNote, setSelfNote] = useState('');
  const [selfStatus, setSelfStatus] = useState('present');
  const [revisionNotes, setRevisionNotes] = useState({});
  const [liveClock, setLiveClock] = useState(() => new Date().toLocaleTimeString('en-GB'));
  const [showSelfCalendar, setShowSelfCalendar] = useState(false);
  const gpsState = useGpsLocation({ autoWatch: mode === 'self', autoInitIfGranted: true });
  const [showLocationGuide, setShowLocationGuide] = useState(false);
  const [gpsVerifying, setGpsVerifying] = useState(false);
  const [showLocModal, setShowLocModal] = useState(false);
  const [showClearModal, setShowClearModal] = useState(false);
  const [clearOpts, setClearOpts] = useState({ staff: true, students: true });
  const [locDraft, setLocDraft] = useState({
    schoolLat,
    schoolLng,
    geofenceRadius,
    enforceGeofence
  });
  const [locBusy, setLocBusy] = useState(false);
  const [coordPaste, setCoordPaste] = useState('');
  const [geoNotice, setGeoNotice] = useState(null); // { reason: 'outside'|'no_gps'|'low_accuracy', action: 'in'|'out', noteSent: false }
  const [geoNoticeNote, setGeoNoticeNote] = useState('');
  const [selfReceipt, setSelfReceipt] = useState(null); // { type: 'in'|'out'|'permission', time, checkInTime, duration, distance, note }
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [leaveLetter, setLeaveLetter] = useState(null); // the leave request shown as an official letter
  const [leaveFilter, setLeaveFilter] = useState('all'); // 'all' | 'pending' | 'approved' | 'rejected'
  const [leaveReviewNotes, setLeaveReviewNotes] = useState({});
  const [leaveForm, setLeaveForm] = useState(() => ({
    leaveType: 'ច្បាប់ឈឺ',
    startDate: getTodayISO(),
    endDate: getTodayISO(),
    shiftScope: 'full',
    substituteTeacher: '',
    reason: ''
  }));
  const [toast, setToast] = useState(null);

  const showToast = (msg, tone = 'success') => {
    setToast({ msg, tone });
    setTimeout(() => setToast(null), 2800);
  };

  const refreshGPS = async (silent = false) => {
    const res = await gpsState.refresh(true);
    if (res.ok && !silent) {
      showToast('បានធ្វើបច្ចុប្បន្នភាពទីតាំង GPS រួចរាល់!');
    } else if (!res.ok && !silent && (res.errorCode === 'denied' || res.errorCode === 'unavailable' || res.errorCode === 'insecure')) {
      setShowLocationGuide(true);
    }
    return res;
  };

  useEffect(() => {
    if (mode !== 'self' || showLocModal) return undefined;
    const timer = setInterval(() => {
      setLiveClock(new Date().toLocaleTimeString('en-GB'));
    }, 1000);
    return () => clearInterval(timer);
  }, [mode, showLocModal]);

  const distanceMeters = useMemo(() => {
    if (gpsState.lat === null || gpsState.lng === null) return null;
    return calcDistanceMeters(schoolLat, schoolLng, gpsState.lat, gpsState.lng);
  }, [schoolLat, schoolLng, gpsState.lat, gpsState.lng]);

  const isLowAccuracy = gpsState.accuracy !== null && gpsState.accuracy > Math.max(500, geofenceRadius * 2);
  const isInsideZone = distanceMeters !== null && distanceMeters <= geofenceRadius && !gpsState.isStale;
  const geofenceBlocked = enforceGeofence && (!isInsideZone || gpsState.lat === null || gpsState.isStale);

  const openLocationConfig = () => {
    setLocDraft({
      schoolLat,
      schoolLng,
      geofenceRadius,
      enforceGeofence
    });
    setShowLocModal(true);
  };

  const handleUseCurrentGPSForSchool = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      showToast('ឧបករណ៍នេះមិនគាំទ្រ GPS ទេ', 'error');
      return;
    }
    setLocBusy(true);
    navigator.geolocation.getCurrentPosition(
      pos => {
        setLocDraft(prev => ({
          ...prev,
          schoolLat: Number(pos.coords.latitude.toFixed(6)),
          schoolLng: Number(pos.coords.longitude.toFixed(6))
        }));
        setLocBusy(false);
        showToast('បានទាញយកកូអរដោនេ GPS បច្ចុប្បន្ន!');
      },
      () => {
        setLocBusy(false);
        showToast('មិនអាចចាប់ទីតាំង GPS បានទេ — សូមចុចលើផែនទីផ្ទាល់', 'error');
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  const handleConfirmClearToday = () => {
    if (!isDeveloper) return;
    if (!clearOpts.staff && !clearOpts.students) {
      showToast('សូមជ្រើសប្រភេទទិន្នន័យយ៉ាងហោចណាស់ ១ ដើម្បីសម្អាត!', 'error');
      return;
    }
    clearAttendanceForDate(dateISO, clearOpts);
    if (clearOpts.students) {
      setDraft({});
      setNotes({});
      setTimes({});
      setLastMeta(null);
      setIsDirty(false);
    }
    if (clearOpts.staff) {
      setStaffDraft({});
      setSelfNote('');
      setSelfReceipt(null);
    }
    setShowClearModal(false);
    showToast(`បានសម្អាតទិន្នន័យវត្តមានថ្ងៃទី ${formatDisplayDate(dateISO)} រួចរាល់!`);
  };

  const handleSaveSchoolLocation = () => {
    const lat = Number(locDraft.schoolLat);
    const lng = Number(locDraft.schoolLng);
    const rad = Math.max(20, Math.min(5000, Number(locDraft.geofenceRadius) || 200));
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      showToast('កូអរដោនេ Latitude / Longitude មិនត្រឹមត្រូវទេ', 'error');
      return;
    }
    saveSchoolSettings({
      ...schoolSettings,
      schoolLat: lat,
      schoolLng: lng,
      geofenceRadius: rad,
      enforceGeofence: Boolean(locDraft.enforceGeofence),
      geofencePolicyStrict: true,
      locationConfigured: true
    });
    setCoordPaste('');
    setShowLocModal(false);
    showToast(`បានរក្សាទុកទីតាំងសាលា (ព្រំដែន ${rad} ម៉ែត្រ)!`);
  };

  const handleApplyCoordPaste = () => {
    const parsed = parseLatLngInput(coordPaste);
    if (!parsed) {
      showToast('មិនអាចអានកូអរដោនេបានទេ — សូមបិទភ្ជាប់ Link Google Maps ឬ 11.8643, 105.7398', 'error');
      return;
    }
    setLocDraft(p => ({ ...p, schoolLat: parsed.lat, schoolLng: parsed.lng }));
    setCoordPaste('');
    showToast(`បានកំណត់កូអរដោនេ ${parsed.lat}, ${parsed.lng}!`);
  };

  const staffVersion = useMemo(() => JSON.stringify(getStoredTeacherAttendance()[dateISO] || null), [dateISO, dataVersion]);
  useEffect(() => {
    if (isDirector) {
      const all = getStoredTeacherAttendance();
      setStaffDraft({ ...(all[dateISO] || {}) });
    }
  }, [isDirector, dateISO, staffVersion]);

  // Reload the form only when this sheet itself changed, so other people's updates never erase unsaved marks
  const sheetVersion = useMemo(
    () => JSON.stringify(getStoredAttendance()[dateISO]?.[shiftStorageKey] || null),
    [dateISO, shiftStorageKey, dataVersion]
  );
  useEffect(() => {
    if (!currentClass) return;
    const all = getStoredAttendance();
    const entry = all[dateISO]?.[shiftStorageKey];
    if (entry && entry.records) {
      setDraft({ ...entry.records });
      setNotes({ ...(entry.notes || {}) });
      setTimes({ ...(entry.times || {}) });
      setLastMeta({
        markedBy: entry.markedBy,
        updatedAt: entry.updatedAt,
        approval: entry.approval || { status: 'pending' }
      });
    } else {
      setDraft({});
      setNotes({});
      setTimes({});
      setLastMeta(null);
    }
    setIsDirty(false);
  }, [currentClass?.id, shiftStorageKey, dateISO, sheetVersion]);

  // One letter per student per day, covering all shifts. Only saved sheets count, never marks still being changed
  const [letterFor, setLetterFor] = useState(null); // null | 'all' | student id
  const guardianLetters = useMemo(() => {
    if (!currentClass) return [];
    const missed = ['absent', 'permission'];
    const saved = getStoredAttendance()[dateISO] || {};
    const month = getMonthlyAttendanceReport(currentClass, dateISO.slice(0, 7));
    return month.rows
      .filter(r => missed.includes(r.byDate[dateISO]))
      .map(r => {
        const upToDay = month.dates.filter(d => d <= dateISO).map(d => r.byDate[d]);
        return {
          student: r.student,
          status: r.byDate[dateISO],
          shifts: SHIFT_DEFS.map(s => {
            const entry = saved[getAttendanceKey(currentClass.id, s.id)];
            return {
              id: s.id,
              label: s.label,
              status: entry?.records?.[r.student.id],
              note: String(entry?.notes?.[r.student.id] || '').trim()
            };
          }).filter(s => missed.includes(s.status)),
          absentDays: upToDay.filter(s => s === 'absent').length,
          leaveDays: upToDay.filter(s => s === 'permission').length
        };
      });
  }, [currentClass, dateISO, dataVersion, sheetVersion]);

  const allCheckIns = useMemo(() => getStoredStaffCheckIns(), [dataVersion]);
  const allLeaveRequests = useMemo(() => getStoredLeaveRequests(), [dataVersion]);
  const configuredShiftDefs = useMemo(() => buildShiftDefs(schoolSettings.shiftSchedules), [schoolSettings.shiftSchedules]);
  const configuredStaffShifts = useMemo(
    () => configuredShiftDefs.filter(s => s.id === 'morning' || s.id === 'afternoon'),
    [configuredShiftDefs]
  );
  const activeShiftDef = configuredShiftDefs.find(s => s.id === shift) || configuredShiftDefs[0];
  const selfShiftKey = user?.id ? `${user.id}${activeShiftDef.suffix}` : '';
  const myStaffRecord = useMemo(
    () =>
      teachers.find(t => t.id === user?.id || (user?.username && t.username === user.username)) || user,
    [teachers, user]
  );
  const myShiftType = getTeacherShiftType(myStaffRecord);
  const myShiftLabel = getTeacherShiftLabel(myStaffRecord);
  const canCheckActiveShift = isTeacherAssignedToShift(myStaffRecord, activeShiftDef.id);

  // Auto-select teacher's assigned shift when viewing Self Attendance or Staff Monitoring
  useEffect(() => {
    if (mode !== 'self' && mode !== 'staff') return;
    if (shift === 'noon') {
      setShift(myShiftType === 'afternoon' ? 'afternoon' : 'morning');
      return;
    }
    if (mode === 'self' && myShiftType === 'morning' && shift !== 'morning') {
      setShift('morning');
    } else if (mode === 'self' && myShiftType === 'afternoon' && shift !== 'afternoon') {
      setShift('afternoon');
    }
  }, [mode, myShiftType]);

  const approvedLeaveForSelfShift = useMemo(
    () =>
      allLeaveRequests.find(
        lv =>
          lv.status === 'approved' &&
          (lv.teacherId === user?.id || (user?.name && lv.teacherName === user.name)) &&
          lv.startDate <= dateISO &&
          (lv.endDate || lv.startDate) >= dateISO &&
          (lv.shiftScope === 'full' || !lv.shiftScope || lv.shiftScope === activeShiftDef.id)
      ) || null,
    [allLeaveRequests, user?.id, user?.name, dateISO, activeShiftDef.id]
  );
  const myBaseLeave = Boolean(approvedLeaveForSelfShift || (user?.id && allCheckIns[dateISO]?.[user.id]?.status === 'permission'));
  const myTodayCheckIn = (selfShiftKey && allCheckIns[dateISO]?.[selfShiftKey]) || null;
  const myTimingFlags = getShiftTimingFlags(activeShiftDef, myTodayCheckIn?.checkInTime, myTodayCheckIn?.checkOutTime);
  const myLateMinutes = myTodayCheckIn?.lateMinutes ?? myTimingFlags.lateMinutes;
  const myEarlyMinutes = myTodayCheckIn?.earlyMinutes ?? myTimingFlags.earlyMinutes;
  const shiftExpiredNow = isShiftExpired(dateISO, activeShiftDef);

  const handleUpdateTeacherShift = (teacherObj, nextShift) => {
    if (!isDirector || !teacherObj) return;
    const all = getStoredTeachers();
    const updated = all.map(t => (t.id === teacherObj.id ? { ...t, shiftType: nextShift } : t));
    saveStoredTeachers(updated);
    const label = TEACHER_SHIFT_TYPES.find(s => s.id === nextShift)?.label || 'វេនពេញម៉ោង';
    showToast(`បានកំណត់ «${teacherObj.name}» បង្រៀន ${label}!`);
  };

  // Student Attendance Immutability & Ownership Logic:
  // - Only the assigned homeroom/class teacher can mark their own class (even Director cannot mark other teachers' classes)
  // - Once submitted/saved, student attendance is permanently read-only for EVERYONE for fairness
  const canMarkCurrentClass = Boolean(
    currentClass && (currentClass.teacherId === user?.id || (user?.name && currentClass.teacher === user.name))
  );
  const isStudentSheetLocked = Boolean(lastMeta?.markedBy);
  const studentControlsLocked = isStudentSheetLocked || !canMarkCurrentClass;

  useEffect(() => {
    setSelfNote(myTodayCheckIn?.note || '');
    setSelfStatus(myTodayCheckIn?.status || 'present');
  }, [myTodayCheckIn?.note, myTodayCheckIn?.status, dateISO, shift]);

  const myMonthlyCheckIns = useMemo(() => {
    if (!user?.id) return { rows: [], present: 0, late: 0, permission: 0, byDate: {} };
    const byDate = {};
    const rows = Object.keys(allCheckIns)
      .filter(d => {
        if (!d.startsWith(yearMonth)) return false;
        const day = allCheckIns[d] || {};
        return Boolean(day[user.id] || day[`${user.id}__noon`] || day[`${user.id}__pm`]);
      })
      .sort((a, b) => b.localeCompare(a))
      .map(d => {
        const day = allCheckIns[d] || {};
        const picked = day[user.id] || day[`${user.id}__noon`] || day[`${user.id}__pm`];
        const rec = { date: d, ...picked };
        byDate[d] = rec;
        return rec;
      });
    return {
      rows,
      byDate,
      present: rows.filter(r => r.status === 'present').length,
      late: rows.filter(r => r.status === 'late').length,
      permission: rows.filter(r => r.status === 'permission').length
    };
  }, [allCheckIns, user?.id, yearMonth]);

  // Real Mon–Sun monthly calendar matrix for Personal Attendance
  const calendarCells = useMemo(() => {
    const [yStr, mStr] = yearMonth.split('-');
    const year = Number(yStr);
    const monthIdx = Number(mStr) - 1;
    if (!year || Number.isNaN(monthIdx)) return [];
    const firstDay = new Date(year, monthIdx, 1);
    const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
    // Convert Sunday=0..Saturday=6 into Monday=0..Sunday=6
    const startOffset = (firstDay.getDay() + 6) % 7;
    const cells = [];
    for (let i = 0; i < startOffset; i++) cells.push({ empty: true, key: `pad-${i}` });
    for (let day = 1; day <= daysInMonth; day++) {
      const iso = `${yStr}-${mStr}-${String(day).padStart(2, '0')}`;
      const colIdx = (startOffset + day - 1) % 7;
      cells.push({
        empty: false,
        key: iso,
        iso,
        day,
        isWeekend: colIdx >= 5,
        rec: myMonthlyCheckIns.byDate[iso] || null
      });
    }
    return cells;
  }, [yearMonth, myMonthlyCheckIns.byDate]);

  const handleSelectClass = id => {
    setSelectedId(id);
    if (onSelectClassId) onSelectClassId(id);
  };

  const setStatus = (studentId, status) => {
    if (studentControlsLocked) return;
    setDraft(prev => ({ ...prev, [studentId]: status }));
    if (status === 'present' || status === 'late') {
      setTimes(prev => (
        prev[studentId]?.checkIn
          ? prev
          : {
              ...prev,
              [studentId]: {
                checkIn: activeShiftDef.defaultIn,
                checkOut: activeShiftDef.defaultOut
              }
            }
      ));
    }
    setIsDirty(true);
  };

  const setNote = (studentId, text) => {
    if (studentControlsLocked) return;
    setNotes(prev => ({ ...prev, [studentId]: text }));
    setIsDirty(true);
  };

  const setStudentTime = (studentId, field, value) => {
    if (studentControlsLocked) return;
    setTimes(prev => {
      const curIn = prev[studentId]?.checkIn || activeShiftDef.defaultIn;
      const curOut = prev[studentId]?.checkOut || activeShiftDef.defaultOut;
      const nextIn = field === 'checkIn' ? value : curIn;
      const nextOut = field === 'checkOut' ? value : curOut;
      if (nextIn && nextOut && nextOut < nextIn) {
        showToast('ម៉ោងចេញវត្តមានមិនអាចមុនម៉ោងចុះវត្តមានបានទេ!', 'error');
        return prev;
      }
      return {
        ...prev,
        [studentId]: { checkIn: nextIn, checkOut: nextOut }
      };
    });
    setIsDirty(true);
  };

  const handleMarkAllPresent = () => {
    const next = {};
    const nextTimes = { ...times };
    students.forEach(st => {
      next[st.id] = 'present';
      if (!nextTimes[st.id]?.checkIn) {
        nextTimes[st.id] = {
          checkIn: activeShiftDef.defaultIn,
          checkOut: activeShiftDef.defaultOut
        };
      }
    });
    setDraft(next);
    setTimes(nextTimes);
    setIsDirty(true);
  };

  const sanitizeAttendancePayload = () => {
    const cleanRecords = {};
    const cleanTimes = {};
    Object.keys(draft).forEach(stId => {
      const s = draft[stId];
      if (!s) return;
      cleanRecords[stId] = s;
      // Only keep check-in/out times for present or late students
      if ((s === 'present' || s === 'late') && times[stId]) {
        cleanTimes[stId] = times[stId];
      }
    });
    return { cleanRecords, cleanTimes };
  };

  const handleSave = () => {
    if (!currentClass) return;
    if (!canMarkCurrentClass) {
      showToast('អ្នកអាចចុះវត្តមានបានតែសិស្សក្នុងថ្នាក់ដែលអ្នកបង្រៀនប៉ុណ្ណោះ!', 'error');
      return;
    }
    if (isStudentSheetLocked) {
      showToast('វត្តមានវេននេះត្រូវបានកត់ត្រារួចរាល់ — មិនអាចកែប្រែបានទេ!', 'error');
      return;
    }
    const { cleanRecords, cleanTimes } = sanitizeAttendancePayload();
    if (Object.keys(cleanRecords).length === 0) {
      showToast('សូមជ្រើសស្ថានភាពវត្តមានសិស្សយ៉ាងហោចណាស់ ១ នាក់មុនរក្សាទុក!', 'error');
      return;
    }
    saveClassAttendanceWithNotes(dateISO, shiftStorageKey, cleanRecords, notes, user?.name || 'គ្រូបង្រៀន', cleanTimes);
    setIsDirty(false);
    showToast(`បានកត់ត្រាវត្តមានថ្នាក់ «${currentClass.name}» (${activeShiftDef.label}) ជាអចិន្ត្រៃយ៍!`);
  };

  const handleSaveAndNextClass = () => {
    if (!currentClass || studentControlsLocked) return;
    const { cleanRecords, cleanTimes } = sanitizeAttendancePayload();
    if (Object.keys(cleanRecords).length === 0) {
      showToast('សូមជ្រើសស្ថានភាពវត្តមានសិស្សយ៉ាងហោចណាស់ ១ នាក់មុនរក្សាទុក!', 'error');
      return;
    }
    saveClassAttendanceWithNotes(dateISO, shiftStorageKey, cleanRecords, notes, user?.name || 'គ្រូបង្រៀន', cleanTimes);
    setIsDirty(false);
    const curIdx = classes.findIndex(c => c.id === currentClass.id);
    const nextCls = curIdx >= 0 ? classes[(curIdx + 1) % classes.length] : null;
    if (nextCls && nextCls.id !== currentClass.id) {
      handleSelectClass(nextCls.id);
      showToast(`បានរក្សាទុក «${currentClass.name}» → ប្តូរទៅ «${nextCls.name}»`);
    } else {
      showToast(`បានរក្សាទុកវត្តមានថ្នាក់ «${currentClass.name}»!`);
    }
  };

  const openGeoRejectionNotice = (action, overrideSnap = null) => {
    const snap = overrideSnap || gpsState;
    const snapDist =
      snap.lat !== null && snap.lng !== null
        ? calcDistanceMeters(schoolLat, schoolLng, snap.lat, snap.lng)
        : null;
    const snapLowAcc = snap.accuracy !== null && snap.accuracy > Math.max(500, geofenceRadius * 2);
    const snapInside = snapDist !== null && snapDist <= geofenceRadius;
    const reason =
      snap.lat === null
        ? 'no_gps'
        : snapLowAcc && !snapInside
          ? 'low_accuracy'
          : 'outside';
    setGeoNoticeNote('');
    setGeoNotice({ reason, action, noteSent: false, time: getNowTimeHHMM() });
  };

  const handleSendGeoNoticeToDirector = () => {
    if (!geoNotice || !user?.id) return;
    const distText = distanceMeters !== null ? `${distanceMeters.toLocaleString()} ម៉ែត្រ` : 'មិនអាចកំណត់បាន';
    const coordText = gpsState.lat !== null ? `${gpsState.lat.toFixed(6)}, ${gpsState.lng.toFixed(6)} (±${gpsState.accuracy}m)` : 'គ្មានសញ្ញា GPS';
    addMessage({
      senderId: user.id,
      senderName: user.name || 'គ្រូបង្រៀន',
      category: 'leave',
      subject: `ជូនដំណឹងវត្តមានក្រៅតំបន់សាលា (${formatDisplayDate(dateISO)})`,
      body: [
        `• បុគ្គលិក៖ ${user.name || '—'}`,
        `• សកម្មភាព៖ ${geoNotice.action === 'out' ? 'ចេញវត្តមាន' : 'ចុះវត្តមាន'} ម៉ោង ${formatTime12Label(geoNotice.time)}`,
        `• ចម្ងាយពីសាលា៖ ${distText} (ព្រំដែនអនុញ្ញាត ${geofenceRadius} ម៉ែត្រ)`,
        `• កូអរដោនេ GPS៖ ${coordText}`,
        `• មូលហេតុ/ការបញ្ជាក់៖ ${geoNoticeNote.trim() || 'ព្យាយាមចុះវត្តមានក្រៅតំបន់សាលា / សុំការពិនិត្យពីលោកនាយក'}`
      ].join('\n')
    });
    setGeoNotice(prev => (prev ? { ...prev, noteSent: true } : null));
    showToast('បានផ្ញើសេចក្តីជូនដំណឹងផ្លូវការជូនលោកនាយករួចរាល់!');
  };

  const isTodaySelected = dateISO === getTodayISO();
  const isLeaveToday = myBaseLeave || myTodayCheckIn?.status === 'permission';
  const hasCheckedInToday = Boolean(myTodayCheckIn?.checkInTime) && !isLeaveToday;
  const hasCheckedOutToday = hasCheckedInToday && Boolean(myTodayCheckIn?.checkOutTime);

  const handleSelfCheckIn = async (forcedStatus = null) => {
    if (!user?.id || gpsVerifying) return;
    const status = forcedStatus || selfStatus || 'present';
    let verified = {
      lat: gpsState.lat,
      lng: gpsState.lng,
      accuracy: gpsState.accuracy,
      distanceMeters,
      insideZone: isInsideZone
    };
    if (status !== 'permission') {
      if (!canCheckActiveShift) {
        showToast(`អ្នកត្រូវបានកំណត់បង្រៀនតែ «${myShiftLabel}» ប៉ុណ្ណោះ — មិនអាចចុះវត្តមានវេននេះបានទេ!`, 'error');
        return;
      }
      if (!isTodaySelected) {
        showToast('អាចចុះវត្តមានបានតែសម្រាប់ថ្ងៃនេះប៉ុណ្ណោះ!', 'error');
        return;
      }
      if (isLeaveToday) {
        showToast('អ្នកបានទទួលច្បាប់សម្រាប់ថ្ងៃនេះរួចហើយ!', 'error');
        return;
      }
      if (hasCheckedInToday) {
        showToast(`${activeShiftDef.label} បានចុះវត្តមានរួចរាល់ហើយ — ១ វេនចុះបានតែ ១ ដង!`, 'error');
        return;
      }
      if (enforceGeofence) {
        if (gpsState.lat === null || gpsState.isStale) {
          setGpsVerifying(true);
          const fresh = await gpsState.refresh(true);
          setGpsVerifying(false);
          const freshDist =
            fresh.ok && fresh.lat !== null && fresh.lng !== null
              ? calcDistanceMeters(schoolLat, schoolLng, fresh.lat, fresh.lng)
              : null;
          const freshInside = freshDist !== null && freshDist <= geofenceRadius;
          verified = {
            lat: fresh.lat,
            lng: fresh.lng,
            accuracy: fresh.accuracy,
            distanceMeters: freshDist,
            insideZone: freshInside
          };
          if (!fresh.ok || freshDist === null || !freshInside) {
            if (fresh.errorCode === 'denied' || fresh.errorCode === 'unavailable' || fresh.errorCode === 'insecure') {
              setShowLocationGuide(true);
            } else {
              openGeoRejectionNotice('in', fresh);
            }
            return;
          }
        } else if (!isInsideZone) {
          openGeoRejectionNotice('in');
          return;
        }
      }
    }
    const time = getNowTimeHHMM();
    const flags = getShiftTimingFlags(activeShiftDef, status === 'permission' ? '' : time, '');
    const effectiveStatus = status !== 'permission' && flags.lateMinutes > 0 ? 'late' : status;
    saveStaffCheckIn(dateISO, status === 'permission' ? user.id : selfShiftKey, {
      status: effectiveStatus,
      checkInTime: status === 'permission' ? '' : time,
      lateMinutes: status === 'permission' ? 0 : flags.lateMinutes,
      note: selfNote.trim(),
      ...(status !== 'permission' && verified.distanceMeters !== null
        ? {
            lat: verified.lat,
            lng: verified.lng,
            distanceMeters: verified.distanceMeters,
            accuracyMeters: verified.accuracy,
            insideZone: verified.insideZone
          }
        : {})
    });
    setSelfReceipt({
      type: status === 'permission' ? 'permission' : 'in',
      status: effectiveStatus,
      date: dateISO,
      time,
      checkInTime: status === 'permission' ? '' : time,
      lateMinutes: status === 'permission' ? 0 : flags.lateMinutes,
      earlyMinutes: 0,
      shiftLabel: activeShiftDef.label,
      distance: verified.distanceMeters,
      accuracy: verified.accuracy,
      note: selfNote.trim()
    });
    showToast(
      status === 'permission'
        ? `បានផ្ញើសំណើច្បាប់ផ្ទាល់ខ្លួនថ្ងៃទី ${formatDisplayDate(dateISO)}!`
        : flags.lateMinutes > 0
          ? `បានចុះវត្តមានម៉ោង ${formatTime12Label(time)} (យឺត ${formatMinutesKhmer(flags.lateMinutes)})!`
          : `បានចុះវត្តមានម៉ោង ${formatTime12Label(time)} (ទាន់ពេល)!`
    );
  };

  const handleSelfCheckOut = async () => {
    if (!user?.id || gpsVerifying) return;
    if (!canCheckActiveShift) {
      showToast(`អ្នកត្រូវបានកំណត់បង្រៀនតែ «${myShiftLabel}» ប៉ុណ្ណោះ — មិនអាចចេញវត្តមានវេននេះបានទេ!`, 'error');
      return;
    }
    if (!isTodaySelected) {
      showToast('អាចចេញវត្តមានបានតែសម្រាប់ថ្ងៃនេះប៉ុណ្ណោះ!', 'error');
      return;
    }
    if (isLeaveToday) {
      showToast('អ្នកមានច្បាប់សម្រាប់ថ្ងៃនេះ — មិនចាំបាច់ចេញវត្តមានទេ!', 'error');
      return;
    }
    if (!hasCheckedInToday) {
      showToast('សូមចុះវត្តមានជាមុនសិន!', 'error');
      return;
    }
    if (hasCheckedOutToday) {
      showToast('អ្នកបានបញ្ចប់ការចុះ និងចេញវត្តមានថ្ងៃនេះរួចរាល់ហើយ!', 'error');
      return;
    }
    let verified = {
      lat: gpsState.lat,
      lng: gpsState.lng,
      accuracy: gpsState.accuracy,
      distanceMeters,
      insideZone: isInsideZone
    };
    if (enforceGeofence) {
      if (gpsState.lat === null || gpsState.isStale) {
        setGpsVerifying(true);
        const fresh = await gpsState.refresh(true);
        setGpsVerifying(false);
        const freshDist =
          fresh.ok && fresh.lat !== null && fresh.lng !== null
            ? calcDistanceMeters(schoolLat, schoolLng, fresh.lat, fresh.lng)
            : null;
        const freshInside = freshDist !== null && freshDist <= geofenceRadius;
        verified = {
          lat: fresh.lat,
          lng: fresh.lng,
          accuracy: fresh.accuracy,
          distanceMeters: freshDist,
          insideZone: freshInside
        };
        if (!fresh.ok || freshDist === null || !freshInside) {
          if (fresh.errorCode === 'denied' || fresh.errorCode === 'unavailable' || fresh.errorCode === 'insecure') {
            setShowLocationGuide(true);
          } else {
            openGeoRejectionNotice('out', fresh);
          }
          return;
        }
      } else if (!isInsideZone) {
        openGeoRejectionNotice('out');
        return;
      }
    }
    const time = getNowTimeHHMM();
    const inTime = myTodayCheckIn.checkInTime;
    const flags = getShiftTimingFlags(activeShiftDef, inTime, time);
    const prevLate = myTodayCheckIn?.lateMinutes ?? flags.lateMinutes;
    saveStaffCheckIn(dateISO, selfShiftKey, {
      status: prevLate > 0 ? 'late' : myTodayCheckIn?.status || 'present',
      checkInTime: inTime,
      checkOutTime: time,
      lateMinutes: prevLate,
      earlyMinutes: flags.earlyMinutes,
      note: selfNote.trim(),
      ...(verified.distanceMeters !== null
        ? {
            checkOutDistanceMeters: verified.distanceMeters,
            checkOutAccuracyMeters: verified.accuracy,
            ...(myTodayCheckIn?.distanceMeters === undefined || myTodayCheckIn?.distanceMeters === null
              ? {
                  distanceMeters: verified.distanceMeters,
                  accuracyMeters: verified.accuracy,
                  insideZone: verified.insideZone,
                  lat: verified.lat,
                  lng: verified.lng
                }
              : {})
          }
        : {})
    });
    setSelfReceipt({
      type: 'out',
      status: prevLate > 0 ? 'late' : myTodayCheckIn?.status || 'present',
      date: dateISO,
      time,
      checkInTime: inTime,
      lateMinutes: prevLate,
      earlyMinutes: flags.earlyMinutes,
      duration: calcDurationLabel(inTime, time),
      shiftLabel: activeShiftDef.label,
      distance: verified.distanceMeters,
      accuracy: verified.accuracy,
      note: selfNote.trim()
    });
    showToast(
      flags.earlyMinutes > 0
        ? `បានចេញវត្តមានម៉ោង ${formatTime12Label(time)} (ចេញមុនម៉ោង ${formatMinutesKhmer(flags.earlyMinutes)})!`
        : `បានចេញវត្តមានម៉ោង ${formatTime12Label(time)} (គ្រប់ម៉ោង)!`
    );
  };

  const handleExportSelfCSV = () => {
    const headers = ['Date', 'Status', 'Check-In', 'Check-Out', 'Duration', 'Note'];
    const rows = myMonthlyCheckIns.rows.map(r => [
      r.date,
      r.status === 'present' ? 'វត្តមាន' : r.status === 'late' ? 'មកយឺត' : 'ច្បាប់',
      r.checkInTime || '',
      r.checkOutTime || '',
      calcDurationLabel(r.checkInTime, r.checkOutTime),
      r.note || ''
    ]);
    downloadCSV(`RSR_MyAttendance_${yearMonth}.csv`, headers, rows);
    showToast(`បានទាញយកប្រវត្តិវត្តមានផ្ទាល់ខ្លួនខែ ${yearMonth}!`);
  };

  const counts = useMemo(() => {
    let present = 0;
    let absent = 0;
    let permission = 0;
    let late = 0;
    let femaleAbsent = 0;
    students.forEach(st => {
      const s = draft[st.id];
      if (s === 'present') present++;
      else if (s === 'absent') {
        absent++;
        if (st.gender === 'ស្រី') femaleAbsent++;
      } else if (s === 'permission') {
        permission++;
        if (st.gender === 'ស្រី') femaleAbsent++;
      } else if (s === 'late') late++;
    });
    const marked = present + absent + permission + late;
    return {
      present,
      absent,
      permission,
      late,
      femaleAbsent,
      marked,
      unmarked: students.length - marked,
      pct: students.length > 0 ? Math.round((marked / students.length) * 100) : 0
    };
  }, [students, draft]);

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return students
      .map((st, idx) => ({ st, no: idx + 1 }))
      .filter(({ st }) => {
        const cur = draft[st.id];
        if (studentFilter === 'unmarked' && cur) return false;
        if (studentFilter === 'issue' && cur !== 'absent' && cur !== 'permission' && cur !== 'late') return false;
        if (!q) return true;
        return (
          String(st.name || '').toLowerCase().includes(q) ||
          String(st.englishName || '').toLowerCase().includes(q)
        );
      });
  }, [students, draft, studentSearch, studentFilter]);

  const staffEntries = useMemo(
    () =>
      teachers.map(t => ({
        teacher: t,
        ...getEffectiveStaffEntry(t, dateISO, activeShiftDef, allCheckIns, allLeaveRequests)
      })),
    [teachers, dateISO, activeShiftDef, allCheckIns, allLeaveRequests]
  );

  const staffCounts = useMemo(() => {
    let present = 0;
    let absent = 0;
    let permission = 0;
    let late = 0;
    let unmarked = 0;
    staffEntries.forEach(e => {
      if (e.status === 'present') present++;
      else if (e.status === 'absent') absent++;
      else if (e.status === 'permission') permission++;
      else if (e.status === 'late') late++;
      else unmarked++;
    });
    return { present, absent, permission, late, unmarked };
  }, [staffEntries]);

  // Director approval table aggregated for the chosen date + shift
  const schoolApprovals = useMemo(() => {
    const all = getStoredAttendance();
    const dayData = all[dateISO] || {};
    return classes.map(cls => {
      const key = getAttendanceKey(cls.id, shift);
      const entry = dayData[key] || null;
      const clsStudents = Array.isArray(cls.studentsList) ? cls.studentsList : [];
      let present = 0;
      let permission = 0;
      let absent = 0;
      let late = 0;
      const marked = Boolean(entry?.records && Object.keys(entry.records).length > 0);
      if (marked) {
        clsStudents.forEach(st => {
          const s = entry.records[st.id];
          if (s === 'present') present++;
          else if (s === 'permission') permission++;
          else if (s === 'absent') absent++;
          else if (s === 'late') late++;
        });
      }
      const approval = entry?.approval || { status: 'pending' };
      return {
        cls,
        storageKey: key,
        total: clsStudents.length,
        marked,
        entry,
        present,
        permission,
        absent,
        late,
        approval
      };
    });
  }, [classes, dateISO, shift, dataVersion]);

  const submittedCount = schoolApprovals.filter(r => r.marked).length;
  const approvedCount = schoolApprovals.filter(r => r.marked && r.approval.status === 'approved').length;
  const rejectedCount = schoolApprovals.filter(r => r.marked && r.approval.status === 'rejected').length;
  const pendingCount = Math.max(0, submittedCount - approvedCount - rejectedCount);

  const pendingByShift = useMemo(() => {
    const all = getStoredAttendance();
    const dayData = all[dateISO] || {};
    const out = {};
    SHIFT_DEFS.forEach(s => {
      out[s.id] = classes.filter(cls => {
        const entry = dayData[getAttendanceKey(cls.id, s.id)];
        const marked = Boolean(entry?.records && Object.keys(entry.records).length > 0);
        return marked && entry.approval?.status !== 'approved' && entry.approval?.status !== 'rejected';
      }).length;
    });
    return out;
  }, [classes, dateISO, dataVersion]);

  const totalPendingAllShifts = SHIFT_DEFS.reduce((acc, s) => acc + (pendingByShift[s.id] || 0), 0);

  const visibleApprovals = schoolApprovals.filter(r => {
    if (approvalFilter === 'unmarked') return !r.marked;
    if (approvalFilter === 'approved') return r.marked && r.approval.status === 'approved';
    if (approvalFilter === 'rejected') return r.marked && r.approval.status === 'rejected';
    if (approvalFilter === 'pending') return r.marked && r.approval.status !== 'approved' && r.approval.status !== 'rejected';
    return true;
  });

  // Monthly report respects Morning vs Afternoon shift seamlessly
  const monthlyReport = useMemo(() => {
    if (!currentClass) return { dates: [], rows: [] };
    if (shift === 'morning') return getMonthlyAttendanceReport(currentClass, yearMonth);
    const all = getStoredAttendance();
    const dates = Object.keys(all)
      .filter(d => d.startsWith(yearMonth) && all[d]?.[shiftStorageKey]?.records && Object.keys(all[d][shiftStorageKey].records).length > 0)
      .sort();
    const rows = students.map((st, idx) => {
      let present = 0;
      let absent = 0;
      let permission = 0;
      let late = 0;
      const byDate = {};
      dates.forEach(d => {
        const s = all[d]?.[shiftStorageKey]?.records?.[st.id] || '';
        byDate[d] = s;
        if (s === 'present') present++;
        else if (s === 'absent') absent++;
        else if (s === 'permission') permission++;
        else if (s === 'late') {
          late++;
          present++;
        }
      });
      const rec = present + absent + permission;
      return {
        no: idx + 1,
        student: st,
        present,
        absent,
        permission,
        late,
        recorded: rec,
        rate: rec > 0 ? Math.round((present / rec) * 100) : null,
        byDate
      };
    });
    return { dates, rows };
  }, [currentClass, students, yearMonth, shift, shiftStorageKey, dataVersion]);

  const monthlyStats = useMemo(() => {
    const rated = monthlyReport.rows.filter(r => r.rate !== null);
    const avgRate = rated.length > 0 ? Math.round(rated.reduce((s, r) => s + r.rate, 0) / rated.length) : null;
    const atRisk = rated.filter(r => r.rate < 80).length;
    return { avgRate, atRisk };
  }, [monthlyReport.rows]);

  const handleExportMonthlyCSV = () => {
    if (!currentClass) return;
    const headers = ['Nº', 'Name in khmer', 'Name in English', 'Sex', 'Present (មក)', 'Permission (ច្បាប់)', 'Absent (អត់)', 'Late (យឺត)', 'Attendance Rate (%)'];
    const rows = monthlyReport.rows.map(r => [
      r.no,
      r.student.name || '',
      r.student.englishName || '',
      r.student.gender || '',
      r.present,
      r.permission,
      r.absent,
      r.late,
      r.rate !== null ? `${r.rate}%` : '-'
    ]);
    downloadCSV(`RSR_Attendance_${currentClass.name}_${shift}_${yearMonth}.csv`, headers, rows);
    showToast(`បានទាញយករបាយការណ៍វត្តមាន Excel/CSV (${yearMonth})!`);
  };

  const handleExportMonthlyMatrixCSV = () => {
    if (!currentClass || monthlyReport.dates.length === 0) return;
    const headers = [
      'Nº',
      'Name in khmer',
      'Sex',
      ...monthlyReport.dates.map(d => d.slice(8, 10)),
      'Rate (%)'
    ];
    const codeOf = s => (s === 'present' ? 'P' : s === 'late' ? 'L' : s === 'permission' ? 'E' : s === 'absent' ? 'A' : '');
    const rows = monthlyReport.rows.map(r => [
      r.no,
      r.student.name || '',
      r.student.gender || '',
      ...monthlyReport.dates.map(d => codeOf(r.byDate?.[d])),
      r.rate !== null ? `${r.rate}%` : '-'
    ]);
    downloadCSV(`RSR_AttendanceMatrix_${currentClass.name}_${shift}_${yearMonth}.csv`, headers, rows);
    showToast(`បានទាញយកតារាងវត្តមានតាមថ្ងៃ Excel/CSV (${yearMonth})!`);
  };

  const scopedLeaves = useMemo(
    () => (isDirector ? allLeaveRequests : allLeaveRequests.filter(l => l.teacherId === user?.id || l.teacherName === user?.name)),
    [allLeaveRequests, isDirector, user?.id, user?.name]
  );
  const pendingLeavesCount = useMemo(
    () => allLeaveRequests.filter(l => l.status === 'pending').length,
    [allLeaveRequests]
  );
  const visibleLeaves = useMemo(
    () => scopedLeaves.filter(l => (leaveFilter === 'all' ? true : l.status === leaveFilter)),
    [scopedLeaves, leaveFilter]
  );

  const openLeaveModal = () => {
    setLeaveForm({
      leaveType: 'ច្បាប់ឈឺ',
      startDate: dateISO,
      endDate: dateISO,
      shiftScope: 'full',
      substituteTeacher: '',
      reason: selfNote.trim()
    });
    setShowLeaveModal(true);
  };

  const handleSubmitLeaveRequest = e => {
    e.preventDefault();
    if (!user?.id) return;
    if (!leaveForm.reason.trim()) {
      showToast('សូមបញ្ជាក់មូលហេតុសុំច្បាប់!', 'error');
      return;
    }
    if (leaveForm.endDate < leaveForm.startDate) {
      showToast('ថ្ងៃបញ្ចប់មិនអាចមុនថ្ងៃចាប់ផ្តើមបានទេ!', 'error');
      return;
    }
    // Block overlapping active leave requests (pending or approved)
    const hasOverlap = allLeaveRequests.some(l => {
      if (l.teacherId !== user.id && l.teacherName !== user.name) return false;
      if (l.status === 'rejected') return false;
      return l.startDate <= leaveForm.endDate && (l.endDate || l.startDate) >= leaveForm.startDate;
    });
    if (hasOverlap) {
      showToast('អ្នកមានសំណើសុំច្បាប់ត្រួតថ្ងៃគ្នារួចហើយ — សូមពិនិត្យក្នុងតារាង «សុំច្បាប់»!', 'error');
      return;
    }
    const created = addLeaveRequest({
      teacherId: user.id,
      teacherName: user.name || 'គ្រូបង្រៀន',
      teacherPhoto: user.photo || null,
      leaveType: leaveForm.leaveType,
      startDate: leaveForm.startDate,
      endDate: leaveForm.endDate,
      shiftScope: leaveForm.shiftScope,
      substituteTeacher: leaveForm.substituteTeacher,
      reason: leaveForm.reason
    });
    setShowLeaveModal(false);
    setSelfNote('');
    setSelfReceipt({
      type: 'permission',
      status: 'permission',
      date: created.startDate,
      endDate: created.endDate,
      days: created.days,
      leaveType: created.leaveType,
      substituteTeacher: created.substituteTeacher,
      time: getNowTimeHHMM(),
      shiftLabel: leaveShiftLabel(created.shiftScope),
      note: created.reason
    });
    showToast('បានដាក់ពាក្យស្នើសុំច្បាប់ជូនលោកនាយករួចរាល់!');
  };

  const tabs = [
    { id: 'self', label: 'វត្តមានផ្ទាល់ខ្លួន', desc: 'GPS & ម៉ោង', icon: UserCheck, color: 'text-emerald-600 bg-emerald-50' },
    { id: 'leaves', label: 'សុំច្បាប់', desc: 'សំណើ & ប្រវត្តិ', icon: CalendarDays, color: 'text-violet-600 bg-violet-50', badge: isDirector && pendingLeavesCount > 0 ? pendingLeavesCount : null },
    { id: 'mark', label: 'វត្តមានសិស្ស', desc: 'តាមវេនសិក្សា', icon: Users, color: 'text-[#0a4a8a] bg-blue-50' },
    ...(isDirector
      ? [
          { id: 'staff', label: 'វត្តមានគ្រូ', desc: 'បុគ្គលិកប្រចាំថ្ងៃ', icon: CheckCheck, color: 'text-teal-600 bg-teal-50' },
          { id: 'approval', label: 'ឯកភាពវត្តមាន', desc: 'ពិនិត្យតាមថ្នាក់', icon: ShieldCheck, color: 'text-amber-600 bg-amber-50', badge: totalPendingAllShifts > 0 ? totalPendingAllShifts : null }
        ]
      : []),
    { id: 'monthly', label: 'បញ្ជី & របាយការណ៍ A4', desc: isDirector ? 'សិស្ស & គ្រូ (A4)' : 'សប្តាហ៍ & ខែ (A4)', icon: Calendar, color: 'text-indigo-600 bg-indigo-50' }
  ];

  const ShiftSwitch = ({ staffOnly = false }) => {
    const list = staffOnly ? configuredStaffShifts : configuredShiftDefs;
    return (
      <div className="inline-flex bg-[#f4f7fb] border border-[#dce4ef] p-0.5 rounded-xl text-xs font-bold shrink-0">
        {list.map(s => {
          const allowed = !staffOnly || isTeacherAssignedToShift(myStaffRecord, s.id);
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setShift(s.id)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition whitespace-nowrap ${
                shift === s.id
                  ? 'bg-[#4f46e5] text-white shadow-2xs'
                  : allowed
                    ? 'text-slate-600 hover:text-[#053463]'
                    : 'text-slate-400 hover:text-slate-600'
              }`}
              title={!allowed ? `មិនមែនវេនបង្រៀន (${myShiftLabel})` : s.hours}
            >
              {!allowed && <Lock className="w-3 h-3 shrink-0" />}
              <span>{s.short}</span>
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {toast && (
        <div
          className={`print-hide fixed top-20 right-4 z-50 text-white px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-2 text-xs sm:text-sm font-bold animate-in slide-in-from-top-3 duration-150 ${
            toast.tone === 'error' ? 'bg-rose-600' : 'bg-emerald-600'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast.msg}</span>
        </div>
      )}

      {/* ================================================================== */}
      {/* 1. CLEAN SELECTOR CARD GRID (Zero Horizontal Scrollbar!)           */}
      {/* ================================================================== */}
      <div
        className={`print-hide grid gap-2 sm:gap-2.5 ${
          isDirector
            ? 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-6'
            : 'grid-cols-2 sm:grid-cols-4'
        }`}
      >
        {tabs.map(t => {
          const Icon = t.icon;
          const active = mode === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setMode(t.id)}
              className={`relative flex items-center gap-2.5 px-3 py-2.5 rounded-2xl border text-left transition ${
                active
                  ? 'bg-[#053463] border-[#053463] text-white shadow-md'
                  : 'bg-white border-[#e3e9f2] text-slate-800 hover:border-[#0a4a8a]/40 hover:bg-[#f8fafd] shadow-2xs'
              }`}
            >
              <span
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  active ? 'bg-white/15 text-[#FFDE59]' : t.color
                }`}
              >
                <Icon className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block text-xs sm:text-[13px] font-bold leading-snug truncate ${active ? 'text-white' : 'text-[#053463]'}`}>
                  {t.label}
                </span>
                <span className={`hidden sm:block text-[10px] truncate ${active ? 'text-blue-100' : 'text-slate-400'}`}>
                  {t.desc}
                </span>
              </span>
              {t.badge ? (
                <span
                  className={`absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-extrabold flex items-center justify-center shadow-sm ${
                    active ? 'bg-amber-400 text-[#053463]' : 'bg-rose-600 text-white'
                  }`}
                >
                  {toKhmerNum(t.badge)}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* ================================================================== */}
      {/* TAB 1: PERSONAL SELF ATTENDANCE (PLP-SMS Geofence + Calendar)      */}
      {/* ================================================================== */}
      {mode === 'self' && (
        <div className="space-y-4">
          {/* Top Heading Row (PLP-SMS Style) */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-[#053463] leading-snug">
                វត្តមានផ្ទាល់ខ្លួន
              </h2>
              <p className="text-xs text-slate-500">
                កត់ត្រាវត្តមានរបស់លោកគ្រូ/អ្នកគ្រូ • {user?.name}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {isDeveloper && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setClearOpts({ staff: true, students: true });
                      setShowClearModal(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold shadow-2xs transition"
                    title="សម្អាតទិន្នន័យវត្តមានថ្ងៃនេះ (Developer)"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span className="hidden sm:inline">សម្អាតទិន្នន័យថ្ងៃនេះ</span>
                    <span className="sm:hidden">សម្អាត</span>
                  </button>
                  <button
                    type="button"
                    onClick={openLocationConfig}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-blue-50 text-[#053463] border border-[#dce4ef] text-xs font-bold shadow-2xs transition"
                  >
                    <Settings2 className="w-4 h-4 text-[#0a4a8a]" />
                    <span className="hidden sm:inline">កំណត់ទីតាំងសាលា</span>
                    <span className="sm:hidden">ទីតាំង</span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setShowSelfCalendar(v => !v)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold shadow-2xs transition ${
                  showSelfCalendar
                    ? 'bg-[#053463] text-white border-[#053463]'
                    : 'bg-white hover:bg-slate-50 text-slate-700 border-[#dce4ef]'
                }`}
              >
                {showSelfCalendar ? <ArrowLeft className="w-4 h-4" /> : <Calendar className="w-4 h-4" />}
                <span>{showSelfCalendar ? 'ទីតាំងសាលា' : 'ប្រតិទិន'}</span>
              </button>
            </div>
          </div>

          {!locationConfigured && isDeveloper && !showSelfCalendar && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  <strong>សូមកំណត់ទីតាំងសាលាពិតប្រាកដ!</strong> បច្ចុប្បន្នកំពុងប្រើកូអរដោនេបណ្តោះអាសន្ន ({schoolLat}, {schoolLng}) ហើយមិនទាន់ចាក់សោតំបន់ទេ។
                </span>
              </div>
              <button
                type="button"
                onClick={openLocationConfig}
                className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shrink-0"
              >
                កំណត់ឥឡូវ
              </button>
            </div>
          )}

          {showSelfCalendar ? (
            /* Monthly Calendar View */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-4 space-y-3">
                <div className="bg-white rounded-2xl border border-[#e3e9f2] shadow-xs p-4 space-y-3">
                  <h3 className="font-bold text-[#053463] text-sm">សង្ខេបវត្តមានផ្ទាល់ខ្លួន</h3>
                  <div className="grid grid-cols-3 gap-2">
                    <KpiTile label="វត្តមាន" count={myMonthlyCheckIns.present} tone="emerald" />
                    <KpiTile label="មកយឺត" count={myMonthlyCheckIns.late} tone="sky" />
                    <KpiTile label="ច្បាប់" count={myMonthlyCheckIns.permission} tone="amber" />
                  </div>
                  <div className="pt-2 border-t border-slate-100 space-y-2 max-h-[300px] overflow-y-auto">
                    {myMonthlyCheckIns.rows.length === 0 ? (
                      <p className="text-center text-xs text-slate-400 py-6">មិនទាន់មានកំណត់ត្រាក្នុងខែនេះទេ</p>
                    ) : (
                      myMonthlyCheckIns.rows.map(r => (
                        <div key={r.date} className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                          <div>
                            <p className="font-bold text-slate-800">{formatDisplayDate(r.date)}</p>
                            <p className="text-[11px] text-slate-500 font-sans">
                              {r.status === 'permission'
                                ? r.note || 'សុំច្បាប់'
                                : `${r.checkInTime || '--:--'}${r.checkOutTime ? ` – ${r.checkOutTime}` : ''}`}
                            </p>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              r.status === 'present'
                                ? 'bg-emerald-100 text-emerald-700'
                                : r.status === 'late'
                                  ? 'bg-sky-100 text-sky-700'
                                  : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {r.status === 'present' ? 'វត្តមាន' : r.status === 'late' ? 'មកយឺត' : 'ច្បាប់'}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-8 bg-white rounded-2xl border border-[#e3e9f2] shadow-xs p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <h3 className="font-bold text-[#053463] text-sm sm:text-base">
                    ប្រតិទិនវត្តមានប្រចាំខែ {formatKhmerYearMonth(yearMonth)}
                  </h3>
                  <div className="flex items-center gap-2">
                    <input
                      type="month"
                      value={yearMonth}
                      onChange={e => setYearMonth(e.target.value)}
                      className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold"
                    />
                    {myMonthlyCheckIns.rows.length > 0 && (
                      <button
                        type="button"
                        onClick={handleExportSelfCSV}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold"
                      >
                        <Download className="w-3.5 h-3.5" /> Excel
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold">
                  {CAL_HEADERS.map((h, i) => (
                    <div key={h} className={`py-1.5 ${i >= 5 ? 'text-slate-400' : 'text-[#053463]'}`}>
                      {h}
                    </div>
                  ))}
                  {calendarCells.map(cell => {
                    if (cell.empty) return <div key={cell.key} />;
                    const isSelected = cell.iso === dateISO;
                    const isToday = cell.iso === getTodayISO();
                    const st = cell.rec?.status;
                    const bgCls =
                      st === 'present'
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                        : st === 'late'
                          ? 'bg-sky-50 border-sky-300 text-sky-900'
                          : st === 'permission'
                            ? 'bg-amber-50 border-amber-300 text-amber-900'
                            : cell.isWeekend
                              ? 'bg-slate-50/70 border-slate-100 text-slate-400'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50';
                    return (
                      <button
                        key={cell.key}
                        type="button"
                        onClick={() => setDateISO(cell.iso)}
                        className={`min-h-[54px] sm:min-h-[62px] rounded-xl border p-1.5 flex flex-col items-center justify-between transition ${bgCls} ${
                          isSelected ? 'ring-2 ring-[#053463] ring-offset-1' : ''
                        }`}
                      >
                        <span className={`text-xs font-bold ${isToday ? 'px-1.5 py-0.5 rounded-full bg-[#053463] text-white leading-none' : ''}`}>
                          {cell.day}
                        </span>
                        {cell.rec ? (
                          <span className="text-[9px] font-bold leading-none truncate max-w-full">
                            {st === 'permission' ? 'ច្បាប់' : cell.rec.checkInTime || '✓'}
                          </span>
                        ) : (
                          <span className="text-[9px] text-transparent">.</span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 text-[11px] font-semibold text-slate-600">
                  <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded bg-emerald-200 border border-emerald-400" /> វត្តមាន</span>
                  <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded bg-sky-200 border border-sky-400" /> មកយឺត</span>
                  <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded bg-amber-200 border border-amber-400" /> សុំច្បាប់</span>
                  <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded bg-slate-100 border border-slate-200" /> សៅរ៍–អាទិត្យ</span>
                </div>
              </div>
            </div>
          ) : (
            /* Main COMPACT 2-Column Clock & School Geofence Layout (Fits 1 Screen!) */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
              {/* LEFT (Desktop) / BOTTOM (Mobile): Compact Clock & Actions + Shift Summary */}
              <div className="order-2 lg:order-1 lg:col-span-5 space-y-3">
                <div className="bg-white rounded-2xl border border-[#e3e9f2] shadow-xs p-3.5 sm:p-4 space-y-2.5">
                  {/* Row 1: Clock + Date side-by-side */}
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                    {(() => {
                      const clk = formatTime12Parts(liveClock);
                      return (
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-sans text-3xl sm:text-4xl font-light text-slate-900 tracking-tight tabular-nums leading-none">
                            {clk.hm}
                          </span>
                          <span className="font-sans text-xs font-bold text-slate-400 uppercase">{clk.period}</span>
                          <span className="font-mono text-[10px] text-slate-400">:{clk.sec}</span>
                        </div>
                      );
                    })()}
                    <div className="text-right space-y-1 shrink-0">
                      <p className="text-[11px] font-bold text-slate-700 leading-none">
                        {formatKhmerFullDate(dateISO)}
                      </p>
                      <input
                        type="date"
                        value={dateISO}
                        onChange={e => {
                          setDateISO(e.target.value);
                          setYearMonth(e.target.value.slice(0, 7));
                        }}
                        className="px-2 py-0.5 rounded-lg border border-slate-200 bg-slate-50 text-[10px] font-bold text-slate-700"
                      />
                    </div>
                  </div>

                  {/* Row 2: Live Geofence Status Pill (Distance + Accuracy + Freshness + Guide) */}
                  {enforceGeofence && (
                    <div
                      className={`rounded-xl border px-3 py-1.5 flex items-center justify-between gap-2 text-[11px] font-bold ${
                        gpsState.loading || gpsVerifying
                          ? 'bg-sky-50 border-sky-200 text-sky-700'
                          : gpsState.lat === null || gpsState.isStale
                            ? 'bg-amber-50 border-amber-200 text-amber-800'
                            : isInsideZone
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                              : 'bg-rose-50 border-rose-200 text-rose-700'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        {gpsState.loading || gpsVerifying ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
                            <span>កំពុងផ្ទៀងផ្ទាត់ទីតាំង GPS...</span>
                          </>
                        ) : gpsState.lat === null ? (
                          <>
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">
                              {gpsState.errorCode === 'denied'
                                ? 'Location ត្រូវបានបិទ'
                                : gpsState.errorCode === 'insecure'
                                  ? 'Browser តម្រូវ HTTPS'
                                  : 'មិនទាន់ចាប់ទីតាំង GPS'}
                            </span>
                          </>
                        ) : gpsState.isStale ? (
                          <>
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            <span>ទីតាំងចាស់ — សូមចាប់ GPS ថ្មី</span>
                          </>
                        ) : isInsideZone ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">
                              ក្នុងតំបន់ ({distanceMeters}m/{geofenceRadius}m{gpsState.accuracy ? ` • ±${gpsState.accuracy}m` : ''})
                            </span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">
                              ក្រៅតំបន់ ({distanceMeters.toLocaleString()}m &gt; {geofenceRadius}m{gpsState.accuracy ? ` • ±${gpsState.accuracy}m` : ''})
                            </span>
                          </>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {(gpsState.errorCode === 'denied' || gpsState.errorCode === 'unavailable' || gpsState.errorCode === 'insecure') && (
                          <button
                            type="button"
                            onClick={() => setShowLocationGuide(true)}
                            className="px-2 py-0.5 rounded-lg bg-white border border-current/25 text-[10px] font-bold hover:bg-slate-50"
                          >
                            វិធីបើក
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => refreshGPS(false)}
                          disabled={gpsState.loading || gpsVerifying}
                          className="p-1 rounded-lg bg-white/80 hover:bg-white border border-current/20 disabled:opacity-50"
                          title="ចាប់សញ្ញា GPS ថ្មី"
                        >
                          <RefreshCw className={`w-3 h-3 ${gpsState.loading ? 'animate-spin' : ''}`} />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Row 3: Strict 4-State Self Attendance Action Area */}
                  <div>
                    {!canCheckActiveShift ? (
                      <div className="w-full rounded-xl bg-slate-100 border border-slate-300 px-3.5 py-2.5 flex items-center justify-center gap-2 text-xs font-bold text-slate-600 text-center">
                        <Lock className="w-4 h-4 shrink-0 text-slate-500" />
                        <span>
                          អ្នកត្រូវបានកំណត់បង្រៀន «{myShiftLabel}» ប៉ុណ្ណោះ — មិនអាចចុះវត្តមាន{activeShiftDef.label}បានទេ
                        </span>
                      </div>
                    ) : isLeaveToday ? (
                      <div className="w-full rounded-xl bg-violet-50 border border-violet-200 px-3.5 py-2.5 flex items-center justify-center gap-2 text-xs sm:text-sm font-bold text-violet-700">
                        <CalendarDays className="w-4 h-4 shrink-0" />
                        <span>អ្នកមានច្បាប់សម្រាប់ថ្ងៃនេះរួចហើយ</span>
                      </div>
                    ) : hasCheckedOutToday ? (
                      <div className="w-full rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 flex items-center justify-center gap-2 text-xs font-bold text-emerald-700 text-center">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>
                          បានបញ្ចប់{activeShiftDef.label}រួចរាល់ ({formatTime12Label(myTodayCheckIn.checkInTime)} – {formatTime12Label(myTodayCheckIn.checkOutTime)})
                        </span>
                      </div>
                    ) : !isTodaySelected ? (
                      <div className="w-full rounded-xl bg-slate-100 border border-slate-200 px-3.5 py-2.5 flex items-center justify-center gap-2 text-xs font-bold text-slate-500">
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                        <span>អាចចុះ/ចេញវត្តមានបានតែថ្ងៃនេះ ({formatDisplayDate(getTodayISO())})</span>
                      </div>
                    ) : !hasCheckedInToday ? (
                      <button
                        type="button"
                        disabled={gpsVerifying}
                        onClick={() => handleSelfCheckIn('present')}
                        className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-white text-sm font-bold shadow-sm transition disabled:opacity-70 ${
                          geofenceBlocked
                            ? 'bg-rose-600/90 hover:bg-rose-700'
                            : 'bg-gradient-to-r from-[#4f46e5] to-[#3b5bdb] hover:from-[#4338ca] hover:to-[#364fc7]'
                        }`}
                      >
                        {gpsVerifying ? <RefreshCw className="w-4 h-4 animate-spin shrink-0" /> : geofenceBlocked ? <ShieldAlert className="w-4 h-4 shrink-0" /> : <CheckSquare className="w-4 h-4 shrink-0" />}
                        <span>{gpsVerifying ? 'កំពុងផ្ទៀងផ្ទាត់ GPS...' : 'ចុះវត្តមាន'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={gpsVerifying}
                        onClick={handleSelfCheckOut}
                        className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-white text-sm font-bold shadow-sm transition disabled:opacity-70 ${
                          geofenceBlocked
                            ? 'bg-rose-600/90 hover:bg-rose-700'
                            : 'bg-gradient-to-r from-[#053463] to-[#0a4a8a] hover:from-[#04294f] hover:to-[#083b6e]'
                        }`}
                      >
                        {gpsVerifying ? <RefreshCw className="w-4 h-4 animate-spin shrink-0" /> : geofenceBlocked ? <ShieldAlert className="w-4 h-4 shrink-0" /> : <LogOut className="w-4 h-4 shrink-0" />}
                        <span>{gpsVerifying ? 'កំពុងផ្ទៀងផ្ទាត់ GPS...' : 'ចេញវត្តមាន'}</span>
                      </button>
                    )}
                  </div>

                  {/* Row 4: Compact Optional Note (Hidden once checked out or on leave/past day) */}
                  {canCheckActiveShift && isTodaySelected && !isLeaveToday && !hasCheckedOutToday && (
                    <input
                      type="text"
                      value={selfNote}
                      onChange={e => setSelfNote(e.target.value)}
                      placeholder="កំណត់ចំណាំ (ស្រេចចិត្ត)..."
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#053463] focus:outline-none text-xs"
                    />
                  )}
                </div>

                {/* Compact Shift & Working Hours Summary Card */}
                <div className="bg-white rounded-2xl border border-[#e3e9f2] shadow-xs p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="font-bold text-slate-900 text-sm truncate">
                          {currentClass?.name || (isDirector ? 'នាយកសាលា' : 'គ្រូបង្រៀន')}
                        </p>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${
                            !myTodayCheckIn
                              ? 'bg-slate-50 text-slate-500 border-slate-200'
                              : myTodayCheckIn.status === 'permission'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : myTodayCheckIn.status === 'late'
                                  ? 'bg-sky-50 text-sky-700 border-sky-200'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}
                        >
                          {!myTodayCheckIn
                            ? 'មិនទាន់ចុះ'
                            : myTodayCheckIn.status === 'permission'
                              ? 'សុំច្បាប់'
                              : myTodayCheckIn.status === 'late'
                                ? 'មកយឺត'
                                : 'វត្តមាន'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 flex flex-wrap items-center gap-1.5 mt-0.5">
                        <span>{activeShiftDef.label} {activeShiftDef.hours}</span>
                        <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold border ${
                          myShiftType === 'morning'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : myShiftType === 'afternoon'
                              ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
                              : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        }`}>
                          កំណត់៖ {myShiftLabel}
                        </span>
                      </p>
                    </div>
                    <ShiftSwitch staffOnly />
                  </div>

                  {/* Single-row Exact Shift Schedule Hours Strip (No Cutoff; Strict 1-min Late/Early!) */}
                  <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[10px] text-slate-600">
                    <span>
                      ចូល៖ <strong className="font-sans text-emerald-700">{formatTime12Label(activeShiftDef.defaultIn)}</strong>
                    </span>
                    <span>
                      ចេញ៖ <strong className="font-sans text-indigo-700">{formatTime12Label(activeShiftDef.defaultOut)}</strong>
                    </span>
                    <span className="font-bold text-[#053463]">ចន្ទ – សុក្រ</span>
                    <span className="text-[9.5px] font-semibold text-slate-500">
                      {activeShiftDef.graceMins > 0 ? `អនុគ្រោះ ${toKhmerNum(activeShiftDef.graceMins)} នាទី` : 'គ្មានអនុគ្រោះយឺត'}
                    </span>
                  </div>

                  {/* Single-row 3-column summary with Late / Early flags */}
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-center">
                    <div className={`rounded-xl px-2 py-1.5 ${myLateMinutes > 0 ? 'bg-amber-50 border border-amber-200' : 'bg-emerald-50/70'}`}>
                      <p className="text-[10px] text-slate-500">ចុះវត្តមាន</p>
                      <p className={`font-sans text-xs font-bold mt-0.5 ${myLateMinutes > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                        {myTodayCheckIn?.checkInTime ? formatTime12Label(myTodayCheckIn.checkInTime) : '—'}
                      </p>
                      {myTodayCheckIn?.checkInTime && (
                        <p className={`text-[9.5px] font-bold mt-0.5 ${myLateMinutes > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                          {myLateMinutes > 0 ? `យឺត ${formatMinutesKhmer(myLateMinutes)}` : 'ទាន់ពេល'}
                        </p>
                      )}
                    </div>
                    <div className={`rounded-xl px-2 py-1.5 ${myEarlyMinutes > 0 ? 'bg-orange-50 border border-orange-200' : 'bg-indigo-50/70'}`}>
                      <p className="text-[10px] text-slate-500">ចេញវត្តមាន</p>
                      <p className={`font-sans text-xs font-bold mt-0.5 ${myEarlyMinutes > 0 ? 'text-orange-700' : 'text-[#4f46e5]'}`}>
                        {myTodayCheckIn?.checkOutTime ? formatTime12Label(myTodayCheckIn.checkOutTime) : '—'}
                      </p>
                      {myTodayCheckIn?.checkOutTime && (
                        <p className={`text-[9.5px] font-bold mt-0.5 ${myEarlyMinutes > 0 ? 'text-orange-600' : 'text-emerald-600'}`}>
                          {myEarlyMinutes > 0 ? `មុន ${formatMinutesKhmer(myEarlyMinutes)}` : 'គ្រប់ម៉ោង'}
                        </p>
                      )}
                    </div>
                    <div className="rounded-xl bg-slate-50 px-2 py-1.5">
                      <p className="text-[10px] text-slate-500">ម៉ោងធ្វើការ</p>
                      <p className="text-xs font-bold text-[#053463] mt-0.5 truncate">
                        {calcDurationLabel(myTodayCheckIn?.checkInTime, myTodayCheckIn?.checkOutTime) || '—'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* RIGHT (Desktop) / TOP (Mobile): Compact My Location & Interactive School Geofence Map */}
              <div className="order-1 lg:order-2 lg:col-span-7 bg-white rounded-2xl border border-[#e3e9f2] shadow-xs p-3.5 sm:p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-[#053463]" />
                      <span>ទីតាំងរបស់ខ្ញុំ</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-[#053463] border border-blue-100">
                        ព្រំដែន {geofenceRadius}m
                      </span>
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => refreshGPS(false)}
                    disabled={gpsState.loading}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#4f46e5] hover:bg-[#4338ca] disabled:opacity-60 text-white text-xs font-bold shadow-xs transition shrink-0"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${gpsState.loading ? 'animate-spin' : ''}`} />
                    <span>{gpsState.loading ? 'កំពុងស្វែងរក...' : 'ធ្វើបច្ចុប្បន្នភាព'}</span>
                  </button>
                </div>

                {/* Compact Horizontal 3-Node Distance Track */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 sm:px-5 pt-3 pb-2.5">
                  <div className="relative flex items-start justify-between">
                    <div className="absolute left-8 right-8 top-4 h-0.5 bg-slate-200" />
                    <div className="relative z-10 flex flex-col items-center text-center w-20">
                      <div className="w-8 h-8 rounded-full bg-emerald-100 border-2 border-emerald-500 flex items-center justify-center">
                        <School className="w-3.5 h-3.5 text-emerald-700" />
                      </div>
                      <p className="text-[11px] font-bold text-slate-800 mt-1 leading-tight">សាលារៀន</p>
                      <p className="text-[9px] text-slate-500">0m</p>
                    </div>
                    <div className="relative z-10 flex flex-col items-center text-center w-20">
                      <div className="w-8 h-8 rounded-full bg-amber-100 border-2 border-amber-500 flex items-center justify-center">
                        <MapPin className="w-3.5 h-3.5 text-amber-700" />
                      </div>
                      <p className="text-[11px] font-bold text-slate-800 mt-1 leading-tight">ព្រំដែន</p>
                      <p className="text-[9px] text-slate-500">{geofenceRadius}m</p>
                    </div>
                    <div className="relative z-10 flex flex-col items-center text-center w-24">
                      <div
                        className={`w-8 h-8 rounded-full border-2 flex items-center justify-center ${
                          gpsState.lat === null || isLowAccuracy
                            ? 'bg-slate-200 border-slate-400 text-slate-600'
                            : isInsideZone
                              ? 'bg-emerald-100 border-emerald-500 text-emerald-700'
                              : 'bg-amber-100 border-amber-500 text-amber-700'
                        }`}
                      >
                        <Navigation className="w-3.5 h-3.5" />
                      </div>
                      <p className="text-xs font-bold text-slate-800 mt-1.5">អ្នក</p>
                      <p className="text-[10px] font-bold text-slate-700">
                        {distanceMeters !== null ? `${distanceMeters} ម៉ែត្រ` : '—'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Accuracy / Coordinates Strip */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  {gpsState.error ? (
                    <span className="font-bold text-rose-600">{gpsState.error}</span>
                  ) : gpsState.lat !== null ? (
                    <>
                      <span className={`font-bold ${isLowAccuracy ? 'text-amber-700' : 'text-emerald-700'}`}>
                        {isLowAccuracy
                          ? `ទីតាំងមិនទាន់ច្បាស់គ្រប់គ្រាន់ (±${gpsState.accuracy} ម៉ែត្រ)`
                          : `ទីតាំងច្បាស់ (±${gpsState.accuracy} ម៉ែត្រ)`}
                      </span>
                      <span className="font-mono text-slate-500">
                        {gpsState.lat.toFixed(6)}, {gpsState.lng.toFixed(6)} • ±{gpsState.accuracy} m
                      </span>
                    </>
                  ) : (
                    <span className="text-slate-500 font-semibold">
                      កូអរដោនេសាលា៖ <span className="font-mono">{schoolLat.toFixed(6)}, {schoolLng.toFixed(6)}</span>
                    </span>
                  )}
                </div>

                {/* Interactive Leaflet Satellite/Street Map */}
                <SchoolLocationMap
                  schoolLat={schoolLat}
                  schoolLng={schoolLng}
                  radius={geofenceRadius}
                  userLat={gpsState.lat}
                  userLng={gpsState.lng}
                  userAccuracy={gpsState.accuracy}
                  distanceMeters={distanceMeters}
                  isInside={isInsideZone}
                  isLowAccuracy={isLowAccuracy}
                  className="h-[220px] sm:h-[250px]"
                />

                <p className="text-[11px] text-slate-500 leading-relaxed">
                  ខៀវ៖ សាលា និងតំបន់ {geofenceRadius} ម៉ែត្រ • ចំណុច៖ អ្នក (បៃតង ក្នុងតំបន់ / ពណ៌លឿង ក្រៅតំបន់) • បន្ទាត់ដាច់ៗ៖ ចម្ងាយ
                </p>
              </div>
            </div>
          )}

          {/* Official Receipt moved to root so it works across all tabs */}

          {/* Official Formal Notification Modal (Out-of-Zone / GPS Rejection) */}
          {geoNotice && (
            <div className="fixed inset-0 z-[1200] bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
              <div className="bg-white rounded-3xl border-2 border-rose-200 shadow-2xl w-full max-w-xl max-h-[92vh] overflow-y-auto animate-in zoom-in-95 duration-150">
                {/* Official School Letterhead Banner */}
                <div className="bg-gradient-to-r from-[#053463] via-[#0a4a8a] to-[#053463] text-white px-5 py-4 text-center relative">
                  <button
                    type="button"
                    onClick={() => setGeoNotice(null)}
                    className="absolute top-3 right-3 p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <div className="flex items-center justify-center gap-2.5 mb-1">
                    <img src="./logo.png" alt="RSR" className="w-9 h-9 rounded-full bg-white p-0.5 object-contain" />
                    <div className="text-left">
                      <p className="font-moul text-xs sm:text-sm text-[#FFDE59] leading-snug">
                        {schoolSettings.schoolNameKh || 'សាលាចំណេះទូទៅ អ.អេស.អ'}
                      </p>
                      <p className="text-[10px] font-sans font-bold text-blue-100 uppercase tracking-wider">
                        {schoolSettings.schoolNameEn || 'R.S.R GENERAL EDUCATION SCHOOL'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Body */}
                <div className="p-5 space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-rose-100 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                      <ShieldAlert className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-moul text-sm sm:text-base text-rose-700 leading-snug">
                        សេចក្តីជូនដំណឹងផ្លូវការ
                      </h3>
                      <p className="text-xs font-bold text-slate-800 mt-0.5">
                        {geoNotice.reason === 'no_gps'
                          ? 'មិនអាចផ្ទៀងផ្ទាត់ទីតាំង GPS របស់អ្នកបានទេ'
                          : geoNotice.reason === 'low_accuracy'
                            ? 'សញ្ញា GPS មិនទាន់ច្បាស់គ្រប់គ្រាន់'
                            : 'មិនអនុញ្ញាតឱ្យចុះវត្តមានក្រៅតំបន់សាលា'}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl bg-rose-50/70 border border-rose-200 p-3.5 text-xs text-slate-700 leading-relaxed space-y-1.5">
                    <p>
                      សូមជម្រាបជូន <strong>{user?.name}</strong> ឱ្យបានជ្រាបថា៖ យោងតាមបទបញ្ជាផ្ទៃក្នុងរបស់សាលា ប្រព័ន្ធអនុញ្ញាតឱ្យ
                      <strong> {geoNotice.action === 'out' ? 'ចេញវត្តមាន' : 'ចុះវត្តមាន'}</strong> បានតែនៅក្នុងបរិវេណសាលាក្នុងព្រំដែន{' '}
                      <strong className="text-[#053463]">{geofenceRadius} ម៉ែត្រ</strong> ប៉ុណ្ណោះ។
                    </p>
                    {geoNotice.reason === 'no_gps' ? (
                      <p className="text-rose-700 font-semibold">
                        សូមបើកសេវាទីតាំង (Location / GPS) នៅលើទូរស័ព្ទ ឬ Browser រួចចុចប៊ូតុង «ធ្វើបច្ចុប្បន្នភាព GPS» ។
                      </p>
                    ) : (
                      <div className="grid grid-cols-2 gap-2 pt-1.5 text-[11px]">
                        <div className="bg-white rounded-lg border border-rose-100 px-2.5 py-1.5">
                          <span className="text-slate-400 block">ចម្ងាយបច្ចុប្បន្ន</span>
                          <strong className="text-rose-600 text-xs">{distanceMeters !== null ? `${distanceMeters.toLocaleString()} ម៉ែត្រ` : '—'}</strong>
                        </div>
                        <div className="bg-white rounded-lg border border-rose-100 px-2.5 py-1.5">
                          <span className="text-slate-400 block">ព្រំដែនអនុញ្ញាត</span>
                          <strong className="text-emerald-700 text-xs">{geofenceRadius} ម៉ែត្រ</strong>
                        </div>
                        <div className="bg-white rounded-lg border border-rose-100 px-2.5 py-1.5">
                          <span className="text-slate-400 block">កាលបរិច្ឆេទ / ម៉ោង</span>
                          <strong className="text-slate-700">{formatDisplayDate(dateISO)} • {formatTime12Label(geoNotice.time)}</strong>
                        </div>
                        <div className="bg-white rounded-lg border border-rose-100 px-2.5 py-1.5">
                          <span className="text-slate-400 block">ភាពច្បាស់ GPS</span>
                          <strong className="text-slate-700 font-sans">±{gpsState.accuracy ?? '—'} m</strong>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Send Formal Report to Director */}
                  {!geoNotice.noteSent ? (
                    <div className="space-y-2">
                      <label className="block text-[11px] font-bold text-slate-700">
                        ករណីមានបេសកកម្មផ្លូវការ ឬបញ្ហា GPS សូមបញ្ជាក់មូលហេតុដើម្បីផ្ញើជូនលោកនាយក៖
                      </label>
                      <textarea
                        rows={2}
                        value={geoNoticeNote}
                        onChange={e => setGeoNoticeNote(e.target.value)}
                        placeholder="ឧ. ចុះបេសកកម្មនៅការិយាល័យអប់រំ ឬទីតាំង GPS លើកុំព្យូទ័រលោតខុស..."
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#053463] focus:outline-none text-xs"
                      />
                    </div>
                  ) : (
                    <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-bold text-emerald-700 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>បានផ្ញើសេចក្តីជូនដំណឹងផ្លូវការជូនលោកនាយក ({directorInfo.name}) រួចរាល់!</span>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          refreshGPS(false);
                          setGeoNotice(null);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#053463] border border-blue-200 text-xs font-bold"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>ពិនិត្យ GPS ម្តងទៀត</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setGeoNotice(null);
                          openLeaveModal();
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 text-xs font-bold"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        <span>សុំច្បាប់ជំនួស</span>
                      </button>
                    </div>
                    <div className="flex items-center gap-2 ml-auto">
                      {!geoNotice.noteSent && (
                        <button
                          type="button"
                          onClick={handleSendGeoNoticeToDirector}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>ផ្ញើជូននាយក</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setGeoNotice(null)}
                        className="px-4 py-2 rounded-xl bg-[#053463] hover:bg-[#0a4a8a] text-white text-xs font-bold"
                      >
                        យល់ព្រម
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Director Modal: Configure School Location & Geofence Radius */}
          {showLocModal && isDeveloper && (
            <div className="fixed inset-0 z-[1200] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
              <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto">
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#053463] flex items-center justify-center">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-[#053463] text-sm sm:text-base">កំណត់ទីតាំងសាលា (GPS Geofence)</h3>
                      <p className="text-[11px] text-slate-500">ចុចលើផែនទី ឬប្រើ GPS បច្ចុប្បន្នដើម្បីដាក់ទីតាំងសាលាពិតប្រាកដ</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowLocModal(false)}
                    className="p-2 rounded-xl hover:bg-slate-100 text-slate-500"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-5 space-y-4">
                  <SchoolLocationMap
                    schoolLat={locDraft.schoolLat}
                    schoolLng={locDraft.schoolLng}
                    radius={locDraft.geofenceRadius}
                    editable
                    onPickLocation={(lat, lng) => setLocDraft(p => ({ ...p, schoolLat: lat, schoolLng: lng }))}
                    className="h-[260px] sm:h-[300px]"
                  />

                  {/* Quick Paste Google Maps Link or Lat,Lng */}
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={coordPaste}
                      onChange={e => setCoordPaste(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleApplyCoordPaste(); } }}
                      placeholder="បិទភ្ជាប់ Link Google Maps ឬកូអរដោនេ (ឧ. 11.864358, 105.739871)..."
                      className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#053463] focus:outline-none text-xs font-sans"
                    />
                    <button
                      type="button"
                      onClick={handleApplyCoordPaste}
                      className="px-3 py-2 rounded-xl bg-[#053463] hover:bg-[#0a4a8a] text-white text-xs font-bold shrink-0"
                    >
                      ប្រើកូអរដោនេ
                    </button>
                    <a
                      href={`https://www.google.com/maps?q=${locDraft.schoolLat},${locDraft.schoolLng}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#053463] border border-blue-200 text-xs font-bold shrink-0"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Google Maps</span>
                    </a>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Latitude</label>
                      <input
                        type="number"
                        step="0.000001"
                        value={locDraft.schoolLat}
                        onChange={e => setLocDraft(p => ({ ...p, schoolLat: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Longitude</label>
                      <input
                        type="number"
                        step="0.000001"
                        value={locDraft.schoolLng}
                        onChange={e => setLocDraft(p => ({ ...p, schoolLng: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={locBusy}
                      onClick={handleUseCurrentGPSForSchool}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>{locBusy ? 'កំពុងចាប់...' : 'យកទីតាំងបច្ចុប្បន្ន'}</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-bold text-slate-700">ព្រំដែនអនុញ្ញាត (Radius)</label>
                      <span className="text-xs font-extrabold text-[#053463]">{locDraft.geofenceRadius} ម៉ែត្រ</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {[50, 100, 200, 300, 500].map(r => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setLocDraft(p => ({ ...p, geofenceRadius: r }))}
                          className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition ${
                            Number(locDraft.geofenceRadius) === r
                              ? 'bg-[#053463] text-white border-[#053463]'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {r} ម៉ែត្រ
                        </button>
                      ))}
                      <input
                        type="number"
                        min={20}
                        max={5000}
                        value={locDraft.geofenceRadius}
                        onChange={e => setLocDraft(p => ({ ...p, geofenceRadius: e.target.value }))}
                        className="w-24 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold"
                      />
                    </div>
                  </div>

                  <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(locDraft.enforceGeofence)}
                      onChange={e => setLocDraft(p => ({ ...p, enforceGeofence: e.target.checked }))}
                      className="w-4 h-4 mt-0.5 accent-[#053463]"
                    />
                    <div className="text-xs">
                      <p className="font-bold text-slate-800">តម្រូវឱ្យចុះវត្តមានតែក្នុងតំបន់សាលាប៉ុណ្ណោះ</p>
                      <p className="text-[11px] text-slate-500">
                        ពេលបើក៖ លោកគ្រូ/អ្នកគ្រូអាចចុះ/ចេញវត្តមានបានតែពេលនៅក្នុងព្រំដែន {locDraft.geofenceRadius} ម៉ែត្រ។ (ការសុំច្បាប់នៅតែប្រើបានជានិច្ច)
                      </p>
                    </div>
                  </label>
                </div>

                <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowLocModal(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                  >
                    បោះបង់
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveSchoolLocation}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#053463] hover:bg-[#0a4a8a] text-white text-xs font-bold shadow-xs"
                  >
                    <Save className="w-4 h-4" />
                    <span>រក្សាទុកទីតាំងសាលា</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================== */}
      {/* TAB 2: STUDENT DAILY ATTENDANCE (PLP-SMS 4-Col Card Grid + Print)  */}
      {/* ================================================================== */}
      {mode === 'mark' && (
        classes.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#e3e9f2] p-12 text-center space-y-2">
            <Users className="w-10 h-10 mx-auto text-slate-300" />
            <p className="font-bold text-slate-700 text-sm">មិនទាន់មានថ្នាក់រៀនត្រូវបានចាត់តាំងទេ</p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Heading + Filter Row (PLP-SMS Style) */}
            <div className="print-hide space-y-3">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-[#053463] leading-snug">
                    វត្តមានសិស្ស
                  </h2>
                  <p className="text-xs text-slate-500">
                    កំណត់វត្តមានសិស្សប្រចាំថ្ងៃ
                  </p>
                </div>

                {students.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex bg-white border border-[#dce4ef] p-0.5 rounded-xl text-xs font-bold shadow-2xs">
                      <button
                        type="button"
                        onClick={() => setStudentViewMode('cards')}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition ${
                          studentViewMode === 'cards' ? 'bg-[#4f46e5] text-white' : 'text-slate-600 hover:bg-slate-50'
                        }`}
                        title="ទម្រង់កាត PLP-SMS"
                      >
                        <LayoutGrid className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">កាត</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setStudentViewMode('table')}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition ${
                          studentViewMode === 'table' ? 'bg-[#053463] text-white' : 'text-slate-600 hover:bg-slate-50'
                        }`}
                        title="ទម្រង់តារាងរដ្ឋបាល"
                      >
                        <List className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">តារាង</span>
                      </button>
                    </div>
                    {!studentControlsLocked && (
                      <button
                        type="button"
                        onClick={handleMarkAllPresent}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold"
                      >
                        <CheckCheck className="w-4 h-4" />
                        <span>មកទាំងអស់</span>
                      </button>
                    )}
                    {guardianLetters.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setLetterFor('all')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold"
                      >
                        <Mail className="w-4 h-4" />
                        <span>លិខិតអាណាព្យាបាលប្រចាំថ្ងៃ ({toKhmerNum(guardianLetters.length)})</span>
                      </button>
                    )}
                    <ExportButtons
                      filename={`RSR_Attendance_${currentClass?.name || 'Class'}_${shift}_${dateISO}`}
                      target=".attendance-student-sheet"
                      onDone={showToast}
                      onError={m => showToast(m, 'error')}
                    />
                    {!studentControlsLocked && (
                      <button
                        type="button"
                        onClick={handleSave}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs sm:text-sm font-bold shadow-xs transition ${
                          isDirty ? 'bg-amber-500 hover:bg-amber-600' : 'bg-[#4f46e5] hover:bg-[#4338ca]'
                        }`}
                      >
                        <Save className="w-4 h-4" />
                        <span>រក្សាទុក{isDirty ? ' *' : ''}</span>
                      </button>
                    )}
                    {!studentControlsLocked && classes.length > 1 && (
                      <button
                        type="button"
                        onClick={handleSaveAndNextClass}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#e6eef8] hover:bg-[#d5e3f5] text-[#053463] text-xs font-bold"
                        title="រក្សាទុកហើយប្តូរទៅថ្នាក់បន្ទាប់"
                      >
                        <span className="hidden sm:inline">ថ្នាក់បន្ទាប់</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Labeled Filter Controls (Year / Class / Date) */}
              <div className="flex flex-wrap items-end gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">ឆ្នាំសិក្សា</label>
                  <div className="px-3.5 py-2 rounded-xl border border-[#dce4ef] bg-white text-xs sm:text-sm font-semibold text-slate-700 shadow-2xs min-w-[130px]">
                    {schoolSettings.academicYear || '២០២៦-២០២៧'}
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">ថ្នាក់ទី</label>
                  <select
                    value={currentClass?.id || ''}
                    onChange={e => handleSelectClass(e.target.value)}
                    className="px-3.5 py-2 rounded-xl border border-[#dce4ef] bg-white text-xs sm:text-sm font-bold text-[#053463] shadow-2xs focus:outline-none focus:border-[#4f46e5] min-w-[155px]"
                  >
                    {classes.map(cls => (
                      <option key={cls.id} value={cls.id}>
                        {cls.name} ({toKhmerNum(cls.studentsList?.length || 0)} នាក់)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    កាលបរិច្ឆេទ <span className="text-rose-500">*</span>
                  </label>
                  <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-[#dce4ef] bg-white shadow-2xs">
                    <Calendar className="w-4 h-4 text-[#4f46e5]" />
                    <input
                      type="date"
                      value={dateISO}
                      onChange={e => setDateISO(e.target.value)}
                      className="bg-transparent text-xs sm:text-sm font-bold text-slate-800 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Compact Status Meta on right */}
                <div className="ml-auto flex flex-wrap items-center gap-1.5 pb-1 text-[11px]">
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                    មក {toKhmerNum(counts.present)}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200 font-bold">
                    ច្បាប់ {toKhmerNum(counts.permission)}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-bold">
                    អត់ {toKhmerNum(counts.absent)}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 font-bold">
                    យឺត {toKhmerNum(counts.late)}
                  </span>
                </div>
              </div>

              {/* FULL-WIDTH 3-SHIFT BAR (Exact PLP-SMS Screenshot Match) */}
              <div className="bg-white rounded-2xl border border-[#e3e9f2] shadow-2xs p-1.5 grid grid-cols-3 gap-1.5">
                {SHIFT_DEFS.map(s => {
                  const active = shift === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setShift(s.id)}
                      className={`py-2.5 px-2 rounded-xl text-center transition ${
                        active
                          ? 'bg-gradient-to-r from-[#5b5ce6] to-[#4f46e5] text-white shadow-sm'
                          : 'bg-transparent text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <p className="text-xs sm:text-sm font-bold leading-tight">{s.label}</p>
                      <p className={`text-[10px] sm:text-[11px] font-sans mt-0.5 ${active ? 'text-indigo-100' : 'text-slate-400'}`}>
                        {s.hours}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Fairness Immutability / Ownership Lock Banner */}
              {students.length > 0 && studentControlsLocked && (
                <div
                  className={`rounded-2xl border px-4 py-2.5 flex items-center gap-2 text-xs font-bold ${
                    isStudentSheetLocked
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>
                    {isStudentSheetLocked
                      ? `វត្តមានវេននេះត្រូវបានកត់ត្រាដោយ ${lastMeta.markedBy} រួចរាល់ — មិនអាចកែប្រែបានឡើយ (ទោះជានាយក)`
                      : `សម្រាប់ពិនិត្យប៉ុណ្ណោះ៖ មានតែគ្រូបន្ទុកថ្នាក់ «${currentClass?.teacher || '—'}» ទើបអាចចុះវត្តមានសិស្សក្នុងថ្នាក់នេះបាន`}
                  </span>
                </div>
              )}

              {/* Approval Meta + Search/Filter Strip */}
              {students.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    {lastMeta?.markedBy ? (
                      <span className="text-emerald-700 font-semibold">
                        ✓ ស្រង់ដោយ <strong>{lastMeta.markedBy}</strong>
                        {lastMeta.updatedAt ? ` (${formatTimeShort(lastMeta.updatedAt)})` : ''}
                      </span>
                    ) : (
                      <span className="text-slate-400 font-medium">មិនទាន់បានកត់ត្រាសម្រាប់ {activeShiftDef.label} ទេ</span>
                    )}
                    {lastMeta?.markedBy && (
                      lastMeta.approval?.status === 'approved' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                          <ShieldCheck className="w-3 h-3" /> បានឯកភាព
                        </span>
                      ) : lastMeta.approval?.status === 'rejected' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">
                          <AlertCircle className="w-3 h-3" /> សុំកែ{lastMeta.approval.note ? `៖ ${lastMeta.approval.note}` : ''}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                          ⏳ រង់ចាំឯកភាព
                        </span>
                      )
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative min-w-[170px]">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={studentSearch}
                        onChange={e => setStudentSearch(e.target.value)}
                        placeholder="ស្វែងរកឈ្មោះសិស្ស..."
                        className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-white focus:border-[#4f46e5] focus:outline-none text-xs"
                      />
                    </div>
                    <div className="inline-flex bg-white p-0.5 rounded-xl text-[11px] font-bold border border-[#e3e9f2]">
                      {[
                        { id: 'all', label: `ទាំងអស់ (${toKhmerNum(students.length)})` },
                        { id: 'unmarked', label: `មិនទាន់ (${toKhmerNum(counts.unmarked)})` },
                        { id: 'issue', label: `ច្បាប់/អត់ (${toKhmerNum(counts.absent + counts.permission + counts.late)})` }
                      ].map(f => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setStudentFilter(f.id)}
                          className={`px-2.5 py-1 rounded-lg transition whitespace-nowrap ${
                            studentFilter === f.id ? 'bg-[#4f46e5] text-white' : 'text-slate-600'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Empty Class / Filtered Empty */}
            {students.length === 0 ? (
              <div className="print-hide bg-white rounded-2xl border border-[#e3e9f2] p-10 text-center space-y-2.5">
                <Users className="w-10 h-10 mx-auto text-slate-300" />
                <p className="font-bold text-slate-700 text-sm">ថ្នាក់ «{currentClass?.name}» មិនទាន់មានសិស្សនៅឡើយទេ</p>
                <button
                  onClick={() => onNavigate('students', currentClass?.id)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                >
                  ទៅបញ្ចូលសិស្ស →
                </button>
              </div>
            ) : filteredStudents.length === 0 ? (
              <div className="print-hide bg-white rounded-2xl border border-[#e3e9f2] p-8 text-center text-xs font-bold text-slate-400">
                គ្មានសិស្សត្រូវនឹងតម្រងនេះទេ
              </div>
            ) : studentViewMode === 'cards' && (
              /* SCREEN: PLP-SMS 4-Column Student Attendance Card Grid */
              <div className="print-hide grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                {filteredStudents.map(({ st, no }) => {
                  const cur = draft[st.id] || '';
                  const stCode = st.studentCode || st.englishName || `RSR-${String(no).padStart(3, '0')}`;
                  const tInfo = times[st.id] || { checkIn: activeShiftDef.defaultIn, checkOut: activeShiftDef.defaultOut };

                  const accentTop =
                    cur === 'present'
                      ? 'border-t-[#65d449]'
                      : cur === 'permission'
                        ? 'border-t-[#8b5cf6]'
                        : cur === 'absent'
                          ? 'border-t-rose-500'
                          : cur === 'late'
                            ? 'border-t-sky-500'
                            : 'border-t-slate-300';

                  const selectStyle =
                    cur === 'present'
                      ? 'border-emerald-300 bg-emerald-50/70 text-emerald-700'
                      : cur === 'permission'
                        ? 'border-violet-300 bg-violet-50/70 text-violet-700'
                        : cur === 'absent'
                          ? 'border-rose-300 bg-rose-50/70 text-rose-700'
                          : cur === 'late'
                            ? 'border-sky-300 bg-sky-50/70 text-sky-700'
                            : 'border-slate-200 bg-slate-50 text-slate-600';

                  return (
                    <div
                      key={st.id}
                      className={`bg-white rounded-2xl border border-[#e3e9f2] border-t-[4px] ${accentTop} shadow-xs p-3.5 flex flex-col justify-between gap-3 transition hover:shadow-sm`}
                    >
                      {/* Card Header: Avatar + Name + Code + Status Dropdown */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-11 h-11 rounded-full overflow-hidden border border-indigo-200 bg-indigo-50 flex items-center justify-center shrink-0">
                            {st.photo ? (
                              <img src={st.photo} alt={st.name} className="w-full h-full object-cover" />
                            ) : (
                              <User className="w-5 h-5 text-indigo-400" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-[13px] text-slate-900 truncate leading-snug font-battambang">
                              {st.name}
                            </p>
                            <p className="text-[11px] font-sans text-slate-400 truncate">
                              {stCode}
                            </p>
                          </div>
                        </div>

                        <select
                          value={cur}
                          disabled={studentControlsLocked}
                          onChange={e => setStatus(st.id, e.target.value)}
                          className={`px-2 py-1.5 rounded-lg border text-[11px] font-bold focus:outline-none shrink-0 disabled:opacity-75 disabled:cursor-not-allowed ${selectStyle}`}
                        >
                          <option value="">ជ្រើស...</option>
                          <option value="present">✓ វត្តមាន</option>
                          <option value="permission">ច្បាប់</option>
                          <option value="absent">អវត្តមាន</option>
                          <option value="late">មកយឺត</option>
                        </select>
                      </div>

                      {/* Card Body: Changes Dynamically Based on Status */}
                      {cur === 'present' || cur === 'late' ? (
                        <div className="grid grid-cols-2 gap-2">
                          <div className={`rounded-xl px-2.5 py-2 ${cur === 'late' ? 'bg-sky-50/80' : 'bg-[#f1f8e9]'}`}>
                            <p className={`text-[10px] font-semibold ${cur === 'late' ? 'text-sky-700' : 'text-[#558b2f]'}`}>
                              ម៉ោងចុះវត្តមាន
                            </p>
                            <input
                              type="time"
                              disabled={studentControlsLocked}
                              value={tInfo.checkIn || activeShiftDef.defaultIn}
                              onChange={e => setStudentTime(st.id, 'checkIn', e.target.value)}
                              className="w-full bg-transparent text-xs font-sans font-bold text-slate-900 mt-0.5 focus:outline-none disabled:opacity-80"
                            />
                          </div>
                          <div className={`rounded-xl px-2.5 py-2 ${cur === 'late' ? 'bg-sky-50/80' : 'bg-[#f1f8e9]'}`}>
                            <p className={`text-[10px] font-semibold ${cur === 'late' ? 'text-sky-700' : 'text-[#558b2f]'}`}>
                              ម៉ោងចេញវត្តមាន
                            </p>
                            <input
                              type="time"
                              disabled={studentControlsLocked}
                              value={tInfo.checkOut || activeShiftDef.defaultOut}
                              onChange={e => setStudentTime(st.id, 'checkOut', e.target.value)}
                              className="w-full bg-transparent text-xs font-sans font-bold text-slate-900 mt-0.5 focus:outline-none disabled:opacity-80"
                            />
                          </div>
                        </div>
                      ) : cur === 'permission' ? (
                        <div className="rounded-xl bg-[#f3f0ff] border border-violet-200/70 px-3 py-2 space-y-0.5">
                          <p className="text-[10px] font-bold text-violet-600">មូលហេតុច្បាប់</p>
                          <input
                            type="text"
                            value={notes[st.id] || ''}
                            disabled={studentControlsLocked}
                            onChange={e => setNote(st.id, e.target.value)}
                            placeholder="ឧ. បញ្ហាសុខភាព..."
                            className="w-full bg-transparent text-xs font-semibold text-slate-800 placeholder:text-violet-300 focus:outline-none disabled:opacity-80"
                          />
                        </div>
                      ) : cur === 'absent' ? (
                        <div className="rounded-xl bg-rose-50/80 border border-rose-200/70 px-3 py-2 flex items-center justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="text-[10px] font-bold text-rose-600">មូលហេតុ / ចំណាំ</p>
                            <input
                              type="text"
                              value={notes[st.id] || ''}
                              disabled={studentControlsLocked}
                              onChange={e => setNote(st.id, e.target.value)}
                              placeholder="វាយមូលហេតុ..."
                              className="w-full bg-transparent text-xs font-semibold text-slate-800 placeholder:text-rose-300 focus:outline-none disabled:opacity-80"
                            />
                          </div>
                          {st.parentPhone && (
                            <a
                              href={`tel:${st.parentPhone}`}
                              className="w-8 h-8 rounded-lg bg-white border border-rose-200 text-rose-600 flex items-center justify-center shrink-0 hover:bg-rose-100"
                              title={`ហៅអាណាព្យាបាល៖ ${st.parentPhone}`}
                            >
                              <Phone className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      ) : (
                        <div className="grid grid-cols-4 gap-1">
                          {STATUS_OPTIONS.map(opt => (
                            <button
                              key={opt.key}
                              type="button"
                              disabled={studentControlsLocked}
                              onClick={() => setStatus(st.id, opt.key)}
                              className="py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-200 text-[11px] font-bold text-slate-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {opt.short}
                            </button>
                          ))}
                        </div>
                      )}

                      {(cur === 'absent' || cur === 'permission') &&
                        (guardianLetters.some(l => l.student.id === st.id && l.shifts.some(s => s.id === shift && s.status === cur)) ? (
                          <button
                            type="button"
                            onClick={() => setLetterFor(st.id)}
                            className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-bold"
                          >
                            <Mail className="w-3.5 h-3.5" />
                            <span>លិខិតជូនអាណាព្យាបាល</span>
                          </button>
                        ) : (
                          <p className="text-[10px] text-slate-400 text-center">រក្សាទុកវត្តមានសិន ដើម្បីចេញលិខិត</p>
                        ))}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Official Printable Sheet / Optional Table View */}
            {students.length > 0 && filteredStudents.length > 0 && (
              <A4SheetFrame
                disabled={studentViewMode === 'cards'}
                title={`បញ្ជីវត្តមានសិស្ស — ថ្នាក់ ${currentClass?.name || ''}`}
                subtitle="A4 បញ្ឈរ"
                orientation="portrait"
                targetSelector=".attendance-student-sheet"
                filename={`RSR_Attendance_${currentClass?.name || 'Class'}_${dateISO}`}
              >
              <div className={`attendance-student-sheet print-sheet bg-white rounded-2xl border border-[#e3e9f2] shadow-xs overflow-hidden ${studentViewMode === 'cards' ? 'hidden print:block' : 'block'}`}>
                {/* Print-Only Official Royal RSR Letterhead */}
                <div className="hidden print:block px-2 pt-1 pb-3 space-y-2">
                  <SheetLetterhead
                    settings={schoolSettings}
                    titleKh={`បញ្ជីវត្តមានសិស្សប្រចាំថ្ងៃ — ថ្នាក់ ${currentClass?.name || ''}`}
                    subtitleEn="Daily Student Attendance Sheet"
                  />
                  <div className="bg-[#fef3c7] border border-[#053463]/30 rounded-lg px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-doc-body text-[#053463] font-bold">
                    <span>វេន៖ <span className="text-[#c81e1e]">{activeShiftDef.label}</span></span>
                    <span>ថ្ងៃទី៖ <span className="text-[#c81e1e] font-tnr">{formatDisplayDate(dateISO)}</span></span>
                    <span>
                      សរុប {toKhmerNum(students.length)} នាក់ (មក {toKhmerNum(counts.present)} / ច្បាប់ {toKhmerNum(counts.permission)} / អត់ {toKhmerNum(counts.absent)} / យឺត {toKhmerNum(counts.late)})
                    </span>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-xs sm:text-sm font-battambang">
                    <thead>
                      <tr className="print-table-header bg-[#053463] text-[#FFDE59]">
                        <th className="border border-blue-900/50 py-2.5 px-2 w-12 text-center">ល.រ</th>
                        <th className="border border-blue-900/50 py-2.5 px-3 text-left min-w-[180px]">ឈ្មោះសិស្ស</th>
                        <th className="border border-blue-900/50 py-2.5 px-2 w-16 text-center">ភេទ</th>
                        <th className="border border-blue-900/50 py-2.5 px-3 text-center w-[260px]">ស្ថានភាពវត្តមាន</th>
                        <th className="border border-blue-900/50 py-2.5 px-3 text-center w-44">ចុះវត្តមាន – ចេញវត្តមាន</th>
                        <th className="border border-blue-900/50 py-2.5 px-3 text-left min-w-[140px]">មូលហេតុ / ចំណាំ</th>
                        <th className="print-hide border border-blue-900/50 py-2.5 px-2 w-20 text-center">ទំនាក់ទំនង</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredStudents.map(({ st, no }) => {
                        const cur = draft[st.id];
                        const curMeta = STATUS_OPTIONS.find(o => o.key === cur);
                        const tInfo = times[st.id];
                        return (
                          <tr key={st.id} className="even:bg-slate-50/50 hover:bg-blue-50/35 transition">
                            <td className="border border-slate-200 py-2 px-2 text-center font-bold text-[#053463]">{no}</td>
                            <td className="border border-slate-200 py-2 px-3">
                              <div className="flex items-center gap-2.5">
                                {st.photo && (
                                  <img src={st.photo} alt={st.name} className="print-hide w-7 aspect-[4/6] rounded object-cover border border-slate-200 shrink-0" />
                                )}
                                <div className="min-w-0">
                                  <p className="font-bold text-slate-900 leading-tight">{st.name}</p>
                                  {st.englishName && (
                                    <p className="text-[10px] font-sans font-semibold text-slate-400 uppercase">{st.englishName}</p>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="border border-slate-200 py-2 px-2 text-center">
                              <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${st.gender === 'ស្រី' ? 'bg-pink-50 text-pink-700' : 'bg-blue-50 text-[#053463]'}`}>
                                {st.gender}
                              </span>
                            </td>
                            <td className="border border-slate-200 py-2 px-2 text-center">
                              <div className="print-hide inline-flex items-center gap-1">
                                {STATUS_OPTIONS.map(opt => (
                                  <button
                                    key={opt.key}
                                    type="button"
                                    disabled={studentControlsLocked}
                                    onClick={() => setStatus(st.id, opt.key)}
                                    className={`px-2 py-1 rounded-lg border text-[11px] font-bold transition whitespace-nowrap disabled:opacity-65 disabled:cursor-not-allowed ${
                                      cur === opt.key ? opt.activeCls : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                                    }`}
                                  >
                                    {opt.short}
                                  </button>
                                ))}
                              </div>
                              <span className="hidden print:inline font-bold">
                                {curMeta ? `${curMeta.label} (${curMeta.code})` : '—'}
                              </span>
                            </td>
                            <td className="border border-slate-200 py-2 px-2 text-center font-sans text-xs text-slate-700 whitespace-nowrap">
                              {cur === 'present' || cur === 'late'
                                ? `${formatTime12Label(tInfo?.checkIn || activeShiftDef.defaultIn)} – ${formatTime12Label(tInfo?.checkOut || activeShiftDef.defaultOut)}`
                                : '—'}
                            </td>
                            <td className="border border-slate-200 py-1.5 px-2">
                              <input
                                type="text"
                                value={notes[st.id] || ''}
                                disabled={studentControlsLocked}
                                onChange={e => setNote(st.id, e.target.value)}
                                placeholder="ចំណាំ..."
                                className="print-hide w-full px-2 py-1 rounded-lg border border-transparent hover:border-slate-200 focus:border-[#053463] bg-transparent text-xs focus:outline-none disabled:opacity-75"
                              />
                              <span className="hidden print:inline text-xs">{notes[st.id] || ''}</span>
                            </td>
                            <td className="print-hide border border-slate-200 py-2 px-2 text-center">
                              {st.parentPhone ? (
                                <a href={`tel:${st.parentPhone}`} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                                  <Phone className="w-3 h-3" />
                                </a>
                              ) : (
                                <span className="text-slate-300 text-xs">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Print-Only Official Signature Footer */}
                <div className="hidden print:grid grid-cols-2 gap-8 px-6 pt-8 pb-4 text-center text-xs font-battambang">
                  <div>
                    <p className="font-moul text-[#0B3673]">បានឃើញ និងឯកភាព</p>
                    <p className="font-bold text-slate-700 mt-0.5">នាយកសាលា</p>
                    <div className="h-14" />
                    <p className="font-bold">{directorInfo.name}</p>
                  </div>
                  <div>
                    <SignatureDate date={dateISO} location="ត្បូងឃ្មុំ" />
                    <p className="font-bold text-[#0B3673] mt-0.5">គ្រូទទួលបន្ទុកថ្នាក់</p>
                    <div className="h-14" />
                    <p className="font-bold">{currentClass?.teacher || '...........................'}</p>
                  </div>
                </div>
                <SheetFooter settings={schoolSettings} className="px-4 py-2.5" />
              </div>
              </A4SheetFrame>
            )}

            {/* Sticky Unsaved Changes Bar */}
            {isDirty && !studentControlsLocked && (
              <div className="print-hide sticky bottom-20 lg:bottom-4 z-30 bg-[#053463] text-white rounded-2xl px-4 py-3 shadow-2xl flex items-center justify-between gap-3 border border-white/15">
                <p className="text-xs sm:text-sm font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-300 shrink-0" />
                  <span>អ្នកមានការកែប្រែវត្តមានមិនទាន់រក្សាទុក</span>
                </p>
                <button
                  type="button"
                  onClick={handleSave}
                  className="px-4 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#053463] text-xs font-extrabold shrink-0"
                >
                  រក្សាទុកឥឡូវ
                </button>
              </div>
            )}
          </div>
        )
      )}

      {/* ================================================================== */}
      {/* TAB 3: TEACHER DAILY ATTENDANCE (READ-ONLY MONITORING + AUTO ABSENT)*/}
      {/* ================================================================== */}
      {mode === 'staff' && isDirector && (
        <div className="space-y-4">
          <div className="print-hide flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-[#053463] leading-snug flex items-center gap-2">
                <span>វត្តមានគ្រូបង្រៀន</span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 text-[#053463] border border-blue-200 text-[10px] font-bold">
                  <Lock className="w-3 h-3" /> តាមដានប៉ុណ្ណោះ
                </span>
              </h2>
              <p className="text-xs text-slate-500">
                គ្រូបង្រៀនចុះវត្តមានដោយខ្លួនឯង (GPS 200m) • ហួសម៉ោងវេននឹងលោតអវត្តមានស្វ័យប្រវត្តិ
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-[#dce4ef] bg-white shadow-2xs">
                <Calendar className="w-4 h-4 text-[#4f46e5]" />
                <input
                  type="date"
                  value={dateISO}
                  onChange={e => setDateISO(e.target.value)}
                  className="bg-transparent text-xs sm:text-sm font-bold text-slate-800 focus:outline-none"
                />
              </div>
              <div className="inline-flex bg-white border border-[#dce4ef] p-0.5 rounded-xl text-xs font-bold shadow-2xs">
                <button
                  type="button"
                  onClick={() => setStaffViewMode('cards')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition ${
                    staffViewMode === 'cards' ? 'bg-[#4f46e5] text-white' : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">កាត</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStaffViewMode('table')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition ${
                    staffViewMode === 'table' ? 'bg-[#053463] text-white' : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">តារាង</span>
                </button>
              </div>
              <ExportButtons
                filename={`RSR_StaffAttendance_${shift}_${dateISO}`}
                onDone={showToast}
                onError={m => showToast(m, 'error')}
              />
            </div>
          </div>

          {/* 2-Shift Staff Monitoring Bar (វេនព្រឹក | វេនរសៀល) */}
          <div className="print-hide bg-white rounded-2xl border border-[#e3e9f2] shadow-2xs p-1.5 grid grid-cols-2 gap-1.5">
            {configuredStaffShifts.map(s => {
              const active = shift === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setShift(s.id)}
                  className={`py-2 px-2 rounded-xl text-center transition ${
                    active
                      ? 'bg-gradient-to-r from-[#5b5ce6] to-[#4f46e5] text-white shadow-sm'
                      : 'bg-transparent text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <p className="text-xs sm:text-sm font-bold leading-tight">{s.label}</p>
                  <p className={`text-[10px] font-sans mt-0.5 ${active ? 'text-indigo-100' : 'text-slate-400'}`}>{s.hours}</p>
                </button>
              );
            })}
          </div>

          <div className="print-hide grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <KpiTile label="វត្តមាន (P)" count={staffCounts.present} tone="emerald" />
            <KpiTile label="មានច្បាប់ (E)" count={staffCounts.permission} tone="amber" />
            <KpiTile label="អវត្តមាន (A)" count={staffCounts.absent} tone="rose" />
            <KpiTile label="មិនទាន់ចុះ" count={staffCounts.unmarked} tone="sky" />
          </div>

          {/* SCREEN: READ-ONLY Staff Card Grid */}
          {staffViewMode === 'cards' && (
            <div className="print-hide grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
              {staffEntries.map(({ teacher: t, status: cur, source, note, checkIn: ci, lateMinutes = 0, earlyMinutes = 0 }) => {
                const dur = calcDurationLabel(ci?.checkInTime, ci?.checkOutTime);
                const tShiftType = getTeacherShiftType(t);
                const accentTop =
                  cur === 'present'
                    ? 'border-t-[#65d449]'
                    : cur === 'permission'
                      ? 'border-t-[#8b5cf6]'
                      : cur === 'absent'
                        ? 'border-t-rose-500'
                        : cur === 'late'
                          ? 'border-t-amber-500'
                          : cur === 'off'
                            ? 'border-t-slate-200'
                            : 'border-t-slate-300';
                const badgeStyle =
                  cur === 'present'
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                    : cur === 'permission'
                      ? 'border-violet-300 bg-violet-50 text-violet-700'
                      : cur === 'absent'
                        ? 'border-rose-300 bg-rose-50 text-rose-700'
                        : cur === 'late'
                          ? 'border-amber-300 bg-amber-50 text-amber-800'
                          : cur === 'off'
                            ? 'border-slate-200 bg-slate-100 text-slate-500'
                            : 'border-slate-200 bg-slate-50 text-slate-500';
                const statusLabel =
                  cur === 'present'
                    ? '✓ វត្តមាន'
                    : cur === 'permission'
                      ? 'ច្បាប់'
                      : cur === 'absent'
                        ? source === 'auto' ? 'អវត្តមាន*' : 'អវត្តមាន'
                        : cur === 'late'
                          ? 'យឺតម៉ោង'
                          : cur === 'off'
                            ? 'មិនមែនវេន'
                            : 'មិនទាន់ចុះ';
                return (
                  <div
                    key={t.id}
                    className={`bg-white rounded-2xl border border-[#e3e9f2] border-t-[4px] ${accentTop} shadow-xs p-3.5 flex flex-col justify-between gap-2.5`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-11 h-11 rounded-xl overflow-hidden border border-indigo-200 bg-[#053463] flex items-center justify-center shrink-0">
                          {t.photo ? (
                            <img src={t.photo} alt={t.name} className="w-full h-full object-cover object-top" />
                          ) : (
                            <span className="text-sm text-white">{t.isDirector ? '👑' : '👤'}</span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-[13px] text-slate-900 truncate font-battambang">{t.name}</p>
                          <p className="text-[11px] text-slate-500 truncate">{t.classRole || (t.isDirector ? 'នាយកសាលា' : 'គ្រូបង្រៀន')}</p>
                        </div>
                      </div>
                      <span className={`px-2 py-1 rounded-lg border text-[10px] font-bold shrink-0 whitespace-nowrap ${badgeStyle}`}>
                        {statusLabel}
                      </span>
                    </div>

                    {/* Quick Teaching Shift Assignment (Director only) */}
                    {isDirector && (
                      <div className="flex items-center justify-between gap-2 text-[10px]">
                        <span className="text-slate-500 font-semibold shrink-0">វេនបង្រៀន៖</span>
                        <select
                          value={tShiftType}
                          onChange={e => handleUpdateTeacherShift(t, e.target.value)}
                          className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold focus:outline-none cursor-pointer ${
                            tShiftType === 'morning'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : tShiftType === 'afternoon'
                                ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
                                : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          }`}
                        >
                          {TEACHER_SHIFT_TYPES.map(st => (
                            <option key={st.id} value={st.id}>{st.label}</option>
                          ))}
                        </select>
                      </div>
                    )}

                    {cur === 'off' ? (
                      <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-2 text-center">
                        <p className="text-[11px] font-semibold text-slate-500">{note}</p>
                      </div>
                    ) : cur === 'permission' ? (
                      <div className="rounded-xl bg-[#f3f0ff] border border-violet-200/70 px-3 py-2">
                        <p className="text-[10px] font-bold text-violet-600">មូលហេតុច្បាប់ (អនុម័តរួច)</p>
                        <p className="text-xs font-semibold text-slate-700 mt-0.5 truncate">{note || '—'}</p>
                      </div>
                    ) : cur === 'absent' ? (
                      <div className="rounded-xl bg-rose-50 border border-rose-200/70 px-3 py-2">
                        <p className="text-[10px] font-bold text-rose-600">
                          {source === 'auto' ? 'កត់ត្រាស្វ័យប្រវត្តិ' : 'អវត្តមាន'}
                        </p>
                        <p className="text-[11px] font-semibold text-rose-700 mt-0.5">{note || 'មិនបានចុះវត្តមាន'}</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        <div className={`rounded-xl px-2.5 py-2 ${lateMinutes > 0 ? 'bg-amber-50 border border-amber-200' : 'bg-[#f1f8e9]'}`}>
                          <p className={`text-[10px] font-semibold ${lateMinutes > 0 ? 'text-amber-700' : 'text-[#558b2f]'}`}>ម៉ោងចុះវត្តមាន</p>
                          <p className="text-xs font-sans font-bold text-slate-900 mt-0.5">
                            {ci?.checkInTime ? formatTime12Label(ci.checkInTime) : '—'}
                          </p>
                          {ci?.checkInTime && (
                            <p className={`text-[9.5px] font-bold mt-0.5 ${lateMinutes > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                              {lateMinutes > 0 ? `យឺត ${formatMinutesKhmer(lateMinutes)}` : 'ទាន់ពេល'}
                            </p>
                          )}
                        </div>
                        <div className={`rounded-xl px-2.5 py-2 ${earlyMinutes > 0 ? 'bg-orange-50 border border-orange-200' : 'bg-[#f1f8e9]'}`}>
                          <p className={`text-[10px] font-semibold ${earlyMinutes > 0 ? 'text-orange-700' : 'text-[#558b2f]'}`}>ម៉ោងចេញវត្តមាន</p>
                          <p className="text-xs font-sans font-bold text-slate-900 mt-0.5">
                            {ci?.checkOutTime ? formatTime12Label(ci.checkOutTime) : '—'}
                          </p>
                          {ci?.checkOutTime && (
                            <p className={`text-[9.5px] font-bold mt-0.5 ${earlyMinutes > 0 ? 'text-orange-600' : 'text-emerald-600'}`}>
                              {earlyMinutes > 0 ? `មុន ${formatMinutesKhmer(earlyMinutes)}` : 'គ្រប់ម៉ោង'}
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    {(dur || ci?.distanceMeters !== undefined) && (
                      <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-100">
                        <span>{dur ? `ម៉ោងធ្វើការ៖ ${dur}` : 'GPS ផ្ទៀងផ្ទាត់រួច'}</span>
                        {ci?.distanceMeters !== undefined && (
                          <span className={`font-bold ${ci.insideZone ? 'text-emerald-600' : 'text-amber-600'}`}>
                            {ci.distanceMeters}m
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Print-Only / READ-ONLY Table Mode */}
          <A4SheetFrame
            disabled={staffViewMode === 'cards'}
            title={`តារាងវត្តមានគ្រូបង្រៀន — ${activeShiftDef.label}`}
            subtitle="A4 បញ្ឈរ"
            orientation="portrait"
            targetSelector=".attendance-staff-sheet"
            filename={`RSR_Staff_Attendance_${dateISO}`}
          >
          <div className={`attendance-staff-sheet print-sheet bg-white rounded-2xl border border-[#e3e9f2] shadow-xs overflow-hidden ${staffViewMode === 'cards' ? 'hidden print:block' : 'block'}`}>
            <div className="hidden print:block px-2 pt-1 pb-3 space-y-2">
              <SheetLetterhead
                settings={schoolSettings}
                titleKh={`តារាងវត្តមានគ្រូបង្រៀន — ${activeShiftDef.label}`}
                subtitleEn="Daily Staff Attendance Sheet"
              />
              <div className="bg-[#fef3c7] border border-[#053463]/30 rounded-lg px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-doc-body text-[#053463] font-bold">
                <span>វេន៖ <span className="text-[#c81e1e]">{activeShiftDef.label} ({activeShiftDef.hours})</span></span>
                <span>ថ្ងៃទី៖ <span className="text-[#c81e1e] font-tnr">{formatDisplayDate(dateISO)}</span></span>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs sm:text-sm font-battambang">
                <thead>
                  <tr className="print-table-header bg-[#053463] text-[#FFDE59]">
                    <th className="border border-blue-900/50 py-2.5 px-2 w-12 text-center">ល.រ</th>
                    <th className="border border-blue-900/50 py-2.5 px-3 text-left">ឈ្មោះបុគ្គលិក</th>
                    <th className="border border-blue-900/50 py-2.5 px-3 text-left hidden sm:table-cell print:table-cell">តួនាទី</th>
                    <th className="border border-blue-900/50 py-2.5 px-3 text-center w-48">ចុះវត្តមាន / ចេញវត្តមាន</th>
                    <th className="border border-blue-900/50 py-2.5 px-3 text-center w-44">ស្ថានភាព</th>
                    <th className="border border-blue-900/50 py-2.5 px-3 text-left">កំណត់ចំណាំ</th>
                  </tr>
                </thead>
                <tbody>
                  {staffEntries.map(({ teacher: t, status: cur, source, note, checkIn: ci, lateMinutes = 0, earlyMinutes = 0 }, idx) => {
                    const labelText =
                      cur === 'present'
                        ? 'វត្តមាន'
                        : cur === 'permission'
                          ? 'ច្បាប់'
                          : cur === 'absent'
                            ? source === 'auto' ? 'អវត្តមាន (ស្វ័យប្រវត្តិ)' : 'អវត្តមាន'
                            : cur === 'late'
                              ? lateMinutes > 0 ? `យឺត ${formatMinutesKhmer(lateMinutes)}` : 'មកយឺត'
                              : cur === 'off'
                                ? 'មិនមែនវេន'
                                : 'មិនទាន់ចុះ';
                    const pillCls =
                      cur === 'present'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : cur === 'permission'
                          ? 'bg-violet-50 text-violet-700 border-violet-200'
                          : cur === 'absent'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : cur === 'late'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-slate-50 text-slate-500 border-slate-200';
                    const remarkParts = [];
                    if (lateMinutes > 0) remarkParts.push(`ចុះយឺត ${formatMinutesKhmer(lateMinutes)}`);
                    if (earlyMinutes > 0) remarkParts.push(`ចេញមុនម៉ោង ${formatMinutesKhmer(earlyMinutes)}`);
                    if (note) remarkParts.push(note);
                    const fullRemark = remarkParts.join(' • ');
                    return (
                      <tr key={t.id} className="even:bg-slate-50/50">
                        <td className="border border-slate-200 py-2.5 px-2 text-center font-bold text-[#053463]">{idx + 1}</td>
                        <td className="border border-slate-200 py-2.5 px-3">
                          <div className="flex items-center gap-2.5">
                            <div className="print-hide w-8 h-8 rounded-lg overflow-hidden border border-slate-200 bg-[#053463] flex items-center justify-center shrink-0">
                              {t.photo ? (
                                <img src={t.photo} alt={t.name} className="w-full h-full object-cover object-top" />
                              ) : (
                                <span className="text-xs text-white">{t.isDirector ? '👑' : '👤'}</span>
                              )}
                            </div>
                            <span className="font-bold text-slate-900">{t.name}</span>
                          </div>
                        </td>
                        <td className="border border-slate-200 py-2.5 px-3 text-slate-600 hidden sm:table-cell print:table-cell">
                          {t.classRole || (t.isDirector ? 'នាយកសាលា' : 'គ្រូបង្រៀន')} • {getTeacherShiftLabel(t)}
                        </td>
                        <td className="border border-slate-200 py-2.5 px-3 text-center font-sans text-xs">
                          {ci?.checkInTime ? (
                            <span className="font-bold text-emerald-700">
                              {formatTime12Label(ci.checkInTime)}{ci.checkOutTime ? ` – ${formatTime12Label(ci.checkOutTime)}` : ''}
                            </span>
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>
                        <td className="border border-slate-200 py-2 px-2 text-center">
                          <span className={`inline-block px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${pillCls}`}>
                            {labelText}
                          </span>
                        </td>
                        <td className="border border-slate-200 py-2 px-3 text-xs text-slate-600">
                          {fullRemark || '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="hidden print:grid grid-cols-2 gap-8 px-6 pt-8 pb-4 text-center text-xs font-battambang">
              <div>
                <p className="font-moul text-[#0B3673]">បានឃើញ និងឯកភាព</p>
                <p className="font-bold text-slate-700 mt-0.5">នាយកសាលា</p>
                <div className="h-14" />
                <p className="font-bold">{directorInfo.name}</p>
              </div>
              <div>
                <SignatureDate date={dateISO} location="ត្បូងឃ្មុំ" />
                <p className="font-bold text-[#0B3673] mt-0.5">របាយការណ៍ប្រព័ន្ធស្វ័យប្រវត្តិ</p>
                <div className="h-14" />
                <p className="font-bold">{schoolSettings.schoolNameKh}</p>
              </div>
            </div>
            <SheetFooter settings={schoolSettings} className="px-4 py-2.5" />
          </div>
          </A4SheetFrame>
        </div>
      )}

      {/* ================================================================== */}
      {/* TAB 4: ATTENDANCE APPROVAL (PLP-SMS ការឯកភាពវត្តមាន — Director)     */}
      {/* ================================================================== */}
      {mode === 'approval' && isDirector && (
        <div className="space-y-3.5">
          <div className="bg-white rounded-2xl border border-[#e3e9f2] p-3.5 shadow-2xs flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-[#dce4ef] bg-[#f8fafd]">
                <Calendar className="w-4 h-4 text-[#0a4a8a]" />
                <input
                  type="date"
                  value={dateISO}
                  onChange={e => setDateISO(e.target.value)}
                  className="bg-transparent text-xs sm:text-sm font-bold text-slate-800 focus:outline-none"
                />
              </div>
            </div>

            {pendingCount + rejectedCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  schoolApprovals.forEach(r => {
                    if (r.marked && r.approval.status !== 'approved') {
                      setClassAttendanceApproval(dateISO, r.storageKey, 'approved', user?.name || directorInfo.name);
                    }
                  });
                  showToast('បានឯកភាពវត្តមានគ្រប់ថ្នាក់ដែលបានស្រង់រួច!');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs"
              >
                <CheckCheck className="w-4 h-4" />
                <span>ឯកភាពទាំងអស់ ({toKhmerNum(pendingCount + rejectedCount)})</span>
              </button>
            )}
          </div>

          {/* 3-Shift Approval Selector with live Pending badges */}
          <div className="bg-white rounded-2xl border border-[#e3e9f2] shadow-2xs p-1.5 grid grid-cols-3 gap-1.5">
            {SHIFT_DEFS.map(s => {
              const active = shift === s.id;
              const pCnt = pendingByShift[s.id] || 0;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setShift(s.id)}
                  className={`py-2 px-2 rounded-xl text-center transition flex items-center justify-center gap-1.5 ${
                    active
                      ? 'bg-gradient-to-r from-[#5b5ce6] to-[#4f46e5] text-white shadow-sm'
                      : 'bg-transparent text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="text-xs sm:text-sm font-bold">{s.label}</span>
                  {pCnt > 0 && (
                    <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold leading-none ${active ? 'bg-amber-300 text-[#053463]' : 'bg-rose-600 text-white'}`}>
                      {toKhmerNum(pCnt)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <KpiTile label="ថ្នាក់សរុប" count={classes.length} tone="sky" />
            <KpiTile label="បានស្រង់" count={submittedCount} tone="emerald" />
            <KpiTile label="បានឯកភាព" count={approvedCount} tone="emerald" />
            <KpiTile label="រង់ចាំឯកភាព" count={pendingCount} tone="amber" />
          </div>

          <div className="bg-white rounded-2xl border border-[#e3e9f2] shadow-xs overflow-hidden">
            <div className="px-4 py-3 border-b border-[#eef1f4] flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex bg-[#f4f7fb] p-0.5 rounded-xl text-[11px] font-bold border border-[#e3e9f2] flex-wrap">
                {[
                  { id: 'all', label: `ទាំងអស់ (${toKhmerNum(schoolApprovals.length)})` },
                  { id: 'pending', label: `រង់ចាំ (${toKhmerNum(pendingCount)})` },
                  { id: 'approved', label: `បានឯកភាព (${toKhmerNum(approvedCount)})` },
                  { id: 'rejected', label: `សុំកែ (${toKhmerNum(rejectedCount)})` },
                  { id: 'unmarked', label: `មិនទាន់ស្រង់ (${toKhmerNum(classes.length - submittedCount)})` }
                ].map(f => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setApprovalFilter(f.id)}
                    className={`px-2.5 py-1 rounded-lg transition whitespace-nowrap ${
                      approvalFilter === f.id ? 'bg-white text-[#053463] shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs sm:text-sm font-battambang">
                <thead>
                  <tr className="bg-[#053463] text-[#FFDE59]">
                    <th className="border border-blue-900/50 py-2.5 px-4 text-left">ថ្នាក់រៀន</th>
                    <th className="border border-blue-900/50 py-2.5 px-3 text-left">គ្រូទទួលបន្ទុក</th>
                    <th className="border border-blue-900/50 py-2.5 px-3 text-center">P / E / A / L</th>
                    <th className="border border-blue-900/50 py-2.5 px-3 text-center">ស្ថានភាពឯកភាព</th>
                    <th className="border border-blue-900/50 py-2.5 px-4 text-right">សកម្មភាពនាយក</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleApprovals.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-xs font-bold text-slate-400">
                        គ្មានថ្នាក់ត្រូវនឹងតម្រងនេះទេ
                      </td>
                    </tr>
                  ) : (
                    visibleApprovals.map(row => {
                      const st = row.approval.status;
                      return (
                        <tr key={row.cls.id} className="even:bg-slate-50/50 hover:bg-blue-50/35">
                          <td className="border border-slate-200 py-2.5 px-4">
                            <button
                              type="button"
                              onClick={() => {
                                handleSelectClass(row.cls.id);
                                setMode('mark');
                              }}
                              className="font-bold text-[#053463] hover:underline"
                            >
                              {row.cls.name}
                            </button>
                            {row.entry?.markedBy && (
                              <p className="text-[10px] text-slate-500">
                                ស្រង់៖ {row.entry.markedBy} ({formatTimeShort(row.entry.updatedAt)})
                              </p>
                            )}
                          </td>
                          <td className="border border-slate-200 py-2.5 px-3 text-slate-600">{row.cls.teacher || '—'}</td>
                          <td className="border border-slate-200 py-2.5 px-3 text-center whitespace-nowrap">
                            {row.marked ? (
                              <span className="font-bold text-xs">
                                <span className="text-emerald-700">{toKhmerNum(row.present)}</span> /{' '}
                                <span className="text-amber-600">{toKhmerNum(row.permission)}</span> /{' '}
                                <span className="text-rose-600">{toKhmerNum(row.absent)}</span> /{' '}
                                <span className="text-sky-700">{toKhmerNum(row.late)}</span>
                              </span>
                            ) : (
                              <span className="text-slate-400 text-xs">—</span>
                            )}
                          </td>
                          <td className="border border-slate-200 py-2.5 px-3 text-center">
                            {!row.marked ? (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 font-bold">
                                មិនទាន់ស្រង់
                              </span>
                            ) : st === 'approved' ? (
                              <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                                <ShieldCheck className="w-3 h-3" /> បានឯកភាព
                              </span>
                            ) : st === 'rejected' ? (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-bold">
                                សុំកែប្រែ
                              </span>
                            ) : (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-bold">
                                ⏳ រង់ចាំឯកភាព
                              </span>
                            )}
                          </td>
                          <td className="border border-slate-200 py-2 px-4 text-right">
                            {row.marked ? (
                              <div className="flex items-center justify-end gap-1.5 flex-wrap">
                                <input
                                  type="text"
                                  value={revisionNotes[row.cls.id] || ''}
                                  onChange={e => setRevisionNotes(p => ({ ...p, [row.cls.id]: e.target.value }))}
                                  placeholder="ចំណាំ..."
                                  className="w-24 px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 text-[11px]"
                                />
                                {st === 'approved' ? (
                                  <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-bold">
                                    <Lock className="w-3 h-3" /> បានឯកភាពជាអចិន្ត្រៃយ៍
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setClassAttendanceApproval(
                                        dateISO,
                                        row.storageKey,
                                        'approved',
                                        user?.name || directorInfo.name,
                                        revisionNotes[row.cls.id] || ''
                                      );
                                      showToast(`បានឯកភាពវត្តមានថ្នាក់ «${row.cls.name}»!`);
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold"
                                  >
                                    ឯកភាព
                                  </button>
                                )}
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  handleSelectClass(row.cls.id);
                                  setMode('mark');
                                }}
                                className="text-xs font-bold text-[#053463] hover:underline"
                              >
                                ទៅស្រង់ →
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* TAB: LEAVE REQUESTS (សុំច្បាប់ — Teacher Submit / Director Approve) */}
      {/* ================================================================== */}
      {mode === 'leaves' && (
        <div className="space-y-4">
          <div className="print-hide flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-[#053463] flex items-center gap-2">
                <CalendarDays className="w-5 h-5 text-violet-600" />
                <span>សំណើសុំច្បាប់</span>
              </h2>
              <p className="text-xs text-slate-500">
                {isDirector
                  ? 'ពិនិត្យ អនុញ្ញាត ឬបដិសេធសំណើសុំច្បាប់របស់លោកគ្រូ/អ្នកគ្រូ (ភ្ជាប់ស្វ័យប្រវត្តិទៅវត្តមាន)'
                  : 'ដាក់ពាក្យស្នើសុំច្បាប់ និងតាមដានស្ថានភាពការអនុញ្ញាតពីលោកនាយក'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {visibleLeaves.length > 0 && (
                <ExportButtons
                  filename={`RSR_LeaveRequests_${getTodayISO()}`}
                  target="main.print-main"
                  onDone={showToast}
                  onError={m => showToast(m, 'error')}
                />
              )}
              <button
                type="button"
                onClick={openLeaveModal}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#053463] hover:bg-[#084482] text-white text-xs sm:text-sm font-bold shadow-xs whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>ដាក់ពាក្យសុំច្បាប់ថ្មី</span>
              </button>
            </div>
          </div>

          <div className="print-hide grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <KpiTile label="សរុប" count={scopedLeaves.length} tone="sky" />
            <KpiTile label="រង់ចាំអនុញ្ញាត" count={scopedLeaves.filter(l => l.status === 'pending').length} tone="amber" />
            <KpiTile label="បានអនុញ្ញាត" count={scopedLeaves.filter(l => l.status === 'approved').length} tone="emerald" />
            <KpiTile label="បដិសេធ" count={scopedLeaves.filter(l => l.status === 'rejected').length} tone="rose" />
          </div>

          <div className="print-hide flex flex-wrap items-center gap-1.5 bg-white rounded-2xl border border-[#e3e9f2] p-2 shadow-2xs">
            {[
              { id: 'all', label: `ទាំងអស់ (${toKhmerNum(scopedLeaves.length)})` },
              { id: 'pending', label: `រង់ចាំ (${toKhmerNum(scopedLeaves.filter(l => l.status === 'pending').length)})` },
              { id: 'approved', label: `បានអនុញ្ញាត (${toKhmerNum(scopedLeaves.filter(l => l.status === 'approved').length)})` },
              { id: 'rejected', label: `បដិសេធ (${toKhmerNum(scopedLeaves.filter(l => l.status === 'rejected').length)})` }
            ].map(f => (
              <button
                key={f.id}
                type="button"
                onClick={() => setLeaveFilter(f.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  leaveFilter === f.id ? 'bg-[#053463] text-white' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Print-Only Official Letterhead for Leave Requests */}
          <div className="hidden print:block pb-3">
            <SheetLetterhead
              settings={schoolSettings}
              titleKh="បញ្ជីសំណើសុំច្បាប់បុគ្គលិក និងគ្រូបង្រៀន"
              subtitleEn="Staff Leave Requests Register"
            />
          </div>

          {visibleLeaves.length === 0 ? (
            <div className="print-hide bg-white rounded-2xl border border-[#e3e9f2] p-12 text-center space-y-3">
              <CalendarDays className="w-11 h-11 mx-auto text-slate-300" />
              <p className="font-bold text-slate-700 text-sm">មិនទាន់មានសំណើសុំច្បាប់នៅឡើយទេ</p>
              <button
                type="button"
                onClick={openLeaveModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold"
              >
                <Plus className="w-4 h-4" />
                <span>ដាក់ពាក្យសុំច្បាប់</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {visibleLeaves.map(lv => {
                const shiftText = leaveShiftLabel(lv.shiftScope);
                // Leave fairness rule: only the applicant can withdraw their own PENDING leave;
                // once approved/rejected, NO ONE (including Director) can edit or delete it!
                const canDelete = (lv.teacherId === user?.id || lv.teacherName === user?.name) && lv.status === 'pending';
                return (
                  <article
                    key={lv.id}
                    className={`bg-white rounded-2xl border shadow-xs overflow-hidden flex flex-col break-inside-avoid ${
                      lv.status === 'approved'
                        ? 'border-emerald-200'
                        : lv.status === 'rejected'
                          ? 'border-rose-200'
                          : 'border-violet-200'
                    }`}
                  >
                    <div className="px-4 py-3 border-b border-slate-100 flex items-start justify-between gap-2 bg-[#f8fafd]/70">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="print-hide w-10 h-10 rounded-full overflow-hidden border border-slate-200 bg-violet-100 flex items-center justify-center shrink-0">
                          {lv.teacherPhoto ? (
                            <img src={lv.teacherPhoto} alt={lv.teacherName} className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-sm">👤</span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-sm text-[#053463] truncate">{lv.teacherName}</p>
                          <p className="text-[11px] text-violet-700 font-bold">{lv.leaveType} • {shiftText}</p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                          lv.status === 'approved'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : lv.status === 'rejected'
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {lv.status === 'approved' ? '✓ បានអនុញ្ញាត' : lv.status === 'rejected' ? 'បដិសេធ' : '⏳ រង់ចាំអនុញ្ញាត'}
                      </span>
                    </div>

                    <div className="p-4 space-y-2.5 text-xs flex-1">
                      <div className="grid grid-cols-2 gap-2">
                        <div className="rounded-xl bg-slate-50 border border-slate-100 px-3 py-2">
                          <span className="text-[10px] text-slate-400 block">កាលបរិច្ឆេទ</span>
                          <strong className="text-slate-800">
                            {formatDisplayDate(lv.startDate)}
                            {lv.endDate && lv.endDate !== lv.startDate ? ` → ${formatDisplayDate(lv.endDate)}` : ''}
                          </strong>
                        </div>
                        <div className="rounded-xl bg-slate-50 border border-slate-100 px-3 py-2">
                          <span className="text-[10px] text-slate-400 block">ចំនួនថ្ងៃ / គ្រូជំនួស</span>
                          <strong className="text-[#053463]">
                            {toKhmerNum(lv.days || 1)} ថ្ងៃ{lv.substituteTeacher ? ` • ${lv.substituteTeacher}` : ''}
                          </strong>
                        </div>
                      </div>

                      <div className="rounded-xl bg-[#f3f0ff] border border-violet-100 px-3 py-2.5">
                        <span className="text-[10px] font-bold text-violet-600 block">មូលហេតុសុំច្បាប់</span>
                        <p className="text-slate-800 font-medium mt-0.5 leading-relaxed whitespace-pre-wrap">{lv.reason}</p>
                      </div>

                      {lv.reviewNote && (
                        <div
                          className={`rounded-xl px-3 py-2 border text-xs ${
                            lv.status === 'rejected'
                              ? 'bg-rose-50 border-rose-200 text-rose-700'
                              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          }`}
                        >
                          <strong>មតិយោបល់លោកនាយក ({lv.reviewedBy || directorInfo.name})៖</strong> {lv.reviewNote}
                        </div>
                      )}
                    </div>

                    <div className="print-hide px-4 py-2.5 border-t border-slate-100 bg-slate-50/50 space-y-2">
                      {isDirector && lv.status === 'pending' && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <input
                            type="text"
                            value={leaveReviewNotes[lv.id] || ''}
                            onChange={e => setLeaveReviewNotes(p => ({ ...p, [lv.id]: e.target.value }))}
                            placeholder="មតិយោបល់ (ស្រេចចិត្ត)..."
                            className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              reviewLeaveRequest(lv.id, {
                                status: 'approved',
                                reviewedBy: user?.name || directorInfo.name,
                                reviewNote: leaveReviewNotes[lv.id] || ''
                              });
                              showToast(`បានអនុញ្ញាតច្បាប់ជូន ${lv.teacherName} (កត់ចូលវត្តមានស្វ័យប្រវត្តិ)!`);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                          >
                            អនុញ្ញាត
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              reviewLeaveRequest(lv.id, {
                                status: 'rejected',
                                reviewedBy: user?.name || directorInfo.name,
                                reviewNote: leaveReviewNotes[lv.id] || 'សូមទាក់ទងលោកនាយកផ្ទាល់'
                              });
                              showToast(`បានបដិសេធសំណើសុំច្បាប់របស់ ${lv.teacherName}`);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold"
                          >
                            បដិសេធ
                          </button>
                        </div>
                      )}
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setLeaveLetter(lv)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#053463] hover:bg-[#084482] text-white text-[11px] font-bold"
                        >
                          <FileText className="w-3.5 h-3.5" /> មើលលិខិតផ្លូវការ
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => {
                              deleteLeaveRequest(lv.id);
                              showToast('បានលុបសំណើសុំច្បាប់!');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg hover:bg-rose-50 text-rose-600 text-[11px] font-bold"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> លុប / បោះបង់
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Print-Only Signature Footer */}
          <div className="hidden print:grid grid-cols-2 gap-8 pt-8 text-center text-xs font-battambang">
            <div>
              <p className="font-moul text-[#0B3673]">បានឃើញ និងឯកភាព</p>
              <p className="font-bold text-slate-700 mt-0.5">នាយកសាលា</p>
              <div className="h-14" />
              <p className="font-bold">{directorInfo.name}</p>
            </div>
            <div>
              <p className="text-slate-600">ថ្ងៃទី........ ខែ........ ឆ្នាំ{toKhmerNum(new Date().getFullYear())}</p>
              <p className="font-bold text-[#0B3673] mt-0.5">អ្នករៀបចំរបាយការណ៍</p>
              <div className="h-14" />
              <p className="font-bold">{user?.name || '...........................'}</p>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* TAB 5: OFFICIAL UNIFIED A4 ATTENDANCE LISTS (Students & Staff!)    */}
      {/* ================================================================== */}
      {mode === 'monthly' && (
        <div className="space-y-3.5">
          {/* Switcher between Student A4 List & Staff A4 List (Director/Developer sees both!) */}
          <div className="print-hide bg-white rounded-2xl border border-[#e3e9f2] p-3 shadow-2xs flex flex-wrap items-center justify-between gap-2.5">
            {isDirector ? (
              <div className="inline-flex bg-[#f4f7fb] border border-[#dce4ef] p-1 rounded-xl text-xs font-bold gap-1">
                <button
                  type="button"
                  onClick={() => setReportEntity('student')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg transition whitespace-nowrap ${
                    reportEntity === 'student'
                      ? 'bg-[#053463] text-white shadow-xs'
                      : 'text-slate-600 hover:text-[#053463]'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>បញ្ជីវត្តមានសិស្ស (A4)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReportEntity('staff')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg transition whitespace-nowrap ${
                    reportEntity === 'staff'
                      ? 'bg-[#053463] text-white shadow-xs'
                      : 'text-slate-600 hover:text-[#053463]'
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>បញ្ជីវត្តមានគ្រូ (A4)</span>
                </button>
              </div>
            ) : (
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#053463]">
                <Users className="w-4 h-4" />
                <span>បញ្ជីវត្តមានសិស្ស (A4)</span>
              </div>
            )}

            {(!isDirector || reportEntity === 'student') && classes.length > 0 && (
              <select
                value={currentClass?.id || ''}
                onChange={e => handleSelectClass(e.target.value)}
                className="px-3.5 py-2 rounded-xl border border-[#dce4ef] bg-[#f8fafd] text-xs sm:text-sm font-bold text-[#053463]"
              >
                {classes.map(cls => (
                  <option key={cls.id} value={cls.id}>{cls.name}</option>
                ))}
              </select>
            )}
          </div>

          <OfficialAttendanceSheet
            entity={isDirector ? reportEntity : 'student'}
            cls={currentClass}
            staffList={teachers}
            teachers={teachers}
            settings={schoolSettings}
            dataVersion={dataVersion}
            onDone={showToast}
            onError={m => showToast(m, 'error')}
          />
        </div>
      )}
      {/* ================================================================== */}
      {/* ROOT MODALS (z-[1200] — Never hidden behind map controls!)         */}
      {/* ================================================================== */}

      {/* 1. Spacious Leave Request Form Modal */}
      {showLeaveModal && (
        <div className="fixed inset-0 z-[1200] bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
          <form
            onSubmit={handleSubmitLeaveRequest}
            className="bg-white rounded-3xl border border-[#d4a017]/60 shadow-2xl w-full max-w-xl max-h-[92vh] overflow-y-auto animate-in zoom-in-95 duration-150"
          >
            <div className="bg-[#053463] border-b-4 border-[#d4a017] text-white px-5 sm:px-7 py-4 sm:py-5 relative">
              <button
                type="button"
                onClick={() => setShowLeaveModal(false)}
                className="absolute top-4 right-4 p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-3 pr-10">
                <img src="./logo.png" alt="RSR" className="w-11 h-11 rounded-full bg-white p-0.5 object-contain shrink-0" />
                <div>
                  <h3 className="font-moul text-sm sm:text-base text-[#FFDE59] leading-snug">
                    ពាក្យសុំច្បាប់ឈប់សម្រាក
                  </h3>
                  <p className="text-xs text-blue-100 mt-0.5">
                    {user?.name} • {schoolSettings.schoolNameKh || 'សាលាចំណេះទូទៅ អ.អេស.អ'}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-5 sm:p-7 space-y-4 sm:space-y-5">
              {/* Leave Type Chips */}
              <div className="space-y-2">
                <label className="block text-xs sm:text-sm font-bold text-slate-700">ប្រភេទច្បាប់</label>
                <div className="flex flex-wrap gap-2">
                  {['ច្បាប់ឈឺ', 'ច្បាប់ធុរៈផ្ទាល់ខ្លួន', 'ច្បាប់គ្រួសារ', 'ចុះបេសកកម្ម', 'ផ្សេងៗ'].map(t => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setLeaveForm(p => ({ ...p, leaveType: t }))}
                      className={`px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-bold transition ${
                        leaveForm.leaveType === t
                          ? 'bg-[#053463] text-white border-[#053463] shadow-xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-blue-50'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {/* Date Range */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs sm:text-sm font-bold text-slate-700 mb-1.5">ចាប់ពីថ្ងៃទី *</label>
                  <input
                    type="date"
                    required
                    value={leaveForm.startDate}
                    onChange={e =>
                      setLeaveForm(p => ({
                        ...p,
                        startDate: e.target.value,
                        endDate: p.endDate < e.target.value ? e.target.value : p.endDate
                      }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-violet-500 text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs sm:text-sm font-bold text-slate-700 mb-1.5">
                    ដល់ថ្ងៃទី *{' '}
                    <span className="text-violet-600">
                      (សរុប{' '}
                      {toKhmerNum(
                        Math.max(
                          1,
                          Math.round(
                            (new Date(`${leaveForm.endDate || leaveForm.startDate}T00:00:00`) -
                              new Date(`${leaveForm.startDate}T00:00:00`)) /
                              86400000
                          ) + 1
                        )
                      )}{' '}
                      ថ្ងៃ)
                    </span>
                  </label>
                  <input
                    type="date"
                    required
                    min={leaveForm.startDate}
                    value={leaveForm.endDate}
                    onChange={e => setLeaveForm(p => ({ ...p, endDate: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-violet-500 text-sm font-bold"
                  />
                </div>
              </div>

              {/* Shift Scope & Substitute Teacher */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs sm:text-sm font-bold text-slate-700 mb-1.5">វេនសុំច្បាប់</label>
                  <select
                    value={leaveForm.shiftScope}
                    onChange={e => setLeaveForm(p => ({ ...p, shiftScope: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-violet-500 text-sm font-bold"
                  >
                    <option value="full">ពេញមួយថ្ងៃ</option>
                    {configuredShiftDefs.map(s => (
                      <option key={s.id} value={s.id}>
                        {leaveShiftLabel(s.id)} ({s.hours})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs sm:text-sm font-bold text-slate-700 mb-1.5">គ្រូបង្រៀនជំនួស (ស្រេចចិត្ត)</label>
                  <select
                    value={leaveForm.substituteTeacher}
                    onChange={e => setLeaveForm(p => ({ ...p, substituteTeacher: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-violet-500 text-sm font-semibold"
                  >
                    <option value="">— មិនទាន់កំណត់ —</option>
                    {teachers
                      .filter(t => t.id !== user?.id)
                      .map(t => (
                        <option key={t.id} value={t.name}>{t.name}</option>
                      ))}
                  </select>
                </div>
              </div>

              {/* Reason */}
              <div>
                <label className="block text-xs sm:text-sm font-bold text-slate-700 mb-1.5">មូលហេតុលម្អិត *</label>
                <textarea
                  rows={3}
                  required
                  value={leaveForm.reason}
                  onChange={e => setLeaveForm(p => ({ ...p, reason: e.target.value }))}
                  placeholder="សូមបញ្ជាក់មូលហេតុសុំច្បាប់ឱ្យបានច្បាស់លាស់..."
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-violet-500 focus:outline-none text-sm leading-relaxed"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowLeaveModal(false)}
                  className="sm:flex-1 py-3 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-bold"
                >
                  បោះបង់
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setLeaveLetter({
                      ...leaveForm,
                      id: 'draft',
                      teacherId: user?.id,
                      teacherName: user?.name || '',
                      days: Math.max(1, Math.round((new Date(leaveForm.endDate) - new Date(leaveForm.startDate)) / 86400000) + 1)
                    })
                  }
                  className="sm:flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-[#d4a017] bg-amber-50 hover:bg-amber-100 text-[#053463] text-sm font-bold"
                >
                  <FileText className="w-4 h-4" />
                  <span>មើលលិខិត</span>
                </button>
                <button
                  type="submit"
                  className="sm:flex-[1.5] inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-[#053463] hover:bg-[#084482] text-white text-sm font-bold shadow-md"
                >
                  <Send className="w-4 h-4" />
                  <span>ដាក់ពាក្យសុំច្បាប់</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* 2. Spacious Official Success Confirmation Modal (z-[1200]) */}
      {selfReceipt && (
        <div className="fixed inset-0 z-[1200] bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
          <div
            className={`bg-white rounded-3xl border-2 shadow-2xl w-full max-w-xl max-h-[92vh] overflow-y-auto animate-in zoom-in-95 duration-150 ${
              selfReceipt.type === 'permission'
                ? 'border-violet-200'
                : selfReceipt.type === 'out'
                  ? 'border-blue-200'
                  : 'border-emerald-200'
            }`}
          >
            {/* Official School Letterhead Header */}
            <div className="bg-gradient-to-r from-[#053463] via-[#0a4a8a] to-[#053463] text-white px-5 sm:px-7 py-5 relative">
              <button
                type="button"
                onClick={() => setSelfReceipt(null)}
                className="absolute top-4 right-4 p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="flex items-center justify-center gap-3 pr-8">
                <img src="./logo.png" alt="RSR" className="w-12 h-12 rounded-full bg-white p-0.5 object-contain shrink-0" />
                <div className="text-left">
                  <p className="font-moul text-sm sm:text-base text-[#FFDE59] leading-snug">
                    {schoolSettings.schoolNameKh || 'សាលាចំណេះទូទៅ អ.អេស.អ'}
                  </p>
                  <p className="text-[11px] font-sans font-bold text-blue-100 uppercase tracking-wider mt-0.5">
                    {schoolSettings.schoolNameEn || 'R.S.R GENERAL EDUCATION SCHOOL'}
                  </p>
                </div>
              </div>
            </div>

            {/* Spacious Body */}
            <div className="p-5 sm:p-7 space-y-5">
              <div className="text-center space-y-2.5">
                <div
                  className={`w-16 h-16 sm:w-20 sm:h-20 mx-auto rounded-full flex items-center justify-center border-4 shadow-sm ${
                    selfReceipt.type === 'permission'
                      ? 'bg-violet-100 border-violet-50 text-violet-600'
                      : selfReceipt.type === 'out'
                        ? 'bg-blue-100 border-blue-50 text-[#053463]'
                        : 'bg-emerald-100 border-emerald-50 text-emerald-600'
                  }`}
                >
                  {selfReceipt.type === 'permission' ? (
                    <CalendarDays className="w-8 h-8 sm:w-10 sm:h-10" />
                  ) : selfReceipt.type === 'out' ? (
                    <LogOut className="w-8 h-8 sm:w-10 sm:h-10" />
                  ) : (
                    <CheckCircle2 className="w-8 h-8 sm:w-10 sm:h-10" />
                  )}
                </div>
                <h3
                  className={`font-moul text-base sm:text-xl leading-snug ${
                    selfReceipt.type === 'permission'
                      ? 'text-violet-700'
                      : selfReceipt.type === 'out'
                        ? 'text-[#053463]'
                        : 'text-emerald-700'
                  }`}
                >
                  {selfReceipt.type === 'permission'
                    ? 'បានដាក់សំណើសុំច្បាប់ជោគជ័យ!'
                    : selfReceipt.type === 'out'
                      ? 'ចេញវត្តមានបានជោគជ័យ!'
                      : 'ចុះវត្តមានបានជោគជ័យ!'}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  សេចក្តីជូនដំណឹងបញ្ជាក់ការកត់ត្រាវត្តមានផ្លូវការរបស់ <strong className="text-[#053463]">{user?.name}</strong>
                </p>
              </div>

              {/* Receipt Details Grid */}
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                <div className="bg-white rounded-xl border border-slate-100 px-3.5 py-2.5">
                  <span className="text-[11px] text-slate-400 block">កាលបរិច្ឆេទ</span>
                  <strong className="text-slate-900">
                    {formatDisplayDate(selfReceipt.date)}
                    {selfReceipt.endDate && selfReceipt.endDate !== selfReceipt.date
                      ? ` → ${formatDisplayDate(selfReceipt.endDate)}`
                      : ''}
                  </strong>
                </div>
                <div className="bg-white rounded-xl border border-slate-100 px-3.5 py-2.5">
                  <span className="text-[11px] text-slate-400 block">
                    {selfReceipt.type === 'permission' ? 'ប្រភេទ / វេន' : 'វេនសិក្សា'}
                  </span>
                  <strong className="text-slate-900">
                    {selfReceipt.type === 'permission' && selfReceipt.leaveType
                      ? `${selfReceipt.leaveType} • ${selfReceipt.shiftLabel}`
                      : selfReceipt.shiftLabel}
                  </strong>
                </div>

                {selfReceipt.type === 'in' && (
                  <>
                    <div className="bg-white rounded-xl border border-slate-100 px-3.5 py-2.5">
                      <span className="text-[11px] text-slate-400 block">ម៉ោងចុះវត្តមាន</span>
                      <strong className={`font-sans text-base ${selfReceipt.lateMinutes > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                        {formatTime12Label(selfReceipt.checkInTime)}
                      </strong>
                      <span className={`block text-[11px] font-bold mt-0.5 ${selfReceipt.lateMinutes > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                        {selfReceipt.lateMinutes > 0 ? `⚠️ ចុះយឺតម៉ោង ${formatMinutesKhmer(selfReceipt.lateMinutes)}` : '✓ ទាន់ពេល'}
                      </span>
                    </div>
                    <div className="bg-white rounded-xl border border-slate-100 px-3.5 py-2.5">
                      <span className="text-[11px] text-slate-400 block">ទីតាំង GPS</span>
                      <strong className="text-emerald-700">
                        {selfReceipt.distance !== null ? `ក្នុងតំបន់ (${selfReceipt.distance}m)` : 'បានកត់ត្រា'}
                      </strong>
                    </div>
                  </>
                )}

                {selfReceipt.type === 'out' && (
                  <>
                    <div className="bg-white rounded-xl border border-slate-100 px-3.5 py-2.5">
                      <span className="text-[11px] text-slate-400 block">ចុះវត្តមាន → ចេញវត្តមាន</span>
                      <strong className="text-[#053463] font-sans">
                        {formatTime12Label(selfReceipt.checkInTime)} → {formatTime12Label(selfReceipt.time)}
                      </strong>
                      {(selfReceipt.lateMinutes > 0 || selfReceipt.earlyMinutes > 0) && (
                        <span className="block text-[11px] font-bold text-orange-600 mt-0.5">
                          {[
                            selfReceipt.lateMinutes > 0 ? `យឺត ${formatMinutesKhmer(selfReceipt.lateMinutes)}` : '',
                            selfReceipt.earlyMinutes > 0 ? `ចេញមុនម៉ោង ${formatMinutesKhmer(selfReceipt.earlyMinutes)}` : ''
                          ].filter(Boolean).join(' • ')}
                        </span>
                      )}
                    </div>
                    <div className="bg-white rounded-xl border border-slate-100 px-3.5 py-2.5">
                      <span className="text-[11px] text-slate-400 block">ម៉ោងធ្វើការសរុប</span>
                      <strong className="text-indigo-700">{selfReceipt.duration || '—'}</strong>
                      <span className={`block text-[11px] font-bold mt-0.5 ${selfReceipt.earlyMinutes > 0 ? 'text-orange-600' : 'text-emerald-600'}`}>
                        {selfReceipt.earlyMinutes > 0 ? '⚠️ ចេញមុនម៉ោង' : '✓ គ្រប់ម៉ោង'}
                      </span>
                    </div>
                  </>
                )}

                {selfReceipt.type === 'permission' && (
                  <>
                    <div className="bg-white rounded-xl border border-violet-100 px-3.5 py-2.5">
                      <span className="text-[11px] text-violet-500 block">ចំនួនថ្ងៃ</span>
                      <strong className="text-violet-700">{toKhmerNum(selfReceipt.days || 1)} ថ្ងៃ</strong>
                    </div>
                    <div className="bg-white rounded-xl border border-violet-100 px-3.5 py-2.5">
                      <span className="text-[11px] text-violet-500 block">គ្រូបង្រៀនជំនួស</span>
                      <strong className="text-slate-800">{selfReceipt.substituteTeacher || 'មិនទាន់កំណត់'}</strong>
                    </div>
                    <div className="sm:col-span-2 bg-white rounded-xl border border-violet-100 px-3.5 py-2.5">
                      <span className="text-[11px] text-violet-500 block">មូលហេតុសុំច្បាប់</span>
                      <strong className="text-slate-800">{selfReceipt.note || '—'}</strong>
                    </div>
                  </>
                )}

                {selfReceipt.type !== 'permission' && selfReceipt.note && (
                  <div className="sm:col-span-2 bg-white rounded-xl border border-slate-100 px-3.5 py-2.5">
                    <span className="text-[11px] text-slate-400 block">កំណត់ចំណាំ</span>
                    <strong className="text-slate-700">{selfReceipt.note}</strong>
                  </div>
                )}
              </div>

              <p className="text-xs text-center text-slate-500 leading-relaxed">
                {selfReceipt.type === 'permission'
                  ? 'សំណើសុំច្បាប់ត្រូវបានផ្ញើជូនលោកនាយកដើម្បីពិនិត្យ និងអនុញ្ញាត។'
                  : 'ទិន្នន័យត្រូវបានរក្សាទុកក្នុងប្រព័ន្ធសាលា និងបង្ហាញជូនលោកនាយកភ្លាមៗ។'}
              </p>

              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const targetIsLeave = selfReceipt.type === 'permission';
                    setSelfReceipt(null);
                    if (targetIsLeave) setMode('leaves');
                    else {
                      setMode('self');
                      setShowSelfCalendar(true);
                    }
                  }}
                  className="sm:flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold"
                >
                  {selfReceipt.type === 'permission' ? <CalendarDays className="w-4 h-4" /> : <Calendar className="w-4 h-4" />}
                  <span>{selfReceipt.type === 'permission' ? 'មើលសំណើសុំច្បាប់' : 'មើលប្រតិទិន'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelfReceipt(null)}
                  className={`sm:flex-1 py-3 px-5 rounded-xl text-white text-sm font-bold shadow-md ${
                    selfReceipt.type === 'permission'
                      ? 'bg-violet-600 hover:bg-violet-700'
                      : selfReceipt.type === 'out'
                        ? 'bg-[#053463] hover:bg-[#0a4a8a]'
                        : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}
                >
                  យល់ព្រម
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Developer-Only Clear Today Attendance Confirmation Modal */}
      {showClearModal && isDeveloper && (
        <div className="print-hide fixed inset-0 z-[1200] flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="fixed inset-0" onClick={() => setShowClearModal(false)} />
          <div className="relative bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl z-10 animate-in zoom-in-95 duration-150 space-y-4">
            <div className="flex items-start gap-3 pb-3 border-b border-slate-200">
              <div className="w-11 h-11 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900">
                  សម្អាតទិន្នន័យវត្តមានថ្ងៃនេះ
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  កាលបរិច្ឆេទ៖ <strong className="text-[#053463]">{formatDisplayDate(dateISO)}</strong> (Developer)
                </p>
              </div>
            </div>

            <div className="space-y-2.5 text-sm">
              <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer hover:bg-slate-100 transition">
                <input
                  type="checkbox"
                  checked={clearOpts.staff}
                  onChange={e => setClearOpts(p => ({ ...p, staff: e.target.checked }))}
                  className="w-4 h-4 rounded accent-rose-600"
                />
                <div>
                  <p className="font-bold text-slate-800 text-xs sm:text-sm">វត្តមានគ្រូ (Self Check-In / Check-Out)</p>
                  <p className="text-[11px] text-slate-500">លុបទិន្នន័យចុះ/ចេញវត្តមានគ្រូគ្រប់វេនថ្ងៃនេះ</p>
                </div>
              </label>
              <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer hover:bg-slate-100 transition">
                <input
                  type="checkbox"
                  checked={clearOpts.students}
                  onChange={e => setClearOpts(p => ({ ...p, students: e.target.checked }))}
                  className="w-4 h-4 rounded accent-rose-600"
                />
                <div>
                  <p className="font-bold text-slate-800 text-xs sm:text-sm">វត្តមានសិស្ស (តាមថ្នាក់)</p>
                  <p className="text-[11px] text-slate-500">លុបទិន្នន័យវត្តមានសិស្សគ្រប់ថ្នាក់ថ្ងៃនេះ</p>
                </div>
              </label>
            </div>

            <p className="text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              ⚠️ ទិន្នន័យដែលបានសម្អាតសម្រាប់ថ្ងៃនេះមិនអាចស្តារវិញបានទេ!
            </p>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setShowClearModal(false)}
                className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 px-4 rounded-xl text-xs sm:text-sm transition"
              >
                បោះបង់
              </button>
              <button
                type="button"
                onClick={handleConfirmClearToday}
                className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs sm:text-sm transition shadow-sm"
              >
                យល់ព្រមសម្អាត
              </button>
            </div>
          </div>
        </div>
      )}

      {letterFor && guardianLetters.length > 0 && (
        <LettersModal
          title={`លិខិតអាណាព្យាបាលប្រចាំថ្ងៃ ${formatDisplayDate(dateISO)}`}
          letters={guardianLetters.map(l => ({
            id: l.student.id,
            name: l.student.name,
            filename: `RSR_Letter_${l.student.name}_${dateISO}`,
            sheet: (
              <GuardianLetter
                letter={l}
                cls={currentClass}
                dateISO={dateISO}
                settings={schoolSettings}
                directorName={directorInfo.name}
              />
            )
          }))}
          initialId={letterFor === 'all' ? null : letterFor}
          batchName={`RSR_Letters_${currentClass?.name || 'Class'}_${dateISO}`}
          onClose={() => setLetterFor(null)}
        />
      )}

      {leaveLetter && (
        <LettersModal
          title="ពាក្យសុំច្បាប់"
          letters={[
            {
              id: leaveLetter.id,
              name: leaveLetter.teacherName,
              filename: `RSR_Leave_${leaveLetter.teacherName}_${leaveLetter.startDate}`,
              sheet: (
                <StaffLeaveLetter
                  leave={leaveLetter}
                  teacher={
                    teachers.find(t => t.id === leaveLetter.teacherId) || (leaveLetter.teacherId === user?.id ? user : null)
                  }
                  settings={schoolSettings}
                  directorName={directorInfo.name}
                />
              )
            }
          ]}
          onClose={() => setLeaveLetter(null)}
        />
      )}

      <LocationGuideModal
        open={showLocationGuide}
        onClose={() => setShowLocationGuide(false)}
        errorCode={gpsState.errorCode}
        loading={gpsState.loading}
        onRetry={async () => {
          const res = await refreshGPS(false);
          if (res.ok) setShowLocationGuide(false);
        }}
      />
    </div>
  );
}

function KpiTile({ label, count, tone }) {
  const styles = {
    emerald: 'bg-emerald-50/80 border-emerald-200 text-emerald-800',
    amber: 'bg-amber-50/80 border-amber-200 text-amber-900',
    rose: 'bg-rose-50/80 border-rose-200 text-rose-800',
    sky: 'bg-sky-50/80 border-sky-200 text-sky-900'
  };
  return (
    <div className={`rounded-2xl border px-4 py-2.5 flex items-center justify-between ${styles[tone]}`}>
      <span className="text-xs font-bold">{label}</span>
      <span className="text-xl font-extrabold leading-none">{toKhmerNum(count)}</span>
    </div>
  );
}
