// Holds every school record in memory (so screens can read it instantly) and keeps a copy in
// IndexedDB, which has room for far more than localStorage's 5 MB. The permanent copy lives in
// Supabase; see syncEngine.js.

export const COLLECTIONS = {
  // kind 'list': array of records with an id. kind 'tree': nested objects, `depth` levels of keys.
  teachers: { key: 'rsr_teachers_list', event: 'rsr_teachers_updated', kind: 'list', order: 'idDesc' },
  settings: { key: 'rsr_school_settings', event: 'rsr_settings_updated', kind: 'single' },
  khmerClasses: { key: 'rsr_khmer_classes_list', event: 'rsr_khmer_classes_updated', kind: 'list', order: 'idAsc' },
  foreignClasses: { key: 'rsr_foreign_classes_list', event: 'rsr_foreign_classes_updated', kind: 'list', order: 'idAsc' },
  computerClasses: { key: 'rsr_computer_classes_list', event: 'rsr_computer_classes_updated', kind: 'list', order: 'idAsc' },
  attendance: { key: 'rsr_attendance_records', event: 'rsr_attendance_updated', kind: 'tree', depth: 2 },
  teacherAttendance: { key: 'rsr_teacher_attendance', event: 'rsr_teacher_attendance_updated', kind: 'tree', depth: 2 },
  staffCheckIns: { key: 'rsr_staff_checkins', event: 'rsr_staff_checkins_updated', kind: 'tree', depth: 2 },
  announcements: { key: 'rsr_announcements', event: 'rsr_announcements_updated', kind: 'list', order: 'newest' },
  grades: { key: 'rsr_grades_records', event: 'rsr_grades_updated', kind: 'tree', depth: 2 },
  termResults: { key: 'rsr_term_results', event: 'rsr_term_results_updated', kind: 'tree', depth: 2 },
  timetables: { key: 'rsr_timetables_records', event: 'rsr_timetables_updated', kind: 'tree', depth: 1 },
  tuition: { key: 'rsr_tuition_records', event: 'rsr_tuition_updated', kind: 'tree', depth: 2 },
  agreements: {
    key: 'rsr_agreements_records', event: 'rsr_agreements_updated', kind: 'tree',
    depth: path => (path[0] === 'teacherDirector' ? 2 : 3)
  },
  plans: { key: 'rsr_plans_records', event: 'rsr_plans_updated', kind: 'tree', depth: 3 },
  homework: { key: 'rsr_homework_list', event: 'rsr_homework_updated', kind: 'list', order: 'newest' },
  teachingLogs: { key: 'rsr_teaching_logs', event: 'rsr_teaching_logs_updated', kind: 'list', order: 'newest' },
  leaveRequests: { key: 'rsr_leave_requests', event: 'rsr_leave_requests_updated', kind: 'list', order: 'newest' },
  library: { key: 'rsr_library_items', event: 'rsr_library_updated', kind: 'list', order: 'newest' },
  exams: { key: 'rsr_exams_list', event: 'rsr_exams_updated', kind: 'list', order: 'newest' },
  calendar: { key: 'rsr_calendar_events', event: 'rsr_calendar_updated', kind: 'list', order: 'date' },
  messages: { key: 'rsr_messages_list', event: 'rsr_messages_updated', kind: 'list', order: 'newest' },
  seating: { key: 'rsr_seating_records', event: 'rsr_seating_updated', kind: 'tree', depth: 1 }
};

export const KEY_TO_COLLECTION = Object.fromEntries(
  Object.entries(COLLECTIONS).map(([name, def]) => [def.key, name])
);

const mem = new Map();
const writeListeners = new Set();
const errorListeners = new Set();

// ---- IndexedDB -------------------------------------------------------------

let dbPromise = null;
function openDb() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open('rsr_school_data', 1);
      req.onupgradeneeded = () => {
        req.result.createObjectStore('data');
        req.result.createObjectStore('meta');
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

async function idb(store, mode, fn) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const req = fn(tx.objectStore(store));
    tx.oncomplete = () => resolve(req?.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export const getMeta = key => idb('meta', 'readonly', s => s.get(key));
export const setMeta = (key, value) => idb('meta', 'readwrite', s => s.put(value, key));

// ---- other tabs of the same browser ----------------------------------------

const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('rsr_school_storage');
if (channel) {
  channel.onmessage = async ({ data }) => {
    if (data?.cleared) {
      window.location.reload();
      return;
    }
    const name = KEY_TO_COLLECTION[data?.key];
    if (!name) return;
    const value = await idb('data', 'readonly', s => s.get(data.key));
    if (value === undefined || mem.get(data.key) === value) return;
    mem.set(data.key, value);
    writeListeners.forEach(cb => cb(name));
    window.dispatchEvent(new Event(COLLECTIONS[name].event));
  };
}

const pendingWrites = new Set();
function persist(key, value) {
  const job = idb('data', 'readwrite', s => s.put(value, key))
    .then(() => channel?.postMessage({ key }))
    .catch(err => {
      console.error('Could not keep a local copy:', err);
      errorListeners.forEach(cb => cb(err));
    })
    .finally(() => pendingWrites.delete(job));
  pendingWrites.add(job);
}

/** Resolves once everything written so far is on disk. */
export const flushStorage = () => Promise.all([...pendingWrites]);

// ---- API -------------------------------------------------------------------

/** Loads the local copy. Must finish before React renders. */
export async function hydrateStorage() {
  const db = await openDb();
  await new Promise((resolve, reject) => {
    const req = db.transaction('data').objectStore('data').openCursor();
    req.onsuccess = () => {
      const cur = req.result;
      if (!cur) return resolve();
      mem.set(cur.key, cur.value);
      cur.continue();
    };
    req.onerror = () => reject(req.error);
  });
}

/** Same shape as localStorage, for school records only. */
export const schoolStorage = {
  getItem: key => (mem.has(key) ? mem.get(key) : null),
  setItem(key, value) {
    const text = String(value);
    if (mem.get(key) === text) return;
    mem.set(key, text);
    persist(key, text);
    if (KEY_TO_COLLECTION[key]) writeListeners.forEach(cb => cb(KEY_TO_COLLECTION[key]));
  }
};

/** Used by the sync engine: stores a value without marking it as a local edit. */
export function writeFromSync(key, value) {
  if (mem.get(key) === value) return false;
  mem.set(key, value);
  persist(key, value);
  return true;
}

export function onLocalWrite(cb) {
  writeListeners.add(cb);
  return () => writeListeners.delete(cb);
}

export function onStorageError(cb) {
  errorListeners.add(cb);
  return () => errorListeners.delete(cb);
}

export function storageBytes() {
  let bytes = 0;
  mem.forEach(v => { bytes += v.length; });
  return bytes;
}

export async function clearStorage() {
  mem.clear();
  await idb('data', 'readwrite', s => s.clear());
  await idb('meta', 'readwrite', s => s.clear());
  indexedDB.deleteDatabase('rsr_library_cache_db'); // cached library files
  channel?.postMessage({ cleared: true });
}
