// Two Keys: a maze for two. Stepping on a plate opens the gates of its colour,
// but only while someone stands on it, so you take turns holding doors open
// for each other. Pink tiles are only for player 1, blue tiles only for
// player 2. Both of you have to reach a ★ before the time runs out.
//
// Map letters: # wall, . floor, @ / & starts, e exit, r g y p plates,
// R G Y P gates, 1 pink-only floor, 2 blue-only floor.

import { C, rect, text, token, mmss } from './gfx.js';

export const LEVELS = [
  [
    '################',
    '#@..#......#..e#',
    '#...R..y...G1..#',
    '#...#......#...#',
    '#####......#####',
    '#...#......#...#',
    '#.r.Y..p...P2..#',
    '#&..#......#.ge#',
    '#...#......#...#',
    '################',
  ],
  [
    '################',
    '#@..1111#..p..e#',
    '#.#####1#.####.#',
    '#.#r..#1G....#.#',
    '#.#...R......#.#',
    '#.##Y######.##.#',
    '#..........#y..#',
    '#.####.###.#####',
    '#&.g.2222..P..e#',
    '################',
  ],
  [
    '################',
    '#@.y#.....#r..e#',
    '#...G..1..R....#',
    '###.#.#####.####',
    '#...#.#..p#....#',
    '#.g.Y.P...#.##.#',
    '#####.#...#.y#.#',
    '#&....2..##..#e#',
    '#.....#....G.#.#',
    '################',
  ],
  [
    '################',
    '#@..#....g#...e#',
    '#...R.....Y..p.#',
    '#...#.....#....#',
    '#####.....######',
    '#...#.....#....#',
    '#.r.G..y..P..e.#',
    '#&..#.....#....#',
    '#...#..1..#....#',
    '################',
  ],
];
/** Today's maze: one of the levels, sometimes mirrored, so it changes day to day. */
export const mazeFor = (seed) => {
  const k = seed % (LEVELS.length * 2), map = LEVELS[k % LEVELS.length];
  return k < LEVELS.length ? map : map.map((row) => [...row].reverse().join(''));
};
/** Stars for a win: how close your steps together came to the fewest possible. */
export const starsFor = (steps, par) => (steps <= par + 8 ? 3 : steps <= par * 1.7 ? 2 : 1);
export const TILE = 15;
const TIME = 240; // seconds

export const startOf = (map, ch) => { for (let y = 0; y < map.length; y++) { const x = map[y].indexOf(ch); if (x >= 0) return [x, y]; } return null; };

/** Can player p (0 pink, 1 blue) step onto (x, y) while the other player is at o? */
export function canEnter(map, p, x, y, o) {
  const t = map[y]?.[x];
  if (!t || t === '#') return false;
  if (o[0] === x && o[1] === y) return false;
  if (t === '1' && p !== 0) return false;
  if (t === '2' && p !== 1) return false;
  if (t >= 'A' && t <= 'Z') return map[o[1]][o[0]] === t.toLowerCase(); // a gate: open while the other holds its plate
  return true;
}
export const gateOpen = (map, ch, a, b) => [a, b].some(([x, y]) => map[y][x] === ch.toLowerCase());
export const solved = (map, a, b) => map[a[1]][a[0]] === 'e' && map[b[1]][b[0]] === 'e';

/** Fewest total steps for both to reach the stars (for tests and the "par"). */
export function solve(map) {
  const a0 = startOf(map, '@'), b0 = startOf(map, '&');
  const key = (a, b) => `${a}|${b}`;
  const seen = new Map([[key(a0, b0), 0]]);
  let q = [[a0, b0]];
  for (let d = 0; q.length; d++) {
    const next = [];
    for (const [a, b] of q) {
      if (solved(map, a, b)) return d;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const na = [a[0] + dx, a[1] + dy], nb = [b[0] + dx, b[1] + dy];
        if (canEnter(map, 0, ...na, b) && !seen.has(key(na, b))) { seen.set(key(na, b), d + 1); next.push([na, b]); }
        if (canEnter(map, 1, ...nb, a) && !seen.has(key(a, nb))) { seen.set(key(a, nb), d + 1); next.push([a, nb]); }
      }
    }
    q = next;
  }
  return -1;
}

const PLATE = { r: '#ff6f7f', g: '#7cc461', y: '#ffd27f', p: '#b9a8e6' };

export const TWO_KEYS = {
  id: 'twokeys', name: 'Two Keys', icon: '🗝️',
  blurb: 'Hold doors open for each other to cross the garden maze.',
  roles: ['Pink (can walk on pink)', 'Blue (can walk on blue)'],
  reward: { coins: 120, tokens: 1 },
  create(api) {
    const map = mazeFor(api.seed), par = solve(map);
    const pos = [startOf(map, '@'), startOf(map, '&')];
    const me = api.role, other = 1 - me;
    let steps = 0, partnerSteps = 0, left = TIME, won = false, moveCd = 0;
    const plates = () => pos.map(([x, y]) => (PLATE[map[y][x]] ? map[y][x] : '')).join();
    let lastPlates = plates();
    const plateSound = () => { const now = plates(); if (now !== lastPlates && /[rgyp]/.test(now.replace(lastPlates, ''))) api.sfx?.('pop'); lastPlates = now; };
    const held = new Set();
    api.hint('Walk with the arrow keys (or tap next to you). Stand on a plate to open its gates for your partner.');
    const step = (dx, dy) => {
      if (won) return;
      const n = [pos[me][0] + dx, pos[me][1] + dy];
      if (!canEnter(map, me, n[0], n[1], pos[other])) return;
      pos[me] = n;
      steps++;
      api.send({ t: 'pos', p: n, steps });
      plateSound();
    };
    const dirs = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    return {
      key(k, down) { if (!dirs[k]) return; if (down) { if (!held.has(k)) { held.add(k); step(...dirs[k]); moveCd = 0.22; } } else held.delete(k); },
      pointer(type, x, y) {
        if (type !== 'down') return;
        const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE), [mx, my] = pos[me];
        const dx = Math.sign(tx - mx), dy = Math.sign(ty - my);
        if (Math.abs(tx - mx) >= Math.abs(ty - my)) step(dx, 0); else step(0, dy);
      },
      msg(m) {
        if (m.t === 'pos' && Array.isArray(m.p) && map[m.p[1]]?.[m.p[0]]) { pos[other] = [m.p[0] | 0, m.p[1] | 0]; partnerSteps = Math.max(partnerSteps, m.steps | 0); plateSound(); }
      },
      tick(dt) {
        if (won) return;
        left -= dt;
        // keep walking while a key is held
        if (held.size) { moveCd -= dt; if (moveCd <= 0) { moveCd = 0.14; const k = [...held].pop(); step(...dirs[k]); } }
        if (solved(map, pos[0], pos[1])) { won = true; api.win({ stars: starsFor(steps + partnerSteps, par) }); }
        else if (left <= 0 && api.host) api.fail("Time's up!");
        api.hud(`⏱ ${mmss(left)} · steps together <b>${steps + partnerSteps}</b> · ★★★ in ${par + 8} or fewer`);
      },
      draw(g) {
        rect(g, 0, 0, 240, 150, C.grassDk);
        for (let y = 0; y < map.length; y++) for (let x = 0; x < map[y].length; x++) {
          const t = map[y][x], X = x * TILE, Y = y * TILE;
          if (t === '#') { rect(g, X, Y, TILE, TILE, '#4f8f45'); rect(g, X + 1, Y + 1, TILE - 2, TILE - 3, '#57a254'); rect(g, X + 3, Y + 3, 4, 3, '#7cc461'); continue; }
          rect(g, X, Y, TILE, TILE, (x + y) % 2 ? '#e9dcc6' : '#e2d3ba');
          if (t === '1') { rect(g, X + 1, Y + 1, TILE - 2, TILE - 2, '#ffc2d1'); rect(g, X + 5, Y + 5, 5, 5, '#ff8fab'); }
          if (t === '2') { rect(g, X + 1, Y + 1, TILE - 2, TILE - 2, '#c6dbff'); rect(g, X + 5, Y + 5, 5, 5, '#8fb8ff'); }
          if (PLATE[t]) { rect(g, X + 2, Y + 3, TILE - 4, TILE - 5, C.stoneDk); rect(g, X + 3, Y + 3, TILE - 6, TILE - 7, PLATE[t]); }
          if (PLATE[t.toLowerCase()] && t >= 'A' && t <= 'Z') {
            const open = gateOpen(map, t, pos[0], pos[1]);
            if (open) { rect(g, X, Y + TILE - 3, TILE, 3, PLATE[t.toLowerCase()]); }
            else { rect(g, X, Y, TILE, TILE, C.woodDk); for (let k = 1; k < TILE; k += 4) rect(g, X + k, Y + 1, 2, TILE - 2, PLATE[t.toLowerCase()]); }
          }
          if (t === 'e') text(g, '★', X + TILE / 2, Y + TILE / 2 + 1, '#e0a020', 12);
        }
        token(g, pos[0][0] * TILE + 7.5, pos[0][1] * TILE + 7, C.pink, C.pinkDk);
        token(g, pos[1][0] * TILE + 7.5, pos[1][1] * TILE + 7, C.blue, C.blueDk);
        // a ring around you
        g.strokeStyle = C.ink; g.lineWidth = 1; g.beginPath(); g.arc(pos[me][0] * TILE + 7.5, pos[me][1] * TILE + 7, 7.5, 0, Math.PI * 2); g.stroke();
      },
    };
  },
};
