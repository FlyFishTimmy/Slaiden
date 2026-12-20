// The Pet House interior, drawn pixel by pixel in the same style as the valley
// (world.js): soft tinted outlines, one light from the top-left, purple-mixed
// shadows. Native size 178×110, shown at 7× so pets read big.
//
// buildInterior() returns the same shape as buildWorld(): a ground layer, one
// sprite per object (for y-sorting with players), collision boxes and lights.
// Pass { actors } to bake characters in, and { flat: true } to also get the
// composited image as SVG layers (used by the design canvas mockup).

export const INTERIOR = {
  W: 178, H: 110,
  WALL_B: 34,                                // floor starts here
  BOUNDS: { x1: 10, x2: 168, y1: 42, y2: 102 }, // where feet can go
  DOOR: { x: 80, y: 96, w: 18, h: 14 },        // walk down onto the mat to leave
  SHRINE: { x: 89, y: 46 },                    // stand near to use the egg shrine
  SPAWN: { x: 89, y: 99 },
  TANK: { x: 12, y: 7, w: 53, h: 20 },         // aquarium water (fish swim in here)
  TANK_SPOT: { x: 38, y: 47 },                 // stand here to look into the aquarium
  TANK_CAPACITY: 16,
};

export function buildInterior(opts = {}) {
  const { W, H, WALL_B } = INTERIOR;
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
  const shE = (cx, cy, rx, ry) => ell(cx, cy, rx, ry, null, (x, y) => { if (inb(x, y)) S[y * W + x] = 1; });
  const shR = (x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (inb(x + i, y + j)) S[(y + j) * W + x + i] = 1; };
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const toHex = (r) => '#' + r.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const shadeCache = {};
  const shade = (c, k = 0.3) => { if (!c) return c; const key = c + k; if (shadeCache[key]) return shadeCache[key]; const a = hex(c), t = [58, 42, 92]; return (shadeCache[key] = toHex(a.map((v, i) => v * (1 - k) + t[i] * k))); };
  const sprite = (rows, pal, cx, by) => { const w = rows[0].length, h = rows.length, x0 = Math.round(cx - w / 2), y0 = by - h; rows.forEach((r, y) => { for (let x = 0; x < w; x++) { const c = pal[r[x]]; if (c) px(x0 + x, y0 + y, c); } }); };
  const objs = [];
  const add = (y, sh, draw, solid) => { objs.push({ y, sh, draw }); if (solid) solids.push(solid); };

  const INK = '#4a3a4f', TRIM = '#fff6ea', TRIM_DK = '#e3cfc6';
  const WALL = { base: '#ffc6d0', seam: '#f0a6b6', hi: '#ffe0e7', side: '#f0a6b6', sideDk: '#d98a9c' };
  const WOOD = { l: '#d29d66', m: '#b8743c', d: '#8a5432', dd: '#6b4430' };
  const FLOOR = { base: '#eebf92', seam: '#cf9a6c', hi: '#f6d2ab', joint: '#c48d60', speck: '#e2ae80' };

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
  win(148, 13);

  // bunting across the wall
  const FL = ['#ff9fb2', '#ffd27f', '#b8e3d0', '#b9a8e6'];
  const sag = (x) => 4 + Math.round(3 * Math.sin(Math.PI * (x - 8) / 162));
  for (let x = 8; x <= 170; x++) px(x, sag(x), WOOD.d);
  for (let i = 0, x = 12; x < 166; x += 9, i++) {
    if (x < 70 || (x > 66 && x < 112)) continue; // keep the aquarium and shrine clear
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
    for (let x = 0; x < 6; x++) px(x, y, y % 6 === 0 ? WALL.sideDk : WALL.side);
    for (let x = W - 6; x < W; x++) px(x, y, y % 6 === 0 ? WALL.sideDk : WALL.side);
    px(5, y, WALL.sideDk); px(W - 6, y, WALL.sideDk);
  }

  // ---------- floor ----------
  for (let y = WALL_B; y < H; y++) {
    const row = (y - WALL_B) % 6, plank = Math.floor((y - WALL_B) / 6);
    for (let x = 6; x < W - 6; x++) {
      let c = FLOOR.base;
      if (row === 5) c = FLOOR.seam; else if (row === 0) c = FLOOR.hi;
      else if ((x + plank * 23) % 37 === 0) c = FLOOR.joint;
      else if (rnd() < 0.04) c = FLOOR.speck;
      px(x, y, c);
    }
  }
  for (let x = 6; x < W - 6; x++) { shR(x, WALL_B, 1, 2); }          // shade where floor meets the wall
  for (let y = WALL_B; y < H; y++) { shR(6, y, 2, 1); shR(W - 8, y, 2, 1); }

  // rug: mint and scalloped, like the roof
  const RX = 89, RY = 71;
  ell(RX, RY, 33, 13, '#2f6e57');
  ell(RX, RY, 32, 12, '#82d2b2');
  for (let a = 0; a < 28; a++) { const t = (a / 28) * Math.PI * 2; ell(RX + Math.cos(t) * 31, RY + Math.sin(t) * 11.5, 2.2, 1.6, '#a6e6cc'); }
  ell(RX, RY, 24, 8, '#c8f4e2');
  ell(RX, RY, 24, 8, null, (x, y) => { if (!inE(x, y - 1, RX, RY, 24, 8)) px(x, y, '#a6e6cc'); });
  sprite(['.hh.hh.', 'hhhhhhh', '.hhhhh.', '..hhh..', '...h...'], { h: '#ff9fb2' }, RX, RY + 3);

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
    const EX = 89, EY = 24;
    ell(EX, EY, 7, 9, INK);
    ell(EX, EY, 6, 8, TRIM);
    ell(EX + 2, EY + 2, 4, 6, null, (x, y) => { if (!inE(x, y, EX - 1, EY - 1, 5, 7)) px(x, y, '#e9dcf2'); });
    [[87, 20, '#b9a8e6'], [92, 25, '#ff9fb2'], [86, 28, '#b8e3d0'], [91, 18, '#ffd27f']].forEach(([sx, sy, c]) => { rect(sx, sy, 2, 2, c); });
    rect(86, 18, 1, 3, '#ffffff'); px(87, 17, '#ffffff');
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
  }, { x: 124, y: 36, w: 40, h: 6 });

  // food and water bowls
  [[134, 49, '#e8a06a', '#ff9fb2'], [146, 49, '#8fd0f0', '#8fb8ff']].forEach(([bx, by, fill, rim]) => add(by, () => shE(bx + 1, by, 5, 1.5), () => {
    ell(bx, by - 1, 5, 2.4, INK); ell(bx, by - 1, 4, 1.8, rim); ell(bx, by - 1.6, 3, 1, fill);
  }));

  // pet beds
  [[25, 58, '#8a74c4', '#b9a8e6', '#e6dcff'], [34, 82, '#469c7b', '#82d2b2', '#d8fbec']].forEach(([cx, cy, o, m, l]) => add(cy + 3, () => shE(cx + 2, cy + 3, 11, 3), () => {
    ell(cx, cy, 11, 5, o); ell(cx, cy - 0.5, 10, 4.2, m); ell(cx, cy, 7, 2.6, l); ell(cx - 2, cy - 0.5, 3, 1, '#ffffff');
  }));

  // cat tree
  add(77, () => shE(166, 77, 9, 2), () => {
    rect(154, 74, 18, 4, '#8a74c4'); rect(154, 74, 18, 1, '#b9a8e6');
    for (let y = 44; y < 74; y++) rect(161, y, 4, 1, y % 3 === 0 ? '#b8935f' : '#d9b48a');
    rect(155, 58, 16, 4, '#8a74c4'); rect(155, 58, 16, 1, '#b9a8e6');
    rect(157, 42, 14, 4, '#8a74c4'); rect(157, 42, 14, 1, '#b9a8e6');
    rect(169, 46, 1, 6, '#fff6ea'); ell(169, 53, 1.6, 1.6, '#ff9fb2');
  }, { x: 153, y: 73, w: 20, h: 5 });

  // ball
  add(94, () => shE(150, 94, 4, 1.2), () => { ell(149, 91, 3, 3, '#ff7f7a'); rect(146, 91, 7, 1, TRIM); px(148, 89, '#ffc0bc'); });

  // hay basket
  add(97, () => shE(21, 97, 10, 2), () => {
    ell(19, 91, 9, 4, '#e8c25a'); for (let k = 0; k < 9; k++) px(12 + k * 1.8, 88 + (k % 3), '#f6dc85');
    rect(10, 91, 19, 6, '#8a5432'); for (let x = 10; x < 29; x += 2) rect(x, 92, 1, 4, '#b8743c'); rect(10, 91, 19, 1, '#b8743c'); rect(10, 96, 19, 1, '#6b4430');
  }, { x: 9, y: 92, w: 21, h: 6 });

  // aquarium: a long tank on a wooden cabinet against the back wall
  add(42, () => shR(12, 42, 57, 2), () => {
    const T = INTERIOR.TANK;
    rect(10, 4, 57, 2, '#82d2b2'); rect(10, 4, 57, 1, '#c8f4e2');                  // lid
    rect(10, 6, 57, 24, '#2f6e57');                                                // frame
    for (let y = T.y; y < T.y + T.h; y++) {                                        // water, deeper toward the bottom
      const c = y === T.y ? '#c8effd' : y < T.y + 8 ? '#7cc8ec' : y < T.y + 14 ? '#62b8e3' : '#52a6d9';
      rect(T.x, y, T.w, 1, c);
    }
    for (let x = T.x; x < T.x + T.w; x++) {                                        // sand
      const sy = T.y + T.h - 3 + (x % 7 === 0 ? -1 : 0);
      for (let y = sy; y < T.y + T.h; y++) px(x, y, (x * 3 + y) % 5 === 0 ? '#d9bf8c' : '#ead6a6');
    }
    const weed = (wx, h, c) => { for (let k = 0; k < h; k++) px(wx + (Math.floor(k / 2) % 2), T.y + T.h - 3 - k, k % 3 === 0 ? '#9fe07a' : c); };
    weed(16, 11, '#57a254'); weed(19, 7, '#3f7f47'); weed(58, 12, '#57a254'); weed(61, 8, '#3f7f47'); weed(46, 6, '#57a254');
    // tiny castle
    rect(37, 18, 9, 7, '#ff9fb2'); rect(37, 18, 9, 1, '#ffd6df'); rect(37, 16, 2, 2, '#ff9fb2'); rect(40, 16, 3, 2, '#ff9fb2'); rect(44, 16, 2, 2, '#ff9fb2');
    rect(40, 21, 3, 4, '#4a3a4f'); px(41, 20, '#4a3a4f');
    ell(28, 24, 3, 1.6, '#9c968c'); ell(27.5, 23.5, 2, 1, '#c4beb2');
    [[24, 12], [25, 9], [52, 14], [53, 10], [33, 8]].forEach(([bx, by]) => px(bx, by, '#e8fbff'));
    // cabinet
    rect(10, 29, 57, 13, WOOD.dd);
    rect(11, 30, 55, 3, WOOD.l); rect(11, 33, 55, 8, WOOD.m);
    for (let x = 12; x < 64; x += 18) { rect(x, 34, 16, 6, WOOD.l); rect(x, 39, 16, 1, WOOD.d); rect(x + 7, 36, 2, 1, WOOD.dd); }
  }, { x: 9, y: 37, w: 59, h: 6 });

  // potted plant by the counter
  add(45, () => shE(119, 45, 5, 1.5), () => {
    rect(115, 38, 8, 7, '#d0704a'); rect(115, 38, 8, 1, '#e8916a'); rect(121, 39, 2, 6, '#a85438');
    ell(119, 33, 6, 6, '#3f7f47'); ell(118, 32, 4.5, 4.5, '#57a254'); ell(117, 31, 2, 2, '#7cc461'); px(121, 30, '#ff9fb2');
  }, { x: 114, y: 41, w: 10, h: 5 });

  // baked characters (design mockup only)
  for (const a of opts.actors || []) add(a.depth ?? a.by, () => shE(a.cx + 1, a.by, 6, 1.8), () => sprite(a.rows, a.pal, a.cx, a.by));

  // ---------- compose ----------
  objs.forEach((o) => { if (o.sh) o.sh(); });
  for (let i = 0; i < W * H; i++) if (S[i]) G[i] = shade(G[i]);
  const ground = G;
  const sprites = [];
  const sorted = objs.slice().sort((a, b) => a.y - b.y);
  sorted.forEach((o) => {
    G = new Array(W * H).fill(null);
    o.draw();
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let i = 0; i < W * H; i++) {
      if (!G[i]) continue;
      const x = i % W, y = (i / W) | 0;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    if (x1 < 0) return;
    const w = x1 - x0 + 1, h = y1 - y0 + 1, pixels = new Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) pixels[y * w + x] = G[(y0 + y) * W + x0 + x];
    sprites.push({ x: x0, y: y0, w, h, depth: o.y, pixels });
  });

  const result = {
    W, H, ground, sprites, solids,
    // [x, y, radius, minimum alpha]: the shrine always glows a little
    lights: [[148, 13, 14, 0], [38, 17, 22, 0.3], [89, 24, 18, 0.45]],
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
