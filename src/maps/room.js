// The extra rooms (home/rooms.js), drawn from a style: wallpaper and its
// pattern, wainscot, floor and windows, with a doorway at the bottom back to
// the house. Same size and feel as the cottage.

export const ROOM = {
  W: 178, H: 110, WALL_B: 34, // the cottage's size, so it fills the screen
  BOUNDS: { x1: 12, x2: 166, y1: 42, y2: 102 },
  DOOR: { x: 80, y: 102, w: 18 },
  SPAWN: { x: 89, y: 99 },
};

const INK = '#4a3a4f';
const mix = (a, b, k) => {
  const h = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const A = h(a), B = h(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('');
};

/** { W, H, ground: [colour], lights: [[x, y, r]] } for a room style. */
export function buildRoomMap(st) {
  const { W, H, WALL_B } = ROOM;
  const G = new Array(W * H).fill(null);
  const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) G[y * W + x] = c; };
  const rect = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, c); };
  const SIDE = 8;

  // ---------- back wall ----------
  rect(0, 0, W, WALL_B, st.wall);
  for (let y = 2; y < 23; y++) for (let x = SIDE; x < W - SIDE; x++) {
    const p = st.pattern;
    if (p === 'tiles' && (x % 6 === 0 || y % 6 === 0)) set(x, y, st.wall2);
    if (p === 'stars' && (x * 7 + y * 13) % 53 === 0) { set(x, y, '#fff6ea'); set(x - 1, y, st.wall2); set(x + 1, y, st.wall2); set(x, y - 1, st.wall2); set(x, y + 1, st.wall2); }
    if (p === 'dots' && (x % 8 === 3 && y % 8 === 3)) { rect(x, y, 2, 2, (x + y) % 16 < 8 ? '#ff9fb8' : '#8fd0f0'); }
    if (p === 'waves' && (y % 7 === Math.round(1.5 * Math.sin(x / 3)) + 3)) set(x, y, st.wall2);
    if (p === 'night' && (x * 11 + y * 17) % 41 === 0) set(x, y, (x + y) % 3 ? '#fff3b0' : '#ffffff');
    if (p === 'glass' && (x % 26 === 0)) set(x, y, st.trim);
  }
  if (st.pattern === 'night') { // a moon on the wall
    for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (x * x + y * y <= 16 && (x - 2) ** 2 + (y - 1) ** 2 > 9) set(30 + x, 10 + y, '#fff3b0');
  }
  rect(0, 0, W, 2, mix(st.trim, INK, 0.4)); // ceiling line
  rect(SIDE, 23, W - SIDE * 2, 1, st.trim);  // chair rail
  for (let y = 24; y < WALL_B - 2; y++) for (let x = SIDE; x < W - SIDE; x++) set(x, y, x % 10 === 0 ? st.trim : st.wall2); // wainscot
  rect(SIDE, WALL_B - 2, W - SIDE * 2, 2, mix(st.trim, INK, 0.35)); // skirting

  // windows
  const n = st.windows || 1, ww = st.pattern === 'glass' ? 28 : 22, wh = st.pattern === 'glass' ? 18 : 14;
  const lights = [];
  for (let i = 0; i < n; i++) {
    const cx = n === 1 ? 132 : Math.round(SIDE + ((W - SIDE * 2) * (i + 0.5)) / n);
    const x0 = cx - ww / 2, y0 = 4;
    rect(x0 - 1, y0 - 1, ww + 2, wh + 2, INK);
    rect(x0, y0, ww, wh, '#fff6ea');
    for (let y = 1; y < wh - 1; y++) for (let x = 1; x < ww - 1; x++) set(x0 + x, y0 + y, st.dark ? mix('#2b3358', '#4a5a9a', y / wh) : mix('#9fd6ff', '#d9f1ff', y / wh));
    rect(x0 + ww / 2, y0, 1, wh, '#fff6ea'); rect(x0, y0 + wh / 2, ww, 1, '#fff6ea');
    if (st.dark) { set(x0 + 4, y0 + 3, '#fff3b0'); set(x0 + ww - 5, y0 + 5, '#ffffff'); set(x0 + 7, y0 + wh - 4, '#fff3b0'); }
    else { rect(x0 + 2, y0 + wh - 4, ww - 4, 2, '#a6e28f'); } // treetops outside
    rect(x0 - 2, y0 + wh + 1, ww + 4, 2, mix(st.trim, INK, 0.2)); // sill
    lights.push([cx, y0 + wh / 2 + 6, st.pattern === 'glass' ? 30 : 22]);
  }

  // ---------- floor ----------
  for (let y = WALL_B; y < H; y++) for (let x = 0; x < W; x++) {
    const fx = x, fy = y - WALL_B;
    let c = st.floorA;
    switch (st.floor) {
      case 'checker': c = (Math.floor(fx / 6) + Math.floor(fy / 5)) % 2 ? st.floorB : st.floorA; break;
      case 'tiles': c = fx % 10 === 0 || fy % 8 === 0 ? st.floorB : st.floorA; break;
      case 'terracotta': c = fy % 6 === 0 || (fx + (Math.floor(fy / 6) % 2) * 6) % 12 === 0 ? st.floorB : st.floorA; break;
      case 'foam': c = (Math.floor(fx / 10) + Math.floor(fy / 8)) % 2 ? st.floorB : st.floorA; if (fx % 10 === 0 || fy % 8 === 0) c = mix(c, '#ffffff', 0.35); break;
      case 'deck': c = fy % 5 === 0 ? st.floorB : (fx + Math.floor(fy / 5) * 17) % 37 === 0 ? st.floorB : st.floorA; break;
      default: c = (fx * 13 + fy * 7) % 11 === 0 ? st.floorB : st.floorA; // carpet
    }
    set(x, y, c);
  }
  rect(0, WALL_B, W, 1, mix(st.floorA, INK, 0.3)); // where the wall meets the floor

  // ---------- side walls and the front edge ----------
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < SIDE; x++) { set(x, y, x === SIDE - 1 ? INK : mix(st.wall2, INK, 0.25)); set(W - 1 - x, y, x === SIDE - 1 ? INK : mix(st.wall2, INK, 0.25)); }
  }
  const D = ROOM.DOOR;
  for (let x = 0; x < W; x++) {
    if (x >= D.x && x < D.x + D.w) continue;
    rect(x, H - 6, 1, 6, x % 2 ? mix(st.wall2, INK, 0.35) : mix(st.wall2, INK, 0.25));
    set(x, H - 6, INK);
  }
  // the doormat
  for (let y = H - 6; y < H; y++) for (let x = D.x + 2; x < D.x + D.w - 2; x++) set(x, y, (x + y) % 2 ? '#c96f5a' : '#b85f4c');
  rect(D.x, H - 6, 1, 6, INK); rect(D.x + D.w - 1, H - 6, 1, 6, INK);

  lights.push([W / 2, 52, 34]);
  return { W, H, ground: G, lights };
}

/** A doorway drawn on a house's side wall (the way to its extra rooms): { canvas, w, h }. */
export function sideDoorArt(flip = false) {
  const w = 7, h = 24, c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const f = (x, y, ww, hh, col) => { ctx.fillStyle = col; ctx.fillRect(flip ? w - x - ww : x, y, ww, hh); };
  f(0, 0, w, h, INK);
  f(1, 1, w - 2, h - 1, '#b8743c');
  f(2, 2, w - 4, h - 2, '#3a2a3f');
  f(2, 2, 2, h - 2, '#5a4560');
  f(w - 3, 12, 1, 2, '#ffd27f'); // the handle side of the opening glows a little
  return { canvas: c, w, h };
}
