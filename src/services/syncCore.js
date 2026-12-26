// Pure helpers for syncEngine.js: no browser or network access here.
import { COLLECTIONS } from './schoolStorage';

const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);

/** JSON text with sorted keys, so the same content always compares equal. */
export function canonical(v) {
  if (Array.isArray(v)) return `[${v.map(x => canonical(x === undefined ? null : x)).join(',')}]`;
  if (isObj(v)) {
    return `{${Object.keys(v)
      .filter(k => v[k] !== undefined)
      .sort()
      .map(k => `${JSON.stringify(k)}:${canonical(v[k])}`)
      .join(',')}}`;
  }
  return JSON.stringify(v);
}

export const same = (a, b) => canonical(a ?? null) === canonical(b ?? null);

/** Splits one stored collection into separately synced records. Returns null if it is unreadable. */
export function splitCollection(name, text) {
  if (text === null || text === undefined) return null;
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  const def = COLLECTIONS[name];
  const out = new Map();

  if (def.kind === 'single') {
    if (!isObj(value)) return null;
    out.set('default', value);
    return out;
  }
  if (def.kind === 'list') {
    if (!Array.isArray(value)) return null;
    value.forEach(item => {
      if (item && item.id) out.set(String(item.id), item);
    });
    return out;
  }
  if (!isObj(value)) return null;
  const walk = (node, path) => {
    const depth = typeof def.depth === 'function' ? def.depth(path) : def.depth;
    if (path.length > 0 && path.length === depth) {
      if (node !== null && node !== undefined) out.set(path.join('|'), node);
      return;
    }
    if (isObj(node)) Object.keys(node).forEach(k => walk(node[k], [...path, k]));
  };
  walk(value, []);
  return out;
}

const text = v => String(v ?? '');
const byIdAsc = (a, b) => text(a.id).localeCompare(text(b.id), undefined, { numeric: true });
const SORTERS = {
  idAsc: byIdAsc,
  idDesc: (a, b) => byIdAsc(b, a),
  newest: (a, b) => text(b.createdAt).localeCompare(text(a.createdAt)) || byIdAsc(b, a),
  date: (a, b) => text(a.date).localeCompare(text(b.date)) || byIdAsc(a, b)
};

export function joinCollection(name, items) {
  const def = COLLECTIONS[name];
  if (def.kind === 'single') return items.has('default') ? JSON.stringify(items.get('default')) : null;
  if (def.kind === 'list') return JSON.stringify([...items.values()].sort(SORTERS[def.order]));
  const root = {};
  items.forEach((value, id) => {
    const path = id.split('|');
    let node = root;
    path.slice(0, -1).forEach(k => {
      if (!isObj(node[k])) node[k] = {};
      node = node[k];
    });
    node[path[path.length - 1]] = value;
  });
  return JSON.stringify(root);
}

const isIdList = v => Array.isArray(v) && v.every(x => isObj(x) && x.id);

/**
 * Combines two people's edits of the same record. `base` is what both started from.
 * Different fields and different students are both kept; for the same field, `mine` wins.
 */
export function merge3(base, mine, theirs) {
  if (same(mine, theirs) || same(base, mine)) return theirs;
  if (same(base, theirs)) return mine;

  if (isObj(mine) && isObj(theirs)) {
    const b = isObj(base) ? base : {};
    const out = {};
    new Set([...Object.keys(theirs), ...Object.keys(mine)]).forEach(k => {
      const inMine = mine[k] !== undefined;
      const inTheirs = theirs[k] !== undefined;
      if (inMine && inTheirs) out[k] = merge3(b[k], mine[k], theirs[k]);
      else if (inMine) {
        if (b[k] === undefined || !same(b[k], mine[k])) out[k] = mine[k]; // added or edited by me
      } else if (b[k] === undefined || !same(b[k], theirs[k])) out[k] = theirs[k];
    });
    return out;
  }

  if (isIdList(mine) && isIdList(theirs) && (mine.length || theirs.length)) {
    const toMap = list => new Map((isIdList(list) ? list : []).map(x => [x.id, x]));
    const b = toMap(base);
    const m = toMap(mine);
    const t = toMap(theirs);
    const out = [];
    m.forEach((item, id) => {
      if (t.has(id)) out.push(merge3(b.get(id), item, t.get(id)));
      else if (!b.has(id) || !same(b.get(id), item)) out.push(item);
    });
    t.forEach((item, id) => {
      if (!m.has(id) && (!b.has(id) || !same(b.get(id), item))) out.push(item);
    });
    return out;
  }
  return mine;
}
