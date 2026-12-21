// The riverside, east of town: a river with a wooden bridge (fish from it),
// the Aquarium house (River and Sea tanks), and a beach with a pier out into
// the sea. Native 312×192, shown at 4× like the valley.

import { composeObjects } from './compose.js';

export const COAST = {
  W: 312, H: 192,
  FROM_TOWN: { x: 10, y: 96 },              // where you arrive from town
  PATH: { y0: 88, y1: 104 },                // the path's rows at the left edge
  BRIDGE: { x: 62, y: 86, w: 56, h: 20 },
  RIVER_SPOT: { x: 98, y: 102 },            // stand here (on the bridge) to fish
  HOUSE: { x: 128, y: 18, w: 80, h: 58 },
  DOOR: { x: 160, y: 64, w: 16, h: 12 },
  ROPE_X: 214,                              // the rope across the beach until the sea opens
  PIER: { x: 232, y: 126, w: 76, h: 14 },
  SEA_SPOT: { x: 296, y: 136 },             // the end of the pier
};
export const riverX = (y) => 90 + Math.round(6 * Math.sin(y / 22) + 2 * Math.sin(y / 7));
export const RIVER_HALF = 16;
export const seaEdge = (y) => 258 + Math.round(5 * Math.sin(y / 14) + 2 * Math.sin(y / 5));

export function buildCoast() {
  const { W, H, BRIDGE: B, HOUSE: HS, DOOR: D, PIER: P } = COAST;
  let G = new Array(W * H).fill(null);
  const S = new Uint8Array(W * H);
  const solids = [];
  let seed = 4242;
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const px = (x, y, c) => { x = Math.floor(x); y = Math.floor(y); if (c && inb(x, y)) G[y * W + x] = c; };
  const get = (x, y) => (inb(x, y) ? G[y * W + x] : null);
  const rect = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(x + i, y + j, c); };
  const inE = (x, y, cx, cy, rx, ry) => { const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry; return dx * dx + dy * dy <= 1; };
  const ell = (cx, cy, rx, ry, c, fn) => { for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx); x++) if (inE(x, y, cx, cy, rx, ry)) { if (fn) fn(x, y); else px(x, y, c); } };
  const mark = (x, y) => { if (inb(x, y)) S[Math.floor(y) * W + Math.floor(x)] = 1; };
  const shE = (cx, cy, rx, ry) => ell(cx, cy, rx, ry, null, mark);
  const shR = (x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) mark(x + i, y + j); };
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const toHex = (r) => '#' + r.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const cache = {};
  const shade = (c) => { if (!c) return c; if (cache[c]) return cache[c]; const a = hex(c), t = [58, 42, 92]; return (cache[c] = toHex(a.map((v, i) => v * 0.7 + t[i] * 0.3))); };
  const objs = [];
  const add = (y, sh, draw, solid) => { objs.push({ y, sh, draw }); if (solid) solids.push(solid); };

  const GR = { a: '#88c96b', b: '#7abd5f', d: '#5f9f50', l: '#a7dc7f' };
  const SAND = { a: '#f2dfb0', b: '#e8d09a', d: '#d9bd82', l: '#fbeccb' };
  const PATH = { a: '#e2cfa8', b: '#d6c094', d: '#c4ab7c' };

  // ---------- ground: grass, then sand, then sea ----------
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const r = rnd(), se = seaEdge(y);
    if (x > se) {
      const deep = Math.min(1, (x - se) / 40);
      const wave = (x + y * 2 + Math.floor(y / 6) * 5) % 23 === 0;
      px(x, y, wave ? '#c6ecff' : deep > 0.6 ? '#3f8de0' : deep > 0.2 ? '#5aa9e6' : '#7ec4ee');
      if (x - se < 3) px(x, y, '#e8f7ff'); // foam
    } else if (x > se - 46 + Math.round(3 * Math.sin(y / 9))) {
      px(x, y, r < 0.08 ? SAND.d : r < 0.25 ? SAND.b : r < 0.3 ? SAND.l : SAND.a);
      if (x > se - 6 && r < 0.5) px(x, y, '#d9c48f'); // wet sand
    } else px(x, y, r < 0.06 ? GR.d : r < 0.2 ? GR.b : r < 0.25 ? GR.l : GR.a);
  }
  // path: from town, over the bridge, to the house and the beach
  const path = (x, y) => { const r = rnd(); px(x, y, r < 0.1 ? PATH.d : r < 0.35 ? PATH.b : PATH.a); };
  for (let y = 88; y < 104; y++) for (let x = 0; x < 214; x++) path(x, y + (x > 180 ? Math.round((x - 180) * 0.25) : 0));
  for (let y = 76; y < 92; y++) for (let x = 160; x < 176; x++) path(x, y);
  // the river: banks, water, ripples
  for (let y = 0; y < H; y++) {
    const cx = riverX(y);
    for (let x = cx - RIVER_HALF - 3; x <= cx + RIVER_HALF + 3; x++) {
      const d = Math.abs(x - cx);
      if (d > RIVER_HALF + 1) px(x, y, '#6aa35a');
      else if (d > RIVER_HALF - 1) px(x, y, '#8f7d66');
      else px(x, y, d > RIVER_HALF - 4 ? '#4f9ad8' : (x + y * 3) % 17 === 0 ? '#9fd8ff' : '#5aa9e6');
    }
  }
  // reeds and flowers along the banks
  for (let k = 0; k < 40; k++) {
    const y = Math.floor(rnd() * H), side = rnd() < 0.5 ? -1 : 1, x = riverX(y) + side * (RIVER_HALF + 3 + Math.floor(rnd() * 3));
    if (y > B.y - 4 && y < B.y + B.h + 4) continue;
    if (k % 3 === 0) { px(x, y, '#4f8f45'); px(x, y - 1, '#4f8f45'); px(x, y - 2, '#8a5a3c'); }
    else px(x, y, ['#ff9fb2', '#fff6ea', '#ffd27f'][k % 3]);
  }
  for (let k = 0; k < 50; k++) { const x = Math.floor(rnd() * 200), y = 110 + Math.floor(rnd() * 80); if (Math.abs(x - riverX(y)) < RIVER_HALF + 5) continue; px(x, y, ['#ff9fb2', '#fff6ea', '#ffd27f', '#b9a8e6'][k % 4]); px(x, y + 1, GR.d); }

  // ---------- the bridge ----------
  // The deck and back railing sit behind you as you cross; only the front railing is in front.
  const rail = (ry) => { rect(B.x - 1, ry, B.w + 2, 2, '#6b4430'); rect(B.x - 1, ry, B.w + 2, 1, '#8a5a3c'); for (let x = B.x - 1; x < B.x + B.w + 1; x += 9) rect(x, ry - 4, 2, 6, '#6b4430'); };
  add(B.y + 2, () => {}, () => {
    for (let y = B.y + 2; y < B.y + B.h - 2; y++) for (let x = B.x; x < B.x + B.w; x++) px(x, y, (x - B.x) % 6 === 0 ? '#8a5432' : (x + y) % 9 === 0 ? '#c48a50' : '#b8743c');
    rail(B.y);
  });
  add(B.y + B.h, () => shR(B.x + 2, B.y + B.h, B.w, 2), () => rail(B.y + B.h - 3));
  solids.push({ x: B.x - 1, y: B.y - 2, w: B.w + 2, h: 4 }, { x: B.x - 1, y: B.y + B.h - 4, w: B.w + 2, h: 4 });

  // ---------- the Aquarium house ----------
  add(HS.y + HS.h, () => shR(HS.x + 4, HS.y + HS.h, HS.w, 3), () => {
    const top = HS.y + 16, bot = HS.y + HS.h;
    for (let y = top; y < bot; y++) for (let x = HS.x; x < HS.x + HS.w; x++) px(x, y, (y - top) % 5 === 4 ? '#d6ecf5' : '#eaf7fc');
    rect(HS.x, bot - 4, HS.w, 4, '#a39b90'); rect(HS.x, bot - 4, HS.w, 1, '#c2baae');
    // a wavy blue roof
    for (let y = HS.y; y < top + 2; y++) {
      const ins = Math.max(0, HS.y + 8 - y) * 2;
      for (let x = HS.x - 5 + ins; x < HS.x + HS.w + 5 - ins; x++) px(x, y, (Math.floor((x + Math.round(2 * Math.sin(y))) / 4) + y) % 4 === 0 ? '#3f8de0' : (y - HS.y) % 4 === 3 ? '#4f9ad8' : '#6cb8ee');
    }
    rect(HS.x - 5, top + 1, HS.w + 10, 1, '#2f6fb0');
    // round porthole windows with fish in them
    for (const wx of [HS.x + 16, HS.x + HS.w - 16]) {
      ell(wx, top + 18, 8, 8, '#6b8fa8'); ell(wx, top + 18, 6.5, 6.5, '#5aa9e6'); ell(wx - 2, top + 16, 2.5, 2, '#bfe6fb');
      px(wx + 1, top + 19, '#ff8a3a'); px(wx + 2, top + 19, '#ff8a3a'); px(wx + 3, top + 18, '#ff8a3a'); px(wx + 3, top + 20, '#ff8a3a');
    }
    // door
    rect(D.x - 1, D.y - 14, D.w + 2, D.h + 14, '#2f6fb0');
    rect(D.x, D.y - 13, D.w, D.h + 13, '#5aa9e6');
    rect(D.x + 2, D.y - 11, D.w - 4, 6, '#bfe6fb');
    px(D.x + D.w - 3, D.y - 2, '#ffd27f');
    // sign: a big fish
    rect(D.x - 12, HS.y + 4, D.w + 24, 9, '#fff6ea'); rect(D.x - 12, HS.y + 12, D.w + 24, 1, '#2f6fb0');
    const fx = D.x + D.w / 2;
    ell(fx, HS.y + 8, 6, 2.5, '#ff8a3a'); px(fx + 6, HS.y + 7, '#ff8a3a'); px(fx + 7, HS.y + 6, '#ff8a3a'); px(fx + 6, HS.y + 9, '#ff8a3a'); px(fx + 7, HS.y + 10, '#ff8a3a'); px(fx - 3, HS.y + 7, '#4a3a4f');
  }, { x: HS.x - 2, y: HS.y + 30, w: HS.w + 4, h: HS.h - 30 });

  // ---------- the pier ----------
  add(P.y, () => shR(P.x, P.y + P.h, P.w, 2), () => { // flat: you walk on top of it
    for (let y = P.y; y < P.y + P.h; y++) for (let x = P.x; x < P.x + P.w; x++) px(x, y, (x - P.x) % 5 === 0 ? '#8a5432' : (y - P.y) === 0 ? '#d29d66' : '#b8743c');
    for (let x = P.x + 4; x < P.x + P.w; x += 14) { rect(x, P.y + P.h, 3, 4, '#6b4430'); }
    rect(P.x + P.w - 3, P.y - 8, 3, 9, '#6b4430'); rect(P.x + P.w - 5, P.y - 9, 7, 2, '#ff6f7f'); // a little flag post
  });

  // ---------- palms, rocks, trees ----------
  const palm = (cx, by) => add(by, () => shE(cx + 6, by, 10, 2.5), () => {
    for (let k = 0; k < 26; k++) { const x = cx + Math.round(Math.sin(k / 9) * 3); rect(x - 1, by - k, 3, 1, k % 3 ? '#a8754a' : '#8a5a3c'); }
    const tx = cx + Math.round(Math.sin(25 / 9) * 3), ty = by - 26;
    for (const [dx, dy] of [[-1, 0], [1, 0], [-0.7, 0.5], [0.7, 0.5], [0, -1]]) for (let k = 0; k < 11; k++) { const x = tx + dx * k, y = ty + dy * k + (k * k) / 18; px(x, y, '#3f7f47'); px(x, y + 1, '#57a254'); if (k % 2) px(x + (dy ? 1 : 0), y + (dy ? 0 : 1) + 1, '#7cc461'); }
    ell(tx, ty + 2, 2, 2, '#8a5a3c');
  }, { x: cx - 2, y: by - 3, w: 5, h: 3 });
  palm(230, 70); palm(244, 176); palm(226, 112);
  const rock = (cx, by, r) => add(by, () => shE(cx + 1, by, r + 1, 1.5), () => { ell(cx, by - r * 0.6, r, r * 0.7, '#8f897f'); ell(cx - 1, by - r * 0.8, r * 0.7, r * 0.45, '#b5afa3'); }, { x: cx - r, y: by - 2, w: r * 2, h: 2 });
  rock(250, 52, 4); rock(200, 150, 3); rock(40, 150, 4); rock(140, 130, 3);
  const tree = (cx, by) => add(by, () => shE(cx + 4, by, 12, 3), () => {
    rect(cx - 2, by - 12, 5, 12, '#8a5a3c'); rect(cx + 1, by - 12, 2, 12, '#6b4430');
    ell(cx, by - 20, 12, 10, '#2e5b3a'); ell(cx, by - 21, 11, 9, '#3f7f47'); ell(cx - 2, by - 23, 7, 6, '#57a254'); ell(cx - 4, by - 25, 3, 2.5, '#7cc461');
  }, { x: cx - 3, y: by - 3, w: 7, h: 3 });
  tree(24, 60); tree(44, 168); tree(150, 172); tree(190, 120);
  // a back row of trees along the top
  for (let x = -6; x < 214; x += 14) { const cx = x + Math.floor(rnd() * 4), cy = 8 + Math.floor(rnd() * 3); ell(cx, cy, 10, 9, '#2e5b3a'); ell(cx, cy, 9, 8, '#3f7f47'); ell(cx - 2, cy - 2, 6, 5, '#57a254'); }
  // signpost
  add(84, () => shR(40, 84, 6, 1), () => {
    rect(41, 64, 2, 20, '#6b4430');
    rect(30, 64, 24, 6, '#d29d66'); rect(30, 64, 24, 1, '#f0c48a'); px(31, 67, '#4a3a4f'); px(32, 66, '#4a3a4f'); px(32, 68, '#4a3a4f');
    rect(34, 72, 24, 6, '#d29d66'); rect(34, 72, 24, 1, '#f0c48a'); px(56, 75, '#4a3a4f'); px(55, 74, '#4a3a4f'); px(55, 76, '#4a3a4f');
  }, { x: 40, y: 82, w: 4, h: 2 });

  const { ground, sprites } = composeObjects({ W, H, S, objs, getG: () => G, setG: (g) => { G = g; }, shade, bare: false });
  solids.push({ x: 0, y: 0, w: 214, h: 22 }); // the back trees
  return {
    W, H, ground, sprites, solids,
    lights: [[HS.x + 16, HS.y + 34, 14], [HS.x + HS.w - 16, HS.y + 34, 14], [D.x + D.w / 2, D.y - 6, 12], [P.x + P.w - 2, P.y - 6, 12]],
  };
}
