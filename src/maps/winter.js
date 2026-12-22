// Frostfall: a little snowy village up the path from the town's top-left
// corner. A big Holiday Tree in the plaza (gifts for each other go under it),
// Juniper's gift-wrap stall, the Snowy Paddock (a winter home for pets), the
// Glacier Aquarium (the Ice tank) and a frozen pond to ice-fish on.
// Native 312×200, shown at 4× like the town. Returns ground, sprites (y-sorted),
// solids and lights, like the other builders.

import { composeObjects } from './compose.js';

export const WINTER = {
  W: 312, H: 200,
  SPAWN: { x: 156, y: 188 },                 // arriving up the path from town
  EXIT: { x: 146, w: 20 },                   // the path back down, along the bottom edge
  TREE: { x: 156, y: 92 },                   // the Holiday Tree (its base)
  PADDOCK: { x0: 10, x1: 108, y0: 46, y1: 124, gate: { x: 50, w: 20 } },
  AQUA: { x0: 214, x1: 294, top: 30, bot: 84, door: { x: 246, y: 72, w: 14, h: 12 } },
  POND: { x: 250, y: 156, rx: 46, ry: 20 },
  HOLE: { x: 244, y: 154 },                  // the ice-fishing hole
  FISH_SPOT: { x: 230, y: 157 },             // where you stand to fish
  STALL: { x: 82, y: 150 },                  // Juniper stands here, behind the counter
};

export function buildWinter() {
  const { W, H } = WINTER;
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
  const cache = {};
  const shade = (c) => { if (!c) return c; if (cache[c]) return cache[c]; const a = hex(c), t = [92, 110, 160]; return (cache[c] = toHex(a.map((v, i) => v * 0.78 + t[i] * 0.22))); };
  const objs = [];
  const add = (y, sh, draw, solid) => { objs.push({ y, sh, draw }); if (solid) solids.push(solid); };

  const INK = '#4a3a4f', CREAM = '#fff6ea', RED = '#e0453f', RED_D = '#b8322f', GREEN = '#57a254', GREEN_D = '#3f7f47', GOLD = '#ffd27f';
  const SN = { a: '#f4f8ff', b: '#e8eff9', d: '#d6e2f1', l: '#ffffff' };
  const COB = { a: '#d3dbe6', b: '#c3ccd9', d: '#a9b4c4', l: '#e3e9f1' };

  // ---------- ground: snow, a cobbled plaza dusted with it, and trodden paths ----------
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const r = rnd(); px(x, y, r < 0.05 ? SN.d : r < 0.2 ? SN.b : r < 0.24 ? SN.l : SN.a); }
  const cobble = (x, y) => {
    const ox = (Math.floor(y / 4) % 2) * 3, bx = Math.floor((x + ox) / 6), by = Math.floor(y / 4);
    const edge = (x + ox) % 6 === 0 || y % 4 === 0;
    // snow lies in the cracks and on some stones
    px(x, y, edge ? (rnd() < 0.4 ? SN.b : COB.d) : (bx * 5 + by * 3) % 7 === 0 ? SN.a : (bx * 7 + by * 3) % 5 === 0 ? COB.b : (bx + by) % 7 === 0 ? COB.l : COB.a);
  };
  ell(156, 118, 72, 34, null, cobble);
  const trod = (x, y) => px(x, y, rnd() < 0.3 ? '#dfe7f2' : rnd() < 0.5 ? '#cfd9e8' : '#d8e1ee');
  for (let y = 140; y < H; y++) for (let x = 146; x < 166; x++) trod(x, y);                  // down to town
  for (let y = 84; y < 104; y++) for (let x = 244; x < 262; x++) trod(x, y);                 // to the aquarium
  for (let x = 212; x < 250; x++) for (let y = 118; y < 132; y++) trod(x, y + Math.round((x - 212) * 0.4)); // to the pond
  for (let y = 124; y < 136; y++) for (let x = 52; x < 90; x++) trod(x, y);                   // past the paddock gate
  // footprints wandering about
  for (let k = 0; k < 14; k++) { const x = 120 + k * 3, y = 168 - k * 2 + (k % 2) * 2; px(x, y, '#c9d3e2'); px(x + 1, y, '#c9d3e2'); }

  // ---------- back: snowy pines and a white hedge ----------
  const pine = (cx, base, h, lit) => add(base, () => shE(cx + 2, base, h / 4, 2), () => {
    for (let k = 0; k < h; k++) {
      const half = Math.floor((k / h) * (h / 2.4)) + (k % 5 === 4 ? 1 : 0);
      const y = base - 3 - h + k;
      rect(cx - half, y, half * 2 + 1, 1, k % 5 === 0 ? '#4f8f5a' : k % 2 ? '#2e5b3a' : '#3f7f47');
      if (k % 5 === 0) { rect(cx - half, y, Math.max(1, half - 1), 1, SN.a); px(cx + half, y, SN.a); }
      if (lit && k > 3 && k % 4 === 2 && half > 1) { px(cx - half + 1, y, [RED, GOLD, '#8fd0f0', '#ff9fb2'][k % 4]); px(cx + half - 1, y + 1, [GOLD, '#ff9fb2', RED, '#8fd0f0'][k % 4]); }
    }
    rect(cx - 1, base - 3, 3, 3, '#6b4430');
  }, { x: cx - 2, y: base - 3, w: 5, h: 3 });
  for (let x = -6; x < W + 10; x += 13) {
    const cx = x + Math.floor(rnd() * 5), cy = 8 + Math.floor(rnd() * 4);
    for (let k = 0; k < 22; k++) { const half = Math.floor(k / 2.2); rect(cx - half, cy - 10 + k, half * 2 + 1, 1, k % 5 === 0 ? SN.a : k % 2 ? '#2e5b3a' : '#3f7f47'); }
  }
  for (let x = 0; x < W; x++) { const h = 22 + Math.round(Math.sin(x / 5) * 1.5); for (let y = 18; y < h + 6; y++) px(x, y, y < h - 1 ? SN.a : y > h + 3 ? SN.d : y % 3 === 0 ? '#2e5b3a' : '#3f7f47'); }
  pine(124, 50, 22, true); pine(196, 52, 20, true); pine(304, 120, 26, false); pine(298, 186, 22, false); pine(12, 190, 24, false); pine(118, 196, 18, false); pine(196, 192, 20, true);

  // ---------- the Holiday Tree ----------
  const T = WINTER.TREE;
  add(T.y, () => shE(T.x + 4, T.y, 26, 5), () => {
    const top = T.y - 64;
    for (let k = 0; k < 60; k++) {
      const tier = Math.floor(k / 15), within = k % 15;
      const half = 4 + tier * 6 + Math.floor(within * 0.9);
      const y = top + 4 + k;
      for (let x = -half; x <= half; x++) {
        const edge = Math.abs(x) >= half - 1;
        px(T.x + x, y, within === 0 && Math.abs(x) < half - 2 ? SN.a : edge && within % 3 === 0 ? SN.a : (x + k) % 5 === 0 ? '#2e5b3a' : (x * 3 + k) % 7 === 0 ? '#4f8f5a' : '#3f7f47');
      }
      // a red ribbon garland wrapping round each tier
      const gx = Math.round(-half + ((within / 15) * 2 * half));
      if (within > 2) { px(T.x + gx, y, RED); px(T.x + gx + 1, y, RED_D); }
    }
    // baubles
    for (let k = 0; k < 26; k++) { const yy = top + 10 + Math.floor(rnd() * 52), half = 4 + Math.floor((yy - top - 4) / 15) * 6 + ((yy - top - 4) % 15) * 0.9; const xx = T.x + Math.round((rnd() * 2 - 1) * (half - 2)); const c = ['#e0453f', '#ffd27f', '#8fd0f0', '#ff9fb2', '#b9a8e6'][k % 5]; px(xx, yy, c); px(xx + 1, yy, c); px(xx, yy + 1, c); px(xx + 1, yy + 1, shade(c)); }
    // trunk and a little skirt of snow
    rect(T.x - 3, T.y - 4, 7, 4, '#6b4430'); rect(T.x - 2, T.y - 4, 2, 4, '#8a5a3c');
    // the star
    const sy = top + 1;
    for (const [dx, dy] of [[0, -4], [0, -3], [-1, -2], [0, -2], [1, -2], [-4, -1], [-3, -1], [-2, -1], [-1, -1], [0, -1], [1, -1], [2, -1], [3, -1], [4, -1], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [-2, 1], [-1, 1], [1, 1], [2, 1], [-3, 2], [3, 2]]) px(T.x + dx, sy + dy, GOLD);
    px(T.x, sy - 1, '#fff6c9'); px(T.x, sy, '#fff6c9');
  }, { x: T.x - 12, y: T.y - 8, w: 24, h: 8 });

  // ---------- the Snowy Paddock: a candy-cane fence round a patch of fresh snow ----------
  const P = WINTER.PADDOCK;
  for (let y = P.y0 + 2; y < P.y1; y++) for (let x = P.x0 + 2; x < P.x1 - 2; x++) if (rnd() < 0.08) px(x, y, SN.l);
  // candy-cane posts (striped, with a hook) and red-and-white rails, outlined so they read on snow
  const post = (x, by) => {
    rect(x - 2, by - 13, 5, 14, INK);
    for (let k = 0; k < 12; k++) rect(x - 1, by - k, 3, 1, (k >> 1) % 2 ? RED : CREAM);
    rect(x - 1, by - 13, 4, 2, CREAM); rect(x + 2, by - 12, 2, 3, RED); px(x + 3, by - 13, INK); px(x + 4, by - 12, INK); px(x + 4, by - 11, INK);
  };
  const rail = (x0, x1, by) => {
    rect(x0, by - 10, x1 - x0, 4, INK); rect(x0, by - 9, x1 - x0, 2, CREAM);
    for (let x = x0; x < x1; x++) if (x % 4 < 2) px(x, by - 9, RED);
    rect(x0, by - 5, x1 - x0, 3, INK); rect(x0, by - 4, x1 - x0, 1, '#ffd6df');
  };
  // back fence (behind everything in the paddock)
  add(P.y0, null, () => { rail(P.x0, P.x1, P.y0); for (let x = P.x0; x <= P.x1; x += 8) post(x, P.y0); }, { x: P.x0, y: P.y0 - 2, w: P.x1 - P.x0, h: 3 });
  // side fences, a post at a time so they y-sort with pets and players
  for (let y = P.y0 + 8; y <= P.y1; y += 8) for (const x of [P.x0, P.x1]) add(y, null, () => { rect(x - 1, y - 9, 3, 9, INK); rect(x, y - 9, 1, 9, CREAM); post(x, y); }, null);
  solids.push({ x: P.x0 - 1, y: P.y0, w: 3, h: P.y1 - P.y0 }, { x: P.x1 - 1, y: P.y0, w: 3, h: P.y1 - P.y0 });
  // front fence, with the gate gap
  const G1 = P.gate.x, G2 = P.gate.x + P.gate.w;
  add(P.y1, null, () => {
    rail(P.x0, G1, P.y1); rail(G2, P.x1, P.y1);
    for (let x = P.x0; x <= P.x1; x += 8) if (x <= G1 || x >= G2) post(x, P.y1);
    post(G1, P.y1); post(G2, P.y1);
    // a wreath on each gate post, and a little sign
    for (const gx of [G1, G2]) { ell(gx, P.y1 - 13, 2.5, 2.5, GREEN); px(gx, P.y1 - 13, null); px(gx - 1, P.y1 - 15, RED); px(gx + 1, P.y1 - 11, RED); }
  }, null);
  solids.push({ x: P.x0, y: P.y1 - 2, w: G1 - P.x0 + 1, h: 3 }, { x: G2, y: P.y1 - 2, w: P.x1 - G2 + 1, h: 3 });
  add(P.y1 + 12, null, () => {
    const sx = G1 - 16;
    rect(sx + 5, P.y1 + 2, 2, 10, '#6b4430'); rect(sx, P.y1 - 6, 12, 8, '#8a5a3c'); rect(sx + 1, P.y1 - 5, 10, 6, '#d29d66');
    // a paw and a snowflake on the sign
    for (const [dx, dy] of [[3, -3], [4, -3], [3, -2], [4, -2], [2, -4], [5, -4], [3, -5], [4, -5]]) px(sx + dx, P.y1 + dy, INK);
    for (const [dx, dy] of [[8, -3], [7, -3], [9, -3], [8, -4], [8, -2]]) px(sx + dx, P.y1 + dy, '#5aa9e6');
    rect(sx, P.y1 - 7, 12, 1, SN.a);
  }, { x: G1 - 12, y: P.y1 + 9, w: 4, h: 3 });

  // ---------- the Glacier Aquarium ----------
  const A = WINTER.AQUA, D = A.door;
  add(A.bot, () => shR(A.x0 + 3, A.bot, A.x1 - A.x0, 3), () => {
    const wallTop = A.top + 18;
    for (let y = wallTop; y < A.bot; y++) for (let x = A.x0; x < A.x1; x++) px(x, y, (y - wallTop) % 6 === 5 ? '#a9cbe8' : ((x - A.x0 + Math.floor((y - wallTop) / 6) * 5) % 10 === 0 ? '#a9cbe8' : (x + y) % 11 === 0 ? '#e8f7ff' : '#cfe6f7'));
    rect(A.x0, A.bot - 4, A.x1 - A.x0, 4, '#8fb0cf'); rect(A.x0, A.bot - 4, A.x1 - A.x0, 1, '#bcd4ea');
    // a snowy dome roof
    const cx = (A.x0 + A.x1) / 2;
    ell(cx, wallTop + 2, (A.x1 - A.x0) / 2 + 4, 20, null, (x, y) => { if (y <= wallTop + 2) px(x, y, (x + y) % 9 === 0 ? SN.d : SN.a); });
    for (let x = A.x0 - 3; x < A.x1 + 3; x++) { px(x, wallTop + 2, SN.d); if (x % 4 === 0) rect(x, wallTop + 3, 1, 2 + (x % 3), '#e8f7ff'); } // icicles
    rect(cx - 1, A.top - 2, 2, 4, '#8fb0cf'); ell(cx, A.top - 3, 2, 2, GOLD);
    // round windows with fish in them
    for (const wx of [A.x0 + 13, A.x1 - 13]) {
      ell(wx, wallTop + 14, 7, 7, '#6b8fb0'); ell(wx, wallTop + 14, 6, 6, '#7fb8e6'); ell(wx - 2, wallTop + 12, 2, 2, '#bfe6fb');
      const fc = wx < cx ? '#ff9fb2' : GOLD; rect(wx - 2, wallTop + 15, 4, 2, fc); px(wx + 2, wallTop + 14, fc); px(wx + 2, wallTop + 17, fc); px(wx - 2, wallTop + 15, INK);
    }
    // door with a frosty arch
    ell(D.x + D.w / 2, D.y - 2, D.w / 2 + 2, 7, '#5a7fa8');
    rect(D.x - 1, D.y - 2, D.w + 2, D.h + 2, '#5a7fa8'); rect(D.x, D.y - 4, D.w, D.h + 4, '#8fd0f0'); ell(D.x + D.w / 2, D.y - 3, D.w / 2, 5, '#8fd0f0');
    rect(D.x + D.w / 2 - 1, D.y - 6, 1, D.h + 6, '#5a9fd0'); px(D.x + D.w - 3, D.y + 4, GOLD);
    // the sign: a snowflake and a fish
    rect(cx - 13, wallTop - 6, 26, 9, CREAM); rect(cx - 13, wallTop + 2, 26, 1, '#8fb0cf');
    for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1], [-2, -2], [2, 2], [-2, 2], [2, -2]]) px(cx - 6 + dx, wallTop - 2 + dy, '#5aa9e6');
    rect(cx + 2, wallTop - 3, 6, 3, '#5aa9e6'); px(cx + 8, wallTop - 4, '#5aa9e6'); px(cx + 8, wallTop, '#5aa9e6'); px(cx + 3, wallTop - 2, INK);
  }, { x: A.x0 - 2, y: A.top + 22, w: A.x1 - A.x0 + 4, h: A.bot - A.top - 22 });

  // ---------- the frozen pond ----------
  const PO = WINTER.POND, HO = WINTER.HOLE;
  ell(PO.x, PO.y, PO.rx + 3, PO.ry + 2, SN.l);
  ell(PO.x, PO.y, PO.rx, PO.ry, '#9fc8e6');
  ell(PO.x, PO.y - 1, PO.rx - 2, PO.ry - 2, null, (x, y) => px(x, y, (x * 2 + y * 5) % 23 === 0 ? '#ffffff' : (x + y * 3) % 17 === 0 ? '#e8f7ff' : '#cfeefe'));
  for (let k = 0; k < 9; k++) { const x = PO.x - 30 + k * 7, y = PO.y - 8 + (k % 3) * 6; rect(x, y, 4, 1, '#ffffff'); px(x + 4, y + 1, '#ffffff'); } // skate marks
  ell(HO.x, HO.y, 5, 2.6, '#e8f7ff'); ell(HO.x, HO.y, 4, 2, '#2f5f8f'); ell(HO.x - 1, HO.y - 0.5, 2, 0.8, '#5a8fc0');
  solids.push({ x: HO.x - 4, y: HO.y - 2, w: 8, h: 4 });
  // a stool and a bucket by the hole
  add(WINTER.FISH_SPOT.y + 6, () => shE(WINTER.FISH_SPOT.x - 7, WINTER.FISH_SPOT.y + 6, 4, 1), () => {
    const bx = WINTER.FISH_SPOT.x - 9, by = WINTER.FISH_SPOT.y + 6;
    rect(bx, by - 5, 5, 5, '#8fa9c2'); rect(bx, by - 5, 5, 1, '#bcd4ea'); rect(bx + 1, by - 6, 3, 1, '#6b7f96'); px(bx + 2, by - 4, '#5aa9e6');
  }, null);

  // ---------- Juniper's gift-wrap stall ----------
  const ST = WINTER.STALL, sb = ST.y + 8;
  add(sb, () => shR(ST.x - 15, sb, 32, 2), () => {
    // counter with a striped cloth
    rect(ST.x - 15, sb - 8, 30, 8, '#8a5432'); rect(ST.x - 15, sb - 8, 30, 2, '#d29d66');
    for (let x = ST.x - 15; x < ST.x + 15; x += 4) rect(x, sb - 6, 2, 6, x % 8 === 0 ? '#ffd6df' : '#d8fbec');
    rect(ST.x - 15, sb - 1, 30, 1, '#6b4430');
    // wrapped presents on the counter
    for (const [dx, w, h, c, r] of [[-12, 6, 4, RED, GOLD], [-5, 5, 5, '#8fd0f0', CREAM], [6, 7, 3, GREEN, RED]]) { rect(ST.x + dx, sb - 8 - h, w, h, c); rect(ST.x + dx + (w >> 1), sb - 8 - h, 1, h, r); px(ST.x + dx + (w >> 1) - 1, sb - 9 - h, r); px(ST.x + dx + (w >> 1) + 1, sb - 9 - h, r); }
    // posts and a red-and-white awning
    rect(ST.x - 16, sb - 34, 2, 34, '#6b4430'); rect(ST.x + 14, sb - 34, 2, 34, '#6b4430');
    for (let y = sb - 38; y < sb - 32; y++) for (let x = ST.x - 18; x < ST.x + 18; x++) px(x, y, Math.floor((x - ST.x + 18) / 3) % 2 ? CREAM : RED);
    for (let x = ST.x - 18; x < ST.x + 18; x += 3) px(x + 1, sb - 32, Math.floor((x - ST.x + 18) / 3) % 2 ? CREAM : RED);
    rect(ST.x - 18, sb - 39, 36, 1, SN.a);
    // a hanging sign with a bow
    rect(ST.x - 6, sb - 31, 12, 7, CREAM); rect(ST.x - 6, sb - 25, 12, 1, '#c0607e');
    rect(ST.x - 1, sb - 30, 2, 4, RED); rect(ST.x - 4, sb - 29, 8, 2, RED); px(ST.x - 3, sb - 30, RED_D); px(ST.x + 2, sb - 30, RED_D);
  }, { x: ST.x - 16, y: sb - 5, w: 32, h: 5 });

  // ---------- lamps with wreaths, a snowman, a sled ----------
  const lamp = (lx, by) => add(by, () => shE(lx + 4, by, 4, 1.5), () => {
    rect(lx - 1, by - 2, 4, 2, INK); rect(lx, by - 20, 2, 18, INK); rect(lx, by - 20, 1, 18, '#6b5a70');
    rect(lx - 3, by - 28, 8, 8, INK); rect(lx - 2, by - 27, 6, 6, '#ffe08a'); rect(lx - 1, by - 26, 3, 3, '#fff6c9'); rect(lx - 4, by - 29, 10, 1, INK); rect(lx - 3, by - 30, 8, 1, SN.a);
    ell(lx + 1, by - 16, 3, 2.5, GREEN); px(lx + 1, by - 16, '#6b5a70'); px(lx - 1, by - 17, RED); px(lx + 3, by - 15, RED); px(lx + 1, by - 13, RED);
  }, { x: lx - 1, y: by - 3, w: 4, h: 3 });
  lamp(96, 104); lamp(214, 104); lamp(132, 156); lamp(180, 156);
  const snowman = (cx, by) => add(by, () => shE(cx + 3, by, 7, 2), () => {
    ell(cx, by - 5, 6, 5, SN.a); ell(cx, by - 13, 4.5, 4, SN.a); ell(cx - 1, by - 14, 2, 1.5, '#ffffff');
    px(cx - 2, by - 14, INK); px(cx + 1, by - 14, INK); px(cx, by - 12, '#ff9f45'); px(cx + 1, by - 12, '#ff9f45');
    rect(cx - 4, by - 10, 9, 2, RED); rect(cx + 2, by - 9, 2, 4, RED); px(cx, by - 6, INK); px(cx, by - 3, INK);
    rect(cx - 3, by - 18, 7, 1, INK); rect(cx - 2, by - 22, 5, 4, INK); rect(cx - 2, by - 19, 5, 1, RED);
    px(cx - 6, by - 8, '#8a5a3c'); px(cx - 7, by - 9, '#8a5a3c'); px(cx + 6, by - 8, '#8a5a3c'); px(cx + 7, by - 9, '#8a5a3c');
  }, { x: cx - 5, y: by - 3, w: 10, h: 3 });
  snowman(118, 132); snowman(292, 108);
  add(178, null, () => { const x = 24, y = 178; rect(x, y - 4, 14, 3, RED); rect(x, y - 4, 14, 1, '#ff7a6e'); rect(x + 2, y - 1, 1, 1, '#6b4430'); rect(x + 11, y - 1, 1, 1, '#6b4430'); rect(x - 1, y, 16, 1, GOLD); px(x + 15, y - 1, GOLD); }, null);
  // string lights between the front lamps (the bulbs twinkle in the scene)
  for (let x = 134; x < 180; x++) { const sag = Math.round(Math.sin(((x - 134) / 46) * Math.PI) * 6); px(x, 128 + sag, '#5c4d61'); }

  const { ground, sprites } = composeObjects({ W, H, S, objs, getG: () => G, setG: (g) => { G = g; }, shade, bare: false });
  solids.push({ x: 0, y: 0, w: W, h: 30 }); // the back hedge
  return {
    W, H, ground, sprites, solids,
    lights: [[WINTER.TREE.x, WINTER.TREE.y - 30, 34], [96, 78, 14], [214, 78, 14], [132, 130, 14], [180, 130, 14], [A.x0 + 13, A.top + 32, 10], [A.x1 - 13, A.top + 32, 10], [D.x + D.w / 2, D.y, 12], [ST.x, ST.y - 10, 16], [124, 36, 10], [196, 38, 10]],
  };
}
