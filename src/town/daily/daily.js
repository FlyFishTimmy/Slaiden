// Daily co-op games, played from the board in town. Each game needs both of
// you, pays its reward once a day (shared), and can be retried until you win.
//
// Games are modules with { id, name, icon, blurb, roles, reward, create(api) }.
// create() returns { tick(dt), draw(g), key(code, down), pointer(type, x, y),
// msg(m), destroy?() }. Everything a game sends goes over the 'game' channel
// tagged with the game id; both players run the same game with the same seed.
//
// api: { role (0 or 1), host (role 0), seed, rng(), W, H, names, send(m),
//        win({ stars 1-3 }), fail(why), hud(html), hint(text), button(label, onDown, onUp),
//        clock(), sfx(name), shake() }
//
// Around the games: your partner sees when you're waiting in a game (and gets
// a nudge if they're elsewhere), a 3-2-1 countdown starts you together, either
// of you can point at the board (right-click, or the 📍 button then a tap), and
// every win earns 1-3 stars: more stars pay a little more, and your best and
// your streak of all-five days are kept.

import { todayKey, gainXp } from '../../core/catalog.js';
import { TWO_KEYS } from './twokeys.js';
import { SCALES } from './scales.js';
import { PIPES } from './pipes.js';
import { PILLOW } from './pillow.js';
import { DUO_FISH } from './duofish.js';

export const GAMES = [TWO_KEYS, SCALES, PIPES, PILLOW, DUO_FISH];
export const ALL_DONE_BONUS = { coins: 300, tokens: 3 };
export const STAR_BONUS = [0, 0, 20, 50]; // extra coins for a 2- or 3-star win
const COUNT = 3; // seconds of countdown before a game starts
export const W = 240, H = 150;

const $ = (id) => document.getElementById(id);
const hash = (str) => { let h = 2166136261; for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
export function makeRng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Same puzzle for both of you, a new one every day. */
export const dailySeed = (code, gameId, day = todayKey()) => hash(`${code}|${gameId}|${day}`);

export const doneToday = (store, id, day = todayKey()) => !!store.get('dailygames', `${day}:${id}`);
export const starsToday = (store, id, day = todayKey()) => store.get('dailygames', `${day}:${id}`)?.stars || 0;
export const bestStars = (store, id) => store.get('dailybest', id)?.stars || 0;
const starLine = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
const dayBefore = (day) => new Date(Date.parse(`${day}T12:00:00Z`) - 86400000).toISOString().slice(0, 10);

/** Days in a row you've finished all five (counting today if it's done, else up to yesterday). */
export function streak(store, day = todayKey()) {
  let d = store.get('dailygames', `${day}:all`) ? day : dayBefore(day), n = 0;
  while (store.get('dailygames', `${d}:all`) && n < 3650) { n++; d = dayBefore(d); }
  return n;
}

/**
 * Pays a win (called by the host). The first win of the day pays the game's
 * reward plus its star bonus; a later win with more stars pays the difference.
 * Returns { coins, tokens } paid (both 0 if nothing new).
 */
export function payReward(store, game, by, stars = 1, day = todayKey()) {
  stars = Math.max(1, Math.min(3, stars | 0));
  const key = `${day}:${game.id}`, had = store.get('dailygames', key);
  if (stars > bestStars(store, game.id)) store.put('dailybest', game.id, { stars, day, by });
  if (had) {
    const extra = STAR_BONUS[stars] - STAR_BONUS[had.stars || 1];
    if (extra <= 0) return { coins: 0, tokens: 0 };
    store.put('dailygames', key, { ...had, stars });
    store.add('coins', extra);
    return { coins: extra, tokens: 0 };
  }
  store.put('dailygames', key, { at: Date.now(), by, stars });
  const coins = game.reward.coins + STAR_BONUS[stars];
  store.add('coins', coins);
  store.add('tokens', game.reward.tokens);
  gainXp(store, 50);
  if (GAMES.every((g) => doneToday(store, g.id, day)) && !store.get('dailygames', `${day}:all`)) {
    store.put('dailygames', `${day}:all`, { at: Date.now() });
    store.add('coins', ALL_DONE_BONUS.coins);
    store.add('tokens', ALL_DONE_BONUS.tokens);
    gainXp(store, 100);
  }
  return { coins, tokens: game.reward.tokens };
}

export function setupDailyGames(session) {
  const panel = $('dg-panel'), list = $('dg-list'), stage = $('dg-stage'), canvas = $('dg-canvas');
  const g = canvas.getContext('2d');
  canvas.width = W; canvas.height = H;
  let view = 'list', current = null, inst = null, waiting = null, lastJoin = 0, raf = 0, last = 0, startedAt = 0;
  let countLeft = 0, shakeT = 0, pinging = false, pings = [], confetti = [], partnerWants = null, inviteSig = '';
  const nudged = new Map(); // game id -> when we last told you your partner was waiting
  const fresh = () => (partnerWants && performance.now() - partnerWants.at < 2600 ? partnerWants.g : null);
  const partnerId = () => session.remotes.keys().next().value;
  const myRole = () => ([session.selfId, partnerId()].sort()[0] === session.selfId ? 0 : 1);
  const names = () => { const p = session.remotes.values().next().value; const n = [session.profile.name, p?.name || 'Partner']; return myRole() === 0 ? n : [n[1], n[0]]; };
  const send = (m) => session.net.game.send({ ...m, g: current?.id });

  // ---------- the list ----------
  function renderList() {
    if (view !== 'list') return;
    list.innerHTML = '';
    const { store } = session;
    const done = GAMES.filter((x) => doneToday(store, x.id)).length, st = streak(store);
    inviteSig = fresh() || '';
    $('dg-note').textContent = (!session.remotes.size
      ? 'These games need both of you. Invite your partner, then meet here!'
      : done === GAMES.length ? 'All done for today! New puzzles tomorrow. 💞' : `${done} / ${GAMES.length} done today. Finish all five for a bonus of ${ALL_DONE_BONUS.coins} coins and ${ALL_DONE_BONUS.tokens} tokens!`)
      + (st ? ` 🔥 ${st}-day streak!` : '');
    for (const game of GAMES) {
      const row = document.createElement('div');
      const isDone = doneToday(store, game.id), invited = fresh() === game.id, partner = names()[myRole() === 0 ? 1 : 0];
      row.className = `egg-row dg-row${isDone ? ' owned' : ''}${invited ? ' dg-invite' : ''}`;
      const icon = document.createElement('div');
      icon.className = 'dg-icon';
      icon.textContent = game.icon;
      const info = document.createElement('div');
      info.className = 'bag-info';
      info.innerHTML = '<div class="bag-name"></div><div class="bag-sub"></div>';
      info.firstChild.textContent = game.name;
      if (isDone || bestStars(store, game.id)) {
        const stars = document.createElement('span');
        stars.className = 'dg-stars';
        stars.textContent = ` ${starLine(starsToday(store, game.id))}`;
        stars.title = `Today ${starsToday(store, game.id)} / 3 stars · best ever ${bestStars(store, game.id)} / 3`;
        info.firstChild.append(stars);
      }
      info.lastChild.textContent = invited
        ? `💌 ${partner} is waiting here for you!`
        : `${game.blurb}${game.today ? ` ${game.today(dailySeed(session.code, game.id))}` : ''} Reward: ${game.reward.coins} coins (+${STAR_BONUS[3]} for ★★★), ${game.reward.tokens} token${game.reward.tokens > 1 ? 's' : ''}.${isDone && starsToday(store, game.id) < 3 ? ' Play again for more stars!' : ''}`;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `btn small${isDone && !invited ? '' : ' primary'}`;
      b.textContent = invited ? `Join ${partner}` : isDone ? (starsToday(store, game.id) < 3 ? '★ Again' : '✓ Again') : 'Play';
      b.disabled = !session.remotes.size;
      b.onclick = () => join(game);
      row.append(icon, info, b);
      list.append(row);
    }
  }

  // ---------- meeting up ----------
  function join(game) {
    current = game;
    waiting = game.id;
    view = 'wait';
    list.hidden = true;
    $('dg-note').hidden = true;
    stage.hidden = false;
    $('dg-title').textContent = `${game.icon} ${game.name}`;
    setHud('');
    setHint(`Waiting for ${names()[myRole() === 0 ? 1 : 0]} to choose ${game.name} too…`);
    clearButtons();
    drawWaiting();
    lastJoin = 0;
  }

  function start() {
    waiting = null;
    view = 'count';
    countLeft = COUNT;
    pings = []; confetti = []; shakeT = 0;
    const role = myRole();
    const rng = makeRng(dailySeed(session.code, current.id));
    clearButtons();
    setHint('');
    startedAt = performance.now() + COUNT * 1000; // the clock reads 0 when the countdown ends
    inst?.destroy?.();
    inst = current.create({
      role, host: role === 0, seed: dailySeed(session.code, current.id), rng, W, H, names: names(),
      send, win, fail, hud: setHud, hint: setHint, button: addButton,
      clock: () => (performance.now() - startedAt) / 1000,
      sfx: (name) => session.sfx?.(name),
      shake: () => { shakeT = 0.35; },
    });
    $('dg-role').textContent = `You: ${current.roles[role]}`;
    session.sfx?.('tick');
  }

  function win(result) {
    if (view !== 'play') return;
    const stars = Math.max(1, Math.min(3, result?.stars | 0 || 1));
    if (myRole() === 0) send({ t: '_win', stars });
    finish(true, null, stars);
  }
  function finish(won, why, stars = 1) {
    if (view === 'over' && won && myRole() !== 0) return showWin(stars); // the host's stars count
    if (view !== 'play') return;
    view = 'over';
    session.music?.jingle?.();
    clearButtons();
    if (won) {
      showWin(stars);
      session.sfx?.('fanfare');
      session.emote?.('♥');
      for (let k = 0; k < 60; k++) confetti.push({ x: W / 2 + (Math.random() - 0.5) * 60, y: H / 2, vx: (Math.random() - 0.5) * 160, vy: -60 - Math.random() * 120, c: ['#ff8fab', '#8fb8ff', '#ffd27f', '#7cc461', '#b9a8e6'][k % 5], life: 2 + Math.random() });
    } else { session.sfx?.('miss'); setHint(`${why || 'Oh no!'} Try again?`); }
    addButton('Play again', () => { showWin.paidFor = false; send({ t: '_retry' }); start(); });
    addButton('Back to games', () => back());
  }
  function showWin(stars) {
    const game = current, store = session.store;
    let paid = null;
    if (myRole() === 0 && !showWin.paidFor) { paid = payReward(store, game, session.profile.name, stars); showWin.paidFor = true; }
    showWin.stars = stars;
    const got = paid && paid.coins ? ` +${paid.coins} coins${paid.tokens ? `, +${paid.tokens} token${paid.tokens > 1 ? 's' : ''}` : ''} 💞` : '';
    setHint(`${starLine(stars)} You did it together!${got || (myRole() === 0 && starsToday(store, game.id) >= stars ? ' (Today’s reward is already yours: beat your stars for a bonus.)' : '')}`);
  }
  function fail(why) {
    if (view !== 'play') return;
    if (myRole() === 0) send({ t: '_fail', why });
    finish(false, why);
  }

  function back(silent) {
    showWin.paidFor = false;
    if (!silent && current && view !== 'list') send({ t: '_leave' });
    inst?.destroy?.();
    inst = null;
    view = 'list';
    waiting = null;
    current = null;
    stage.hidden = true;
    list.hidden = false;
    $('dg-note').hidden = false;
    $('dg-title').textContent = 'Daily Games';
    $('dg-role').textContent = '';
    renderList();
  }

  const receive = (m) => {
    if (!m || typeof m !== 'object') return;
    if (m.t === '_join') {
      if (waiting && m.g === waiting) { send({ t: '_join' }); start(); return; }
      if (!GAMES.some((x) => x.id === m.g)) return;
      if (view === 'wait') { setHint(`${names()[myRole() === 0 ? 1 : 0]} is waiting in ${GAMES.find((x) => x.id === m.g).name} instead. Go back and join them?`); return; }
      if (view !== 'list') return;
      // your partner is waiting in a game: show it in the list, or nudge you if you're elsewhere
      partnerWants = { g: m.g, at: performance.now() };
      if (!panel.hidden && inviteSig !== m.g) renderList();
      if (panel.hidden && performance.now() - (nudged.get(m.g) || -1e9) > 45000) {
        nudged.set(m.g, performance.now());
        const game = GAMES.find((x) => x.id === m.g);
        session.ui.toast?.(`💌 ${names()[myRole() === 0 ? 1 : 0]} wants to play ${game.name}! Meet at the noticeboard in town.`);
        session.sfx?.('ding');
      }
      return;
    }
    if (!current || m.g !== current.id) return;
    if (m.t === '_leave') { if (view !== 'list') { back(true); session.ui.toast?.('Your partner left the game.'); } return; }
    if (m.t === '_ping' && Number.isFinite(m.x) && Number.isFinite(m.y)) { addPing(m.x, m.y, 1 - myRole()); return; }
    if (m.t === '_retry' && view === 'over') { showWin.paidFor = false; return start(); }
    if (m.t === '_win') return finish(true, null, m.stars | 0 || 1);
    if (m.t === '_fail') return finish(false, m.why);
    if (view === 'play' || view === 'count') inst?.msg?.(m);
  };
  session.net.game.onMessage(receive);

  // ---------- the stage ----------
  function setHud(html) { $('dg-hud').innerHTML = html; }
  function setHint(text) { $('dg-hint').textContent = text; }
  function clearButtons() { $('dg-buttons').innerHTML = ''; }
  function addButton(label, onDown, onUp) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn primary dg-btn';
    b.textContent = label;
    if (onUp) {
      // hold buttons (for touch)
      const down = (e) => { e.preventDefault(); b.classList.add('held'); onDown(); };
      const up = () => { if (b.classList.contains('held')) { b.classList.remove('held'); onUp(); } };
      b.addEventListener('pointerdown', down);
      b.addEventListener('pointerup', up);
      b.addEventListener('pointerleave', up);
      b.addEventListener('pointercancel', up);
    } else b.onclick = onDown;
    $('dg-buttons').append(b);
    return b;
  }
  function drawWaiting() {
    g.fillStyle = '#fff6ea'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#4a3a4f'; g.font = '10px "Pixelify Sans", sans-serif'; g.textAlign = 'center';
    g.fillText('Waiting for your partner…', W / 2, H / 2);
  }

  // ---------- pointing at things, so you can say "there!" ----------
  function addPing(x, y, role) {
    pings.push({ x, y, role, t: 0 });
    if (pings.length > 6) pings.shift();
    session.sfx?.('boop');
  }
  function ping(x, y) {
    if (view !== 'play' && view !== 'count') return;
    x = Math.round(x); y = Math.round(y);
    addPing(x, y, myRole());
    send({ t: '_ping', x, y });
  }
  const pingBtn = $('dg-ping');
  const setPinging = (v) => { pinging = v; pingBtn.classList.toggle('active', v); };
  pingBtn.onclick = () => setPinging(!pinging);
  canvas.addEventListener('contextmenu', (e) => { e.preventDefault(); ping(...toCanvas(e)); });

  const toCanvas = (e) => { const r = canvas.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; };
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button === 2) return; // right-click points (contextmenu)
    if (pinging) { setPinging(false); return ping(...toCanvas(e)); }
    if (view === 'play') { canvas.setPointerCapture(e.pointerId); inst?.pointer?.('down', ...toCanvas(e)); }
  });
  canvas.addEventListener('pointermove', (e) => { if (view === 'play') inst?.pointer?.('move', ...toCanvas(e)); });
  canvas.addEventListener('pointerup', (e) => { if (view === 'play') inst?.pointer?.('up', ...toCanvas(e)); });
  const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right', ' ': 'action' };
  const onKey = (down) => (e) => {
    if (panel.hidden || e.target instanceof HTMLInputElement) return;
    if (e.key === 'Escape' && down) { close(); return; }
    const k = KEYS[e.key];
    if (!k || view !== 'play') return;
    e.preventDefault();
    if (down && e.repeat && k !== 'action') return inst?.key?.(k, true, true);
    inst?.key?.(k, down);
  };
  window.addEventListener('keydown', onKey(true));
  window.addEventListener('keyup', onKey(false));

  function frame(t) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, (t - (last || t)) / 1000);
    last = t;
    if (view === 'wait') {
      if (t - lastJoin > 1000) { lastJoin = t; send({ t: '_join' }); }
      if (!session.remotes.size) setHint('Your partner is offline. These games need both of you!');
    }
    if (view === 'list' && (fresh() || '') !== inviteSig) renderList(); // an invite came or went
    if ((view === 'play' || view === 'count' || view === 'over') && inst) {
      if (view === 'count') {
        const before = Math.ceil(countLeft);
        countLeft -= dt;
        if (Math.ceil(countLeft) !== before) session.sfx?.(countLeft > 0 ? 'tick' : 'ding');
        if (countLeft <= 0) view = 'play';
      }
      if (view === 'play') inst.tick?.(dt);
      shakeT = Math.max(0, shakeT - dt);
      const sx = shakeT ? Math.round((Math.random() - 0.5) * 4) : 0, sy = shakeT ? Math.round((Math.random() - 0.5) * 3) : 0;
      g.setTransform(1, 0, 0, 1, sx, sy);
      inst.draw(g);
      g.setTransform(1, 0, 0, 1, 0, 0);
      drawOverlay(dt);
      if (!session.remotes.size) { back(true); session.ui.toast?.('Your partner went offline.'); }
    }
  }

  /** Countdown, pings and confetti, on top of the game. */
  function drawOverlay(dt) {
    if (view === 'count') {
      g.fillStyle = 'rgba(74,58,79,.45)'; g.fillRect(0, 0, W, H);
      const n = Math.ceil(countLeft), k = countLeft - Math.floor(countLeft);
      g.fillStyle = '#fff6ea'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `${Math.round(34 + k * 16)}px "Pixelify Sans", sans-serif`;
      g.fillText(String(n), W / 2, H / 2 - 6);
      g.font = '9px "Pixelify Sans", sans-serif';
      g.fillText(`You: ${current.roles[myRole()]}`, W / 2, H / 2 + 26);
    }
    pings = pings.filter((p) => (p.t += dt) < 1.6);
    for (const p of pings) {
      const col = p.role === 0 ? '#e0457b' : '#4f74c9', a = 1 - p.t / 1.6;
      g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = 2;
      for (const r of [3 + p.t * 10, 3 + ((p.t * 10) % 8)]) { g.beginPath(); g.arc(p.x, p.y, r, 0, Math.PI * 2); g.stroke(); }
      g.fillStyle = col; g.beginPath(); g.moveTo(p.x, p.y - 2); g.lineTo(p.x - 4, p.y - 10); g.lineTo(p.x + 4, p.y - 10); g.fill(); // a little arrow
      g.globalAlpha = 1;
    }
    confetti = confetti.filter((c) => (c.life -= dt) > 0);
    for (const c of confetti) { c.vy += 160 * dt; c.x += c.vx * dt; c.y += c.vy * dt; g.fillStyle = c.c; g.fillRect(Math.round(c.x), Math.round(c.y), 2, 2); }
  }

  // ---------- little chat, so you can plan together ----------
  const chatLog = $('dg-chat-log');
  session.on((evt) => {
    if (evt.type !== 'bubble' || panel.hidden) return;
    const line = document.createElement('div');
    const who = evt.userId === 'me' ? session.profile.name : (session.remotes.get(evt.userId)?.name || 'Partner');
    line.textContent = `${who}: ${evt.text}`;
    chatLog.append(line);
    while (chatLog.children.length > 6) chatLog.firstChild.remove();
    chatLog.scrollTop = chatLog.scrollHeight;
  });
  $('dg-chat').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('dg-chat-input'), text = input.value.trim().slice(0, 60);
    if (text) session.say(text);
    input.value = '';
  });

  function open() {
    panel.hidden = false;
    setPinging(false);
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
  $('dg-close').onclick = close;
  session.store.onChange(() => { if (!panel.hidden) renderList(); });
  session.daily = { open, close, receive }; // receive: also lets tests stand in for a partner
  return session.daily;
}
