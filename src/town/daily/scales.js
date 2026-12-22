// Seesaw Scales: each of you has secret stones and four hooks on your side of
// a beam. A stone pulls by (weight × distance from the middle). Hang ALL your
// stones so both sides pull exactly the same, then both press Ready. You can
// only see your own stones, so talk it through! 3 rounds, 3 hearts.

import { C, rect, circle, text, hearts } from './gfx.js';

const ROUNDS = [3, 3, 4]; // stones each
const PIVOT = { x: 120, y: 62 }, ARM = 24;

/** Every total pull you can make by hanging all `stones` on hooks 1-4. */
export function pulls(stones) {
  const out = new Set();
  const go = (i, used, sum) => {
    if (i === stones.length) { out.add(sum); return; }
    for (let d = 1; d <= 4; d++) if (!(used & (1 << d))) go(i + 1, used | (1 << d), sum + stones[i] * d);
  };
  go(0, 0, 0);
  return out;
}

/** Hands for each round: only one or two totals both sides can make. */
export function makeRounds(rng) {
  return ROUNDS.map((k) => {
    for (;;) {
      const hand = () => Array.from({ length: k }, () => 1 + Math.floor(rng() * 9));
      const L = hand(), R = hand();
      const a = pulls(L), b = pulls(R), both = [...a].filter((v) => b.has(v));
      if (both.length >= 1 && both.length <= 2 && L.join() !== R.join()) return [L, R];
    }
  });
}

export const SCALES = {
  id: 'scales', name: 'Seesaw Scales', icon: '⚖️',
  blurb: 'Balance the beam with stones only you can see. Talk numbers!',
  roles: ['Left side', 'Right side'],
  reward: { coins: 100, tokens: 1 },
  create(api) {
    const rounds = makeRounds(api.rng);
    const me = api.role, other = 1 - me;
    let round = 0, lives = 3, pegs, ready, picked = -1, reveal = 0, tilt = 0, result = null, readyBtn;
    const reset = () => { pegs = [[-1, -1, -1, -1], [-1, -1, -1, -1]]; ready = [false, false]; picked = -1; };
    reset();
    const hand = (p) => rounds[round][p];
    const pull = (p) => pegs[p].reduce((s, st, d) => s + (st >= 0 ? hand(p)[st] * (d + 1) : 0), 0);
    const allHung = (p) => hand(p).every((_, i) => pegs[p].includes(i));
    const sync = () => api.send({ t: 'place', pegs: pegs[me], ready: ready[me], round });
    const setReady = (v) => { ready[me] = v && allHung(me); sync(); refreshBtn(); hostCheck(); };
    const refreshBtn = () => { if (readyBtn) readyBtn.textContent = ready[me] ? 'Wait, not yet' : 'Ready ✓'; };
    readyBtn = api.button('Ready ✓', () => setReady(!ready[me]));
    api.hint('Tap one of your stones, then a hook on your side. Hang them all so both sides pull the same, then press Ready.');

    const hookX = (p, d) => PIVOT.x + (p === 0 ? -1 : 1) * (d + 1) * ARM;
    const handX = (p, i) => (p === 0 ? 14 : 134) + i * 24;

    function hostCheck() {
      if (!api.host || !ready[0] || !ready[1] || reveal > 0) return;
      const L = pull(0), R = pull(1), ok = L === R;
      api.send({ t: 'result', ok, L, R, round });
      showResult(ok, L, R);
    }
    function showResult(ok, L, R) {
      result = { ok, L, R };
      reveal = 2.2;
      tilt = ok ? 0 : Math.max(-0.35, Math.min(0.35, (R - L) * 0.03));
      if (ok) api.sfx?.('sparkle'); else { api.sfx?.('thump'); api.shake?.(); }
      ready = [false, false];
      refreshBtn();
      sync();
    }
    function afterReveal() {
      const { ok } = result;
      result = null;
      setTimeout(sync, 0);
      if (ok) {
        if (round + 1 >= ROUNDS.length) return api.win({ stars: lives }); // stay on the last round's stones
        round++;
        reset();
        api.hint(`Balanced! Round ${round + 1}: new stones.`);
      } else {
        lives--;
        if (lives <= 0) return api.host && api.fail('The beam tipped over!');
        api.hint('Not quite balanced. Compare your totals and try again.');
      }
    }

    return {
      msg(m) {
        if (m.t === 'place' && m.round === round && Array.isArray(m.pegs)) { pegs[other] = m.pegs.slice(0, 4).map((v) => (Number.isInteger(v) && v >= -1 && v < hand(other).length ? v : -1)); ready[other] = !!m.ready; hostCheck(); }
        if (m.t === 'result' && !api.host && m.round === round) showResult(!!m.ok, m.L | 0, m.R | 0);
      },
      pointer(type, x, y) {
        if (type !== 'down' || reveal > 0) return;
        // a stone in your hand
        for (let i = 0; i < hand(me).length; i++) if (!pegs[me].includes(i) && Math.hypot(x - handX(me, i), y - 132) < 10) { picked = picked === i ? -1 : i; return; }
        // a hook on your side
        for (let d = 0; d < 4; d++) {
          if (Math.abs(x - hookX(me, d)) < 10 && y > PIVOT.y - 6 && y < PIVOT.y + 34) {
            const there = pegs[me][d];
            if (picked >= 0) { pegs[me][d] = picked; picked = there >= 0 ? there : -1; }
            else if (there >= 0) { pegs[me][d] = -1; picked = there; }
            ready[me] = false; refreshBtn(); sync();
            api.sfx?.('place');
            return;
          }
        }
      },
      tick(dt) {
        if (reveal > 0) { reveal -= dt; if (reveal <= 0) afterReveal(); }
        api.hud(`Round ${Math.min(round + 1, ROUNDS.length)} / ${ROUNDS.length} · ${hearts(lives)} · your pull: <b>${pull(me)}</b>${ready[other] ? ' · partner is ready' : ''}`);
      },
      draw(g) {
        rect(g, 0, 0, 240, 150, '#cfe8f7');
        rect(g, 0, 112, 240, 38, '#a7dc7f'); rect(g, 0, 112, 240, 2, '#7abd5f');
        // your half is highlighted
        rect(g, me === 0 ? 0 : 120, 114, 120, 36, me === 0 ? '#ffe3ea' : '#e3ecff');
        // stand
        rect(g, PIVOT.x - 4, PIVOT.y, 8, 50, C.woodDk); rect(g, PIVOT.x - 14, 108, 28, 6, C.woodDk);
        // beam (propped level until you both press Ready)
        const a = reveal > 0 ? tilt * Math.min(1, (2.2 - reveal) * 3) : 0;
        g.save(); g.translate(PIVOT.x, PIVOT.y); g.rotate(a);
        rect(g, -110, -3, 220, 6, C.wood); rect(g, -110, -3, 220, 2, '#d29d66');
        for (const p of [0, 1]) for (let d = 0; d < 4; d++) {
          const hx = hookX(p, d) - PIVOT.x;
          rect(g, hx, 3, 1, 10, C.ink);
          text(g, String(d + 1), hx, -8, C.ink, 7);
          const st = pegs[p][d];
          if (st >= 0) {
            const known = p === me || reveal > 0;
            circle(g, hx, 20, 7, known ? (p === 0 ? C.pink : C.blue) : C.stone);
            text(g, known ? String(hand(p)[st]) : '?', hx, 20, C.ink, 9);
          }
        }
        g.restore();
        circle(g, PIVOT.x, PIVOT.y, 4, C.ink);
        if (reveal <= 0) { rect(g, PIVOT.x - 104, PIVOT.y + 3, 4, 46, C.stoneDk); rect(g, PIVOT.x + 100, PIVOT.y + 3, 4, 46, C.stoneDk); }
        // hands
        for (const p of [0, 1]) hand(p).forEach((w, i) => {
          if (pegs[p].includes(i)) return;
          const x = handX(p, i), mine = p === me;
          if (mine && picked === i) circle(g, x, 132, 10, C.gold);
          circle(g, x, 132, 8, mine ? (p === 0 ? C.pink : C.blue) : C.stone);
          text(g, mine ? String(w) : '?', x, 132, C.ink, 10);
        });
        text(g, api.names[0], 60, 145, C.ink, 7); text(g, api.names[1], 180, 145, C.ink, 7);
        if (result && reveal > 0) {
          rect(g, 70, 6, 100, 22, C.cream);
          text(g, `${result.L}  vs  ${result.R}`, 120, 13, C.ink, 9);
          text(g, result.ok ? 'Balanced! ♥' : 'Wobble!', 120, 23, result.ok ? '#3f8f45' : C.pinkDk, 8);
        }
      },
    };
  },
};
