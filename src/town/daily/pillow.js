// Pillow Carry: Bramble needs a giant pillow carried down the street. You each
// hold one end. Don't pull too far apart, don't squish it, and don't let the
// pillow touch puddles, crates, rolling balls or the duck. Three drops and it's
// ruined. Reach the porch on the right before time runs out.
//
// Each of you moves your own end; the host (player 1) judges drops so you both
// always agree on what happened.

import { C, rect, circle, text, hearts, mmss } from './gfx.js';

export const LEN = 560, TOP = 22, BOT = 140;
const SPEED = 46, MIN = 12, MAX = 34, TIME = 120;
const CHECKPOINTS = [30, 170, 395];
const GOAL = 520;

// Things to avoid: [x, y, w, h]
export const CRATES = [[90, 22, 18, 44], [90, 100, 18, 40], [150, 60, 16, 30], [250, 22, 16, 56], [250, 108, 16, 32], [330, 74, 40, 14], [430, 22, 14, 40], [430, 92, 14, 48], [482, 60, 14, 30]];
export const PUDDLES = [[175, 112, 18, 9], [300, 38, 22, 9], [400, 120, 20, 9]];
/** Moving things, as a function of time t (seconds). */
export const movers = (t) => [
  { x: 210, y: 81 + Math.sin(t * 1.4) * 52, r: 6, kind: 'ball' },
  { x: 355 + Math.sin(t * 0.9) * 24, y: 44 + Math.abs(Math.sin(t * 0.7)) * 70, r: 6, kind: 'duck' },
  { x: 506, y: 81 + Math.sin(t * 2.0 + 1) * 48, r: 6, kind: 'ball' },
];

/** Today's street: the usual one, or flipped top to bottom, with the balls and the duck on their own beat. */
export function courseFor(seed) {
  const flip = (seed >>> 3) & 1, phase = ((seed >>> 5) % 628) / 100, pace = 0.85 + ((seed >>> 11) % 30) / 100;
  const fy = (y, h = 0) => (flip ? TOP + BOT - y - h : y);
  return {
    crates: CRATES.map(([x, y, w, h]) => [x, fy(y, h), w, h]),
    puddles: PUDDLES.map(([x, y, w, h]) => [x, fy(y, h), w, h]),
    movers: (t) => movers(t * pace + phase).map((o) => ({ ...o, y: fy(o.y) })),
  };
}
const DEFAULT = { crates: CRATES, puddles: PUDDLES, movers };

const segRect = (a, b, [x, y, w, h], pad = 0) => {
  // does the segment a-b (with thickness pad) touch the box?
  for (let k = 0; k <= 12; k++) {
    const px = a[0] + ((b[0] - a[0]) * k) / 12, py = a[1] + ((b[1] - a[1]) * k) / 12;
    if (px > x - pad && px < x + w + pad && py > y - pad && py < y + h + pad) return true;
  }
  return false;
};
const segCircle = (a, b, c, r) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((c[0] - a[0]) * dx + (c[1] - a[1]) * dy) / L));
  return Math.hypot(a[0] + t * dx - c[0], a[1] + t * dy - c[1]) < r;
};

/** Why the pillow drops (or null). */
export function dropReason(a, b, t, course = DEFAULT) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (d > MAX) return 'Pulled too far apart!';
  if (d < MIN) return 'Squished the pillow!';
  if (course.crates.some((c) => segRect(a, b, c, 3))) return 'Bumped a crate!';
  if (course.puddles.some((p) => segRect(a, b, p, 2))) return 'Splash! Into a puddle!';
  const m = course.movers(t).find((o) => segCircle(a, b, [o.x, o.y], o.r + 3));
  if (m) return m.kind === 'duck' ? 'The duck pecked it!' : 'A ball knocked it!';
  return null;
}

export const PILLOW = {
  id: 'pillow', name: 'Pillow Carry', icon: '🛏️',
  blurb: 'Carry a giant pillow down the street together without dropping it.',
  roles: ['Front end (pink)', 'Back end (blue)'],
  reward: { coins: 100, tokens: 1 },
  create(api) {
    const me = api.role, other = 1 - me, course = courseFor(api.seed);
    let cp = 0, lives = 3, left = TIME, ends, flash = 0, flashText = '', sendCd = 0, ended = false, t0 = api.clock();
    const place = (x) => { ends = [[x + 22, 81], [x, 81]]; };
    place(CHECKPOINTS[0]);
    const target = { x: null, y: null };
    const keys = new Set();
    api.hint('Move your end with the arrow keys, or hold on the street where you want to go. Keep the pillow off everything!');
    const now = () => api.clock() - t0;
    const blocked = (x, y) => x < 4 || x > LEN - 4 || y < TOP || y > BOT || course.crates.some(([cx, cy, w, h]) => x > cx - 2 && x < cx + w + 2 && y > cy - 2 && y < cy + h + 2);
    const drop = (why, newCp) => {
      lives--; cp = newCp; place(CHECKPOINTS[cp]); flash = 1.6; flashText = why;
      api.sfx?.('thump'); api.shake?.();
      if (lives <= 0 && api.host) { ended = true; api.fail('The pillow is ruined!'); }
    };
    return {
      key(k, down) { if (['up', 'down', 'left', 'right'].includes(k)) (down ? keys.add(k) : keys.delete(k)); },
      pointer(type, x, y) {
        if (type === 'up') { target.x = null; return; }
        const camX = Math.max(0, Math.min(LEN - 240, (ends[0][0] + ends[1][0]) / 2 - 120));
        target.x = x + camX; target.y = y;
      },
      msg(m) {
        if (m.t === 'end' && Array.isArray(m.p) && flash <= 0) ends[other] = [+m.p[0] || 0, +m.p[1] || 0];
        if (m.t === 'end' && !api.host && Number.isFinite(m.at)) t0 = api.clock() - m.at; // keep the balls and the duck in step with the host
        if (m.t === 'drop' && !api.host) drop(String(m.why).slice(0, 40), m.cp | 0);
      },
      tick(dt) {
        if (ended) return;
        left -= dt;
        if (left <= 0 && api.host) { ended = true; return api.fail("Time's up!"); }
        if (flash > 0) { flash -= dt; return; }
        let vx = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0), vy = (keys.has('down') ? 1 : 0) - (keys.has('up') ? 1 : 0);
        if (target.x !== null) { const dx = target.x - ends[me][0], dy = target.y - ends[me][1], d = Math.hypot(dx, dy); if (d > 2) { vx = dx / d; vy = dy / d; } }
        const len = Math.hypot(vx, vy) || 1;
        const nx = ends[me][0] + (vx / len) * SPEED * dt, ny = ends[me][1] + (vy / len) * SPEED * dt;
        if (!blocked(nx, ends[me][1])) ends[me][0] = nx;
        if (!blocked(ends[me][0], ny)) ends[me][1] = ny;
        sendCd -= dt;
        if (sendCd <= 0) { sendCd = 0.066; api.send({ t: 'end', p: [Math.round(ends[me][0] * 10) / 10, Math.round(ends[me][1] * 10) / 10], ...(api.host ? { at: now() } : {}) }); }
        const mid = (ends[0][0] + ends[1][0]) / 2;
        while (cp + 1 < CHECKPOINTS.length && mid > CHECKPOINTS[cp + 1] + 20) { cp++; api.sfx?.('ding'); }
        if (api.host) {
          const why = dropReason(ends[0], ends[1], now(), course);
          if (why) { api.send({ t: 'drop', why, cp }); drop(why, cp); }
          else if (ends[0][0] > GOAL && ends[1][0] > GOAL) { ended = true; api.win({ stars: lives }); }
        }
        api.hud(`⏱ ${mmss(left)} · ${hearts(lives)} · ${Math.round(Math.min(100, (mid / GOAL) * 100))}% of the way`);
      },
      draw(g) {
        const camX = Math.max(0, Math.min(LEN - 240, (ends[0][0] + ends[1][0]) / 2 - 120));
        g.save(); g.translate(-Math.round(camX), 0);
        rect(g, 0, 0, LEN, 150, C.grass);
        rect(g, 0, TOP - 4, LEN, BOT - TOP + 8, '#e9dcc6');
        for (let x = 0; x < LEN; x += 12) for (let y = TOP; y < BOT; y += 8) rect(g, x + ((y / 8) % 2) * 6, y, 1, 8, '#d9c9ae');
        rect(g, GOAL, TOP - 4, LEN - GOAL, BOT - TOP + 8, '#ffd6df'); text(g, 'Porch ♥', GOAL + 20, 14, C.pinkDk, 8);
        CHECKPOINTS.slice(1).forEach((x) => { rect(g, x + 20, TOP - 6, 1, BOT - TOP + 12, '#c9b9a9'); text(g, '⚑', x + 20, 14, C.ink, 8); });
        for (const [x, y, w, h] of course.puddles) { g.fillStyle = C.water; g.beginPath(); g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2); g.fill(); }
        for (const [x, y, w, h] of course.crates) { rect(g, x, y, w, h, C.woodDk); rect(g, x + 1, y + 1, w - 2, h - 2, C.wood); for (let k = 4; k < h; k += 6) rect(g, x + 1, y + k, w - 2, 1, C.woodDk); }
        for (const o of course.movers(now())) {
          if (o.kind === 'duck') { circle(g, o.x, o.y, 6, '#fff6ea'); circle(g, o.x + 4, o.y - 4, 3.5, '#fff6ea'); rect(g, o.x + 7, o.y - 4, 3, 2, '#ff9f45'); rect(g, o.x + 4, o.y - 5, 1, 1, C.ink); }
          else { circle(g, o.x, o.y, 6, C.red); rect(g, o.x - 6, o.y - 1, 12, 2, C.cream); }
        }
        // the pillow
        const [a, b] = ends;
        const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const strain = d > MAX - 5 || d < MIN + 4;
        g.strokeStyle = strain ? '#ffb0c0' : '#fff6ea'; g.lineWidth = 10; g.lineCap = 'round';
        g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
        g.strokeStyle = strain ? C.pinkDk : '#e8d6cf'; g.lineWidth = 2; g.stroke();
        circle(g, a[0], a[1], 4, C.pink); circle(g, b[0], b[1], 4, C.blue);
        g.restore();
        if (flash > 0) { rect(g, 40, 60, 160, 26, C.cream); text(g, flashText, 120, 73, C.pinkDk, 10); }
      },
    };
  },
};
