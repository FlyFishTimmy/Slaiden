// The town, up the stairs from the valley: a little plaza with a fountain and
// two shops — Bramble's Tailor (clothes) and Posy's Seeds (garden seeds).
// Native 312×192, shown at 4× like the valley. Returns the same shape as the
// other builders: ground, sprites (y-sorted), solids, lights.

import { composeObjects } from './compose.js';

export const TOWN = {
  W: 312, H: 192,
  SPAWN: { x: 148, y: 166 },            // arriving up the stairs
  EXIT: { x: 138, y: 184, w: 20, h: 8 }, // stairs back down to the valley
  // shopkeepers stand behind their stalls; you shop from the front
  TAILOR: { x: 102, y: 94, door: { x: 72, y: 74, w: 16, h: 12 } },
  SEEDS: { x: 210, y: 94, door: { x: 224, y: 74, w: 16, h: 12 } },
  FOUNTAIN: { x: 156, y: 128 },
  BOARD: { x: 232, y: 160 },           // the Daily Games board
  REQUESTS: { x: 94, y: 164 },         // the Village Requests board
  SHELTER: { x0: 6, x1: 58, top: 126, bot: 174, door: { x: 26, y: 162, w: 12, h: 12 } }, // the animal shelter
  EAST: { x: 308, y0: 88, y1: 102 },  // the street out to the riverside
  NORTH: { x0: 9, x1: 27, archY: 82 }, // the snowy path up to Frostfall, at the top left (the arch is where it meets the street)
};

export function buildTown() {
  const { W, H } = TOWN;
  let G = new Array(W * H).fill(null);
  const S = new Uint8Array(W * H);
  const solids = [];
  let seed = 20261221;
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
  const shade = (c) => { if (!c) return c; if (cache[c]) return cache[c]; const a = hex(c), t = [58, 42, 92]; return (cache[c] = toHex(a.map((v, i) => v * 0.7 + t[i] * 0.3))); };
  const sprite = (rows, pal, cx, by) => { const w = rows[0].length, x0 = Math.round(cx - w / 2), y0 = by - rows.length; rows.forEach((r, y) => { for (let x = 0; x < w; x++) { const c = pal[r[x]]; if (c) px(x0 + x, y0 + y, c); } }); };
  const objs = [];
  const add = (y, sh, draw, solid) => { objs.push({ y, sh, draw }); if (solid) solids.push(solid); };

  const INK = '#4a3a4f', CREAM = '#fff6ea';
  const GR = { a: '#88c96b', b: '#7abd5f', d: '#5f9f50', l: '#a7dc7f' };
  const COB = { a: '#e9dcc6', b: '#d9c9ae', d: '#bfae93', l: '#f6ecdb' };

  // ---------- ground ----------
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const r = rnd(); px(x, y, r < 0.06 ? GR.d : r < 0.2 ? GR.b : r < 0.25 ? GR.l : GR.a); }
  // cobbled plaza, a street in front of the shops, and the path down
  const cobble = (x, y) => { const bx = Math.floor((x + (Math.floor(y / 4) % 2) * 3) / 6), by = Math.floor(y / 4); const edge = (x + (Math.floor(y / 4) % 2) * 3) % 6 === 0 || y % 4 === 0; px(x, y, edge ? COB.d : (bx * 7 + by * 3) % 5 === 0 ? COB.b : (bx + by) % 7 === 0 ? COB.l : COB.a); };
  ell(156, 132, 118, 46, null, cobble);
  for (let y = 86; y < 104; y++) for (let x = 20; x < W; x++) cobble(x, y); // the street runs on east, to the river
  for (let y = 150; y < H; y++) for (let x = 136; x < 160; x++) cobble(x, y);
  // stairs down at the bottom
  for (let y = 182; y < H; y++) { const r = (y - 182) % 3; for (let x = 138; x < 158; x++) px(x, y, x === 138 || x === 157 ? '#8f7d66' : r === 0 ? '#efe2c8' : r === 1 ? '#d6c3a2' : '#b8a382'); }
  rect(137, 182, 1, 10, '#6e4d40'); rect(158, 182, 1, 10, '#6e4d40');
  // flowers in the grass
  for (let k = 0; k < 60; k++) { const x = Math.floor(rnd() * W), y = 100 + Math.floor(rnd() * 90); if (G[y * W + x] !== GR.a && G[y * W + x] !== GR.b) continue; const c = ['#ff9fb2', '#fff6ea', '#ffd27f', '#b9a8e6'][k % 4]; px(x, y, c); px(x, y + 1, GR.d); }

  // ---------- back: a row of trees and a hedge ----------
  for (let x = -6; x < W + 10; x += 15) {
    const cx = x + Math.floor(rnd() * 5), cy = 10 + Math.floor(rnd() * 4);
    ell(cx, cy, 11, 10, '#2e5b3a'); ell(cx, cy, 10, 9, '#3f7f47'); ell(cx - 2, cy - 2, 7, 6, '#57a254'); ell(cx - 4, cy - 4, 3, 2.5, '#7cc461');
  }
  for (let x = 0; x < W; x++) { const h = 22 + Math.round(Math.sin(x / 5) * 1.5); for (let y = 18; y < h + 6; y++) px(x, y, y > h + 3 ? '#2e5b3a' : y % 3 === 0 ? '#3f7f47' : '#57a254'); }

  // ---------- shops ----------
  const shop = ({ x0, x1, roof, roofDk, awnA, awnB, sign, door }) => {
    const top = 34, bot = 86;
    add(bot, () => { shR(x0 + 2, bot, x1 - x0, 3); }, () => {
      // walls (timber and plaster, like the cottage)
      for (let y = top + 12; y < bot; y++) for (let x = x0; x < x1; x++) px(x, y, (y % 6 === 5 && (x + y) % 3 === 0) ? '#f1dbbd' : '#fbead0');
      for (const bx of [x0, x0 + Math.floor((x1 - x0) / 2) - 1, x1 - 3]) { rect(bx, top + 12, 3, bot - top - 12, '#8a5a3c'); rect(bx + 2, top + 12, 1, bot - top - 12, '#6b4430'); }
      rect(x0, bot - 4, x1 - x0, 4, '#a39b90'); rect(x0, bot - 4, x1 - x0, 1, '#c2baae');
      // roof
      for (let y = top - 6; y < top + 14; y++) {
        const inset = Math.max(0, top + 2 - y) * 2;
        for (let x = x0 - 4 + inset; x < x1 + 4 - inset; x++) {
          const row = y - top + 6;
          px(x, y, row % 4 === 3 ? roofDk : ((x + (Math.floor(row / 4) % 2) * 2) % 5 === 0 ? roofDk : roof));
        }
      }
      rect(x0 - 4, top + 13, x1 - x0 + 8, 1, roofDk);
      // chimney
      rect(x1 - 18, top - 14, 7, 10, '#c25e48'); rect(x1 - 19, top - 15, 9, 2, '#8a3a34');
      // windows with displays
      const win = (wx) => { rect(wx, top + 22, 14, 12, '#6b4430'); rect(wx + 1, top + 23, 12, 10, '#bfe6fb'); rect(wx + 1, top + 23, 5, 3, '#e8f7ff'); rect(wx, top + 34, 14, 2, '#8a5a3c'); };
      win(x0 + 8); win(x1 - 22);
      sign.display(x0 + 8, top + 23); sign.display(x1 - 22, top + 23);
      // striped awning over the door
      const ax0 = door.x - 6, ax1 = door.x + door.w + 6;
      for (let y = door.y - 14; y < door.y - 8; y++) for (let x = ax0; x < ax1; x++) px(x, y, Math.floor((x - ax0) / 3) % 2 ? awnB : awnA);
      for (let x = ax0; x < ax1; x += 3) { px(x + 1, door.y - 8, Math.floor((x - ax0) / 3) % 2 ? awnB : awnA); }
      // door
      rect(door.x - 1, door.y - 8, door.w + 2, door.h + 8, '#6b4430');
      rect(door.x, door.y - 7, door.w, door.h + 7, '#b8743c');
      for (let y = door.y - 5; y < door.y + door.h; y += 4) rect(door.x + 1, y, door.w - 2, 1, '#8a5432');
      px(door.x + door.w - 3, door.y + 2, '#ffd27f');
      // hanging sign
      rect(door.x + door.w / 2 - 9, top + 2, 18, 10, '#6b4430'); rect(door.x + door.w / 2 - 8, top + 3, 16, 8, '#f6dc8a');
      sign.icon(door.x + door.w / 2, top + 11);
    }, { x: x0 - 2, y: top + 12, w: x1 - x0 + 4, h: bot - top - 12 });
  };
  const T = TOWN.TAILOR.door, SD = TOWN.SEEDS.door;
  shop({
    x0: 32, x1: 128, roof: '#ff9fb2', roofDk: '#e07a92', awnA: '#ff8fab', awnB: CREAM, door: T,
    sign: {
      icon: (cx, by) => sprite(['ooooooo', 'tttottt', '.ttttt.', '.ttttt.', '.ttttt.'].map((r) => r), { o: INK, t: '#8fb8ff' }, cx, by - 1),
      display: (x, y) => { sprite(['.tt.tt.', 'ttttttt', '.ttttt.', '.ttttt.'], { t: '#ff8fab' }, x + 4, y + 8); sprite(['.bb.', 'bbbb', 'bbbb'], { b: '#ffd27f' }, x + 10, y + 8); },
    },
  });
  shop({
    x0: 184, x1: 280, roof: '#7cc461', roofDk: '#4f8f45', awnA: '#7cc461', awnB: CREAM, door: SD,
    sign: {
      icon: (cx, by) => sprite(['.g.g.', 'ggggg', '..g..', 'bbbbb', '.bbb.'], { g: '#4f8f45', b: '#c25e48' }, cx, by - 1),
      display: (x, y) => { for (const [dx, c] of [[3, '#ff9f45'], [7, '#ff5a6e'], [11, '#9f8fff']]) { rect(x + dx - 1, y + 6, 3, 3, '#c25e48'); px(x + dx, y + 5, c); px(x + dx - 1, y + 4, '#57a254'); px(x + dx + 1, y + 4, '#57a254'); } },
    },
  });
  // little stalls in front of each shop with the shopkeeper's counter
  const stall = (cx, by, cloth) => add(by, () => shR(cx - 9, by, 20, 2), () => {
    rect(cx - 10, by - 8, 20, 8, '#8a5432'); rect(cx - 10, by - 8, 20, 2, '#d29d66');
    for (let x = cx - 10; x < cx + 10; x += 4) rect(x, by - 6, 2, 6, cloth);
    rect(cx - 10, by - 1, 20, 1, '#6b4430');
  }, { x: cx - 10, y: by - 5, w: 20, h: 5 });
  stall(TOWN.TAILOR.x, 102, '#ffd6df');
  stall(TOWN.SEEDS.x, 102, '#d8fbec');

  // ---------- fountain ----------
  const F = TOWN.FOUNTAIN;
  add(F.y + 6, () => shE(F.x + 3, F.y + 6, 20, 4), () => {
    ell(F.x, F.y + 1, 20, 7, '#8f897f'); ell(F.x, F.y, 19, 6, '#c4beb2'); ell(F.x, F.y + 0.5, 16, 4.6, '#3f8de0'); ell(F.x, F.y, 15, 4, '#5aa9e6'); ell(F.x - 3, F.y - 1, 8, 1.6, '#9fd8ff');
    rect(F.x - 2, F.y - 14, 4, 14, '#d6d0c4'); rect(F.x + 1, F.y - 14, 1, 14, '#b5afa3');
    ell(F.x, F.y - 14, 7, 2.2, '#8f897f'); ell(F.x, F.y - 14.5, 6, 1.6, '#9fd8ff');
    rect(F.x - 1, F.y - 20, 2, 6, '#cfeefe');
  }, { x: F.x - 18, y: F.y - 4, w: 36, h: 10 });

  // ---------- lamps, planters, benches ----------
  const lamp = (lx, by) => add(by, () => shE(lx + 4, by, 4, 1.5), () => {
    rect(lx - 1, by - 2, 4, 2, INK); rect(lx, by - 20, 2, 18, INK); rect(lx, by - 20, 1, 18, '#6b5a70');
    rect(lx - 3, by - 28, 8, 8, INK); rect(lx - 2, by - 27, 6, 6, '#ffe08a'); rect(lx - 1, by - 26, 3, 3, '#fff6c9'); rect(lx - 4, by - 29, 10, 1, INK); rect(lx - 2, by - 30, 6, 1, INK);
  }, { x: lx - 1, y: by - 3, w: 4, h: 3 });
  lamp(72, 124); lamp(256, 124); lamp(128, 168); lamp(168, 168);
  const planter = (cx, by) => add(by, () => shR(cx - 7, by, 16, 2), () => {
    rect(cx - 8, by - 6, 16, 6, '#b8743c'); rect(cx - 8, by - 6, 16, 1, '#d29d66'); rect(cx - 8, by - 1, 16, 1, '#8a5432');
    for (let k = 0; k < 7; k++) { const fx = cx - 6 + k * 2; px(fx, by - 8, ['#ff9fb2', '#ffd27f', '#fff6ea', '#b9a8e6'][k % 4]); px(fx, by - 7, '#57a254'); }
  }, { x: cx - 8, y: by - 4, w: 16, h: 4 });
  planter(100, 140); planter(212, 140); planter(30, 106); planter(282, 106);
  const bench = (cx, by) => add(by, () => shR(cx - 7, by, 18, 2), () => {
    rect(cx - 8, by - 12, 16, 2, '#8a5432'); rect(cx - 8, by - 9, 16, 2, '#8a5432'); rect(cx - 8, by - 12, 16, 1, '#b57d4e');
    rect(cx - 8, by - 5, 16, 3, '#b57d4e'); rect(cx - 8, by - 5, 16, 1, '#d29d66'); rect(cx - 7, by - 2, 2, 2, '#5c3a27'); rect(cx + 5, by - 2, 2, 2, '#5c3a27');
  }, { x: cx - 8, y: by - 6, w: 16, h: 6 });
  bench(110, 120); bench(202, 120);
  // the Daily Games noticeboard
  const B = TOWN.BOARD;
  add(B.y, () => shR(B.x - 13, B.y, 28, 2), () => {
    rect(B.x - 12, B.y - 6, 3, 6, '#6b4430'); rect(B.x + 9, B.y - 6, 3, 6, '#6b4430');
    rect(B.x - 15, B.y - 26, 30, 21, '#6b4430'); rect(B.x - 14, B.y - 25, 28, 19, '#d29d66');
    rect(B.x - 16, B.y - 28, 32, 3, '#ff8fab'); rect(B.x - 16, B.y - 28, 32, 1, '#ffd6df');
    // little notes pinned on it
    for (const [nx, ny, c] of [[-11, -23, '#fff6ea'], [-3, -22, '#ffe27a'], [5, -24, '#b8e3d0'], [-9, -14, '#ffd6df'], [1, -13, '#fff6ea']]) { rect(B.x + nx, B.y + ny, 6, 7, c); px(B.x + nx + 3, B.y + ny, '#e0457b'); }
    rect(B.x - 15, B.y - 6, 30, 1, '#8a5432');
  }, { x: B.x - 13, y: B.y - 4, w: 26, h: 4 });
  // the Village Requests board: a little roofed board with orders pinned on
  const RQ = TOWN.REQUESTS;
  add(RQ.y, () => shR(RQ.x - 15, RQ.y, 32, 2), () => {
    const x = RQ.x, y = RQ.y;
    rect(x - 13, y - 24, 3, 24, '#6b4430'); rect(x + 10, y - 24, 3, 24, '#6b4430');
    rect(x - 12, y - 24, 1, 24, '#8a5a3c'); rect(x + 11, y - 24, 1, 24, '#8a5a3c');
    // roof
    for (let k = 0; k < 6; k++) rect(x - 17 + k, y - 34 + k, 34 - 2 * k, 1, k === 5 ? '#3f7f47' : k % 2 ? '#57a254' : '#7cc461');
    for (let k = 0; k < 5; k++) rect(x - 12 + k * 2, y - 38 + k, 24 - k * 4, 1, '#7cc461');
    rect(x - 17, y - 29, 34, 1, '#2e4a30'); rect(x - 13, y - 28, 26, 1, '#6b4430');
    // the board
    rect(x - 12, y - 27, 24, 19, '#8a5432'); rect(x - 11, y - 26, 22, 17, '#e8c88a');
    for (let j = 0; j < 17; j += 4) rect(x - 11, y - 26 + j, 22, 1, '#d9b474');
    // three orders with little pictures (a carrot, a fish, a strawberry)
    const note = (nx, ny, c) => { rect(x + nx, y + ny, 6, 8, '#fff6ea'); rect(x + nx, y + ny + 7, 6, 1, '#e3d6c6'); px(x + nx + 2, y + ny - 1, '#e0457b'); px(x + nx + 3, y + ny - 1, '#e0457b'); rect(x + nx + 2, y + ny + 2, 2, 3, c); };
    note(-9, -23, '#ff9f45'); note(-3, -21, '#5aa9e6'); note(3, -23, '#ff5a6e');
    rect(x - 9, y - 13, 5, 1, '#c9a66a'); rect(x + 3, y - 13, 6, 1, '#c9a66a');
    // a basket of goods by the post
    rect(x + 13, y - 5, 7, 5, '#b8743c'); rect(x + 13, y - 5, 7, 1, '#d29d66'); px(x + 14, y - 6, '#ff9f45'); px(x + 16, y - 6, '#57a254'); px(x + 18, y - 6, '#ff5a6e'); px(x + 15, y - 7, '#ff9f45');
  }, { x: RQ.x - 14, y: RQ.y - 4, w: 34, h: 4 });
  // ---------- the animal shelter (bottom left) ----------
  const SH = TOWN.SHELTER;
  add(SH.bot, () => shR(SH.x0 + 3, SH.bot, SH.x1 - SH.x0, 3), () => {
    const { x0, x1, top, bot, door: D } = SH, wallTop = top + 14;
    // a little lilac house with a heart sign
    for (let y = wallTop; y < bot; y++) for (let x = x0; x < x1; x++) px(x, y, (x - x0) % 7 === 6 ? '#e4d6f5' : '#f2e9ff');
    rect(x0, bot - 4, x1 - x0, 4, '#a39b90'); rect(x0, bot - 4, x1 - x0, 1, '#c2baae');
    for (let y = top; y < wallTop + 2; y++) {
      const ins = Math.max(0, top + 8 - y) * 2;
      for (let x = x0 - 4 + ins; x < x1 + 4 - ins; x++) px(x, y, (x + (y % 2) * 2) % 4 === 0 ? '#e07a5f' : (y - top) % 3 === 2 ? '#f08a6c' : '#ff9f7f');
    }
    rect(x0 - 4, wallTop + 1, x1 - x0 + 8, 1, '#b8563f');
    // windows with little faces peeking out
    for (const wx of [x0 + 4, x1 - 14]) {
      rect(wx, wallTop + 6, 10, 9, '#8a5a3c'); rect(wx + 1, wallTop + 7, 8, 7, '#bfe6fb');
      rect(wx + 2, wallTop + 11, 6, 3, wx < D.x ? '#f2b46d' : '#d6d6e6'); px(wx + 3, wallTop + 12, INK); px(wx + 6, wallTop + 12, INK);
      px(wx + 2, wallTop + 10, wx < D.x ? '#f2b46d' : '#d6d6e6'); px(wx + 7, wallTop + 10, wx < D.x ? '#f2b46d' : '#d6d6e6');
      rect(wx, wallTop + 15, 10, 1, '#6b4430');
    }
    // door
    rect(D.x - 1, D.y - 4, D.w + 2, D.h, '#6b4430'); rect(D.x, D.y - 3, D.w, D.h - 1, '#b8743c'); rect(D.x + 2, D.y - 1, D.w - 4, 3, '#d29d66'); px(D.x + D.w - 3, D.y + 3, '#ffd27f');
    // heart sign with a paw
    const hx = (x0 + x1) / 2;
    rect(hx - 9, top + 2, 18, 9, CREAM); rect(hx - 9, top + 10, 18, 1, '#c0607e');
    for (const [dx, dy] of [[-3, 4], [-2, 4], [2, 4], [3, 4], [-4, 5], [-3, 5], [-2, 5], [-1, 5], [1, 5], [2, 5], [3, 5], [4, 5], [-3, 6], [-2, 6], [-1, 6], [0, 6], [1, 6], [2, 6], [3, 6], [-2, 7], [-1, 7], [0, 7], [1, 7], [2, 7], [-1, 8], [0, 8], [1, 8], [0, 9], [-1, 5], [0, 5]]) px(hx + dx, top + dy, '#ff6f8f');
    px(hx, top + 4, CREAM);
    // a water bowl and paw prints out front
    rect(x1 - 6, bot - 2, 5, 2, '#5aa9e6'); rect(x1 - 6, bot - 2, 5, 1, '#9fd8ff');
  }, { x: SH.x0 - 2, y: SH.top + 24, w: SH.x1 - SH.x0 + 4, h: SH.bot - SH.top - 24 });
  for (const [x, y] of [[30, 179], [34, 183], [29, 187]]) { px(x, y, '#c9b8a8'); px(x + 1, y, '#c9b8a8'); px(x - 1, y - 1, '#c9b8a8'); px(x + 2, y - 1, '#c9b8a8'); }

  // ---------- the snowy path up to Frostfall (top left, through the hedge) ----------
  const N = TOWN.NORTH;
  for (let y = 0; y < 88; y++) for (let x = N.x0; x < N.x1; x++) {
    const snow = y < 40 ? 1 : Math.max(0, 1 - (y - 40) / 44); // snowier the higher you go
    const r = rnd();
    px(x, y, r < snow * 0.75 ? (r < 0.08 ? '#ffffff' : r < 0.3 ? '#e8eff9' : '#f4f8ff') : (r < 0.5 ? COB.a : COB.b));
  }
  for (let y = 0; y < 34; y++) { px(N.x0 - 1, y, '#d6e2f1'); px(N.x1, y, '#d6e2f1'); }
  for (let k = 0; k < 30; k++) { const x = Math.floor(rnd() * 40), y = Math.floor(rnd() * 34); if (x < N.x0 - 1 || x > N.x1) px(x, y, '#f4f8ff'); } // snow on the hedge nearby
  // a wooden arch with a snowflake sign where the path leaves the street (low enough to see
  // under the top bar); walking up through it takes you to Frostfall
  const AB = N.archY, AT = AB - 28;
  add(AB, () => { shR(N.x0 - 1, AB, 3, 2); shR(N.x1 + 1, AB, 3, 2); }, () => {
    rect(N.x0 - 2, AT + 2, 2, 26, '#6b4430'); rect(N.x1, AT + 2, 2, 26, '#6b4430'); rect(N.x0 - 1, AT + 2, 1, 26, '#8a5a3c'); rect(N.x1, AT + 2, 1, 26, '#8a5a3c');
    rect(N.x0 - 4, AT, N.x1 - N.x0 + 8, 3, '#8a5432'); rect(N.x0 - 4, AT - 1, N.x1 - N.x0 + 8, 1, '#f4f8ff');
    const cx = (N.x0 + N.x1) / 2;
    rect(cx - 7, AT + 3, 14, 9, CREAM); rect(cx - 7, AT + 11, 14, 1, '#8fb0cf');
    for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1], [-2, -2], [2, 2], [-2, 2], [2, -2], [-3, 0], [3, 0], [0, -3], [0, 3]]) px(cx + dx, AT + 7 + dy, '#5aa9e6');
    // a little garland with red berries
    for (let x = N.x0 - 3; x < N.x1 + 3; x++) { px(x, AT + 3 + (x % 3 === 0 ? 1 : 0), '#3f7f47'); if (x % 5 === 0) px(x, AT + 4, '#e0453f'); }
  }, null);

  // bunting between the shops
  for (let x = 128; x < 184; x++) { const sag = Math.round(Math.sin(((x - 128) / 56) * Math.PI) * 6); px(x, 50 + sag, '#5c4d61'); if ((x - 128) % 5 === 2) { const c = ['#ff9fb2', '#ffd27f', '#b8e3d0', '#b9a8e6'][((x - 128) / 5 | 0) % 4]; px(x, 51 + sag, c); px(x - 1, 51 + sag, c); px(x + 1, 51 + sag, c); px(x, 52 + sag, c); } }

  const { ground, sprites } = composeObjects({ W, H, S, objs, getG: () => G, setG: (g) => { G = g; }, shade, bare: false });
  // the back hedge and the edges can't be walked into
  solids.push({ x: 0, y: 0, w: N.x0, h: 30 }, { x: N.x1, y: 0, w: W - N.x1, h: 30 });
  return {
    W, H, ground, sprites, solids,
    // shop windows and the street lamps
    lights: [[15, 150, 10], [49, 150, 10], [32, 160, 10], [47, 62, 12], [113, 62, 12], [199, 62, 12], [265, 62, 12], [72, 98, 14], [256, 98, 14], [128, 142, 14], [168, 142, 14]],
  };
}
