// Clothes: tops, hats and accessories. Each of you has your own character (him or her) and
// your own wardrobe, saved in the shared save as 'wardrobe' → `${style}:${item}`.
// Buy clothes from the tailor in town; change them at the wardrobe at home.
// What you're wearing is part of your profile (and sent to your partner).

import { TOPS, HATS, ACCS, drawToCanvas, playerRows, playerPalette } from '../art/sprites.js';
import { homeLevel } from '../core/catalog.js';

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
  hoodie: { name: 'Mint Hoodie', slot: 'top', price: 140 },
  flannel: { name: 'Cosy Flannel', slot: 'top', price: 160, level: 2 },
  polka: { name: 'Polka Dot Top', slot: 'top', price: 120 },
  cardigan: { name: 'Butter Cardigan', slot: 'top', price: 180, level: 2 },
  raincoat: { name: 'Puddle Raincoat', slot: 'top', price: 200, level: 3 },
  varsity: { name: 'Varsity Jacket', slot: 'top', price: 260, level: 4 },
  rainbow: { name: 'Rainbow Knit', slot: 'top', price: 300, level: 4 },
  ugly_sweater: { name: 'Holiday Sweater', slot: 'top', price: 150 },
  cap: { name: 'Baseball Cap', slot: 'hat', price: 90 },
  bucket_hat: { name: 'Bucket Hat', slot: 'hat', price: 110 },
  beret: { name: 'Red Beret', slot: 'hat', price: 140, level: 2 },
  bear_ears: { name: 'Bear Ears', slot: 'hat', price: 150, level: 2 },
  headphones: { name: 'Headphones', slot: 'hat', price: 200, level: 3 },
  chef_hat: { name: 'Chef Hat', slot: 'hat', price: 160, level: 3 },
  witch_hat: { name: 'Witch Hat', slot: 'hat', price: 240, level: 4 },
  santa_hat: { name: 'Santa Hat', slot: 'hat', price: 120 },
  round_glasses: { name: 'Round Glasses', slot: 'acc', price: 80 },
  sunglasses: { name: 'Sunglasses', slot: 'acc', price: 100 },
  heart_shades: { name: 'Heart Shades', slot: 'acc', price: 160, level: 2 },
  knit_scarf: { name: 'Knit Scarf', slot: 'acc', price: 90 },
  bowtie: { name: 'Bow Tie', slot: 'acc', price: 70 },
  star_clip: { name: 'Star Hair Clip', slot: 'acc', price: 60 },

  // ---------- designer labels (made-up fashion houses; Bramble's ✨ Designer rail) ----------
  monogram_cardi: { name: 'Monogram Cardigan', slot: 'top', price: 1200, level: 4, brand: 'Maison Mochi' },
  velvet_beret: { name: 'Velvet Beret', slot: 'hat', price: 900, level: 4, brand: 'Maison Mochi' },
  pearls: { name: 'Pearl Necklace', slot: 'acc', price: 1100, level: 5, brand: 'Maison Mochi' },
  puffer: { name: 'Quilted Puffer', slot: 'top', price: 1500, level: 5, brand: 'Velours' },
  logo_shades: { name: 'Logo Shades', slot: 'acc', price: 950, level: 5, brand: 'Velours' },
  gold_chain: { name: 'Gold Chain', slot: 'acc', price: 1300, level: 6, brand: 'Velours' },
  cashmere: { name: 'Cashmere Turtleneck', slot: 'top', price: 1400, level: 5, brand: 'Kumo & Co.' },
  cloud_hat: { name: 'Cloud Bucket Hat', slot: 'hat', price: 1000, level: 5, brand: 'Kumo & Co.' },
  silk_shirt: { name: 'Silk Shirt', slot: 'top', price: 1600, level: 6, brand: 'Atelier Lumière' },
  silk_scarf: { name: 'Silk Scarf', slot: 'acc', price: 1200, level: 6, brand: 'Atelier Lumière' },
  silk_scarf_hat: { name: 'Silk Headscarf', slot: 'hat', price: 1300, level: 6, brand: 'Atelier Lumière' },
  gala_gown: { name: 'Gala Gown', slot: 'top', price: 2800, level: 7, brand: 'Celestine' },
  tiara: { name: 'Diamond Tiara', slot: 'hat', price: 3200, level: 8, brand: 'Celestine' },
  starlight_coat: { name: 'Starlight Couture Coat', slot: 'top', price: 3500, level: 8, brand: 'Celestine' },
};
export const BRANDS = {
  'Maison Mochi': 'Parisian knits and pearls since forever.',
  Velours: 'Street luxe. Very shiny, very serious.',
  'Kumo & Co.': 'Soft as a cloud. Priced like one too.',
  'Atelier Lumière': 'Hand-painted silks, one stitch at a time.',
  Celestine: 'Evening couture, sewn by starlight.',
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
  else if (slot === 'acc') p.acc = id || null;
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
  const lookWith = (id, s) => ({ ...session.profile, ...(s === 'hat' ? { hat: id } : s === 'acc' ? { acc: id } : { top: id }) });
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
    if (slot === 'designer' && mode !== 'shop') slot = 'top';
    for (const [id, label] of [['top', 'Tops'], ['hat', 'Hats'], ['acc', 'Accessories'], ...(mode === 'shop' ? [['designer', '✨ Designer']] : [])]) {
      const t = el('button', `shop-tab${id === slot ? ' active' : ''}`, label);
      t.type = 'button';
      t.onclick = () => { slot = id; render(); };
      tabs.append(t);
    }
    list.innerHTML = '';
    const level = homeLevel(store);
    const designer = slot === 'designer';
    const items = Object.entries(CLOTHES).filter(([id, c]) => (designer ? !!c.brand : c.slot === slot && !(mode === 'shop' && c.brand)) && (mode === 'shop' || ownsClothes(session, id)));
    if (slot === 'hat' && mode === 'wardrobe') items.unshift([null, { name: 'No hat', slot: 'hat' }]);
    if (slot === 'acc' && mode === 'wardrobe') items.unshift([null, { name: 'Nothing', slot: 'acc' }]);
    if (designer) $('clothes-note').textContent = `The designer rail: made-up fashion houses, very real price tags. ${store.balance('coins').toLocaleString()} coins.`;
    let lastBrand = null;
    for (const [id, c] of items) {
      if (designer && c.brand !== lastBrand) {
        lastBrand = c.brand;
        const head = el('div', 'brand-head');
        head.append(el('div', 'brand-name', c.brand), el('div', 'bag-sub', BRANDS[c.brand] || ''));
        list.append(head);
      }
      const s = c.slot;
      const owned = id === null || ownsClothes(session, id);
      const wearing = s === 'hat' ? (profile.hat || null) === id : s === 'acc' ? (profile.acc || null) === id : (profile.top || '') === id;
      const locked = c.level && level < c.level && !owned;
      const cell = el('div', `clothes-cell${wearing ? ' wearing' : ''}${locked ? ' locked' : ''}`);
      cell.append(preview(lookWith(id, s), 3), el('div', 'book-name', c.name));
      if (c.brand && !designer) cell.append(el('div', 'brand-tag', c.brand));
      const b = el('button', 'btn small');
      b.type = 'button';
      if (wearing) { b.textContent = '✓ Wearing'; b.disabled = true; }
      else if (owned) { b.textContent = 'Wear'; b.classList.add('primary'); b.onclick = () => { wear(session, s, id); render(); }; }
      else if (locked) { b.textContent = `🔒 Lv ${c.level}`; b.disabled = true; }
      else {
        b.textContent = `${c.price} 🪙`; b.classList.add('primary');
        b.disabled = store.balance('coins') < c.price;
        b.onclick = () => session.atomic(() => {
          const res = buyClothes(session, id);
          if (res.error) return session.ui.toast?.(res.error);
          wear(session, s, id);
          session.ui.toast?.(c.brand ? `✨ You got the ${c.brand} ${c.name}! Very fancy.` : `You got the ${c.name}!`);
          render();
        });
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
