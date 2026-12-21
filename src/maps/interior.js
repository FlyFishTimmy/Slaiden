// The Pet House interior, drawn pixel by pixel in the same style as the valley
// (world.js): soft tinted outlines, one light from the top-left, purple-mixed
// shadows. Shown at 7× so pets read big. Two parts, joined by an archway:
// the aquarium hall on the left (x < 170) with a wall-sized tank, and the pet
// room on the right (the room is drawn in its own coordinates, offset by OX).
//
// buildInterior() returns the same shape as buildWorld(): a ground layer, one
// sprite per object (for y-sorting with players), collision boxes and lights.
// Pass { actors } to bake characters in, and { flat: true } to also get the
// composited image as SVG layers (used by the design canvas mockup).

export const INTERIOR = {
  W: 348, H: 110,
  HALL: 170,                                   // x < HALL is the aquarium hall
  WALL_B: 34,                                  // pet room floor starts here
  BOUNDS: { x1: 9, x2: 338, y1: 42, y2: 102 }, // where feet can go
  DOOR: { x: 250, y: 96, w: 18, h: 14 },       // walk down onto the mat to leave
  SHRINE: { x: 259, y: 46 },                   // stand near to use the egg shrine
  SPAWN: { x: 259, y: 99 },
  ARCH: { x: 170, y: 86 },                     // the opening between hall and room
  TANK: { x: 10, y: 7, w: 150, h: 54 },        // aquarium water (fish swim in here)
  TANK_DEPTH: 66,                              // fish draw above the tank, below players
  TANK_CAPACITY: 40,
};

import { composeObjects } from './compose.js';

// opts.full draws all the furniture in place; by default the Pet House is bare
// and the furniture comes back as items (see compose.js).
export function buildInterior(opts = {}) {
  const BARE = !opts.full;
  const { W, H, WALL_B } = INTERIOR;
  let G = new Array(W * H).fill(null);
  const S = new Uint8Array(W * H);
  const solids = [];
  let seed = 20261221;
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  let OX = 0; // x offset: 0 for the hall, HALL for the pet room
  const px = (x, y, c) => { x = Math.floor(x + OX); y = Math.floor(y); if (c && inb(x, y)) G[y * W + x] = c; };
  const mark = (x, y) => { x = Math.floor(x + OX); y = Math.floor(y); if (inb(x, y)) S[y * W + x] = 1; };
  const rect = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(x + i, y + j, c); };
  const inE = (x, y, cx, cy, rx, ry) => { const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry; return dx * dx + dy * dy <= 1; };
  const ell = (cx, cy, rx, ry, c, fn) => { for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx); x++) if (inE(x, y, cx, cy, rx, ry)) { if (fn) fn(x, y); else px(x, y, c); } };
  const shE = (cx, cy, rx, ry) => ell(cx, cy, rx, ry, null, (x, y) => mark(x, y));
  const shR = (x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) mark(x + i, y + j); };
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const toHex = (r) => '#' + r.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const shadeCache = {};
  const shade = (c, k = 0.3) => { if (!c) return c; const key = c + k; if (shadeCache[key]) return shadeCache[key]; const a = hex(c), t = [58, 42, 92]; return (shadeCache[key] = toHex(a.map((v, i) => v * (1 - k) + t[i] * k))); };
  const sprite = (rows, pal, cx, by) => { const w = rows[0].length, h = rows.length, x0 = Math.round(cx - w / 2), y0 = by - h; rows.forEach((r, y) => { for (let x = 0; x < w; x++) { const c = pal[r[x]]; if (c) px(x0 + x, y0 + y, c); } }); };
  const objs = [];
  // Objects remember the offset they were created with.
  const withOX = (ox, fn) => () => { const prev = OX; OX = ox; fn(); OX = prev; };
  const add = (y, sh, draw, solid, item) => {
    const sol = solid && { ...solid, x: solid.x + OX };
    objs.push({ y, sh: sh && withOX(OX, sh), draw: withOX(OX, draw), solid: sol, item: item && { ...item, x: item.x + OX } });
    if (sol && !(BARE && item)) solids.push(sol);
  };
  const mix = (c, to, k) => { const a = hex(c), b = hex(to); return toHex(a.map((v, i) => v * (1 - k) + b[i] * k)); };

  const INK = '#4a3a4f', TRIM = '#fff6ea', TRIM_DK = '#e3cfc6';
  const WALL = { base: '#ffc6d0', seam: '#f0a6b6', hi: '#ffe0e7', side: '#f0a6b6', sideDk: '#d98a9c' };
  const WOOD = { l: '#d29d66', m: '#b8743c', d: '#8a5432', dd: '#6b4430' };
  const FLOOR = { base: '#eebf92', seam: '#cf9a6c', hi: '#f6d2ab', joint: '#c48d60', speck: '#e2ae80' };


  // =====================================================================
  // Aquarium hall (x 0..170)
  // =====================================================================
  const T = INTERIOR.TANK, HF = 68, HW = 172;
  for (let y = 0; y < HF; y++) for (let x = 0; x < HW; x++) { const k = x % 6; px(x, y, k === 0 ? WALL.seam : k === 1 ? WALL.hi : WALL.base); }
  rect(0, 0, HW, 3, WOOD.m); rect(0, 2, HW, 1, WOOD.d);
  for (let y = HF; y < H; y++) {
    const row = (y - HF) % 6, plank = Math.floor((y - HF) / 6);
    for (let x = 6; x < HW; x++) {
      let c = FLOOR.base;
      if (row === 5) c = FLOOR.seam; else if (row === 0) c = FLOOR.hi;
      else if ((x + plank * 23) % 37 === 0) c = FLOOR.joint;
      else if (rnd() < 0.04) c = FLOOR.speck;
      px(x, y, c);
    }
  }
  for (let x = 6; x < HW; x++) shR(x, HF, 1, 2);
  for (let y = 0; y < H; y++) { for (let x = 0; x < 6; x++) px(x, y, y % 6 === 0 ? WALL.sideDk : WALL.side); px(5, y, WALL.sideDk); }
  for (let y = HF; y < H; y++) shR(6, y, 2, 1);

  // the tank: frame, water with light rays, sand
  rect(T.x - 4, T.y - 4, T.w + 8, T.h + 8, '#2f6e57');
  rect(T.x - 3, T.y - 3, T.w + 6, T.h + 6, '#82d2b2');
  rect(T.x - 3, T.y - 3, T.w + 6, 1, '#c8f4e2');
  for (let x = T.x + 6; x < T.x + T.w - 4; x += 24) rect(x, T.y - 3, 6, 1, '#fff6c8'); // lid lights
  rect(T.x - 1, T.y - 1, T.w + 2, T.h + 2, '#2f6e57');
  for (let y = T.y; y < T.y + T.h; y++) {
    const f = (y - T.y) / T.h;
    const base = y === T.y ? '#c8effd' : f < 0.25 ? '#8ad3f2' : f < 0.5 ? '#6cc0e8' : f < 0.75 ? '#58ade0' : '#4a9bd2';
    for (let x = T.x; x < T.x + T.w; x++) {
      const ray = ((Math.floor(x - (y - T.y) * 0.55) % 30) + 30) % 30;
      px(x, y, ray < 4 && f < 0.75 && y > T.y ? mix(base, '#ffffff', 0.16 * (1 - f)) : base);
    }
  }
  const sandTop = (x) => T.y + T.h - 7 + Math.round(1.6 * Math.sin(x / 9) + Math.sin(x / 4.3) * 0.6);
  for (let x = T.x; x < T.x + T.w; x++) {
    for (let y = sandTop(x); y < T.y + T.h; y++) px(x, y, y === sandTop(x) ? '#f6e7c1' : (x * 3 + y * 7) % 11 === 0 ? '#d9bf8c' : '#ead6a6');
  }
  // plinth and plaque
  rect(T.x - 4, T.y + T.h + 4, T.w + 8, HF - (T.y + T.h + 4), WOOD.m);
  rect(T.x - 4, T.y + T.h + 4, T.w + 8, 1, WOOD.l);
  rect(T.x + T.w / 2 - 16, T.y + T.h + 5, 32, 2, '#f2a93b'); rect(T.x + T.w / 2 - 15, T.y + T.h + 5, 30, 1, '#ffd27f');

  // tank decorations (sit on the sand)
  const weed = (wx, h, c, c2) => {
    const by = sandTop(wx);
    for (let k = 0; k < h; k++) {
      const x = wx + Math.round(Math.sin(k / 3) * 1.2);
      px(x, by - k, k % 4 === 0 ? c2 : c);
      if (k % 5 === 2 && k < h - 2) px(x + (k % 10 === 2 ? 1 : -1), by - k, c2);
    }
  };
  weed(15, 28, '#3f7f47', '#7cc461'); weed(18, 20, '#57a254', '#9fe07a'); weed(22, 13, '#3f7f47', '#7cc461');
  weed(58, 16, '#57a254', '#9fe07a'); weed(92, 24, '#3f7f47', '#7cc461'); weed(95, 15, '#57a254', '#9fe07a');
  weed(141, 31, '#3f7f47', '#7cc461'); weed(145, 22, '#57a254', '#9fe07a'); weed(152, 26, '#3f7f47', '#7cc461'); weed(156, 14, '#57a254', '#9fe07a');
  const CORAL = ['.p...p.', '.pp.pp.', 'p.ppp.p', 'pp.p.pp', '.ppppp.', '..ppp..', '...p...'];
  sprite(CORAL, { p: '#ff8fb0' }, 33, sandTop(33) + 1); sprite(CORAL, { p: '#b9a8e6' }, 80, sandTop(80) + 1);
  sprite(['..fffff..', '.fhfhfhf.', 'fffffffff', '.fhfhfhf.', '..fffff..', '...fff...', '....f....'], { f: '#ff8a5c', h: '#ffc09f' }, 132, sandTop(132) + 1);
  // the castle
  const CX = 104, CB = sandTop(CX) + 1;
  rect(CX - 11, CB - 13, 22, 13, '#c0607e'); rect(CX - 10, CB - 12, 20, 12, '#ff9fb2');
  rect(CX - 12, CB - 20, 7, 8, '#c0607e'); rect(CX - 11, CB - 19, 5, 7, '#ff9fb2');
  rect(CX + 5, CB - 20, 7, 8, '#c0607e'); rect(CX + 6, CB - 19, 5, 7, '#ff9fb2');
  rect(CX - 4, CB - 25, 8, 13, '#c0607e'); rect(CX - 3, CB - 24, 6, 12, '#ff9fb2');
  for (const [tx, ty, tw] of [[CX - 12, CB - 21, 7], [CX + 5, CB - 21, 7], [CX - 4, CB - 26, 8]]) for (let k = 0; k < tw; k += 2) px(tx + k, ty, '#c0607e');
  rect(CX - 10, CB - 12, 20, 1, '#ffd6df'); rect(CX - 3, CB - 24, 6, 1, '#ffd6df');
  rect(CX - 3, CB - 7, 6, 7, '#4a3a4f'); rect(CX - 2, CB - 8, 4, 1, '#4a3a4f');
  px(CX - 9, CB - 16, '#4a3a4f'); px(CX + 8, CB - 16, '#4a3a4f'); rect(CX - 1, CB - 20, 2, 3, '#ffd98a');
  rect(CX, CB - 31, 1, 6, '#4a3a4f'); rect(CX + 1, CB - 31, 4, 3, '#ffd27f');
  // treasure chest
  const TX = 64, TB = sandTop(TX) + 1;
  rect(TX - 6, TB - 6, 12, 6, '#6b4430'); rect(TX - 5, TB - 5, 10, 4, '#a86a3e'); rect(TX - 6, TB - 4, 12, 1, '#ffd27f'); rect(TX - 1, TB - 5, 2, 3, '#ffd27f');
  rect(TX - 6, TB - 10, 12, 4, '#6b4430'); rect(TX - 5, TB - 9, 10, 2, '#a86a3e');
  [[-3, -6], [0, -7], [2, -6], [4, -7]].forEach(([dx, dy]) => px(TX + dx, TB + dy, '#ffe066')); px(TX + 1, TB - 8, '#ffffff');
  // starfish, shells, rocks
  const star = (sx, c) => sprite(['..s..', 'sssss', '.sss.', 's...s'], { s: c }, sx, sandTop(sx) + 2);
  star(46, '#ff9f68'); star(122, '#ff7fb0'); star(150, '#ffd27f');
  [[27, '#fff6ea'], [72, '#ffd6df'], [114, '#fff6ea']].forEach(([sx, c]) => { const sy = sandTop(sx) + 2; px(sx, sy, c); px(sx + 1, sy, c); px(sx, sy - 1, c); });
  [[40, 3.5], [87, 4.5], [127, 3], [137, 4]].forEach(([rx, r]) => { const ry = sandTop(rx) + 1; ell(rx, ry, r, r * 0.6, '#8f897f'); ell(rx - 0.6, ry - 0.6, r - 1, r * 0.6 - 0.8, '#b5afa3'); });

  // hall floor: a blue runner rug, benches facing the tank, plants
  add(-1, null, () => {
    ell(85, 92, 66, 9, '#3f8de0'); ell(85, 92, 64, 7.6, '#8fb8ff'); ell(85, 92, 54, 4.6, '#cfe0ff');
    for (let x = 28; x < 144; x += 8) { px(x, 92, '#8fb8ff'); px(x + 1, 91, '#8fb8ff'); px(x + 2, 92, '#8fb8ff'); }
  }, null, { key: 'rug_runner', x: 85, by: 101, flat: true });
  const bench = (cx, by) => add(by, () => shR(cx - 13, by, 30, 2), () => {
    rect(cx - 14, by - 9, 28, 3, WOOD.l); rect(cx - 14, by - 7, 28, 1, WOOD.d);
    rect(cx - 15, by - 6, 30, 4, WOOD.dd); rect(cx - 14, by - 5, 28, 2, WOOD.m);
    for (let x = cx - 13; x < cx + 14; x += 5) px(x, by - 5, WOOD.l);
    rect(cx - 14, by - 2, 2, 2, WOOD.dd); rect(cx + 12, by - 2, 2, 2, WOOD.dd);
  }, { x: cx - 15, y: by - 5, w: 30, h: 5 }, { key: 'hall_bench', x: cx, by });
  bench(50, 90); bench(120, 90);
  const palm = (px0, by) => add(by, () => shE(px0 + 3, by, 6, 1.6), () => {
    rect(px0 - 4, by - 7, 9, 7, '#c0607e'); rect(px0 - 4, by - 7, 9, 1, '#ff9fb2'); rect(px0 + 3, by - 6, 2, 6, '#a04a64');
    ell(px0, by - 13, 7, 4, '#3f7f47'); ell(px0 - 3, by - 15, 4, 2.5, '#57a254'); ell(px0 + 3, by - 15, 4, 2.5, '#57a254'); ell(px0, by - 17, 3, 2, '#7cc461');
  }, { x: px0 - 5, y: by - 4, w: 11, h: 4 }, { key: 'palm', x: px0, by });
  palm(14, 80); palm(152, 80);

  // the room, offset to the right
  OX = INTERIOR.HALL;
  {
  const W = 178; // the room's own width

  // ---------- back wall ----------
  for (let y = 0; y < WALL_B; y++) for (let x = 0; x < W; x++) { const k = x % 6; px(x, y, k === 0 ? WALL.seam : k === 1 ? WALL.hi : WALL.base); }
  rect(0, 0, W, 3, WOOD.m); rect(0, 2, W, 1, WOOD.d); for (let x = 4; x < W; x += 22) rect(x, 0, 3, 4, WOOD.d);
  rect(0, 22, W, 10, TRIM); rect(0, 22, W, 1, TRIM_DK);
  for (let x = 3; x < W; x += 9) { rect(x, 24, 6, 6, '#fbeee4'); rect(x, 29, 6, 1, TRIM_DK); rect(x + 5, 24, 1, 6, TRIM_DK); }
  rect(0, 32, W, 2, '#c99aa4');

  // round windows (match the outside)
  const win = (cx, cy) => {
    ell(cx, cy, 8, 8, TRIM); ell(cx, cy, 8, 8, null, (x, y) => { if (!inE(x, y - 1, cx, cy, 8, 8)) px(x, y, TRIM_DK); });
    ell(cx, cy, 6, 6, '#cfeefe'); ell(cx - 2, cy - 2, 2.5, 2, '#f2fbff');
    rect(cx - 6, cy, 12, 1, TRIM); rect(cx, cy - 6, 1, 12, TRIM);
    rect(cx - 7, cy + 8, 15, 2, WOOD.l); rect(cx - 7, cy + 9, 15, 1, WOOD.d);
    for (let k = 0; k < 6; k++) { px(cx - 5 + k * 2, cy + 7, k % 2 ? '#ff8a7a' : '#ff9fb2'); px(cx - 4 + k * 2, cy + 7, '#57a254'); }
  };
  win(30, 13); win(148, 13);

  // bunting across the wall
  const FL = ['#ff9fb2', '#ffd27f', '#b8e3d0', '#b9a8e6'];
  const sag = (x) => 4 + Math.round(3 * Math.sin(Math.PI * (x - 8) / 162));
  for (let x = 8; x <= 170; x++) px(x, sag(x), WOOD.d);
  for (let i = 0, x = 12; x < 166; x += 9, i++) {
    if (x > 66 && x < 112) continue; // keep the shrine arch clear
    const y = sag(x + 2) + 1, c = FL[i % 4];
    for (let r = 0; r < 4; r++) rect(x + r, y + r, 5 - 2 * r > 0 ? 5 - 2 * r : 1, 1, c);
    px(x, y, shade(c, 0.15));
  }

  // pet portraits (collection wall)
  [[112, 9, '#c9f0e0'], [121, 11, '#ffd6a5'], [112, 18, '#f2e9ff'], [121, 20, '#ff9f68']].forEach(([fx, fy, c]) => {
    rect(fx, fy, 7, 7, WOOD.d); rect(fx + 1, fy + 1, 5, 5, c); px(fx + 2, fy + 3, INK); px(fx + 4, fy + 3, INK); px(fx + 3, fy - 1, WOOD.dd);
  });

  // shrine alcove on the wall
  const AX = 89, AY = 17;
  ell(AX, AY, 17, 15, null, (x, y) => { if (y <= 31) px(x, y, '#2f6e57'); });
  rect(AX - 17, AY, 35, 15, '#2f6e57');
  ell(AX, AY, 16, 14, null, (x, y) => { if (y <= 31) px(x, y, '#82d2b2'); });
  rect(AX - 16, AY, 33, 15, '#82d2b2');
  ell(AX, AY, 14, 12, null, (x, y) => { if (y <= 31) px(x, y, '#d9cbf6'); });
  rect(AX - 14, AY, 29, 15, '#d9cbf6');
  ell(AX, AY + 4, 10, 10, null, (x, y) => { if (y <= 31) px(x, y, '#e6dcfb'); });
  [[78, 10], [100, 12], [82, 24], [97, 26], [89, 6]].forEach(([sx, sy]) => { px(sx, sy, '#ffd27f'); px(sx - 1, sy, '#ffe9a8'); px(sx + 1, sy, '#ffe9a8'); px(sx, sy - 1, '#ffe9a8'); px(sx, sy + 1, '#ffe9a8'); });
  for (let x = AX - 16; x <= AX + 16; x += 4) px(x, AY - 1 - Math.round(13 * Math.sqrt(Math.max(0, 1 - ((x - AX) / 16) ** 2))) + 1, '#c8f4e2');
  sprite(['.hh.hh.', 'hhhhhhh', 'hhhhhhh', '.hhhhh.', '..hhh..', '...h...'], { h: '#ff7f9f' }, AX, 3 + 6);

  // ---------- side walls ----------
  for (let y = 0; y < H; y++) {
    for (let x = W - 6; x < W; x++) px(x, y, y % 6 === 0 ? WALL.sideDk : WALL.side);
    px(W - 6, y, WALL.sideDk);
  }

  // ---------- floor ----------
  for (let y = WALL_B; y < H; y++) {
    const row = (y - WALL_B) % 6, plank = Math.floor((y - WALL_B) / 6);
    for (let x = 0; x < W - 6; x++) {
      let c = FLOOR.base;
      if (row === 5) c = FLOOR.seam; else if (row === 0) c = FLOOR.hi;
      else if ((x + plank * 23) % 37 === 0) c = FLOOR.joint;
      else if (rnd() < 0.04) c = FLOOR.speck;
      px(x, y, c);
    }
  }
  for (let x = 6; x < W - 6; x++) { shR(x, WALL_B, 1, 2); }          // shade where floor meets the wall
  for (let y = WALL_B; y < H; y++) shR(W - 8, y, 2, 1);

  // rug: mint and scalloped, like the roof
  const RX = 89, RY = 71;
  add(-1, null, () => {
    ell(RX, RY, 33, 13, '#2f6e57');
    ell(RX, RY, 32, 12, '#82d2b2');
    for (let a = 0; a < 28; a++) { const t = (a / 28) * Math.PI * 2; ell(RX + Math.cos(t) * 31, RY + Math.sin(t) * 11.5, 2.2, 1.6, '#a6e6cc'); }
    ell(RX, RY, 24, 8, '#c8f4e2');
    ell(RX, RY, 24, 8, null, (x, y) => { if (!inE(x, y - 1, RX, RY, 24, 8)) px(x, y, '#a6e6cc'); });
    sprite(['.hh.hh.', 'hhhhhhh', '.hhhhh.', '..hhh..', '...h...'], { h: '#ff9fb2' }, RX, RY + 3);
  }, null, { key: 'rug_mint', x: RX, by: RY + 13, flat: true });

  // front wall with the door gap
  const D = INTERIOR.DOOR;
  for (let x = 0; x < W; x++) {
    if (x >= D.x && x < D.x + D.w) continue;
    rect(x, H - 5, 1, 5, '#e89aac'); px(x, H - 5, '#ffc6d0'); px(x, H - 6, '#c98a98');
  }
  rect(D.x - 2, H - 7, 2, 7, WOOD.m); rect(D.x + D.w, H - 7, 2, 7, WOOD.m);
  rect(D.x, D.y + 1, D.w, H - D.y - 1, '#2f6e57');
  rect(D.x + 1, D.y + 2, D.w - 2, H - D.y - 2, '#8fb8ff');
  for (let x = D.x + 3; x < D.x + D.w - 2; x += 4) { rect(x, D.y + 4, 2, 2, TRIM); }

  // ---------- objects ----------
  // egg shrine pedestal + egg
  add(43, () => { shE(94, 43, 12, 2.5); }, () => {
    rect(79, 32, 20, 11, '#8f7d66');
    rect(80, 33, 18, 9, '#efe2c8'); rect(80, 33, 18, 2, TRIM); rect(94, 35, 4, 7, '#d6c3a2'); rect(80, 41, 18, 1, '#b8a382');
    rect(83, 36, 12, 3, '#d6c3a2'); px(89, 37, '#ff9fb2');
    // a nest cushion; the egg warming here (if any) is drawn by the scene
    ell(89, 31, 8, 2.6, '#c0607e'); ell(89, 30.6, 7, 1.8, '#ff9fb2'); ell(89, 30.2, 4.5, 1, '#ffd6df');
    for (const [sx, c] of [[82, '#ffd27f'], [96, '#ffd27f']]) { px(sx, 31, c); px(sx, 32, c); }
    rect(81, 32, 16, 1, '#c8b597');
  }, { x: 78, y: 37, w: 22, h: 7 });

  // food counter against the wall
  add(41, () => shR(127, 41, 37, 2), () => {
    rect(125, 26, 38, 15, WOOD.dd);
    rect(126, 27, 36, 3, WOOD.l); rect(126, 30, 36, 10, WOOD.m);
    for (let x = 126; x < 162; x += 12) { rect(x + 1, 32, 10, 6, WOOD.l); rect(x + 1, 37, 10, 1, WOOD.d); rect(x + 5, 34, 2, 1, WOOD.dd); }
    const sack = (sx, c) => { rect(sx - 4, 16, 9, 11, '#8a6a4a'); rect(sx - 3, 17, 7, 10, c); rect(sx - 3, 17, 7, 2, '#fff0d8'); rect(sx - 4, 15, 9, 1, '#8a6a4a'); px(sx, 22, INK); px(sx - 1, 21, INK); px(sx + 1, 21, INK); px(sx, 23, INK); };
    sack(133, '#e9d2a6'); sack(144, '#f5c6b0');
    ell(155, 22, 4, 5, '#7fb6d8'); ell(155, 22, 3, 4, '#cfeefe'); rect(152, 16, 7, 2, WOOD.d); rect(154, 23, 3, 2, '#ff9f68');
  }, { x: 124, y: 36, w: 40, h: 6 }, { key: 'food_counter', x: 144, by: 41 });

  // food and water bowls
  [[134, 49, '#e8a06a', '#ff9fb2'], [146, 49, '#8fd0f0', '#8fb8ff']].forEach(([bx, by, fill, rim]) => add(by, () => shE(bx + 1, by, 5, 1.5), () => {
    ell(bx, by - 1, 5, 2.4, INK); ell(bx, by - 1, 4, 1.8, rim); ell(bx, by - 1.6, 3, 1, fill);
  }, null, { key: rim === '#ff9fb2' ? 'food_bowl' : 'water_bowl', x: bx, by }));

  // pet beds
  [[25, 58, '#8a74c4', '#b9a8e6', '#e6dcff'], [34, 82, '#469c7b', '#82d2b2', '#d8fbec']].forEach(([cx, cy, o, m, l]) => add(cy + 3, () => shE(cx + 2, cy + 3, 11, 3), () => {
    ell(cx, cy, 11, 5, o); ell(cx, cy - 0.5, 10, 4.2, m); ell(cx, cy, 7, 2.6, l); ell(cx - 2, cy - 0.5, 3, 1, '#ffffff');
  }, null, { key: m === '#b9a8e6' ? 'cushion_lilac' : 'cushion_mint', x: cx, by: cy + 3 }));

  // cat tree
  add(77, () => shE(166, 77, 9, 2), () => {
    rect(154, 74, 18, 4, '#8a74c4'); rect(154, 74, 18, 1, '#b9a8e6');
    for (let y = 44; y < 74; y++) rect(161, y, 4, 1, y % 3 === 0 ? '#b8935f' : '#d9b48a');
    rect(155, 58, 16, 4, '#8a74c4'); rect(155, 58, 16, 1, '#b9a8e6');
    rect(157, 42, 14, 4, '#8a74c4'); rect(157, 42, 14, 1, '#b9a8e6');
    rect(169, 46, 1, 6, '#fff6ea'); ell(169, 53, 1.6, 1.6, '#ff9fb2');
  }, { x: 153, y: 73, w: 20, h: 5 }, { key: 'cat_tree', x: 163, by: 77 });

  // ball
  add(94, () => shE(150, 94, 4, 1.2), () => { ell(149, 91, 3, 3, '#ff7f7a'); rect(146, 91, 7, 1, TRIM); px(148, 89, '#ffc0bc'); }, null, { key: 'toy_ball', x: 149, by: 94 });

  // hay basket
  add(97, () => shE(21, 97, 10, 2), () => {
    ell(19, 91, 9, 4, '#e8c25a'); for (let k = 0; k < 9; k++) px(12 + k * 1.8, 88 + (k % 3), '#f6dc85');
    rect(10, 91, 19, 6, '#8a5432'); for (let x = 10; x < 29; x += 2) rect(x, 92, 1, 4, '#b8743c'); rect(10, 91, 19, 1, '#b8743c'); rect(10, 96, 19, 1, '#6b4430');
  }, { x: 9, y: 92, w: 21, h: 6 }, { key: 'hay_basket', x: 19, by: 97 });

  // floor lamp
  add(47, () => shE(16, 47, 4, 1.5), () => {
    rect(10, 45, 7, 2, INK); rect(13, 22, 1, 23, INK);
    rect(8, 16, 11, 7, '#c98a6a'); rect(9, 16, 9, 6, '#ffd98a'); rect(9, 16, 9, 1, '#fff0bf'); rect(8, 22, 11, 1, '#b8743c');
  }, { x: 9, y: 43, w: 9, h: 5 }, { key: 'pet_lamp', x: 13, by: 47 });

  // potted plant by the counter
  add(45, () => shE(119, 45, 5, 1.5), () => {
    rect(115, 38, 8, 7, '#d0704a'); rect(115, 38, 8, 1, '#e8916a'); rect(121, 39, 2, 6, '#a85438');
    ell(119, 33, 6, 6, '#3f7f47'); ell(118, 32, 4.5, 4.5, '#57a254'); ell(117, 31, 2, 2, '#7cc461'); px(121, 30, '#ff9fb2');
  }, { x: 114, y: 41, w: 10, h: 5 }, { key: 'pet_plant', x: 119, by: 45 });


  }
  OX = 0;

  // archway between hall and room: a pillar at the back and one in the front wall
  for (let y = 0; y < HF; y++) for (let x = 162; x < 178; x++) {
    const edge = x === 162 || x === 177;
    px(x, y, edge ? WALL.sideDk : y % 6 === 0 ? WALL.seam : x < 165 ? WALL.hi : WALL.base);
  }
  rect(162, 0, 16, 3, WOOD.m); rect(162, HF - 6, 16, 6, TRIM); rect(162, HF - 6, 16, 1, TRIM_DK); rect(162, HF - 1, 16, 1, '#c99aa4');
  for (let y = HF; y < HF + 6; y++) shR(178, y, 2, 1);
  rect(162, H - 7, 16, 7, WALL.sideDk); rect(163, H - 7, 14, 1, WALL.base);
  for (let x = 0; x < HW; x++) { rect(x, H - 5, 1, 5, '#e89aac'); px(x, H - 5, '#ffc6d0'); px(x, H - 6, '#c98a98'); }
  solids.push({ x: 0, y: 0, w: 162, h: 71 }, { x: 160, y: 0, w: 20, h: 70 });

  // baked characters (design mockup only), in whole-house coordinates
  for (const a of opts.actors || []) add(a.depth ?? a.by, a.noShadow ? null : () => shE(a.cx + 1, a.by, 6, 1.8), () => sprite(a.rows, a.pal, a.cx, a.by));

  // ---------- compose ----------
  const { ground, sprites, items } = composeObjects({ W, H, S, objs, getG: () => G, setG: (g) => { G = g; }, shade, bare: BARE });

  const result = {
    W, H, ground, sprites, solids, items,
    // [x, y, radius, minimum alpha]: the shrine always glows a little
    lights: [[200, 13, 14, 0], [318, 13, 14, 0], [183, 19, 16, 0.25], [259, 24, 18, 0.45], [45, 2, 18, 0.2], [85, 2, 18, 0.2], [125, 2, 18, 0.2]],
  };

  if (opts.flat) {
    const flat = ground.slice();
    for (const s of sprites) for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const c = s.pixels[y * s.w + x]; if (c) flat[(s.y + y) * W + s.x + x] = c; }
    const byColor = {};
    for (let y = 0; y < H; y++) {
      let x = 0;
      while (x < W) {
        const c = flat[y * W + x]; let e = x + 1;
        while (e < W && flat[y * W + e] === c) e++;
        if (c) (byColor[c] = byColor[c] || []).push('M' + x + ' ' + y + 'h' + (e - x) + 'v1h-' + (e - x) + 'z');
        x = e;
      }
    }
    result.layers = Object.keys(byColor).map((c) => ({ c, d: byColor[c].join('') }));
  }
  return result;
}
