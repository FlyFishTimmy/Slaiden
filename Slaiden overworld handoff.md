# Slaiden: overworld handoff (cozy top-down pixel valley)

Brief for Claude Code. It describes the overworld scene designed in the "Slaiden look & feel" canvas (artboard "Overworld: our valley") and includes the full code that draws it, so it can be rebuilt in the real game.

## Goal

A cozy, Stardew-Valley-like world drawn as cute 16-bit pixel art, with a sense of depth (3D feel).

- **Moving around outside:** top-down 3/4 camera (you see roofs AND house fronts), rendered at **4×** (16 px tiles show as 64 px).
- **Inside the Pet House:** the camera zooms in to about **7×**, so the pets read big. (Interior not designed yet; it's the next step.)
- Same sprites and palette as the existing style board (players, Mochi/Pip/Bun/Ember/Nimbus).

## Art direction: how the depth is faked

1. **One light source, top-left.** Every object casts a shadow to the lower right. Shadows are not black: shaded pixels are mixed 30% toward a cool purple `#3a2a5c`, which keeps things cozy.
2. **3/4 buildings.** The roof is a trapezoid (narrow ridge on top, wide eaves at the bottom). The left hip is the lightest tone, the front is mid and the right hip is darkest. The front wall shows below the eaves, and the eaves darken the top 2 px of the wall.
3. **Elevation.** A stone cliff (14 px face, stone bands, darker AO at the base) separates the forest ridge from the valley; the ridge casts a 2–3 px shadow onto the lower grass. Stairs cut into the cliff.
4. **Water depth.** The pond bank shades the top 3–4 px of the water; there's a deeper ellipse in the middle, plus sparkles and lily pads.
5. **Y-sorting.** All objects (trees, buildings, fences, crops, characters) are drawn in order of their base y, so things lower on screen overlap things behind them.
6. **Soft outlines.** Outlines are dark tinted colours (`#4a3a4f` for characters, dark greens and browns for nature), never pure black.
7. **Lighting pass on top** (screen-space, not baked into pixels):
   - Morning: soft-light, warm cream gradient, no glow.
   - Golden hour: multiply with a peach → pink → lavender gradient (165°); window and lamp glows at 75%.
   - Night: multiply with a deep indigo gradient `#4e52a0 → #383278`; glows at 100%.
   - Glows: radial gradients `rgba(255,214,130,.85) → transparent`, blend mode screen, centred on windows, lamps and the cupola.
   - A vignette is always on: transparent in the centre → `rgba(60,30,70,.32)` at the edges.

## Scene spec

- Native resolution **312 × 192 px** (19.5 × 12 tiles of 16 px). Shown at 4× = 1248 × 768.
- Coordinates below are native pixels; `base y` = where the object touches the ground (used for sorting).

| Thing | Where (native px) | Notes |
|---|---|---|
| Forest ridge + cliff | cliff top ≈ y 30 (wavy), face 14 px | 10 trees along the ridge, 2 of them amber (autumn) |
| Stairs | x 138–158 | lead down to the main path |
| Cottage | walls x 26–90, y 82–108; roof y 48–86 | red roof, timber frame, 2 glowing windows with flower boxes, door at x 58, chimney + smoke, mailbox |
| Pet House | walls x 198–282, y 88–116; roof y 44–90 | pink plank walls, mint scalloped roof, arched barn door at x 240 (**this is the entrance that zooms in**), heart sign, round windows, cupola with heart weathervane |
| Paths | trunk x 141–155; plaza circle (148,128) r15; branches to both doors, the pond and the yard gate | dirt with specks; darker lip on the bottom edge for depth |
| Pond | ellipse centre (98,164), radii 46 × 18 | sandy rim, dock x 120–134 going into the water, lily pads, lotus, stones |
| Garden | x 8–44, y 134–176 | furrowed soil; cabbage, pumpkin and carrot crops; fence + sign |
| Pet yard | fence from x 236, top at y 136 with a gate at x 260–276 | pet bed, bowls, ball, hay; Pip, Bun (on the bed, with a heart bubble), Ember |
| Props | lamps at x 132 and 164 (base y 114), bench by the pond, bushes with berries, rocks, flower clusters | |
| Characters | P1 (148-ish, base 130), P2 (158, base 133), Mochi following at the dock | each has an elliptical ground shadow |

## Palette (main ramps)

- Grass `#88c96b` / `#7abd5f` / tufts `#5f9f50` / highlights `#a7dc7f`
- Cliff `#cfa483` / `#b5896a` / `#8f6650` / AO `#6e4d40`
- Path `#e6c28d` / speck `#d3a873` / pebble `#f6e0b6` / edge `#c99a63` / lip `#b07e4e`
- Water `#62b8e3` / deep `#52a6d9` / bank shade `#3f8cc2` / sparkle `#c8effd`
- Tree green `#2e5b3a` `#3f7f47` `#57a254` `#7cc461` `#9fe07a`; cherry `#9c4a66` `#e087a2` `#f4abc0` `#ffcfdc`; amber `#874624` `#d4742f` `#eea040` `#ffc66a`
- Cottage roof `#ffb09a` `#f0907a` `#e0735e` `#bd5a4a` outline `#7a3a34`; plaster `#fbead0`; timber `#8a5a3c` / `#6b4430`
- Pet House roof `#c8f4e2` `#a6e6cc` `#82d2b2` `#62b794` outline `#2f6e57`; walls `#ffc6d0` `#f0a6b6`; trim `#fff6ea`
- Window light `#ffd98a` / `#fff0bf`; UI ink `#4a3a4f`; cream `#fff6ea`

## UI over the world (unchanged from the cottage mockup)

- Top left: coins (1,240) and tokens (3) in cream panels with 4 px `#4a3a4f` borders and 12 px radius. Pixelify Sans 22 px.
- Top centre: room chip "Room MOCHI-42 · 2 online".
- Top right: clock panel, with a sun or moon icon, "Sun. 20 · Winter" and the time.
- Bottom: toolbar buttons Bag / Decorate / Pets / Adventure / Shop.
- Over the Pet House door: a prompt chip "Pet House · tap to enter" with a down arrow. Small P1 and P2 tags sit over the players.
- Fonts: Pixelify Sans (UI, numbers) and Nunito (body text).

## Implementing in the game: suggestions

- Treat `buildWorld()` below as the reference for the look. For the real game, split it into a tile map (ground, paths, cliff, water) plus sprite objects (buildings, trees, props, characters). Keep shadows as a separate multiply layer under the objects.
- Render at native 312 × 192 into an offscreen canvas and scale by an integer factor (4× outside, 7× in the Pet House) with `imageSmoothingEnabled = false`. The camera follows the player and clamps to the map edges.
- Door transition: when the player reaches the Pet House door, fade or iris out, switch to the interior map, and tween the zoom 4× → 7×.
- Y-sort characters together with world objects every frame so players can walk behind trees and the house.
- The lighting overlay and glows can stay as DOM/CSS layers or become a canvas pass (multiply fill + additive radial gradients).

## Reference code: `buildWorld()`

A pure function with no dependencies. It returns `{ W, H, G, layers }`:
- `G` is a flat array of hex colours, `W*H` long (`null` = empty).
- `layers` is a list of `{ c, d }`: one SVG path per colour, with horizontal runs merged.

It is deterministic (seeded RNG), so it always draws the same valley. Quick canvas usage:

```js
const { W, H, G } = buildWorld();
const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
const ctx = cv.getContext('2d');
G.forEach((c, i) => { if (c) { ctx.fillStyle = c; ctx.fillRect(i % W, Math.floor(i / W), 1, 1); } });
// then draw cv onto the screen scaled 4×, with imageSmoothingEnabled = false
```

```js
function buildWorld() {
  const W = 312, H = 192;
  const G = new Array(W * H).fill(null);
  const S = new Uint8Array(W * H);
  const P = new Uint8Array(W * H);
  let seed = 20261220;
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const px = (x, y, c) => { x = Math.floor(x); y = Math.floor(y); if (c && inb(x, y)) G[y * W + x] = c; };
  const get = (x, y) => (inb(x, y) ? G[y * W + x] : null);
  const rect = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(x + i, y + j, c); };
  const inE = (x, y, cx, cy, rx, ry) => { const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry; return dx * dx + dy * dy <= 1; };
  const ell = (cx, cy, rx, ry, c, fn) => { for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx); x++) if (inE(x, y, cx, cy, rx, ry)) { if (fn) fn(x, y); else px(x, y, c); } };
  const shE = (cx, cy, rx, ry) => ell(cx, cy, rx, ry, null, (x, y) => { if (inb(x, y)) S[y * W + x] = 1; });
  const shR = (x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (inb(x + i, y + j)) S[(y + j) * W + x + i] = 1; };
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const toHex = (r) => '#' + r.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const shadeCache = {};
  const shade = (c) => { if (!c) return c; if (shadeCache[c]) return shadeCache[c]; const a = hex(c), t = [58, 42, 92], k = 0.3; return (shadeCache[c] = toHex(a.map((v, i) => v * (1 - k) + t[i] * k))); };
  const darkenAt = (x, y) => { if (inb(x, y) && G[y * W + x]) G[y * W + x] = shade(G[y * W + x]); };
  const sprite = (rows, pal, cx, by) => { const w = rows[0].length, h = rows.length, x0 = Math.round(cx - w / 2), y0 = by - h; rows.forEach((r, y) => { for (let x = 0; x < w; x++) { const c = pal[r[x]]; if (c) px(x0 + x, y0 + y, c); } }); };

  // ---------- ground ----------
  const GR = { a: '#88c96b', b: '#7abd5f', d: '#5f9f50', l: '#a7dc7f' };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const n = Math.sin(x * 0.045 + y * 0.02) + Math.sin(y * 0.07 - x * 0.013) * 0.8;
    let c = GR.a;
    if (n > 0.9 || (n > 0.7 && (x + y) % 2 === 0)) c = GR.b;
    G[y * W + x] = c;
  }
  for (let i = 0; i < 420; i++) { const x = ri(0, W - 3), y = ri(1, H - 1); px(x, y, GR.d); px(x + 1, y - 1, GR.d); px(x + 2, y, GR.d); if (rnd() < 0.5) px(x + 1, y, GR.l); }
  for (let i = 0; i < 160; i++) px(ri(0, W - 1), ri(0, H - 1), GR.l);

  // ---------- cliff ----------
  const ST0 = 138, ST1 = 158;
  const cliffTop = (x) => (x >= ST0 - 6 && x < ST1 + 6 ? 30 : 30 + Math.round(2 * Math.sin(x / 17) + 1.5 * Math.sin(x / 6.1)));
  const FACE = 14;
  const CL = { base: '#b5896a', hi: '#cfa483', seam: '#8f6650', ao: '#6e4d40', lip: '#5f9f50' };
  const seams = [ri(0, 8), ri(0, 8), ri(0, 8)];
  for (let x = 0; x < W; x++) {
    const t = cliffTop(x);
    if (x >= ST0 && x < ST1) continue;
    for (let y = t; y < t + FACE; y++) {
      const r = y - t, band = Math.floor(r / 5), wi = r % 5;
      let c = CL.base;
      if (wi === 0) c = CL.hi;
      if (wi === 4) c = CL.seam;
      if ((x + seams[band % 3] + band * 4) % 11 === 0 && wi < 4) c = CL.seam;
      if ((x + seams[band % 3] + band * 4) % 11 === 1 && wi < 4 && wi > 0) c = CL.hi;
      if (r >= FACE - 2) c = CL.ao;
      px(x, y, c);
    }
    px(x, t - 1, CL.lip);
    if (rnd() < 0.35) { px(x, t, GR.b); if (rnd() < 0.5) px(x, t + 1, CL.lip); }
    shR(x, t + FACE, 1, 2 + (x % 3 === 0 ? 1 : 0));
  }
  // vines
  [[18, 6], [61, 9], [96, 5], [184, 8], [229, 6], [276, 10], [301, 7]].forEach(([vx, len]) => { const t = cliffTop(vx); for (let j = 0; j < len; j++) { px(vx + (j % 3 === 2 ? 1 : 0), t + j, j % 2 ? '#4f8f45' : '#6cb85c'); if (j % 3 === 1) px(vx + 1, t + j, '#8fd06f'); } });
  // stairs
  for (let y = 28; y < 30 + FACE + 2; y++) {
    const r = (y - 28) % 3;
    for (let x = ST0; x < ST1; x++) {
      let c = r === 0 ? '#efe2c8' : r === 1 ? '#d6c3a2' : '#b8a382';
      if (x === ST0 || x === ST1 - 1) c = '#8f7d66';
      px(x, y, c);
    }
  }
  for (let y = 28; y < 30 + FACE + 2; y++) { px(ST0 - 1, y, '#6e4d40'); px(ST1, y, '#6e4d40'); }

  // ---------- paths ----------
  const pr = (x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (inb(x + i, y + j)) P[(y + j) * W + x + i] = 1; };
  const pc = (cx, cy, r) => ell(cx, cy, r, r, null, (x, y) => { if (inb(x, y)) P[y * W + x] = 1; });
  pr(141, 46, 14, 80); pc(148, 128, 15);
  pr(54, 114, 94, 12); pr(52, 104, 13, 12);
  pr(148, 118, 98, 12); pr(232, 112, 15, 8);
  pr(118, 134, 30, 12); pr(262, 128, 12, 8);
  // nibble edges
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (P[i] && (!P[i - 1] || !P[i + 1]) && (!P[i - W] || !P[i + W]) && rnd() < 0.6) P[i] = 2; }
  const PA = { base: '#e6c28d', speck: '#d3a873', peb: '#f6e0b6', edge: '#c99a63', lip: '#b07e4e' };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (P[i] !== 1) continue;
    let c = PA.base; const rr = rnd();
    if (rr < 0.07) c = PA.speck; else if (rr < 0.1) c = PA.peb;
    if (y > 0 && P[i - W] !== 1) c = PA.edge;
    if (y < H - 1 && P[i + W] !== 1) c = PA.lip;
    if ((x > 0 && P[i - 1] !== 1) || (x < W - 1 && P[i + 1] !== 1)) c = PA.edge;
    G[i] = c;
  }
  for (let y = 1; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (P[i] === 1 && P[i - W] !== 1) { if (inb(x, y + 1) && P[i + W] === 1) G[i + W] = PA.speck; } }

  // ---------- pond ----------
  const PX = 98, PY = 164, PRX = 46, PRY = 18;
  ell(PX, PY, PRX + 2.5, PRY + 2.5, null, (x, y) => px(x, y, (x * 7 + y * 3) % 5 === 0 ? '#c9b48a' : '#ddc795'));
  ell(PX, PY, PRX + 2.5, PRY + 2.5, null, (x, y) => { if (!inE(x, y - 1, PX, PY, PRX + 2.5, PRY + 2.5)) px(x, y, '#efdcae'); });
  ell(PX, PY, PRX, PRY, null, (x, y) => {
    let c = '#62b8e3';
    if (inE(x, y, PX + 2, PY + 3, PRX - 14, PRY - 7)) c = '#52a6d9';
    if (!inE(x, y - 3, PX, PY, PRX, PRY)) c = '#3f8cc2';
    else if (!inE(x, y - 4, PX, PY, PRX, PRY)) c = '#4c9bcf';
    px(x, y, c);
  });
  for (let i = 0; i < 26; i++) { const x = ri(PX - PRX + 6, PX + PRX - 8), y = ri(PY - PRY + 6, PY + PRY - 3); if (inE(x, y, PX, PY, PRX - 4, PRY - 3) && inE(x + 3, y, PX, PY, PRX - 4, PRY - 3)) { const l = ri(2, 4); rect(x, y, l, 1, '#c8effd'); if (rnd() < 0.4) px(x + l, y - 1, '#e8fbff'); } }
  [[70, 168, 3.4], [80, 174, 2.6], [110, 174, 3], [124, 160, 2.4]].forEach(([lx, ly, r]) => { ell(lx, ly + 0.5, r, r * 0.75, '#3e8a48'); ell(lx, ly, r, r * 0.7, '#62b45a'); px(lx, ly - 1, '#62b8e3'); px(lx + 1, ly - 1, '#62b8e3'); px(lx - 1, ly - 1, '#8fd473'); });
  rect(79, 172, 2, 2, '#ff9fb2'); px(79, 171, '#ffd6df'); px(80, 172, '#ffd6df');
  [[56, 150], [140, 156], [62, 178], [134, 176], [98, 145]].forEach(([sx, sy]) => { ell(sx, sy, 3, 2, '#9c968c'); ell(sx - 0.5, sy - 0.6, 2, 1.2, '#c4beb2'); });

  // ---------- garden ----------
  const GX0 = 8, GX1 = 44, GY0 = 134, GY1 = 176;
  for (let y = GY0; y < GY1; y++) for (let x = GX0; x < GX1; x++) { const r = (y - GY0) % 7; let c = '#8f5e3f'; if (r === 0) c = '#a8714b'; if (r === 5 || r === 6) c = '#734a31'; if (rnd() < 0.05) c = '#a8714b'; px(x, y, c); }
  rect(GX0, GY1, GX1 - GX0, 1, '#5c3a27');
  const crops = [];
  for (let row = 0; row < 6; row++) for (let k = 0; k < 4; k++) crops.push({ x: GX0 + 5 + k * 9 + (row % 2) * 2, y: GY0 + 5 + row * 7, kind: (row + k) % 3 });

  // ---------- decor: flowers ----------
  const FL = ['#ff9fb2', '#fff6ea', '#b9a8e6', '#ffd27f', '#ff8a7a'];
  const flowers = (x0, y0, n, col) => { for (let i = 0; i < n; i++) { const fx = x0 + ri(-6, 6), fy = y0 + ri(-4, 4); if (!inb(fx, fy) || P[fy * W + fx]) continue; const c = col || FL[ri(0, FL.length - 1)]; px(fx, fy + 1, '#4f8f45'); px(fx - 1, fy, c); px(fx + 1, fy, c); px(fx, fy - 1, c); px(fx, fy + 1 - 1, '#ffe27a'); px(fx, fy + 1, c); px(fx, fy + 2, '#4f8f45'); } };
  flowers(72, 134, 5); flowers(178, 142, 6); flowers(200, 152, 4); flowers(222, 170, 5); flowers(172, 56, 5); flowers(112, 54, 4, '#fff6ea'); flowers(14, 58, 5); flowers(122, 18, 4); flowers(176, 20, 5, '#b9a8e6'); flowers(160, 182, 6); flowers(30, 188, 4); flowers(150, 102, 3, '#ffd27f'); flowers(8, 122, 4, '#ff9fb2');

  // ---------- objects ----------
  const objs = [];
  const add = (y, sh, draw) => objs.push({ y, sh, draw });

  const TP = {
    green: { out: '#2e5b3a', d: '#3f7f47', m: '#57a254', l: '#7cc461', s: '#9fe07a' },
    cherry: { out: '#9c4a66', d: '#e087a2', m: '#f4abc0', l: '#ffcfdc', s: '#fff0f4' },
    amber: { out: '#874624', d: '#d4742f', m: '#eea040', l: '#ffc66a', s: '#ffe3a0' }
  };
  const tree = (cx, by, kind) => {
    const p = TP[kind];
    add(by, () => shE(cx + 5, by, 13, 4), () => {
      rect(cx - 3, by - 11, 6, 11, '#8a5a3c'); rect(cx + 1, by - 11, 2, 11, '#6b4430'); px(cx - 2, by - 8, '#a8744e'); px(cx - 2, by - 5, '#a8744e');
      px(cx - 4, by - 1, '#6b4430'); px(cx + 3, by - 1, '#6b4430'); rect(cx - 4, by, 8, 1, '#5c3a27');
      const B = [[0, -22, 12], [-9, -16, 8], [9, -16, 8], [-5, -29, 8], [5, -28, 8]];
      const mask = new Set();
      B.forEach(([bx, bY, r]) => ell(cx + bx, by + bY, r + 1, r + 1, p.out));
      B.forEach(([bx, bY, r]) => ell(cx + bx, by + bY, r, r, p.d, (x, y) => { px(x, y, p.d); mask.add(x + ',' + y); }));
      B.forEach(([bx, bY, r]) => ell(cx + bx - 1, by + bY - 2, r - 2, r - 2.5, p.m));
      B.forEach(([bx, bY, r]) => ell(cx + bx - 3, by + bY - 4, Math.max(1.5, r - 6), Math.max(1.2, r - 6.5), p.l));
      const pts = Array.from(mask);
      for (let k = 0; k < 70; k++) { const [x, y] = pts[ri(0, pts.length - 1)].split(',').map(Number); const c = get(x, y); if (c === p.m) { px(x, y, p.d); px(x + 1, y + 1, p.d); px(x - 1, y + 1, p.d); } else if (c === p.l) px(x, y, p.s); else if (c === p.d && rnd() < 0.5) px(x, y - 1, p.m); }
      if (kind === 'cherry') for (let k = 0; k < 6; k++) { const fx = cx + ri(-14, 18), fy = by + ri(-1, 4); if (!P[fy * W + fx]) px(fx, fy, '#ffcfdc'); }
      if (kind === 'amber') for (let k = 0; k < 5; k++) { const fx = cx + ri(-12, 16), fy = by + ri(-1, 4); if (!P[fy * W + fx]) px(fx, fy, '#eea040'); }
    });
  };
  const bush = (cx, by, r, berries) => add(by, () => shE(cx + 3, by, r + 2, 2.5), () => {
    ell(cx, by - r, r + 1, r * 0.8 + 1, '#2e5b3a'); ell(cx, by - r, r, r * 0.8, '#3f7f47'); ell(cx - 1, by - r - 1, r - 1.5, r * 0.8 - 1.5, '#57a254'); ell(cx - 2, by - r - 2, r - 3.5, r * 0.8 - 3, '#7cc461');
    if (berries) [[-2, -1], [2, -3], [3, 1], [-3, -4]].forEach(([bx, bY]) => { px(cx + bx, by - r + bY, berries); px(cx + bx, by - r + bY - 1, '#ffe0e6'); });
  });

  // cottage
  add(108, () => { for (let y = 84; y < 110; y++) { const w = Math.min(9, 3 + Math.floor((y - 84) / 3)); shR(96, y, w, 1); } shR(20, 108, 80, 2); }, () => {
    const x0 = 26, x1 = 90, top = 82, bot = 108;
    rect(x0, top, x1 - x0, bot - top, '#fbead0');
    for (let x = x0; x < x1; x++) for (let y = top; y < bot - 3; y++) if ((y - top) % 6 === 5 && (x + y) % 3 === 0) px(x, y, '#f1dbbd');
    rect(x0, bot - 3, x1 - x0, 3, '#a39b90'); rect(x0, bot - 3, x1 - x0, 1, '#c2baae'); for (let x = x0 + 2; x < x1; x += 6) px(x, bot - 2, '#7d766e'); rect(x0, bot - 1, x1 - x0, 1, '#7d766e');
    [[x0, 3], [x1 - 3, 3], [55 - 6, 0], [69 - 3, 0]].forEach(([bx, w]) => { if (w) { rect(bx, top, 3, bot - top - 3, '#8a5a3c'); rect(bx + 2, top, 1, bot - top - 3, '#6b4430'); } });
    rect(x0, 92 + 0, x1 - x0, 2, '#8a5a3c'); rect(x0, 93, x1 - x0, 1, '#6b4430');
    const win = (wx) => { rect(wx - 1, 87, 16, 13, '#6b4430'); rect(wx, 88, 14, 11, '#ffd98a'); rect(wx, 88, 6, 4, '#fff0bf'); rect(wx + 6, 88, 2, 11, '#8a5a3c'); rect(wx, 93, 14, 1, '#8a5a3c'); rect(wx + 9, 95, 4, 3, '#f5c16a');
      rect(wx - 2, 100, 18, 3, '#b8743c'); rect(wx - 2, 102, 18, 1, '#8a5432'); for (let k = 0; k < 8; k++) { px(wx - 1 + k * 2, 99, k % 2 ? '#ff8a7a' : '#ff9fb2'); px(wx + k * 2, 98 + (k % 2), '#57a254'); } };
    win(32); win(70);
    rect(51, 92, 14, 16, '#5c3a27'); rect(52, 94, 12, 14, '#a86a3e'); px(52, 94, '#5c3a27'); px(63, 94, '#5c3a27'); rect(52, 93, 12, 1, '#5c3a27'); rect(53, 92, 10, 1, '#5c3a27');
    for (let x = 55; x < 64; x += 3) rect(x, 95, 1, 13, '#8a5432'); rect(56, 97, 4, 3, '#ffd98a'); px(61, 101, '#ffd27f'); px(61, 102, '#c98a1a');
    rect(49, 108, 18, 2, '#c2baae'); rect(49, 109, 18, 1, '#9c948a');
    // roof
    const ry0 = 48, ry1 = 86, rl = 18, rr = 98, inset = 11;
    for (let y = ry0; y < ry1; y++) {
      const t = (y - ry0) / (ry1 - ry0), ins = Math.round(inset * (1 - t)), xl = rl + ins, xr = rr - ins, row = y - ry0, idx = Math.floor(row / 4), wi = row % 4;
      for (let x = xl; x < xr; x++) {
        let tone = x < rl + inset ? 0 : x >= rr - inset ? 2 : 1;
        const base = ['#f0907a', '#e0735e', '#bd5a4a'][tone], dk = ['#cf6e5c', '#bd5a4a', '#9c4639'][tone], lt = ['#ffb09a', '#f0907a', '#d06a58'][tone];
        let c = base; if (wi === 3) c = dk; else if (wi === 0) c = lt;
        if (wi > 0 && wi < 3 && (x + (idx % 2) * 3) % 6 === 0) c = dk;
        if (x === xl || x === xr - 1) c = '#7a3a34';
        px(x, y, c);
      }
    }
    rect(rl + inset, ry0 - 1, rr - rl - 2 * inset, 1, '#7a3a34'); rect(rl + inset, ry0, rr - rl - 2 * inset, 2, '#ffc2ae');
    rect(rl, ry1, rr - rl, 2, '#9c4639'); rect(rl, ry1 + 1, rr - rl, 1, '#7a3a34');
    for (let x = x0; x < x1; x++) for (let y = ry1 + 2; y < ry1 + 4; y++) darkenAt(x, y);
    // chimney
    rect(73, 40, 9, 16, '#c25e48'); rect(80, 40, 2, 16, '#9c4639'); for (let y = 42; y < 56; y += 3) { rect(73, y, 9, 1, '#9c4639'); } for (let y = 43; y < 56; y += 6) { px(76, y + 1, '#9c4639'); px(79, y - 2, '#9c4639'); }
    rect(72, 38, 11, 2, '#6b5a5a'); rect(72, 38, 11, 1, '#8c7b7b');
    [[78, 32, 3], [82, 25, 3.5], [87, 17, 4.2], [93, 9, 4.5]].forEach(([sx, sy, r]) => { ell(sx, sy, r, r * 0.85, '#e4d9ce'); ell(sx - 0.8, sy - 0.8, r - 1.2, r * 0.85 - 1.2, '#f7f1ea'); });
  });

  // pet house
  add(116, () => { for (let y = 90; y < 118; y++) { const w = Math.min(10, 3 + Math.floor((y - 90) / 3)); shR(288, y, w, 1); } shR(192, 116, 98, 2); }, () => {
    const x0 = 198, x1 = 282, top = 88, bot = 116;
    for (let y = top; y < bot; y++) for (let x = x0; x < x1; x++) { const k = (x - x0) % 6; px(x, y, k === 0 ? '#f0a6b6' : k === 1 ? '#ffe0e7' : '#ffc6d0'); }
    rect(x0, bot - 3, x1 - x0, 3, '#a39b90'); rect(x0, bot - 3, x1 - x0, 1, '#c2baae'); for (let x = x0 + 3; x < x1; x += 7) px(x, bot - 2, '#7d766e'); rect(x0, bot - 1, x1 - x0, 1, '#7d766e');
    [x0, x1 - 4].forEach((bx) => { rect(bx, top, 4, bot - top - 3, '#fff6ea'); rect(bx + 3, top, 1, bot - top - 3, '#e3cfc6'); });
    rect(x0, top, x1 - x0, 3, '#fff6ea'); rect(x0, top + 2, x1 - x0, 1, '#e3cfc6');
    const rw = (cx) => { ell(cx, 101, 6, 6, '#fff6ea'); ell(cx, 101, 6, 6, null, (x, y) => { if (!inE(x, y - 1, cx, 101, 6, 6)) px(x, y, '#e3cfc6'); }); ell(cx, 101, 4, 4, '#ffd98a'); ell(cx - 1, 100, 2, 2, '#fff0bf'); rect(cx - 4, 101, 8, 1, '#fff6ea'); rect(cx, 97, 1, 8, '#fff6ea'); };
    rw(212); rw(268);
    // barn door
    const dx0 = 228, dx1 = 252, dtop = 94;
    for (let y = dtop - 2; y < bot; y++) for (let x = dx0 - 2; x < dx1 + 2; x++) { const cx = 240, inArch = y >= dtop + 10 || inE(x, y, cx, dtop + 10, 14, 12); if (inArch) px(x, y, '#fff6ea'); }
    for (let y = dtop; y < bot; y++) for (let x = dx0; x < dx1; x++) { const inArch = y >= dtop + 10 || inE(x, y, 240, dtop + 10, 12, 10); if (!inArch) continue; let c = (x - dx0) % 4 === 0 ? '#8a5432' : '#b8743c'; px(x, y, c); }
    rect(239, dtop + 1, 2, bot - dtop - 1, '#fff6ea');
    for (let i = 0; i < 12; i++) { px(dx0 + i, 104 + Math.round(i * 0.95), '#fff6ea'); px(dx1 - 1 - i, 104 + Math.round(i * 0.95), '#fff6ea'); px(dx0 + i, 104 + Math.round(i * 0.95) + 1, '#e3cfc6'); px(dx1 - 1 - i, 104 + Math.round(i * 0.95) + 1, '#e3cfc6'); }
    rect(dx0, 103, dx1 - dx0, 1, '#fff6ea');
    rect(226, 116, 28, 2, '#c2baae'); rect(226, 117, 28, 1, '#9c948a');
    // pots
    [[220, 115], [260, 115]].forEach(([qx, qy]) => { rect(qx - 3, qy - 5, 7, 5, '#d0704a'); rect(qx - 3, qy - 5, 7, 1, '#e8916a'); rect(qx + 2, qy - 4, 2, 4, '#a85438'); ell(qx, qy - 8, 4, 3, '#57a254'); ell(qx - 1, qy - 9, 2, 1.5, '#7cc461'); px(qx - 1, qy - 10, '#ff9fb2'); px(qx + 2, qy - 9, '#fff6ea'); });
    // roof
    const ry0 = 44, ry1 = 90, rl = 190, rr = 290, inset = 13;
    for (let y = ry0; y < ry1; y++) {
      const t = (y - ry0) / (ry1 - ry0), ins = Math.round(inset * (1 - t)), xl = rl + ins, xr = rr - ins, row = y - ry0, idx = Math.floor(row / 4), wi = row % 4;
      for (let x = xl; x < xr; x++) {
        const tone = x < rl + inset ? 0 : x >= rr - inset ? 2 : 1;
        const base = ['#a6e6cc', '#82d2b2', '#62b794'][tone], dk = ['#82c8ac', '#5fb592', '#469c7b'][tone], lt = ['#c8f4e2', '#a6e6cc', '#7fcbaa'][tone];
        let c = base; const ph = (x + (idx % 2) * 2) % 4;
        if (wi === 3) c = ph === 0 || ph === 3 ? dk : base; if (wi === 2 && ph === 0) c = dk; if (wi === 0 && (ph === 1 || ph === 2)) c = lt;
        if (x === xl || x === xr - 1) c = '#2f6e57';
        px(x, y, c);
      }
    }
    rect(rl + inset, ry0 - 1, rr - rl - 2 * inset, 1, '#2f6e57'); rect(rl + inset, ry0, rr - rl - 2 * inset, 2, '#d8fbec');
    rect(rl, ry1, rr - rl, 2, '#469c7b'); rect(rl, ry1 + 1, rr - rl, 1, '#2f6e57');
    for (let x = x0; x < x1; x++) for (let y = ry1 + 2; y < ry1 + 4; y++) darkenAt(x, y);
    // sign
    rect(224, 82, 32, 10, '#6b4430'); rect(225, 83, 30, 8, '#d9a066'); rect(225, 83, 30, 1, '#f0c48a'); rect(225, 90, 30, 1, '#b8803e');
    const HEART = ['.hh.hh.', 'hhhhhhh', 'hhhhhhh', '.hhhhh.', '..hhh..', '...h...'];
    sprite(HEART, { h: '#ff7f9f' }, 240, 91); px(238, 86, '#ffd6df');
    px(229, 86, '#6b4430'); px(251, 86, '#6b4430');
    // cupola
    rect(234, 32, 12, 12, '#fff6ea'); rect(243, 32, 3, 12, '#e3cfc6'); rect(237, 35, 6, 6, '#4a3a4f'); rect(238, 36, 4, 4, '#ffd98a');
    for (let y = 26; y < 32; y++) { const ins = 26 + 6 - y; rect(232 + Math.floor(ins / 2), y, 16 - ins, 1, y === 31 ? '#469c7b' : '#82d2b2'); }
    rect(239, 18, 1, 8, '#4a3a4f'); sprite(['.r.r.', 'rrrrr', '.rrr.', '..r..'], { r: '#ff7f9f' }, 240, 18); rect(236, 20, 8, 1, '#4a3a4f');
  });

  // fences
  const fenceH = (fx0, fx1, fy, gap) => add(fy, () => { for (let x = fx0 + 1; x <= fx1 + 1; x++) if (!(gap && x > gap[0] && x < gap[1] + 1)) shR(x, fy + 1, 1, 1); }, () => {
    for (let x = fx0; x <= fx1; x++) { if (gap && x >= gap[0] && x < gap[1]) continue; px(x, fy - 6, '#d29d66'); px(x, fy - 5, '#a8754a'); px(x, fy - 3, '#d29d66'); px(x, fy - 2, '#a8754a'); }
    for (let x = fx0; x <= fx1; x += 6) { if (gap && x >= gap[0] - 1 && x < gap[1]) continue; rect(x, fy - 8, 3, 9, '#c58d58'); px(x, fy - 8, '#e8b77f'); px(x + 1, fy - 8, '#e8b77f'); rect(x + 2, fy - 7, 1, 8, '#8f6038'); rect(x, fy, 3, 1, '#6b4430'); }
  });
  const fenceV = (fx, fy0, fy1) => { for (let y = fy0 + 6; y <= fy1; y += 6) add(y, () => shR(fx + 3, y - 4, 1, 5), () => { rect(fx, y - 8, 3, 9, '#c58d58'); px(fx, y - 8, '#e8b77f'); px(fx + 1, y - 8, '#e8b77f'); rect(fx + 2, y - 7, 1, 8, '#8f6038'); rect(fx + 1, y - 14, 1, 6, '#a8754a'); px(fx, y - 12, '#d29d66'); }); };
  fenceH(4, 46, 130, null); fenceV(46, 130, 178);
  fenceH(236, 311, 136, [260, 276]); fenceV(236, 136, 196);

  // crops (as objects for depth)
  crops.forEach((c) => add(c.y + 1, () => shE(c.x + 1, c.y + 1, 3, 1), () => {
    if (c.kind === 0) { ell(c.x, c.y - 2, 3.2, 2.8, '#4f8f45'); ell(c.x - 0.5, c.y - 2.5, 2.4, 2, '#82c96a'); px(c.x - 1, c.y - 3, '#b4e89a'); }
    else if (c.kind === 1) { ell(c.x, c.y - 2, 3.4, 2.6, '#d97a22'); ell(c.x - 0.5, c.y - 2.3, 2.6, 1.8, '#f29a3a'); px(c.x - 1, c.y - 3, '#ffc070'); px(c.x, c.y - 4, '#4f8f45'); px(c.x + 1, c.y - 5, '#5f9f50'); px(c.x, c.y - 1, '#b86018'); }
    else { px(c.x, c.y - 1, '#f2a03a'); px(c.x - 1, c.y - 3, '#5f9f50'); px(c.x, c.y - 4, '#82c96a'); px(c.x + 1, c.y - 3, '#5f9f50'); px(c.x, c.y - 2, '#4f8f45'); px(c.x - 1, c.y - 2, '#82c96a'); }
  }));
  // scarecrow-ish sign for garden
  add(146, () => shE(52, 146, 3, 1), () => { rect(51, 136, 2, 10, '#8a5a3c'); rect(46, 132, 12, 6, '#6b4430'); rect(47, 133, 10, 4, '#d9a066'); sprite(['.g.', 'ggg', '.g.'], { g: '#5f9f50' }, 52, 137); });

  // lamps
  const lamp = (lx, by) => add(by, () => shE(lx + 4, by, 4, 1.5), () => {
    rect(lx - 1, by - 2, 4, 2, '#4a3a4f'); rect(lx, by - 20, 2, 18, '#4a3a4f'); rect(lx, by - 20, 1, 18, '#6b5a70');
    rect(lx - 3, by - 28, 8, 8, '#4a3a4f'); rect(lx - 2, by - 27, 6, 6, '#ffe08a'); rect(lx - 1, by - 26, 3, 3, '#fff6c9'); rect(lx - 4, by - 29, 10, 1, '#4a3a4f'); rect(lx - 2, by - 30, 6, 1, '#4a3a4f'); px(lx, by - 31, '#4a3a4f');
  });
  lamp(132, 114); lamp(164, 114);
  // mailbox
  add(113, () => shE(75, 113, 4, 1.5), () => { rect(72, 104, 2, 9, '#8a5a3c'); rect(68, 99, 10, 6, '#e0605a'); rect(68, 99, 10, 1, '#f08a80'); rect(68, 104, 10, 1, '#b8453f'); rect(77, 96, 1, 5, '#4a3a4f'); rect(78, 96, 3, 2, '#ffd27f'); });
  // bench
  add(162, () => shR(152, 162, 18, 2), () => { rect(151, 150, 16, 2, '#8a5432'); rect(151, 153, 16, 2, '#8a5432'); rect(151, 150, 16, 1, '#b57d4e'); rect(151, 153, 16, 1, '#b57d4e'); rect(151, 157, 16, 3, '#b57d4e'); rect(151, 157, 16, 1, '#d29d66'); rect(151, 159, 16, 1, '#8a5432'); rect(152, 160, 2, 2, '#5c3a27'); rect(164, 160, 2, 2, '#5c3a27'); });
  // dock
  add(150, () => { shR(121, 176, 14, 2); shR(134, 150, 2, 26); }, () => {
    for (let y = 146; y < 176; y++) { const r = (y - 146) % 4; for (let x = 120; x < 134; x++) { let c = r === 3 ? '#7a4f33' : r === 0 ? '#d29d66' : '#b57d4e'; if (x === 120) c = '#8a5432'; if (x === 133) c = '#7a4f33'; if (r !== 3 && (x * 5 + y) % 13 === 0) c = '#a06c44'; px(x, y, c); } }
    [[120, 174], [131, 174], [120, 160], [131, 160]].forEach(([qx, qy]) => { rect(qx, qy, 3, 5, '#6b4430'); rect(qx, qy, 3, 1, '#8a5a3c'); });
    rect(120, 179, 3, 1, '#a8e4f7'); rect(131, 179, 3, 1, '#a8e4f7');
  });
  // yard props
  add(146, () => shE(292, 152, 9, 2), () => { ell(290, 148, 9, 4.5, '#8a74c4'); ell(290, 147, 8, 3.5, '#b9a8e6'); ell(290, 147.5, 5.5, 2, '#e6dcff'); });
  add(176, () => shE(252, 176, 4, 1), () => { ell(250, 174, 3.5, 2, '#3f8de0'); ell(250, 173.4, 2.5, 1, '#ffd27f'); ell(257, 174, 3.5, 2, '#d9607e'); ell(257, 173.4, 2.5, 1, '#8fd0f0'); });
  add(185, () => shE(284, 185, 3, 1), () => { ell(282, 182, 3, 3, '#ff7f7a'); rect(279, 182, 6, 1, '#fff6ea'); px(281, 180, '#ffc0bc'); });
  // hay
  add(172, () => shE(300, 172, 7, 2), () => { ell(298, 168, 7, 4.5, '#c99a3a'); ell(297, 167, 6, 3.5, '#e8c25a'); for (let k = 0; k < 8; k++) px(292 + k * 1.5, 165 + (k % 3), '#f6dc85'); });

  // trees and bushes
  [[10, 28, 'green'], [38, 26, 'green'], [66, 29, 'amber'], [98, 26, 'green'], [122, 28, 'green'], [178, 27, 'green'], [206, 25, 'green'], [236, 28, 'amber'], [264, 26, 'green'], [294, 28, 'green']].forEach(([x, y, k]) => tree(x, y, k));
  tree(6, 102, 'green'); tree(112, 104, 'amber'); tree(302, 124, 'cherry'); tree(186, 196, 'green');
  bush(186, 115, 6, '#ff7f9f'); bush(14, 124, 5); bush(214, 184, 6, '#ffd27f'); bush(150, 194, 7); bush(50, 192, 6, '#ff7f9f'); bush(104, 116, 4); bush(172, 66, 5, '#b9a8e6'); bush(126, 66, 5);
  // rocks
  [[178, 158], [26, 112], [214, 134], [118, 190]].forEach(([rx, ry]) => add(ry, () => shE(rx + 2, ry, 4, 1.2), () => { ell(rx, ry - 2, 4, 2.6, '#8f897f'); ell(rx - 0.6, ry - 2.6, 3, 1.8, '#b5afa3'); px(rx - 2, ry - 3, '#d6d0c4'); }));

  // characters
  const PLAYER = ['...oooooo...', '..ohhhhhho..', '.ohhhhhhhho.', '.ohhhhhhhho.', '.ohkkkkkkho.', '.okekkkkeko.', '.ockkkkkkco.', '..okkmmkko..', '..oooooooo..', '.otttttttto.', 'okttttttttko', '.otttttttto.', '..oppooppo..', '..oo....oo..'];
  const ART = {
    blob: ['............', '....oooo....', '..oobbbboo..', '.obbbbbbbbo.', '.obbbbbbbbo.', 'obbebbbbebbo', 'obbebbbbebbo', 'obcbbeebbcbo', 'obbbbbbbbbbo', 'obsbbbbbbsbo', '.osssssssso.', '..oooooooo..'],
    cat: ['.o........o.', 'oco......oco', 'obboooooobbo', 'obbbbbbbbbbo', 'obbebbbbebbo', 'obbebbbbebbo', 'ocbbbeebbbco', '.obbbbbbbbo.', '.obwwwwwwbo.', '.obwwwwwwbo.', '.obbbbbbbbo.', '..ooo..ooo..'],
    bunny: ['...oo..oo...', '..oco..oco..', '..oco..oco..', '..oco..oco..', '.oobbbbbboo.', 'obbbbbbbbbbo', 'obbebbbbebbo', 'ocbbbeebbbco', 'obbbbbbbbbbo', '.obbwwwwbbo.', '.obbbbbbbbo.', '..oooooooo..'],
    fox: ['o..........o', 'oo........oo', 'obo......obo', 'obboooooobbo', 'obbbbbbbbbbo', 'obebbbbbbebo', 'obwwbbbbwwbo', '.owwwweewwo.', '..owwwwwwo..', '..obbbbbbo..', '..obboobbo..', '..oo....oo..']
  };
  const base = { o: '#4a3a4f', e: '#3b2d40', w: '#fffaf3', c: '#ff9fb2', k: '#ffe0c7', m: '#d9607e', p: '#4a3a4f' };
  const actor = (rows, pal, cx, by) => add(by, () => shE(cx + 1, by, 6, 1.8), () => sprite(rows, pal, cx, by));
  actor(PLAYER, Object.assign({}, base, { h: '#7a5240', t: '#8fb8ff' }), 141, 130);
  actor(PLAYER, Object.assign({}, base, { h: '#ff9fb2', t: '#ffd27f', c: '#ff7f9f' }), 158, 133);
  actor(ART.blob, Object.assign({}, base, { b: '#c9f0e0', s: '#9fd9c2' }), 128, 144);
  actor(ART.cat, Object.assign({}, base, { b: '#ffd6a5', s: '#f2b77e' }), 258, 160);
  actor(ART.bunny, Object.assign({}, base, { b: '#f2e9ff', s: '#cdbdf2' }), 290, 151);
  actor(ART.fox, Object.assign({}, base, { b: '#ff9f68', s: '#e57f48' }), 272, 180);
  // heart bubble over bunny
  add(999, null, () => { rect(284, 128, 9, 8, '#4a3a4f'); rect(285, 129, 7, 6, '#fff6ea'); px(287, 136, '#4a3a4f'); px(288, 137, '#4a3a4f'); sprite(['h.h', 'hhh', '.h.'], { h: '#ff7f9f' }, 288, 134); });

  // ---------- compose ----------
  objs.forEach((o) => { if (o.sh) o.sh(); });
  for (let i = 0; i < W * H; i++) if (S[i]) G[i] = shade(G[i]);
  objs.sort((a, b) => a.y - b.y).forEach((o) => o.draw());

  // ---------- layers ----------
  const byColor = {};
  for (let y = 0; y < H; y++) {
    let x = 0;
    while (x < W) {
      const c = G[y * W + x]; let e = x + 1;
      while (e < W && G[y * W + e] === c) e++;
      if (c) (byColor[c] = byColor[c] || []).push('M' + x + ' ' + y + 'h' + (e - x) + 'v1h-' + (e - x) + 'z');
      x = e;
    }
  }
  return { W, H, G, layers: Object.keys(byColor).map((c) => ({ c, d: byColor[c].join('') })) };
}
if (typeof module !== 'undefined') module.exports = buildWorld;
```
