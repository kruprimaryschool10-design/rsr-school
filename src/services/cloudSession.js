// Sign-in, sign-out, staff accounts, and starting the sync engine.
import { supabase, isCloudConfigured, usernameToEmail } from './supabaseClient';
import { createSyncEngine } from './syncEngine';
import { schoolStorage, clearStorage, getMeta, setMeta } from './schoolStorage';
import { leaveWhenAllSent } from '../moved';
import { INITIAL_TEACHERS, getStoredTeachers, saveStoredTeachers } from '../data/schoolData';

let engine = null;
let releaseLock = null;
let leaving = false;
const stateListeners = new Set();
let syncState = { status: 'syncing', pending: false, lastSyncAt: null, message: '' };

const emit = next => {
  syncState = next;
  stateListeners.forEach(cb => cb(next));
};

export function subscribeSyncState(cb) {
  stateListeners.add(cb);
  cb(syncState);
  return () => stateListeners.delete(cb);
}
export const syncNow = () => engine?.syncNow();
export const clearSyncMessage = () => engine?.clearMessage();

/** Several tabs may be open; only one of them talks to the server. Resolves after its first sync. */
function startEngine(role) {
  if (engine) return Promise.resolve(syncState);
  return new Promise(resolve => {
    const run = async () => {
      engine = createSyncEngine({ supabase, role });
      engine.subscribe(emit);
      engine.subscribe(leaveWhenAllSent);
      const first = await engine.start();
      if (role === 'developer' && first.status === 'ok' && !schoolStorage.getItem('rsr_teachers_list')) {
        saveStoredTeachers(INITIAL_TEACHERS);
      }
      resolve(first);
    };
    if (!navigator.locks) {
      run();
      return;
    }
    navigator.locks.request('rsr-school-sync', () => {
      const held = new Promise(release => { releaseLock = release; });
      run();
      return held;
    });
    setTimeout(() => {
      if (engine) return;
      emit({ status: 'ok', pending: false, lastSyncAt: null, message: '' }); // another tab is syncing
      resolve(syncState);
    }, 2000);
  });
}

function stopEngine() {
  engine?.stop();
  engine = null;
  releaseLock?.();
  releaseLock = null;
}

/** The school year for the sign-in page, before anyone has signed in. Null when it cannot be read. */
export async function fetchSchoolYear() {
  if (!isCloudConfigured) return null;
  try {
    const { data, error } = await supabase.rpc('school_year');
    return error ? null : data || null;
  } catch {
    return null; // offline: the page keeps the year it already shows
  }
}

async function fetchStaff() {
  const { data, error } = await supabase.rpc('my_staff');
  if (error) throw error;
  return data?.[0] || null;
}

function toAppUser(staff) {
  const t = getStoredTeachers().find(x => x.id === staff.app_id);
  if (!t) return null;
  const isDeveloper = Boolean(t.isDeveloper || t.role === 'Developer');
  const isDirector = !isDeveloper && Boolean(t.isDirector);
  return {
    id: t.id,
    username: t.username,
    role: isDeveloper ? 'developer' : isDirector ? 'director' : 'teacher',
    isDeveloper,
    isDirector,
    isCreator: isDeveloper || Boolean(t.isCreator),
    canSwitchDeveloper: isDeveloper || Boolean(t.canSwitchDeveloper),
    name: t.name,
    englishName: t.englishName || '',
    classRole: t.classRole,
    shiftType: t.shiftType,
    photo: t.photo || null
  };
}

const fail = message => { throw new Error(message); };
const NO_INTERNET = 'មិនអាចភ្ជាប់អ៊ីនធឺណិតបានទេ។ សូមពិនិត្យអ៊ីនធឺណិត រួចព្យាយាមម្តងទៀត។';

export async function signIn(username, password) {
  if (!isCloudConfigured) fail('វេបសាយនេះមិនទាន់បានភ្ជាប់ Database នៅឡើយទេ។ សូមទាក់ទងអ្នកគ្រប់គ្រងប្រព័ន្ធ។');
  const { data, error } = await supabase.auth.signInWithPassword({ email: usernameToEmail(username), password });
  if (error) {
    if (error.code === 'invalid_credentials' || error.status === 400) {
      fail('ឈ្មោះអ្នកប្រើប្រាស់ ឬលេខសម្ងាត់មិនត្រឹមត្រូវទេ!');
    }
    if (error.status === 429) fail('អ្នកបានព្យាយាមច្រើនដងពេក។ សូមរង់ចាំបន្តិច រួចព្យាយាមម្តងទៀត។');
    fail(NO_INTERNET);
  }
  return enterApp(data.user);
}

const QR_PREFIX = 'RSR-LOGIN:';

/** Signs in with the text of a staff QR code. The code is swapped for a one-time sign-in token. */
export async function signInWithQr(text) {
  if (!isCloudConfigured) fail('វេបសាយនេះមិនទាន់បានភ្ជាប់ Database នៅឡើយទេ។ សូមទាក់ទងអ្នកគ្រប់គ្រងប្រព័ន្ធ។');
  const code = String(text || '').trim();
  if (!code.startsWith(QR_PREFIX)) fail('នេះមិនមែនជា QR ចូលគណនីទេ។ សូមប្រើ QR ចូលគណនីដែលសាលាបានផ្តល់ឱ្យ។');
  const { data: tokenHash, error } = await supabase.rpc('qr_sign_in', { p_code: code.slice(QR_PREFIX.length) });
  if (error) fail(NO_INTERNET);
  if (!tokenHash) fail('QR នេះប្រើមិនបានទៀតទេ។ សូមសុំ QR ថ្មីពីនាយកសាលា ឬចូលដោយលេខសម្ងាត់។');
  const { data, error: signInError } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: 'magiclink' });
  if (signInError || !data?.user) {
    if (signInError?.status === 429) fail('អ្នកបានព្យាយាមច្រើនដងពេក។ សូមរង់ចាំបន្តិច រួចព្យាយាមម្តងទៀត។');
    fail('មិនអាចចូលដោយ QR បានទេ។ សូមស្កេនម្តងទៀត ឬចូលដោយលេខសម្ងាត់។');
  }
  return enterApp(data.user);
}

/** Opens the school data for a person who has just signed in. */
async function enterApp(user) {
  try {
    const staff = await fetchStaff();
    if (!staff) fail('គណនីនេះមិនមានសិទ្ធិប្រើប្រព័ន្ធទេ។ សូមទាក់ទងនាយកសាលា។');
    const owner = await getMeta('userId');
    if (owner && owner !== user.id) await clearStorage(); // another person used this device
    await setMeta('userId', user.id);
    await setMeta('staff', staff);
    const first = await startEngine(staff.role);
    if (first.status !== 'ok') fail(NO_INTERNET);
    return toAppUser(staff) || fail('រកមិនឃើញព័ត៌មានបុគ្គលិករបស់គណនីនេះទេ។ សូមទាក់ទងនាយកសាលា។');
  } catch (err) {
    leaving = true;
    stopEngine();
    await supabase.auth.signOut({ scope: 'local' });
    leaving = false;
    throw /[\u1780-\u17FF]/.test(err.message) ? err : new Error(NO_INTERNET);
  }
}

/** True when this device was signed in properly, so the app may open even without internet. */
export async function hasSavedSession() {
  return isCloudConfigured && Boolean(await getMeta('userId')) && Boolean(await getMeta('staff'));
}

export async function resumeSession() {
  let staff = await getMeta('staff');
  try {
    const { data } = await supabase.auth.getSession();
    if (data.session) {
      const fresh = await fetchStaff();
      if (fresh) {
        staff = fresh;
        await setMeta('staff', fresh);
      }
    }
  } catch { /* offline: use the saved role */ }
  await startEngine(staff.role);
}

/** Returns false when unsent changes exist and the person chose to stay. */
export async function signOut() {
  if (engine) {
    await engine.syncNow();
    if (
      engine.getState().pending &&
      !window.confirm('មានទិន្នន័យមិនទាន់បានផ្ញើទៅ Database ទេ។ បើចាកចេញឥឡូវ ទិន្នន័យនោះនឹងបាត់។ តើអ្នកចង់ចាកចេញមែនទេ?')
    ) return false;
  }
  leaving = true;
  stopEngine();
  await supabase.auth.signOut({ scope: 'local' });
  localStorage.removeItem('rsr_current_user');
  await clearStorage();
  leaving = false;
  return true;
}

/** Calls back when the server ends the session, for example after a password change. */
export function onSessionEnded(cb) {
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange(event => {
    if (event !== 'SIGNED_OUT' || leaving) return;
    const unsent = engine?.getState().pending;
    stopEngine();
    // Unsent work stays on the device until the same person signs in again.
    setTimeout(async () => {
      if (!unsent) await clearStorage();
      cb();
    }, 0);
  });
  return () => data.subscription.unsubscribe();
}

export const hasUnsentChanges = () => Boolean(engine?.getState().pending);

// ---- staff accounts --------------------------------------------------------

const ACCOUNT_ERRORS = {
  DENIED: 'គណនីនេះគ្មានសិទ្ធិធ្វើការនេះទេ។',
  BAD_USERNAME: 'Username ត្រូវមាន ៣ ដល់ ៤០ តួ ហើយប្រើតែអក្សរអង់គ្លេសតូច លេខ និង . _ -',
  WEAK_PASSWORD: 'លេខសម្ងាត់ត្រូវមានយ៉ាងតិច ៨ តួ។',
  USERNAME_TAKEN: 'Username នេះមានគេប្រើរួចហើយ។',
  PASSWORD_REQUIRED: 'បុគ្គលិកនេះមិនទាន់មានគណនីចូលទេ។ សូមដាក់លេខសម្ងាត់។',
  NO_ACCOUNT: 'បុគ្គលិកនេះមិនទាន់មានគណនីចូលទេ។ សូមដាក់លេខសម្ងាត់ជាមុនសិន។',
  OWN_ROLE: 'អ្នកមិនអាចប្តូរតួនាទីរបស់ខ្លួនឯងបានទេ។',
  OWN_ACCOUNT: 'អ្នកមិនអាចលុបគណនីរបស់ខ្លួនឯងបានទេ។'
};

function accountError(error) {
  const code = Object.keys(ACCOUNT_ERRORS).find(c => String(error.message).includes(c));
  return new Error(code ? ACCOUNT_ERRORS[code] : NO_INTERNET);
}

const accountRole = t =>
  t.isDeveloper || t.role === 'Developer' || t.canSwitchDeveloper ? 'developer' : t.isDirector ? 'director' : 'teacher';

/** Creates or updates a login. The password goes only to Supabase Auth and is never stored by the app. */
export async function saveStaffAccount(teacher, password) {
  const { error } = await supabase.rpc('save_staff_account', {
    p_app_id: teacher.id,
    p_username: teacher.username,
    p_role: accountRole(teacher),
    p_password: password || null
  });
  if (error) throw accountError(error);
}

/** Makes a new sign-in QR for a staff member and returns its text. Any earlier QR stops working. */
export async function issueStaffQr(appId) {
  const { data, error } = await supabase.rpc('issue_staff_qr', { p_app_id: appId });
  if (error) throw accountError(error);
  return QR_PREFIX + data;
}

export async function cancelStaffQr(appId) {
  const { error } = await supabase.rpc('cancel_staff_qr', { p_app_id: appId });
  if (error) throw accountError(error);
}

export async function deleteStaffAccount(appId) {
  const { error } = await supabase.rpc('delete_staff_account', { p_app_id: appId });
  if (error) throw accountError(error);
}

/** Ids of staff who can sign in, or null when it cannot be checked now. */
export async function listAccountIds() {
  const { data, error } = await supabase.from('staff').select('app_id');
  return error ? null : new Set(data.map(r => r.app_id));
}

// ---- library files ---------------------------------------------------------

const bucket = () => supabase.storage.from('library');

export async function uploadLibraryFile(ownerId, id, file) {
  const { error } = await bucket().upload(`${ownerId}/${id}`, file, {
    contentType: file.type || 'application/octet-stream',
    upsert: false
  });
  if (error) throw new Error('មិនអាចផ្ញើឯកសារទៅ Database បានទេ។ សូមពិនិត្យអ៊ីនធឺណិត រួចព្យាយាមម្តងទៀត។');
}

export async function downloadLibraryFile(ownerId, id) {
  const { data, error } = await bucket().download(`${ownerId}/${id}`);
  return error ? null : data;
}

export async function removeLibraryFile(ownerId, id) {
  await bucket().remove([`${ownerId}/${id}`]);
}
