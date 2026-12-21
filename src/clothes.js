// Clothes: tops and hats. Each of you has your own character (him or her) and
// your own wardrobe, saved in the shared save as 'wardrobe' → `${style}:${item}`.
// Buy clothes from the tailor in town; change them at the wardrobe at home.
// What you're wearing is part of your profile (and sent to your partner).

import { TOPS, HATS, drawToCanvas, playerRows, playerPalette } from './sprites.js';
import { homeLevel } from './catalog.js';

export const CLOTHES = {
  tee_blue: { name: 'Sky Tee', slot: 'top', price: 0 },
  tee_pink: { name: 'Bubblegum Tee', slot: 'top', price: 0 },
  tee_yellow: { name: 'Lemon Tee', slot: 'top', price: 30 },
  tee_mint: { name: 'Mint Tee', slot: 'top', price: 30 },
  tee_lilac: { name: 'Lilac Tee', slot: 'top', price: 30 },
  tee_cream: { name: 'Cream Tee', slot: 'top', price: 30 },
  stripes: { name: 'Striped Shirt', slot: 'top', price: 80 },
  overalls: { name: 'Denim Overalls', slot: 'top', price: 120 },
  heart_sweater: { name: 'Heart Sweater', slot: 'top', price: 150 },
  sailor: { name: 'Sailor Top', slot: 'top', price: 180, level: 2 },
  star_sweater: { name: 'Starry Sweater', slot: 'top', price: 220, level: 3 },
  beanie: { name: 'Pom Beanie', slot: 'hat', price: 60 },
  flower_crown: { name: 'Flower Crown', slot: 'hat', price: 100 },
  straw_hat: { name: 'Straw Hat', slot: 'hat', price: 120 },
  cat_ears: { name: 'Cat Ears', slot: 'hat', price: 140 },
  bunny_ears: { name: 'Bunny Ears', slot: 'hat', price: 180, level: 2 },
  frog_hat: { name: 'Frog Hat', slot: 'hat', price: 250, level: 3 },
};
const STARTER = ['tee_blue', 'tee_pink'];

const styleOf = (session) => (session.profile.style === 'girl' ? 'girl' : 'boy');
export const ownsClothes = (session, id) => STARTER.includes(id) || !!session.store.get('wardrobe', `${styleOf(session)}:${id}`)
  || (CLOTHES[id]?.slot === 'top' && TOPS[id]?.color === session.profile.shirt); // the colour picked before clothes existed

export function buyClothes(session, id) {
  const c = CLOTHES[id], { store } = session;
  if (!c) return { error: 'Unknown item.' };
  if (ownsClothes(session, id)) return { error: 'You already have that.' };
  if (c.level && homeLevel(store) < c.level) return { error: `${c.name} unlocks at Home Level ${c.level}.` };
  if (!store.spend('coins', c.price)) return { error: `${c.name} costs ${c.price} coins.` };
  store.put('wardrobe', `${styleOf(session)}:${id}`, { at: Date.now() });
  return { ok: true };
}

/** Put something on (or take a hat off with id = null, slot = 'hat'). */
export function wear(session, slot, id) {
  const p = session.profile;
  if (slot === 'hat') p.hat = id || null;
  else { p.top = id; p.shirt = TOPS[id]?.color || p.shirt; }
  session.saveProfile?.();
  session.republish?.();
}

// ---------- the panel (tailor = buy and try on; wardrobe = change) ----------
const $ = (id) => document.getElementById(id);

export function setupClothes(session) {
  const panel = $('clothes-panel'), list = $('clothes-list');
  let mode = 'wardrobe', slot = 'top';
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const lookWith = (id, s) => ({ ...session.profile, ...(s === 'hat' ? { hat: id } : { top: id }) });
  const preview = (look, scale) => drawToCanvas(playerRows(look), playerPalette(look), scale);

  function render() {
    if (panel.hidden) return;
    const { store, profile } = session;
    $('clothes-title').textContent = mode === 'shop' ? "Bramble's Tailor" : 'Wardrobe';
    $('clothes-note').textContent = mode === 'shop'
      ? `Tap something to try it on. ${store.balance('coins').toLocaleString()} coins.`
      : 'Change into anything you own. Buy more at the tailor in town.';
    const me = $('clothes-me');
    me.innerHTML = '';
    me.append(preview(profile, 6));
    const tabs = $('clothes-tabs');
    tabs.innerHTML = '';
    for (const [id, label] of [['top', 'Tops'], ['hat', 'Hats']]) {
      const t = el('button', `shop-tab${id === slot ? ' active' : ''}`, label);
      t.type = 'button';
      t.onclick = () => { slot = id; render(); };
      tabs.append(t);
    }
    list.innerHTML = '';
    const level = homeLevel(store);
    const items = Object.entries(CLOTHES).filter(([id, c]) => c.slot === slot && (mode === 'shop' || ownsClothes(session, id)));
    if (slot === 'hat' && mode === 'wardrobe') items.unshift([null, { name: 'No hat', slot: 'hat' }]);
    for (const [id, c] of items) {
      const owned = id === null || ownsClothes(session, id);
      const wearing = slot === 'hat' ? (profile.hat || null) === id : (profile.top || '') === id;
      const locked = c.level && level < c.level && !owned;
      const cell = el('div', `clothes-cell${wearing ? ' wearing' : ''}${locked ? ' locked' : ''}`);
      cell.append(preview(lookWith(id, slot), 3), el('div', 'book-name', c.name));
      const b = el('button', 'btn small');
      b.type = 'button';
      if (wearing) { b.textContent = '✓ Wearing'; b.disabled = true; }
      else if (owned) { b.textContent = 'Wear'; b.classList.add('primary'); b.onclick = () => { wear(session, slot, id); render(); }; }
      else if (locked) { b.textContent = `🔒 Lv ${c.level}`; b.disabled = true; }
      else {
        b.textContent = `${c.price} 🪙`; b.classList.add('primary');
        b.disabled = store.balance('coins') < c.price;
        b.onclick = () => {
          const res = buyClothes(session, id);
          if (res.error) return session.ui.toast?.(res.error);
          wear(session, slot, id);
          session.ui.toast?.(`You got the ${c.name}!`);
          render();
        };
      }
      cell.append(b);
      list.append(cell);
    }
  }

  session.store.onChange(render);
  const open = (m) => { mode = m || 'wardrobe'; panel.hidden = false; session.typing = true; render(); $('clothes-close').focus(); };
  const close = () => { panel.hidden = true; session.typing = false; };
  $('clothes-close').onclick = close;
  panel.addEventListener('click', (e) => { if (e.target === panel) close(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) close(); });
  session.clothes = { open, close };
  return session.clothes;
}
