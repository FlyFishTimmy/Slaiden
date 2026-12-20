// The garden in the valley: plant seeds in your plots, they grow on the shared
// clock (so they grow while you're away), then harvest them to sell or to feed
// your pets. Each planted plot is an entity in the shared save.

import { CROPS, HARVEST, plotCount, homeLevel, gainXp, XP } from './catalog.js';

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

export function plant(session, i, crop) {
  const { store } = session, c = CROPS[crop];
  if (i >= plotCount(store)) return { error: 'Buy more plots in the Shop.' };
  if (plotData(store, i)) return { error: 'Something is already growing there.' };
  if (homeLevel(store) < c.level) return { error: `${c.name} seeds unlock at Home Level ${c.level}.` };
  if (!store.spend('coins', c.seed)) return { error: `${c.name} seeds cost ${c.seed} coins.` };
  store.put('plots', `p${i}`, { crop, at: Date.now(), by: session.profile.name || 'Someone' });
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

// ---------- seed picker ----------
export function setupGarden(session) {
  const panel = $('garden-panel'), list = $('garden-list');
  let plot = 0;
  function render() {
    list.innerHTML = '';
    const level = homeLevel(session.store), coins = session.store.balance('coins');
    for (const [id, c] of Object.entries(CROPS)) {
      const locked = level < c.level;
      const row = document.createElement('div');
      row.className = `egg-row${locked ? ' locked' : ''}`;
      const info = document.createElement('div');
      info.className = 'bag-info';
      const name = document.createElement('div');
      name.className = 'bag-name';
      name.textContent = c.name;
      const sub = document.createElement('div');
      sub.className = 'bag-sub';
      sub.textContent = locked ? `Unlocks at Home Level ${c.level}.` : `Grows in ${c.min} min · gives ${HARVEST} · sells for ${c.value} each`;
      info.append(name, sub);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn small primary';
      btn.textContent = locked ? `🔒 Lv ${c.level}` : `${c.seed} 🪙`;
      btn.disabled = locked || coins < c.seed;
      btn.onclick = () => {
        const res = plant(session, plot, id);
        if (res.error) return session.ui.toast?.(res.error);
        close();
        session.ui.toast?.(`Planted ${c.name.toLowerCase()} seeds. Ready in ${c.min} minutes!`);
      };
      row.append(cropCanvas(id, 4), info, btn);
      list.append(row);
    }
  }
  const open = (i) => { plot = i; panel.hidden = false; session.typing = true; render(); $('garden-close').focus(); };
  const close = () => { panel.hidden = true; session.typing = false; };
  $('garden-close').onclick = close;
  panel.addEventListener('click', (e) => { if (e.target === panel) close(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) close(); });
  session.garden = { open, close };
}
