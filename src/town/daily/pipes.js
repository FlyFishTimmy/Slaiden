// Pipe Garden: turn the pipes to bring water from the well to every flower.
// You can only turn pipes on your half of the garden, and you share a small
// budget of turns, so plan before you tap. Water shows where it reaches.

import { C, rect, circle, text, mmss } from './gfx.js';

export const COLS = 10, ROWS = 6, T = 20, OX = 20, OY = 15;
const TIME = 180, SLACK = 8;
// sides as bits: N 1, E 2, S 4, W 8
const N = 1, E = 2, S = 4, Wb = 8;
const DIRS = [[N, 0, -1, S], [E, 1, 0, Wb], [S, 0, 1, N], [Wb, -1, 0, E]];
export const rot = (m, r) => { for (let i = 0; i < ((r % 4) + 4) % 4; i++) m = ((m << 1) | (m >> 3)) & 15; return m; };
const bits = (m) => [N, E, S, Wb].filter((b) => m & b).length;
/** Fewest quarter turns to get from `from` to `to` (Infinity if impossible). */
export const turnsTo = (from, to) => { for (let r = 0; r < 4; r++) if (rot(from, r) === to) return r; return Infinity; };

/** A puzzle: the solved shapes, the scrambled start, the well row and flower rows. */
export function makePuzzle(rng) {
  const ri = (n) => Math.floor(rng() * n);
  const well = 1 + ri(ROWS - 2);
  const flowers = [];
  while (flowers.length < 2) { const r = ri(ROWS); if (!flowers.includes(r) && Math.abs(r - well) + flowers.length > 0) flowers.push(r); }
  const sol = new Array(COLS * ROWS).fill(0);
  const link = (x, y, nx, ny) => {
    const d = DIRS.find(([, dx, dy]) => dx === nx - x && dy === ny - y);
    sol[y * COLS + x] |= d[0]; sol[ny * COLS + nx] |= d[3];
  };
  // wiggly paths from the well to each flower
  for (const fr of flowers) {
    let x = 0, y = well;
    sol[y * COLS] |= Wb; // from the well
    while (x < COLS - 1 || y !== fr) {
      const choices = [];
      if (x < COLS - 1) choices.push([x + 1, y], [x + 1, y]);
      if (y < ROWS - 1 && (y < fr || rng() < 0.3)) choices.push([x, y + 1]);
      if (y > 0 && (y > fr || rng() < 0.3)) choices.push([x, y - 1]);
      const [nx, ny] = choices[ri(choices.length)];
      if (x === COLS - 1 && ny === y) continue;
      link(x, y, nx, ny); x = nx; y = ny;
    }
    sol[y * COLS + x] |= E; // to the flower
  }
  // fill the rest with random pieces
  const PIECES = [N | S, N | E, N | E | S, N | E | S | Wb, N | S, E | Wb];
  const shape = sol.map((m) => (m ? m : PIECES[ri(PIECES.length)]));
  const start = shape.map((m) => rot(m, ri(4)));
  let need = 0;
  sol.forEach((m, i) => { if (m) need += turnsTo(start[i], m); });
  return { well, flowers, sol, start, budget: need + SLACK, need };
}

/** Which tiles have water, and is every flower watered? */
export function flow(tiles, well, flowers) {
  const wet = new Uint8Array(COLS * ROWS);
  const q = [];
  if (tiles[well * COLS] & Wb) { wet[well * COLS] = 1; q.push([0, well]); }
  while (q.length) {
    const [x, y] = q.pop(), m = tiles[y * COLS + x];
    for (const [b, dx, dy, back] of DIRS) {
      if (!(m & b)) continue;
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      const i = ny * COLS + nx;
      if (!wet[i] && tiles[i] & back) { wet[i] = 1; q.push([nx, ny]); }
    }
  }
  const watered = flowers.map((r) => !!(wet[r * COLS + COLS - 1] && tiles[r * COLS + COLS - 1] & E));
  return { wet, watered, done: watered.every(Boolean) };
}

export const PIPES = {
  id: 'pipes', name: 'Pipe Garden', icon: '🌷',
  blurb: 'Turn the pipes on your half to water every flower. Turns are limited!',
  roles: ['Left half', 'Right half'],
  reward: { coins: 120, tokens: 1 },
  create(api) {
    const pz = makePuzzle(api.rng);
    const tiles = pz.start.slice();
    const turns = new Array(COLS * ROWS).fill(0); // turns made per tile (each tile's owner counts it)
    const mine = (x) => (api.role === 0 ? x < COLS / 2 : x >= COLS / 2);
    let left = TIME, ended = false, state = flow(tiles, pz.well, pz.flowers), bloom = 0;
    const used = () => turns.reduce((a, b) => a + b, 0);
    api.hint('Tap a pipe on your half to turn it. Water flows from the well on the left to the flowers on the right.');
    const check = () => {
      const before = state.watered.filter(Boolean).length;
      state = flow(tiles, pz.well, pz.flowers);
      if (state.watered.filter(Boolean).length > before) { api.sfx?.('sparkle'); bloom = 0.6; }
      if (ended) return;
      // ★★★ for a few spare turns, ★★ for any to spare
      if (state.done) { ended = true; const spare = pz.budget - used(); api.win({ stars: spare >= SLACK - 3 ? 3 : spare >= 2 ? 2 : 1 }); }
      else if (used() >= pz.budget && api.host) { ended = true; api.fail('Out of turns!'); }
    };
    return {
      pointer(type, x, y) {
        if (type !== 'down' || ended) return;
        const cx = Math.floor((x - OX) / T), cy = Math.floor((y - OY) / T);
        if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS || !mine(cx) || used() >= pz.budget) return;
        const i = cy * COLS + cx;
        tiles[i] = rot(tiles[i], 1);
        turns[i]++;
        api.send({ t: 'rot', i, m: tiles[i], n: turns[i] });
        api.sfx?.('tick');
        check();
      },
      msg(m) {
        if (m.t !== 'rot' || !Number.isInteger(m.i) || m.i < 0 || m.i >= tiles.length || mine(m.i % COLS)) return;
        if (bits(m.m) !== bits(pz.start[m.i])) return;
        tiles[m.i] = m.m; turns[m.i] = Math.max(turns[m.i], m.n | 0);
        check();
      },
      tick(dt) {
        bloom = Math.max(0, bloom - dt);
        if (!ended) { left -= dt; if (left <= 0 && api.host) { ended = true; api.fail("Time's up!"); } }
        api.hud(`⏱ ${mmss(left)} · turns left <b>${Math.max(0, pz.budget - used())}</b> (★★★ with ${SLACK - 3} to spare) · flowers ${state.watered.filter(Boolean).length} / ${pz.flowers.length}`);
      },
      draw(g) {
        rect(g, 0, 0, 240, 150, '#a7dc7f');
        rect(g, api.role === 0 ? OX : OX + (COLS / 2) * T, OY - 2, (COLS / 2) * T, ROWS * T + 4, api.role === 0 ? '#ffd6e0' : '#d6e4ff');
        // well and flowers
        rect(g, 2, OY + pz.well * T + 3, 16, 14, C.stoneDk); rect(g, 4, OY + pz.well * T + 5, 12, 10, C.water);
        pz.flowers.forEach((r, k) => {
          const y = OY + r * T + 10, ok = state.watered[k];
          rect(g, 224, y - 1, 2, 9, C.grassDk);
          const s = ok ? 1 + bloom * 0.6 : 1;
          for (const [dx, dy] of [[-3, 0], [3, 0], [0, -3], [0, 3]]) circle(g, 225 + dx * s, y - 4 + dy * s, 2.5 * s, ok ? C.pink : '#c9b9a9');
          circle(g, 225, y - 4, 2 * s, ok ? C.gold : '#a89888');
        });
        for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
          const i = y * COLS + x, X = OX + x * T, Y = OY + y * T, m = tiles[i];
          rect(g, X + 1, Y + 1, T - 2, T - 2, (x + y) % 2 ? '#8a6a4a' : '#7d5f42');
          const col = state.wet[i] ? C.water : '#d6d0c4', edge = state.wet[i] ? C.waterDk : '#a39b90';
          const cx = X + T / 2, cy = Y + T / 2;
          rect(g, cx - 3, cy - 3, 6, 6, edge);
          if (m & N) rect(g, cx - 3, Y, 6, T / 2, edge);
          if (m & S) rect(g, cx - 3, cy, 6, T / 2, edge);
          if (m & Wb) rect(g, X, cy - 3, T / 2, 6, edge);
          if (m & E) rect(g, cx, cy - 3, T / 2, 6, edge);
          rect(g, cx - 2, cy - 2, 4, 4, col);
          if (m & N) rect(g, cx - 2, Y, 4, T / 2, col);
          if (m & S) rect(g, cx - 2, cy, 4, T / 2, col);
          if (m & Wb) rect(g, X, cy - 2, T / 2, 4, col);
          if (m & E) rect(g, cx, cy - 2, T / 2, 4, col);
        }
        rect(g, OX + (COLS / 2) * T - 1, OY - 4, 2, ROWS * T + 8, C.ink);
        text(g, api.names[0], OX + 50, 143, C.ink, 7); text(g, api.names[1], OX + 150, 143, C.ink, 7);
      },
    };
  },
};
