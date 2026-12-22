// Quick Paws: a reaction duel at the pond. Watch the bobber; when a fish bites
// ("!"), tap (or press Space) faster than your partner. Tap too early and you
// lose the round. Sometimes the bobber just wobbles to fool you. First to 3.
// Each of you times your own reaction on your own screen, so lag doesn't matter;
// the host compares the times.

import { C, rect, circle, text } from '../town/daily/gfx.js';

const TO_WIN = 3, MAX_MS = 2500, FOUL = 9999;

export const QUICK_PAWS = {
  id: 'vs_quickpaws', name: 'Quick Paws', icon: '⚡',
  blurb: 'A fish bites… who taps first? Too early and you lose the round.',
  how: 'Wait for the "!" then tap or press Space. Wobbles are tricks!',
  create(api) {
    const delays = Array.from({ length: 20 }, () => 1.6 + api.rng() * 2.8);
    const feints = Array.from({ length: 20 }, () => (api.rng() < 0.45 ? 0.5 + api.rng() * 0.9 : -1));
    let k = 0, t = 0, mine = null, theirs = null, result = null, resultT = 0, points = [0, 0], started = false;
    const res = [null, null]; // host: both times this round
    const me = api.role;
    const hud = () => api.hud(`<span style="color:${C.pinkDk}">${api.names[0]} ${points[0]}</span> – <span style="color:${C.blueDk}">${points[1]} ${api.names[1]}</span> · first to ${TO_WIN}`);
    hud();
    const nextRound = () => { k++; t = 0; mine = null; theirs = null; result = null; res[0] = res[1] = null; };

    function tap() {
      if (!started || result || mine != null) return;
      const signal = delays[k];
      mine = t < signal ? FOUL : Math.round((t - signal) * 1000);
      api.sfx(mine === FOUL ? 'miss' : 'pop');
      api.send({ t: 'r', k, ms: mine });
      if (api.host) got(0, mine);
    }
    function got(role, ms) {
      res[role] = ms;
      if (res[0] == null || res[1] == null) return;
      const [a, b] = res;
      const w = a === b ? -1 : a < b ? 0 : 1;
      const msg = { t: 'pt', k, w: (a === FOUL && b === FOUL) ? -1 : w, ms: [a, b] };
      api.send(msg);
      point(msg);
    }
    function point(m) {
      if (m.k !== k || result) return;
      result = m; resultT = 0;
      if (m.w >= 0) points[m.w]++;
      hud();
      api.sfx(m.w === me ? 'coin' : m.w < 0 ? 'boop' : 'miss');
      if (api.host && points.some((p) => p >= TO_WIN)) setTimeout(() => api.over(points[0] >= TO_WIN ? 0 : 1), 1200);
    }

    return {
      begin() { started = true; },
      tick(dt) {
        t += dt;
        if (!result && mine == null && t > delays[k] + MAX_MS / 1000) { mine = MAX_MS; api.send({ t: 'r', k, ms: mine }); if (api.host) got(0, mine); }
        if (result) { resultT += dt; if (resultT > 1.8 && points.every((p) => p < TO_WIN)) nextRound(); }
      },
      msg(m) {
        if (m.t === 'r' && m.k === k) { theirs = m.ms; if (api.host) got(1, m.ms); }
        if (m.t === 'pt') point(m);
      },
      key(key, down) { if (down && key === 'action') tap(); },
      pointer(type, x, y, counting) { if (type === 'down' && !counting) tap(); },
      draw(g) {
        // the pond at dusk
        rect(g, 0, 0, 240, 150, '#7fc4e8');
        rect(g, 0, 0, 240, 40, '#bfe3f2');
        for (let i = 0; i < 14; i++) rect(g, (i * 37 + 11) % 240, 52 + ((i * 23) % 86), 6 + (i % 3) * 2, 1, '#a9dcf2');
        rect(g, 0, 120, 240, 30, C.grass); rect(g, 0, 120, 240, 2, C.grassDk);
        const signal = delays[k], bite = started && t >= signal && !result;
        const feint = feints[k] > 0 && t > signal - feints[k] && t < signal - feints[k] + 0.25 && !result;
        // the bobber
        const bx = 120, by = 78 + (bite ? 5 : feint ? Math.sin(t * 50) * 2 : Math.sin(t * 3) * 1);
        if (bite) for (let r = 6; r < 16; r += 4) { g.strokeStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(bx, 82, r, r / 3, 0, 0, Math.PI * 2); g.stroke(); }
        circle(g, bx, by, 5, '#fff6ea'); g.fillStyle = '#ff6f7f'; g.beginPath(); g.arc(bx, by, 5, Math.PI, 0); g.fill();
        rect(g, bx, by - 14, 1, 9, C.ink);
        // two fishers on the bank
        circle(g, 60, 132, 8, C.pink); circle(g, 180, 132, 8, C.blue);
        text(g, api.names[0], 60, 145, C.pinkDk, 7); text(g, api.names[1], 180, 145, C.blueDk, 7);
        if (!started) return;
        if (bite) text(g, '!', 120, 50, '#e0457b', 30);
        else if (!result) text(g, mine === FOUL ? 'Too early!' : mine != null ? 'Waiting…' : 'Wait for it…', 120, 22, C.ink, 9);
        if (mine != null && mine !== FOUL && !result) text(g, `${mine} ms`, me === 0 ? 60 : 180, 112, C.ink, 8);
        if (result) {
          const [a, b] = result.ms, f = (v) => (v === FOUL ? 'too early' : v >= MAX_MS ? 'asleep' : `${v} ms`);
          text(g, f(a), 60, 112, C.pinkDk, 8); text(g, f(b), 180, 112, C.blueDk, 8);
          text(g, result.w < 0 ? 'No point!' : `${api.names[result.w]} gets it!`, 120, 22, result.w === 0 ? C.pinkDk : result.w === 1 ? C.blueDk : C.ink, 11);
        }
        void theirs;
      },
    };
  },
};
