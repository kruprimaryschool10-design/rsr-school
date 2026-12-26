// Centralized School Data Store for RSR International School (RSR_System_V1.0)

import { schoolStorage, COLLECTIONS } from '../services/schoolStorage';
import { splitCollection, joinCollection } from '../services/syncCore';

// Helper to convert Arabic digits to Khmer digits
export function toKhmerNum(num) {
  if (num === undefined || num === null) return '០';
  const khmerDigits = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];
  return String(num).replace(/[0-9]/g, (d) => khmerDigits[d]);
}

// Reliable helper to check if a user is Director / Principal
export function isUserDirector(user) {
  if (!user) return true; // Standalone preview mode defaults to director
  if (user.isDirector === true) return true;
  const roleLower = String(user.role || '').toLowerCase();
  if (roleLower === 'director') return true;
  if (user.classRole === 'នាយក/នាយិកាសាលា' || user.classRole === 'នាយកសាលា') return true;
  if (user.username === 'director_rsr123' || user.username === 'rinsarorn_rsr123') return true;
  const nameLower = String(user.name || '').trim().toLowerCase();
  if (nameLower === 'រិន សារ៉ន' || nameLower === 'rin sarorn' || nameLower.includes('រិន សារ៉ន')) return true;
  return false;
}

// Helper to check if a class is assigned to a specific teacher
export function isClassAssignedToTeacher(cls, user) {
  if (!cls || !cls.teacher || cls.teacher === 'គ្មានគ្រូបង្រៀន') return false;
  if (!user) return false;
  // System Developer account is NEVER assigned teaching classes or counted as staff
  if (
    user.isDeveloper === true ||
    user.id === 't-developer' ||
    String(user.role || '').toLowerCase() === 'developer' ||
    String(user.username || '').toLowerCase() === 'dev_rsr123'
  ) {
    return false;
  }

  const teacherName = String(cls.teacher || '').trim().toLowerCase();
  const userName = String(user.name || '').trim().toLowerCase();
  const userEng = String(user.englishName || '').trim().toLowerCase();
  const userUname = String(user.username || '').trim().toLowerCase();
  const classUname = String(cls.teacherUsername || '').trim().toLowerCase();
  const classTid = String(cls.teacherId || '').trim();
  const userTid = String(user.id || '').trim();

  // Match by teacher ID
  if (classTid && userTid && classTid === userTid) return true;
  // Match by teacher username
  if (classUname && userUname && classUname === userUname) return true;
  // Match by exact name
  if (userName && teacherName === userName) return true;
  // Match if teacherName contains userName (e.g. "រិន សារ៉ន Rin Sarorn" contains "រិន សារ៉ន")
  if (userName && teacherName.includes(userName)) return true;
  // Match if teacherName contains English name (e.g. "Rin Sarorn")
  if (userEng && teacherName.includes(userEng)) return true;
  // Match if user.name contains teacherName
  if (userName && userName.includes(teacherName)) return true;

  return false;
}

// Core system & leadership accounts only — all other teachers are created manually by Director or Developer
export const INITIAL_TEACHERS = [
  {
    id: 't-developer',
    name: 'អ៊ី សុទ្ធានី',
    englishName: 'Y SoTheany',
    username: 'dev_rsr123',
    role: 'Developer',
    classRole: 'Developer • គណនីប្រព័ន្ធ',
    subject: 'ប្រព័ន្ធ & ការគ្រប់គ្រង (មិនរាប់ជាបុគ្គលិក)',
    photo: './teacher-theany.png',
    isDirector: false,
    isDeveloper: true,
    isCreator: true,
    excludeFromStaff: true,
    avatarBg: 'bg-violet-700'
  },
  {
    id: 't-director',
    name: 'រិន សារ៉ន',
    englishName: 'RIN SARORN',
    username: 'director_rsr123',
    role: 'Director',
    classRole: 'នាយកសាលា',
    subject: 'នាយកសាលា • គ្រូបន្ទុកថ្នាក់',
    photo: null,
    isDirector: true,
    avatarBg: 'bg-[#0B3673]'
  },
  {
    id: 't-theany',
    name: 'អ៊ី សុទ្ធានី',
    englishName: 'Y SoTheany',
    username: 'ysotheany_rsr123',
    role: 'Teacher',
    classRole: 'គ្រូបង្រៀន',
    subject: 'គ្រូបង្រៀន',
    photo: './teacher-theany.png',
    isDirector: false,
    isDeveloper: false,
    isCreator: true,
    canSwitchDeveloper: true,
    avatarBg: 'bg-blue-600'
  }
];

// Initial Classes / Study Programs
export const INITIAL_CLASSES = [
  {
    id: 'c-khmer',
    name: 'ថ្នាក់ភាសាខ្មែរ',
    englishName: 'Khmer Language Program',
    grades: 'ថ្នាក់ទី១ ដល់ ថ្នាក់ទី៦',
    type: 'ភាសាជាតិ'
  },
  {
    id: 'c-foreign',
    name: 'ថ្នាក់ភាសាបរទេស',
    englishName: 'Foreign Languages (English & Chinese)',
    grades: 'កម្រិតបឋម និងមធ្យម',
    type: 'ភាសាបរទេស'
  },
  {
    id: 'c-computer',
    name: 'ថ្នាក់កុំព្យូទ័រ',
    englishName: 'Computer & Coding Classes',
    grades: 'EdTech & Scratch Coding',
    type: 'បច្ចេកវិទ្យា'
  }
];

// No auto-seeded Khmer classes — created manually by Director or Developer only
export const INITIAL_KHMER_CLASSES = [];

// The old demo records were already removed on the original computer. Running that cleanup again on
// every new device could delete real shared records, so it stays off.
const LEGACY_DEMO_PURGED = true;
const LEGACY_DEMO_TEACHER_IDS = new Set(['t-vanda', 't-3', 't-4', 't-5', 't-6']);
const LEGACY_DEMO_TEACHER_USERNAMES = new Set(['svanda', 'csreymom', 'cbora', 'kpiseth', 'lsokhum']);
const LEGACY_DEMO_KHMER_CLASS_IDS = new Set(['kc-pre', 'kc-1', 'kc-2', 'kc-3', 'kc-4', 'kc-5', 'kc-6']);
const LEGACY_DEMO_FOREIGN_CLASS_IDS = new Set(['fc-eng-1', 'fc-eng-2', 'fc-eng-3', 'fc-eng-4', 'fc-chn-1', 'fc-chn-2']);
const LEGACY_DEMO_COMPUTER_CLASS_IDS = new Set(['cc-basic-1', 'cc-office-1', 'cc-scratch-1', 'cc-scratch-2', 'cc-canva-1', 'cc-web-1']);

function isLegacyDemoKhmerClass(c) {
  return Boolean(c) && LEGACY_DEMO_KHMER_CLASS_IDS.has(c.id) && (!Array.isArray(c.studentsList) || c.studentsList.length === 0);
}

function isLegacyDemoForeignClass(c) {
  if (!c) return false;
  if (c.id === 'fc-sarorn-p5') {
    const list = Array.isArray(c.studentsList) ? c.studentsList : [];
    return list.length === 0 || list.every(s => s && String(s.id || '').startsWith('st-p5-'));
  }
  return LEGACY_DEMO_FOREIGN_CLASS_IDS.has(c.id) && (!Array.isArray(c.studentsList) || c.studentsList.length === 0);
}

function isLegacyDemoComputerClass(c) {
  return Boolean(c) && LEGACY_DEMO_COMPUTER_CLASS_IDS.has(c.id) && (!Array.isArray(c.studentsList) || c.studentsList.length === 0);
}

// Get stored Khmer Language classes with automatic verification against real registered teachers
export function getStoredKhmerClasses() {
  try {
    const saved = schoolStorage.getItem('rsr_khmer_classes_list');
    const validTeachersList = getStoredTeachers();
    const purgeDone = LEGACY_DEMO_PURGED;

    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        let hasChanges = false;
        let working = parsed;
        if (!purgeDone) {
          const filtered = working.filter(c => !isLegacyDemoKhmerClass(c));
          if (filtered.length !== working.length) {
            working = filtered;
            hasChanges = true;
          }
          try {
            localStorage.setItem('rsr_clean_slate_kc_v1', 'done');
          } catch { /* ignore */ }
        }
        const sanitized = working.map(c => {
          if (!c.teacher || c.teacher === 'គ្មានគ្រូបង្រៀន') return c;
          const byId = c.teacherId && validTeachersList.find(t => t.id === c.teacherId);
          const byName = validTeachersList.find(t => c.teacher === t.name || c.teacher.includes(t.name));
          const matched = byId || byName;
          if (!matched) {
            hasChanges = true;
            return {
              ...c,
              teacher: 'គ្មានគ្រូបង្រៀន',
              teacherId: null,
              teacherUsername: null,
              currentStudents: Array.isArray(c.studentsList) ? c.studentsList.length : 0
            };
          }
          if (c.teacher !== matched.name || c.teacherId !== matched.id || c.teacherUsername !== matched.username) {
            hasChanges = true;
            return {
              ...c,
              teacher: matched.name,
              teacherId: matched.id,
              teacherUsername: matched.username
            };
          }
          return c;
        });

        if (hasChanges) {
          schoolStorage.setItem('rsr_khmer_classes_list', JSON.stringify(sanitized));
          return sanitized;
        }

        return sanitized;
      }
    }
  } catch (e) {
    console.error('Error loading Khmer classes from localStorage:', e);
  }
  return INITIAL_KHMER_CLASSES;
}

// Save stored Khmer Language classes
export function saveStoredKhmerClasses(classes) {
  try {
    schoolStorage.setItem('rsr_khmer_classes_list', JSON.stringify(classes));
    window.dispatchEvent(new Event('rsr_khmer_classes_updated'));
  } catch (e) {
    console.error('Error saving Khmer classes to localStorage:', e);
  }
}

// No auto-seeded Foreign Language classes or students — created manually by Director or Developer only
export const INITIAL_FOREIGN_CLASSES = [];

// No auto-seeded Computer & Coding classes — created manually by Director or Developer only
export const INITIAL_COMPUTER_CLASSES = [];

// Get stored Foreign Language classes with automatic verification against real registered teachers
export function getStoredForeignClasses() {
  try {
    const saved = schoolStorage.getItem('rsr_foreign_classes_list');
    const validTeachersList = getStoredTeachers();
    const purgeDone = LEGACY_DEMO_PURGED;

    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        let hasChanges = false;
        let working = parsed;

        if (!purgeDone) {
          const filtered = working.filter(c => !isLegacyDemoForeignClass(c));
          if (filtered.length !== working.length) {
            working = filtered;
            hasChanges = true;
          }
          try {
            localStorage.removeItem('rsr_sarorn_p5_seeded');
            localStorage.setItem('rsr_clean_slate_fc_v1', 'done');
          } catch { /* ignore */ }
        }

        const sanitized = working.map(c => {
          if (!c.teacher || c.teacher === 'គ្មានគ្រូបង្រៀន') return c;
          const byId = c.teacherId && validTeachersList.find(t => t.id === c.teacherId);
          const byName = validTeachersList.find(t => c.teacher === t.name || c.teacher.includes(t.name));
          const matched = byId || byName;
          if (!matched) {
            hasChanges = true;
            return {
              ...c,
              teacher: 'គ្មានគ្រូបង្រៀន',
              teacherId: null,
              teacherUsername: null,
              currentStudents: Array.isArray(c.studentsList) ? c.studentsList.length : 0
            };
          }
          if (c.teacher !== matched.name || c.teacherId !== matched.id || c.teacherUsername !== matched.username) {
            hasChanges = true;
            return {
              ...c,
              teacher: matched.name,
              teacherId: matched.id,
              teacherUsername: matched.username
            };
          }
          return c;
        });

        if (hasChanges) {
          schoolStorage.setItem('rsr_foreign_classes_list', JSON.stringify(sanitized));
          return sanitized;
        }

        return sanitized;
      }
    }
  } catch (e) {
    console.error('Error loading Foreign classes from localStorage:', e);
  }
  return INITIAL_FOREIGN_CLASSES;
}

// Save stored Foreign Language classes
export function saveStoredForeignClasses(classes) {
  try {
    schoolStorage.setItem('rsr_foreign_classes_list', JSON.stringify(classes));
    window.dispatchEvent(new Event('rsr_foreign_classes_updated'));
  } catch (e) {
    console.error('Error saving Foreign classes to localStorage:', e);
  }
}

// Get stored Computer & Coding classes with automatic verification against real registered teachers
export function getStoredComputerClasses() {
  try {
    const saved = schoolStorage.getItem('rsr_computer_classes_list');
    const validTeachersList = getStoredTeachers();
    const purgeDone = LEGACY_DEMO_PURGED;

    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        let hasChanges = false;
        let working = parsed;
        if (!purgeDone) {
          const filtered = working.filter(c => !isLegacyDemoComputerClass(c));
          if (filtered.length !== working.length) {
            working = filtered;
            hasChanges = true;
          }
          try {
            localStorage.setItem('rsr_clean_slate_cc_v1', 'done');
          } catch { /* ignore */ }
        }
        const sanitized = working.map(c => {
          if (!c.teacher || c.teacher === 'គ្មានគ្រូបង្រៀន') return c;
          const byId = c.teacherId && validTeachersList.find(t => t.id === c.teacherId);
          const byName = validTeachersList.find(t => c.teacher === t.name || c.teacher.includes(t.name));
          const matched = byId || byName;
          if (!matched) {
            hasChanges = true;
            return {
              ...c,
              teacher: 'គ្មានគ្រូបង្រៀន',
              teacherId: null,
              teacherUsername: null,
              currentStudents: Array.isArray(c.studentsList) ? c.studentsList.length : 0
            };
          }
          if (c.teacher !== matched.name || c.teacherId !== matched.id || c.teacherUsername !== matched.username) {
            hasChanges = true;
            return {
              ...c,
              teacher: matched.name,
              teacherId: matched.id,
              teacherUsername: matched.username
            };
          }
          return c;
        });

        if (hasChanges) {
          schoolStorage.setItem('rsr_computer_classes_list', JSON.stringify(sanitized));
          return sanitized;
        }

        return sanitized;
      }
    }
  } catch (e) {
    console.error('Error loading Computer classes from localStorage:', e);
  }
  return INITIAL_COMPUTER_CLASSES;
}

// Save stored Computer & Coding classes
export function saveStoredComputerClasses(classes) {
  try {
    schoolStorage.setItem('rsr_computer_classes_list', JSON.stringify(classes));
    window.dispatchEvent(new Event('rsr_computer_classes_updated'));
  } catch (e) {
    console.error('Error saving Computer classes to localStorage:', e);
  }
}

// Helper to get ALL classes across curriculums (Khmer, Foreign Languages, Computer)
export function getAllClasses() {
  const khmer = getStoredKhmerClasses();
  const foreign = getStoredForeignClasses();
  const computer = getStoredComputerClasses();
  return [...khmer, ...foreign, ...computer];
}

// Initial Students: defaults to empty so user enters real data themselves
export const INITIAL_STUDENTS = [];

// Passwords live only in Supabase Auth, so any password in an old record or backup is dropped here.
function cleanTeacher(t) {
  if (!t) return t;
  const { password: _password, ...rest } = t;
  if (rest.photo === '/teacher-theany.png') rest.photo = './teacher-theany.png';
  return rest;
}

// Get stored teachers from localStorage (or fallback)
export function getStoredTeachers() {
  try {
    const saved = schoolStorage.getItem('rsr_teachers_list');
    if (saved) {
      let parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        let hasChanges = false;

        // Capture any previously saved photo/data for both រិន សារ៉ន (Director) and អ៊ី សុទ្ធានី (Teacher & System Creator)
        const oldDevEntry = parsed.find(t =>
          t && (t.id === 't-developer' || t.username === 'dev_rsr123' || t.isDeveloper || t.role === 'Developer')
        );
        const oldTheanyEntry = parsed.find(t =>
          t && !t.isDeveloper && t.id !== 't-developer' && t.username !== 'dev_rsr123' &&
          (t.id === 't-theany' || t.username === 'ysotheany_rsr123' || String(t.name || '').includes('អ៊ី សុទ្ធានី') || String(t.name || '').toLowerCase().includes('sotheany'))
        );
        const oldSarornTeacherEntry = parsed.find(t =>
          t && t.id !== 't-director' && (t.username === 'rinsarorn_rsr123' || String(t.name || '').includes('រិន សារ៉ន') || String(t.name || '').toLowerCase().includes('rin sarorn'))
        );
        const oldDirectorEntry = parsed.find(t =>
          t && (t.id === 't-director' || t.username === 'director_rsr123' || t.isDirector)
        );

        const isOldDirectorActuallyTheany = oldDirectorEntry && (
          String(oldDirectorEntry.name || '').includes('អ៊ី សុទ្ធានី') ||
          String(oldDirectorEntry.englishName || '').toLowerCase().includes('sotheany')
        );

        const preservedTheanyPhoto =
          (oldTheanyEntry && !isOldDirectorActuallyTheany ? oldTheanyEntry.photo : null) ||
          (oldTheanyEntry?.photo) ||
          (isOldDirectorActuallyTheany ? oldDirectorEntry.photo : null) ||
          './teacher-theany.png';

        const preservedSarornPhoto =
          (oldSarornTeacherEntry?.photo) ||
          (!isOldDirectorActuallyTheany ? oldDirectorEntry?.photo : null) ||
          null;

        const preservedDevPhoto = oldDevEntry?.photo || preservedTheanyPhoto || './teacher-theany.png';

        // One-time cleanup: remove legacy demo teachers (svanda, csreymom, cbora, kpiseth, lsokhum)
        const demoTeacherPurgeDone = LEGACY_DEMO_PURGED;

        // Remove duplicate or swapped records for Developer, Rin Sarorn, and Y SoTheany before inserting canonical ones
        const others = parsed.filter(t => {
          if (!t) return false;
          if (!demoTeacherPurgeDone) {
            if (LEGACY_DEMO_TEACHER_IDS.has(t.id)) return false;
            if (LEGACY_DEMO_TEACHER_USERNAMES.has(String(t.username || '').trim().toLowerCase())) return false;
          }
          if (t.id === 't-developer' || t.username === 'dev_rsr123' || t.isDeveloper || t.role === 'Developer') return false;
          if (t.id === 't-director' || t.username === 'director_rsr123' || t.isDirector) return false;
          if (t.id === 't-theany' || t.username === 'ysotheany_rsr123') return false;
          if (t.username === 'rinsarorn_rsr123') return false;
          const nm = String(t.name || '').toLowerCase();
          if (nm.includes('រិន សារ៉ន') || nm.includes('rin sarorn')) return false;
          if (nm.includes('អ៊ី សុទ្ធានី') || nm.includes('sotheany')) return false;
          return true;
        });
        if (!demoTeacherPurgeDone) {
          try {
            localStorage.setItem('rsr_clean_slate_teachers_v1', 'done');
          } catch { /* ignore */ }
        }

        const rawDevUname = String(oldDevEntry?.username || '').trim().toLowerCase();
        const safeDevUsername =
          rawDevUname &&
          rawDevUname !== 'ysotheany_rsr123' &&
          rawDevUname !== 'director_rsr123' &&
          rawDevUname !== 'rinsarorn_rsr123'
            ? oldDevEntry.username.trim()
            : 'dev_rsr123';

        // Canonical System Account: Developer (NOT counted as staff, NOT assigned classes)
        const developerRecord = {
          ...(oldDevEntry || {}),
          id: 't-developer',
          name: oldDevEntry?.name || 'អ៊ី សុទ្ធានី',
          englishName: oldDevEntry?.englishName || 'Y SoTheany',
          username: safeDevUsername,
          role: 'Developer',
          classRole: 'Developer • គណនីប្រព័ន្ធ',
          subject: 'ប្រព័ន្ធ & ការគ្រប់គ្រង (មិនរាប់ជាបុគ្គលិក)',
          photo: preservedDevPhoto,
          isDirector: false,
          isDeveloper: true,
          isCreator: true,
          excludeFromStaff: true,
          avatarBg: 'bg-violet-700'
        };

        // Canonical Director: រិន សារ៉ន (Director who teaches, views & approves — no system edits)
        const directorRecord = {
          ...(oldDirectorEntry && !isOldDirectorActuallyTheany ? oldDirectorEntry : {}),
          id: 't-director',
          name: (!isOldDirectorActuallyTheany && oldDirectorEntry?.name) || 'រិន សារ៉ន',
          englishName: (!isOldDirectorActuallyTheany && oldDirectorEntry?.englishName) || 'RIN SARORN',
          username: (!isOldDirectorActuallyTheany && oldDirectorEntry?.username) || 'director_rsr123',
          role: 'Director',
          classRole: 'នាយកសាលា',
          subject: 'នាយកសាលា • គ្រូបន្ទុកថ្នាក់',
          photo: preservedSarornPhoto,
          isDirector: true,
          isDeveloper: false,
          avatarBg: 'bg-[#0B3673]'
        };

        // Canonical Teacher & System Creator: អ៊ី សុទ្ធានី (single login; equal teacher + 1-click switch to Developer mode)
        const theanyRecord = {
          ...(oldTheanyEntry && !isOldDirectorActuallyTheany ? oldTheanyEntry : {}),
          id: 't-theany',
          name: (oldTheanyEntry && !isOldDirectorActuallyTheany && oldTheanyEntry.name) || 'អ៊ី សុទ្ធានី',
          englishName: (oldTheanyEntry && !isOldDirectorActuallyTheany && oldTheanyEntry.englishName) || 'Y SoTheany',
          username: (oldTheanyEntry && !isOldDirectorActuallyTheany && oldTheanyEntry.username) || 'ysotheany_rsr123',
          role: 'Teacher',
          classRole: 'គ្រូបង្រៀន',
          subject: 'គ្រូបង្រៀន',
          photo: preservedTheanyPhoto,
          isDirector: false,
          isDeveloper: false,
          isCreator: true,
          canSwitchDeveloper: true,
          avatarBg: 'bg-blue-600'
        };

        const cleaned = [developerRecord, directorRecord, theanyRecord, ...others].map(cleanTeacher);

        if (JSON.stringify(cleaned) !== JSON.stringify(parsed)) {
          hasChanges = true;
        }
        if (hasChanges) {
          try {
            schoolStorage.setItem('rsr_teachers_list', JSON.stringify(cleaned));
          } catch (writeErr) {
            console.warn('Could not persist migrated teachers list:', writeErr);
          }
        }
        return cleaned;
      }
    }
  } catch (e) {
    console.error('Error loading teachers from localStorage:', e);
  }
  return INITIAL_TEACHERS;
}

// Save stored teachers to localStorage and dispatch update event
export function saveStoredTeachers(teachers) {
  try {
    schoolStorage.setItem('rsr_teachers_list', JSON.stringify(teachers.map(cleanTeacher)));
    // Dispatch custom event for real-time reactivity in other components
    window.dispatchEvent(new Event('rsr_teachers_updated'));
  } catch (e) {
    console.error('Error saving teachers to localStorage:', e);
  }
}

// Get stored students
export function getStoredStudents() {
  try {
    const saved = localStorage.getItem('rsr_students_list');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        // Filter out legacy dummy students if any were cached previously
        const cleaned = parsed.filter(s => s && !['s-1', 's-2', 's-3', 's-4', 's-5'].includes(s.id));
        if (cleaned.length !== parsed.length) {
          localStorage.setItem('rsr_students_list', JSON.stringify(cleaned));
        }
        return cleaned;
      }
    }
  } catch (e) {
    console.error('Error loading students from localStorage:', e);
  }
  return INITIAL_STUDENTS;
}

// Save stored students
export function saveStoredStudents(students) {
  try {
    localStorage.setItem('rsr_students_list', JSON.stringify(students));
    window.dispatchEvent(new Event('rsr_students_updated'));
  } catch (e) {
    console.error('Error saving students to localStorage:', e);
  }
}

// Get stored classes
export function getStoredClasses() {
  try {
    const saved = localStorage.getItem('rsr_classes_list');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {
    console.error('Error loading classes from localStorage:', e);
  }
  return INITIAL_CLASSES;
}

// ============================================================================
// UNIFIED CLASS CRUD HELPERS (Single source of truth across Khmer/Foreign/Computer)
// ============================================================================

export function getClassCurriculum(cls) {
  if (!cls || !cls.id) return 'khmer';
  if (String(cls.id).startsWith('fc-')) return 'foreign';
  if (String(cls.id).startsWith('cc-')) return 'computer';
  return 'khmer';
}

export function getCurriculumLabel(curriculum) {
  if (curriculum === 'foreign') return 'ភាសាបរទេស';
  if (curriculum === 'computer') return 'កុំព្យូទ័រ';
  return 'ភាសាខ្មែរ';
}

export function getClassesByCurriculum(curriculum) {
  if (curriculum === 'foreign') return getStoredForeignClasses();
  if (curriculum === 'computer') return getStoredComputerClasses();
  return getStoredKhmerClasses();
}

export function saveClassesByCurriculum(curriculum, classes) {
  if (curriculum === 'foreign') saveStoredForeignClasses(classes);
  else if (curriculum === 'computer') saveStoredComputerClasses(classes);
  else saveStoredKhmerClasses(classes);
  window.dispatchEvent(new Event('rsr_all_classes_updated'));
}

export function updateClassRecord(updatedClass) {
  const curriculum = getClassCurriculum(updatedClass);
  const list = getClassesByCurriculum(curriculum);
  const next = list.map(c => (c.id === updatedClass.id ? updatedClass : c));
  saveClassesByCurriculum(curriculum, next);
  return next;
}

export function addClassRecord(newClass, curriculum = 'khmer') {
  const prefix = curriculum === 'foreign' ? 'fc-' : curriculum === 'computer' ? 'cc-' : 'kc-';
  const id = newClass.id && String(newClass.id).startsWith(prefix) ? newClass.id : `${prefix}${Date.now()}`;
  const record = {
    ...newClass,
    id,
    currentStudents: Array.isArray(newClass.studentsList) ? newClass.studentsList.length : 0,
    studentsList: Array.isArray(newClass.studentsList) ? newClass.studentsList : [],
    status: newClass.status || 'active'
  };
  const list = getClassesByCurriculum(curriculum);
  saveClassesByCurriculum(curriculum, [...list, record]);
  return record;
}

export function deleteClassRecord(cls) {
  const targetId = typeof cls === 'string' ? cls : cls?.id;
  if (!targetId) return [];

  const curriculum = getClassCurriculum(typeof cls === 'object' ? cls : { id: targetId });
  const list = getClassesByCurriculum(curriculum);
  const next = list.filter(c => c.id !== targetId);

  if (next.length !== list.length) {
    saveClassesByCurriculum(curriculum, next);
    return next;
  }

  // Fallback: remove from whichever curriculum store actually holds this ID
  ['khmer', 'foreign', 'computer'].forEach(curr => {
    const curList = getClassesByCurriculum(curr);
    const filtered = curList.filter(c => c.id !== targetId);
    if (filtered.length !== curList.length) {
      saveClassesByCurriculum(curr, filtered);
    }
  });
  window.dispatchEvent(new Event('rsr_all_classes_updated'));
  return next;
}

export function restoreDefaultClasses(curriculum = 'all') {
  if (curriculum === 'all' || curriculum === 'khmer') {
    saveStoredKhmerClasses(INITIAL_KHMER_CLASSES);
  }
  if (curriculum === 'all' || curriculum === 'foreign') {
    saveStoredForeignClasses(INITIAL_FOREIGN_CLASSES);
  }
  if (curriculum === 'all' || curriculum === 'computer') {
    saveStoredComputerClasses(INITIAL_COMPUTER_CLASSES);
  }
  window.dispatchEvent(new Event('rsr_all_classes_updated'));
}

export function isUserDeveloper(user) {
  if (!user) return false;
  return Boolean(
    user.isDeveloper === true ||
    user.excludeFromStaff === true ||
    user.role === 'Developer' ||
    user.role === 'developer' ||
    user.id === 't-developer' ||
    String(user.username || '').toLowerCase() === 'dev_rsr123'
  );
}

// Staff members only (excludes system Developer account from headcount, attendance, logs, etc.)
export function isStaffMember(teacher) {
  return Boolean(teacher) && !isUserDeveloper(teacher);
}

export function getStaffTeachers(list) {
  const src = Array.isArray(list) ? list : getStoredTeachers();
  return src.filter(isStaffMember);
}

// Official School Operating Hours (Monday – Friday / ចន្ទ – សុក្រ)
export const SCHOOL_CLASS_SLOTS = [
  { id: 'slot-0730-1030', label: '7:30-10:30', display: '07:30 – 10:30 AM', start: '07:30', end: '10:30', shift: 'morning' },
  { id: 'slot-1300-1500', label: '1:00-3:00', display: '01:00 – 03:00 PM', start: '13:00', end: '15:00', shift: 'afternoon' },
  { id: 'slot-1500-1700', label: '3:00-5:00', display: '03:00 – 05:00 PM', start: '15:00', end: '17:00', shift: 'afternoon' },
  { id: 'slot-1700-1800', label: '5:00-6:00', display: '05:00 – 06:00 PM', start: '17:00', end: '18:00', shift: 'afternoon' },
  { id: 'slot-1800-1900', label: '6:00-7:00', display: '06:00 – 07:00 PM', start: '18:00', end: '19:00', shift: 'afternoon' }
];

// Teacher Teaching Shift Assignment: 'morning' | 'afternoon' | 'full'
export const TEACHER_SHIFT_TYPES = [
  { id: 'full', label: 'វេនពេញម៉ោង', short: 'ពេញម៉ោង', hours: '07:30-19:00' },
  { id: 'morning', label: 'វេនព្រឹក', short: 'ព្រឹក', hours: '07:30-10:30' },
  { id: 'afternoon', label: 'វេនរសៀល-ល្ងាច', short: 'រសៀល', hours: '13:00-19:00' }
];

export function getTeacherShiftType(teacher) {
  const raw = String(teacher?.shiftType || 'full').toLowerCase();
  if (raw === 'morning' || raw === 'afternoon' || raw === 'full') return raw;
  return 'full';
}

export function getTeacherShiftLabel(teacher) {
  const id = getTeacherShiftType(teacher);
  return TEACHER_SHIFT_TYPES.find(s => s.id === id)?.label || 'វេនពេញម៉ោង';
}

export function isTeacherAssignedToShift(teacher, shiftId) {
  const st = getTeacherShiftType(teacher);
  if (st === 'full') return shiftId === 'morning' || shiftId === 'afternoon';
  return st === shiftId;
}

export function getDirectorInfo(teachersList) {
  const list = Array.isArray(teachersList) ? teachersList : getStoredTeachers();
  return (
    list.find(t => t.isDirector === true && !t.isDeveloper) ||
    list.find(t => t.username === 'director_rsr123') || {
      id: 't-director',
      name: 'រិន សារ៉ន',
      englishName: 'RIN SARORN',
      username: 'director_rsr123',
      role: 'Director',
      classRole: 'នាយកសាលា'
    }
  );
}

export function isStaffCashier(teacher) {
  if (!teacher || isUserDeveloper(teacher)) return false;
  const hay = `${teacher.classRole || ''} ${teacher.role || ''} ${teacher.position || ''}`.toLowerCase();
  return /គណនេយ្យ|បេឡា|គណនីសាលា|cashier|accountant/.test(hay);
}

/** Strictly returns the single staff member assigned as School Accountant / Cashier (never falls back to homeroom teacher). */
export function getCashierInfo(teachersList) {
  const list = Array.isArray(teachersList) ? teachersList : getStoredTeachers();
  const match = list.find(isStaffCashier) || null;
  return match
    ? { id: match.id, name: match.name || '', englishName: match.englishName || '', teacher: match }
    : { id: null, name: '', englishName: '', teacher: null };
}

// ============================================================================
// DAILY ATTENDANCE STORE (Connects Teachers <-> Director in real time)
// Structure: { [YYYY-MM-DD]: { [classId]: { records: { [studentId]: status }, markedBy, updatedAt } } }
// status: 'present' | 'absent' | 'permission' | 'late'
// ============================================================================

export function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDisplayDate(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export function getStoredAttendance() {
  try {
    const saved = schoolStorage.getItem('rsr_attendance_records');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch (e) {
    console.error('Error loading attendance from localStorage:', e);
  }
  return {};
}

export function saveClassAttendance(dateISO, classId, recordsMap, markedBy) {
  try {
    const all = getStoredAttendance();
    if (!all[dateISO]) all[dateISO] = {};
    all[dateISO][classId] = {
      records: recordsMap,
      markedBy: markedBy || '',
      updatedAt: new Date().toISOString()
    };
    schoolStorage.setItem('rsr_attendance_records', JSON.stringify(all));
    window.dispatchEvent(new Event('rsr_attendance_updated'));
  } catch (e) {
    console.error('Error saving attendance to localStorage:', e);
  }
}

export function getAttendanceSummaryForClasses(classesList, dateISO) {
  const all = getStoredAttendance();
  const dayData = all[dateISO] || {};
  let totalStudents = 0;
  let present = 0;
  let absent = 0;
  let permission = 0;
  let late = 0;
  let markedClasses = 0;
  const absentStudents = [];

  (classesList || []).forEach(cls => {
    const students = Array.isArray(cls.studentsList) ? cls.studentsList : [];
    totalStudents += students.length;
    // Prefer Morning key (`cls.id`), then Noon (`__noon`), then Afternoon (`__pm`)
    const candidates = [
      { key: cls.id, shiftLabel: 'វេនព្រឹក' },
      { key: `${cls.id}__noon`, shiftLabel: 'វេនថ្ងៃត្រង់' },
      { key: `${cls.id}__pm`, shiftLabel: 'វេនរសៀល' }
    ];
    const picked = candidates.find(c => dayData[c.key]?.records && Object.keys(dayData[c.key].records).length > 0);
    const entry = picked ? dayData[picked.key] : null;
    if (entry && entry.records && students.length > 0) {
      const recKeys = Object.keys(entry.records);
      if (recKeys.length > 0) markedClasses += 1;
      students.forEach(st => {
        const status = entry.records[st.id];
        if (status === 'present') present += 1;
        else if (status === 'late') {
          late += 1;
          present += 1; // late counts as present for rate
        } else if (status === 'permission') {
          permission += 1;
          absentStudents.push({ ...st, className: cls.name, classId: cls.id, status, shiftLabel: picked.shiftLabel });
        } else if (status === 'absent') {
          absent += 1;
          absentStudents.push({ ...st, className: cls.name, classId: cls.id, status, shiftLabel: picked.shiftLabel });
        }
      });
    }
  });

  const recorded = present + absent + permission;
  const rate = recorded > 0 ? Math.round((present / recorded) * 100) : null;
  return {
    totalStudents,
    present,
    absent,
    permission,
    late,
    recorded,
    rate,
    markedClasses,
    totalClassesWithStudents: (classesList || []).filter(c => (c.studentsList?.length || 0) > 0).length,
    absentStudents
  };
}

// ============================================================================
// SCHOOL SETTINGS STORE
// ============================================================================

export const DEFAULT_SHIFT_SCHEDULES = {
  morning: { start: '07:30', graceMins: 0, end: '10:30' },
  afternoon: { start: '13:00', graceMins: 0, end: '19:00' }
};

export const DEFAULT_SCHOOL_SETTINGS = {
  schoolNameKh: 'សាលាចំណេះទូទៅ អ.អេស.អ',
  schoolNameEn: 'R.S.R GENERAL EDUCATION SCHOOL',
  schoolCode: 'RSR-TBK-01',
  academicYear: '២០២៦-២០២៧',
  location: 'ភូមិត្រពាំងធំ ឃុំស្រឡប់ ស្រុកត្បូងឃ្មុំ ខេត្តត្បូងឃ្មុំ',
  phone: '',
  defaultPrintBlankRows: 10,
  schoolLat: 11.864255,
  schoolLng: 105.739841,
  geofenceRadius: 200,
  enforceGeofence: true,
  geofencePolicyStrict: true,
  locationConfigured: true,
  shiftPolicyV3: true,
  shiftSchedules: DEFAULT_SHIFT_SCHEDULES
};

export function normalizeShiftSchedules(raw) {
  return {
    morning: {
      start: raw?.morning?.start || DEFAULT_SHIFT_SCHEDULES.morning.start,
      end: raw?.morning?.end || DEFAULT_SHIFT_SCHEDULES.morning.end,
      graceMins: Math.max(0, Number(raw?.morning?.graceMins ?? 0) || 0)
    },
    afternoon: {
      start: raw?.afternoon?.start || DEFAULT_SHIFT_SCHEDULES.afternoon.start,
      end: raw?.afternoon?.end || DEFAULT_SHIFT_SCHEDULES.afternoon.end,
      graceMins: Math.max(0, Number(raw?.afternoon?.graceMins ?? 0) || 0)
    }
  };
}

export function getSchoolSettings() {
  try {
    const saved = schoolStorage.getItem('rsr_school_settings');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') {
        const merged = {
          ...DEFAULT_SCHOOL_SETTINGS,
          ...parsed,
          shiftSchedules: parsed.shiftPolicyV3
            ? normalizeShiftSchedules(parsed.shiftSchedules)
            : DEFAULT_SHIFT_SCHEDULES,
          shiftPolicyV3: true
        };
        // Upgrade legacy placeholder Suong coordinates to the official school location (Wat Khnar)
        if (!parsed.locationConfigured || (Number(parsed.schoolLat) === 11.9165 && Number(parsed.schoolLng) === 105.6476)) {
          merged.schoolLat = 11.864255;
          merged.schoolLng = 105.739841;
          merged.geofenceRadius = 200;
          merged.locationConfigured = true;
        }
        // Upgrade legacy pre-policy records to strict geofence enforcement once
        if (!parsed.geofencePolicyStrict) {
          merged.enforceGeofence = true;
          merged.geofencePolicyStrict = true;
        }
        return merged;
      }
    }
  } catch (e) {
    console.error('Error loading school settings:', e);
  }
  return DEFAULT_SCHOOL_SETTINGS;
}

export function saveSchoolSettings(settings) {
  try {
    const merged = { ...DEFAULT_SCHOOL_SETTINGS, ...settings };
    schoolStorage.setItem('rsr_school_settings', JSON.stringify(merged));
    window.dispatchEvent(new Event('rsr_settings_updated'));
    return merged;
  } catch (e) {
    console.error('Error saving school settings:', e);
    return settings;
  }
}

// ============================================================================
// BACKUP & RESTORE (JSON Export / Import)
// ============================================================================

export function exportAllSchoolData() {
  const payload = {
    version: '8.0',
    exportedAt: new Date().toISOString(),
    settings: getSchoolSettings(),
    teachers: getStoredTeachers(),
    khmerClasses: getStoredKhmerClasses(),
    foreignClasses: getStoredForeignClasses(),
    computerClasses: getStoredComputerClasses(),
    attendance: getStoredAttendance(),
    teacherAttendance: getStoredTeacherAttendance(),
    staffCheckIns: getStoredStaffCheckIns(),
    announcements: getStoredAnnouncements(),
    grades: getStoredGrades(),
    termResults: getStoredTermResults(),
    timetables: getStoredTimetables(),
    tuition: getStoredTuition(),
    agreements: getStoredAgreements(),
    plans: getStoredPlans(),
    homework: getStoredHomework(),
    teachingLogs: getStoredTeachingLogs(),
    leaveRequests: getStoredLeaveRequests(),
    library: getStoredLibrary(),
    exams: getStoredExams(),
    calendar: getStoredCalendarEvents(),
    messages: getStoredMessages(),
    seating: getStoredSeating()
  };
  return JSON.stringify(payload, null, 2);
}

/** Adds the records of a backup. A record in the backup replaces the same record here; nothing is deleted. */
export function importAllSchoolData(jsonText) {
  const payload = JSON.parse(jsonText);
  if (!payload || typeof payload !== 'object' || !Object.keys(COLLECTIONS).some(name => payload[name])) {
    throw new Error('ទម្រង់ឯកសារ Backup មិនត្រឹមត្រូវទេ');
  }
  const changed = [];
  Object.entries(COLLECTIONS).forEach(([name, def]) => {
    const incoming = payload[name] ? splitCollection(name, JSON.stringify(payload[name])) : null;
    if (!incoming || incoming.size === 0) return;
    const items = splitCollection(name, schoolStorage.getItem(def.key)) || new Map();
    incoming.forEach((value, id) => items.set(id, name === 'teachers' ? cleanTeacher(value) : value));
    schoolStorage.setItem(def.key, joinCollection(name, items));
    changed.push(def.event);
  });
  changed.forEach(ev => window.dispatchEvent(new Event(ev)));
  window.dispatchEvent(new Event('rsr_all_classes_updated'));
  return true;
}

/** Data saved by the old version of this website, which kept everything in localStorage. */
export function hasOldBrowserData() {
  return ['rsr_khmer_classes_list', 'rsr_foreign_classes_list', 'rsr_computer_classes_list', 'rsr_teachers_list'].some(
    key => (localStorage.getItem(key) || '[]') !== '[]'
  );
}

export function importOldBrowserData() {
  const payload = {};
  Object.entries(COLLECTIONS).forEach(([name, def]) => {
    try {
      const value = JSON.parse(localStorage.getItem(def.key));
      if (value) payload[name] = value;
    } catch { /* skip an unreadable record */ }
  });
  return importAllSchoolData(JSON.stringify(payload));
}

// ============================================================================
// STUDENT TRANSFER HELPER (Move student between classes safely)
// ============================================================================

export function transferStudentBetweenClasses(studentId, fromClassId, toClassId) {
  if (!studentId || !fromClassId || !toClassId || fromClassId === toClassId) return false;
  const all = getAllClasses();
  const fromCls = all.find(c => c.id === fromClassId);
  const toCls = all.find(c => c.id === toClassId);
  if (!fromCls || !toCls) return false;
  const student = (fromCls.studentsList || []).find(s => s.id === studentId);
  if (!student) return false;

  const nextFromList = (fromCls.studentsList || []).filter(s => s.id !== studentId);
  const nextToList = [...(toCls.studentsList || []), student];

  updateClassRecord({ ...fromCls, studentsList: nextFromList, currentStudents: nextFromList.length });
  updateClassRecord({ ...toCls, studentsList: nextToList, currentStudents: nextToList.length });
  return true;
}

// ============================================================================
// ATTENDANCE NOTES & MONTHLY REPORT AGGREGATOR
// ============================================================================

export function saveClassAttendanceWithNotes(dateISO, classId, recordsMap, notesMap, markedBy, timesMap = null) {
  try {
    const all = getStoredAttendance();
    if (!all[dateISO]) all[dateISO] = {};
    const prevEntry = all[dateISO][classId];
    const prevApproval = prevEntry?.approval;
    all[dateISO][classId] = {
      records: recordsMap || {},
      notes: notesMap || {},
      times: timesMap !== null ? timesMap : (prevEntry?.times || {}),
      markedBy: markedBy || '',
      updatedAt: new Date().toISOString(),
      // Preserve approved status only if unchanged; reset rejected submissions back to pending
      approval:
        prevApproval?.status === 'rejected'
          ? { status: 'pending', by: '', at: '', note: '' }
          : prevApproval || { status: 'pending', by: '', at: '', note: '' }
    };
    schoolStorage.setItem('rsr_attendance_records', JSON.stringify(all));
    window.dispatchEvent(new Event('rsr_attendance_updated'));
  } catch (e) {
    console.error('Error saving attendance with notes:', e);
  }
}

export function setClassAttendanceApproval(dateISO, classId, status, approvedBy, note = '') {
  try {
    const all = getStoredAttendance();
    if (!all[dateISO]?.[classId]) return false;
    all[dateISO][classId] = {
      ...all[dateISO][classId],
      approval: {
        status, // 'approved' | 'rejected' | 'pending'
        by: approvedBy || '',
        at: new Date().toISOString(),
        note: String(note || '').trim()
      }
    };
    schoolStorage.setItem('rsr_attendance_records', JSON.stringify(all));
    window.dispatchEvent(new Event('rsr_attendance_updated'));
    return true;
  } catch (e) {
    console.error('Error updating attendance approval:', e);
    return false;
  }
}

function resolveClassDayAttendance(dayBucket, classId, shiftKey = 'auto') {
  if (!dayBucket || !classId) return null;
  const suffixMap = {
    morning: [''],
    noon: ['__noon'],
    afternoon: ['__pm'],
    auto: ['', '__noon', '__pm']
  };
  const suffixes = suffixMap[shiftKey] || suffixMap.auto;
  const matched = suffixes
    .map(sfx => dayBucket[`${classId}${sfx}`])
    .filter(rec => rec?.records && Object.keys(rec.records).length > 0);
  if (matched.length === 0) return null;
  if (matched.length === 1) return matched[0];
  // Merge across shifts (later shift fills missing students; keep non-present priority if conflict)
  const priority = { absent: 4, permission: 3, late: 2, present: 1 };
  const mergedRecords = {};
  const mergedNotes = {};
  matched.forEach(entry => {
    Object.entries(entry.records || {}).forEach(([sid, st]) => {
      if (!mergedRecords[sid] || (priority[st] || 0) > (priority[mergedRecords[sid]] || 0)) {
        mergedRecords[sid] = st;
      }
    });
    Object.entries(entry.notes || {}).forEach(([sid, note]) => {
      if (note && String(note).trim()) {
        mergedNotes[sid] = mergedNotes[sid] ? `${mergedNotes[sid]}; ${note}` : String(note).trim();
      }
    });
  });
  return { records: mergedRecords, notes: mergedNotes };
}

export function getWeeklyAttendanceSheet(cls, anchorDateISO, shiftKey = 'auto') {
  const baseStr = anchorDateISO && /^\d{4}-\d{2}-\d{2}$/.test(anchorDateISO) ? anchorDateISO : getTodayISO();
  const base = new Date(`${baseStr}T00:00:00`);
  // Convert JS day (0=Sun..6=Sat) to Monday offset (Mon=0..Fri=4, Sat->same Mon, Sun->previous Mon)
  const jsDay = base.getDay();
  const diffToMonday = jsDay === 0 ? -6 : 1 - jsDay;
  const monday = new Date(base);
  monday.setDate(base.getDate() + diffToMonday);

  const dayLabels = ['M', 'T', 'W', 'Th', 'F'];
  const all = getStoredAttendance();

  const days = dayLabels.map((short, idx) => {
    const dt = new Date(monday);
    dt.setDate(monday.getDate() + idx);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    const iso = `${y}-${m}-${d}`;
    const entry = cls ? resolveClassDayAttendance(all[iso], cls.id, shiftKey) : null;
    return {
      short,
      iso,
      dayNum: dt.getDate(),
      monthIdx: dt.getMonth(),
      year: y,
      hasData: Boolean(entry),
      records: entry?.records || {},
      notes: entry?.notes || {}
    };
  });

  const first = days[0];
  const last = days[4];
  const rangeLabel = first.monthIdx === last.monthIdx
    ? `${toKhmerNum(first.dayNum)}–${toKhmerNum(last.dayNum)} ខែ${KHMER_MONTHS[last.monthIdx]} ${toKhmerNum(last.year)}`
    : `${toKhmerNum(first.dayNum)} ${KHMER_MONTHS[first.monthIdx]} – ${toKhmerNum(last.dayNum)} ${KHMER_MONTHS[last.monthIdx]} ${toKhmerNum(last.year)}`;

  const stats = { recordedDays: days.filter(d => d.hasData).length, present: 0, permission: 0, absent: 0, late: 0 };
  const byStudent = {};
  const students = Array.isArray(cls?.studentsList) ? cls.studentsList : [];

  students.forEach(st => {
    const cells = {};
    const noteParts = [];
    let perm = 0;
    let abs = 0;
    let lt = 0;
    days.forEach(day => {
      const status = day.records[st.id] || '';
      cells[day.iso] = status;
      if (status === 'present') stats.present++;
      else if (status === 'permission') { stats.permission++; perm++; }
      else if (status === 'absent') { stats.absent++; abs++; }
      else if (status === 'late') { stats.late++; lt++; }
      const n = day.notes[st.id];
      if (n && String(n).trim() && !noteParts.includes(String(n).trim())) {
        noteParts.push(String(n).trim());
      }
    });
    const autoParts = [];
    if (abs > 0) autoParts.push(`អត់ ${toKhmerNum(abs)}`);
    if (perm > 0) autoParts.push(`ច្បាប់ ${toKhmerNum(perm)}`);
    if (lt > 0) autoParts.push(`យឺត ${toKhmerNum(lt)}`);
    if (noteParts.length > 0) autoParts.push(noteParts.join(', '));
    byStudent[st.id] = {
      cells,
      summaryNote: autoParts.join(' • ')
    };
  });

  return {
    mondayISO: first.iso,
    fridayISO: last.iso,
    monthLabel: KHMER_MONTHS[last.monthIdx],
    year: last.year,
    rangeLabel,
    days,
    stats,
    byStudent
  };
}

export function getMonthlyAttendanceReport(cls, yearMonth, shiftKey = 'auto') {
  // yearMonth format: 'YYYY-MM'
  const students = Array.isArray(cls?.studentsList) ? cls.studentsList : [];
  if (!cls || !yearMonth) return { dates: [], rows: [] };
  const all = getStoredAttendance();
  const resolvedByDate = {};
  const dates = Object.keys(all)
    .filter(d => {
      if (!d.startsWith(yearMonth)) return false;
      const entry = resolveClassDayAttendance(all[d], cls.id, shiftKey);
      if (entry) {
        resolvedByDate[d] = entry;
        return true;
      }
      return false;
    })
    .sort();

  const rows = students.map((st, idx) => {
    let present = 0;
    let absent = 0;
    let permission = 0;
    let late = 0;
    const byDate = {};
    dates.forEach(d => {
      const status = resolvedByDate[d]?.records?.[st.id] || '';
      byDate[d] = status;
      if (status === 'present') present++;
      else if (status === 'absent') absent++;
      else if (status === 'permission') permission++;
      else if (status === 'late') {
        late++;
        present++;
      }
    });
    const recorded = present + absent + permission;
    const rate = recorded > 0 ? Math.round((present / recorded) * 100) : null;
    return { no: idx + 1, student: st, present, absent, permission, late, recorded, rate, byDate };
  });

  return { dates, rows };
}

function parseHHMMToMinutes(hhmm) {
  if (!hhmm || !String(hhmm).includes(':')) return null;
  const [h, m] = String(hhmm).split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
  return h * 60 + m;
}

function resolveStaffDayStatus(teacher, dateISO, checkInsAll, teacherAttAll, approvedLeaves, shiftKey = 'auto') {
  const suffixes = shiftKey === 'morning' ? [''] : shiftKey === 'noon' ? ['__noon'] : shiftKey === 'afternoon' ? ['__pm'] : ['', '__noon', '__pm'];
  const dayCheckIns = checkInsAll[dateISO] || {};
  const priority = { absent: 4, permission: 3, late: 2, present: 1 };
  const candidateBaseKeys = [teacher.id, teacher.username].filter(Boolean);

  let bestStatus = '';
  let checkInTime = '';
  let checkOutTime = '';
  let workedMinutes = 0;
  let hasWorked = false;
  let distanceMeters = null;
  let insideZone = null;
  let lateMinutes = 0;
  let earlyMinutes = 0;
  const notes = [];
  const seenKeys = new Set();

  candidateBaseKeys.forEach(baseKey => {
    suffixes.forEach(sfx => {
      const k = `${baseKey}${sfx}`;
      if (seenKeys.has(k)) return;
      seenKeys.add(k);
      const entry = dayCheckIns[k];
      if (!entry) return;
      if (entry.status || entry.checkInTime) {
        const rawSt = entry.status || (entry.lateMinutes > 0 ? 'late' : 'present');
        const st = rawSt === 'early' ? 'late' : rawSt;
        if (!bestStatus || (priority[st] || 0) > (priority[bestStatus] || 0)) bestStatus = st;
        if (entry.checkInTime && (!checkInTime || entry.checkInTime < checkInTime)) checkInTime = entry.checkInTime;
        if (entry.checkOutTime && (!checkOutTime || entry.checkOutTime > checkOutTime)) checkOutTime = entry.checkOutTime;
        const inM = parseHHMMToMinutes(entry.checkInTime);
        const outM = parseHHMMToMinutes(entry.checkOutTime);
        if (inM !== null && outM !== null && outM >= inM) {
          workedMinutes += (outM - inM);
          hasWorked = true;
        }
        const rawDist = entry.distanceMeters ?? entry.checkOutDistanceMeters ?? entry.distance;
        const numDist = rawDist !== null && rawDist !== undefined && rawDist !== '' ? Number(rawDist) : NaN;
        if (Number.isFinite(numDist)) {
          distanceMeters = Math.round(numDist);
          insideZone = entry.insideZone !== undefined ? Boolean(entry.insideZone) : numDist <= 200;
        }
        if (entry.lateMinutes > 0) {
          lateMinutes = Math.max(lateMinutes, entry.lateMinutes);
          notes.push(`យឺត ${toKhmerNum(entry.lateMinutes)}នាទី`);
        }
        if (entry.earlyMinutes > 0) {
          earlyMinutes = Math.max(earlyMinutes, entry.earlyMinutes);
          notes.push(`ចេញមុន ${toKhmerNum(entry.earlyMinutes)}នាទី`);
        }
        if (entry.note && String(entry.note).trim()) notes.push(String(entry.note).trim());
      }
    });
  });

  if (!bestStatus && shiftKey === 'auto') {
    const legacySt = teacherAttAll[dateISO]?.[teacher.id];
    if (legacySt) bestStatus = legacySt === 'early' ? 'late' : legacySt;
  }

  // Check approved leave requests (supports both startDate/endDate and fromDate/toDate!)
  if (!bestStatus) {
    const hit = approvedLeaves.find(l => {
      const start = l.startDate || l.fromDate;
      const end = l.endDate || l.toDate || start;
      return (
        (l.teacherId === teacher.id || (l.teacherName && l.teacherName === teacher.name)) &&
        start && dateISO >= start && dateISO <= end
      );
    });
    if (hit) {
      bestStatus = 'permission';
      if (hit.leaveType || hit.reason) notes.push(hit.leaveType || hit.reason);
    }
  }

  return bestStatus
    ? {
        status: bestStatus,
        note: Array.from(new Set(notes)).join(', '),
        checkInTime,
        checkOutTime,
        workedMinutes: hasWorked ? workedMinutes : null,
        distanceMeters,
        insideZone,
        lateMinutes,
        earlyMinutes
      }
    : null;
}

export function getWeeklyStaffAttendanceSheet(staffList, anchorDateISO, shiftKey = 'auto') {
  const realStaff = (Array.isArray(staffList) ? staffList : getStoredTeachers()).filter(isStaffMember);
  const baseStr = anchorDateISO && /^\d{4}-\d{2}-\d{2}$/.test(anchorDateISO) ? anchorDateISO : getTodayISO();
  const base = new Date(`${baseStr}T00:00:00`);
  const jsDay = base.getDay();
  const diffToMonday = jsDay === 0 ? -6 : 1 - jsDay;
  const monday = new Date(base);
  monday.setDate(base.getDate() + diffToMonday);

  const checkInsAll = getStoredStaffCheckIns();
  const teacherAttAll = getStoredTeacherAttendance();
  const approvedLeaves = getStoredLeaveRequests().filter(l => l && l.status === 'approved');

  const dayLabels = ['M', 'T', 'W', 'Th', 'F'];
  const days = dayLabels.map((short, idx) => {
    const dt = new Date(monday);
    dt.setDate(monday.getDate() + idx);
    const iso = toISOParts(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
    return { short, iso, dayNum: dt.getDate(), monthIdx: dt.getMonth(), year: dt.getFullYear(), hasData: false };
  });

  const stats = { recordedDays: 0, present: 0, permission: 0, absent: 0, late: 0, totalWorkedMinutes: 0 };
  const byStaff = {};

  realStaff.forEach(t => {
    const cells = {};
    const details = {};
    let perm = 0;
    let abs = 0;
    let lt = 0;
    let lastIn = '';
    let lastOut = '';
    let lastDist = null;
    let lastInside = null;
    let lastLate = 0;
    let lastEarly = 0;
    let staffWorkedMins = 0;
    let staffHasWorked = false;
    const noteParts = [];
    days.forEach(day => {
      const res = resolveStaffDayStatus(t, day.iso, checkInsAll, teacherAttAll, approvedLeaves, shiftKey);
      if (res) {
        day.hasData = true;
        cells[day.iso] = res.status;
        details[day.iso] = res;
        if (res.status === 'present') stats.present++;
        else if (res.status === 'permission') { stats.permission++; perm++; }
        else if (res.status === 'absent') { stats.absent++; abs++; }
        else if (res.status === 'late') { stats.late++; lt++; }
        if (res.checkInTime) {
          lastIn = res.checkInTime;
          lastLate = res.lateMinutes || 0;
        }
        if (res.checkOutTime) {
          lastOut = res.checkOutTime;
          lastEarly = res.earlyMinutes || 0;
        }
        if (typeof res.workedMinutes === 'number') {
          staffWorkedMins += res.workedMinutes;
          stats.totalWorkedMinutes += res.workedMinutes;
          staffHasWorked = true;
        }
        if (typeof res.distanceMeters === 'number') {
          lastDist = res.distanceMeters;
          lastInside = res.insideZone;
        }
        if (res.note && !noteParts.includes(res.note)) noteParts.push(res.note);
      } else {
        cells[day.iso] = '';
      }
    });
    const autoParts = [];
    if (abs > 0) autoParts.push(`អត់ ${toKhmerNum(abs)}`);
    if (perm > 0) autoParts.push(`ច្បាប់ ${toKhmerNum(perm)}`);
    if (lt > 0) autoParts.push(`យឺត ${toKhmerNum(lt)}`);
    if (noteParts.length > 0 && autoParts.length === 0) autoParts.push(noteParts[0]);
    byStaff[t.id] = {
      cells,
      details,
      lastCheckInTime: lastIn,
      lastCheckOutTime: lastOut,
      lastDistanceMeters: lastDist,
      lastInsideZone: lastInside,
      lastLateMinutes: lastLate,
      lastEarlyMinutes: lastEarly,
      totalWorkedMinutes: staffHasWorked ? staffWorkedMins : null,
      summaryNote: autoParts.join(' • ')
    };
  });

  stats.recordedDays = days.filter(d => d.hasData).length;
  const first = days[0];
  const last = days[4];
  const rangeLabel = first.monthIdx === last.monthIdx
    ? `${toKhmerNum(first.dayNum)}–${toKhmerNum(last.dayNum)} ខែ${KHMER_MONTHS[last.monthIdx]} ${toKhmerNum(last.year)}`
    : `${toKhmerNum(first.dayNum)} ${KHMER_MONTHS[first.monthIdx]} – ${toKhmerNum(last.dayNum)} ${KHMER_MONTHS[last.monthIdx]} ${toKhmerNum(last.year)}`;

  return {
    mondayISO: first.iso,
    fridayISO: last.iso,
    monthLabel: KHMER_MONTHS[last.monthIdx],
    year: last.year,
    rangeLabel,
    days,
    stats,
    byStaff,
    staff: realStaff
  };
}

export function getMonthlyStaffAttendanceReport(staffList, yearMonth, shiftKey = 'auto') {
  const realStaff = (Array.isArray(staffList) ? staffList : getStoredTeachers()).filter(isStaffMember);
  if (!yearMonth) return { dates: [], rows: [], staff: realStaff };

  const checkInsAll = getStoredStaffCheckIns();
  const teacherAttAll = getStoredTeacherAttendance();
  const approvedLeaves = getStoredLeaveRequests().filter(l => l && l.status === 'approved');

  const [y, m] = yearMonth.split('-').map(Number);
  const daysInMonth = new Date(y, m, 0).getDate();
  const allMonthDates = [];
  for (let d = 1; d <= daysInMonth; d++) {
    allMonthDates.push(toISOParts(y, m, d));
  }

  const activeDateSet = new Set();
  const rows = realStaff.map((t, idx) => {
    let present = 0;
    let absent = 0;
    let permission = 0;
    let late = 0;
    let distSum = 0;
    let distCount = 0;
    let totalWorkedMins = 0;
    let hasWorked = false;
    let lastIn = '';
    let lastOut = '';
    const byDate = {};
    allMonthDates.forEach(iso => {
      const res = resolveStaffDayStatus(t, iso, checkInsAll, teacherAttAll, approvedLeaves, shiftKey);
      if (res) {
        activeDateSet.add(iso);
        byDate[iso] = res.status;
        if (res.status === 'present') present++;
        else if (res.status === 'absent') absent++;
        else if (res.status === 'permission') permission++;
        else if (res.status === 'late') {
          late++;
          present++;
        }
        if (res.checkInTime) lastIn = res.checkInTime;
        if (res.checkOutTime) lastOut = res.checkOutTime;
        if (typeof res.workedMinutes === 'number') {
          totalWorkedMins += res.workedMinutes;
          hasWorked = true;
        }
        if (typeof res.distanceMeters === 'number') {
          distSum += res.distanceMeters;
          distCount += 1;
        }
      }
    });
    const recorded = present + absent + permission;
    const rate = recorded > 0 ? Math.round((present / recorded) * 100) : null;
    const avgDistanceMeters = distCount > 0 ? Math.round(distSum / distCount) : null;
    return {
      no: idx + 1,
      staff: t,
      present,
      absent,
      permission,
      late,
      recorded,
      rate,
      byDate,
      avgDistanceMeters,
      totalWorkedMinutes: hasWorked ? totalWorkedMins : null,
      lastCheckInTime: lastIn,
      lastCheckOutTime: lastOut
    };
  });

  return { dates: Array.from(activeDateSet).sort(), rows, staff: realStaff };
}

// ============================================================================
// OFFICIAL SCHOOL ANNOUNCEMENTS (Director -> Teachers real-time board)
// ============================================================================

export function getStoredAnnouncements() {
  try {
    const saved = schoolStorage.getItem('rsr_announcements');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        // Purge outdated 2024-2025 sample welcome announcement if still cached locally
        const cleaned = parsed.filter(a => {
          if (!a) return false;
          const text = `${a.title || ''} ${a.body || ''}`;
          return !/២០២៤\s*[-–]\s*២០២៥|2024\s*[-–]\s*2025/.test(text);
        });
        if (cleaned.length !== parsed.length) {
          schoolStorage.setItem('rsr_announcements', JSON.stringify(cleaned));
        }
        return cleaned;
      }
    }
  } catch (e) {
    console.error('Error loading announcements:', e);
  }
  return [];
}

export function saveStoredAnnouncements(list) {
  try {
    schoolStorage.setItem('rsr_announcements', JSON.stringify(list));
    window.dispatchEvent(new Event('rsr_announcements_updated'));
  } catch (e) {
    console.error('Error saving announcements:', e);
  }
}

export function addAnnouncement({ title, body, author, priority = 'normal', pinned = false }) {
  const list = getStoredAnnouncements();
  const item = {
    id: `ann-${Date.now()}`,
    title: String(title || '').trim(),
    body: String(body || '').trim(),
    author: author || 'រិន សារ៉ន',
    priority, // 'normal' | 'urgent'
    pinned: !!pinned,
    createdAt: new Date().toISOString()
  };
  const next = [item, ...list].sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
  saveStoredAnnouncements(next);
  return item;
}

export function deleteAnnouncement(id) {
  const next = getStoredAnnouncements().filter(a => a.id !== id);
  saveStoredAnnouncements(next);
}

// ============================================================================
// UTF-8 BOM CSV EXPORT HELPER (Opens Khmer perfectly in Microsoft Excel!)
// ============================================================================

export function downloadCSV(filename, headers, rows) {
  const escapeCell = val => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
    return str;
  };
  const lines = [headers.map(escapeCell).join(',')];
  rows.forEach(r => lines.push(r.map(escapeCell).join(',')));
  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseCSVText(text) {
  const clean = String(text || '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') inQuotes = true;
      else if (ch === ',') {
        row.push(cell.trim());
        cell = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(cell.trim());
        if (row.some(c => c !== '')) rows.push(row);
        row = [];
        cell = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(cell.trim());
        if (row.some(c => c !== '')) rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
  }
  if (cell !== '' || row.length > 0) {
    row.push(cell.trim());
    if (row.some(c => c !== '')) rows.push(row);
  }
  return rows;
}

// ============================================================================
// CAMBODIAN MONTHS & OFFICIAL MoEYS GRADE MENTIONS (និទ្ទេសផ្លូវការ)
// ============================================================================

export const KHMER_MONTHS = [
  'មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា',
  'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ'
];

export function formatKhmerYearMonth(yearMonth) {
  if (!yearMonth || !/^\d{4}-\d{2}$/.test(yearMonth)) return yearMonth || '';
  const [y, m] = yearMonth.split('-');
  const idx = parseInt(m, 10) - 1;
  return `ខែ${KHMER_MONTHS[idx] || m} ឆ្នាំ${toKhmerNum(y)}`;
}

// RSR Official 100-Point Grading Scale (from Yearly and TermII result T. Saonann.xlsx)
// A >= 95 | B >= 85 | C >= 75 | D >= 60 | E >= 50 | F < 50
export const RSR_GRADE_SCALE = [
  { letter: 'A', min: 95, labelKm: 'ល្អប្រសើរ', labelEn: 'Excellent', color: 'text-emerald-800 bg-emerald-50 border-emerald-300', cellBg: 'bg-emerald-50 text-emerald-800' },
  { letter: 'B', min: 85, labelKm: 'ល្អណាស់', labelEn: 'Very Good', color: 'text-blue-800 bg-blue-50 border-blue-300', cellBg: 'bg-blue-50 text-blue-800' },
  { letter: 'C', min: 75, labelKm: 'ល្អ', labelEn: 'Good', color: 'text-sky-800 bg-sky-50 border-sky-300', cellBg: 'bg-sky-50 text-sky-800' },
  { letter: 'D', min: 60, labelKm: 'ល្អបង្គួរ', labelEn: 'Fairly Good', color: 'text-amber-800 bg-amber-50 border-amber-300', cellBg: 'bg-amber-50 text-amber-800' },
  { letter: 'E', min: 50, labelKm: 'មធ្យម', labelEn: 'Average', color: 'text-orange-800 bg-orange-50 border-orange-300', cellBg: 'bg-orange-50 text-orange-800' },
  { letter: 'F', min: 0, labelKm: 'ខ្សោយ', labelEn: 'Weak', color: 'text-rose-800 bg-rose-50 border-rose-300', cellBg: 'bg-rose-50 text-rose-800' }
];

export function getRSRGrade(average, maxScore = 100) {
  if (average === null || average === undefined || Number.isNaN(Number(average))) {
    return { letter: '—', labelKm: 'មិនទាន់មាន', labelEn: 'N/A', color: 'text-slate-400 bg-slate-50 border-slate-200', cellBg: '' };
  }
  const pct = (Number(average) / (Number(maxScore) || 100)) * 100;
  return RSR_GRADE_SCALE.find(g => pct >= g.min) || RSR_GRADE_SCALE[RSR_GRADE_SCALE.length - 1];
}

// ============================================================================
// SEMESTER & YEARLY RESULT STORE (Mirrors RSR Yearly and TermII Excel!)
// Structure:
// {
//   [academicYear]: {
//     [classId]: {
//       meta: { level, room, time, reportMonth },
//       sem1: { monthLabels: ['Month 1','Month 2','Month 3'], scores: { [studentId]: { exam, m1, m2, m3 } }, updatedBy, updatedAt },
//       sem2: { monthLabels: ['Month 1','Month 2','Month 3'], scores: { [studentId]: { exam, m1, m2, m3 } }, updatedBy, updatedAt },
//       yearly: { overrides: { [studentId]: { sem1, sem2, statusOverride } }, updatedBy, updatedAt }
//     }
//   }
// }
// ============================================================================

export function getStoredTermResults() {
  try {
    const saved = schoolStorage.getItem('rsr_term_results');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch (e) {
    console.error('Error loading term results:', e);
  }
  return {};
}

export function saveClassTermResults(academicYear, classId, patch) {
  try {
    const all = getStoredTermResults();
    if (!all[academicYear]) all[academicYear] = {};
    const prev = all[academicYear][classId] || {};
    all[academicYear][classId] = {
      ...prev,
      ...patch,
      meta: { ...(prev.meta || {}), ...(patch.meta || {}) },
      sem1: patch.sem1 ? { ...(prev.sem1 || {}), ...patch.sem1 } : prev.sem1,
      sem2: patch.sem2 ? { ...(prev.sem2 || {}), ...patch.sem2 } : prev.sem2,
      yearly: patch.yearly ? { ...(prev.yearly || {}), ...patch.yearly } : prev.yearly
    };
    schoolStorage.setItem('rsr_term_results', JSON.stringify(all));
    window.dispatchEvent(new Event('rsr_term_results_updated'));
  } catch (e) {
    console.error('Error saving term results:', e);
  }
}

function parseScoreNum(val) {
  if (val === '' || val === undefined || val === null) return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

function assignCompetitionRanks(rows, key = 'average') {
  const valid = rows.filter(r => r[key] !== null && r[key] !== undefined).sort((a, b) => b[key] - a[key]);
  valid.forEach((r, i) => {
    // Compare rounded to 2 decimals to match Excel display ranking cleanly
    const cur = Number(r[key].toFixed(2));
    const prev = i > 0 ? Number(valid[i - 1][key].toFixed(2)) : null;
    if (i > 0 && cur === prev) {
      r.rank = valid[i - 1].rank;
    } else {
      r.rank = i + 1;
    }
  });
}

export function computeSemesterResult(students = [], termScores = {}) {
  const rows = students.map((st, idx) => {
    const s = termScores[st.id] || {};
    const exam = parseScoreNum(s.exam);
    const m1 = parseScoreNum(s.m1);
    const m2 = parseScoreNum(s.m2);
    const m3 = parseScoreNum(s.m3);

    const monthVals = [m1, m2, m3].filter(v => v !== null);
    const rawMonthAvg = monthVals.length > 0
      ? monthVals.reduce((a, b) => a + b, 0) / monthVals.length
      : null;
    const monthAvg = rawMonthAvg !== null ? Number(rawMonthAvg.toFixed(2)) : null;

    // Exact Excel formula: =AVERAGE(TermExam, MonthlyAvg) using unrounded intermediate value
    let rawSemAvg = null;
    let isPartial = false;
    if (exam !== null && rawMonthAvg !== null) {
      rawSemAvg = (exam + rawMonthAvg) / 2;
    } else if (exam !== null) {
      rawSemAvg = exam;
      isPartial = true;
    } else if (rawMonthAvg !== null) {
      rawSemAvg = rawMonthAvg;
      isPartial = true;
    }
    const semAvg = rawSemAvg !== null ? Number(rawSemAvg.toFixed(2)) : null;

    const grade = getRSRGrade(semAvg, 100);
    const result = semAvg === null ? null : semAvg >= 50 ? 'Passed' : 'Failed';

    return {
      no: idx + 1,
      student: st,
      exam,
      m1,
      m2,
      m3,
      monthsEntered: monthVals.length,
      monthAvg,
      average: semAvg,
      isPartial,
      rank: null,
      grade,
      result
    };
  });

  assignCompetitionRanks(rows, 'average');

  const summary = {
    total: rows.length,
    female: rows.filter(r => r.student.gender === 'ស្រី').length,
    male: rows.filter(r => r.student.gender !== 'ស្រី').length,
    passed: rows.filter(r => r.result === 'Passed').length,
    failed: rows.filter(r => r.result === 'Failed').length,
    newCount: 0,
    graded: rows.filter(r => r.average !== null).length,
    classAvg: null,
    grades: { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 }
  };
  const validAvgs = rows.filter(r => r.average !== null).map(r => r.average);
  if (validAvgs.length > 0) {
    summary.classAvg = Number((validAvgs.reduce((a, b) => a + b, 0) / validAvgs.length).toFixed(2));
  }
  rows.forEach(r => {
    if (r.grade && summary.grades[r.grade.letter] !== undefined) {
      summary.grades[r.grade.letter] += 1;
    }
  });

  return { rows, summary };
}

export function computeYearlyResult(students = [], sem1Rows = [], sem2Rows = [], overrides = {}) {
  const s1Map = Object.fromEntries(sem1Rows.map(r => [r.student.id, r.average]));
  const s2Map = Object.fromEntries(sem2Rows.map(r => [r.student.id, r.average]));

  const rows = students.map((st, idx) => {
    const ov = overrides[st.id] || {};
    const autoS1 = s1Map[st.id] ?? null;
    const autoS2 = s2Map[st.id] ?? null;
    const ovS1 = parseScoreNum(ov.sem1);
    const ovS2 = parseScoreNum(ov.sem2);

    const sem1 = ovS1 !== null ? ovS1 : autoS1;
    const sem2 = ovS2 !== null ? ovS2 : autoS2;
    const sem1IsManual = ovS1 !== null;
    const sem2IsManual = ovS2 !== null;

    let total = null;
    let average = null;
    if (sem1 !== null && sem2 !== null) {
      total = Number((sem1 + sem2).toFixed(2));
      average = Number((total / 2).toFixed(2));
    } else if (sem1 !== null) {
      total = Number(sem1.toFixed(2));
      average = Number((sem1 / 2).toFixed(2));
    } else if (sem2 !== null) {
      total = Number(sem2.toFixed(2));
      average = Number((sem2 / 2).toFixed(2));
    }

    const grade = getRSRGrade(average, 100);

    // Exact logical Result matching Excel (Yearly 3-5 & 5-6):
    // - Passed if average >= 50
    // - New if student joined in Semester II (sem1 === 0 or null while sem2 > 0) and average < 50, OR manually marked New
    // - Failed otherwise when average < 50
    let result = null;
    if (ov.statusOverride && ['Passed', 'Failed', 'New'].includes(ov.statusOverride)) {
      result = ov.statusOverride;
    } else if (average !== null) {
      if (average >= 50) {
        result = 'Passed';
      } else if ((sem1 === 0 || sem1 === null) && sem2 !== null && sem2 > 0) {
        result = 'New';
      } else {
        result = 'Failed';
      }
    }

    return {
      no: idx + 1,
      student: st,
      sem1,
      sem2,
      sem1IsManual,
      sem2IsManual,
      total,
      average,
      rank: null,
      grade,
      result,
      statusOverride: ov.statusOverride || ''
    };
  });

  assignCompetitionRanks(rows, 'average');

  const summary = {
    total: rows.length,
    female: rows.filter(r => r.student.gender === 'ស្រី').length,
    male: rows.filter(r => r.student.gender !== 'ស្រី').length,
    passed: rows.filter(r => r.result === 'Passed').length,
    failed: rows.filter(r => r.result === 'Failed').length,
    newCount: rows.filter(r => r.result === 'New').length,
    graded: rows.filter(r => r.average !== null).length,
    classAvg: null,
    grades: { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 }
  };
  const validAvgs = rows.filter(r => r.average !== null).map(r => r.average);
  if (validAvgs.length > 0) {
    summary.classAvg = Number((validAvgs.reduce((a, b) => a + b, 0) / validAvgs.length).toFixed(2));
  }
  rows.forEach(r => {
    if (r.grade && summary.grades[r.grade.letter] !== undefined) {
      summary.grades[r.grade.letter] += 1;
    }
  });

  return { rows, summary };
}

export function getMoEYSMention(average, maxScore = 10) {
  if (average === null || average === undefined || Number.isNaN(average)) {
    return { letter: '—', label: 'មិនទាន់មាន', color: 'text-slate-400 bg-slate-50 border-slate-200' };
  }
  const pct = (average / maxScore) * 100;
  if (pct >= 90) return { letter: 'A', label: 'ល្អប្រសើរ', color: 'text-emerald-800 bg-emerald-50 border-emerald-300' };
  if (pct >= 80) return { letter: 'B', label: 'ល្អណាស់', color: 'text-blue-800 bg-blue-50 border-blue-300' };
  if (pct >= 70) return { letter: 'C', label: 'ល្អ', color: 'text-sky-800 bg-sky-50 border-sky-300' };
  if (pct >= 60) return { letter: 'D', label: 'ល្អបង្គួរ', color: 'text-amber-800 bg-amber-50 border-amber-300' };
  if (pct >= 50) return { letter: 'E', label: 'មធ្យម', color: 'text-orange-800 bg-orange-50 border-orange-300' };
  return { letter: 'F', label: 'ខ្សោយ', color: 'text-rose-800 bg-rose-50 border-rose-300' };
}

export function getDefaultSubjectsForClass(cls) {
  const curr = getClassCurriculum(cls);
  if (curr === 'foreign') {
    return ['Listening', 'Speaking', 'Reading', 'Writing', 'Grammar', 'Vocabulary'];
  }
  if (curr === 'computer') {
    return ['ទ្រឹស្តី', 'អនុវត្តន៍', 'កិច្ចការគម្រោង'];
  }
  return ['ភាសាខ្មែរ', 'គណិតវិទ្យា', 'វិទ្យាសាស្ត្រ', 'សិក្សាសង្គម', 'សីលធម៌-ពលរដ្ឋ', 'អប់រំកាយ'];
}

// ============================================================================
// GRADES & RANKING STORE
// Structure: { [YYYY-MM]: { [classId]: { subjects: [...], maxScore: 10, scores: { [studentId]: { [subject]: num } }, updatedBy, updatedAt } } }
// ============================================================================

export function getStoredGrades() {
  try {
    const saved = schoolStorage.getItem('rsr_grades_records');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch (e) {
    console.error('Error loading grades:', e);
  }
  return {};
}

export function saveClassGrades(yearMonth, classId, { subjects, maxScore, subjectMaxes, scores, updatedBy }) {
  try {
    const all = getStoredGrades();
    if (!all[yearMonth]) all[yearMonth] = {};
    all[yearMonth][classId] = {
      subjects,
      maxScore: Number(maxScore) || 100,
      subjectMaxes: subjectMaxes && typeof subjectMaxes === 'object' ? subjectMaxes : null,
      scores: scores || {},
      updatedBy: updatedBy || '',
      updatedAt: new Date().toISOString()
    };
    schoolStorage.setItem('rsr_grades_records', JSON.stringify(all));
    window.dispatchEvent(new Event('rsr_grades_updated'));
  } catch (e) {
    console.error('Error saving grades:', e);
  }
}

export function computeClassRanking(cls, yearMonth) {
  const all = getStoredGrades();
  const entry = all[yearMonth]?.[cls?.id];
  const subjects = entry?.subjects || getDefaultSubjectsForClass(cls);
  const maxScore = entry?.maxScore || 100;
  const subjectMaxes = entry?.subjectMaxes && typeof entry.subjectMaxes === 'object' ? entry.subjectMaxes : null;
  const isWeighted = Boolean(subjectMaxes && subjects.some(s => Number(subjectMaxes[s]) > 0));
  const totalWeight = isWeighted
    ? subjects.reduce((sum, s) => sum + (Number(subjectMaxes[s]) || 0), 0)
    : 0;
  const effectiveMax = isWeighted && totalWeight > 0 ? 100 : maxScore;
  const scoresMap = entry?.scores || {};
  const students = Array.isArray(cls?.studentsList) ? cls.studentsList : [];

  const rows = students.map((st, idx) => {
    const stScores = scoresMap[st.id] || {};
    let total = 0;
    let enteredCount = 0;
    subjects.forEach(sub => {
      const val = stScores[sub];
      if (val !== '' && val !== undefined && val !== null && !Number.isNaN(Number(val))) {
        total += Number(val);
        enteredCount++;
      }
    });

    // Weighted mode (matching T. Saonann July Excel: Final 60% + 10% + 10% + 10% + 10% = 100%):
    //   Total = SUM(scores), Average = (Total / totalWeight) * 100  (=== Total when totalWeight = 100!)
    // Equal mode (e.g. Khmer /10):
    //   Total = SUM(scores), Average = Total / enteredCount
    let rawAvg = null;
    if (enteredCount > 0) {
      if (isWeighted && totalWeight > 0) {
        rawAvg = (total / totalWeight) * 100;
      } else {
        rawAvg = total / enteredCount;
      }
    }
    const avg = rawAvg !== null ? Number(rawAvg.toFixed(2)) : null;
    const grade = getRSRGrade(avg, effectiveMax);
    const pct = avg !== null ? (avg / effectiveMax) * 100 : null;
    const result = pct === null ? null : pct >= 50 ? 'Passed' : 'Failed';
    return {
      no: idx + 1,
      student: st,
      scores: stScores,
      enteredCount,
      isPartial: enteredCount > 0 && enteredCount < subjects.length,
      total: enteredCount > 0 ? Number(total.toFixed(2)) : null,
      average: avg,
      grade,
      result,
      mention: {
        letter: grade.letter,
        label: grade.labelKm,
        color: grade.color
      },
      rank: null
    };
  });

  // Standard competition ranking (1, 2, 2, 4) based on average descending
  assignCompetitionRanks(rows, 'average');

  return {
    subjects,
    maxScore: effectiveMax,
    subjectMaxes,
    isWeighted,
    totalWeight,
    rows,
    updatedBy: entry?.updatedBy || '',
    updatedAt: entry?.updatedAt || ''
  };
}

// ============================================================================
// WEEKLY TIMETABLE STORE (Mon–Fri, school teaching days)
// Structure: { [classId]: { morning: { [periodIdx]: { [dayKey]: { subject, teacher } } }, afternoon: { ... } } }
// ============================================================================

export const TIMETABLE_DAYS = [
  { key: 'mon', label: 'ចន្ទ' },
  { key: 'tue', label: 'អង្គារ' },
  { key: 'wed', label: 'ពុធ' },
  { key: 'thu', label: 'ព្រហស្បតិ៍' },
  { key: 'fri', label: 'សុក្រ' }
];

export const DEFAULT_PERIODS = {
  morning: ['07:30 - 08:30', '08:30 - 09:30', '09:45 - 10:45', '10:45 - 11:30'],
  afternoon: ['13:00 - 14:00', '14:00 - 15:00', '15:15 - 16:15', '16:15 - 17:00']
};

export function getStoredTimetables() {
  try {
    const saved = schoolStorage.getItem('rsr_timetables_records');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch (e) {
    console.error('Error loading timetables:', e);
  }
  return {};
}

export function saveClassTimetable(classId, timetableObj) {
  try {
    const all = getStoredTimetables();
    all[classId] = timetableObj;
    schoolStorage.setItem('rsr_timetables_records', JSON.stringify(all));
    window.dispatchEvent(new Event('rsr_timetables_updated'));
  } catch (e) {
    console.error('Error saving timetable:', e);
  }
}

// ============================================================================
// TUITION FEE & RECEIPTS STORE (Director-only School Finance)
// Structure: { [YYYY-MM]: { [studentId]: { classId, amountDue, amountPaid, currency, method, status, paidDate, receiptNo, note } } }
// ============================================================================

export function getStoredTuition() {
  try {
    const saved = schoolStorage.getItem('rsr_tuition_records');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch (e) {
    console.error('Error loading tuition:', e);
  }
  return {};
}

export function saveStudentTuition(yearMonth, studentId, record) {
  try {
    const all = getStoredTuition();
    if (!all[yearMonth]) all[yearMonth] = {};
    all[yearMonth][studentId] = {
      ...record,
      updatedAt: new Date().toISOString()
    };
    schoolStorage.setItem('rsr_tuition_records', JSON.stringify(all));
    window.dispatchEvent(new Event('rsr_tuition_updated'));
  } catch (e) {
    console.error('Error saving tuition:', e);
  }
}

/** Receipt number for a class teacher, who cannot see other classes' numbers: built from the student, so it never repeats in a month. */
export function generateTeacherReceiptNo(yearMonth, studentId) {
  const ym = String(yearMonth || getTodayISO().slice(0, 7)).replace('-', '');
  let hash = 0;
  for (const ch of String(studentId)) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return `RSR-${ym}-T${(hash % 1679616).toString(36).toUpperCase().padStart(4, '0')}`;
}

export function generateReceiptNo(yearMonth, seq = 1) {
  const ym = String(yearMonth || getTodayISO().slice(0, 7)).replace('-', '');
  return `RSR-${ym}-${String(seq).padStart(3, '0')}`;
}

function toAsciiDigits(str) {
  const khmer = '០១២៣៤៥៦៧៨៩';
  return String(str || '').replace(/[០-៩]/g, ch => String(khmer.indexOf(ch)));
}

function parseEnrollmentDateParts(student) {
  const raw = toAsciiDigits(student?.enrollmentDate || student?.enrolledAt || '').trim();
  if (!raw) return null;
  let m = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) {
    const year = Number(m[1]);
    const month = Number(m[2]);
    const day = Number(m[3]);
    if (year >= 1990 && month >= 1 && month <= 12 && day >= 1 && day <= 31) return { year, month, day };
    return null;
  }
  m = raw.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (m) {
    const day = Number(m[1]);
    const month = Number(m[2]);
    const year = Number(m[3]);
    if (year >= 1990 && month >= 1 && month <= 12 && day >= 1 && day <= 31) return { year, month, day };
    return null;
  }
  return null;
}

export function getStudentBillingDay(student) {
  const p = parseEnrollmentDateParts(student);
  return p ? p.day : null;
}

function clampDay(year, month1Based, day) {
  const max = new Date(year, month1Based, 0).getDate();
  return Math.min(day, max);
}

function toISOParts(y, m1, d) {
  return `${y}-${String(m1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export function getTuitionDueInfo(student, rec, targetDateISO = getTodayISO()) {
  const enroll = parseEnrollmentDateParts(student);
  if (rec?.status === 'paid') {
    return { status: 'paid', dueDay: enroll ? enroll.day : null, diffDays: 0, nextDueISO: null };
  }
  if (!enroll) return { status: 'unpaid', dueDay: null, diffDays: null, nextDueISO: null };

  // Billing rule: strictly 1 full month after enrollment date!
  // Example: enrolled 01/12/2026 -> first payment due 01/01/2027.
  let firstDueY = enroll.year;
  let firstDueM = enroll.month + 1;
  if (firstDueM > 12) {
    firstDueM = 1;
    firstDueY += 1;
  }
  const firstDueD = clampDay(firstDueY, firstDueM, enroll.day);
  const firstDueISO = toISOParts(firstDueY, firstDueM, firstDueD);

  const [ty, tm, td] = targetDateISO.split('-').map(Number);
  const targetMonths = ty * 12 + tm;
  const firstDueMonths = firstDueY * 12 + firstDueM;

  if (targetMonths < firstDueMonths) {
    const firstDate = new Date(`${firstDueISO}T00:00:00`);
    const todayDate = new Date(`${targetDateISO}T00:00:00`);
    const daysUntil = Math.round((firstDate - todayDate) / 86400000);
    return {
      status: daysUntil <= 3 && daysUntil > 0 ? 'due_soon' : 'not_due_yet',
      dueDay: firstDueD,
      diffDays: -daysUntil,
      nextDueISO: firstDueISO
    };
  }

  const dueDay = clampDay(ty, tm, enroll.day);
  const currentDueISO = toISOParts(ty, tm, dueDay);
  const diffDays = td - dueDay;

  if (diffDays === 0) return { status: 'due_today', dueDay, diffDays: 0, nextDueISO: currentDueISO };
  if (diffDays > 0) return { status: 'overdue', dueDay, diffDays, nextDueISO: currentDueISO };
  if (diffDays >= -3) return { status: 'due_soon', dueDay, diffDays, nextDueISO: currentDueISO };
  return { status: 'upcoming', dueDay, diffDays, nextDueISO: currentDueISO };
}

export function getTuitionDueStudents(classesList, targetDateISO = getTodayISO()) {
  const ym = String(targetDateISO || getTodayISO()).slice(0, 7);
  const all = getStoredTuition();
  const monthMap = all[ym] || {};
  const overdue = [];
  const dueToday = [];
  const dueSoon = [];

  (Array.isArray(classesList) ? classesList : []).forEach(cls => {
    (cls?.studentsList || []).forEach(st => {
      const rec = monthMap[st.id];
      const info = getTuitionDueInfo(st, rec, targetDateISO);
      if (info.status === 'overdue') overdue.push({ student: st, cls, ...info });
      else if (info.status === 'due_today') dueToday.push({ student: st, cls, ...info });
      else if (info.status === 'due_soon') dueSoon.push({ student: st, cls, ...info });
    });
  });

  return { overdue, dueToday, dueSoon, totalAlerts: overdue.length + dueToday.length + dueSoon.length };
}

// ============================================================================
// AGREEMENTS STORE (Mirrors MoEYS ថ្នាលបឋម កិច្ចព្រមព្រៀង!)
// Structure: {
//   teacherDirector: { [teacherId]: { status: 'draft'|'submitted'|'approved', goals, signedDate, approvedBy, approvedDate } },
//   teacherParent: { [classId]: { [studentId]: { signed: boolean, parentName, signedDate, note } } }
// }
// ============================================================================

export function getStoredAgreements() {
  try {
    const saved = schoolStorage.getItem('rsr_agreements_records');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') {
        return {
          teacherDirector: parsed.teacherDirector || {},
          teacherParent: parsed.teacherParent || {}
        };
      }
    }
  } catch (e) {
    console.error('Error loading agreements:', e);
  }
  return { teacherDirector: {}, teacherParent: {} };
}

export function saveTeacherDirectorAgreement(teacherId, record) {
  const all = getStoredAgreements();
  all.teacherDirector[teacherId] = { ...record, updatedAt: new Date().toISOString() };
  schoolStorage.setItem('rsr_agreements_records', JSON.stringify(all));
  window.dispatchEvent(new Event('rsr_agreements_updated'));
}

export function saveParentAgreement(classId, studentId, record) {
  const all = getStoredAgreements();
  if (!all.teacherParent[classId]) all.teacherParent[classId] = {};
  all.teacherParent[classId][studentId] = { ...record, updatedAt: new Date().toISOString() };
  schoolStorage.setItem('rsr_agreements_records', JSON.stringify(all));
  window.dispatchEvent(new Event('rsr_agreements_updated'));
}

// ============================================================================
// TEACHING PLANS STORE (Mirrors MoEYS ថ្នាលបឋម ផែនការ!)
// Structure: {
//   classPlans: { [classId]: { oneYear: PlanObj, threeMonth: PlanObj } },
//   studentPlans: { [classId]: { [studentId]: { target, supportNote, status, updatedAt } } }
// }
// ============================================================================

export function getStoredPlans() {
  try {
    const saved = schoolStorage.getItem('rsr_plans_records');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') {
        return {
          classPlans: parsed.classPlans || {},
          studentPlans: parsed.studentPlans || {}
        };
      }
    }
  } catch (e) {
    console.error('Error loading plans:', e);
  }
  return { classPlans: {}, studentPlans: {} };
}

export function saveClassPlan(classId, planType, record) {
  // planType: 'oneYear' | 'threeMonth'
  const all = getStoredPlans();
  if (!all.classPlans[classId]) all.classPlans[classId] = {};
  all.classPlans[classId][planType] = { ...record, updatedAt: new Date().toISOString() };
  schoolStorage.setItem('rsr_plans_records', JSON.stringify(all));
  window.dispatchEvent(new Event('rsr_plans_updated'));
}

export function saveStudentPlan(classId, studentId, record) {
  const all = getStoredPlans();
  if (!all.studentPlans[classId]) all.studentPlans[classId] = {};
  all.studentPlans[classId][studentId] = { ...record, updatedAt: new Date().toISOString() };
  schoolStorage.setItem('rsr_plans_records', JSON.stringify(all));
  window.dispatchEvent(new Event('rsr_plans_updated'));
}

// ============================================================================
// DAILY TEACHING LOGS STORE (ខ្លឹមសារមេរៀនប្រចាំថ្ងៃ — Replaces Telegram group!)
// ============================================================================

export function getStoredTeachingLogs() {
  try {
    const saved = schoolStorage.getItem('rsr_teaching_logs');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {
    console.error('Error loading teaching logs:', e);
  }
  return [];
}

export function saveStoredTeachingLogs(list) {
  try {
    schoolStorage.setItem('rsr_teaching_logs', JSON.stringify(list));
    window.dispatchEvent(new Event('rsr_teaching_logs_updated'));
  } catch (e) {
    console.error('Error saving teaching logs:', e);
    throw e;
  }
}

export function addTeachingLog({
  teacherId,
  teacherName,
  teacherPhoto,
  classId,
  className,
  dateISO,
  endDateISO = '',
  slots = [],
  photos = []
}) {
  const list = getStoredTeachingLogs();
  const record = {
    id: `tlog-${Date.now()}`,
    teacherId: teacherId || '',
    teacherName: teacherName || '',
    teacherPhoto: teacherPhoto || null,
    classId: classId || '',
    className: className || '',
    dateISO: dateISO || getTodayISO(),
    endDateISO: endDateISO && endDateISO > dateISO ? endDateISO : '',
    slots: Array.isArray(slots) ? slots.filter(s => String(s.content || '').trim()) : [],
    photos: Array.isArray(photos) ? photos.slice(0, 3) : [],
    review: { status: 'pending', by: '', at: '', note: '' },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  saveStoredTeachingLogs([record, ...list]);
  return record;
}

export function updateTeachingLog(id, patch) {
  const list = getStoredTeachingLogs();
  const next = list.map(item => {
    if (item.id !== id) return item;
    const prevStatus = item.review?.status;
    return {
      ...item,
      ...patch,
      review:
        prevStatus === 'rejected'
          ? { status: 'pending', by: '', at: '', note: '' }
          : item.review || { status: 'pending', by: '', at: '', note: '' },
      updatedAt: new Date().toISOString()
    };
  });
  saveStoredTeachingLogs(next);
}

export function reviewTeachingLog(id, { status, by, note = '' }) {
  const next = getStoredTeachingLogs().map(item =>
    item.id === id
      ? {
          ...item,
          review: {
            status, // 'approved' | 'rejected' | 'pending'
            by: by || '',
            at: new Date().toISOString(),
            note: String(note || '').trim()
          }
        }
      : item
  );
  saveStoredTeachingLogs(next);
}

export function deleteTeachingLog(id) {
  saveStoredTeachingLogs(getStoredTeachingLogs().filter(item => item.id !== id));
}

// ============================================================================
// LEAVE REQUESTS STORE (សំណើសុំច្បាប់បុគ្គលិក/គ្រូបង្រៀន)
// ============================================================================

export function getStoredLeaveRequests() {
  try {
    const saved = schoolStorage.getItem('rsr_leave_requests');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {
    console.error('Error loading leave requests:', e);
  }
  return [];
}

export function saveStoredLeaveRequests(list) {
  try {
    schoolStorage.setItem('rsr_leave_requests', JSON.stringify(list));
    window.dispatchEvent(new Event('rsr_leave_requests_updated'));
  } catch (e) {
    console.error('Error saving leave requests:', e);
  }
}

export function addLeaveRequest({
  teacherId,
  teacherName,
  teacherPhoto,
  leaveType,
  startDate,
  endDate,
  shiftScope = 'full',
  substituteTeacher = '',
  reason = ''
}) {
  const list = getStoredLeaveRequests();
  const sDate = startDate || getTodayISO();
  const eDate = endDate && endDate >= sDate ? endDate : sDate;
  const days = Math.max(
    1,
    Math.round((new Date(`${eDate}T00:00:00`) - new Date(`${sDate}T00:00:00`)) / 86400000) + 1
  );
  const record = {
    id: `lv-${Date.now()}`,
    teacherId: teacherId || '',
    teacherName: teacherName || '',
    teacherPhoto: teacherPhoto || null,
    leaveType: leaveType || 'ច្បាប់ឈឺ',
    startDate: sDate,
    endDate: eDate,
    days,
    shiftScope, // 'full' | 'morning' | 'noon' | 'afternoon'
    substituteTeacher: String(substituteTeacher || '').trim(),
    reason: String(reason || '').trim(),
    status: 'pending', // 'pending' | 'approved' | 'rejected'
    reviewNote: '',
    reviewedBy: '',
    reviewedAt: '',
    createdAt: new Date().toISOString()
  };
  saveStoredLeaveRequests([record, ...list]);
  return record;
}

export function reviewLeaveRequest(id, { status, reviewedBy, reviewNote = '' }) {
  const list = getStoredLeaveRequests();
  let target = null;
  const next = list.map(item => {
    if (item.id !== id) return item;
    target = {
      ...item,
      status,
      reviewedBy: reviewedBy || '',
      reviewNote: String(reviewNote || '').trim(),
      reviewedAt: new Date().toISOString()
    };
    return target;
  });
  saveStoredLeaveRequests(next);

  // Auto-record approved leave into Staff Check-Ins & Director Teacher Attendance for every date in range
  if (target && status === 'approved' && target.teacherId) {
    const start = new Date(`${target.startDate}T00:00:00`);
    const end = new Date(`${target.endDate}T00:00:00`);
    const cur = new Date(start);
    let safety = 0;
    while (cur <= end && safety < 60) {
      const y = cur.getFullYear();
      const m = String(cur.getMonth() + 1).padStart(2, '0');
      const d = String(cur.getDate()).padStart(2, '0');
      saveStaffCheckIn(`${y}-${m}-${d}`, target.teacherId, {
        status: 'permission',
        checkInTime: '',
        note: `${target.leaveType}${target.reason ? `៖ ${target.reason}` : ''}`
      });
      cur.setDate(cur.getDate() + 1);
      safety++;
    }
  }
  return target;
}

export function deleteLeaveRequest(id) {
  saveStoredLeaveRequests(getStoredLeaveRequests().filter(item => item.id !== id));
}

// ============================================================================
// HOMEWORK STORE (Mirrors MoEYS ថ្នាលបឋម កិច្ចការផ្ទះ!)
// Array of { id, classId, className, subject, title, description, dueDate, createdBy, createdAt, doneCount }
// ============================================================================

export function getStoredHomework() {
  try {
    const saved = schoolStorage.getItem('rsr_homework_list');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {
    console.error('Error loading homework:', e);
  }
  return [];
}

export function saveStoredHomework(list) {
  try {
    schoolStorage.setItem('rsr_homework_list', JSON.stringify(list));
    window.dispatchEvent(new Event('rsr_homework_updated'));
  } catch (e) {
    console.error('Error saving homework:', e);
  }
}

export function addHomework(item) {
  const list = getStoredHomework();
  const rec = {
    id: `hw-${Date.now()}`,
    ...item,
    createdAt: new Date().toISOString(),
    completedStudents: []
  };
  saveStoredHomework([rec, ...list]);
  return rec;
}

export function toggleHomeworkStudentDone(hwId, studentId) {
  const list = getStoredHomework();
  const next = list.map(hw => {
    if (hw.id !== hwId) return hw;
    const prev = Array.isArray(hw.completedStudents) ? hw.completedStudents : [];
    const exists = prev.includes(studentId);
    return {
      ...hw,
      completedStudents: exists ? prev.filter(id => id !== studentId) : [...prev, studentId]
    };
  });
  saveStoredHomework(next);
}

export function deleteHomework(hwId) {
  saveStoredHomework(getStoredHomework().filter(h => h.id !== hwId));
}

// ============================================================================
// DIGITAL LIBRARY & LESSON RESOURCES (Mirrors MoEYS សៀវភៅ & វីដេអូ!)
// ============================================================================

export function getStoredLibrary() {
  try {
    const saved = schoolStorage.getItem('rsr_library_items');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return parsed.filter(item => item?.id !== 'lib-moeys-plp');
      }
    }
  } catch (e) {
    console.error('Error loading library:', e);
  }
  return [];
}

export function saveStoredLibrary(list) {
  try {
    schoolStorage.setItem('rsr_library_items', JSON.stringify(list));
    window.dispatchEvent(new Event('rsr_library_updated'));
  } catch (e) {
    console.error('Error saving library:', e);
  }
}

export function addLibraryItem(item) {
  const list = getStoredLibrary();
  const rec = {
    id: `lib-${Date.now()}`,
    ...item,
    createdAt: new Date().toISOString()
  };
  saveStoredLibrary([rec, ...list]);
  return rec;
}

export function deleteLibraryItem(id) {
  saveStoredLibrary(getStoredLibrary().filter(x => x.id !== id));
}

// ============================================================================
// EXAMS & QUIZZES STORE (Mirrors MoEYS តេស្ត!)
// Array of { id, classId, className, title, subject, date, maxScore, term, scores: { [studentId]: num }, createdBy }
// ============================================================================

export function getStoredExams() {
  try {
    const saved = schoolStorage.getItem('rsr_exams_list');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {
    console.error('Error loading exams:', e);
  }
  return [];
}

export function saveStoredExams(list) {
  try {
    schoolStorage.setItem('rsr_exams_list', JSON.stringify(list));
    window.dispatchEvent(new Event('rsr_exams_updated'));
  } catch (e) {
    console.error('Error saving exams:', e);
  }
}

export function addExam(item) {
  const list = getStoredExams();
  const rec = {
    id: `ex-${Date.now()}`,
    ...item,
    maxScore: Number(item.maxScore) || 100,
    scores: {},
    createdAt: new Date().toISOString()
  };
  saveStoredExams([rec, ...list]);
  return rec;
}

export function updateExamScores(examId, scoresMap) {
  const list = getStoredExams();
  saveStoredExams(list.map(e => (e.id === examId ? { ...e, scores: scoresMap } : e)));
}

export function deleteExam(examId) {
  saveStoredExams(getStoredExams().filter(e => e.id !== examId));
}

// ============================================================================
// TEACHER DAILY ATTENDANCE STORE (Director tracks staff attendance)
// Structure: { [YYYY-MM-DD]: { [teacherId]: 'present'|'absent'|'permission'|'late' } }
// ============================================================================

export function getStoredTeacherAttendance() {
  try {
    const saved = schoolStorage.getItem('rsr_teacher_attendance');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch (e) {
    console.error('Error loading teacher attendance:', e);
  }
  return {};
}

export function saveTeacherAttendanceForDate(dateISO, recordsMap) {
  try {
    const all = getStoredTeacherAttendance();
    all[dateISO] = recordsMap || {};
    schoolStorage.setItem('rsr_teacher_attendance', JSON.stringify(all));
    window.dispatchEvent(new Event('rsr_teacher_attendance_updated'));
  } catch (e) {
    console.error('Error saving teacher attendance:', e);
  }
}

// ============================================================================
// STAFF PERSONAL SELF CHECK-IN / CHECK-OUT (PLP-SMS វត្តមានផ្ទាល់ខ្លួន)
// Structure: { [YYYY-MM-DD]: { [teacherId]: { status, checkInTime, checkOutTime, note, updatedAt } } }
// ============================================================================

export function getStoredStaffCheckIns() {
  try {
    const saved = schoolStorage.getItem('rsr_staff_checkins');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch (e) {
    console.error('Error loading staff check-ins:', e);
  }
  return {};
}

export function saveStaffCheckIn(dateISO, teacherId, data) {
  if (!dateISO || !teacherId) return;
  try {
    const all = getStoredStaffCheckIns();
    if (!all[dateISO]) all[dateISO] = {};
    const prev = all[dateISO][teacherId] || {};
    const nextEntry = {
      ...prev,
      ...data,
      updatedAt: new Date().toISOString()
    };
    all[dateISO][teacherId] = nextEntry;
    schoolStorage.setItem('rsr_staff_checkins', JSON.stringify(all));
    window.dispatchEvent(new Event('rsr_staff_checkins_updated'));

    // Mirror status automatically into Director's Teacher Daily Attendance sheet
    // Strip optional shift suffix (__noon / __pm) so staff sheet uses real teacherId
    if (nextEntry.status) {
      const baseTeacherId = String(teacherId).replace(/__(noon|pm)$/, '');
      const teacherAll = getStoredTeacherAttendance();
      if (!teacherAll[dateISO]) teacherAll[dateISO] = {};
      teacherAll[dateISO][baseTeacherId] = nextEntry.status;
      schoolStorage.setItem('rsr_teacher_attendance', JSON.stringify(teacherAll));
      window.dispatchEvent(new Event('rsr_teacher_attendance_updated'));
    }
  } catch (e) {
    console.error('Error saving staff check-in:', e);
  }
}

// Developer-only helper: clear attendance records for a specific date (staff and/or students)
export function clearAttendanceForDate(dateISO, { staff = true, students = true } = {}) {
  if (!dateISO) return;
  try {
    if (staff) {
      const checkIns = getStoredStaffCheckIns();
      if (checkIns && checkIns[dateISO]) {
        delete checkIns[dateISO];
        schoolStorage.setItem('rsr_staff_checkins', JSON.stringify(checkIns));
        window.dispatchEvent(new Event('rsr_staff_checkins_updated'));
      }
      const tAtt = getStoredTeacherAttendance();
      if (tAtt && tAtt[dateISO]) {
        delete tAtt[dateISO];
        schoolStorage.setItem('rsr_teacher_attendance', JSON.stringify(tAtt));
        window.dispatchEvent(new Event('rsr_teacher_attendance_updated'));
      }
    }
    if (students) {
      const sAtt = getStoredAttendance();
      if (sAtt && sAtt[dateISO]) {
        delete sAtt[dateISO];
        schoolStorage.setItem('rsr_attendance_records', JSON.stringify(sAtt));
        window.dispatchEvent(new Event('rsr_attendance_updated'));
      }
    }
  } catch (e) {
    console.error('Error clearing attendance for date:', e);
  }
}

// ============================================================================
// CAMBODIAN SCHOOL CALENDAR & PUBLIC HOLIDAYS STORE
// ============================================================================

const DEFAULT_CALENDAR_EVENTS = [
  { id: 'cal-1', date: '2026-10-05', title: 'ទិវាគ្រូបង្រៀនពិភពលោក', type: 'event', note: 'អបអរសាទរគុណគ្រូបង្រៀន' },
  { id: 'cal-2', date: '2026-11-01', title: 'បវេសនកាលឆ្នាំសិក្សា ២០២៦–២០២៧', type: 'academic', note: 'ថ្ងៃបើកទ្វារសាលារៀនផ្លូវការ' },
  { id: 'cal-3', date: '2026-11-09', title: 'ទិវាបុណ្យឯករាជ្យជាតិ', type: 'holiday', note: 'ថ្ងៃឈប់សម្រាកផ្លូវការ' },
  { id: 'cal-4', date: '2027-01-01', title: 'ទិវាចូលឆ្នាំសកល', type: 'holiday', note: 'ថ្ងៃឈប់សម្រាកផ្លូវការ' },
  { id: 'cal-5', date: '2027-01-07', title: 'ទិវាជ័យជម្នះលើរបបប្រល័យពូជសាសន៍', type: 'holiday', note: 'ថ្ងៃឈប់សម្រាកផ្លូវការ' },
  { id: 'cal-6', date: '2027-03-08', title: 'ទិវាអន្តរជាតិនារី', type: 'holiday', note: 'ថ្ងៃឈប់សម្រាកផ្លូវការ' },
  { id: 'cal-7', date: '2027-04-14', title: 'ពិធីបុណ្យចូលឆ្នាំថ្មីប្រពៃណីជាតិខ្មែរ', type: 'holiday', note: 'ថ្ងៃទី១៤–១៦ ខែមេសា' },
  { id: 'cal-8', date: '2027-05-01', title: 'ទិវាពលកម្មអន្តរជាតិ', type: 'holiday', note: 'ថ្ងៃឈប់សម្រាកផ្លូវការ' },
  { id: 'cal-9', date: '2027-06-01', title: 'ទិវាកុមារអន្តរជាតិ', type: 'event', note: 'កម្មវិធីអបអរសិស្សានុសិស្ស' }
];

export function getStoredCalendarEvents() {
  try {
    const saved = schoolStorage.getItem('rsr_calendar_events');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {
    console.error('Error loading calendar:', e);
  }
  return DEFAULT_CALENDAR_EVENTS;
}

export function saveStoredCalendarEvents(list) {
  try {
    const sorted = [...list].sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
    schoolStorage.setItem('rsr_calendar_events', JSON.stringify(sorted));
    window.dispatchEvent(new Event('rsr_calendar_updated'));
  } catch (e) {
    console.error('Error saving calendar:', e);
  }
}

export function addCalendarEvent(item) {
  const list = getStoredCalendarEvents();
  const rec = { id: `cal-${Date.now()}`, ...item };
  saveStoredCalendarEvents([...list, rec]);
  return rec;
}

export function deleteCalendarEvent(id) {
  saveStoredCalendarEvents(getStoredCalendarEvents().filter(e => e.id !== id));
}

// ============================================================================
// INTERNAL MESSAGES & REQUESTS STORE (Teacher <-> Director communication)
// ============================================================================

export function getStoredMessages() {
  try {
    const saved = schoolStorage.getItem('rsr_messages_list');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {
    console.error('Error loading messages:', e);
  }
  return [];
}

export function saveStoredMessages(list) {
  try {
    schoolStorage.setItem('rsr_messages_list', JSON.stringify(list));
    window.dispatchEvent(new Event('rsr_messages_updated'));
  } catch (e) {
    console.error('Error saving messages:', e);
  }
}

export function addMessage({ senderId, senderName, category, subject, body }) {
  const list = getStoredMessages();
  const item = {
    id: `msg-${Date.now()}`,
    senderId,
    senderName,
    category: category || 'general', // 'leave' | 'supply' | 'feedback' | 'general'
    subject: String(subject || '').trim(),
    body: String(body || '').trim(),
    status: 'pending', // 'pending' | 'resolved'
    reply: '',
    repliedBy: '',
    createdAt: new Date().toISOString()
  };
  saveStoredMessages([item, ...list]);
  return item;
}

export function replyToMessage(id, { reply, status = 'resolved', repliedBy }) {
  const next = getStoredMessages().map(m =>
    m.id === id ? { ...m, reply: String(reply || '').trim(), status, repliedBy, repliedAt: new Date().toISOString() } : m
  );
  saveStoredMessages(next);
}

export function deleteMessage(id) {
  saveStoredMessages(getStoredMessages().filter(m => m.id !== id));
}

// ============================================================================
// CLASSROOM SEATING CHART STORE (ប្លង់អង្គុយសិស្ស)
// Structure: { [classId]: { rows, cols, seats: { ["r-c"]: studentId } } }
// ============================================================================

export function getStoredSeating() {
  try {
    const saved = schoolStorage.getItem('rsr_seating_records');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch (e) {
    console.error('Error loading seating:', e);
  }
  return {};
}

export function saveClassSeating(classId, seatingObj) {
  try {
    const all = getStoredSeating();
    all[classId] = seatingObj;
    schoolStorage.setItem('rsr_seating_records', JSON.stringify(all));
    window.dispatchEvent(new Event('rsr_seating_updated'));
  } catch (e) {
    console.error('Error saving seating:', e);
  }
}

// Real-time event subscription helper for all school data stores
// Uses same-tab custom events + `storage` + BroadcastChannel so installed Shortcut App windows
// and open browser tabs stay 100% synchronized in real time.
const SCHOOL_SYNC_EVENTS = [
  'rsr_teachers_updated',
  'rsr_khmer_classes_updated',
  'rsr_foreign_classes_updated',
  'rsr_computer_classes_updated',
  'rsr_all_classes_updated',
  'rsr_students_updated',
  'rsr_attendance_updated',
  'rsr_teacher_attendance_updated',
  'rsr_staff_checkins_updated',
  'rsr_announcements_updated',
  'rsr_grades_updated',
  'rsr_term_results_updated',
  'rsr_timetables_updated',
  'rsr_tuition_updated',
  'rsr_agreements_updated',
  'rsr_plans_updated',
  'rsr_homework_updated',
  'rsr_teaching_logs_updated',
  'rsr_leave_requests_updated',
  'rsr_library_updated',
  'rsr_exams_updated',
  'rsr_calendar_updated',
  'rsr_messages_updated',
  'rsr_seating_updated',
  'rsr_settings_updated',
  'rsr_current_user_updated'
];

let schoolBroadcastChannel = null;
let broadcastBridgeInstalled = false;

function getSchoolBroadcastChannel() {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return null;
  if (!schoolBroadcastChannel) {
    try {
      schoolBroadcastChannel = new BroadcastChannel('rsr_school_sync');
    } catch {
      return null;
    }
  }
  return schoolBroadcastChannel;
}

function ensureBroadcastBridge() {
  if (broadcastBridgeInstalled || typeof window === 'undefined') return;
  broadcastBridgeInstalled = true;
  const ch = getSchoolBroadcastChannel();
  if (!ch) return;

  // Forward every local save event to other open Browser tabs & installed Shortcut App windows
  SCHOOL_SYNC_EVENTS.forEach(ev => {
    window.addEventListener(ev, () => {
      try {
        ch.postMessage({ type: ev, at: Date.now() });
      } catch { /* ignore */ }
    });
  });
}

export function subscribeToSchoolData(callback) {
  ensureBroadcastBridge();
  const events = [...SCHOOL_SYNC_EVENTS, 'storage'];
  events.forEach(ev => window.addEventListener(ev, callback));

  // Also listen directly on BroadcastChannel for 0ms cross-window updates
  let chListener = null;
  const ch = getSchoolBroadcastChannel();
  if (ch) {
    chListener = (msg) => {
      if (msg?.data?.type && SCHOOL_SYNC_EVENTS.includes(msg.data.type)) {
        callback();
      }
    };
    ch.addEventListener('message', chListener);
  }

  return () => {
    events.forEach(ev => window.removeEventListener(ev, callback));
    if (ch && chListener) {
      ch.removeEventListener('message', chListener);
    }
  };
}
