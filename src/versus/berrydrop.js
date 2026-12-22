// Berry Drop: take turns dropping berries into a crate, strawberries (pink)
// against blueberries (blue). Four in a row (across, down or diagonal) wins.
// Who goes first swaps every match. Both of you apply each drop, so the boards
// always agree; the host calls the winner.

import { C, rect, circle, text } from '../town/daily/gfx.js';

const COLS = 7, ROWS = 6, CELL = 18, X0 = 120 - (COLS * CELL) / 2, Y0 = 28;

export function fourAt(board, c, r) {
  const who = board[c][r];
  if (who < 0) return false;
  for (const [dc, dr] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
    let n = 1;
    for (const s of [1, -1]) for (let k = 1; k < 4; k++) { const cc = c + dc * k * s, rr = r + dr * k * s; if (cc < 0 || cc >= COLS || rr < 0 || rr >= ROWS || board[cc][rr] !== who) break; n++; }
    if (n >= 4) return true;
  }
  return false;
}

export const BERRY_DROP = {
  id: 'vs_berrydrop', name: 'Berry Drop', icon: '🍓',
  blurb: 'Take turns dropping berries. Four in a row wins!',
  how: 'Tap a column (or ← → and Space) on your turn.',
  create(api) {
    const me = api.role;
    const board = Array.from({ length: COLS }, () => Array(ROWS).fill(-1)); // board[c][r], r 0 = bottom
    let turn = api.match % 2, cursor = 3, falling = null, done = false, moves = 0, lastWin = null;
    const hud = () => api.hud(done ? '' : turn === me ? '<b>Your turn!</b>' : `${api.names[turn]}'s turn…`);
    hud();

    function drop(c, who) {
      if (done || who !== turn) return false;
      const r = board[c].indexOf(-1);
      if (r < 0) return false;
      board[c][r] = who; moves++;
      falling = { c, r, y: Y0 - CELL, who };
      api.sfx('pop');
      if (fourAt(board, c, r)) { done = true; lastWin = who; if (api.host) setTimeout(() => api.over(who), 700); }
      else if (moves >= COLS * ROWS) { done = true; if (api.host) setTimeout(() => api.over(-1), 700); }
      turn = 1 - turn;
      hud();
      return true;
    }
    const mine = (c) => { if (turn === me && drop(c, me)) api.send({ t: 'd', c }); };
    const colAt = (x) => Math.floor((x - X0) / CELL);

    const berry = (g, x, y, who) => {
      if (who === 0) { circle(g, x, y, 7, C.pinkDk); circle(g, x, y, 6, '#ff5a6e'); rect(g, x - 2, y - 2, 1, 1, '#fff6ea'); rect(g, x + 2, y + 1, 1, 1, '#fff6ea'); rect(g, x - 2, y - 7, 5, 2, '#57a254'); }
      else { circle(g, x, y, 7, C.blueDk); circle(g, x, y, 6, '#5a7fe0'); rect(g, x - 1, y - 6, 3, 2, '#3f5fc0'); rect(g, x - 3, y - 2, 2, 1, '#bcd0ff'); }
    };

    return {
      tick(dt) { if (falling) { falling.y += 260 * dt; if (falling.y >= Y0 + (ROWS - 1 - falling.r) * CELL + CELL / 2) falling = null; } },
      msg(m) { if (m.t === 'd' && Number.isInteger(m.c)) drop(m.c, 1 - me); },
      key(k, down) {
        if (!down) return;
        if (k === 'left') cursor = Math.max(0, cursor - 1);
        if (k === 'right') cursor = Math.min(COLS - 1, cursor + 1);
        if (k === 'action' || k === 'down') mine(cursor);
      },
      pointer(type, x, y, counting) {
        const c = colAt(x);
        if (c < 0 || c >= COLS) return;
        cursor = c;
        if (type === 'up' && !counting) mine(c);
      },
      draw(g) {
        rect(g, 0, 0, 240, 150, '#fff2d6');
        // the crate
        rect(g, X0 - 5, Y0 - 3, COLS * CELL + 10, ROWS * CELL + 8, C.woodDk);
        rect(g, X0 - 3, Y0 - 1, COLS * CELL + 6, ROWS * CELL + 4, C.wood);
        for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) {
          const x = X0 + c * CELL + CELL / 2, y = Y0 + (ROWS - 1 - r) * CELL + CELL / 2;
          circle(g, x, y, 7, '#e9d3a8');
          const who = board[c][r];
          if (who >= 0 && !(falling && falling.c === c && falling.r === r)) berry(g, x, y, who);
        }
        if (falling) berry(g, X0 + falling.c * CELL + CELL / 2, falling.y, falling.who);
        // whose turn: a berry hovering over your column
        if (!done && turn === me) { berry(g, X0 + cursor * CELL + CELL / 2, Y0 - 12, me); }
        else if (!done) text(g, `${api.names[turn]} is thinking…`, 120, 12, turn === 0 ? C.pinkDk : C.blueDk, 8);
        if (done) text(g, lastWin == null ? 'A full crate: draw!' : `${api.names[lastWin]} got four!`, 120, 12, lastWin === 0 ? C.pinkDk : lastWin === 1 ? C.blueDk : C.ink, 9);
      },
    };
  },
};
