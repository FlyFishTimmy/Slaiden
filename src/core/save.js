// Shared save for the two of you, built so it can always be merged.
//
// You may play at different times, alone, then reconnect. A plain "newest save
// wins" would wipe one person's progress, so the save is made of pieces that
// merge without conflicts:
//
// - Counters (coins, tokens, items): every device only ever increases its own
//   "in" and "out" totals. Merging takes the max per device; the balance is
//   sum(in) - sum(out). Nothing earned on either side is ever lost.
// - Entities (pets, furniture): a map of id -> { t, by, data }. Merging keeps
//   the newest version of each record; removal is a record with data = null.
//
// Each browser keeps a copy in localStorage; peers exchange whole saves on
// connect and after every change, and both converge to the same merged save.

export const SAVE_VERSION = 1;
const DEVICE_KEY = 'slaiden.device';

export function deviceId() {
  // In ?test mode two tabs of one browser play as two people, so each tab needs its own id.
  const testMode = typeof location !== 'undefined' && new URLSearchParams(location.search).has('test');
  const storage = testMode ? sessionStorage : localStorage;
  let id = storage.getItem(DEVICE_KEY);
  if (!id) {
    id = crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2);
    storage.setItem(DEVICE_KEY, id);
  }
  return id;
}

export function emptySave() {
  return { v: SAVE_VERSION, counters: {}, entities: {} };
}

/** What a brand-new room starts with. Fixed "gift" keys, so merging two fresh saves never doubles it. */
export function starterSave() {
  const s = emptySave();
  s.counters.coins = { in: { gift: 100 }, out: {} };
  s.counters.tokens = { in: { gift: 3 }, out: {} };
  s.entities.pets = {
    mochi: { t: 1, by: 'gift', data: { species: 'mochi', name: 'Mochi', rarity: 'Common', traits: ['Sleepy'], bond: 1 } },
  };
  return s;
}

const isNum = (n) => typeof n === 'number' && Number.isFinite(n) && n >= 0;
const isObj = (o) => o && typeof o === 'object' && !Array.isArray(o);

/** Drops anything malformed (a save from a peer is input we don't control). */
export function sanitize(raw) {
  const out = emptySave();
  if (!isObj(raw)) return out;
  if (isObj(raw.counters)) {
    for (const [name, c] of Object.entries(raw.counters)) {
      if (!isObj(c)) continue;
      const clean = { in: {}, out: {} };
      for (const side of ['in', 'out']) {
        if (!isObj(c[side])) continue;
        for (const [dev, n] of Object.entries(c[side])) if (isNum(n)) clean[side][dev] = Math.floor(n);
      }
      out.counters[name] = clean;
    }
  }
  if (isObj(raw.entities)) {
    for (const [type, map] of Object.entries(raw.entities)) {
      if (!isObj(map)) continue;
      out.entities[type] = {};
      for (const [id, rec] of Object.entries(map)) {
        if (isObj(rec) && isNum(rec.t) && typeof rec.by === 'string' && (rec.data === null || isObj(rec.data))) {
          out.entities[type][id] = { t: rec.t, by: rec.by, data: rec.data };
        }
      }
    }
  }
  return out;
}

const newer = (a, b) => a.t > b.t || (a.t === b.t && a.by > b.by);

/** Merges b into a. Returns { save, changed } where changed means a was missing something. */
export function merge(a, b) {
  const save = JSON.parse(JSON.stringify(a));
  let changed = false;
  for (const [name, c] of Object.entries(b.counters)) {
    const mine = (save.counters[name] ||= { in: {}, out: {} });
    for (const side of ['in', 'out']) {
      for (const [dev, n] of Object.entries(c[side])) {
        if (!(mine[side][dev] >= n)) { mine[side][dev] = n; changed = true; }
      }
    }
  }
  for (const [type, map] of Object.entries(b.entities)) {
    const mine = (save.entities[type] ||= {});
    for (const [id, rec] of Object.entries(map)) {
      if (!mine[id] || newer(rec, mine[id])) { mine[id] = rec; changed = true; }
    }
  }
  return { save, changed };
}

export function balance(save, name) {
  const c = save.counters[name];
  if (!c) return 0;
  const sum = (o) => Object.values(o).reduce((a, n) => a + n, 0);
  return sum(c.in) - sum(c.out);
}

/**
 * The live shared save for one room: loads the local copy, syncs with the
 * partner over `net.save`, and persists every change.
 */
export function createStore(code, net) {
  const key = `slaiden.save.${code}`;
  const me = deviceId();
  const listeners = new Set();
  // A copy that won't read (cut off mid-write, say) is kept aside, never thrown away, and the
  // game starts from what your partner and the cloud have instead of refusing to load.
  let local = null;
  try { local = JSON.parse(localStorage.getItem(key) || 'null'); }
  catch (err) {
    console.warn('local save unreadable, kept aside', err);
    try { localStorage.setItem(`${key}.unreadable.${Date.now()}`, localStorage.getItem(key)); } catch { /* no room to keep it */ }
  }
  let save = merge(starterSave(), sanitize(local)).save;

  // If this browser runs out of storage space, keep playing: your partner and the cloud still have it all.
  let warnedFull = false;
  const persist = () => {
    try { localStorage.setItem(key, JSON.stringify(save)); }
    catch (err) {
      console.warn('could not keep the save in this browser', err);
      if (!warnedFull) { warnedFull = true; store.onFull?.(); }
    }
  };
  const notify = () => { for (const fn of listeners) fn(store); };
  const broadcast = () => {
    try { Promise.resolve(net.save.send(save)).catch((err) => console.warn('save sync failed', err)); }
    catch (err) { console.warn('save sync failed', err); }
  };

  const counter = (name) => (save.counters[name] ||= { in: {}, out: {} });

  const store = {
    get save() { return save; },
    onChange(fn) { listeners.add(fn); fn(store); return () => listeners.delete(fn); },
    /** Merges a save from elsewhere (a backup file) in, exactly like a partner's copy: nothing newer is lost. */
    absorb(raw) {
      const result = merge(save, sanitize(raw));
      if (result.changed) { save = result.save; commit(); }
      return result.changed;
    },

    balance(name) { return balance(save, name); },

    add(name, n = 1) {
      if (!(n > 0)) return;
      const c = counter(name);
      c.in[me] = (c.in[me] || 0) + Math.floor(n);
      commit();
    },

    /** Spends n of a counter; returns false (and changes nothing) if there isn't enough. */
    spend(name, n = 1) {
      if (!(n > 0) || balance(save, name) < n) return false;
      const c = counter(name);
      c.out[me] = (c.out[me] || 0) + Math.floor(n);
      commit();
      return true;
    },

    list(type) {
      return Object.entries(save.entities[type] || {})
        .filter(([, rec]) => rec.data)
        .map(([id, rec]) => ({ id, ...rec.data }));
    },

    get(type, id) { return save.entities[type]?.[id]?.data || null; },

    put(type, id, data) {
      const map = (save.entities[type] ||= {});
      const prev = map[id];
      map[id] = { t: Math.max(Date.now(), (prev?.t || 0) + 1), by: me, data };
      commit();
    },

    remove(type, id) { if (this.get(type, id)) this.put(type, id, null); },
  };

  function commit() {
    persist();
    broadcast();
    notify();
  }

  net.save.onMessage((raw) => {
    const result = merge(save, sanitize(raw));
    if (!result.changed) return;
    save = result.save;
    persist();
    notify();
  });
  // Whenever someone arrives, hand them our copy; they do the same, and both converge.
  net.room.onUserJoin(() => broadcast());

  persist();
  broadcast();
  return store;
}
