// Our Cottage: the home you share, drawn in the same style as the Pet House
// (interior.js) but warmer: timber beams and plaster like the outside, honey
// floorboards, a fireplace, a bed for two. Native 178×110, shown at 7×.
// buildCottage() returns the same shape as buildInterior().

export const COTTAGE = {
  W: 178, H: 110,
  WALL_B: 34,
  BOUNDS: { x1: 10, x2: 168, y1: 42, y2: 102 },
  DOOR: { x: 80, y: 96, w: 18, h: 14 },
  SPAWN: { x: 89, y: 99 },
  FIRE: { x: 149, y: 28 },  // fireplace opening (flames are animated by the scene)
  BED: { x: 25, y: 62 },    // stand here to rest
  DESK: { x: 114, y: 46 },  // stand here to read letters
};

import { composeObjects } from './compose.js';

// opts.full draws all the furniture in place; by default the cottage is bare
// and the furniture comes back as items (see compose.js).
export function buildCottage(opts = {}) {
  const BARE = !opts.full;
  const { W, H, WALL_B } = COTTAGE;
  let G = new Array(W * H).fill(null);
  const S = new Uint8Array(W * H);
  const solids = [];
  let seed = 20261224;
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const px = (x, y, c) => { x = Math.floor(x); y = Math.floor(y); if (c && inb(x, y)) G[y * W + x] = c; };
  const rect = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(x + i, y + j, c); };
  const inE = (x, y, cx, cy, rx, ry) => { const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry; return dx * dx + dy * dy <= 1; };
  const ell = (cx, cy, rx, ry, c, fn) => { for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx); x++) if (inE(x, y, cx, cy, rx, ry)) { if (fn) fn(x, y); else px(x, y, c); } };
  const mark = (x, y) => { if (inb(x, y)) S[Math.floor(y) * W + Math.floor(x)] = 1; };
  const shE = (cx, cy, rx, ry) => ell(cx, cy, rx, ry, null, mark);
  const shR = (x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) mark(x + i, y + j); };
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const toHex = (r) => '#' + r.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const shadeCache = {};
  const shade = (c, k = 0.3) => { if (!c) return c; const key = c + k; if (shadeCache[key]) return shadeCache[key]; const a = hex(c), t = [58, 42, 92]; return (shadeCache[key] = toHex(a.map((v, i) => v * (1 - k) + t[i] * k))); };
  const sprite = (rows, pal, cx, by) => { const w = rows[0].length, h = rows.length, x0 = Math.round(cx - w / 2), y0 = by - h; rows.forEach((r, y) => { for (let x = 0; x < w; x++) { const c = pal[r[x]]; if (c) px(x0 + x, y0 + y, c); } }); };
  const objs = [];
  const add = (y, sh, draw, solid, item) => { objs.push({ y, sh, draw, solid, item }); if (solid && !(BARE && item)) solids.push(solid); };

  const INK = '#4a3a4f', CREAM = '#fff6ea';
  const PLASTER = { base: '#fbead0', dk: '#f1dbbd', hi: '#fff4e2' };
  const TIMBER = { m: '#8a5a3c', d: '#6b4430', l: '#a8744a' };
  const FLOOR = { base: '#dca872', seam: '#b98552', hi: '#ebbd88', joint: '#a8744a', speck: '#cf9b66' };
  const WOOD = { l: '#d29d66', m: '#b8743c', d: '#8a5432', dd: '#6b4430' };
  const ROSE = { l: '#ffd6df', m: '#ff9fb2', d: '#e07a92' };

  // ---------- back wall: plaster between timber beams, wood wainscot ----------
  for (let y = 0; y < WALL_B; y++) for (let x = 0; x < W; x++) px(x, y, (y % 6 === 5 && (x + y) % 3 === 0) ? PLASTER.dk : PLASTER.base);
  rect(0, 0, W, 4, TIMBER.m); rect(0, 3, W, 1, TIMBER.d);
  for (const bx of [0, 58, 120, 175]) { rect(bx, 0, 3, 24, TIMBER.m); rect(bx + 2, 0, 1, 24, TIMBER.d); }
  rect(0, 22, W, 2, TIMBER.m); rect(0, 23, W, 1, TIMBER.d);
  for (let y = 24; y < 32; y++) for (let x = 0; x < W; x++) px(x, y, x % 8 === 0 ? WOOD.d : y === 24 ? WOOD.l : WOOD.m);
  rect(0, 32, W, 2, TIMBER.d);

  // string lights along the top beam
  for (let x = 6; x < W - 4; x++) { const sag = Math.round(Math.sin(((x - 6) / 28) * Math.PI) ** 2 * 3); px(x, 5 + sag, '#5c4d61'); if ((x - 6) % 7 === 3) { px(x, 6 + sag, ['#ffd27f', '#ff9fb2', '#b8e3d0', '#b9a8e6'][((x - 6) / 7 | 0) % 4]); px(x, 7 + sag, '#fff6c8'); } }

  // windows with curtains and flower boxes
  const win = (cx) => {
    rect(cx - 9, 8, 18, 14, TIMBER.d); rect(cx - 8, 9, 16, 12, '#bfe6fb'); rect(cx - 8, 9, 7, 4, '#e8f7ff');
    rect(cx - 1, 9, 2, 12, TIMBER.m); rect(cx - 8, 14, 16, 1, TIMBER.m);
    // curtains
    for (let y = 8; y < 21; y++) { const w = 3 + Math.round((y - 8) / 6); rect(cx - 10, y, w, 1, y % 3 ? ROSE.m : ROSE.d); rect(cx + 10 - w, y, w, 1, y % 3 ? ROSE.m : ROSE.d); }
    rect(cx - 11, 7, 22, 1, TIMBER.d);
    rect(cx - 9, 21, 18, 3, WOOD.m); rect(cx - 9, 23, 18, 1, WOOD.d);
    for (let k = 0; k < 8; k++) { px(cx - 8 + k * 2, 20, k % 2 ? '#ff8a7a' : '#ffd27f'); px(cx - 7 + k * 2, 20 - (k % 2), '#57a254'); }
  };
  win(26); win(109);

  // heart photo of the two of you, and little frames
  rect(80, 7, 22, 15, TIMBER.d); rect(81, 8, 20, 13, '#fff0f3');
  const HEART = ['.rr.rr.', 'rrrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'];
  sprite(HEART, { r: ROSE.l }, 91, 20);
  rect(85, 12, 3, 3, '#7a5240'); rect(85, 15, 3, 3, '#8fb8ff'); rect(94, 12, 3, 3, '#ff9fb2'); rect(94, 15, 3, 3, '#ffd27f');
  px(86, 13, INK); px(95, 13, INK); px(90, 11, '#ff5a7a'); px(91, 10, '#ff5a7a'); px(92, 11, '#ff5a7a');
  rect(66, 11, 7, 8, TIMBER.d); rect(67, 12, 5, 6, '#cfeefe'); rect(67, 15, 5, 3, '#9fe07a');
  rect(124, 10, 7, 7, TIMBER.d); rect(125, 11, 5, 5, '#ffe9b0'); px(127, 13, '#ff8a5c');

  // ---------- side walls and floor ----------
  for (let y = WALL_B; y < H; y++) {
    for (let x = 0; x < 6; x++) px(x, y, y % 6 === 0 ? TIMBER.d : TIMBER.m);
    for (let x = W - 6; x < W; x++) px(x, y, y % 6 === 0 ? TIMBER.d : TIMBER.m);
    px(5, y, TIMBER.d); px(W - 6, y, TIMBER.d);
    const row = (y - WALL_B) % 6, plank = Math.floor((y - WALL_B) / 6);
    for (let x = 6; x < W - 6; x++) {
      let c = FLOOR.base;
      if (row === 5) c = FLOOR.seam; else if (row === 0) c = FLOOR.hi;
      else if ((x + plank * 19) % 31 === 0) c = FLOOR.joint;
      else if (rnd() < 0.04) c = FLOOR.speck;
      px(x, y, c);
    }
  }
  for (let x = 6; x < W - 6; x++) shR(x, WALL_B, 1, 2);
  for (let y = WALL_B; y < H; y++) { shR(6, y, 2, 1); shR(W - 8, y, 2, 1); }

  // rugs: a big heart rug in the middle, a round one by the fire
  // (rugs lie flat on the floor, under everything)
  add(-1, null, () => {
    ell(89, 80, 28, 10, '#c0607e'); ell(89, 80, 26.5, 8.8, ROSE.m); ell(89, 80, 22, 6.6, ROSE.l);
    for (let k = 0; k < 360; k += 20) { const a = (k * Math.PI) / 180; px(89 + Math.cos(a) * 24.2, 80 + Math.sin(a) * 7.7, CREAM); }
    sprite(HEART, { r: ROSE.m }, 89, 84);
  }, null, { key: 'rug_heart', x: 89, by: 90, flat: true });
  add(-1, null, () => { ell(149, 50, 18, 5.5, '#b8743c'); ell(149, 50, 16.5, 4.5, '#e9c46a'); ell(149, 50, 12, 2.8, '#f6dc8a'); }, null, { key: 'rug_round', x: 149, by: 56, flat: true });

  // front wall with the door
  const D = COTTAGE.DOOR;
  for (let x = 0; x < W; x++) {
    if (x >= D.x && x < D.x + D.w) continue;
    rect(x, H - 5, 1, 5, TIMBER.m); px(x, H - 5, TIMBER.l); px(x, H - 6, TIMBER.d);
  }
  rect(D.x - 2, H - 7, 2, 7, TIMBER.d); rect(D.x + D.w, H - 7, 2, 7, TIMBER.d);
  rect(D.x, D.y + 1, D.w, H - D.y - 1, '#7a3a34');
  rect(D.x + 1, D.y + 2, D.w - 2, H - D.y - 2, '#e0735e');
  for (let x = D.x + 3; x < D.x + D.w - 2; x += 4) rect(x, D.y + 4, 2, 2, CREAM);

  // ---------- objects ----------
  // bed for two
  add(57, () => shR(9, 57, 34, 2), () => {
    rect(8, 22, 34, 10, WOOD.dd); rect(9, 23, 32, 8, WOOD.m); rect(9, 23, 32, 1, WOOD.l);
    for (let x = 13; x < 40; x += 5) rect(x, 25, 1, 5, WOOD.d);
    rect(9, 31, 32, 24, '#f6efe6'); rect(9, 31, 32, 1, '#fffaf3');
    for (const pxx of [11, 26]) { rect(pxx, 32, 13, 6, '#c7d6ef'); rect(pxx + 1, 32, 11, 5, '#eef3fb'); rect(pxx + 1, 32, 11, 1, '#ffffff'); }
    rect(9, 39, 32, 2, CREAM); rect(9, 40, 32, 1, '#e3cfc6');
    const QUILT = [ROSE.m, '#b8e3d0', '#ffd27f', '#b9a8e6', ROSE.l, '#8fb8ff'];
    for (let y = 41; y < 55; y++) for (let x = 9; x < 41; x++) {
      const q = QUILT[(Math.floor((x - 9) / 5) + Math.floor((y - 41) / 5) * 2) % QUILT.length];
      px(x, y, (x - 9) % 5 === 4 || (y - 41) % 5 === 4 ? shade(q, 0.18) : q);
    }
    rect(8, 31, 1, 25, WOOD.dd); rect(41, 31, 1, 25, WOOD.dd); rect(8, 55, 34, 2, WOOD.d); rect(9, 55, 32, 1, WOOD.m);
  }, { x: 8, y: 40, w: 34, h: 17 }, { key: 'bed', x: 25, by: 57 });

  // nightstand with a lamp
  add(44, () => shR(44, 44, 11, 2), () => {
    rect(44, 35, 11, 9, WOOD.dd); rect(45, 36, 9, 7, WOOD.m); rect(45, 36, 9, 1, WOOD.l); rect(48, 39, 3, 1, '#ffd27f');
    rect(48, 31, 3, 4, WOOD.d); rect(45, 26, 9, 5, '#ffe9b0'); rect(45, 26, 9, 1, '#fff6d8'); rect(46, 30, 7, 1, '#f2c46d');
  }, { x: 44, y: 39, w: 11, h: 5 }, { key: 'nightstand', x: 49, by: 44 });

  // bookshelf
  add(42, () => shR(61, 42, 17, 2), () => {
    rect(60, 8, 17, 34, WOOD.dd); rect(61, 9, 15, 32, WOOD.d);
    const BOOK = ['#e0735e', '#8fb8ff', '#b8e3d0', '#ffd27f', '#b9a8e6', '#ff9fb2', '#9fd9c2'];
    for (const sy of [9, 17, 25, 33]) {
      rect(61, sy + 7, 15, 1, WOOD.m);
      let x = 62, k = sy;
      while (x < 75) { const w = 1 + ((k * 7) % 3 === 0 ? 1 : 0), h = 5 + (k % 3 === 0 ? 1 : 0); rect(x, sy + 7 - h, w, h, BOOK[k % BOOK.length]); x += w + ((k % 5) === 0 ? 1 : 0); k++; }
    }
    ell(72, 15, 2.5, 2, '#57a254'); rect(71, 15, 3, 2, '#c0607e');
  }, { x: 60, y: 37, w: 17, h: 5 }, { key: 'bookshelf', x: 68, by: 42 });

  // writing desk with a letter, under the right window
  add(42, () => shR(99, 42, 22, 2), () => {
    rect(98, 30, 22, 4, WOOD.dd); rect(99, 30, 20, 2, WOOD.l); rect(99, 32, 20, 1, WOOD.m);
    rect(99, 34, 2, 8, WOOD.d); rect(117, 34, 2, 8, WOOD.d); rect(103, 34, 8, 4, WOOD.m); rect(106, 35, 2, 1, '#ffd27f');
    rect(103, 28, 8, 3, CREAM); px(106, 29, ROSE.d); px(107, 29, ROSE.d); rect(103, 28, 8, 1, '#ffffff');
    rect(113, 26, 1, 4, '#8a5432'); px(113, 25, '#ff9fb2'); ell(115, 29, 1.5, 1, '#7cc8ec');
    rect(104, 42, 10, 1, WOOD.dd); rect(104, 38, 10, 4, '#c0607e'); rect(105, 38, 8, 1, ROSE.m);
  }, { x: 98, y: 37, w: 22, h: 5 }, { key: 'desk', x: 109, by: 42 });

  // floor lamp and a plant between the desk and the fireplace
  add(44, () => shE(127, 44, 4, 1.4), () => {
    rect(125, 42, 5, 2, INK); rect(127, 20, 1, 22, INK);
    rect(123, 15, 9, 6, '#c98a6a'); rect(124, 15, 7, 5, '#ffd98a'); rect(124, 15, 7, 1, '#fff0bf');
  }, { x: 124, y: 41, w: 7, h: 3 }, { key: 'floor_lamp', x: 127, by: 44 });

  // fireplace (the flames are drawn by the scene so they can flicker)
  add(37, () => shR(134, 37, 32, 2), () => {
    rect(134, 4, 30, 33, '#9c948a');
    for (let y = 4; y < 37; y++) for (let x = 134; x < 164; x++) {
      const row = Math.floor((y - 4) / 4), off = row % 2 ? 3 : 0;
      if ((y - 4) % 4 === 3 || (x - 134 + off) % 7 === 6) px(x, y, '#7d766e');
      else if ((x + y * 3) % 11 === 0) px(x, y, '#b5afa3');
    }
    rect(132, 16, 34, 3, WOOD.dd); rect(132, 16, 34, 1, WOOD.l); rect(133, 17, 32, 1, WOOD.m);
    rect(139, 21, 20, 16, '#5c4d61'); rect(140, 22, 18, 15, '#2e2433');
    rect(141, 34, 16, 2, '#6b4430'); rect(143, 33, 12, 1, '#8a5432');
    rect(137, 36, 24, 2, '#7d766e');
    // mantel: candles, a clock, a tiny Mochi figurine
    rect(136, 12, 2, 4, CREAM); px(136, 11, '#ffd27f'); rect(160, 12, 2, 4, CREAM); px(160, 11, '#ffd27f');
    ell(149, 12, 3.5, 3.5, WOOD.d); ell(149, 12, 2.5, 2.5, CREAM); px(149, 11, INK); px(150, 12, INK);
    ell(155, 14, 2, 1.6, '#c9f0e0'); px(154, 14, INK); px(156, 14, INK);
    rect(142, 13, 3, 3, ROSE.m); rect(143, 12, 1, 1, '#57a254');
  }, { x: 132, y: 33, w: 34, h: 5 });

  // couch facing the fire (you see its back)
  add(70, () => shR(132, 70, 36, 2), () => {
    rect(131, 56, 38, 8, '#7a3a34'); rect(132, 57, 36, 6, '#e0735e'); rect(132, 57, 36, 1, '#f0907a');
    for (const cx of [140, 158]) rect(cx - 6, 58, 12, 4, '#f0907a');
    rect(129, 58, 4, 12, '#7a3a34'); rect(130, 59, 2, 10, '#e0735e');
    rect(167, 58, 4, 12, '#7a3a34'); rect(168, 59, 2, 10, '#e0735e');
    rect(131, 63, 38, 6, '#bd5a4a'); rect(131, 63, 38, 1, '#cf6e5c');
    for (let x = 136; x < 166; x += 6) px(x, 66, '#9c4639');
    rect(132, 69, 2, 2, WOOD.dd); rect(166, 69, 2, 2, WOOD.dd);
    // a knitted blanket over the back
    for (let y = 56; y < 64; y++) for (let x = 156; x < 164; x++) px(x, y, (x + y) % 2 ? '#b8e3d0' : '#9fd9c2');
  }, { x: 129, y: 63, w: 42, h: 8 }, { key: 'couch', x: 150, by: 70 });

  // dining table for two, with a vase of flowers
  const chair = (cx, by, flip) => add(by, () => shR(cx - 3, by, 7, 1), () => {
    rect(cx - 3, by - 9, 7, 6, WOOD.dd); rect(cx - 2, by - 8, 5, 4, WOOD.m);
    rect(cx - 3, by - 4, 7, 2, WOOD.l); rect(cx - 3, by - 2, 1, 2, WOOD.dd); rect(cx + 3, by - 2, 1, 2, WOOD.dd);
    px(cx + (flip ? 1 : -1), by - 7, ROSE.m);
  }, { x: cx - 3, y: by - 3, w: 7, h: 3 }, { key: flip ? 'chair_r' : 'chair_l', x: cx, by });
  chair(74, 64, false); chair(104, 64, true);
  add(64, () => shE(90, 64, 13, 2), () => {
    ell(89, 57, 12, 6, WOOD.dd); ell(89, 56.5, 11, 5, WOOD.l); ell(89, 57, 10, 4, WOOD.m);
    rect(88, 62, 3, 2, WOOD.dd);
    ell(89, 56, 6, 2.5, CREAM); for (let x = 84; x < 95; x += 2) px(x, 57, ROSE.l);
    rect(88, 51, 3, 5, '#8fb8ff'); rect(88, 51, 3, 1, '#cfe0ff');
    [[87, 49, '#ff8a7a'], [89, 48, '#ffd27f'], [91, 49, ROSE.m], [88, 47, '#b9a8e6']].forEach(([fx, fy, c]) => { px(fx, fy, c); px(fx, fy + 1, '#57a254'); });
    rect(81, 55, 3, 2, CREAM); px(84, 55, CREAM); rect(95, 55, 3, 2, CREAM); px(94, 55, CREAM);
  }, { x: 78, y: 58, w: 23, h: 6 }, { key: 'table', x: 89, by: 64 });

  // kitchen island with a kettle and fruit
  add(92, () => shR(12, 92, 34, 2), () => {
    rect(11, 78, 34, 6, '#e3cfc6'); rect(12, 78, 32, 1, '#fffaf3'); rect(11, 83, 34, 1, '#c9b4aa');
    rect(11, 84, 34, 8, WOOD.dd); rect(12, 85, 32, 6, '#b8e3d0');
    for (const dx of [13, 24, 35]) { rect(dx, 86, 8, 4, '#9fd9c2'); rect(dx + 3, 87, 2, 1, WOOD.d); }
    ell(18, 80, 3.5, 1.6, '#5c4d61'); ell(18, 80, 2.5, 1, '#7d766e');
    rect(16, 75, 5, 5, '#ff8fab'); rect(17, 74, 3, 1, '#ff8fab'); rect(21, 76, 1, 2, '#ff8fab'); px(18, 73, INK); rect(17, 76, 1, 2, '#ffd6df');
    ell(34, 79, 4, 1.6, '#c98a6a'); [[32, 78, '#ff5a3c'], [34, 77, '#ffd27f'], [36, 78, '#7cc461'], [33, 77, '#ff5a3c']].forEach(([fx, fy, c]) => { px(fx, fy, c); px(fx + 1, fy, c); });
    rect(26, 76, 4, 4, CREAM); rect(26, 76, 4, 1, '#ffffff'); px(30, 77, CREAM);
  }, { x: 11, y: 82, w: 34, h: 10 }, { key: 'kitchen', x: 28, by: 92 });

  // pet bed for your walking buddy, and plants
  add(94, () => shE(148, 94, 9, 2), () => {
    ell(148, 90, 9, 4.5, '#b9a8e6'); ell(148, 90, 7, 3, '#e6dcff'); ell(148, 91, 5, 2, '#d3c6f5');
    px(147, 89, '#ff9fb2'); px(149, 89, '#ff9fb2'); px(148, 90, '#ff9fb2');
  }, null, { key: 'pet_bed', x: 148, by: 94 });
  const plant = (cx, by, big) => { const r = big ? 6 : 4; add(by, () => shE(cx + 1, by, r, 1.5), () => {
    rect(cx - r + 2, by - (big ? 7 : 5), 2 * r - 3, big ? 7 : 5, '#c25e48'); rect(cx - r + 2, by - (big ? 7 : 5), 2 * r - 3, 1, '#e0735e');
    ell(cx, by - (big ? 12 : 8), r, r * 0.8, '#3f7f47'); ell(cx - 2, by - (big ? 14 : 10), r * 0.6, r * 0.45, '#57a254'); ell(cx + 2, by - (big ? 13 : 9), r * 0.5, r * 0.4, '#7cc461');
  }, { x: cx - r + 2, y: by - 3, w: 2 * r - 3, h: 3 }, { key: big ? 'plant_big' : 'plant_small', x: cx, by }); };
  plant(162, 100, true); plant(14, 50, false); plant(57, 47, false);

  // baked characters (design mockup only)
  for (const a of opts.actors || []) add(a.depth ?? a.by, a.noShadow ? null : () => shE(a.cx + 1, a.by, 6, 1.8), () => sprite(a.rows, a.pal, a.cx, a.by));

  // ---------- compose ----------
  const { ground, sprites, items } = composeObjects({ W, H, S, objs, getG: () => G, setG: (g) => { G = g; }, shade, bare: BARE });

  const result = {
    W, H, ground, sprites, solids, items,
    // [x, y, radius, minimum alpha]: the fire and the lamps always glow
    lights: [[26, 15, 14, 0], [109, 15, 14, 0], [149, 30, 26, 0.6], [89, 7, 24, 0.2]].concat(BARE ? [] : [[49, 28, 11, 0.45], [127, 18, 12, 0.45]]),
  };
  if (opts.flat) {
    const flat = ground.slice();
    for (const s of sprites) for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const c = s.pixels[y * s.w + x]; if (c) flat[(s.y + y) * W + s.x + x] = c; }
    result.flat = flat;
  }
  return result;
}
