// The Whispering Woods: a strip of forest east of the valley that you clear
// together, tree by tree, for more room (see home/woods.js). Drawn the same
// way as the valley (world.js): the cliff and grass continue seamlessly, the
// floor is a little wilder, and every choppable tree is its own sprite.
// Deterministic, so both screens get the same woods.

export const FOREST = { X0: 312, W: 300, H: 192, EDGE: 14, TREES: 186, OBS: 228 }; // starts where the valley ends; EDGE = the wild tree wall on the far right;
// choppable trees stop at TREES, leaving a clearing at the far end for the old observatory (home/observatory.js)

function rng(seed) {
  let s = seed;
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Same cliff line as the valley (x is the valley-wide x).
const cliffTop = (x) => 30 + Math.round(2 * Math.sin(x / 17) + 1.5 * Math.sin(x / 6.1));
const FACE = 14;

/** { W, H, ground: [colour|null], trees: [{ id, x, y, kind }] } with x in valley coordinates. */
export function buildForest() {
  const { X0, W, H, EDGE } = FOREST;
  const G = new Array(W * H).fill(null);
  const rnd = rng(77310);
  const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const px = (x, y, c) => { x = Math.floor(x); y = Math.floor(y); if (c && inb(x, y)) G[y * W + x] = c; };

  // ground: the valley's grass, a touch deeper and cooler, with leaf litter
  const GR = { a: '#88c96b', b: '#7abd5f', d: '#5f9f50', l: '#a7dc7f' }; // the valley's own grass, so there's no seam
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const gx = x + X0;
    const n = Math.sin(gx * 0.045 + y * 0.02) + Math.sin(y * 0.07 - gx * 0.013) * 0.8;
    G[y * W + x] = n > 0.9 || (n > 0.7 && (gx + y) % 2 === 0) ? GR.b : GR.a;
  }
  for (let i = 0; i < 320; i++) { const x = ri(0, W - 3), y = ri(40, H - 1); px(x, y, GR.d); px(x + 1, y - 1, GR.d); px(x + 2, y, GR.d); if (rnd() < 0.5) px(x + 1, y, GR.l); }
  const LEAF = ['#c98a3a', '#d9a04a', '#b5703a', '#e0b860'];
  for (let i = 0; i < 260; i++) px(ri(0, W - 1), ri(48, H - 1), LEAF[ri(0, 3)]);
  // ferns and little mushrooms
  for (let i = 0; i < 26; i++) {
    const x = ri(4, W - EDGE - 6), y = ri(54, H - 4);
    if (rnd() < 0.6) { for (const [dx, dy] of [[0, 0], [-1, -1], [1, -1], [-2, -2], [2, -2], [0, -2], [0, -3]]) px(x + dx, y + dy, rnd() < 0.5 ? '#4f8f45' : '#6cb85c'); }
    else { px(x, y, '#e8dccb'); px(x - 1, y - 1, '#e0525a'); px(x, y - 1, '#ff7a7a'); px(x + 1, y - 1, '#e0525a'); px(x, y - 2, '#e0525a'); }
  }

  // the cliff, continuing the valley's
  const CL = { base: '#b5896a', hi: '#cfa483', seam: '#8f6650', ao: '#6e4d40', lip: '#5f9f50' };
  for (let x = 0; x < W; x++) {
    const t = cliffTop(x + X0);
    for (let y = t; y < t + FACE; y++) {
      const r = y - t, band = Math.floor(r / 5), wi = r % 5;
      let c = CL.base;
      if (wi === 0) c = CL.hi;
      if (wi === 4) c = CL.seam;
      if ((x + X0 + band * 4) % 11 === 0 && wi < 4) c = CL.seam;
      if (r >= FACE - 2) c = CL.ao;
      G[y * W + x] = c;
    }
    px(x, t - 1, CL.lip);
  }
  // a dark wall of trees above the cliff and down the far edge (the woods go on)
  const canopy = (cx, cy, r, base) => {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
      if (x * x + y * y > r * r) continue;
      const edge = x * x + y * y > (r - 1.2) ** 2;
      px(cx + x, cy + y, edge ? '#2f5a3e' : y < -r / 3 && x < 0 ? '#5aa560' : base);
    }
  };
  // trees on the clifftop, like the valley's: a trunk under each crown
  for (let x = 4; x < W + 8; x += 13) {
    const cx = x + ri(-2, 2), cy = ri(6, 12), r = ri(7, 9);
    for (let y = cy; y < cliffTop(cx + X0) - 1; y++) for (let k = -1; k <= 1; k++) px(cx + k, y, k < 0 ? '#5c3a27' : '#8a5a3c');
    canopy(cx, cy, r, rnd() < 0.5 ? '#3f8f55' : '#468f4f');
  }
  for (let y = 34; y < H + 10; y += 10) canopy(W - ri(3, 8), y + ri(-3, 3), ri(8, 11), rnd() < 0.5 ? '#3f8f55' : '#468f4f');

  // the trees you can chop: a jittered grid, leaving the edge by the valley open
  const trees = [];
  const KINDS = ['oak', 'oak', 'pine', 'birch'];
  let id = 0;
  for (let gy = 0; gy < 6; gy++) {
    for (let gx = 0; gx < 7; gx++) {
      const x = 22 + gx * 25 + ri(-5, 5) + (gy % 2 ? 10 : 0), y = 66 + gy * 22 + ri(-4, 4);
      if (x > FOREST.TREES - 10 || y > H - 4) continue;
      trees.push({ id: `t${id++}`, x: x + X0, y, kind: KINDS[ri(0, 3)] });
    }
  }
  // the clearing: an old flagstone path from the woods to the observatory's steps
  const OX = FOREST.OBS, OY = 100;
  for (let x = FOREST.TREES - 6; x < OX + 6; x++) {
    const y0 = OY + 8 + Math.round(3 * Math.sin(x / 9));
    for (let y = y0 - 3; y <= y0 + 3; y++) if ((x + y * 3) % 7 && rnd() < 0.85) px(x, y, (x * 5 + y) % 4 ? '#d9cbb8' : '#c4b6a6');
  }
  for (let y = OY - 2; y < OY + 12; y++) for (let x = OX - 26; x <= OX + 26; x++) {
    const d = ((x - OX) / 30) ** 2 + ((y - OY - 4) / 10) ** 2;
    if (d < 1 && rnd() < 0.5) px(x, y, '#a7dc7f');
  }
  return { W, H, ground: G, trees };
}

const TREE_ART = {};
/** A choppable tree's picture: { canvas, w, h } with its trunk's foot at the bottom centre. */
export function forestTreeArt(kind) {
  if (TREE_ART[kind]) return TREE_ART[kind];
  const W = 22, H = 30, px = new Array(W * H).fill(null);
  const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) px[y * W + x] = c; };
  const cx = 11;
  const trunk = kind === 'birch' ? ['#f2ece2', '#d8cfc2', '#4a3a4f'] : ['#8a5a3c', '#5c3a27', '#b07a52'];
  for (let y = H - 11; y < H; y++) for (let x = cx - 2; x <= cx + 1; x++) {
    let c = x === cx - 2 ? trunk[1] : x === cx + 1 ? trunk[2] : trunk[0];
    if (kind === 'birch' && (y * 3 + x) % 5 === 0) c = trunk[2];
    set(x, y, c);
  }
  set(cx - 3, H - 1, trunk[1]); set(cx + 2, H - 1, trunk[1]);
  const fill = new Set();
  if (kind === 'pine') {
    for (let tier = 0; tier < 3; tier++) {
      const top = 1 + tier * 6, half = 4 + tier * 2;
      for (let y = 0; y < 9; y++) for (let x = -half; x <= half; x++) if (Math.abs(x) <= (y / 8) * half + 1) fill.add((top + y) * W + cx + x);
    }
  } else {
    const blobs = kind === 'birch' ? [[0, 9, 7], [-4, 13, 5], [4, 13, 5]] : [[0, 9, 8], [-5, 14, 6], [5, 14, 6], [0, 15, 6]];
    for (const [bx, by, r] of blobs) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) fill.add((by + y) * W + cx + bx + x);
  }
  const P = kind === 'pine' ? ['#3b7a4e', '#5aa36a', '#2a5a3c', '#1f4030'] : kind === 'birch' ? ['#8cc46a', '#b8e08a', '#5f9a4a', '#3a5f34'] : ['#5aa95c', '#8fd06f', '#3f8048', '#2f5a3e'];
  for (const i of fill) {
    const x = i % W, y = (i / W) | 0;
    const br = !fill.has(i + W * 2) || !fill.has(i + 2);
    const tl = !fill.has(i - W) || !fill.has(i - 1);
    set(x, y, br ? P[2] : tl || (x * 7 + y * 3) % 11 === 0 ? P[1] : P[0]);
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (px[i] || fill.has(i)) continue;
    if (fill.has(i - 1) || fill.has(i + 1) || fill.has(i - W) || fill.has(i + W)) set(x, y, P[3]);
  }
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  px.forEach((col, i) => { if (col) { ctx.fillStyle = col; ctx.fillRect(i % W, (i / W) | 0, 1, 1); } });
  return (TREE_ART[kind] = { canvas: c, w: W, h: H });
}
