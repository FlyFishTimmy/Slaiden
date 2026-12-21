// Hatching: buy an egg at the Egg Shrine with tokens, let it warm on the
// shrine (petting it together warms it faster), then hatch it. What's inside
// is decided by the egg's id, so both of you would roll the same pet. A new
// pet has to be named before it joins you.

import { PETS, PET_RARITIES, BASE, drawToCanvas, petCanvas } from '../art/sprites.js';
import { RARITY_COLOR } from '../fishing/fishing.js';
import { openAnimalCard } from './cards.js';
import { clockLabel } from '../core/lighting.js';
import { deviceId } from '../core/save.js';
import { unlockedSpecies, homeLevel, gainXp, XP } from '../core/catalog.js';

const $ = (id) => document.getElementById(id);

export const EGGS = {
  meadow: {
    name: 'Meadow Egg', price: 1, hatchMin: 8, level: 1, blurb: 'Common friends, sometimes a surprise.',
    odds: { Common: 70, Uncommon: 25, Rare: 5 },
    pal: { a: '#fff6ea', b: '#9fe07a', s: '#e8d6c0' },
  },
  starlight: {
    name: 'Starlight Egg', price: 3, hatchMin: 16, level: 3, blurb: 'Anything can hatch, even a Legendary!',
    odds: { Common: 15, Uncommon: 40, Rare: 30, Epic: 13, Legendary: 2 },
    pal: { a: '#e6dcff', b: '#ffd27f', s: '#c9b8ff' },
  },
  moonbeam: {
    name: 'Moonbeam Egg', price: 6, hatchMin: 24, level: 6, blurb: 'Only Rare, Epic and Legendary friends.',
    odds: { Rare: 45, Epic: 40, Legendary: 15 },
    pal: { a: '#4b58a6', b: '#fff3b0', s: '#343d7a' },
  },
};
export const TRAITS = ['Sleepy', 'Brave', 'Foodie', 'Shy', 'Curious', 'Playful', 'Cuddly', 'Sassy', 'Gentle', 'Zoomies', 'Chatty', 'Dreamy', 'Clumsy', 'Sunny'];
export const SHINY_CHANCE = 0.02;
// Petting the egg together: when you've both patted it within WINDOW of each
// other, it gets a warm-up worth STEP of its time. At least GAP between
// warm-ups, and never more than MAX of its time in all, so it can't be petted
// all the way to hatched.
export const CUDDLE = { STEP: 0.1, MAX: 0.5, WINDOW: 15 * 1000, GAP: 20 * 1000 };

const EGG_ROWS = [
  '....oooo....',
  '...oaaaao...',
  '..oaaaaaao..',
  '..oaabaaao..',
  '.oaaaaaaabo.',
  '.oabaaaaaao.',
  '.oaaaaabaao.',
  'oaaaaaaaaaao',
  'oaabaaaaaaao',
  'oaaaaaaabaao',
  'oaaaaaaaaaso',
  '.oaaabaaaso.',
  '.osaaaaasso.',
  '..osssssso..',
  '...oooooo...',
];
const CRACKS = [[6, 2], [7, 3], [6, 4], [7, 5], [6, 6], [7, 7], [6, 8], [7, 9]];
const eggRows = (cracked) => {
  if (!cracked) return EGG_ROWS;
  const rows = EGG_ROWS.map((r) => r.split(''));
  for (const [y, x] of CRACKS) rows[y][x] = 'o';
  return rows.map((r) => r.join(''));
};
export const eggCanvas = (tier, scale = 4, cracked = false) => drawToCanvas(eggRows(cracked), { ...BASE, ...EGGS[tier].pal }, scale);
export function eggTexture(scene, tier, cracked = false) {
  const key = `egg_${tier}${cracked ? '_cracked' : ''}`;
  if (!scene.textures.exists(key)) scene.textures.addCanvas(key, eggCanvas(tier, 1, cracked));
  return key;
}

// ---------- what hatches ----------
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
export function rng(seedStr) {
  let a = hash(seedStr);
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const speciesOf = (rarity, unlocked = null) => Object.keys(PETS).filter((id) => PETS[id].rarity === rarity && (!unlocked || unlocked.has(id)));

/** The rarity you actually get for a rolled one: the nearest one with an unlocked species (down first). */
function availableRarity(rarity, unlocked) {
  const i = PET_RARITIES.indexOf(rarity);
  for (let k = i; k >= 0; k--) if (speciesOf(PET_RARITIES[k], unlocked).length) return PET_RARITIES[k];
  for (let k = i + 1; k < PET_RARITIES.length; k++) if (speciesOf(PET_RARITIES[k], unlocked).length) return PET_RARITIES[k];
  return 'Common';
}

/** An egg's odds given what you've unlocked so far. */
export function effectiveOdds(tier, unlocked) {
  const out = {};
  for (const [rarity, pct] of Object.entries(EGGS[tier].odds)) {
    const real = availableRarity(rarity, unlocked);
    out[real] = (out[real] || 0) + pct;
  }
  return out;
}

/** The pet inside an egg: { species, rarity, traits, shiny }. Same egg id and unlocks, same pet. */
export function rollPet(eggId, tier, unlocked = null) {
  const r = rng(`${eggId}:${tier}`);
  const odds = EGGS[tier].odds;
  const total = Object.values(odds).reduce((a, b) => a + b, 0);
  let pick = r() * total, rarity = 'Common';
  for (const name of PET_RARITIES) {
    if (!odds[name]) continue;
    rarity = name;
    if ((pick -= odds[name]) < 0) break;
  }
  if (unlocked) rarity = availableRarity(rarity, unlocked);
  const pool = speciesOf(rarity, unlocked);
  const species = pool[Math.floor(r() * pool.length)];
  const traits = [];
  const want = rarity === 'Common' || rarity === 'Uncommon' ? 1 : 2;
  while (traits.length < want) { const t = TRAITS[Math.floor(r() * TRAITS.length)]; if (!traits.includes(t)) traits.push(t); }
  return { species, rarity, traits, shiny: r() < SHINY_CHANCE };
}

// ---------- the egg on the shrine ----------
export const shrineEgg = (store) => {
  const e = store.get('eggs', 'shrine');
  return e && EGGS[e.tier] && typeof e.id === 'string' ? e : null;
};

export function eggTimes(egg, now = Date.now()) {
  const total = EGGS[egg.tier].hatchMin * 60 * 1000;
  const boost = Math.min(egg.boost || 0, total * CUDDLE.MAX);
  const left = Math.max(0, (egg.laidAt || 0) + total - boost - now);
  return { total, left, ready: left === 0, progress: 1 - left / total, boost, maxed: boost >= total * CUDDLE.MAX - 1 };
}

export const formatLeft = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

export function buyEgg(session, tier) {
  const { store } = session, egg = EGGS[tier];
  if (shrineEgg(store)) return { error: 'There\'s already an egg warming on the shrine.' };
  if (homeLevel(store) < egg.level) return { error: `The ${egg.name} unlocks at Home Level ${egg.level}.` };
  if (!store.spend('tokens', egg.price)) return { error: `You need ${egg.price} token${egg.price > 1 ? 's' : ''} for a ${egg.name}.` };
  const id = `${deviceId().slice(0, 8)}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  store.put('eggs', 'shrine', { tier, id, laidAt: Date.now(), boost: 0, by: session.profile.name || 'Someone', pool: [...unlockedSpecies(store)] });
  return { ok: true };
}

/** The latest pat on this egg from someone other than you: { name, t } or null. */
export function partnerPat(store, egg, me) {
  let best = null;
  for (const p of store.list('eggpats')) {
    const [id, name] = p.id.split('|');
    if (id === egg.id && name !== me && (!best || p.t > best.t)) best = { name, t: p.t };
  }
  return best;
}

/**
 * Pat the egg. Saves your pat ('eggpats' → `${egg id}|${name}` = { t }); if your
 * partner patted it recently too, the egg warms up (see CUDDLE).
 * Returns { warmed, off, cuddles } | { waiting } | { maxed } | { resting } | null.
 */
export function patEgg(session, now = Date.now()) {
  const { store } = session, me = session.profile.name || 'You';
  const egg = shrineEgg(store);
  if (!egg) return null;
  const t = eggTimes(egg, now);
  if (t.ready) return null;
  store.put('eggpats', `${egg.id}|${me}`, { t: now });
  if (t.maxed) return { maxed: true };
  const them = partnerPat(store, egg, me);
  if (!them || now - them.t > CUDDLE.WINDOW || them.t <= (egg.cuddleAt || 0)) return { waiting: true, them };
  if (now - (egg.cuddleAt || 0) < CUDDLE.GAP) return { resting: true };
  const boost = Math.min(t.total * CUDDLE.MAX, t.boost + t.total * CUDDLE.STEP);
  const cuddles = (egg.cuddles || 0) + 1;
  store.put('eggs', 'shrine', { ...egg, boost, cuddleAt: now, cuddles });
  return { warmed: true, off: boost - t.boost, cuddles, maxed: boost >= t.total * CUDDLE.MAX - 1 };
}

export function hatchEgg(session) {
  const { store } = session;
  const egg = shrineEgg(store);
  if (!egg || !eggTimes(egg).ready) return null;
  // Unlocks are fixed when the egg is laid, so both screens roll the same pet.
  const unlocked = new Set(Array.isArray(egg.pool) ? egg.pool : unlockedSpecies(store));
  const pet = rollPet(egg.id, egg.tier, unlocked);
  const petId = `pet-${egg.id}`; // the same id on both screens, so a double hatch can't make two pets
  if (!store.get('pets', petId)) {
    store.put('pets', petId, { ...pet, bond: 0, bondXp: 0, day: clockLabel().date, by: session.profile.name || 'Someone', egg: egg.tier });
    store.put('met', pet.species, { at: Date.now() });
    gainXp(store, XP.hatch);
  }
  store.remove('eggs', 'shrine');
  for (const p of store.list('eggpats')) if (p.id.startsWith(`${egg.id}|`)) store.remove('eggpats', p.id);
  if (session.hatchShow) session.hatchShow.mine(egg, petId);
  else showHatch(session, egg, petId);
  return petId;
}

// ---------- the hatching show ----------
function showHatch(session, egg, petId) {
  const panel = $('hatch-panel'), card = $('hatch-card');
  const pet = session.store.get('pets', petId);
  const wasTyping = session._typing;
  session.typing = true;
  card.className = 'card hatch-card';
  card.innerHTML = '';
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const stage = el('div', 'hatch-stage');
  const caption = el('div', 'hatch-caption', 'Something is moving…');
  let art = eggCanvas(egg.tier, 10);
  art.className = 'hatch-art wobble';
  stage.append(art);
  card.append(stage, caption);
  panel.hidden = false;

  const later = (ms, fn) => setTimeout(fn, ms);
  later(1500, () => {
    const cracked = eggCanvas(egg.tier, 10, true);
    cracked.className = 'hatch-art wobble-hard';
    art.replaceWith(cracked); art = cracked;
    caption.textContent = 'Crack… crack…';
  });
  later(2700, () => {
    stage.classList.add('flash');
    session?.music?.jingle();
    const info = PETS[pet.species];
    const born = petCanvas(pet.species, 9, pet.shiny);
    born.className = 'hatch-art pop';
    art.replaceWith(born);
    card.classList.add(`rarity-${pet.rarity}`);
    if (pet.rarity === 'Epic' || pet.rarity === 'Legendary' || pet.shiny) for (let i = 0; i < 6; i++) stage.append(el('span', 'ac-spark', '✦'));
    caption.textContent = '';
    const title = el('h2', 'hatch-title', `It's a ${pet.shiny ? 'shiny ' : ''}${info.name}!`);
    const tag = el('span', 'rarity ac-rarity', pet.rarity);
    tag.style.background = RARITY_COLOR[pet.rarity];
    const traits = el('div', 'ac-traits');
    if (pet.shiny) traits.append(el('span', 'ac-trait shiny', '✨ Shiny'));
    for (const t of pet.traits) traits.append(el('span', 'ac-trait', t));
    const next = el('button', 'btn primary', 'Give them a name');
    next.type = 'button';
    next.onclick = () => {
      panel.hidden = true;
      session.typing = wasTyping;
      openAnimalCard(session, 'pets', petId, { naming: true });
    };
    card.append(tag, title, traits, next);
    next.focus();
  });
}

// ---------- the shrine panel (choose an egg) ----------
export function setupShrine(session) {
  const panel = $('shrine-panel'), list = $('shrine-list');
  const { store } = session;

  function render() {
    if (panel.hidden) return;
    list.innerHTML = '';
    const busy = shrineEgg(store);
    const tokens = store.balance('tokens');
    $('shrine-note').textContent = busy
      ? 'An egg is already warming on the shrine. Hatch it first!'
      : `You have ${tokens} token${tokens === 1 ? '' : 's'}. Build habitats in the Shop to unlock more animals.`;
    const level = homeLevel(store), unlocked = unlockedSpecies(store);
    for (const [tier, egg] of Object.entries(EGGS)) {
      const locked = level < egg.level;
      const row = document.createElement('div');
      row.className = `egg-row egg-${tier}`;
      const info = document.createElement('div');
      info.className = 'bag-info';
      const name = document.createElement('div');
      name.className = 'bag-name';
      name.textContent = egg.name;
      const sub = document.createElement('div');
      sub.className = 'bag-sub';
      sub.textContent = locked ? `Unlocks at Home Level ${egg.level}.` : `${egg.blurb} Warms for ${egg.hatchMin} min.`;
      if (locked) row.classList.add('locked');
      const odds = document.createElement('div');
      odds.className = 'egg-odds';
      for (const [rarity, pct] of Object.entries(effectiveOdds(tier, unlocked)).sort((a, b) => PET_RARITIES.indexOf(a[0]) - PET_RARITIES.indexOf(b[0]))) {
        const chip = document.createElement('span');
        chip.style.color = RARITY_COLOR[rarity];
        chip.textContent = `${rarity} ${pct}%`;
        odds.append(chip);
      }
      info.append(name, sub, odds);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn small primary';
      btn.textContent = `${egg.price} 🪙`;
      btn.setAttribute('aria-label', `Buy ${egg.name} for ${egg.price} tokens`);
      btn.disabled = !!busy || locked || tokens < egg.price;
      if (locked) btn.textContent = `🔒 Lv ${egg.level}`;
      btn.onclick = () => session.atomic(() => {
        const res = buyEgg(session, tier);
        if (res.error) return session.ui.toast?.(res.error);
        close();
        session.ui.toast?.(`The ${egg.name} is warming on the shrine. Come pet it together!`);
      });
      row.append(eggCanvas(tier, 3), info, btn);
      list.append(row);
    }
  }

  // Let you know when your partner hatches someone new.
  let known = new Set(store.list('pets').map((p) => p.id));
  store.onChange(() => {
    render();
    for (const p of store.list('pets')) {
      if (known.has(p.id)) continue;
      known.add(p.id);
      if (p.by && p.by !== session.profile.name && PETS[p.species]) session.ui.toast?.(`${p.by} hatched a ${p.shiny ? 'shiny ' : ''}${PETS[p.species].name}!`);
    }
  });

  const open = () => { panel.hidden = false; session.typing = true; render(); $('shrine-close').focus(); };
  const close = () => { panel.hidden = true; session.typing = false; };
  $('shrine-close').onclick = close;
  panel.addEventListener('click', (e) => { if (e.target === panel) close(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) close(); });
  session.shrine = { open, close };
  return session.shrine;
}
