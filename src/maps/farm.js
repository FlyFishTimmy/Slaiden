// Meadow Farm, west of the valley along the path from the garden corner: a
// fenced field of twelve garden plots, the greenhouse (build it once and
// seasonal crops grow all year), a seed cart, the Crop Log board, a red barn
// and plenty of grass to decorate. Native 312×192, shown at 4× like the valley.
// Returns ground, sprites (y-sorted), solids and lights, like the other builders.

import { composeObjects } from './compose.js';

export const FARM = {
  W: 312, H: 192,
  SPAWN: { x: 300, y: 156 },                  // arriving along the path from the valley
  EXIT: { y: 148, h: 18 },                    // the path off the right edge
  FIELD: { x0: 30, x1: 170, y0: 74, y1: 176, gate: { x: 160, y: 120, h: 20 } }, // fenced; the gate is on the east side
  GREENHOUSE: { x0: 196, x1: 286, top: 38, bot: 92, door: { x: 234, w: 14 } },
  CART: { x: 214, y: 132 },                   // the seed cart (its front)
  BOARD: { x: 266, y: 128 },                  // the Crop Log board
  BARN: { x0: 22, x1: 108, top: 6, bot: 62 },
};
// Plot centres in unlock order: the row nearest the gate first.
export const FARM_PLOTS = [];
for (const y of [104, 128, 152]) for (const x of [140, 112, 84, 56]) FARM_PLOTS.push({ x, y });

export function buildFarm() {
  const { W, H } = FARM;
  let G = new Array(W * H).fill(null);
  const S = new Uint8Array(W * H);
  const solids = [];
  let seed = 4202611;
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
  const shade = (c) => { if (!c) return c; if (cache[c]) return cache[c]; const a = hex(c), t = [60, 90, 70]; return (cache[c] = toHex(a.map((v, i) => v * 0.8 + t[i] * 0.2))); };
  const objs = [];
  const add = (y, sh, draw, solid) => { objs.push({ y, sh, draw }); if (solid) solids.push(solid); };

  const INK = '#4a3a4f', CREAM = '#fff6ea', RED = '#c9493f', RED_D = '#9a3530', RED_L = '#e06a5a';
  const WOOD = '#a86a3e', WOOD_D = '#6b4430', WOOD_L = '#c98a50', GLASS = '#bfe6fb', GLASS_D = '#8fc6e3';
  const GR = { a: '#7cc461', b: '#72b858', d: '#5fa24c', l: '#8fd473' };
  const DIRT = { a: '#d9b98a', b: '#cdaa78', d: '#b8945f' };
  const F = FARM.FIELD, GH = FARM.GREENHOUSE, BN = FARM.BARN;

  // ---------- ground: meadow grass, a dirt path in from the east, the tilled field ----------
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const r = rnd(); px(x, y, r < 0.06 ? GR.d : r < 0.2 ? GR.b : r < 0.25 ? GR.l : GR.a); }
  const path = (x, y) => px(x, y, rnd() < 0.2 ? DIRT.b : rnd() < 0.08 ? DIRT.d : DIRT.a);
  for (let y = 146; y < 168; y++) for (let x = 176; x < W; x++) if (y > 147 + (x % 9 === 0) && y < 166 - (x % 7 === 0)) path(x, y);
  for (let y = 112; y < 168; y++) for (let x = 170; x < 186; x++) path(x, y);              // up to the gate
  for (let y = 92; y < 150; y++) for (let x = GH.door.x - 2; x < GH.door.x + GH.door.w + 2; x++) path(x, y); // to the greenhouse
  for (let y = 128; y < 150; y++) for (let x = FARM.BOARD.x - 6; x < FARM.BOARD.x + 6; x++) path(x, y);
  // the field: soft brown soil in furrows
  for (let y = F.y0; y < F.y1; y++) for (let x = F.x0; x < F.x1; x++) { const r = (y - F.y0) % 6; let c = '#9a6a45'; if (r === 0) c = '#b07c52'; if (r === 4 || r === 5) c = '#865a3a'; if (rnd() < 0.05) c = '#b07c52'; px(x, y, c); }
  // grass tufts and little flowers
  for (let i = 0; i < 160; i++) { const x = Math.floor(rnd() * W), y = 64 + Math.floor(rnd() * (H - 64)); if (x > F.x0 - 4 && x < F.x1 + 4 && y > F.y0 - 4 && y < F.y1 + 4) continue; if (G[y * W + x] === DIRT.a || G[y * W + x] === DIRT.b) continue; px(x, y, GR.d); px(x + 1, y - 1, GR.d); px(x + 2, y, GR.d); }
  for (let i = 0; i < 40; i++) { const x = Math.floor(rnd() * W), y = 66 + Math.floor(rnd() * (H - 66)); if (x > F.x0 - 6 && x < F.x1 + 6 && y > F.y0 - 6 && y < F.y1 + 6) continue; const c = ['#ff9fb2', '#fff6ea', '#ffd27f', '#b9a8e6'][i % 4]; px(x, y, c); px(x - 1, y + 1, c); px(x + 1, y + 1, c); px(x, y + 2, c); px(x, y + 1, '#ffe27a'); }

  // ---------- the fence round the field (a gap for the gate on the east side) ----------
  const fenceTop = (y) => { rect(F.x0 - 3, y - 6, F.x1 - F.x0 + 6, 2, WOOD); rect(F.x0 - 3, y - 6, F.x1 - F.x0 + 6, 1, WOOD_L); rect(F.x0 - 3, y - 3, F.x1 - F.x0 + 6, 1, WOOD); for (let x = F.x0 - 3; x <= F.x1 + 2; x += 10) { rect(x, y - 9, 3, 9, WOOD_D); rect(x, y - 9, 3, 1, WOOD_L); } };
  add(F.y0, null, () => fenceTop(F.y0), { x: F.x0 - 3, y: F.y0 - 4, w: F.x1 - F.x0 + 6, h: 4 });
  add(F.y1 + 4, null, () => fenceTop(F.y1 + 4), { x: F.x0 - 3, y: F.y1, w: F.x1 - F.x0 + 6, h: 4 });
  const side = (x, y0, y1) => add(y1, null, () => { rect(x, y0 - 9, 3, y1 - y0 + 9, WOOD); rect(x, y0 - 9, 1, y1 - y0 + 9, WOOD_L); for (let y = y0; y < y1; y += 10) rect(x - 1, y, 5, 2, WOOD_D); }, { x, y: y0 - 4, w: 3, h: y1 - y0 + 4 });
  side(F.x0 - 4, F.y0, F.y1 + 4);
  side(F.x1 + 1, F.y0, F.gate.y);
  side(F.x1 + 1, F.gate.y + F.gate.h, F.y1 + 4);
  // gate posts with a little arch sign
  add(F.gate.y + 2, null, () => { rect(F.x1, F.gate.y - 12, 5, 12, WOOD_D); rect(F.x1, F.gate.y + F.gate.h - 10, 5, 12, WOOD_D); }, null);

  // ---------- the red barn (backdrop, top-left) ----------
  add(BN.bot, () => shR(BN.x0 + 4, BN.bot - 2, BN.x1 - BN.x0, 4), () => {
    const x0 = BN.x0, x1 = BN.x1, w = x1 - x0, mid = x0 + w / 2;
    // roof
    for (let k = 0; k < 20; k++) { const half = Math.round(w / 2 - 2 + k * 0.4) - Math.round((20 - k) * 1.1) + 4; rect(mid - half, BN.top + k, half * 2, 1, k % 4 === 0 ? '#7a4a6a' : '#6b3f5c'); }
    rect(x0 - 4, BN.top + 19, w + 8, 2, INK);
    // walls with planks
    rect(x0, BN.top + 21, w, BN.bot - BN.top - 21, RED);
    for (let x = x0 + 3; x < x1; x += 5) rect(x, BN.top + 21, 1, BN.bot - BN.top - 21, RED_D);
    rect(x0, BN.top + 21, w, 1, RED_L);
    // big doors with a white cross
    const dx = mid - 14, dy = BN.top + 32, dw = 28, dh = BN.bot - dy;
    rect(dx - 2, dy - 2, dw + 4, dh + 2, CREAM); rect(dx, dy, dw, dh, RED_D);
    for (let k = 0; k < dw; k++) { px(dx + k, dy + Math.round((k / dw) * (dh - 1)), CREAM); px(dx + k, dy + dh - 1 - Math.round((k / dw) * (dh - 1)), CREAM); }
    rect(mid, dy, 1, dh, CREAM);
    // hay loft window
    rect(mid - 6, BN.top + 22, 12, 8, CREAM); rect(mid - 5, BN.top + 23, 10, 6, '#f2c46d'); for (let k = 0; k < 4; k++) px(mid - 4 + k * 3, BN.top + 23, '#d9a040');
    rect(x0 - 1, BN.bot - 1, w + 2, 1, INK);
  }, { x: BN.x0, y: BN.top + 18, w: BN.x1 - BN.x0, h: BN.bot - BN.top - 18 });
  // hay bales and a water trough by the barn
  const bale = (x, y) => add(y, () => shE(x + 6, y, 7, 1.5), () => { rect(x, y - 7, 12, 7, '#e8c46a'); rect(x, y - 7, 12, 1, '#f6dc8a'); rect(x + 3, y - 7, 1, 7, '#c9a040'); rect(x + 8, y - 7, 1, 7, '#c9a040'); rect(x, y - 1, 12, 1, '#c9a040'); }, { x, y: y - 3, w: 12, h: 3 });
  bale(112, 58); bale(122, 62); bale(116, 52);

  // ---------- the greenhouse (top-right) ----------
  add(GH.bot, () => shR(GH.x0 + 4, GH.bot - 2, GH.x1 - GH.x0, 4), () => {
    const { x0, x1, top, bot } = GH, w = x1 - x0, mid = x0 + w / 2;
    // the base wall
    rect(x0, bot - 10, w, 10, '#c9b8a0'); rect(x0, bot - 10, w, 1, '#e3d6c2'); for (let x = x0 + 4; x < x1; x += 8) rect(x, bot - 9, 1, 9, '#a8987e');
    // glass walls and a pitched glass roof
    rect(x0, top + 16, w, bot - 10 - top - 16, GLASS);
    for (let k = 0; k < 18; k++) { const half = Math.round(w / 2 - (18 - k) * 1.6); if (half > 0) rect(mid - half, top + k, half * 2, 1, k % 3 ? GLASS : GLASS_D); }
    for (let x = x0; x <= x1; x += 9) rect(x, top + 16, 1, bot - 10 - top - 16, '#f4fbff');
    for (let y = top + 16; y < bot - 10; y += 9) rect(x0, y, w, 1, '#f4fbff');
    for (let k = 0; k < 18; k += 3) { const half = Math.round(w / 2 - (18 - k) * 1.6); if (half > 0) { px(mid - half, top + k, '#f4fbff'); px(mid + half - 1, top + k, '#f4fbff'); } }
    rect(mid, top, 1, bot - top - 10, '#f4fbff');
    // plants inside, behind the glass
    for (let x = x0 + 5; x < x1 - 4; x += 7) { const h = 5 + ((x * 7) % 6); rect(x, bot - 10 - h, 3, h, '#62b45a'); px(x + 1, bot - 11 - h, '#8fd473'); px(x, bot - 13 - (x % 4), ['#ff6a5a', '#ffd27f', '#ff9fb2', '#c0304a'][x % 4]); }
    // a shine on the glass
    for (let k = 0; k < 6; k++) px(x0 + 6 + k, top + 22 + k, '#ffffff');
    // the door
    const D = GH.door; rect(D.x - 1, bot - 15, D.w + 2, 15, INK); rect(D.x, bot - 14, D.w, 14, GLASS_D); rect(D.x + D.w / 2, bot - 14, 1, 14, INK); px(D.x + D.w / 2 - 2, bot - 7, '#ffd27f'); px(D.x + D.w / 2 + 2, bot - 7, '#ffd27f');
    rect(x0 - 1, bot - 1, w + 2, 1, INK);
  }, { x: GH.x0, y: GH.top + 14, w: GH.x1 - GH.x0, h: GH.bot - GH.top - 14 });

  // ---------- the seed cart ----------
  const CT = FARM.CART;
  add(CT.y, () => shE(CT.x + 2, CT.y, 15, 2), () => {
    const x = CT.x - 14, y = CT.y;
    rect(x, y - 12, 28, 8, WOOD); rect(x, y - 12, 28, 1, WOOD_L); rect(x, y - 5, 28, 1, WOOD_D);
    // seed packets on top
    [['#ff9f45', 2], ['#ff5a6e', 7], ['#7cc461', 12], ['#9f8fff', 17], ['#f2c46d', 22]].forEach(([c, dx]) => { rect(x + dx, y - 17, 4, 5, c); rect(x + dx, y - 17, 4, 1, CREAM); px(x + dx + 1, y - 15, CREAM); });
    // wheels and a handle
    ell(x + 6, y - 2, 3, 3, WOOD_D); px(x + 6, y - 2, WOOD_L); ell(x + 22, y - 2, 3, 3, WOOD_D); px(x + 22, y - 2, WOOD_L);
    rect(x + 28, y - 10, 6, 1, WOOD_D);
    // a striped awning on two poles
    rect(x + 1, y - 28, 1, 16, WOOD_D); rect(x + 26, y - 28, 1, 16, WOOD_D);
    for (let k = 0; k < 30; k++) rect(x - 1 + k, y - 31, 1, 4, Math.floor(k / 3) % 2 ? CREAM : '#7cc461');
    for (let k = 0; k < 30; k += 3) px(x - 1 + k + 1, y - 27, Math.floor(k / 3) % 2 ? CREAM : '#7cc461');
  }, { x: CT.x - 14, y: CT.y - 6, w: 28, h: 6 });

  // ---------- the Crop Log board ----------
  const BD = FARM.BOARD;
  add(BD.y, () => shE(BD.x + 2, BD.y, 9, 1.5), () => {
    const x = BD.x - 10, y = BD.y;
    rect(x + 2, y - 8, 2, 8, WOOD_D); rect(x + 16, y - 8, 2, 8, WOOD_D);
    rect(x, y - 24, 20, 16, WOOD); rect(x, y - 24, 20, 1, WOOD_L); rect(x + 1, y - 23, 18, 14, '#e3c79a');
    // pinned notes with little crops
    rect(x + 3, y - 21, 6, 5, CREAM); px(x + 5, y - 19, '#ff9f45'); px(x + 6, y - 19, '#ff9f45'); px(x + 5, y - 20, '#7cc461');
    rect(x + 11, y - 22, 6, 5, CREAM); px(x + 13, y - 20, '#ff5a6e'); px(x + 14, y - 20, '#ff5a6e'); px(x + 13, y - 21, '#7cc461');
    rect(x + 6, y - 15, 8, 4, '#fff3b0'); px(x + 9, y - 14, '#e0a83a'); px(x + 10, y - 14, '#e0a83a');
    px(x + 6, y - 21, RED); px(x + 14, y - 22, RED); px(x + 10, y - 15, RED);
    rect(x - 1, y - 26, 22, 2, '#7a4a6a');
  }, { x: BD.x - 9, y: BD.y - 3, w: 18, h: 3 });

  // ---------- trees along the top and a scarecrow in the field ----------
  const tree = (cx, by, r) => add(by, () => shE(cx + 3, by, r, 2), () => {
    rect(cx - 2, by - 10, 4, 10, '#8a5a3c'); rect(cx - 2, by - 10, 1, 10, '#a8714b');
    ell(cx, by - 14 - r * 0.6, r + 1, r, '#3e8a48'); ell(cx - 1, by - 15 - r * 0.6, r, r - 1, '#57a254'); ell(cx - 3, by - 17 - r * 0.6, r * 0.5, r * 0.4, '#7cc461');
  }, { x: cx - 3, y: by - 3, w: 6, h: 3 });
  for (const [x, y, r] of [[130, 30, 9], [154, 24, 8], [176, 32, 9], [296, 30, 8], [8, 90, 7], [10, 130, 8], [6, 176, 8], [300, 106, 7], [296, 186, 8]]) tree(x, y, r);
  add(118, null, () => {
    const x = 38, y = 118; // the scarecrow keeps watch at the field's west end
    rect(x, y - 22, 1, 22, WOOD_D); rect(x - 7, y - 17, 15, 1, WOOD_D);
    rect(x - 3, y - 17, 7, 9, '#5a8fd6'); rect(x - 3, y - 17, 7, 1, '#7fb3ff'); px(x - 1, y - 14, '#ffd27f'); px(x + 2, y - 12, '#ffd27f');
    rect(x - 7, y - 17, 3, 3, '#e8c46a'); rect(x + 5, y - 17, 3, 3, '#e8c46a');
    ell(x + 0.5, y - 21, 3, 3, '#f2d9a8'); px(x - 1, y - 21, INK); px(x + 2, y - 21, INK); px(x, y - 19, '#d9a040'); px(x + 1, y - 19, '#d9a040');
    rect(x - 4, y - 25, 9, 1, '#c98a50'); rect(x - 2, y - 28, 5, 3, '#c98a50'); px(x - 2, y - 26, RED);
  }, null);

  const { ground, sprites } = composeObjects({ W, H, S, objs, getG: () => G, setG: (g) => { G = g; }, shade, bare: false });
  solids.push({ x: 0, y: 0, w: W, h: 20 }); // the treeline at the back
  return {
    W, H, ground, sprites, solids,
    lights: [[GH.x0 + GH.x1 >> 1, GH.bot - 20, 26], [CT.x, CT.y - 16, 12], [BN.x0 + BN.x1 >> 1, BN.top + 26, 10]],
  };
}
