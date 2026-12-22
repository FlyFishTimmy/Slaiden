// Village Requests: the folks in town pin little orders on the board by the
// stairs. Each asks for crops or fish you can already get (crops from your
// Home Level, fish from waters you've opened; rarer fish only once they're in
// a tank). Deliver for coins, a bit of XP, and now and then a decoration.
//
// The board is shared: each slot is an entity ('orders', `s<i>`) holding the
// current order, or when the next one arrives. Orders are rolled from the room
// code, the slot and a counter, so you both see the same one.
//
// Pacing: a filled slot refills after REFILL minutes, so a busy day is maybe
// 6–10 deliveries. Only the first FULL_XP each day give full XP (after that a
// third), so requests add roughly 60–120 XP a day on top of everything else.

import { CROPS, homeLevel, gainXp, todayKey } from '../core/catalog.js';
import { FISH, WATERS, WATER_ORDER } from '../fishing/fishing.js';
import { waterOpen, aquariumFish } from '../fishing/aquarium.js';
import { FURNITURE } from '../home/furniture.js';

export const REFILL = 40;      // minutes until a delivered slot gets a new order
export const SKIP_WAIT = 15;   // minutes after "Not today"
export const FULL_XP = 6;      // deliveries a day that give full XP
export const slotsFor = (level) => (level >= 7 ? 6 : level >= 5 ? 5 : level >= 3 ? 4 : 3);

export const VILLAGERS = {
  clover: { name: 'Clover', species: 'bun', look: { coat: 1, extra: 'flower' }, lines: ["I'm baking for the picnic!", 'A little something for my garden party.', "I promised my sister a pie. Oops."] },
  basil: { name: 'Basil', species: 'capy', look: { coat: 0, extra: 'scarf' }, lines: ["Grandma's soup needs these. She's very strict.", 'For a slow, cosy dinner.', 'I am making a stew the size of a bathtub.'] },
  fern: { name: 'Fern', species: 'frog', look: { coat: 2, extra: null }, lines: ["It's for my pond party. Don't tell anyone!", 'Ribbit. I mean, please?', 'My lily pad needs a snack shelf.'] },
  otis: { name: 'Otis', species: 'turtle', look: { coat: 0, extra: 'bow' }, lines: ["Take your time. I'm never in a hurry.", 'For my afternoon tea. And my evening tea.', 'Slowly but surely, as they say.'] },
  marigold: { name: 'Marigold', species: 'duck', look: { coat: 3, extra: 'bow' }, lines: ["I'm painting a still life!", 'The duck choir has a bake sale.', 'Quack! I mean, thank you in advance!'] },
  juniper: { name: 'Juniper', species: 'hedgehog', look: { coat: 0, extra: 'spots' }, lines: ['Snacks for my book club.', 'Prickly on the outside, hungry on the inside.', 'We are reading a cookbook this month.'] },
  biscuit: { name: 'Biscuit', species: 'mochi', look: { coat: 4, extra: null }, lines: ['For a very important nap snack.', 'Squish. Thank you. Squish.', 'I need these to dream properly.'] },
  pebble: { name: 'Pebble', species: 'penguin', look: { coat: 0, extra: 'scarf' }, lines: ['The fish stall ran out again!', 'Party at the ice rink tonight.', "Penguins love sharing. Mostly fish."] },
  posy: { name: 'Posy', species: 'hamster', look: null, lines: ['I want to see how my seeds turned out!', 'For the shop window display.'] },
  bramble: { name: 'Bramble', species: 'bun', look: null, lines: ['I need colours for a new dye.', 'Fabric doesn’t pay for itself, you know.'] },
};
const VILLAGER_IDS = Object.keys(VILLAGERS);

// ---------- what can be asked for ----------
const RARE_LEVEL = { Rare: 3, Epic: 6 };
/** Everything you could deliver right now, with how many to ask for. */
export function requestPool(store) {
  const level = homeLevel(store), pool = [];
  for (const [id, c] of Object.entries(CROPS)) {
    if (c.level > level || c.season || c.wild) continue; // only crops you can always grow
    const max = id === 'carrot' ? 3 + Math.floor(level / 2) : id === 'strawberry' ? 2 + Math.floor(level / 3) : id === 'pumpkin' ? 3 : 2;
    pool.push({ key: `crop_${id}`, kind: 'crop', id, value: c.value, min: 1 + (id === 'carrot'), max: Math.min(8, max), weight: 3 });
  }
  const kept = new Set(aquariumFish(store).map((f) => f.species));
  for (const w of WATER_ORDER) {
    if (!waterOpen(store, w)) continue;
    for (const [id, f] of Object.entries(FISH)) {
      if (f.water !== w || f.rarity === 'Legendary') continue;
      const need = RARE_LEVEL[f.rarity];
      if (need && (level < need || !kept.has(id))) continue; // rare ones only once you've caught one
      const [min, max, weight] = f.rarity === 'Common' ? [2, 4, 3] : f.rarity === 'Uncommon' ? [1, 3, 2] : f.rarity === 'Rare' ? [1, 1, 1] : [1, 1, 0.4];
      pool.push({ key: `fish_${id}`, kind: 'fish', id, value: f.value, min, max, weight });
    }
  }
  return pool;
}

export const itemName = (key) => {
  const [kind, id] = [key.slice(0, key.indexOf('_')), key.slice(key.indexOf('_') + 1)];
  return kind === 'crop' ? CROPS[id]?.name : FISH[id]?.name;
};
export const itemHint = (key) => {
  const id = key.slice(key.indexOf('_') + 1);
  if (key.startsWith('crop_')) return 'Grow it in the garden';
  const f = FISH[id];
  return `Catch it in the ${WATERS[f.water].name}${f.night ? ' at night' : f.day ? ' by day' : ''}`;
};

// ---------- rolling an order ----------
function hash(str) { let h = 2166136261; for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; }
function rng(seed) { let s = seed; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pickW = (rand, list) => { let r = rand() * list.reduce((s, x) => s + x.weight, 0); for (const x of list) if ((r -= x.weight) < 0) return x; return list[list.length - 1]; };
const round5 = (n) => Math.max(5, Math.round(n / 5) * 5);

// cheap decorations that can come as a thank-you gift
const GIFTS = Object.entries(FURNITURE).filter(([, f]) => !f.starter && !f.reward && !f.habitat && f.price >= 20 && f.price <= 180).map(([k, f]) => ({ k, ...f }));

/** One order. `pool` from requestPool, `level` the Home Level. Pure, for tests. */
export function rollOrder(seed, pool, level) {
  const rand = rng(seed);
  if (!pool.length) return null;
  const kinds = Math.min(pool.length, 1 + (level >= 3 && rand() < 0.45) + (level >= 6 && rand() < 0.3));
  const items = [], left = [...pool];
  for (let i = 0; i < kinds; i++) {
    const it = pickW(rand, left);
    left.splice(left.indexOf(it), 1);
    const n = it.min + Math.floor(rand() * (it.max - it.min + 1));
    items.push([it.key, n]);
  }
  const value = items.reduce((s, [k, n]) => s + pool.find((p) => p.key === k).value * n, 0);
  const villager = VILLAGER_IDS[Math.floor(rand() * VILLAGER_IDS.length)];
  const line = Math.floor(rand() * VILLAGERS[villager].lines.length);
  const gifts = GIFTS.filter((g) => (g.level || 1) <= level && g.price <= 60 + value);
  const gift = level >= 2 && gifts.length && rand() < 1 / 6 ? gifts[Math.floor(rand() * gifts.length)].k : null;
  const coins = round5(value * (gift ? 1.15 : 1.5) + 10);
  const xp = Math.max(5, Math.min(30, Math.round(value / 14) + 3 * (items.length - 1)));
  return { villager, line, items, coins, xp, gift };
}

// ---------- the shared board ----------
const slotKey = (i) => `s${i}`;
/** The board as it is now, filling in empty slots whose wait is over. */
export function board(session, now = Date.now()) {
  const { store } = session, level = homeLevel(store), n = slotsFor(level);
  let pool = null;
  const out = [];
  for (let i = 0; i < n; i++) {
    let s = store.get('orders', slotKey(i));
    if (!s || (!s.order && now >= (s.readyAt || 0))) {
      pool ||= requestPool(store);
      const gen = (s?.gen || 0) + 1;
      const order = rollOrder(hash(`${session.code || 'solo'}|${i}|${gen}`), pool, level);
      s = { gen, order, readyAt: 0 };
      store.put('orders', slotKey(i), s);
    }
    out.push({ slot: i, ...s });
  }
  return out;
}

export const canDeliver = (store, order) => !!order && order.items.every(([k, n]) => store.balance(k) >= n);
export const deliveredToday = (store) => store.get('orderday', todayKey())?.n || 0;

/** Hands an order in. Returns { coins, xp, gift, villager } or { error }. */
export function deliver(session, slot, gen) {
  const { store } = session, s = store.get('orders', slotKey(slot));
  if (!s?.order || s.gen !== gen) return { error: 'Someone already took care of that one!' };
  const o = s.order;
  if (!canDeliver(store, o)) return { error: 'You need a few more things first.' };
  const spent = [];
  for (const [k, n] of o.items) {
    if (!store.spend(k, n)) { for (const [k2, n2] of spent) store.add(k2, n2); return { error: 'You need a few more things first.' }; }
    spent.push([k, n]);
  }
  const day = todayKey(), done = deliveredToday(store);
  const xp = done < FULL_XP ? o.xp : Math.ceil(o.xp / 3);
  store.put('orderday', day, { n: done + 1 });
  store.add('coins', o.coins);
  gainXp(store, xp);
  if (o.gift) store.add(`furn_${o.gift}`, 1);
  store.add('orders_done', 1);
  store.put('orders', slotKey(slot), { gen: s.gen, order: null, readyAt: Date.now() + REFILL * 60000, last: o.villager });
  return { coins: o.coins, xp, gift: o.gift, villager: o.villager };
}

/** Turns an order down; a new one comes a little later. */
export function skip(session, slot, gen) {
  const { store } = session, s = store.get('orders', slotKey(slot));
  if (!s?.order || s.gen !== gen) return;
  store.put('orders', slotKey(slot), { gen: s.gen, order: null, readyAt: Date.now() + SKIP_WAIT * 60000 });
}

/** How many orders on the board you could hand in right now (for the town sign). */
export function readyCount(session) {
  return board(session).filter((s) => canDeliver(session.store, s.order)).length;
}

// ---------- the board panel ----------
const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const mins = (ms) => { const m = Math.max(1, Math.ceil(ms / 60000)); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`; };

export function setupRequests(session, art) {
  const panel = $('orders-panel'), list = $('orders-list');
  const { store } = session;
  let timer = null;

  function itemArt(key) {
    const id = key.slice(key.indexOf('_') + 1);
    const c = key.startsWith('fish_') ? art.fish(id, 3) : art.crop(id, 3);
    c.className = 'order-icon';
    return c;
  }

  function render() {
    if (panel.hidden) return;
    const slots = board(session), done = deliveredToday(store);
    $('orders-note').textContent = done < FULL_XP
      ? `Full XP for ${FULL_XP - done} more ${FULL_XP - done === 1 ? 'delivery' : 'deliveries'} today. A new request comes ${REFILL} min after you fill one.`
      : `You've been very helpful today! Requests still pay coins, with a little less XP.`;
    list.innerHTML = '';
    for (const s of slots) {
      const card = el('div', 'order-card');
      if (!s.order) {
        card.classList.add('empty');
        card.append(el('div', 'order-wait-icon', '✉️'), el('div', 'bag-sub', s.last ? `${VILLAGERS[s.last]?.name || 'Someone'} says thank you!` : 'Nothing pinned here yet.'), el('div', 'order-wait', `New request in ${mins(s.readyAt - Date.now())}`));
        list.append(card);
        continue;
      }
      const o = s.order, v = VILLAGERS[o.villager];
      const head = el('div', 'order-head');
      const face = art.pet(v.species, 3, false, v.look);
      face.className = 'order-face';
      const who = el('div', 'order-who');
      who.append(el('div', 'bag-name', v.name), el('div', 'order-line', `“${v.lines[o.line] || v.lines[0]}”`));
      head.append(face, who);
      const items = el('div', 'order-items');
      for (const [k, n] of o.items) {
        const have = store.balance(k);
        const it = el('div', `order-item${have >= n ? ' ok' : ''}`);
        it.title = itemHint(k);
        it.append(itemArt(k), el('div', 'order-count', `${Math.min(have, n)}/${n}`), el('div', 'order-iname', itemName(k)));
        items.append(it);
      }
      const reward = el('div', 'order-reward');
      const xp = done < FULL_XP ? o.xp : Math.ceil(o.xp / 3);
      reward.append(el('span', 'order-coins', `${o.coins} coins`), el('span', 'order-xp', `+${xp} XP`));
      if (o.gift) reward.append(el('span', 'order-gift', `🎁 ${FURNITURE[o.gift]?.name}`));
      const btns = el('div', 'order-btns');
      const go = el('button', 'btn primary', 'Deliver');
      go.type = 'button';
      go.disabled = !canDeliver(store, o);
      go.onclick = () => session.atomic(() => {
        const res = deliver(session, s.slot, s.gen);
        if (res.error) return session.ui.toast?.(res.error);
        session.music?.jingle?.();
        session.ui.toast?.(`${v.name}: “Thank you!” +${res.coins} coins, +${res.xp} XP${res.gift ? `, and a ${FURNITURE[res.gift].name} to place with Decorate!` : ''}`);
        session.say?.(`Helped ${v.name} with a request 💌`);
      });
      const no = el('button', 'btn small', 'Not today');
      no.type = 'button';
      no.title = `${v.name} will ask for something else in ${SKIP_WAIT} min`;
      no.onclick = () => session.atomic(() => skip(session, s.slot, s.gen));
      btns.append(go, no);
      if (go.disabled) items.title = 'Hover an item to see where to get it';
      card.append(head, items, reward, btns);
      list.append(card);
    }
    const locked = slotsFor(99) - slots.length;
    if (locked > 0) {
      const next = [3, 5, 7].find((l) => slotsFor(l) > slots.length);
      const card = el('div', 'order-card empty locked');
      card.append(el('div', 'order-wait-icon', '📌'), el('div', 'order-wait', `More requests at Home Level ${next}`));
      list.append(card);
    }
  }
  function open() { panel.hidden = false; session.typing = true; render(); clearInterval(timer); timer = setInterval(render, 20000); }
  function close() { panel.hidden = true; session.typing = false; clearInterval(timer); }
  $('orders-close').onclick = close;
  panel.addEventListener('click', (e) => { if (e.target === panel) close(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) close(); });
  store.onChange(() => { if (!panel.hidden) render(); });
  session.requests = { open, close, ready: () => readyCount(session) };
  return session.requests;
}
