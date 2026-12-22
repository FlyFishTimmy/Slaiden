// The garden at Meadow Farm (west of the valley): plant seeds in your plots,
// they grow on the shared clock (so they grow while you're away), then harvest
// them to sell, cook or feed your pets. Seasonal crops only plant in their
// season (or in the greenhouse); now and then a harvest comes in golden. The
// Crop Log keeps track of everything you've grown. Each planted plot is an
// entity in the shared save ('plots' → p0…p11); the log is 'croplog' → crop id.

import { CROPS, HARVEST, GOLDEN, CROP_LOG_REWARD, plotCount, homeLevel, gainXp, XP, hasGreenhouse, isWild } from '../core/catalog.js';
import { seasonName } from '../core/lighting.js';

const $ = (id) => document.getElementById(id);

// Plot centres in the valley's garden patch (x 8–44, y 134–176), in unlock order.
export { FARM_PLOTS as PLOTS } from '../maps/farm.js';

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
  const why = cantPlant(store, crop);
  if (why) return { error: why };
  if (!store.spend(`seed_${crop}`, 1)) return { error: `You have no ${c.name.toLowerCase()} seeds. Posy sells them in town!` };
  store.put('plots', `p${i}`, { crop, at: Date.now(), by: session.profile.name || 'Someone' });
  return { ok: true };
}

export function buySeeds(session, crop, n) {
  const { store } = session, c = CROPS[crop];
  if (isWild(crop)) return { error: `${c.name} seeds can't be bought: pets find them on adventures.` };
  if (homeLevel(store) < c.level) return { error: `${c.name} seeds unlock at Home Level ${c.level}.` };
  if (!store.spend('coins', c.seed * n)) return { error: `That's ${c.seed * n} coins.` };
  store.add(`seed_${crop}`, n);
  return { ok: true };
}

/** Why a seed can't go in the ground right now (out of season), or null. */
export function cantPlant(store, crop) {
  const c = CROPS[crop];
  if (c.season && c.season !== seasonName() && !hasGreenhouse(store)) return `${c.name} only grows in ${c.season} (it's ${seasonName()} now). The greenhouse at the farm grows it any time.`;
  return null;
}

/** XP for a harvest grows with the crop's growing time, so twelve plots of quick carrots aren't an XP farm. */
export const harvestXp = (crop) => 2 + Math.round(CROPS[crop].min / 3);

/** Harvest a ready plot: { crop, golden, isNew } or null. */
export function harvest(session, i) {
  const { store } = session, p = plotData(store, i);
  if (!p || !growth(p).ready) return null;
  store.remove('plots', `p${i}`);
  const golden = Math.random() < GOLDEN.chance;
  if (golden) { store.add(`gold_${p.crop}`, 1); store.add(`crop_${p.crop}`, HARVEST - 1); } else store.add(`crop_${p.crop}`, HARVEST);
  const log = store.get('croplog', p.crop) || {};
  const isNew = !log.grown;
  // XP for a new kind of crop (like a new fish in a tank) and a first golden one; a little for every harvest
  gainXp(store, harvestXp(p.crop) + (isNew ? XP.newKind : 0) + (golden && !log.golden ? 10 : 0));
  if (isNew || (golden && !log.golden)) store.put('croplog', p.crop, { grown: true, golden: !!(log.golden || golden), at: log.at || Date.now() });
  checkCropLog(session);
  return { crop: p.crop, golden, isNew };
}

export const cropLogCount = (store) => {
  const all = Object.keys(CROPS), log = all.map((id) => store.get('croplog', id) || {});
  return { all: all.length, grown: log.filter((l) => l.grown).length, golden: log.filter((l) => l.golden).length };
};

/** Pays the Crop Log's rewards once each (every crop grown; a golden one of each). */
export function checkCropLog(session) {
  const { store } = session, n = cropLogCount(store);
  for (const k of ['grown', 'golden']) {
    if (n[k] < n.all || store.get('croprewards', k)) continue;
    const r = CROP_LOG_REWARD[k];
    store.put('croprewards', k, { at: Date.now() });
    store.add('coins', r.coins);
    store.add('tokens', r.tokens);
    store.add(`furn_${r.item}`, 1);
    gainXp(store, 250);
    session.ui.toast?.(`🌾 ${r.text} +${r.coins} coins, +${r.tokens} tokens, and a gift for the farm!`);
    session.music?.jingle?.();
  }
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
  potato: ['.l.l.', '..g..', '.ppp.', 'pPppp', 'ppPpp', '.ppp.'],
  wheat: ['h.h.h', 'hHhHh', '.hgh.', '.ghg.', '..g..', '..g..'],
  tomato: ['.lgl.', '.ttt.', 'ttwtt', 'ttttt', 'ttttt', '.ttt.'],
  blueberry: ['..l..', '.lgl.', 'uu.uu', 'uwuuw', 'uuUuu', '.u.u.'],
  peapod: ['l...l', '.lgl.', 'eeeee', 'elele', 'eeeee', '.e.e.'],
  melon: ['..l...', '.lg...', '.nNnN.', 'nNnNnN', 'nNnNnN', '.nNnN.'],
  cranberry: ['.l.l.', 'lglgl', 'c.c.c', 'cwccw', '.c.c.', 'c.c.c'],
  frostmint: ['f.F.f', 'fFfFf', '.fff.', 'FfgfF', '.fgf.', '..g..'],
  crystalroot: ['..l..', '.lgl.', '..x..', '.xXx.', 'xXxXx', '.xXx.', '..x..'],
  stardrop: ['..g..', '.gl..', '.ddd.', 'dDddd', 'ddDdd', 'dddDd', '.ddd.'],
};
const PAL = {
  k: '#c98a4b', K: '#8a5432', B: '#5a8fd6', b: '#7fb3ff', l: '#7cc461', g: '#4f8f45', o: '#ff9f45', r: '#ff5a6e', w: '#fff6ea', y: '#f2a93b', m: '#9f8fff', s: '#fff3b0',
  p: '#c9a06a', P: '#9a7448', h: '#f2c46d', H: '#d9a040', t: '#ff6a5a', u: '#5a7fe0', U: '#3f5fc0', e: '#b5e88f', n: '#57a254', N: '#3f7f47',
  c: '#c0304a', f: '#9fe0d8', F: '#e8fbff', x: '#b9a8e6', X: '#e6dcff', d: '#ffd27f', D: '#fff3b0',
};
// Golden crops: everything but the leaves turns to gold.
const LIGHT = new Set(['w', 's', 'F', 'X', 'D', 'b', 'e']), DARK = new Set(['P', 'H', 'U', 'N', 'K', 'c', 'B']);
const GOLD_PAL = Object.fromEntries(Object.keys(PAL).map((k) => [k, k === 'l' || k === 'g' ? PAL[k] : LIGHT.has(k) ? '#fff6c9' : DARK.has(k) ? '#e0a83a' : '#ffd27f']));
function rowsCanvas(rows, pal = PAL) {
  const c = document.createElement('canvas');
  c.width = rows[0].length; c.height = rows.length;
  const ctx = c.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) { ctx.fillStyle = pal[ch]; ctx.fillRect(x, y, 1, 1); } }));
  return c;
}
export function cropTexture(scene, crop, stage) {
  const key = stage < 2 ? `crop_stage_${stage}` : `crop_${crop}`;
  if (!scene.textures.exists(key)) scene.textures.addCanvas(key, rowsCanvas(stage < 2 ? STAGE_ROWS[stage] : READY[crop]));
  return key;
}
export function cropCanvas(crop, scale = 4, golden = false) {
  const src = rowsCanvas(READY[crop], golden ? GOLD_PAL : PAL);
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
      ? `Crops grow even while you're away. Sell them, cook them or feed them to your pets. It's ${seasonName()}.`
      : "You don't have any seeds yet. The seed cart by the greenhouse sells them (and Posy in town)!";
    for (const id of have) {
      const c = CROPS[id], why = cantPlant(store, id);
      list.append(rowFor(id, why ? `${store.balance(`seed_${id}`)} seeds · ${c.season} only (build the greenhouse to grow it any time)` : `${store.balance(`seed_${id}`)} seeds · grows in ${c.min} min · gives ${HARVEST}${c.season ? ` · ${c.season} crop` : ''}`, [button(why ? `${c.season}` : 'Plant', () => session.atomic(() => {
        const res = plant(session, plot, id);
        if (res.error) return session.ui.toast?.(res.error);
        close();
        session.ui.toast?.(`Planted ${c.name.toLowerCase()} seeds. Ready in ${c.min} minutes!`);
      }), !!why)]));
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
    const season = seasonName(), gh = hasGreenhouse(store);
    for (const [id, c] of Object.entries(CROPS)) {
      if (c.wild) continue; // pets bring these back from adventures
      const locked = level < c.level;
      const buy = (n) => () => session.atomic(() => { const res = buySeeds(session, id, n); if (res.error) session.ui.toast?.(res.error); else session.ui.toast?.(`+${n} ${c.name.toLowerCase()} seed${n > 1 ? 's' : ''}`); });
      const when = c.season ? (c.season === season ? ` · 🌱 ${c.season} crop, in season now!` : ` · ${c.season} crop${gh ? ' (the greenhouse grows it now)' : ''}`) : '';
      const row = rowFor(id, locked ? `Unlocks at Home Level ${c.level}.${c.season ? ` A ${c.season} crop.` : ''}` : `${c.seed} coins each · you have ${store.balance(`seed_${id}`)} · sells for ${c.value} · ${c.min} min${when}`,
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
