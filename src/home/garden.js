// The garden in the valley: plant seeds in your plots, they grow on the shared
// clock (so they grow while you're away), then harvest them to sell or to feed
// your pets. Each planted plot is an entity in the shared save.

import { CROPS, HARVEST, plotCount, homeLevel, gainXp, XP } from '../core/catalog.js';

const $ = (id) => document.getElementById(id);

// Plot centres in the valley's garden patch (x 8–44, y 134–176), in unlock order.
export const PLOTS = [
  { x: 17, y: 142 }, { x: 35, y: 142 },
  { x: 17, y: 155 }, { x: 35, y: 155 },
  { x: 17, y: 168 }, { x: 35, y: 168 },
];

export const plotData = (store, i) => {
  const p = store.get('plots', `p${i}`);
  return p && CROPS[p.crop] ? p : null;
};

export function growth(p, now = Date.now()) {
  const total = CROPS[p.crop].min * 60 * 1000;
  const left = Math.max(0, p.at + total - now);
  return { left, ready: left === 0, stage: left === 0 ? 2 : (now - p.at) / total < 0.5 ? 0 : 1 };
}

/** Plant a seed you're carrying (buy seeds from Posy in town). */
export function plant(session, i, crop) {
  const { store } = session, c = CROPS[crop];
  if (i >= plotCount(store)) return { error: 'Buy more plots in the Shop.' };
  if (plotData(store, i)) return { error: 'Something is already growing there.' };
  if (!store.spend(`seed_${crop}`, 1)) return { error: `You have no ${c.name.toLowerCase()} seeds. Posy sells them in town!` };
  store.put('plots', `p${i}`, { crop, at: Date.now(), by: session.profile.name || 'Someone' });
  return { ok: true };
}

export function buySeeds(session, crop, n) {
  const { store } = session, c = CROPS[crop];
  if (homeLevel(store) < c.level) return { error: `${c.name} seeds unlock at Home Level ${c.level}.` };
  if (!store.spend('coins', c.seed * n)) return { error: `That's ${c.seed * n} coins.` };
  store.add(`seed_${crop}`, n);
  return { ok: true };
}

export function harvest(session, i) {
  const { store } = session, p = plotData(store, i);
  if (!p || !growth(p).ready) return null;
  store.remove('plots', `p${i}`);
  store.add(`crop_${p.crop}`, HARVEST);
  gainXp(store, XP.harvest);
  return p.crop;
}

// ---------- crop art: sprout, growing, ready ----------
const STAGE_ROWS = [
  ['.....', '..l..', '.lgl.', '..g..'],
  ['.l.l.', 'lglgl', '.ggg.', '..g..', '..g..'],
];
const READY = {
  carrot: ['.l.l.', '.lgl.', '.ooo.', 'ooooo', '.ooo.', '..o..'],
  strawberry: ['l.l.l', '.lgl.', 'rrlrr', 'rwrrr', 'rrrwr', '.rrr.', '..r..'],
  pumpkin: ['...g..', '..gl..', '.oyoo.', 'oyoyoo', 'oyoyoo', '.oooo.'],
  moonberry: ['..l..', '.lgl.', 'mm.mm', 'mwmmw', 'mmmmm', '.m.m.', '..s..'],
  kibble: ['.kKkKk.', 'kKkKkKk', 'BBBBBBB', 'BbbbbbB', '.BBBBB.'],
};
const PAL = { k: '#c98a4b', K: '#8a5432', B: '#5a8fd6', b: '#7fb3ff', l: '#7cc461', g: '#4f8f45', o: '#ff9f45', r: '#ff5a6e', w: '#fff6ea', y: '#f2a93b', m: '#9f8fff', s: '#fff3b0' };
function rowsCanvas(rows) {
  const c = document.createElement('canvas');
  c.width = rows[0].length; c.height = rows.length;
  const ctx = c.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (PAL[ch]) { ctx.fillStyle = PAL[ch]; ctx.fillRect(x, y, 1, 1); } }));
  return c;
}
export function cropTexture(scene, crop, stage) {
  const key = stage < 2 ? `crop_stage_${stage}` : `crop_${crop}`;
  if (!scene.textures.exists(key)) scene.textures.addCanvas(key, rowsCanvas(stage < 2 ? STAGE_ROWS[stage] : READY[crop]));
  return key;
}
export function cropCanvas(crop, scale = 4) {
  const src = rowsCanvas(READY[crop]);
  const c = document.createElement('canvas');
  c.width = src.width * scale; c.height = src.height * scale;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src, 0, 0, c.width, c.height);
  return c;
}

// ---------- panels: planting at a plot, and Posy's seed shop ----------
function rowFor(id, sub, btns) {
  const row = document.createElement('div');
  row.className = 'egg-row';
  const info = document.createElement('div');
  info.className = 'bag-info';
  const name = document.createElement('div');
  name.className = 'bag-name';
  name.textContent = CROPS[id].name;
  const s = document.createElement('div');
  s.className = 'bag-sub';
  s.textContent = sub;
  info.append(name, s);
  row.append(cropCanvas(id, 4), info, ...btns);
  return row;
}
const button = (label, onClick, disabled, primary = true) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `btn small${primary ? ' primary' : ''}`;
  b.textContent = label;
  b.disabled = !!disabled;
  b.onclick = onClick;
  return b;
};

export function setupGarden(session) {
  const panel = $('garden-panel'), list = $('garden-list');
  let plot = 0;
  function render() {
    list.innerHTML = '';
    const { store } = session;
    const have = Object.keys(CROPS).filter((id) => store.balance(`seed_${id}`) > 0);
    $('garden-note').textContent = have.length
      ? "Crops grow even while you're away. Sell them or feed them to your pets."
      : "You don't have any seeds yet. Posy sells them in town, up the stairs at the top of the valley!";
    for (const id of have) {
      const c = CROPS[id];
      list.append(rowFor(id, `${store.balance(`seed_${id}`)} seeds · grows in ${c.min} min · gives ${HARVEST}`, [button('Plant', () => session.atomic(() => {
        const res = plant(session, plot, id);
        if (res.error) return session.ui.toast?.(res.error);
        close();
        session.ui.toast?.(`Planted ${c.name.toLowerCase()} seeds. Ready in ${c.min} minutes!`);
      }))]));
    }
  }
  const open = (i) => { plot = i; panel.hidden = false; session.typing = true; render(); $('garden-close').focus(); };
  const close = () => { panel.hidden = true; session.typing = false; };
  $('garden-close').onclick = close;
  panel.addEventListener('click', (e) => { if (e.target === panel) close(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) close(); });
  session.garden = { open, close };
  // A little welcome gift so the garden can start right away.
  if (!session.store.get('flags', 'starter_seeds')) { session.store.put('flags', 'starter_seeds', { at: Date.now() }); session.store.add('seed_carrot', 3); }

  // Posy's seed shop (in town)
  const sp = $('seeds-panel'), sl = $('seeds-list');
  function renderShop() {
    if (sp.hidden) return;
    sl.innerHTML = '';
    const { store } = session, level = homeLevel(store), coins = store.balance('coins');
    $('seeds-coins').textContent = `${coins.toLocaleString()} coins`;
    for (const [id, c] of Object.entries(CROPS)) {
      const locked = level < c.level;
      const buy = (n) => () => session.atomic(() => { const res = buySeeds(session, id, n); if (res.error) session.ui.toast?.(res.error); else session.ui.toast?.(`+${n} ${c.name.toLowerCase()} seed${n > 1 ? 's' : ''}`); });
      const row = rowFor(id, locked ? `Unlocks at Home Level ${c.level}.` : `${c.seed} coins each · you have ${store.balance(`seed_${id}`)} · sells for ${c.value}`,
        locked ? [button(`🔒 Lv ${c.level}`, null, true)] : [button(`1 · ${c.seed} 🪙`, buy(1), coins < c.seed, false), button(`5 · ${c.seed * 5} 🪙`, buy(5), coins < c.seed * 5)]);
      if (locked) row.classList.add('locked');
      sl.append(row);
    }
  }
  session.store.onChange(renderShop);
  const openShop = () => { sp.hidden = false; session.typing = true; renderShop(); $('seeds-close').focus(); };
  const closeShop = () => { sp.hidden = true; session.typing = false; };
  $('seeds-close').onclick = closeShop;
  sp.addEventListener('click', (e) => { if (e.target === sp) closeShop(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sp.hidden) closeShop(); });
  session.seedShop = { open: openShop, close: closeShop };
}
