// The Shop: spend coins on habitats (which unlock animals), decor, upgrades,
// pet food and tokens. Everything bought is saved in the shared save.

import { HABITATS, RODS, GARDEN, KIBBLE, EXCHANGE, XP, homeLevel, hasHabitat, rodLevel, gardenLevel, gainXp, todayKey } from '../core/catalog.js';
import { FURNITURE, PLACES, ownedCount, placedCount, itemPreview, fitsIn } from './furniture.js';
import { isRoom, roomBuilt } from './rooms.js';
import { TANK_PLACES } from '../fishing/tankdecor.js';
import { waterOpen } from '../fishing/aquarium.js';
import { paddockBuilt } from '../core/catalog.js';
import { PETS } from '../art/sprites.js';
import { pieceCanvas } from '../maps/decor.js';
import { deviceId } from '../core/save.js';

const $ = (id) => document.getElementById(id);
const TABS = [['habitats', 'Habitats'], ['decor', 'Decor'], ['upgrades', 'Upgrades'], ['food', 'Pet food'], ['tokens', 'Tokens']];

export function setupShop(session) {
  const { store, ui } = session;
  const panel = $('shop-panel'), list = $('shop-list'), tabs = $('shop-tabs');
  let tab = 'habitats', room = 'valley';

  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  function row({ art, name, sub, price, owned, level, onBuy, label }) {
    const lvl = homeLevel(store), locked = level && lvl < level;
    const r = el('div', `egg-row shop-row${locked ? ' locked' : ''}${owned ? ' owned' : ''}`);
    if (art) { art.classList.add('shop-art'); r.append(art); }
    const info = el('div', 'bag-info');
    info.append(el('div', 'bag-name', name), el('div', 'bag-sub', locked ? `Unlocks at Home Level ${level}.` : sub));
    const b = el('button', 'btn small primary');
    b.type = 'button';
    if (owned) { b.textContent = '✓ Owned'; b.disabled = true; b.className = 'btn small'; }
    else if (locked) { b.textContent = `🔒 Lv ${level}`; b.disabled = true; }
    else { b.textContent = label || `${price} 🪙`; b.disabled = store.balance('coins') < price; b.onclick = onBuy; }
    r.append(info, b);
    list.append(r);
  }

  const buy = (price, what, done) => session.atomic(() => {
    if (!store.spend('coins', price)) return ui.toast?.(`You need ${price} coins for ${what}.`);
    done();
    render();
  });

  function render() {
    if (panel.hidden) return;
    tabs.innerHTML = '';
    for (const [id, label] of TABS) {
      const t = el('button', `shop-tab${id === tab ? ' active' : ''}`, label);
      t.type = 'button';
      t.onclick = () => { tab = id; render(); };
      tabs.append(t);
    }
    list.innerHTML = '';
    $('shop-coins').textContent = `${store.balance('coins').toLocaleString()} coins · ${store.balance('tokens')} tokens · Home Level ${homeLevel(store)}`;

    if (tab === 'habitats') {
      $('shop-note').textContent = 'Each habitat lets new animals hatch from eggs.';
      for (const [id, h] of Object.entries(HABITATS)) {
        row({
          art: pieceCanvas(id, 3), name: h.name, level: h.level, price: h.price, owned: hasHabitat(store, id),
          sub: `${h.desc} Unlocks: ${h.unlocks.map((s) => PETS[s].name).join(', ')}.`,
          onBuy: () => buy(h.price, h.name, () => {
            store.put('habitats', id, { at: Date.now(), by: session.profile.name });
            gainXp(store, XP.build);
            const where = FURNITURE[id] ? ' Place it outside with Decorate.' : '';
            ui.toast?.(`${h.name} built! ${h.unlocks.map((s) => PETS[s].name).join(', ')} can hatch now.${where}`);
            if (FURNITURE[id]) placeNow(id);
          }),
        });
      }
    } else if (tab === 'decor') {
      $('shop-note').textContent = 'Buy things, then place them anywhere with Decorate. You can buy more than one of most things.';
      const rooms = el('div', 'shop-tabs shop-rooms');
      const shown = (id) => (isRoom(id) ? roomBuilt(store, id) : TANK_PLACES[id] ? waterOpen(store, TANK_PLACES[id].water) : id === 'winter' ? paddockBuilt(store) : true);
      if (!shown(room)) room = 'valley';
      for (const [id, label] of Object.entries(PLACES)) {
        if (!shown(id)) continue; // a room's tab shows up once it's built, a tank's once its water is open
        const t = el('button', `shop-tab${id === room ? ' active' : ''}`, label);
        t.type = 'button';
        t.onclick = () => { room = id; render(); };
        rooms.append(t);
      }
      list.append(rooms);
      for (const [id, f] of Object.entries(FURNITURE)) {
        if (f.place !== room || f.habitat || f.starter || f.reward || f.gift) continue; // gifts: only wrapped under the Holiday Tree
        const n = ownedCount(store, id), out = n - placedCount(store, id);
        row({
          art: itemPreview(id, 40), name: f.name, level: f.level, price: f.price,
          sub: n ? `You have ${n}${out ? ` (${out} to place)` : ''}.` : PLACES[f.place],
          onBuy: () => buy(f.price, f.name, () => {
            if (!n) gainXp(store, XP.decor); // XP for each new kind of thing, not for piles of them
            store.add(`furn_${id}`, 1);
            placeNow(id);
          }),
        });
      }
    } else if (tab === 'upgrades') {
      $('shop-note').textContent = 'Better tools, better hauls.';
      const rl = rodLevel(store), next = RODS[rl + 1];
      if (next) {
        row({ name: next.name, level: next.level, price: next.price, sub: `${next.desc} (You have the ${RODS[rl].name}.)`,
          onBuy: () => buy(next.price, next.name, () => { store.put('upgrades', 'rod', { level: rl + 1 }); gainXp(store, XP.upgrade); ui.toast?.(`You got the ${next.name}!`); }) });
      } else row({ name: RODS[rl].name, owned: true, sub: 'The best rod there is.' });
      const gl = gardenLevel(store), g = GARDEN[gl + 1];
      if (g) {
        row({ name: g.name, level: g.level, price: g.price, sub: `Grow ${g.plots} crops at once (now ${GARDEN[gl].plots}).`,
          onBuy: () => buy(g.price, 'more plots', () => { store.put('upgrades', 'garden', { level: gl + 1 }); gainXp(store, XP.upgrade); ui.toast?.('New garden plots are ready to plant!'); }) });
      } else row({ name: 'Garden plots', owned: true, sub: 'Your garden is as big as it gets.' });
    } else if (tab === 'food') {
      $('shop-note').textContent = 'Feed your pets from their card to grow your bond. Crops from the garden work too!';
      for (const n of [1, 5]) {
        row({ name: `${n} × ${KIBBLE.name}`, price: KIBBLE.price * n, sub: `You have ${store.balance('food_kibble')}. Each one is worth ${KIBBLE.food} bond.`,
          onBuy: () => buy(KIBBLE.price * n, 'kibble', () => store.add('food_kibble', n)) });
      }
    } else if (tab === 'tokens') {
      const key = `${todayKey()}:${deviceId().slice(0, 8)}`;
      const used = store.get('exchange', key)?.n || 0;
      $('shop-note').textContent = `Trade coins for egg tokens, up to ${EXCHANGE.perDay} a day each. Tokens also come from fishing, adventures and playing together.`;
      row({ name: '1 Token', price: EXCHANGE.coins, owned: used >= EXCHANGE.perDay, sub: `${EXCHANGE.perDay - used} left today.`,
        onBuy: () => buy(EXCHANGE.coins, 'a token', () => { store.add('tokens', 1); store.put('exchange', key, { n: used + 1 }); ui.toast?.('+1 token!'); }) });
    }
  }

  // After buying: if you're in the right room, go straight to placing it.
  function placeNow(id) {
    const f = FURNITURE[id];
    if (fitsIn(id, session.profile.scene) && session.deco) {
      close();
      session.deco.open();
      session.deco.holding = id;
      session.deco.changed();
      ui.toast?.(`Tap where the ${f.name} goes!`);
    } else ui.toast?.(`Got the ${f.name}! Place it in the ${PLACES[f.place]} with Decorate.`);
  }

  store.onChange(render);
  const open = (which) => { if (which) tab = which; if (PLACES[session.profile.scene]) room = session.profile.scene; else if (session.profile.scene === 'aquahouse') room = 'tank_river'; else if (session.profile.scene === 'icehouse') room = 'tank_ice'; panel.hidden = false; session.typing = true; render(); $('shop-close').focus(); };
  const close = () => { panel.hidden = true; session.typing = false; };
  $('shop-close').onclick = close;
  panel.addEventListener('click', (e) => { if (e.target === panel) close(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) close(); });
  session.shop = { open, close, toggle: (which) => (panel.hidden ? open(which) : close()) };
  return session.shop;
}
