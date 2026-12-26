// Keeps this device and the Supabase database equal.
// - Edits are saved on the device at once and sent within a second. Offline edits wait here.
// - `shadow` remembers what the server last had for each record, which is how local edits,
//   deletions and conflicts are recognised.
import {
  COLLECTIONS, schoolStorage, writeFromSync, onLocalWrite, onStorageError, flushStorage, getMeta, setMeta
} from './schoolStorage';
import { splitCollection, joinCollection, merge3, same } from './syncCore';

const NAMES = Object.keys(COLLECTIONS);
const CLASS_COLLECTIONS = ['khmerClasses', 'foreignClasses', 'computerClasses'];
const TEACHER_READ_ONLY = new Set(['teachers', 'settings', 'announcements', 'calendar', 'tuition']);
const PAGE = 200;
const POLL_MS = 15000;
const FULL_PULL_MS = 24 * 3600 * 1000;
const BATCH_ITEMS = 50;
const BATCH_CHARS = 900000;

export function createSyncEngine({ supabase, role }) {
  let shadow = new Map(); // collection -> Map(id -> { rev, data, deleted })
  let cursor = 0;
  let lastFull = 0;
  let needFull = false;
  let running = null;
  let again = false;
  let timer = null;
  let stopped = false;
  const dirty = new Set(NAMES);
  const listeners = new Set();
  let state = { status: 'syncing', pending: true, lastSyncAt: null, message: '' };

  const setState = patch => {
    state = { ...state, ...patch };
    listeners.forEach(cb => cb(state));
  };
  const shadowOf = name => {
    if (!shadow.has(name)) shadow.set(name, new Map());
    return shadow.get(name);
  };
  const canPush = name => role !== 'teacher' || !TEACHER_READ_ONLY.has(name);
  const hasPending = () => [...dirty].some(canPush);

  /** Current records of a collection. If the local copy is lost, fall back to the last synced one. */
  const readItems = name => {
    const items = splitCollection(name, schoolStorage.getItem(COLLECTIONS[name].key));
    if (items) return items;
    const out = new Map();
    shadowOf(name).forEach((s, id) => { if (!s.deleted) out.set(id, s.data); });
    return out;
  };

  const writeItems = (name, items) => {
    const text = joinCollection(name, items);
    return text !== null && writeFromSync(COLLECTIONS[name].key, text);
  };

  /** Applies server rows. `isFull` means every readable record is present in `rows`. */
  function applyRows(rows, isFull = false) {
    const groups = new Map(NAMES.map(n => [n, []]));
    rows.forEach(r => groups.get(r.collection)?.push(r));
    const changedNames = [];

    groups.forEach((list, name) => {
      const sh = shadowOf(name);
      if (list.length === 0 && !(isFull && sh.size)) return;
      const items = readItems(name);
      let changed = schoolStorage.getItem(COLLECTIONS[name].key) === null && items.size > 0;

      list.forEach(row => {
        const id = row.item_id;
        const s = sh.get(id);
        if (s && s.rev >= row.rev && !isFull) return;
        const base = s && !s.deleted ? s.data : undefined;
        const local = items.get(id);

        if (row.deleted) {
          if (local !== undefined && !(s?.deleted && s.rev === row.rev)) {
            items.delete(id);
            changed = true;
          }
          sh.set(id, { rev: row.rev, deleted: true, data: null });
          return;
        }
        let next = row.data;
        if (local === undefined) {
          if (base !== undefined && same(base, row.data)) next = undefined; // deleted here, not yet sent
        } else if (!(base !== undefined && same(local, base))) {
          next = merge3(base, local, row.data);
        }
        if (next !== undefined && (local === undefined || !same(local, next))) {
          items.set(id, next);
          changed = true;
        }
        if (next === undefined || !same(next, row.data)) dirty.add(name);
        sh.set(id, { rev: row.rev, data: row.data });
      });

      if (isFull) {
        const seen = new Set(list.map(r => r.item_id));
        [...sh.keys()].forEach(id => {
          if (seen.has(id)) return;
          sh.delete(id); // no longer allowed to see it, for example a class given to another teacher
          if (items.delete(id)) changed = true;
        });
      }
      if (changed && writeItems(name, items)) changedNames.push(name);
    });

    // Every store is updated before any screen is told, because screens read several at once.
    changedNames.forEach(name => window.dispatchEvent(new Event(COLLECTIONS[name].event)));
    if (changedNames.some(n => CLASS_COLLECTIONS.includes(n))) {
      window.dispatchEvent(new Event('rsr_all_classes_updated'));
    }
  }

  const saveShadow = async () => {
    await flushStorage(); // records first, bookkeeping second: a crash in between is then harmless
    await setMeta('sync', { shadow, cursor, lastFull });
  };

  async function pull() {
    const isFull = needFull || !cursor || Date.now() - lastFull > FULL_PULL_MS;
    let since = isFull ? 0 : cursor;
    const rows = [];
    for (;;) {
      const { data, error } = await supabase
        .from('app_data')
        .select('collection,item_id,data,deleted,rev')
        .gt('rev', since)
        .order('rev')
        .limit(PAGE);
      if (error) throw error;
      rows.push(...data);
      if (data.length) since = data[data.length - 1].rev;
      if (data.length < PAGE) break;
    }
    if (stopped) return;
    const newClass =
      !isFull && role === 'teacher' &&
      rows.some(r => CLASS_COLLECTIONS.includes(r.collection) && !shadowOf(r.collection).has(r.item_id));
    if (rows.length || isFull) {
      applyRows(rows, isFull);
      cursor = Math.max(cursor, since);
      if (isFull) {
        lastFull = Date.now();
        needFull = false;
      }
      await saveShadow();
    }
    if (newClass) {
      needFull = true; // a newly assigned class also makes its older records visible
      await pull();
    }
  }

  function collectChanges(name) {
    const items = splitCollection(name, schoolStorage.getItem(COLLECTIONS[name].key));
    if (!items) return []; // nothing stored or unreadable: never treat that as "delete everything"
    const sh = shadowOf(name);
    const out = [];
    items.forEach((data, id) => {
      const s = sh.get(id);
      if (!s || s.deleted || !same(s.data, data)) {
        out.push({ collection: name, item_id: id, data, deleted: false, base_rev: s?.rev || 0 });
      }
    });
    sh.forEach((s, id) => {
      if (!s.deleted && !items.has(id)) {
        out.push({ collection: name, item_id: id, data: s.data, deleted: true, base_rev: s.rev });
      }
    });
    return out;
  }

  async function sendBatch(batch) {
    const { data, error } = await supabase.rpc('save_items', { p_items: batch });
    if (error) throw error;
    const conflicts = [];
    const denied = [];
    batch.forEach((it, i) => {
      const r = data[i];
      if (r.status === 'ok') {
        shadowOf(it.collection).set(
          it.item_id,
          it.deleted ? { rev: r.rev, deleted: true, data: null } : { rev: r.rev, data: it.data }
        );
      } else if (r.status === 'conflict') {
        conflicts.push({ collection: it.collection, item_id: it.item_id, data: r.data, deleted: r.deleted, rev: r.rev });
      } else {
        denied.push(it);
      }
    });
    if (conflicts.length) {
      conflicts.forEach(c => dirty.add(c.collection));
      applyRows(conflicts);
    }
    if (denied.length) {
      new Set(denied.map(d => d.collection)).forEach(name => {
        const items = readItems(name);
        denied.filter(d => d.collection === name).forEach(d => {
          const s = shadowOf(name).get(d.item_id);
          if (s && !s.deleted) items.set(d.item_id, s.data);
          else items.delete(d.item_id);
        });
        if (writeItems(name, items)) window.dispatchEvent(new Event(COLLECTIONS[name].event));
      });
      needFull = true;
      setState({ message: 'ទិន្នន័យខ្លះមិនបានរក្សាទុកទេ ព្រោះគណនីនេះគ្មានសិទ្ធិកែប្រែ។' });
    }
    await saveShadow();
  }

  async function push() {
    const names = [...dirty];
    dirty.clear();
    try {
      const changes = names.filter(canPush).flatMap(collectChanges);
      let batch = [];
      let size = 0;
      for (const change of changes) {
        const len = JSON.stringify(change).length;
        if (batch.length && (batch.length >= BATCH_ITEMS || size + len > BATCH_CHARS)) {
          await sendBatch(batch);
          batch = [];
          size = 0;
        }
        batch.push(change);
        size += len;
      }
      if (batch.length) await sendBatch(batch);
    } catch (err) {
      names.forEach(n => dirty.add(n));
      throw err;
    }
  }

  async function cycle() {
    setState({ status: 'syncing', pending: hasPending() });
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        setState({ status: navigator.onLine === false ? 'offline' : 'auth', pending: hasPending() });
        return;
      }
      for (let i = 0; i < 5 && !stopped; i++) {
        await pull();
        await push();
        if (!hasPending() && !needFull) break;
      }
      setState({ status: 'ok', pending: hasPending(), lastSyncAt: Date.now() });
    } catch (err) {
      console.error('Sync failed:', err);
      const offline = navigator.onLine === false || /fetch|network/i.test(String(err?.message));
      setState({ status: offline ? 'offline' : 'error', pending: hasPending() });
    }
  }

  /** Runs a sync now. Calls made while one is running share a single follow-up run. */
  function syncNow() {
    if (stopped) return Promise.resolve();
    if (running) {
      again = true;
      return running;
    }
    running = (async () => {
      do {
        again = false;
        await cycle();
      } while (again && !stopped);
      running = null;
    })();
    return running;
  }

  const schedule = ms => {
    clearTimeout(timer);
    timer = setTimeout(syncNow, ms);
  };
  const cleanups = [];

  return {
    async start() {
      const saved = await getMeta('sync');
      if (saved) ({ shadow, cursor, lastFull } = saved);
      cleanups.push(
        onLocalWrite(name => {
          dirty.add(name);
          if (!canPush(name)) return;
          setState({ pending: true });
          schedule(600);
        }),
        onStorageError(() =>
          setState({ message: 'ឧបករណ៍នេះមិនអាចរក្សាទុកទិន្នន័យបានទេ។ សូមពិនិត្យទំហំផ្ទុក ហើយកុំបិទទំព័រមុនពេល Sync រួច។' })
        )
      );
      const wake = () => { if (document.visibilityState === 'visible') schedule(0); };
      const poll = setInterval(() => { if (document.visibilityState === 'visible' || hasPending()) syncNow(); }, POLL_MS);
      window.addEventListener('online', wake);
      document.addEventListener('visibilitychange', wake);
      cleanups.push(
        () => clearInterval(poll),
        () => window.removeEventListener('online', wake),
        () => document.removeEventListener('visibilitychange', wake)
      );
      await syncNow();
      return state;
    },
    stop() {
      stopped = true;
      clearTimeout(timer);
      cleanups.forEach(fn => fn());
    },
    syncNow,
    getState: () => state,
    clearMessage: () => setState({ message: '' }),
    subscribe(cb) {
      listeners.add(cb);
      cb(state);
      return () => listeners.delete(cb);
    }
  };
}
