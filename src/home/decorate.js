// Decorate mode: a bar along the bottom with everything you own for the room
// you're in. Pick one, then tap where it goes (it stays picked if you have
// more). Tap something already placed to pick it up and move it; drop it back
// into the bar with "Put away". Placements are shared, so you both see them.
//
// The scene does the placing (WalkScene.decoTap); this module keeps the state:
// session.deco = { active, holding, moving, open(), close(), changed() }.

import { FURNITURE, PLACES, available, itemPreview, placedOf, fitsIn } from './furniture.js';
import { TANK_PLACES, tankHomes } from '../fishing/tankdecor.js';

const $ = (id) => document.getElementById(id);

export function setupDecorate(session) {
  const bar = $('deco-bar'), items = $('deco-items'), hint = $('deco-hint');
  const deco = { active: false, holding: null, moving: null };
  const place = () => session.profile.scene;
  const decoratable = () => !!PLACES[place()] || tankHomes().has(place());

  function render() {
    if (!deco.active) return;
    const { store } = session, here = place();
    items.innerHTML = '';
    if (deco.holding) {
      const put = document.createElement('button');
      put.type = 'button';
      put.className = 'deco-item';
      put.innerHTML = '<span style="font-size:26px;line-height:44px">↩</span><span>Put away</span>';
      put.onclick = () => { deco.holding = null; changed(); };
      items.append(put);
    }
    const keys = Object.keys(FURNITURE).filter((k) => fitsIn(k, here) && (available(store, k) > 0 || deco.holding === k));
    for (const k of keys) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `deco-item${deco.holding === k ? ' holding' : ''}`;
      const n = available(store, k);
      const name = document.createElement('span');
      name.textContent = FURNITURE[k].name;
      const count = document.createElement('span');
      count.className = 'deco-n';
      count.textContent = deco.holding === k ? 'holding' : `×${n}`;
      b.append(itemPreview(k, 44), name, count);
      b.onclick = () => { deco.holding = deco.holding === k ? null : k; changed(); };
      items.append(b);
    }
    if (!keys.length) {
      const e = document.createElement('div');
      e.className = 'deco-empty';
      const tanks = Object.entries(TANK_PLACES).filter(([, t]) => t.home === here);
      const what = [PLACES[here], ...tanks.map(([, t]) => t.name)].filter(Boolean).join(' or the ');
      e.textContent = [here, ...tanks.map(([id]) => id)].some((pl) => placedOf(store, pl).length)
        ? 'Everything you own is placed. Tap something to move it, or buy more in the Shop.'
        : `Nothing to place yet. Buy things for the ${what} in the Shop (Decor tab).`;
      items.append(e);
    }
    hint.textContent = deco.holding
      ? `Tap where the ${FURNITURE[deco.holding].name} goes.`
      : 'Pick something below, or tap something placed to move it.';
  }

  function changed() { render(); }
  function open() {
    if (!decoratable()) return session.ui.toast?.('You can decorate outside, in the Cottage, the Pet House, the rooms you build and the fish tanks.');
    deco.active = true;
    bar.hidden = false;
    document.body.classList.add('decorating');
    render();
  }
  function close() {
    deco.active = false;
    deco.holding = null;
    deco.moving = null;
    bar.hidden = true;
    document.body.classList.remove('decorating');
  }
  $('deco-done').onclick = close;
  window.addEventListener('keydown', (e) => {
    if (!deco.active || session.typing) return;
    if (e.key === 'Escape') { if (deco.holding) { deco.holding = null; render(); } else close(); }
  });
  session.store.onChange(render);
  // leaving the room ends decorating
  let last = place();
  setInterval(() => { if (place() !== last) { last = place(); if (deco.active) close(); } }, 300);

  Object.assign(deco, { open, close, changed, toggle: () => (deco.active ? close() : open()) });
  session.deco = deco;
  return deco;
}
