// The Game Corner (🎮 in the top bar): little games to play against each other,
// just for fun. No coins or XP: only a friendly tally of who's won what.
//
// Games are modules with { id, name, icon, blurb, how, create(api) }.
// create() returns { tick(dt), draw(g), key(k, down), pointer(type, x, y), msg(m), destroy?() }.
// api: { role (0 or 1), host (role 0), seed, rng(), match (how many you've played
//        this sitting, so turns can alternate), W, H, names, send(m), over(winner: 0 | 1 | -1 for a draw),
//        hud(html), hint(text), button(label, onDown, onUp), sfx(name), shake() }
// Messages go over the same 'game' channel as the daily games, tagged with the
// game id (the daily games ignore ids that aren't theirs). The host (role 0)
// picks each match's seed and is the one who decides who won and keeps the tally.
//
// Save: 'versus' → game id = { wins: { [name]: n }, draws, last }.

import { makeRng } from '../town/daily/daily.js';
import { PADDLE } from './paddle.js';
import { BERRY_DROP } from './berrydrop.js';
import { QUICK_PAWS } from './quickpaws.js';
import { FRUIT_FRENZY } from './fruit.js';

export const VERSUS = [QUICK_PAWS, PADDLE, BERRY_DROP, FRUIT_FRENZY];
export const W = 240, H = 150;
const COUNT = 3;
const $ = (id) => document.getElementById(id);
export const COLORS = [{ main: '#ff8fab', dark: '#e0457b' }, { main: '#8fb8ff', dark: '#4f74c9' }];

/** Wins so far in a game: { [name]: n }. */
export const tally = (store, id) => store.get('versus', id)?.wins || {};

export function setupVersus(session) {
  const panel = $('vs-panel'), list = $('vs-list'), stage = $('vs-stage'), canvas = $('vs-canvas');
  const g = canvas.getContext('2d');
  canvas.width = W; canvas.height = H;
  let view = 'list', current = null, inst = null, waiting = null, lastJoin = 0, raf = 0, last = 0;
  let countLeft = 0, shakeT = 0, confetti = [], match = 0, seed = 0, partnerWants = null;
  const nudged = new Map();
  const partnerId = () => session.remotes.keys().next().value;
  const myRole = () => ([session.selfId, partnerId()].sort()[0] === session.selfId ? 0 : 1);
  const names = () => { const p = session.remotes.values().next().value; const n = [session.profile.name, p?.name || 'Partner']; return myRole() === 0 ? n : [n[1], n[0]]; };
  const partnerName = () => names()[1 - myRole()];
  const send = (m) => session.net.game.send({ ...m, g: current?.id });
  const newSeed = () => (Math.random() * 2 ** 32) >>> 0;

  // ---------- the list ----------
  function renderList() {
    if (view !== 'list') return;
    list.innerHTML = '';
    const { store } = session, [a, b] = [session.profile.name, partnerName()];
    $('vs-note').textContent = session.remotes.size ? `Just for fun: no coins, only bragging rights. Pick a game and ${b} joins you.` : 'These games need both of you. Invite your partner, then play here!';
    for (const game of VERSUS) {
      const t = tally(store, game.id), invited = partnerWants && partnerWants.g === game.id && performance.now() - partnerWants.at < 2600;
      const row = document.createElement('div');
      row.className = `egg-row dg-row${invited ? ' dg-invite' : ''}`;
      const icon = document.createElement('div');
      icon.className = 'dg-icon';
      icon.textContent = game.icon;
      const info = document.createElement('div');
      info.className = 'bag-info';
      info.innerHTML = '<div class="bag-name"></div><div class="bag-sub"></div>';
      info.firstChild.textContent = game.name;
      const score = Object.keys(t).length ? ` · ${a} ${t[a] || 0} – ${t[b] || 0} ${b}` : '';
      info.lastChild.textContent = invited ? `🎮 ${b} is waiting here for you!` : `${game.blurb}${score}`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn small primary';
      btn.textContent = invited ? `Join ${b}` : 'Play';
      btn.disabled = !session.remotes.size;
      btn.onclick = () => join(game);
      row.append(icon, info, btn);
      list.append(row);
    }
  }

  // ---------- meeting up ----------
  function join(game) {
    current = game; waiting = game.id; view = 'wait'; match = 0;
    seed = newSeed();
    list.hidden = true; $('vs-note').hidden = true; stage.hidden = false;
    $('vs-title').textContent = `${game.icon} ${game.name}`;
    setHud(''); clearButtons();
    setHint(`Waiting for ${partnerName()} to choose ${game.name} too…`);
    lastJoin = 0;
    drawText('Waiting for your partner…');
  }

  function start(s) {
    seed = s >>> 0;
    waiting = null; view = 'count'; countLeft = COUNT; confetti = []; shakeT = 0;
    clearButtons(); setHint(current.how || '');
    const role = myRole(), col = COLORS[role];
    inst?.destroy?.();
    inst = current.create({
      role, host: role === 0, seed, rng: makeRng(seed), match: match++, W, H, names: names(),
      send, over, hud: setHud, hint: setHint, button: addButton,
      sfx: (name) => session.sfx?.(name), shake: () => { shakeT = 0.3; },
    });
    $('vs-role').innerHTML = `You: <b style="color:${col.dark}">${role === 0 ? 'Pink' : 'Blue'}</b>`;
    session.sfx?.('tick');
  }

  /** The host calls this with the winner's role (or -1 for a draw); it goes to both of you. */
  function over(winner) {
    if (view !== 'play') return;
    if (myRole() === 0) {
      send({ t: '_over', winner });
      record(winner);
    }
    finish(winner);
  }
  function record(winner) {
    const { store } = session, id = current.id, cur = store.get('versus', id) || { wins: {}, draws: 0 };
    const wins = { ...cur.wins };
    if (winner >= 0) wins[names()[winner]] = (wins[names()[winner]] || 0) + 1;
    store.put('versus', id, { wins, draws: (cur.draws || 0) + (winner < 0 ? 1 : 0), last: Date.now() });
  }
  function finish(winner) {
    if (view !== 'play') return;
    view = 'over';
    clearButtons();
    const me = myRole();
    if (winner === me) {
      setHint('🏆 You win! Rematch?');
      session.sfx?.('fanfare');
      for (let k = 0; k < 50; k++) confetti.push({ x: W / 2 + (Math.random() - 0.5) * 60, y: H / 2, vx: (Math.random() - 0.5) * 160, vy: -60 - Math.random() * 120, c: ['#ff8fab', '#8fb8ff', '#ffd27f', '#7cc461', '#b9a8e6'][k % 5], life: 2 + Math.random() });
    } else if (winner < 0) { setHint("🤝 It's a draw! One more?"); session.sfx?.('ding'); }
    else { setHint(`${names()[winner]} wins this one! Rematch?`); session.sfx?.('miss'); }
    const t = tally(session.store, current.id);
    setTimeout(() => { if (view === 'over') setHud(scoreLine(t)); }, 300);
    addButton('Rematch', () => { const s = newSeed(); send({ t: '_retry', seed: s }); start(s); });
    addButton('Back to games', () => back());
  }
  const scoreLine = () => {
    const t = tally(session.store, current.id), [a, b] = names();
    return `<span style="color:${COLORS[0].dark}">${a} ${t[a] || 0}</span> – <span style="color:${COLORS[1].dark}">${t[b] || 0} ${b}</span>`;
  };

  function back(silent) {
    if (!silent && current && view !== 'list') send({ t: '_leave' });
    inst?.destroy?.();
    inst = null; view = 'list'; waiting = null; current = null;
    stage.hidden = true; list.hidden = false; $('vs-note').hidden = false;
    $('vs-title').textContent = '🎮 Game Corner';
    $('vs-role').textContent = '';
    renderList();
  }

  const receive = (m) => {
    if (!m || typeof m !== 'object' || !VERSUS.some((x) => x.id === m.g)) return;
    if (m.t === '_join') {
      if (waiting && m.g === waiting) {
        // the host's seed wins: the host starts on its own seed and tells the partner
        if (myRole() === 0) { send({ t: '_join', seed }); start(seed); } else if (Number.isFinite(m.seed)) start(m.seed);
        return;
      }
      if (view !== 'list') return;
      partnerWants = { g: m.g, at: performance.now() };
      if (!panel.hidden) renderList();
      else if (performance.now() - (nudged.get(m.g) || -1e9) > 45000) {
        nudged.set(m.g, performance.now());
        session.ui.toast?.(`🎮 ${partnerName()} wants to play ${VERSUS.find((x) => x.id === m.g).name}! Tap 🎮 at the top to join.`);
        session.sfx?.('ding');
      }
      return;
    }
    if (!current || m.g !== current.id) return;
    if (m.t === '_leave') { if (view !== 'list') { back(true); session.ui.toast?.('Your partner left the game.'); } return; }
    if (m.t === '_retry' && Number.isFinite(m.seed) && (view === 'over' || view === 'play')) return start(m.seed);
    if (m.t === '_over') return finish(m.winner);
    if (view === 'play' || view === 'count') inst?.msg?.(m);
  };
  session.net.game.onMessage(receive);

  // ---------- the stage ----------
  function setHud(html) { $('vs-hud').innerHTML = html; }
  function setHint(t) { $('vs-hint').textContent = t; }
  function clearButtons() { $('vs-buttons').innerHTML = ''; }
  function addButton(label, onDown, onUp) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn primary dg-btn';
    b.textContent = label;
    if (onUp) {
      const down = (e) => { e.preventDefault(); b.classList.add('held'); onDown(); };
      const up = () => { if (b.classList.contains('held')) { b.classList.remove('held'); onUp(); } };
      b.addEventListener('pointerdown', down);
      for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, up);
    } else b.onclick = onDown;
    $('vs-buttons').append(b);
    return b;
  }
  function drawText(s) {
    g.fillStyle = '#fff6ea'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#4a3a4f'; g.font = '10px "Pixelify Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(s, W / 2, H / 2);
  }

  const toCanvas = (e) => { const r = canvas.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; };
  canvas.addEventListener('pointerdown', (e) => { if (view === 'play' || view === 'count') { canvas.setPointerCapture(e.pointerId); inst?.pointer?.('down', ...toCanvas(e), view === 'count'); } });
  canvas.addEventListener('pointermove', (e) => { if (view === 'play') inst?.pointer?.('move', ...toCanvas(e)); });
  canvas.addEventListener('pointerup', (e) => { if (view === 'play') inst?.pointer?.('up', ...toCanvas(e)); });
  const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right', ' ': 'action', Enter: 'action' };
  const onKey = (down) => (e) => {
    if (panel.hidden || e.target instanceof HTMLInputElement) return;
    if (e.key === 'Escape' && down) { close(); return; }
    const k = KEYS[e.key];
    if (!k || (view !== 'play' && view !== 'count')) return;
    e.preventDefault();
    if (down && e.repeat) return;
    inst?.key?.(k, down, view === 'count');
  };
  window.addEventListener('keydown', onKey(true));
  window.addEventListener('keyup', onKey(false));

  function frame(t) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, (t - (last || t)) / 1000);
    last = t;
    if (view === 'wait') {
      if (t - lastJoin > 1000) { lastJoin = t; send({ t: '_join', ...(myRole() === 0 ? { seed } : {}) }); }
      if (!session.remotes.size) setHint('Your partner is offline. These games need both of you!');
    }
    if (view === 'list' && partnerWants && performance.now() - partnerWants.at > 2700) { partnerWants = null; renderList(); }
    if ((view === 'play' || view === 'count' || view === 'over') && inst) {
      if (view === 'count') {
        const before = Math.ceil(countLeft);
        countLeft -= dt;
        if (Math.ceil(countLeft) !== before) session.sfx?.(countLeft > 0 ? 'tick' : 'ding');
        if (countLeft <= 0) { view = 'play'; inst.begin?.(); }
      }
      if (view === 'play') inst.tick?.(dt);
      shakeT = Math.max(0, shakeT - dt);
      const sx = shakeT ? Math.round((Math.random() - 0.5) * 4) : 0, sy = shakeT ? Math.round((Math.random() - 0.5) * 3) : 0;
      g.setTransform(1, 0, 0, 1, sx, sy);
      inst.draw(g);
      g.setTransform(1, 0, 0, 1, 0, 0);
      overlay(dt);
      if (!session.remotes.size) { back(true); session.ui.toast?.('Your partner went offline.'); }
    }
  }

  function overlay(dt) {
    if (view === 'count') {
      g.fillStyle = 'rgba(74,58,79,.45)'; g.fillRect(0, 0, W, H);
      const n = Math.ceil(countLeft), k = countLeft - Math.floor(countLeft), col = COLORS[myRole()];
      g.fillStyle = '#fff6ea'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `${Math.round(34 + k * 16)}px "Pixelify Sans", sans-serif`;
      g.fillText(String(n), W / 2, H / 2 - 6);
      g.font = '9px "Pixelify Sans", sans-serif';
      g.fillStyle = col.main;
      g.fillText(`You are ${myRole() === 0 ? 'Pink' : 'Blue'}`, W / 2, H / 2 + 26);
    }
    confetti = confetti.filter((c) => (c.life -= dt) > 0);
    for (const c of confetti) { c.vy += 160 * dt; c.x += c.vx * dt; c.y += c.vy * dt; g.fillStyle = c.c; g.fillRect(Math.round(c.x), Math.round(c.y), 2, 2); }
  }

  function open() {
    panel.hidden = false;
    session.typing = true;
    back(true);
    last = 0;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(frame);
  }
  function close() {
    if (current && view !== 'list') send({ t: '_leave' });
    inst?.destroy?.();
    inst = null; current = null; waiting = null; view = 'list';
    panel.hidden = true;
    session.typing = false;
    cancelAnimationFrame(raf);
  }
  $('vs-close').onclick = close;
  $('vs-open').onclick = open;
  session.store.onChange(() => { if (!panel.hidden && view === 'list') renderList(); });
  // Invites arrive even when the panel is closed (so you get a nudge): keep listening.
  session.versus = { open, close, receive };
  return session.versus;
}
