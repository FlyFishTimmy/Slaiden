// The Bag: everything you're carrying (fish for now). Sell for coins, or keep
// a fish in the Pet House aquarium.

import { FISH, RARITY_COLOR } from '../fishing/fishing.js';
import { fishCanvas } from '../art/sprites.js';
import { keepFish, aquariumFish, tankCapacity, waterOpen, missingFish } from '../fishing/aquarium.js';
import { CROPS, KIBBLE, RECIPES, GOLDEN, sellFish, sellGoods, marketLeft, MARKET } from '../core/catalog.js';
import { dishCanvas } from '../farm/farm.js';
import { WATERS, WATER_ORDER } from '../fishing/fishing.js';
import { cropCanvas } from '../home/garden.js';
import { openAnimalCard } from '../pets/cards.js';

const $ = (id) => document.getElementById(id);

export function setupBag(session) {
  const panel = $('bag-panel');
  const list = $('bag-list');
  const { store, ui } = session;

  const sell = (id, n) => session.atomic(() => sellFish(store, id, FISH[id].value, n));

  function render() {
    if (panel.hidden) return;
    list.innerHTML = '';
    const rows = Object.entries(FISH).map(([id, f]) => [id, f, store.balance(`fish_${id}`)]).filter(([, , n]) => n > 0);
    $('bag-aquarium').textContent = WATER_ORDER.filter((w) => waterOpen(store, w)).map((w) => `${WATERS[w].tank}: ${aquariumFish(store, w).length} / ${tankCapacity(store, w)}`).join(' · ');
    const extras = [
      ...Object.entries(RECIPES).map(([id, r]) => ({ key: `dish_${id}`, name: r.name, value: r.value, dish: true, art: () => dishCanvas(id, 3) })),
      ...Object.entries(CROPS).map(([id, c]) => ({ key: `gold_${id}`, name: `Golden ${c.name}`, value: c.value * GOLDEN.value, art: () => cropCanvas(id, 4, true) })),
      ...Object.entries(CROPS).map(([id, c]) => ({ key: `crop_${id}`, name: c.name, value: c.value, art: () => cropCanvas(id, 4) })),
      { key: 'food_kibble', name: KIBBLE.name, value: 0, art: () => cropCanvas('kibble', 4) },
      { key: 'wood', name: 'Wood', value: 0, wood: true, art: () => woodCanvas() },
      ...Object.entries(CROPS).map(([id, c]) => ({ key: `seed_${id}`, name: `${c.name} seeds`, value: 0, seed: true, art: () => cropCanvas(id, 4) })),
    ].map((x) => ({ ...x, n: store.balance(x.key) })).filter((x) => x.n > 0);
    for (const x of extras) {
      const row = document.createElement('div');
      row.className = 'bag-row';
      const info = document.createElement('div');
      info.className = 'bag-info';
      const name = document.createElement('div');
      name.className = 'bag-name';
      name.textContent = `${x.name} × ${x.n}`;
      const sub = document.createElement('div');
      sub.className = 'bag-sub';
      sub.textContent = x.wood ? 'For building new rooms (the doorway in the cottage or the Pet House)' : x.seed ? 'Plant in the field at Meadow Farm (west of the valley)' : x.dish ? `${x.value} coins at the market · a treat for a pet, or eat it together at the stove` : x.value ? `${x.value} coins each at the market · or feed a pet, or bring to a village request` : 'Pet food · feed a pet from their card';
      info.append(name, sub);
      const btns = document.createElement('div');
      btns.className = 'bag-btns';
      if (x.value) for (const [label, k] of [['Sell 1', 1], ['Sell all', x.n]]) {
        if (k === x.n && x.n === 1 && label === 'Sell all') continue;
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.onclick = () => session.atomic(() => sellGoods(store, x.key, x.value, k));
        btns.append(b);
      }
      const art = x.art();
      art.classList.add('bag-art');
      row.append(art, info, btns);
      list.append(row);
    }
    if (!rows.length) {
      if (extras.some((x) => x.value)) list.append(marketNote());
      if (extras.length) { $('bag-sell-all').hidden = true; return; }
      const empty = document.createElement('p');
      empty.className = 'bag-empty';
      empty.textContent = 'Your bag is empty. Go fishing off the dock!';
      list.append(empty);
      $('bag-sell-all').hidden = true;
      return;
    }
    let total = 0, left = marketLeft(store);
    for (const [id, f, n] of rows) {
      for (let i = 0; i < n; i++) { if (left >= f.value) { total += f.value; left -= f.value; } else { total += Math.max(1, Math.round(f.value / 10)); left = 0; } }
      const row = document.createElement('div');
      row.className = 'bag-row';
      const art = fishCanvas(id, 3);
      row.classList.add(`rarity-${f.rarity}`);
      const info = document.createElement('div');
      info.className = 'bag-info';
      const name = document.createElement('div');
      name.className = 'bag-name';
      name.textContent = `${f.name} × ${n}`;
      const sub = document.createElement('div');
      sub.className = 'bag-sub';
      const tag = document.createElement('span');
      tag.style.color = RARITY_COLOR[f.rarity];
      tag.className = 'rarity';
      tag.textContent = f.rarity;
      const need = missingFish(store, f.water).includes(id);
      sub.append(tag, ` · ${f.value} coins each · ${WATERS[f.water].name}${need ? ' · ✨ new for the tank!' : ''}`);
      info.append(name, sub);
      const btns = document.createElement('div');
      btns.className = 'bag-btns';
      const mk = (label, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = fn; btns.append(b); };
      mk('Keep', () => session.atomic(() => {
        const kept = keepFish(store, id, session.profile.name);
        if (kept.error) ui.toast(kept.error);
        else openAnimalCard(session, 'aquarium', kept.id, { naming: true });
      }));
      mk('Sell 1', () => sell(id, 1));
      if (n > 1) mk(`Sell all`, () => sell(id, n));
      row.append(art, info, btns);
      list.append(row);
    }
    const all = $('bag-sell-all');
    all.hidden = false;
    all.textContent = `Sell all fish · ${total} coins`;
    list.append(marketNote());
    all.onclick = () => session.atomic(() => { for (const [id, , n] of rows) sellFish(store, id, FISH[id].value, n); });
  }

  function marketNote() {
    const ml = marketLeft(store), note = document.createElement('p');
    note.className = 'bag-sub';
    note.textContent = ml > 0 ? `Market: pays full price for ${ml} more coins of fish and crops today (${MARKET} a day), then a tenth.` : `Market: today's full-price buying is done (${MARKET} coins). Things sell for a tenth until tomorrow. Village requests in town still pay well!`;
    return note;
  }

  store.onChange(render);
  const open = () => { panel.hidden = false; session.typing = true; render(); $('bag-close').focus(); };
  const close = () => { if (!$('animal-panel').hidden) return; panel.hidden = true; session.typing = false; };
  $('bag-close').onclick = close;
  $('fishlog-open').onclick = () => { close(); session.fishLog?.open(); };
  panel.addEventListener('click', (e) => { if (e.target === panel) close(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden && $('animal-panel').hidden) close(); });
  return { open, close, toggle: () => (panel.hidden ? open() : close()) };
}

// A little log pile for the bag.
function woodCanvas() {
  const c = document.createElement('canvas');
  c.width = 12; c.height = 10;
  const g = c.getContext('2d'), f = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  for (const [x, y] of [[0, 5], [6, 5], [3, 1]]) { f(x, y, 6, 4, '#4a3a4f'); f(x + 1, y + 1, 4, 2, '#b8743c'); f(x + 2, y + 1, 2, 2, '#e8c79a'); }
  return c;
}
