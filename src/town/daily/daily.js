// Daily co-op games, played from the board in town. Each game needs both of
// you, pays its reward once a day (shared), and can be retried until you win.
//
// Games are modules with { id, name, icon, blurb, roles, reward, create(api) }.
// create() returns { tick(dt), draw(g), key(code, down), pointer(type, x, y),
// msg(m), destroy?() }. Everything a game sends goes over the 'game' channel
// tagged with the game id; both players run the same game with the same seed.
//
// api: { role (0 or 1), host (role 0), seed, rng(), W, H, names, send(m),
//        win(), fail(why), hud(html), hint(text), button(label, onDown, onUp), clock() }

import { todayKey, gainXp } from '../../core/catalog.js';
import { TWO_KEYS } from './twokeys.js';
import { SCALES } from './scales.js';
import { PIPES } from './pipes.js';
import { PILLOW } from './pillow.js';
import { DUO_FISH } from './duofish.js';

export const GAMES = [TWO_KEYS, SCALES, PIPES, PILLOW, DUO_FISH];
export const ALL_DONE_BONUS = { coins: 300, tokens: 3 };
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

/** Pays a game's reward once per day (called by the host). Returns true if paid. */
export function payReward(store, game, by, day = todayKey()) {
  if (doneToday(store, game.id, day)) return false;
  store.put('dailygames', `${day}:${game.id}`, { at: Date.now(), by });
  store.add('coins', game.reward.coins);
  store.add('tokens', game.reward.tokens);
  gainXp(store, 50);
  if (GAMES.every((g) => doneToday(store, g.id, day)) && !store.get('dailygames', `${day}:all`)) {
    store.put('dailygames', `${day}:all`, { at: Date.now() });
    store.add('coins', ALL_DONE_BONUS.coins);
    store.add('tokens', ALL_DONE_BONUS.tokens);
    gainXp(store, 100);
  }
  return true;
}

export function setupDailyGames(session) {
  const panel = $('dg-panel'), list = $('dg-list'), stage = $('dg-stage'), canvas = $('dg-canvas');
  const g = canvas.getContext('2d');
  canvas.width = W; canvas.height = H;
  let view = 'list', current = null, inst = null, waiting = null, lastJoin = 0, raf = 0, last = 0, startedAt = 0;
  const partnerId = () => session.remotes.keys().next().value;
  const myRole = () => ([session.selfId, partnerId()].sort()[0] === session.selfId ? 0 : 1);
  const names = () => { const p = session.remotes.values().next().value; const n = [session.profile.name, p?.name || 'Partner']; return myRole() === 0 ? n : [n[1], n[0]]; };
  const send = (m) => session.net.game.send({ ...m, g: current?.id });

  // ---------- the list ----------
  function renderList() {
    if (view !== 'list') return;
    list.innerHTML = '';
    const { store } = session;
    const done = GAMES.filter((x) => doneToday(store, x.id)).length;
    $('dg-note').textContent = !session.remotes.size
      ? 'These games need both of you. Invite your partner, then meet here!'
      : done === GAMES.length ? 'All done for today! New puzzles tomorrow. 💞' : `${done} / ${GAMES.length} done today. Finish all five for a bonus of ${ALL_DONE_BONUS.coins} coins and ${ALL_DONE_BONUS.tokens} tokens!`;
    for (const game of GAMES) {
      const row = document.createElement('div');
      const isDone = doneToday(store, game.id);
      row.className = `egg-row dg-row${isDone ? ' owned' : ''}`;
      const icon = document.createElement('div');
      icon.className = 'dg-icon';
      icon.textContent = game.icon;
      const info = document.createElement('div');
      info.className = 'bag-info';
      info.innerHTML = '<div class="bag-name"></div><div class="bag-sub"></div>';
      info.firstChild.textContent = game.name;
      info.lastChild.textContent = `${game.blurb} Reward: ${game.reward.coins} coins, ${game.reward.tokens} token${game.reward.tokens > 1 ? 's' : ''}.`;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `btn small${isDone ? '' : ' primary'}`;
      b.textContent = isDone ? '✓ Again' : 'Play';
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
    view = 'play';
    const role = myRole();
    const rng = makeRng(dailySeed(session.code, current.id));
    clearButtons();
    setHint('');
    startedAt = performance.now();
    inst?.destroy?.();
    inst = current.create({
      role, host: role === 0, seed: dailySeed(session.code, current.id), rng, W, H, names: names(),
      send, win, fail, hud: setHud, hint: setHint, button: addButton,
      clock: () => (performance.now() - startedAt) / 1000,
    });
    $('dg-role').textContent = `You: ${current.roles[role]}`;
  }

  function win() {
    if (view !== 'play') return;
    if (myRole() === 0) send({ t: '_win' });
    finish(true);
  }
  function finish(won, why) {
    if (view !== 'play') return;
    view = 'over';
    const game = current;
    let paid = false;
    if (won && myRole() === 0) paid = payReward(session.store, game, session.profile.name);
    session.music?.jingle?.();
    clearButtons();
    if (won) {
      setHint(paid || !doneToday(session.store, game.id) ? `You did it together! +${game.reward.coins} coins, +${game.reward.tokens} token${game.reward.tokens > 1 ? 's' : ''} 💞` : 'You did it together! (Today’s reward was already collected.)');
      session.emote?.('♥');
    } else setHint(`${why || 'Oh no!'} Try again?`);
    addButton(won ? 'Back to games' : 'Try again', () => (won ? back() : (send({ t: '_retry' }), start())));
    if (!won) addButton('Back', () => back());
  }
  function fail(why) {
    if (view !== 'play') return;
    if (myRole() === 0) send({ t: '_fail', why });
    finish(false, why);
  }

  function back(silent) {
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
      if (waiting && m.g === waiting) { send({ t: '_join' }); start(); }
      return;
    }
    if (!current || m.g !== current.id) return;
    if (m.t === '_leave') { if (view !== 'list') { back(true); session.ui.toast?.('Your partner left the game.'); } return; }
    if (m.t === '_retry' && view === 'over') return start();
    if (m.t === '_win') return finish(true);
    if (m.t === '_fail') return finish(false, m.why);
    if (view === 'play') inst?.msg?.(m);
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

  const toCanvas = (e) => { const r = canvas.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; };
  canvas.addEventListener('pointerdown', (e) => { if (view === 'play') { canvas.setPointerCapture(e.pointerId); inst?.pointer?.('down', ...toCanvas(e)); } });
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
    if (view === 'play' && inst) {
      inst.tick?.(dt);
      inst.draw(g);
      if (!session.remotes.size) { back(true); session.ui.toast?.('Your partner went offline.'); }
    }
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
