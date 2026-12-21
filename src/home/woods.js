// Clearing the Whispering Woods (maps/forest.js), together. Walk up to a
// tree and swing (Space, or tap it) a few times; it falls, gives wood (for
// building rooms, see rooms.js), and the ground becomes yours to decorate.
// Each of you can fell a few trees a day, so the woods open up over a week
// or so of playing together, not in one go.
//
// Save: 'felled' → tree id = { by, at }; 'chops' → `${day}|${name}` = { n };
// counter 'wood'.

import { todayKey } from '../core/catalog.js';

export const SWINGS = 3;          // swings to fell a tree
export const CHOPS_PER_DAY = 4;   // trees each of you can fell a day
export const WOOD_PER_TREE = 4;

export const isFelled = (store, id) => !!store.get('felled', id);
export const chopsToday = (store, name) => store.get('chops', `${todayKey()}|${name}`)?.n || 0;

/** Fell a tree. Returns { error } or { wood, bonus: { coins?, tokens? } }. */
export function fellTree(session, tree) {
  const { store } = session, me = session.profile.name || 'You';
  if (isFelled(store, tree.id)) return { error: 'gone' };
  const done = chopsToday(store, me);
  if (done >= CHOPS_PER_DAY) return { error: 'tired' };
  store.put('felled', tree.id, { by: me, at: Date.now() });
  store.put('chops', `${todayKey()}|${me}`, { n: done + 1 });
  store.add('wood', WOOD_PER_TREE);
  // now and then something hides in the tree
  const r = hash(`${session.code}|${tree.id}`) % 100;
  const bonus = r < 6 ? { tokens: 1 } : r < 18 ? { coins: 25 } : null;
  if (bonus?.tokens) store.add('tokens', bonus.tokens);
  if (bonus?.coins) store.add('coins', bonus.coins);
  return { wood: WOOD_PER_TREE, bonus, left: CHOPS_PER_DAY - done - 1 };
}

function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
