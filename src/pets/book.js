// The Pet Book: every species, with the ones you haven't met shown as
// silhouettes and a hint about the habitat they need.

import { PETS, PET_RARITIES, petCanvas } from '../art/sprites.js';
import { unlockedSpecies, habitatOf } from '../core/catalog.js';

const $ = (id) => document.getElementById(id);

/** Species you've hatched (or been gifted). */
export function metSpecies(store) {
  const set = new Set(store.list('met').map((m) => m.id));
  for (const p of store.list('pets')) set.add(p.species);
  return set;
}

function silhouette(species) {
  const c = petCanvas(species, 4);
  const ctx = c.getContext('2d');
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = '#5c4d61';
  ctx.fillRect(0, 0, c.width, c.height);
  return c;
}

export function setupBook(session) {
  const { store } = session;
  const panel = $('book-panel'), grid = $('book-grid');
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  function render() {
    if (panel.hidden) return;
    grid.innerHTML = '';
    const met = metSpecies(store), open = unlockedSpecies(store);
    const ids = Object.keys(PETS).sort((a, b) => PET_RARITIES.indexOf(PETS[a].rarity) - PET_RARITIES.indexOf(PETS[b].rarity));
    for (const id of ids) {
      const p = PETS[id], seen = met.has(id);
      const cell = el('div', `book-cell rarity-${p.rarity}${seen ? '' : ' unseen'}`);
      cell.append(seen ? petCanvas(id, 4) : silhouette(id));
      cell.append(el('div', 'book-name', seen ? p.name : '???'), el('div', 'book-rarity', p.rarity));
      let hint;
      if (seen) hint = 'Met!';
      else if (open.has(id)) hint = 'Can hatch now!';
      else { const h = habitatOf(id); hint = h ? `${h[1].hint[0].toUpperCase()}${h[1].hint.slice(1)}. Build the ${h[1].name}.` : 'Rare and mysterious'; }
      cell.append(el('div', 'book-hint', hint));
      grid.append(cell);
    }
    $('book-count').textContent = `${met.size} / ${ids.length} met`;
  }

  store.onChange(render);
  const open = () => { panel.hidden = false; session.typing = true; render(); $('book-close').focus(); };
  const close = () => { panel.hidden = true; session.typing = !$('pets-panel').hidden; };
  $('book-close').onclick = close;
  panel.addEventListener('click', (e) => { if (e.target === panel) close(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { e.stopImmediatePropagation(); close(); } }, true);
  $('book-open').onclick = open;
  session.book = { open, close };
  return session.book;
}
