// Fruit Frenzy: 40 seconds, fruit raining down two orchards side by side, the
// same fruit in both (pink on the left, blue on the right). Catch fruit in your
// basket; golden stars are worth 3; dodge the bees (-2). Highest score wins.
// Each of you runs your own basket; you see your partner's basket and score live.

import { C, rect, circle, text } from '../town/daily/gfx.js';

const TIME = 40, LANE = 120, BASKET = 22, SPEED = 150, FALL = [55, 95];
const KINDS = { apple: 1, cherry: 1, pear: 1, star: 3, bee: -2 };

export const FRUIT_FRENZY = {
  id: 'vs_fruit', name: 'Fruit Frenzy', icon: '🍎',
  blurb: '40 seconds of falling fruit. Catch the most, dodge the bees!',
  how: 'Move your basket with ← → (or A D), or drag along the bottom.',
  create(api) {
    const me = api.role;
    // the same shower for both lanes
    const drops = [];
    for (let t = 0.4; t < TIME - 0.6; t += 0.32 + api.rng() * 0.38) {
      const r = api.rng(), kind = r < 0.14 ? 'bee' : r < 0.2 ? 'star' : ['apple', 'cherry', 'pear'][Math.floor(api.rng() * 3)];
      drops.push({ t, x: 10 + api.rng() * (LANE - 20), v: FALL[0] + api.rng() * (FALL[1] - FALL[0]) * (1 + t / TIME), kind, gone: [false, false] });
    }
    const bx = [LANE / 2, LANE / 2], score = [0, 0], held = { left: false, right: false }, pops = [];
    let t = 0, running = false, target = null, sendT = 0, finished = [null, null], sent = false;
    const hud = () => api.hud(`<span style="color:${C.pinkDk}">${api.names[0]} ${score[0]}</span> – <span style="color:${C.blueDk}">${score[1]} ${api.names[1]}</span> · ${Math.max(0, Math.ceil(TIME - t))}s`);
    hud();
    const yOf = (d) => (t - d.t) * d.v - 8;

    function hostCheck() {
      if (!api.host || finished[0] == null || finished[1] == null) return;
      const [a, b] = finished;
      api.over(a === b ? -1 : a > b ? 0 : 1);
    }

    return {
      begin() { running = true; },
      tick(dt) {
        if (!running) return;
        t += dt;
        // my basket
        const dir = (held.right ? 1 : 0) - (held.left ? 1 : 0);
        if (dir) { bx[me] += dir * SPEED * dt; target = null; }
        else if (target != null) { const d = target - bx[me]; bx[me] += Math.sign(d) * Math.min(Math.abs(d), SPEED * 1.4 * dt); }
        bx[me] = Math.max(BASKET / 2, Math.min(LANE - BASKET / 2, bx[me]));
        // catches in my lane
        if (t < TIME) for (let i = 0; i < drops.length; i++) {
          const d = drops[i];
          if (d.gone[me] || t < d.t) continue;
          const y = yOf(d);
          if (y > 128 && y < 140 && Math.abs(d.x - bx[me]) < BASKET / 2 + 3) {
            d.gone[me] = true;
            score[me] += KINDS[d.kind];
            pops.push({ x: d.x + me * LANE, y: 126, s: KINDS[d.kind], life: 0.8 });
            api.sfx(d.kind === 'bee' ? 'miss' : d.kind === 'star' ? 'coin' : 'pop');
            if (d.kind === 'bee') api.shake();
            api.send({ t: 'c', i, score: score[me] });
            hud();
          }
        }
        sendT -= dt;
        if (sendT <= 0) { sendT = 0.08; api.send({ t: 'b', x: bx[me] }); hud(); }
        if (t >= TIME && !sent) {
          sent = true;
          finished[me] = score[me];
          api.send({ t: 'fin', score: score[me] });
          hostCheck();
        }
      },
      msg(m) {
        const o = 1 - me;
        if (m.t === 'b' && Number.isFinite(m.x)) bx[o] = m.x;
        if (m.t === 'c' && drops[m.i]) { drops[m.i].gone[o] = true; score[o] = m.score | 0; pops.push({ x: drops[m.i].x + o * LANE, y: 126, s: KINDS[drops[m.i].kind], life: 0.8 }); hud(); }
        if (m.t === 'fin') { finished[o] = m.score | 0; score[o] = m.score | 0; hostCheck(); }
      },
      key(k, down) { if (k === 'left' || k === 'right') held[k] = down; },
      pointer(type, x) { if (type !== 'up') target = x - me * LANE; },
      draw(g) {
        for (const lane of [0, 1]) {
          const x0 = lane * LANE;
          rect(g, x0, 0, LANE, 150, lane === 0 ? '#ffe8ee' : '#e6efff');
          rect(g, x0, 0, LANE, 10, '#62b45a'); for (let x = x0 + 4; x < x0 + LANE; x += 14) circle(g, x, 9, 6, '#57a254');
          rect(g, x0, 140, LANE, 10, C.grass);
          text(g, api.names[lane] + (lane === me ? ' (you)' : ''), x0 + LANE / 2, 18, lane === 0 ? C.pinkDk : C.blueDk, 7);
        }
        rect(g, LANE - 1, 0, 2, 150, C.ink);
        for (const d of drops) for (const lane of [0, 1]) {
          if (d.gone[lane] || t < d.t) continue;
          const y = yOf(d), x = d.x + lane * LANE;
          if (y > 150) continue;
          if (d.kind === 'apple') { circle(g, x, y, 4, '#ff5a6e'); rect(g, x, y - 6, 1, 2, '#8a5432'); }
          else if (d.kind === 'cherry') { circle(g, x - 2, y + 1, 3, '#c0304a'); circle(g, x + 2, y + 1, 3, '#c0304a'); rect(g, x, y - 5, 1, 4, '#57a254'); }
          else if (d.kind === 'pear') { circle(g, x, y + 1, 4, '#c8d860'); circle(g, x, y - 2, 2.5, '#c8d860'); }
          else if (d.kind === 'star') { circle(g, x, y, 4.5, '#ffd27f'); rect(g, x - 1, y - 6, 2, 12, '#ffd27f'); rect(g, x - 6, y - 1, 12, 2, '#ffd27f'); rect(g, x - 1, y - 1, 1, 1, '#fff6ea'); }
          else { circle(g, x, y, 4, '#ffd23f'); rect(g, x - 4, y - 1, 8, 1, C.ink); rect(g, x - 4, y + 2, 8, 1, C.ink); circle(g, x - 3, y - 4, 2, 'rgba(255,255,255,.8)'); circle(g, x + 3, y - 4, 2, 'rgba(255,255,255,.8)'); }
        }
        for (const lane of [0, 1]) {
          const x = bx[lane] + lane * LANE, col = lane === 0 ? [C.pink, C.pinkDk] : [C.blue, C.blueDk];
          rect(g, x - BASKET / 2, 132, BASKET, 8, col[1]); rect(g, x - BASKET / 2 + 1, 133, BASKET - 2, 6, col[0]);
          for (let k = -BASKET / 2 + 3; k < BASKET / 2; k += 4) rect(g, x + k, 133, 1, 6, col[1]);
        }
        for (const p of pops) { p.life -= 1 / 60; p.y -= 0.4; text(g, p.s > 0 ? `+${p.s}` : String(p.s), p.x, p.y, p.s > 0 ? '#3f7f47' : '#c0304a', 8); }
        for (let i = pops.length - 1; i >= 0; i--) if (pops[i].life <= 0) pops.splice(i, 1);
        if (t >= TIME) { rect(g, 60, 60, 120, 30, 'rgba(255,246,234,.92)'); text(g, finished[1 - me] == null ? "Time! Adding up…" : 'Time!', 120, 75, C.ink, 10); }
      },
    };
  },
};
