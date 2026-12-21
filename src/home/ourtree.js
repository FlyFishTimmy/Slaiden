// Our Tree: it only grows on days you've BOTH watered it. Each such day is
// one step; enough steps and it reaches a new stage (a reward each time).
// Missing days never shrink it, it only breaks the streak.
//
// Save: 'treewater' → `${day}|${name}` = { name, day, at } (one record per
// person per day, so two people watering at the same moment never clash),
// and 'treeprize' → stage = { by, at } so each stage's reward is given once.
// Days are the shared UTC day (todayKey), like the rest of the game.

import { todayKey } from '../core/catalog.js';

export const STAGES = [
  { at: 0, name: 'a little seed' },
  { at: 1, name: 'a sprout' },
  { at: 3, name: 'a sapling' },
  { at: 7, name: 'a young tree' },
  { at: 14, name: 'a big tree' },
  { at: 30, name: 'a blossoming tree' },
  { at: 60, name: 'a heart tree' },
];
export const PRIZES = [null, { coins: 30 }, { coins: 50, tokens: 1 }, { coins: 80, tokens: 1 }, { coins: 120, tokens: 2 }, { coins: 200, tokens: 3 }, { coins: 400, tokens: 5 }];

const dayBefore = (day) => new Date(Date.parse(`${day}T00:00:00Z`) - 864e5).toISOString().slice(0, 10);

/** Everything about the tree right now, from `me`'s point of view. */
export function treeState(store, me, today = todayKey()) {
  const days = new Map();
  for (const w of store.list('treewater')) {
    if (!w.day || !w.name) continue;
    if (!days.has(w.day)) days.set(w.day, new Set());
    days.get(w.day).add(w.name);
  }
  const both = new Set([...days].filter(([, names]) => names.size >= 2).map(([d]) => d));
  const count = both.size;
  let stage = 0;
  STAGES.forEach((s, i) => { if (count >= s.at) stage = i; });
  let streak = 0;
  for (let d = both.has(today) ? today : dayBefore(today); both.has(d); d = dayBefore(d)) streak++;
  const names = days.get(today) || new Set();
  return {
    count, stage, streak,
    next: STAGES[stage + 1] || null,
    iWatered: names.has(me),
    bothToday: names.size >= 2,
    others: [...names].filter((n) => n !== me),
  };
}

/** Water the tree for today. Returns { already } or { state, prizes: [{ stage, coins, tokens }] }. */
export function waterTree(session) {
  const { store } = session, me = session.profile.name || 'You', day = todayKey();
  if (treeState(store, me, day).iWatered) return { already: true };
  store.put('treewater', `${day}|${me}`, { name: me, day, at: Date.now() });
  const state = treeState(store, me, day);
  const prizes = [];
  for (let i = 1; i <= state.stage; i++) {
    if (store.get('treeprize', String(i))) continue;
    store.put('treeprize', String(i), { by: me, at: Date.now() });
    const p = PRIZES[i];
    if (p.coins) store.add('coins', p.coins);
    if (p.tokens) store.add('tokens', p.tokens);
    prizes.push({ stage: i, ...p });
  }
  return { state, prizes };
}

export const prizeText = (p) => [p.coins && `${p.coins} coins`, p.tokens && `${p.tokens} egg token${p.tokens > 1 ? 's' : ''}`].filter(Boolean).join(' and ');

/** What the chip over the tree says. */
export function treeLabel(st, partner) {
  const streak = st.streak > 1 ? ` · 🔥 ${st.streak} days` : '';
  if (st.bothToday) return `Our Tree · watered together today 💕${streak}`;
  if (st.iWatered) return `Our Tree · waiting for ${st.others[0] || partner || 'your partner'} 💧${streak}`;
  if (st.others.length) return `Our Tree · ${st.others[0]} watered it! Space to water${streak}`;
  return `Our Tree · Space to water${streak}`;
}

// ---------- art ----------
const W = 44, H = 50, CX = 22, GROUND = 47;
const C = {
  trunk: '#8a5a3c', trunkDark: '#5c3a27', trunkLight: '#b07a52',
  soil: '#8a6a4a', soilWet: '#5e4632', soilDark: '#4a3628',
  leaf: '#6cc070', leafLight: '#a6e28f', leafDark: '#3f8f55', leafLine: '#2f5a3e',
  pink: '#ffa9c2', pinkLight: '#ffd6e2', pinkDark: '#e0789a', pinkLine: '#8a3a5a',
  blossom: '#ffd6e2', heart: '#ff5f8a', heartLight: '#ffc2d4', lantern: '#ffd27f',
};

function rng(seed) { let s = seed; return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff); }

/** A canvas of the tree at a stage (W×H, anchor at the bottom centre). `wet`: watered today. */
export function treeCanvas(stage, wet = false) {
  const px = new Array(W * H).fill(null);
  const set = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < H) px[y * W + x] = c; };
  const get = (x, y) => (x >= 0 && y >= 0 && x < W && y < H ? px[y * W + x] : null);
  const r = rng(7 + stage);

  // soil mound
  for (let y = -2; y <= 1; y++) for (let x = -8; x <= 8; x++) if ((x / 8.5) ** 2 + (y / 2.3) ** 2 <= 1) set(CX + x, GROUND + y, y >= 1 ? C.soilDark : wet ? C.soilWet : C.soil);
  if (wet) for (const [x, y] of [[-6, 0], [5, -1], [2, 1], [-2, -1]]) set(CX + x, GROUND + y, '#3e5f86');

  if (stage <= 1) {
    // a sprout: a stem and two (or four) leaves
    const top = stage === 0 ? 5 : 9;
    for (let y = 0; y < top; y++) set(CX, GROUND - 2 - y, C.leafDark);
    const leaf = (x, y, dir) => { set(x, y, C.leaf); set(x + dir, y, C.leafLight); set(x + dir, y - 1, C.leaf); set(x + 2 * dir, y - 1, C.leafLight); };
    leaf(CX - 1, GROUND - 2 - top, -1); leaf(CX + 1, GROUND - 2 - top, 1);
    if (stage === 1) { leaf(CX - 1, GROUND - 6, -1); leaf(CX + 1, GROUND - 8, 1); }
    return toCanvas(px);
  }

  // trunk
  const tw = [0, 0, 2, 3, 4, 4, 5][stage], th = [0, 0, 14, 18, 22, 23, 24][stage];
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
    const xx = CX - Math.floor(tw / 2) + x;
    set(xx, GROUND - 2 - y, x === 0 ? C.trunkDark : x === tw - 1 ? C.trunkLight : C.trunk);
  }
  if (stage >= 4) { set(CX - 3, GROUND - 2, C.trunkDark); set(CX + 3, GROUND - 2, C.trunkDark); } // roots

  // canopy: a few overlapping circles
  const blobs = {
    2: [[0, -20, 6]],
    3: [[0, -27, 8], [-6, -22, 6], [6, -22, 6]],
    4: [[0, -33, 10], [-9, -26, 8], [9, -26, 8], [0, -24, 8]],
    5: [[0, -35, 11], [-10, -27, 9], [10, -27, 9], [0, -25, 9]],
    6: [[0, -36, 12], [-11, -28, 9], [11, -28, 9], [0, -26, 9]],
  }[stage];
  const pinky = stage >= 6;
  const base = pinky ? C.pink : C.leaf, light = pinky ? C.pinkLight : C.leafLight, dark = pinky ? C.pinkDark : C.leafDark, line = pinky ? C.pinkLine : C.leafLine;
  const inCanopy = (x, y) => blobs.some(([bx, by, br]) => (x - (CX + bx)) ** 2 + (y - (GROUND + by)) ** 2 <= br * br);
  const canopy = new Set();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (inCanopy(x, y)) canopy.add(y * W + x);
  for (const i of canopy) {
    const x = i % W, y = (i / W) | 0;
    const edgeTL = !canopy.has((y - 1) * W + x) || !canopy.has(y * W + x - 1);
    const edgeBR = !canopy.has((y + 2) * W + x) || !canopy.has(y * W + x + 2);
    let c = base;
    if (edgeBR) c = dark;
    else if (edgeTL || ((x + y * 3) % 7 === 0 && r() < 0.6)) c = light;
    set(x, y, c);
  }
  // outline
  const outline = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (get(x, y) || canopy.has(y * W + x)) continue;
    if (canopy.has(y * W + x - 1) || canopy.has(y * W + x + 1) || canopy.has((y - 1) * W + x) || canopy.has((y + 1) * W + x)) outline.push([x, y]);
  }
  for (const [x, y] of outline) set(x, y, line);

  const spots = [...canopy];
  if (stage === 5) {
    // pink blossoms all over
    for (let k = 0; k < 34; k++) {
      const i = spots[Math.floor(r() * spots.length)], x = i % W, y = (i / W) | 0;
      set(x, y, C.blossom); if (r() < 0.5) set(x + 1, y, C.pink);
    }
  }
  if (stage === 6) {
    // little hearts hanging in it, and a couple of lanterns
    const HEART = ['.o.o.', 'ohoho', 'ohhho', '.oho.', '..o..'];
    const heart = (x, y) => HEART.forEach((row, dy) => [...row].forEach((ch, dx) => { if (ch !== '.') set(x + dx - 2, y + dy, ch === 'o' ? '#c2335a' : C.heart); }));
    for (const [x, y] of [[-7, -41], [6, -43], [-2, -33], [10, -31], [-11, -29], [3, -26], [11, -36], [-13, -35]]) heart(CX + x, GROUND + y);
    for (const [x, y] of [[-14, -22], [14, -22]]) { set(CX + x, GROUND + y - 1, C.trunkDark); set(CX + x, GROUND + y, C.lantern); set(CX + x, GROUND + y + 1, C.lantern); }
  }
  return toCanvas(px);
}

function toCanvas(px) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  px.forEach((col, i) => { if (col) { ctx.fillStyle = col; ctx.fillRect(i % W, (i / W) | 0, 1, 1); } });
  return c;
}

/** Toasts for both of you: watered together, a new stage, and a nudge when your partner already watered today. */
export function setupTree(session) {
  const { store } = session;
  const me = () => session.profile.name || 'You';
  let prev = null;
  store.onChange(() => {
    const st = treeState(store, me());
    if (prev) {
      if (st.bothToday && !prev.bothToday) {
        session.ui.toast?.(st.stage > prev.stage ? `🌳 You both watered our tree, and it grew into ${STAGES[st.stage].name}!` : `🌳 You both watered our tree today! ${st.next ? `${st.next.at - st.count} more day${st.next.at - st.count > 1 ? 's' : ''} to ${st.next.name}.` : ''}`);
        session.sfx?.('sparkle');
      }
    }
    prev = st;
  });
  setTimeout(() => {
    const st = treeState(store, me());
    if (!st.iWatered && st.others.length) session.ui.toast?.(`🌱 ${st.others[0]} watered our tree today. Your turn!`);
  }, 4500);
}
