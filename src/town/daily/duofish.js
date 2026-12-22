// Fishing Duo: the legendary pond fish! One of you reels it in; the other
// minds the line, letting out slack when it gets too tight. The reeler sees
// the fish and how close it is; the line-minder sees the exact tension and
// gets a warning before the fish pulls. Talk to each other! The line snaps
// past full tension, and the fish slips away if the line stays slack.
//
// The host simulates the fish; the other player sends what they're holding.

import { C, rect, circle, text, hearts, mmss } from './gfx.js';

const TIME = 100;
export const SWEET = [35, 80];

/** A different legendary fish each day, each with its own temper. */
export const BIG_FISH = [
  { name: 'Old Whiskers', body: '#6b5a3a', fin: '#4a3e28', pull: 0.45, dive: 0.30, strength: 24, len: 16, whiskers: true },
  { name: 'Silver Dart', body: '#9fb3c8', fin: '#6f86a0', pull: 0.60, dive: 0.15, strength: 18, len: 13, quick: true },
  { name: 'Moonfin', body: '#b9a8e6', fin: '#8f7cc9', pull: 0.30, dive: 0.50, strength: 22, len: 15, glow: true },
  { name: 'Ember Koi', body: '#ff8a5c', fin: '#e05a3a', pull: 0.50, dive: 0.25, strength: 28, len: 17, spots: true },
];
export const fishFor = (seed) => BIG_FISH[(seed >>> 4) % BIG_FISH.length];

/** The fish and the line. step(dt, reel, slack) → events ('snap', 'slip', 'landed'). */
export function createSim(rng, kind = BIG_FISH[0]) {
  const s = { tension: 45, progress: 0, phase: 'calm', phaseLeft: 2.5, warn: 0, slackFor: 0, fishX: 0, nextPhase: null };
  const pickNext = () => {
    const r = rng();
    const dur = kind.quick ? 0.7 : 1;
    return r < kind.pull ? ['pull', (1.4 + rng() * 1.4) * dur] : r < kind.pull + kind.dive ? ['dive', 1.5 + rng() * 1.5] : ['calm', (1.5 + rng() * 2) * dur];
  };
  s.nextPhase = pickNext();
  s.step = (dt, reel, slack) => {
    const ev = [];
    s.phaseLeft -= dt;
    // the warning shows for the 0.9 s before a pull
    s.warn = s.nextPhase[0] === 'pull' && s.phaseLeft < 0.9 ? 1 : 0;
    if (s.phaseLeft <= 0) { [s.phase, s.phaseLeft] = s.nextPhase; s.nextPhase = pickNext(); }
    let dT = -7;
    if (reel) dT += 16;
    if (slack) dT -= 34;
    if (s.phase === 'pull') dT += kind.strength + (reel ? 16 : 0);
    if (s.phase === 'dive') dT += 8;
    s.tension = Math.max(0, s.tension + dT * dt);
    const sweet = s.tension >= SWEET[0] && s.tension <= SWEET[1];
    let dP = 0;
    if (reel) dP += sweet ? 11 : 3;
    if (slack) dP -= 2;
    if (s.phase === 'dive' && !reel) dP -= 3;
    s.progress = Math.max(0, Math.min(100, s.progress + dP * dt));
    s.fishX += ((s.phase === 'pull' ? 1 : s.phase === 'dive' ? -0.6 : 0.2) * 40 * dt);
    if (s.tension >= 100) { ev.push('snap'); s.tension = 50; s.progress = Math.max(0, s.progress - 25); s.phase = 'calm'; s.phaseLeft = 2; }
    s.slackFor = s.tension < 8 ? s.slackFor + dt : 0;
    if (s.slackFor > 2) { ev.push('slip'); s.slackFor = 0; s.tension = 45; s.progress = Math.max(0, s.progress - 25); s.phase = 'calm'; s.phaseLeft = 2; }
    if (s.progress >= 100) ev.push('landed');
    return ev;
  };
  return s;
}

export const DUO_FISH = {
  id: 'duofish', name: 'Fishing Duo', icon: '🎣',
  blurb: 'Reel in the legendary pond fish together: one reels, one minds the line.',
  roles: ['Reeler', 'Line keeper'],
  reward: { coins: 150, tokens: 2 },
  today: (seed) => `Today's fish: ${fishFor(seed).name}.`,
  create(api) {
    const me = api.role; // 0 reels, 1 minds the line
    const fish = fishFor(api.seed), sim = createSim(api.rng, fish);
    let warned = false;
    let lives = 3, left = TIME, holding = false, partnerHolds = false, ended = false, sendCd = 0, flash = 0, flashText = '', time = 0;
    const view = { tension: 45, progress: 0, warn: 0, phase: 'calm', fishX: 0 };
    const set = (v) => { if (v === holding) return; holding = v; if (!api.host) api.send({ t: 'hold', v }); };
    api.button(me === 0 ? 'Hold to reel' : 'Hold to let out line', () => set(true), () => set(false));
    api.hint(me === 0
      ? 'Hold Space (or the button) to reel. You can see the fish, but only your partner sees the exact tension!'
      : "Hold Space (or the button) to let out line when it's too tight. Watch for the ! warning before the fish pulls. Tell your partner when to stop reeling!");
    const event = (e) => {
      if (e === 'landed') { ended = true; return api.win({ stars: lives }); }
      lives--; flash = 1.5; flashText = e === 'snap' ? 'Snap! The line broke!' : 'Too slack! It slipped off!';
      api.sfx?.(e === 'snap' ? 'crack' : 'miss'); api.shake?.();
      if (lives <= 0) { ended = true; api.fail('The legendary fish got away!'); }
    };
    return {
      key(k, down) { if (k === 'action') set(down); },
      msg(m) {
        if (m.t === 'hold' && api.host) partnerHolds = !!m.v;
        if (m.t === 'state' && !api.host) {
          Object.assign(view, { tension: +m.tension || 0, progress: +m.progress || 0, warn: m.warn ? 1 : 0, phase: String(m.phase), fishX: +m.fishX || 0 });
          for (const e of m.ev || []) if (['snap', 'slip', 'landed'].includes(e)) event(e);
        }
      },
      tick(dt) {
        time += dt;
        if (flash > 0) flash -= dt;
        if (ended) return;
        left -= dt;
        if (api.host) {
          if (left <= 0) { ended = true; return api.fail("Time's up! The fish swam off."); }
          const reel = me === 0 ? holding : partnerHolds, slack = me === 1 ? holding : partnerHolds;
          const ev = sim.step(dt, reel, slack);
          Object.assign(view, { tension: sim.tension, progress: sim.progress, warn: sim.warn, phase: sim.phase, fishX: sim.fishX });
          sendCd -= dt;
          if (sendCd <= 0 || ev.length) { sendCd = 0.08; api.send({ t: 'state', tension: Math.round(sim.tension * 10) / 10, progress: Math.round(sim.progress * 10) / 10, warn: sim.warn, phase: sim.phase, fishX: Math.round(sim.fishX), ev }); }
          for (const e of ev) event(e);
        }
        if (view.warn && !warned && me === 1) api.sfx?.('pulse');
        warned = !!view.warn;
        api.hud(`${fish.name} · ⏱ ${mmss(left)} · ${hearts(lives)}${me === 0 ? ` · reeled in <b>${Math.floor(view.progress)}%</b>` : ''}`);
      },
      draw(g) {
        // sky, pond, dock
        rect(g, 0, 0, 240, 40, '#cfe8f7');
        rect(g, 0, 40, 240, 110, C.water);
        for (let k = 0; k < 14; k++) rect(g, (k * 37 + time * 6) % 240, 50 + (k * 23) % 90, 6, 1, '#9fd8ff');
        rect(g, 0, 30, 60, 14, C.wood); rect(g, 0, 30, 60, 2, '#d29d66');
        // the two of you on the dock
        circle(g, 22, 24, 6, C.pink); circle(g, 40, 24, 6, C.blue);
        // the fish, further away the less it's reeled in (only the reeler sees it clearly)
        const fx = 210 - view.progress * 1.5 + Math.sin(time * 2) * 4 + (view.phase === 'pull' ? Math.sin(time * 20) * 3 : 0);
        const fy = 100 + Math.sin(time * 1.3) * 10;
        g.globalAlpha = me === 0 ? 1 : 0.35;
        const L = fish.len;
        if (fish.glow) { g.fillStyle = 'rgba(255,246,234,.25)'; g.beginPath(); g.ellipse(fx, fy, L + 6, 12, 0, 0, Math.PI * 2); g.fill(); }
        g.fillStyle = fish.fin; g.beginPath(); g.moveTo(fx + L - 2, fy); g.lineTo(fx + L + 9, fy - 7); g.lineTo(fx + L + 9, fy + 7); g.fill();
        g.beginPath(); g.moveTo(fx - 4, fy - 6); g.lineTo(fx + 4, fy - 11); g.lineTo(fx + 6, fy - 5); g.fill();
        g.fillStyle = fish.body; g.beginPath(); g.ellipse(fx, fy, L, 7, 0, 0, Math.PI * 2); g.fill();
        if (fish.spots) for (const [dx, dy] of [[-2, -2], [4, 1], [8, -3]]) circle(g, fx + dx, fy + dy, 1.6, C.cream);
        if (fish.whiskers) { g.strokeStyle = fish.fin; g.lineWidth = 1; g.beginPath(); g.moveTo(fx - L + 2, fy + 2); g.lineTo(fx - L - 6, fy + 6); g.moveTo(fx - L + 2, fy + 3); g.lineTo(fx - L - 5, fy + 9); g.stroke(); }
        circle(g, fx - L + 6, fy - 2, 1.5, C.cream); rect(g, fx - L + 6, fy - 2, 1, 1, C.ink);
        g.globalAlpha = 1;
        // the line: colour hints at tension for the reeler; exact for the keeper
        const t = view.tension;
        const lineCol = t > 85 ? C.red : t < 20 ? '#cfe8f7' : t >= SWEET[0] && t <= SWEET[1] ? '#fff6ea' : C.gold;
        g.strokeStyle = me === 0 ? lineCol : '#fff6ea'; g.lineWidth = 1;
        g.beginPath(); g.moveTo(26, 20); g.quadraticCurveTo((26 + fx) / 2, 60 + (100 - t) * 0.6, fx - 15, fy); g.stroke();
        if (me === 1) {
          // tension gauge with the sweet spot
          rect(g, 70, 8, 160, 12, C.ink);
          rect(g, 71 + SWEET[0] * 1.58, 9, (SWEET[1] - SWEET[0]) * 1.58, 10, '#7cc461');
          rect(g, 71, 9, Math.min(158, t * 1.58), 10, t > 85 ? C.red : 'rgba(255,246,234,.75)');
          text(g, 'tension', 150, 27, C.ink, 7);
          if (view.warn) { text(g, '!', 200, 60, C.red, 26); text(g, 'it will pull!', 200, 80, C.ink, 8); }
        } else {
          rect(g, 70, 8, 160, 8, C.ink); rect(g, 71, 9, view.progress * 1.58, 6, C.gold);
          text(g, 'reeled in', 150, 22, C.ink, 7);
        }
        if (holding) text(g, me === 0 ? 'reeling…' : 'letting out line…', 120, 142, C.cream, 8);
        if (flash > 0) { rect(g, 40, 60, 160, 26, C.cream); text(g, flashText, 120, 73, C.pinkDk, 10); }
      },
    };
  },
};
