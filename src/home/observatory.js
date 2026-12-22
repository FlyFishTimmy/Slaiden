// The Old Observatory: the long goal at the far end of the Whispering Woods.
// It starts as an overgrown ruin. You restore it together in five stages, each
// asking for a Home Level, coins, wood and something you've achieved (full
// tanks, animal friends, a month of watering Our Tree). Restored, its
// telescope is for two: once a day, when you're both beside it, you look up
// together and a new star appears in your own sky. Stars make constellations;
// finishing one gives a reward, and the last one is a heart.
//
// Save: 'observatory' → `s1`…`s5` = { by, at } (stages built);
// 'stars' → day = { at, by } (one star per shared day);
// 'skyprize' → `c<i>` = { by, at } (each constellation's reward, once).

import { homeLevel, bondHearts, todayKey } from '../core/catalog.js';
import { waterOpen, tankComplete } from '../fishing/aquarium.js';
import { metSpecies } from '../pets/book.js';
import { treeState } from './ourtree.js';
import { FOREST } from '../maps/forest.js';

// Where it stands (valley coordinates, by the middle of its base).
export const OBS = { x: FOREST.X0 + FOREST.OBS, y: 100 };
export const OBS_SOLID = { x: OBS.x - 21, y: OBS.y - 10, w: 42, h: 10 };
export const OBS_CLEAR = { x: OBS.x - 30, y: OBS.y - 62, w: 60, h: 78 }; // nothing gets placed on top of it
const STAND = { x: OBS.x, y: OBS.y + 7 };   // where you stand to use it (in front of the steps)

const need = (label, ok, have) => ({ label, ok: !!ok, have });
export const BUILD = [
  { name: 'Clear the steps', level: 5, coins: 800, wood: 10, story: 'Pull the vines away and clear the old stone steps.', needs: () => [] },
  { name: 'Mend the walls', level: 7, coins: 2000, wood: 12, story: 'Stack the fallen stones back into a tower.', needs: (s) => [need('The sea gate is open (River tank full)', waterOpen(s, 'sea'))] },
  { name: 'Raise the dome', level: 9, coins: 4000, wood: 18, story: 'A round copper roof that opens to the sky.', needs: (s) => { const n = metSpecies(s).size; return [need('Meet 16 kinds of animals', n >= 16, `${Math.min(n, 16)} / 16`)]; } },
  { name: 'Build the telescope', level: 11, coins: 7000, wood: 0, story: 'The great brass telescope, polished and pointed up.', needs: (s) => { const h = s.list('pets').filter((p) => bondHearts(p) >= 5).length; return [need('Every sea fish in the Sea tank', tankComplete(s, 'sea')), need('Three pets at ♥5', h >= 3, `${Math.min(h, 3)} / 3`)]; } },
  { name: 'First light', level: 12, coins: 0, wood: 0, story: 'Light the lamps and look up, together.', needs: (s, me) => { const t = treeState(s, me); return [need('Our Tree in blossom (30 days of watering it together)', t.stage >= 5, `${Math.min(t.count, 30)} / 30 days`)]; } },
];
export const DONE = BUILD.length;

/** Stages built so far (0 = the ruin, DONE = restored). */
export function obsStage(store) {
  let n = 0;
  while (n < DONE && store.get('observatory', `s${n + 1}`)) n++;
  return n;
}

/** The next stage and what it still needs: { stage, rows: [{ label, ok, have }], can }, or null when restored. */
export function nextStage(store, me) {
  const i = obsStage(store);
  if (i >= DONE) return null;
  const b = BUILD[i], lvl = homeLevel(store);
  const rows = [need(`Home Level ${b.level}`, lvl >= b.level, `Level ${lvl}`)];
  if (b.coins) rows.push(need(`${b.coins.toLocaleString()} coins`, store.balance('coins') >= b.coins, store.balance('coins').toLocaleString()));
  if (b.wood) rows.push(need(`${b.wood} wood`, store.balance('wood') >= b.wood, `${store.balance('wood')}`));
  rows.push(...b.needs(store, me));
  return { stage: i, b, rows, can: rows.every((r) => r.ok) };
}

/** Builds the next stage. Returns { built } or { error }. Run inside session.atomic. */
export function buildStage(session) {
  const { store } = session, me = session.profile.name || 'Someone';
  const n = nextStage(store, me);
  if (!n) return { error: 'The observatory is already restored.' };
  if (!n.can) return { error: 'Not quite yet: check what it still needs.' };
  if (n.b.coins && !store.spend('coins', n.b.coins)) return { error: 'Not enough coins.' };
  if (n.b.wood && !store.spend('wood', n.b.wood)) { if (n.b.coins) store.add('coins', n.b.coins); return { error: 'Not enough wood.' }; }
  store.put('observatory', `s${n.stage + 1}`, { by: me, at: Date.now() });
  return { built: n.stage + 1 };
}

// ---------- the sky ----------
// Each constellation: stars (sky px, in a 160 × 90 sky) and the lines between them.
export const CONSTELLATIONS = [
  { name: 'The Two Fishes', at: [8, 10], stars: [[0, 4], [6, 0], [12, 4], [6, 8], [16, 14], [22, 10], [28, 14], [22, 18]], lines: [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4]] },
  { name: 'Mochi', at: [52, 10], stars: [[0, 8], [3, 2], [10, 0], [17, 2], [20, 8], [10, 11]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]] },
  { name: 'The Little House', at: [90, 6], stars: [[0, 7], [8, 0], [16, 7], [16, 17], [8, 17], [0, 17]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 2]] },
  { name: 'The Heart Tree', at: [128, 8], stars: [[8, 22], [8, 14], [2, 9], [4, 2], [8, 5], [12, 2], [14, 9]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 1]] },
  { name: 'The Paper Plane', at: [14, 50], stars: [[0, 7], [20, 0], [8, 9], [10, 15], [13, 6]], lines: [[0, 1], [1, 2], [2, 0], [2, 3], [1, 4]] },
  { name: 'The Long Road', at: [48, 60], stars: [[0, 12], [6, 7], [12, 9], [18, 4], [24, 6], [30, 1], [36, 4]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]] },
  { name: 'The Kite', at: [100, 44], stars: [[6, 0], [12, 7], [6, 16], [0, 7], [10, 24]], lines: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [2, 4]] },
  { name: 'Us', at: [130, 58], stars: [[8, 4], [4, 0], [0, 3], [1, 9], [8, 16], [15, 9], [16, 3], [12, 0]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0]] },
];
export const SKY_STARS = CONSTELLATIONS.reduce((a, c) => a + c.stars.length, 0);
export const SKY_PRIZE = { coins: 300, tokens: 3 }, LAST_PRIZE = { coins: 1000, tokens: 10 };

export const nightsTogether = (store) => store.list('stars').length;
/** Which constellations are finished, given n stars found. */
export function skyProgress(n) {
  let left = n;
  return CONSTELLATIONS.map((c) => { const found = Math.max(0, Math.min(c.stars.length, left)); left -= c.stars.length; return { ...c, found, done: found === c.stars.length }; });
}

/** Today's look at the stars. Returns { already } or { star, prizes: [index] }. Run inside session.atomic. */
export function gaze(session) {
  const { store } = session, day = todayKey(), me = session.profile.name || 'Someone';
  if (store.get('stars', day)) return { already: true };
  store.put('stars', day, { at: Date.now(), by: me });
  const n = nightsTogether(store), prizes = [];
  skyProgress(n).forEach((c, i) => {
    if (!c.done || store.get('skyprize', `c${i}`)) return;
    store.put('skyprize', `c${i}`, { by: me, at: Date.now() });
    const p = i === CONSTELLATIONS.length - 1 ? LAST_PRIZE : SKY_PRIZE;
    store.add('coins', p.coins);
    store.add('tokens', p.tokens);
    prizes.push(i);
  });
  return { star: n, prizes };
}

function rng(seed) {
  let s = seed;
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Paints the sky: found stars bright and joined up, the next ones faint. `glow` (0–1) brightens the newest star. */
export function drawSky(ctx, n, glow = 0) {
  const W = 160, H = 90;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#120f2e'); g.addColorStop(0.6, '#1f2350'); g.addColorStop(1, '#3a3270');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const r = rng(4242);
  for (let i = 0; i < 70; i++) { // the band of faint far stars
    const x = Math.floor(r() * W), y = Math.floor(H * 0.25 + (x / W) * H * 0.4 + (r() - 0.5) * 22);
    ctx.fillStyle = `rgba(200,210,255,${0.1 + r() * 0.2})`; ctx.fillRect(x, y, 1, 1);
  }
  for (let i = 0; i < 90; i++) { ctx.fillStyle = `rgba(255,255,255,${0.15 + r() * 0.35})`; ctx.fillRect(Math.floor(r() * W), Math.floor(r() * H), 1, 1); }
  const sky = skyProgress(n);
  let k = 0;
  const dot = (x, y, c, big) => { ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1); if (big) { ctx.fillRect(x - 1, y, 1, 1); ctx.fillRect(x + 1, y, 1, 1); ctx.fillRect(x, y - 1, 1, 1); ctx.fillRect(x, y + 1, 1, 1); } };
  const line = (a, b) => {
    const steps = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
    for (let s = 2; s < steps - 1; s += 2) { ctx.fillStyle = 'rgba(150,180,255,.45)'; ctx.fillRect(Math.round(a[0] + ((b[0] - a[0]) * s) / steps), Math.round(a[1] + ((b[1] - a[1]) * s) / steps), 1, 1); }
  };
  sky.forEach((c) => {
    const pts = c.stars.map(([x, y]) => [c.at[0] + x, c.at[1] + y]);
    for (const [a, b] of c.lines) if (a < c.found && b < c.found) line(pts[a], pts[b]);
    pts.forEach((p, i) => {
      k++;
      if (i < c.found) dot(p[0], p[1], k === n && glow > 0 ? `rgb(255,${230 + 25 * glow},${150 + 100 * glow})` : '#fff4c2', true);
      else if (c.found > 0 || (i === 0 && k === n + 1)) dot(p[0], p[1], 'rgba(255,255,255,.22)', false); // the one you're working on, faintly
    });
  });
}

// ---------- the building, stage by stage ----------
const OW = 56, OH = 68;
export function obsCanvas(stage) {
  const px = new Array(OW * OH).fill(null);
  const set = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < OW && y < OH) px[y * OW + x] = c; };
  const rect = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, c); };
  const r = rng(91 + stage);
  const ST = ['#ded3c4', '#c4b6a6', '#a49484', '#7f7064']; // stone, light to dark
  const OUT = '#4a3a4f';
  const stoneAt = (x, y, x0, x1) => { // round-tower shading, light from the left, with brick seams
    const t = (x - x0) / (x1 - x0);
    let c = t < 0.18 ? ST[0] : t < 0.6 ? ST[1] : t < 0.85 ? ST[2] : ST[3];
    if (y % 5 === 0 || (x + (Math.floor(y / 5) % 2) * 3) % 7 === 0) c = t < 0.6 ? ST[2] : ST[3];
    return c;
  };
  const base = OH - 1;
  // the platform and steps (always there, mossy until cleared)
  rect(4, base - 6, 48, 7, ST[2]);
  rect(4, base - 7, 48, 1, ST[1]);
  rect(20, base - 1, 16, 2, ST[0]); rect(22, base - 3, 12, 2, ST[1]); rect(24, base - 5, 8, 2, ST[0]);
  const wallTop = stage >= 2 ? base - 36 : base - 7;
  if (stage < 2) {
    // broken wall stubs
    for (let x = 8; x < 48; x++) {
      const h = 6 + Math.round(5 * Math.abs(Math.sin(x * 0.7)) + (x % 9 < 3 ? 6 : 0) + (stage ? 2 : 0));
      for (let y = base - 7 - h; y < base - 7; y++) if (x < 20 || x > 35) set(x, y, stoneAt(x, y, 8, 47));
      if (x < 20 || x > 35) set(x, base - 8 - h, OUT);
    }
  } else {
    // the round tower
    for (let x = 8; x < 48; x++) for (let y = wallTop; y < base - 6; y++) set(x, y, stoneAt(x, y, 8, 47));
    for (let y = wallTop; y < base - 6; y++) { set(7, y, OUT); set(48, y, OUT); }
    // arched door
    rect(24, base - 20, 8, 14, '#5c3a27'); rect(25, base - 22, 6, 2, '#5c3a27'); rect(26, base - 23, 4, 1, '#5c3a27');
    rect(27, base - 19, 2, 13, '#7a4e33'); set(30, base - 13, '#f2c14e');
    // windows
    const lit = stage >= 5;
    for (const [wx, wy] of [[13, wallTop + 8], [39, wallTop + 8], [13, wallTop + 20], [39, wallTop + 20]]) {
      rect(wx, wy, 4, 6, lit ? '#ffe08a' : '#3a3350'); rect(wx + 1, wy - 1, 2, 1, lit ? '#ffe08a' : '#3a3350');
      if (lit) { set(wx, wy, '#fff4c2'); set(wx + 1, wy, '#fff4c2'); }
    }
    rect(7, wallTop - 1, 42, 2, ST[3]); // the ledge under the dome
  }
  if (stage >= 3) {
    // the copper dome
    const cx = 27.5, cy = wallTop - 1, R = 21;
    for (let y = cy - R; y <= cy; y++) for (let x = cx - R; x <= cx + R; x++) {
      const d = Math.hypot(x - cx, (y - cy) * 1.05);
      if (d > R) continue;
      const t = (x - (cx - R)) / (2 * R);
      let c = d > R - 1.2 ? '#2f5f59' : t < 0.25 ? '#9fd8c8' : t < 0.65 ? '#6fb7a8' : '#4f8f84';
      if (Math.round(x) % 6 === 0 && d < R - 1) c = '#4f8f84';
      set(x, y, c);
    }
    // the slit: closed, then open with the telescope
    if (stage >= 4) {
      for (let y = cy - R + 1; y < cy - 2; y++) rect(30, y, 4, 1, '#1f2350');
      for (let i = 0; i < 18; i++) { const x = 30 + i * 0.75, y = cy - 8 - i; rect(x, y, 3, 3, i > 15 ? '#7f6a3a' : i % 4 === 0 ? '#c99a3e' : '#e8c06a'); }
      set(44, cy - 26, '#4a3a4f');
    } else for (let y = cy - R + 2; y < cy - 1; y++) set(32, y, '#2f5f59');
    if (stage >= 5) { // a star on top
      rect(27, cy - R - 5, 1, 5, '#7f7064');
      for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) set(27 + dx, cy - R - 7 + dy, '#ffe08a');
    }
  } else if (stage === 2) {
    // scaffolding where the dome will go
    for (const x of [10, 27, 45]) rect(x, wallTop - 12, 1, 12, '#a0704a');
    rect(9, wallTop - 10, 38, 1, '#a0704a');
  }
  if (stage === 0) {
    // the old dome, fallen and leaning on its side; rubble and vines everywhere
    for (let y = 0; y < 12; y++) for (let x = 0; x < 16; x++) if (Math.hypot(x - 8, (y - 12) * 1.3) < 9 && Math.hypot(x - 8, (y - 12) * 1.3) > 6) set(38 + x, base - 20 + y, y < 5 ? '#6fb7a8' : '#4f8f84');
    for (let i = 0; i < 16; i++) { const x = 6 + r() * 44, y = base - 8 - r() * 6; rect(x, y, 2 + Math.floor(r() * 2), 2, ST[Math.floor(r() * 3) + 1]); }
  }
  if (stage <= 1) {
    // vines and bushes (fewer once the steps are cleared)
    for (let i = 0; i < (stage ? 10 : 34); i++) {
      const x = 6 + r() * 44, y = base - 8 - r() * 16;
      set(x, y, r() < 0.5 ? '#5aa560' : '#3f8048'); set(x, y + 1, '#3f8048');
    }
    for (const bx of stage ? [6, 49] : [6, 18, 36, 49]) for (let y = -4; y <= 0; y++) for (let x = -4; x <= 4; x++) if (x * x + y * y * 2 < 18) set(bx + x, base - 6 + y, (x + y) % 3 ? '#4f8f45' : '#6cb85c');
  }
  if (stage === 1) { // a neat pile of wood and a wheelbarrow of stones
    for (let i = 0; i < 3; i++) rect(44, base - 9 - i * 2, 7, 2, i % 2 ? '#8a5a3c' : '#a0704a');
    rect(5, base - 10, 7, 3, ST[2]); rect(6, base - 11, 5, 1, ST[1]);
  }
  if (stage >= 5) { // lanterns by the door
    for (const lx of [19, 36]) { rect(lx, base - 14, 1, 7, '#4a3a4f'); rect(lx - 1, base - 17, 3, 3, '#ffcf6e'); set(lx, base - 16, '#fff4c2'); }
  }
  const c = document.createElement('canvas');
  c.width = OW; c.height = OH;
  const ctx = c.getContext('2d');
  px.forEach((col, i) => { if (col) { ctx.fillStyle = col; ctx.fillRect(i % OW, (i / OW) | 0, 1, 1); } });
  return c;
}

// ---------- in the valley ----------
/** Adds the observatory to the valley scene. Returns { update, near, use, tap, solid }. */
export function addObservatory(scene) {
  const { session } = scene, { store } = session;
  const $ = (id) => document.getElementById(id);
  const img = scene.add.image(OBS.x, OBS.y + 1, '__DEFAULT').setOrigin(0.5, 1).setDepth(OBS.y);
  let shown = -1, wants = false;
  const prompt = scene.makeDynamicPrompt(OBS.x, OBS.y - 72, () => (near() ? use() : walkTo()));
  const near = () => Math.hypot(scene.me.container.x - STAND.x, scene.me.container.y - STAND.y) < 22;
  const walkTo = () => { scene.walkPath(scene.findPath(STAND, scene.cameras.main.getBounds().width, scene.cameras.main.getBounds().height)); wants = true; };
  const partnerHere = () => [...(scene.actors?.values() || [])].some((a) => a.container && Math.hypot(a.container.x - STAND.x, a.container.y - STAND.y) < 40);

  function use() {
    if (obsStage(store) >= DONE) return stargaze();
    openPanel();
  }

  // the restoring panel
  const panel = $('obs-panel'), body = $('obs-body');
  function renderPanel() {
    if (panel.hidden) return;
    body.innerHTML = '';
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; body.append(e); return e; };
    const st = obsStage(store), n = nextStage(store, session.profile.name || 'You');
    el('p', 'bag-aquarium', st === 0 ? 'An old observatory, lost in the woods. Restore it together, and one day you can look at the stars through its telescope, side by side.' : `${st} of ${DONE} stages restored.`);
    const steps = el('div', 'obs-steps');
    BUILD.forEach((b, i) => { const s = document.createElement('span'); s.className = i < st ? 'done' : i === st ? 'now' : ''; s.textContent = `${i < st ? '✓' : i + 1} ${b.name}`; steps.append(s); });
    if (!n) return;
    el('h3', 'help-title', `Next: ${n.b.name}`);
    el('p', 'bag-sub', n.b.story);
    const list = el('ul', 'obs-needs');
    for (const row of n.rows) {
      const li = document.createElement('li');
      li.className = row.ok ? 'ok' : '';
      li.textContent = `${row.ok ? '✓' : '○'} ${row.label}${!row.ok && row.have ? ` · ${row.have}` : ''}`;
      list.append(li);
    }
    const btn = el('button', 'btn primary', n.can ? `Restore: ${n.b.name}` : 'Not yet');
    btn.type = 'button';
    btn.disabled = !n.can;
    btn.onclick = () => Promise.resolve(session.atomic(() => buildStage(session))).then((res) => {
      if (res?.error) return session.ui.toast?.(res.error);
      renderPanel();
    });
  }
  const openPanel = () => { panel.hidden = false; session.typing = true; renderPanel(); $('obs-close').focus(); };
  const closePanel = () => { panel.hidden = true; session.typing = false; };
  $('obs-close').onclick = closePanel;
  panel.addEventListener('click', (e) => { if (e.target === panel) closePanel(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) closePanel(); });
  store.onChange(renderPanel);

  // the sky
  const sky = $('sky'), canvas = $('sky-canvas'), cap = $('sky-caption'), list = $('sky-list');
  let anim = null;
  function showSky(newStar) {
    const n = nightsTogether(store), ctx = canvas.getContext('2d');
    canvas.width = 160; canvas.height = 90;
    sky.hidden = false;
    session.typing = true;
    const t0 = performance.now();
    clearInterval(anim);
    const frame = () => { const t = (performance.now() - t0) / 1600; drawSky(ctx, n, newStar ? Math.max(0, Math.sin(Math.min(1, t) * Math.PI)) : 0); if (t > 1) clearInterval(anim); };
    frame();
    anim = setInterval(frame, 50);
    const prog = skyProgress(n), cur = prog.find((c) => !c.done);
    cap.textContent = `${n} night${n === 1 ? '' : 's'} under the stars together${n >= SKY_STARS ? '. Your sky is complete 💕' : cur ? ` · next: ${cur.name} (${cur.found} / ${cur.stars.length})` : ''}`;
    list.innerHTML = '';
    for (const c of prog) { const s = document.createElement('span'); s.className = c.done ? 'done' : ''; s.textContent = c.done ? `✦ ${c.name}` : c.found ? `${c.name} ${c.found}/${c.stars.length}` : '???'; list.append(s); }
  }
  const closeSky = () => { sky.hidden = true; session.typing = false; clearInterval(anim); };
  $('sky-close').onclick = closeSky;
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sky.hidden) closeSky(); });

  function stargaze() {
    if (store.get('stars', todayKey())) { showSky(false); return session.ui.toast?.('You found today\u2019s star together. Another one tomorrow ✨'); }
    if (!partnerHere()) {
      showSky(false);
      return session.ui.toast?.(`The telescope is for two: look up together when ${session.remotes.values().next().value?.name || 'your partner'} is here beside you.`);
    }
    Promise.resolve(session.atomic(() => gaze(session))).then((res) => {
      if (!res || res.already) return showSky(false);
      showSky(true);
      session.sfx?.('sparkle');
      for (const i of res.prizes) {
        const p = i === CONSTELLATIONS.length - 1 ? LAST_PRIZE : SKY_PRIZE;
        session.ui.toast?.(`✦ You finished ${CONSTELLATIONS[i].name}! +${p.coins} coins, +${p.tokens} tokens`);
        session.sfx?.('fanfare', 2);
      }
    });
  }
  // When your partner looks up beside you, the sky opens for you too.
  let lastNights = nightsTogether(store);
  store.onChange(() => {
    const n = nightsTogether(store);
    if (n > lastNights && sky.hidden && near() && scene.scene.isActive()) showSky(true);
    lastNights = n;
  });

  function update() {
    const st = obsStage(store);
    if (st !== shown) {
      const key = `observatory_${st}`;
      if (!scene.textures.exists(key)) scene.textures.addCanvas(key, obsCanvas(st));
      img.setTexture(key);
      if (shown >= 0 && st > shown) {
        session.sfx?.('fanfare', 2);
        session.ui.toast?.(st >= DONE ? '🔭 The observatory is restored! Look at the stars together at the telescope.' : `🔭 Observatory: ${BUILD[st - 1].name}, done!`);
        scene.cameras.main.shake(200, 0.002);
      }
      shown = st;
    }
    const isNear = near();
    if (isNear) prompt.set(st >= DONE ? (store.get('stars', todayKey()) ? '🔭 Our sky · Space' : '🔭 Look at the stars together · Space') : st === 0 ? '🔭 Old Observatory · Space' : `🔭 Observatory · ${st}/${DONE} · Space`);
    prompt.chip.setVisible(isNear && !session.deco?.active);
    if (wants && !scene.moveTarget) { wants = false; if (isNear) use(); }
  }

  const tap = (x, y) => {
    if (Math.abs(x - OBS.x) < 26 && y > OBS.y - 62 && y < OBS.y + 4) { if (near()) use(); else walkTo(); return true; }
    return false;
  };
  return { update, near, use, tap, prompt, cancel: () => { wants = false; } };
}
