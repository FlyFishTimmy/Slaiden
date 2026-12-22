// Unlocking the waters: when a tank holds one of every fish from its water,
// the next water opens (pond → river → sea) with a celebration and a reward.
// Also the Fish Log: every fish by water, with silhouettes and hints for the
// ones you haven't kept yet.

import { FISH, WATERS, WATER_ORDER, fishOf, fishHint, LUCKY_AFTER } from './fishing.js';
import { aquariumFish, tankComplete, missingFish, waterOpen } from './aquarium.js';
import { fishCanvas } from '../art/sprites.js';
import { gainXp } from '../core/catalog.js';

export const TANK_REWARD = {
  pond: { coins: 300, tokens: 3, opens: 'river', text: 'The fallen log on the path east of town has been cleared. The River is open, and the River tank is waiting in the Aquarium house!' },
  river: { coins: 600, tokens: 5, opens: 'sea', text: 'The rope across the beach is down. The Sea is open, and so is the Sea tank!' },
  sea: { coins: 1500, tokens: 10, opens: null, text: 'Every tank is full of friends. You get the Aquarium Trophy for your cottage!' },
  ice: { coins: 400, tokens: 4, opens: null, title: 'The Ice tank is full!', text: 'Every winter fish is in the Glacier Aquarium. You get a Snow Globe for your cottage!' },
};

const $ = (id) => document.getElementById(id);
const RARITY_COLOR = { Common: '#7a6a6a', Uncommon: '#4f9a5a', Rare: '#4f74c9', Epic: '#8a5ad6', Legendary: '#e0a020' };

/** Records every tank that's newly complete and pays its reward once. Returns the waters it completed. */
export function checkTanks(store) {
  const done = [];
  for (const w of WATER_ORDER) {
    if (!waterOpen(store, w) || !tankComplete(store, w) || store.get('tanks', w)) continue;
    const r = TANK_REWARD[w];
    store.put('tanks', w, { at: Date.now() });
    if (r.opens) store.put('waters', r.opens, { at: Date.now() });
    store.add('coins', r.coins);
    store.add('tokens', r.tokens);
    if (w === 'sea') store.add('furn_trophy', 1);
    if (w === 'ice') store.add('furn_snowglobe', 1);
    gainXp(store, 250);
    done.push(w);
  }
  return done;
}

export function setupWaters(session) {
  const { store } = session;
  const seen = new Set(WATER_ORDER.filter((w) => store.get('tanks', w)));
  // Only one of you pays the reward (the one with the lower id, or whoever is alone).
  const payer = () => !session.remotes.size || [session.selfId, ...session.remotes.keys()].sort()[0] === session.selfId;
  store.onChange(() => {
    if (payer()) checkTanks(store);
    for (const w of WATER_ORDER) if (store.get('tanks', w) && !seen.has(w)) { seen.add(w); celebrate(w); }
    if (!$('fishlog-panel').hidden) renderLog();
  });

  function celebrate(w) {
    const r = TANK_REWARD[w], card = $('unlock-card');
    card.innerHTML = '';
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
    card.append(el('div', 'ac-kicker', `${WATERS[w].tank} complete!`));
    card.append(el('h2', 'level-title', r.title || (r.opens ? `The ${WATERS[r.opens].name} is open!` : 'All three tanks complete!')));
    const row = el('div', 'unlock-fish');
    for (const id of fishOf(w)) row.append(fishCanvas(id, 3));
    card.append(row, el('p', 'ac-fact', r.text), el('p', 'ac-fact', `+${r.coins} coins · +${r.tokens} tokens`));
    const ok = el('button', 'btn primary', 'Yay!');
    ok.type = 'button';
    ok.onclick = () => { $('unlock-panel').hidden = true; session.typing = false; };
    card.append(ok);
    $('unlock-panel').hidden = false;
    session.typing = true;
    session.music?.jingle?.();
    ok.focus();
  }

  // ---------- Fish Log ----------
  function renderLog() {
    const list = $('fishlog-list');
    list.innerHTML = '';
    for (const w of WATER_ORDER) {
      const open = waterOpen(store, w), ids = fishOf(w), missing = new Set(missingFish(store, w));
      const sec = document.createElement('section');
      sec.className = 'fishlog-water';
      const h = document.createElement('h3');
      h.className = 'help-title';
      h.textContent = open ? `${WATERS[w].tank} · ${ids.length - missing.size} / ${ids.length}${missing.size ? '' : ' ✓'}` : `${WATERS[w].name} · 🔒 complete the ${WATERS[WATERS[w].after].tank} to open`;
      sec.append(h);
      if (open && missing.size) {
        const streak = store.balance(`streak_${w}`);
        const p = document.createElement('p');
        p.className = 'bag-sub';
        p.textContent = streak >= LUCKY_AFTER ? '✨ Lucky streak! The next bite here is a fish you\'re missing (if it\'s biting at this time of day).' : `Lucky streak: ${streak} / ${LUCKY_AFTER} catches without a new fish. At ${LUCKY_AFTER}, a missing fish is sure to bite.`;
        sec.append(p);
      }
      const grid = document.createElement('div');
      grid.className = 'book-grid';
      for (const id of ids) {
        const f = FISH[id], known = !missing.has(id);
        const cell = document.createElement('div');
        cell.className = `book-cell${known ? '' : ' unknown'}`;
        const art = fishCanvas(id, 3);
        if (!known) art.style.filter = 'brightness(0) opacity(.35)';
        const name = document.createElement('div');
        name.className = 'book-name';
        name.textContent = known || open ? f.name : '???';
        const sub = document.createElement('div');
        sub.className = 'book-hint';
        sub.style.color = RARITY_COLOR[f.rarity];
        sub.textContent = known ? `${f.rarity} · in the tank` : open ? `${f.rarity} · ${fishHint(id)}` : f.rarity;
        cell.append(art, name, sub);
        grid.append(cell);
      }
      sec.append(grid);
      list.append(sec);
    }
  }
  const open = () => { $('fishlog-panel').hidden = false; session.typing = true; renderLog(); $('fishlog-close').focus(); };
  const close = () => { $('fishlog-panel').hidden = true; session.typing = false; };
  $('fishlog-close').onclick = close;
  $('fishlog-panel').addEventListener('click', (e) => { if (e.target === $('fishlog-panel')) close(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('fishlog-panel').hidden) close(); });
  session.fishLog = { open, close, toggle: () => ($('fishlog-panel').hidden ? open() : close()) };
  return session.fishLog;
}

export { aquariumFish };
