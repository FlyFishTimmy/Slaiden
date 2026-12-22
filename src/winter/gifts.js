// Gifts for each other under the Holiday Tree in Frostfall. Juniper (at her
// stall) wraps one of her holiday things in the paper you pick, with a note;
// it waits under the tree, a surprise, until Christmas morning (or, after
// Christmas, the next morning). Only the one it's for can open it: the thing
// inside is theirs to place, and the note is for them.
//
// Save: 'gifts' → id = { from, to, item, paper, note, wrapped, opens: 'YYYY-MM-DD', opened? }
// Also the Snowy Paddock's build panel (it shares this panel).

import { FURNITURE, itemPreview, PLACES } from '../home/furniture.js';
import { PADDOCK, WINTER_LEVELS, paddockBuilt, homeLevel, gainXp, XP } from '../core/catalog.js';
import { petCanvas, PETS } from '../art/sprites.js';
import { deviceId } from '../core/save.js';
import { worldPlayers } from '../ui/players.js';
import { TEST } from '../core/testmode.js';

const $ = (id) => document.getElementById(id);
export const PAPERS = {
  red: { name: 'Berry red', color: 0xe0453f, ribbon: 0xffd27f, css: '#e0453f', cssRibbon: '#ffd27f' },
  green: { name: 'Pine green', color: 0x57a254, ribbon: 0xe0453f, css: '#57a254', cssRibbon: '#e0453f' },
  blue: { name: 'Frost blue', color: 0x8fd0f0, ribbon: 0xfff6ea, css: '#8fd0f0', cssRibbon: '#fff6ea' },
  gold: { name: 'Starry gold', color: 0xffd27f, ribbon: 0xb8322f, css: '#ffd27f', cssRibbon: '#b8322f' },
};
export const GIFT_ITEMS = () => Object.keys(FURNITURE).filter((k) => FURNITURE[k].gift);
const NOTE_MAX = 140;

// Dates are each player's own (you may be in different time zones): a gift opens on
// Christmas morning where the one opening it is.
const dateKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function opensOn(now = new Date()) {
  if (now.getMonth() === 11 && now.getDate() < 25) return `${now.getFullYear()}-12-25`;
  const next = new Date(now); next.setDate(next.getDate() + 1);
  return dateKey(next);
}
export const canOpen = (gift, now = new Date()) => TEST || dateKey(now) >= gift.opens;

export const giftsUnder = (store) => store.list('gifts').filter((g) => g && !g.opened && FURNITURE[g.item]).sort((a, b) => (a.wrapped || 0) - (b.wrapped || 0));
export const giftsFor = (session) => giftsUnder(session.store).filter((g) => g.to === session.profile.name);

/** Who a gift from you goes to: the other player of this world. */
export function partnerName(session) {
  const me = session.profile.name;
  const other = worldPlayers(session.store).find((p) => p.name !== me);
  if (other) return other.name;
  for (const st of session.remotes.values()) if (st.name && st.name !== me) return st.name;
  return null;
}

/** Wrap a gift. Returns { error } or { ok }. */
export function wrapGift(session, item, paper, note) {
  const { store } = session, f = FURNITURE[item], to = partnerName(session);
  if (!f?.gift) return { error: 'Juniper doesn\'t have that.' };
  if (!to) return { error: 'Your partner hasn\'t joined this world yet. Invite them first!' };
  if (!PAPERS[paper]) paper = 'red';
  if (!store.spend('coins', f.price)) return { error: `You need ${f.price} coins for the ${f.name}.` };
  const id = `${deviceId().slice(0, 8)}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  store.put('gifts', id, { from: session.profile.name || 'Someone', to, item, paper, note: String(note || '').slice(0, NOTE_MAX), wrapped: Date.now(), opens: opensOn() });
  return { ok: true, to };
}

/** Build the Snowy Paddock. Returns { error } or { ok }. */
export function buildPaddock(session) {
  const { store } = session, P = PADDOCK;
  if (paddockBuilt(store)) return { error: 'The Snowy Paddock is already built.' };
  if (homeLevel(store) < P.level) return { error: `The ${P.name} needs Home Level ${P.level}.` };
  if (store.balance('wood') < P.wood) return { error: `You need ${P.wood} wood (you have ${store.balance('wood')}). Chop trees in the woods east of the valley!` };
  if (!store.spend('coins', P.price)) return { error: `You need ${P.price} coins.` };
  store.spend('wood', P.wood);
  store.put('winter', 'paddock', { by: session.profile.name || 'Someone', at: Date.now() });
  gainXp(store, XP.build);
  return { ok: true };
}

export function setupGifts(session) {
  const { store, ui } = session;
  const panel = $('winter-panel'), body = $('winter-body');
  let view = 'tree', pick = null, paper = 'red', note = '', reveal = null;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const button = (text, cls, onclick, disabled = false) => { const b = el('button', `btn small${cls ? ` ${cls}` : ''}`, text); b.type = 'button'; b.onclick = onclick; b.disabled = disabled; return b; };
  const box = (p, size = 28) => {
    const c = el('div', 'gift-box');
    c.style.setProperty('--paper', PAPERS[p]?.css || PAPERS.red.css);
    c.style.setProperty('--ribbon', PAPERS[p]?.cssRibbon || PAPERS.red.cssRibbon);
    c.style.width = c.style.height = `${size}px`;
    return c;
  };
  const daysUntil = (key) => { const [y, m, d] = key.split('-').map(Number); return Math.max(0, Math.ceil((new Date(y, m - 1, d) - new Date()) / 86400000)); };
  const whenText = (g) => {
    if (canOpen(g)) return 'Ready to open!';
    const n = daysUntil(g.opens), xmas = g.opens.endsWith('-12-25');
    return `Opens ${xmas ? 'on Christmas morning' : 'tomorrow morning'}${n > 1 ? ` (in ${n} days)` : ''} ✨`;
  };

  function render() {
    if (panel.hidden) return;
    body.innerHTML = '';
    if (view === 'paddock') return renderPaddock();
    $('winter-title').textContent = view === 'wrap' ? "🎁 Juniper's Gift Wrap" : '🎄 Under the Holiday Tree';
    const tabs = el('div', 'shop-tabs');
    for (const [id, label] of [['tree', 'Under the tree'], ['wrap', 'Wrap a gift']]) {
      const t = el('button', `shop-tab${id === view ? ' active' : ''}`, label);
      t.type = 'button';
      t.onclick = () => { view = id; reveal = null; render(); };
      tabs.append(t);
    }
    body.append(tabs);
    if (reveal) return renderReveal();
    if (view === 'wrap') renderWrap(); else renderTree();
  }

  function renderTree() {
    const me = session.profile.name, all = store.list('gifts').filter((g) => g && FURNITURE[g.item]);
    const mine = all.filter((g) => !g.opened && g.to === me), sent = all.filter((g) => !g.opened && g.from === me);
    const opened = all.filter((g) => g.opened && (g.to === me || g.from === me)).sort((a, b) => b.opened - a.opened).slice(0, 6);
    if (!mine.length && !sent.length && !opened.length) {
      body.append(el('p', 'bag-sub', 'Nothing under the tree yet. Juniper (at the stall with the striped roof) wraps holiday things with a note, for your partner to find here. They open on Christmas morning ✨'));
      return;
    }
    if (mine.length) body.append(el('h3', 'help-title', 'For you'));
    for (const g of mine) {
      const r = el('div', 'egg-row');
      const info = el('div', 'bag-info');
      info.append(el('div', 'bag-name', `A gift from ${g.from}`), el('div', 'bag-sub', `${PAPERS[g.paper]?.name || 'Wrapped'} paper · ${whenText(g)}`));
      r.append(box(g.paper), info, button(canOpen(g) ? 'Open!' : '🔒 Wait', canOpen(g) ? 'primary' : '', () => openGift(g.id), !canOpen(g)));
      body.append(r);
    }
    if (sent.length) body.append(el('h3', 'help-title', 'From you'));
    for (const g of sent) {
      const r = el('div', 'egg-row');
      const info = el('div', 'bag-info');
      info.append(el('div', 'bag-name', `${FURNITURE[g.item].name} for ${g.to}`), el('div', 'bag-sub', `Waiting under the tree · ${g.to} can open it ${g.opens.endsWith('-12-25') ? 'on Christmas morning' : 'tomorrow'}`));
      r.append(box(g.paper), info);
      body.append(r);
    }
    if (opened.length) body.append(el('h3', 'help-title', 'Opened'));
    for (const g of opened) {
      const r = el('div', 'egg-row');
      const art = itemPreview(g.item, 36); art.classList.add('shop-art');
      const info = el('div', 'bag-info');
      info.append(el('div', 'bag-name', g.to === me ? `${FURNITURE[g.item].name} from ${g.from}` : `${g.to} opened your ${FURNITURE[g.item].name} ❤️`));
      if (g.note && g.to === me) info.append(el('div', 'gift-note', `“${g.note}”`));
      r.append(art, info);
      body.append(r);
    }
  }

  function renderWrap() {
    const to = partnerName(session);
    if (!to) { body.append(el('p', 'bag-sub', 'Juniper: "Who\'s it for? Your partner hasn\'t joined this world yet. Send them the invite!"')); return; }
    body.append(el('p', 'bag-sub', `Juniper: "Pick something for ${to}, a paper, and write them a note. It's a secret until they open it!"`));
    const items = GIFT_ITEMS();
    if (!pick || !items.includes(pick)) pick = items[0];
    const grid = el('div', 'gift-grid');
    for (const k of items) {
      const f = FURNITURE[k];
      const b = el('button', `gift-pick${k === pick ? ' active' : ''}`);
      b.type = 'button';
      const art = itemPreview(k, 44);
      b.append(art, el('span', 'gift-name', f.name), el('span', 'gift-price', `${f.price} 🪙 · ${PLACES[f.place]}`));
      b.onclick = () => { pick = k; render(); };
      grid.append(b);
    }
    body.append(grid);
    const papers = el('div', 'gift-papers');
    papers.append(el('span', 'bag-sub', 'Paper:'));
    for (const [id, p] of Object.entries(PAPERS)) {
      const b = el('button', `gift-paper${id === paper ? ' active' : ''}`);
      b.type = 'button';
      b.title = p.name;
      b.setAttribute('aria-label', p.name);
      b.append(box(id, 22));
      b.onclick = () => { paper = id; render(); };
      papers.append(b);
    }
    body.append(papers);
    const ta = el('textarea', 'gift-text');
    ta.maxLength = NOTE_MAX;
    ta.rows = 2;
    ta.placeholder = `A note for ${to} (optional)`;
    ta.value = note;
    ta.oninput = () => { note = ta.value; };
    body.append(ta);
    const f = FURNITURE[pick];
    const go = button(`Wrap the ${f.name} for ${to} · ${f.price} 🪙`, 'primary', () => session.atomic(() => {
      const res = wrapGift(session, pick, paper, note);
      if (res.error) return ui.toast?.(res.error);
      session.sfx?.('ding');
      ui.toast?.(`Wrapped! It's under the Holiday Tree for ${res.to} 🎁`);
      note = '';
      view = 'tree';
      render();
    }), store.balance('coins') < f.price);
    go.classList.add('gift-go');
    body.append(go);
  }

  function openGift(id) {
    session.atomic(() => {
      const g = store.get('gifts', id);
      if (!g || g.opened || g.to !== session.profile.name || !canOpen(g)) return;
      store.put('gifts', id, { ...g, opened: Date.now() });
      if (!store.balance(`furn_${g.item}`)) gainXp(store, XP.decor); // XP for a new kind of thing only, like buying decor
      store.add(`furn_${g.item}`, 1);
      reveal = { ...g, id };
      session.music?.jingle?.();
      render();
    });
  }

  function renderReveal() {
    const g = reveal, f = FURNITURE[g.item];
    const card = el('div', 'gift-reveal');
    const art = itemPreview(g.item, 96);
    card.append(el('div', 'ac-kicker', `From ${g.from}`), art, el('h2', 'level-title', f.name));
    if (g.note) card.append(el('p', 'gift-note', `“${g.note}”`));
    card.append(el('p', 'bag-sub', `It's yours! Place it ${f.place === 'valley' ? 'outside' : `in the ${PLACES[f.place].toLowerCase()}`} with Decorate.`));
    card.append(button('Thank you! ❤️', 'primary', () => { reveal = null; render(); }));
    body.append(card);
  }

  function renderPaddock() {
    const P = PADDOCK, built = paddockBuilt(store), lvl = homeLevel(store);
    $('winter-title').textContent = `❄️ The ${P.name}`;
    body.append(el('p', 'bag-sub', built
      ? 'Your pets\' winter home. Move up to 8 pets here from their cards (Move to…), and buy them snow piles, sleds and an igloo in the Shop (Decor → Snowy Paddock).'
      : 'A fenced patch of fresh snow in Frostfall, for up to 8 of your pets to live and play in. Building it also brings winter friends to the eggs (the rarer ones as your Home Level grows):'));
    const row = el('div', 'gift-pets');
    for (const sp of P.unlocks) { const c = petCanvas(sp, 3); c.title = PETS[sp].name; const cell = el('div', 'gift-pet'); cell.append(c, el('span', 'gift-name', PETS[sp].name), el('span', 'gift-price', `${PETS[sp].rarity}${WINTER_LEVELS[sp] > P.level ? ` · Lv ${WINTER_LEVELS[sp]}` : ''}`)); row.append(cell); }
    body.append(row);
    if (built) return;
    const need = [
      [`Home Level ${P.level}`, lvl >= P.level],
      [`${P.wood} wood (you have ${store.balance('wood')})`, store.balance('wood') >= P.wood],
      [`${P.price} coins`, store.balance('coins') >= P.price],
    ];
    const list = el('div', 'obs-need');
    for (const [text, ok] of need) list.append(el('div', `obs-req${ok ? ' ok' : ''}`, `${ok ? '✓' : '○'} ${text}`));
    body.append(list);
    body.append(button(`Build the ${P.name}`, 'primary', () => session.atomic(() => {
      const res = buildPaddock(session);
      if (res.error) return ui.toast?.(res.error);
      session.sfx?.('fanfare', 2);
      ui.toast?.('The Snowy Paddock is built! Winter friends can hatch now, and pets can move in from their cards ❄️');
      render();
    }), !need.every(([, ok]) => ok)));
  }

  const open = (which = 'tree') => { view = which; reveal = null; panel.hidden = false; session.typing = true; render(); $('winter-close').focus(); };
  const close = () => { panel.hidden = true; session.typing = false; reveal = null; };
  $('winter-close').onclick = close;
  panel.addEventListener('click', (e) => { if (e.target === panel) close(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) close(); });

  // Let each of you know: a new gift for you, and when yours was opened.
  const seen = new Set(store.list('gifts').map((g) => `${g.id}:${g.opened ? 1 : 0}`));
  store.onChange(() => {
    const me = session.profile.name;
    for (const g of store.list('gifts')) {
      const k = `${g.id}:${g.opened ? 1 : 0}`;
      if (seen.has(k)) continue;
      seen.add(k);
      if (!g.opened && g.to === me && g.from !== me) ui.toast?.(`${g.from} left a gift for you under the Holiday Tree in Frostfall 🎁`);
      if (g.opened && g.from === me && g.to !== me) ui.toast?.(`${g.to} opened your gift! ❤️`);
    }
    if (!panel.hidden && !reveal) render();
  });

  session.gifts = { open, close, paddock: () => open('paddock') };
  return session.gifts;
}
