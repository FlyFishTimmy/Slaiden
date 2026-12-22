// Paddle Pals: bat a ball of yarn back and forth. The host runs the ball and
// sends it to the partner; each of you moves your own paddle (arrows/W-S, or
// drag on the court). The ball speeds up with every hit. First to 5.

import { C, rect, circle, text } from '../town/daily/gfx.js';

const W = 240, H = 150, PH = 26, PX = [10, 230], R = 3, TO_WIN = 5, SPEED = 120, MAX = 270, PADDLE_SPEED = 140;

export const PADDLE = {
  id: 'vs_paddle', name: 'Paddle Pals', icon: '🏓',
  blurb: 'Bat a ball of yarn back and forth. It gets faster every hit!',
  how: 'Move with ↑ ↓ (or W S), or drag up and down on the court.',
  create(api) {
    const me = api.role;
    const py = [H / 2, H / 2], target = [null, null], held = { up: false, down: false };
    const ball = { x: W / 2, y: H / 2, vx: 0, vy: 0 };
    let score = [0, 0], serveIn = 1, serveTo = api.match % 2 ? 1 : 0, sendT = 0, done = false;
    const hud = () => api.hud(`<span style="color:${C.pinkDk}">${api.names[0]} ${score[0]}</span> – <span style="color:${C.blueDk}">${score[1]} ${api.names[1]}</span> · first to ${TO_WIN}`);
    hud();

    function serve() {
      ball.x = W / 2; ball.y = H / 2;
      const dir = serveTo === 0 ? -1 : 1, ang = (api.rng() - 0.5) * 0.9;
      ball.vx = Math.cos(ang) * SPEED * dir; ball.vy = Math.sin(ang) * SPEED;
    }
    function hostStep(dt) {
      if (serveIn > 0) { serveIn -= dt; ball.x = W / 2; ball.y = H / 2; if (serveIn <= 0) serve(); return; }
      ball.x += ball.vx * dt; ball.y += ball.vy * dt;
      if (ball.y < R + 4) { ball.y = R + 4; ball.vy = Math.abs(ball.vy); }
      if (ball.y > H - R - 4) { ball.y = H - R - 4; ball.vy = -Math.abs(ball.vy); }
      for (const p of [0, 1]) {
        const side = p === 0 ? -1 : 1, px = PX[p];
        const moving = side < 0 ? ball.vx < 0 : ball.vx > 0;
        if (moving && Math.abs(ball.x - px) < R + 2 && Math.abs(ball.y - py[p]) < PH / 2 + R) {
          const off = (ball.y - py[p]) / (PH / 2), sp = Math.min(MAX, Math.hypot(ball.vx, ball.vy) * 1.07);
          const ang = off * 0.9;
          ball.vx = -side * Math.cos(ang) * sp; ball.vy = Math.sin(ang) * sp;
          ball.x = px - side * (R + 2);
          api.send({ t: 'hit' }); api.sfx('pop');
        }
      }
      if (ball.x < -6 || ball.x > W + 6) {
        const scorer = ball.x < 0 ? 1 : 0;
        score[scorer]++; serveTo = 1 - scorer; serveIn = 1;
        api.send({ t: 'pt', score }); api.sfx(scorer === me ? 'coin' : 'miss'); api.shake(); hud();
        if (score[scorer] >= TO_WIN && !done) { done = true; api.over(scorer); }
      }
    }
    function movePaddle(dt) {
      const dir = (held.down ? 1 : 0) - (held.up ? 1 : 0);
      if (dir) { py[me] += dir * PADDLE_SPEED * dt; target[me] = null; }
      else if (target[me] != null) { const d = target[me] - py[me]; py[me] += Math.sign(d) * Math.min(Math.abs(d), PADDLE_SPEED * 1.6 * dt); }
      py[me] = Math.max(PH / 2 + 4, Math.min(H - PH / 2 - 4, py[me]));
    }

    return {
      tick(dt) {
        movePaddle(dt);
        sendT -= dt;
        if (api.host) {
          hostStep(dt);
          if (sendT <= 0) { sendT = 0.05; api.send({ t: 's', x: ball.x, y: ball.y, vx: ball.vx, vy: ball.vy, p: py[0], serve: serveIn > 0 }); }
        } else {
          // between updates, keep the ball moving where it was going
          ball.x += ball.vx * dt; ball.y += ball.vy * dt;
          if (ball.y < R + 4 || ball.y > H - R - 4) ball.vy = -ball.vy;
          if (sendT <= 0) { sendT = 0.05; api.send({ t: 'p', y: py[1] }); }
        }
      },
      msg(m) {
        if (m.t === 'p' && api.host && Number.isFinite(m.y)) py[1] = m.y;
        if (m.t === 's' && !api.host) { Object.assign(ball, { x: m.x, y: m.y, vx: m.serve ? 0 : m.vx, vy: m.serve ? 0 : m.vy }); py[0] = m.p; }
        if (m.t === 'pt' && !api.host) { score = m.score; hud(); api.sfx('ding'); api.shake(); }
        if (m.t === 'hit' && !api.host) api.sfx('pop');
      },
      key(k, down) { if (k === 'up' || k === 'down') held[k] = down; },
      pointer(type, x, y) { if (type !== 'up') target[me] = y; },
      draw(g) {
        rect(g, 0, 0, W, H, '#9fd88a');
        for (let y = 0; y < H; y += 10) rect(g, 0, y, W, 5, '#97d182');
        rect(g, 0, 0, W, 4, C.cream); rect(g, 0, H - 4, W, 4, C.cream);
        for (let y = 6; y < H - 6; y += 8) rect(g, W / 2 - 1, y, 2, 4, C.cream);
        for (const p of [0, 1]) {
          const col = p === 0 ? [C.pink, C.pinkDk] : [C.blue, C.blueDk];
          rect(g, PX[p] - 3, py[p] - PH / 2 - 1, 6, PH + 2, col[1]);
          rect(g, PX[p] - 2, py[p] - PH / 2, 4, PH, col[0]);
          if (p === me) rect(g, PX[p] - 1, py[p] - 2, 2, 4, C.cream);
        }
        // the yarn ball
        circle(g, ball.x, ball.y + 1, R + 1, 'rgba(58,42,92,.25)');
        circle(g, ball.x, ball.y, R, '#ff9fb8');
        rect(g, ball.x - 2, ball.y - 1, 4, 1, '#e0708f'); rect(g, ball.x - 1, ball.y + 1, 3, 1, '#e0708f');
        text(g, String(score[0]), W / 2 - 20, 14, C.pinkDk, 12); text(g, String(score[1]), W / 2 + 20, 14, C.blueDk, 12);
      },
    };
  },
};
