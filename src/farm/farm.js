// Meadow Farm's panels and the kitchen: building the greenhouse, the Crop Log
// (every crop you've grown, and the golden ones), cooking at the Cozy Stove in
// the cottage kitchen, and sharing a meal together.
//
// Save: 'upgrades' → greenhouse; 'croplog' → crop id = { grown, golden };
// 'cookbook' → dish id = { at, by }; 'meals' → day = { n }; counters dish_<id>.

import { CROPS, RECIPES, GOLDEN, GREENHOUSE, COOKBOOK_REWARD, CROP_LOG_REWARD, MEALS_PER_DAY, MEAL_XP, XP, homeLevel, gainXp, hasGreenhouse, todayKey, isWild } from '../core/catalog.js';
import { FISH } from '../fishing/fishing.js';
import { cropCanvas, cropLogCount } from '../home/garden.js';
import { seasonName } from '../core/lighting.js';

const $ = (id) => document.getElementById(id);
const SEASON_ICON = { Spring: '🌸', Summer: '☀️', Fall: '🍂', Winter: '❄️' };

// ---------- the greenhouse ----------
export function buildGreenhouse(session) {
  const { store } = session, G = GREENHOUSE;
  if (hasGreenhouse(store)) return { error: 'The greenhouse is already built.' };
  if (homeLevel(store) < G.level) return { error: `The ${G.name} needs Home Level ${G.level}.` };
  if (store.balance('wood') < G.wood) return { error: `You need ${G.wood} wood (you have ${store.balance('wood')}). Chop trees in the woods east of the valley!` };
  if (!store.spend('coins', G.price)) return { error: `You need ${G.price} coins.` };
  store.spend('wood', G.wood);
  store.put('upgrades', 'greenhouse', { by: session.profile.name || 'Someone', at: Date.now() });
  gainXp(store, XP.build);
  return { ok: true };
}

// ---------- cooking ----------
const ingKey = (k) => (k.startsWith('fish_') ? k : `crop_${k}`);
export const ingName = (k) => (k.startsWith('fish_') ? FISH[k.slice(5)]?.name : CROPS[k]?.name) || k;
/** What's missing for a dish: [] when you can cook it. */
export function missingFor(store, id) {
  return Object.entries(RECIPES[id].needs).filter(([k, n]) => store.balance(ingKey(k)) < n).map(([k]) => k);
}

export function cook(session, id) {
  const { store } = session, r = RECIPES[id];
  if (!r) return { error: 'No such dish.' };
  if (homeLevel(store) < r.level) return { error: `${r.name} needs Home Level ${r.level}.` };
  if (missingFor(store, id).length) return { error: `You need ${Object.entries(r.needs).map(([k, n]) => `${n} ${ingName(k).toLowerCase()}`).join(', ')}.` };
  for (const [k, n] of Object.entries(r.needs)) store.spend(ingKey(k), n);
  store.add(`dish_${id}`, 1);
  const isNew = !store.get('cookbook', id);
  if (isNew) { store.put('cookbook', id, { at: Date.now(), by: session.profile.name || 'Someone' }); gainXp(store, XP.newKind); }
  checkCookbook(session);
  return { ok: true, isNew };
}

export const cookbookCount = (store) => ({ all: Object.keys(RECIPES).length, done: Object.keys(RECIPES).filter((id) => store.get('cookbook', id)).length });

function checkCookbook(session) {
  const { store } = session, n = cookbookCount(store);
  if (n.done < n.all || store.get('croprewards', 'cookbook')) return;
  const r = COOKBOOK_REWARD;
  store.put('croprewards', 'cookbook', { at: Date.now() });
  store.add('coins', r.coins);
  store.add('tokens', r.tokens);
  store.add(`furn_${r.item}`, 1);
  gainXp(store, 250);
  session.ui.toast?.(`📖 ${r.text} +${r.coins} coins, +${r.tokens} tokens and a Recipe Shelf for the kitchen!`);
}

/** Your partner is in the same place as you (so you can eat together). */
export const partnerHere = (session) => [...session.remotes.values()].some((p) => p.scene && p.scene === session.profile.scene);
export const mealsToday = (store) => store.get('meals', todayKey())?.n || 0;

/** Share a dish with your partner: a little XP a few times a day, and a happy moment. */
export function eatTogether(session, id) {
  const { store } = session, r = RECIPES[id];
  if (!partnerHere(session)) return { error: 'Meals are for sharing: eat together when you are both here.' };
  if (!store.spend(`dish_${id}`, 1)) return { error: `You have no ${r.name.toLowerCase()}.` };
  const n = mealsToday(store);
  store.put('meals', todayKey(), { n: n + 1 });
  if (n < MEALS_PER_DAY) gainXp(store, MEAL_XP);
  return { ok: true, xp: n < MEALS_PER_DAY };
}

// ---------- dish art: a few shapes, coloured by what's in them ----------
const DISHES = {
  carrot_soup: ['bowl', '#ff9f45'], baked_potato: ['potato', '#c9a06a'], bread: ['bread', '#d9a040'], jam_toast: ['toast', '#ff5a6e'],
  fish_chips: ['chips', '#f2c46d'], tomato_soup: ['bowl', '#ff6a5a'], pea_risotto: ['bowl', '#b5e88f'], melon_ice: ['cup', '#ff8a9a'],
  cranberry_roast: ['roast', '#c0304a'], mint_cocoa: ['mug', '#9fe0d8'], trout_supper: ['plate', '#c98a5a'], pumpkin_pie: ['pie', '#f2a93b'],
  berry_tart: ['pie', '#5a7fe0'], moon_pudding: ['pudding', '#9f8fff'], star_feast: ['feast', '#ffd27f'],
};
export function dishCanvas(id, scale = 3) {
  const [shape, col] = DISHES[id] || ['plate', '#ccc'];
  const c = document.createElement('canvas'), S = 14;
  c.width = S * scale; c.height = S * scale;
  const g = c.getContext('2d');
  const r = (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x * scale, y * scale, w * scale, h * scale); };
  const plate = (gold) => { r(1, 10, 12, 2, gold ? '#e0a83a' : '#e8eef4'); r(2, 12, 10, 1, gold ? '#b8862a' : '#b9c4cf'); };
  if (shape === 'bowl') { r(2, 7, 10, 4, '#fff6ea'); r(3, 11, 8, 1, '#d8c7a8'); r(2, 6, 10, 2, col); r(4, 5, 2, 1, '#ffffff'); r(9, 3, 1, 2, '#ffffff'); }
  else if (shape === 'mug') { r(3, 5, 7, 7, '#fff6ea'); r(10, 7, 2, 3, '#fff6ea'); r(3, 5, 7, 2, '#8a5432'); r(4, 4, 5, 1, col); r(5, 2, 1, 2, '#ffffff'); r(7, 1, 1, 2, '#ffffff'); }
  else if (shape === 'cup') { r(3, 4, 8, 3, col); r(4, 3, 6, 1, '#ffd6df'); r(4, 7, 6, 3, '#bfe6fb'); r(6, 10, 2, 2, '#bfe6fb'); r(4, 12, 6, 1, '#8fc6e3'); r(9, 2, 1, 2, '#57a254'); }
  else if (shape === 'bread') { r(2, 5, 10, 5, col); r(3, 4, 8, 1, col); r(4, 5, 1, 2, '#f2c46d'); r(7, 5, 1, 2, '#f2c46d'); r(10, 6, 1, 2, '#f2c46d'); plate(); }
  else if (shape === 'toast') { r(3, 3, 8, 7, '#d9a040'); r(4, 4, 6, 5, '#f2d9a8'); r(5, 5, 4, 3, col); plate(); }
  else if (shape === 'potato') { r(3, 5, 8, 5, col); r(4, 4, 6, 1, col); r(5, 5, 4, 2, '#fff3b0'); r(6, 4, 2, 1, '#ffffff'); plate(); }
  else if (shape === 'chips') { r(2, 6, 6, 4, '#c98a5a'); r(3, 7, 3, 1, '#e0a870'); for (const x of [8, 10, 9, 11]) r(x, 4 + (x % 3), 1, 5, col); plate(); }
  else if (shape === 'roast') { r(3, 5, 8, 5, '#b8743c'); r(4, 4, 6, 1, '#c98a50'); r(5, 3, 1, 2, col); r(8, 3, 1, 2, col); r(6, 2, 2, 1, col); plate(); }
  else if (shape === 'plate') { r(2, 6, 6, 4, col); r(3, 6, 4, 1, '#e0b090'); r(8, 6, 3, 3, '#ff9f45'); r(9, 9, 2, 1, '#c9a06a'); plate(); }
  else if (shape === 'pie') { r(2, 6, 10, 4, '#d9a040'); r(3, 5, 8, 1, '#e8b860'); r(3, 6, 8, 2, col); r(4, 6, 1, 1, '#ffffff'); r(2, 8, 10, 1, '#c98a40'); plate(); }
  else if (shape === 'pudding') { r(4, 4, 6, 6, col); r(5, 3, 4, 1, col); r(5, 2, 4, 1, '#e6dcff'); r(6, 1, 2, 1, '#ff5a6e'); r(5, 5, 1, 3, '#c9bfff'); r(1, 2, 1, 1, '#fff3b0'); r(12, 4, 1, 1, '#fff3b0'); plate(); }
  else if (shape === 'feast') { r(2, 6, 4, 4, '#ff9f45'); r(6, 4, 4, 6, '#ffd27f'); r(7, 3, 2, 1, '#fff3b0'); r(10, 6, 3, 4, '#b9a8e6'); r(1, 1, 1, 1, '#fff3b0'); r(12, 2, 1, 1, '#fff3b0'); r(7, 0, 1, 1, '#ffffff'); plate(true); }
  return c;
}

// ---------- the panel: Crop Log, Cookbook and the stove ----------
export function setupFarm(session) {
  const { store, ui } = session;
  const panel = $('farm-panel'), body = $('farm-body');
  let view = 'log';
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (label, onClick, disabled, primary = true) => { const b = el('button', `btn small${primary ? ' primary' : ''}`, label); b.type = 'button'; b.disabled = !!disabled; b.onclick = onClick; return b; };

  function tabs() {
    const t = el('div', 'shop-tabs');
    for (const [id, label] of [...(atStove ? [['cook', '🍳 Cook']] : []), ['book', '📖 Cookbook'], ['log', '🌾 Crop Log']]) {
      const b = el('button', `shop-tab${id === view ? ' active' : ''}`, label);
      b.type = 'button';
      b.onclick = () => { view = id; render(); };
      t.append(b);
    }
    return t;
  }

  function renderLog() {
    $('farm-title').textContent = 'Crop Log';
    const n = cropLogCount(store), goldAll = Object.keys(CROPS).filter((id) => !isWild(id)).length;
    const goldN = Object.keys(CROPS).filter((id) => !isWild(id) && store.get('croplog', id)?.golden).length;
    body.append(el('p', 'gift-note', `Grown ${n.grown} / ${n.all} · golden ${goldN} / ${goldAll}. It's ${SEASON_ICON[seasonName()]} ${seasonName()} now${hasGreenhouse(store) ? ', and the greenhouse grows anything any time' : ''}. Now and then a harvest comes in golden ✨.`));
    const grid = el('div', 'log-grid');
    for (const [id, c] of Object.entries(CROPS)) {
      const log = store.get('croplog', id) || {};
      const cell = el('div', `log-cell${log.grown ? '' : ' unknown'}${log.golden ? ' golden' : ''}`);
      const art = cropCanvas(id, 4, !!log.golden);
      cell.append(art, el('div', 'log-name', log.grown ? c.name : '???'));
      const how = c.wild ? `Pets find seeds at ${c.wild === 'caves' ? 'the Crystal Caves' : 'the Sky Isles'}` : c.season ? `${SEASON_ICON[c.season]} ${c.season} · Lv ${c.level}` : `Lv ${c.level}`;
      cell.append(el('div', 'log-sub', `${how}${log.golden ? ' · ✨' : ''}`));
      cell.title = log.grown ? `${c.name}: sells for ${c.value}${log.golden ? `, golden for ${c.value * GOLDEN.value}` : ''}` : 'Not grown yet';
      grid.append(cell);
    }
    body.append(grid);
    const rw = CROP_LOG_REWARD;
    body.append(el('p', 'gift-note', `Grow every crop: ${rw.grown.coins} coins, ${rw.grown.tokens} tokens and the Prize Scarecrow${store.get('croprewards', 'grown') ? ' ✔' : ''}. A golden harvest of every seed crop: ${rw.golden.coins} coins, ${rw.golden.tokens} tokens and the Golden Watering Can${store.get('croprewards', 'golden') ? ' ✔' : ''}.`));
  }

  function needsLine(id) {
    return Object.entries(RECIPES[id].needs).map(([k, n]) => {
      const have = store.balance(ingKey(k));
      return `${ingName(k)} ${Math.min(have, n)}/${n}`;
    }).join(' · ');
  }

  function renderCook() {
    $('farm-title').textContent = 'The Cozy Stove';
    const here = partnerHere(session), left = Math.max(0, MEALS_PER_DAY - mealsToday(store));
    body.append(el('p', 'gift-note', `Cook crops (and a fish or two) into dishes. Dishes feed pets better than what's in them, sell for more, and taste best shared: eat one together for a little XP (${left} of ${MEALS_PER_DAY} left today).`));
    const level = homeLevel(store);
    for (const [id, r] of Object.entries(RECIPES)) {
      const known = !!store.get('cookbook', id), locked = level < r.level, miss = missingFor(store, id), have = store.balance(`dish_${id}`);
      const row = el('div', `egg-row${locked ? ' locked' : ''}`);
      const info = el('div', 'bag-info');
      info.append(el('div', 'bag-name', `${r.name}${have ? ` × ${have}` : ''}${known ? '' : ' · new!'}`), el('div', 'bag-sub', locked ? `Unlocks at Home Level ${r.level}.` : `${needsLine(id)} · sells ${r.value} · feeds ${r.food}`));
      const btns = [btn('Cook', () => session.atomic(() => {
        const res = cook(session, id);
        if (res.error) return ui.toast?.(res.error);
        session.sfx?.('munch');
        ui.toast?.(res.isNew ? `🍳 You cooked ${r.name} for the first time! (cookbook)` : `🍳 ${r.name} is ready. It's in your Bag.`);
        render();
      }), locked || miss.length)];
      if (have) btns.push(btn('Eat together', () => session.atomic(() => {
        const res = eatTogether(session, id);
        if (res.error) return ui.toast?.(res.error);
        ui.toast?.(`💕 You shared ${r.name.toLowerCase()} together${res.xp ? ` · +${MEAL_XP} XP` : ''}.`);
        render();
      }), !here, false));
      row.append(dishCanvas(id, 3), info, ...btns);
      body.append(row);
    }
  }

  function renderBook() {
    $('farm-title').textContent = 'Cookbook';
    const n = cookbookCount(store);
    body.append(el('p', 'gift-note', `Cooked ${n.done} / ${n.all} dishes. Cook every one for ${COOKBOOK_REWARD.coins} coins, ${COOKBOOK_REWARD.tokens} tokens and a Recipe Shelf${store.get('croprewards', 'cookbook') ? ' ✔' : ''}.`));
    const grid = el('div', 'log-grid');
    for (const [id, r] of Object.entries(RECIPES)) {
      const known = store.get('cookbook', id);
      const cell = el('div', `log-cell${known ? '' : ' unknown'}`);
      cell.append(dishCanvas(id, 3), el('div', 'log-name', known ? r.name : '???'), el('div', 'log-sub', Object.entries(r.needs).map(([k, n]) => `${n} ${known || CROPS[k]?.level <= homeLevel(store) || k.startsWith('fish_') ? ingName(k) : '???'}`).join(' + ')));
      if (known) cell.title = `Cooked first by ${known.by}`;
      grid.append(cell);
    }
    body.append(grid);
  }

  function render() {
    if (panel.hidden) return;
    body.innerHTML = '';
    if (view === 'cook' && !atStove) view = 'book'; // cooking happens at the stove
    body.append(tabs());
    if (view === 'cook') renderCook(); else if (view === 'book') renderBook(); else renderLog();
  }
  let atStove = false;
  store.onChange(() => render());
  const open = (which = 'log', stove = false) => { view = which; atStove = stove; panel.hidden = false; session.typing = true; render(); $('farm-close').focus(); };
  const close = () => { panel.hidden = true; session.typing = false; };
  $('farm-close').onclick = close;
  panel.addEventListener('click', (e) => { if (e.target === panel) close(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) close(); });
  const greenhouse = () => session.atomic(() => {
    const res = buildGreenhouse(session);
    if (res.error) return ui.toast?.(res.error);
    ui.toast?.('🌱 The greenhouse is built! Seasonal crops now grow in any season.');
    session.music?.jingle?.();
  });
  session.farm = { open, close, greenhouse };
}
