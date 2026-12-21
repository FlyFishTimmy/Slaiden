// The rooms panel: opened from the doorway in the cottage or the Pet House.
// Lists that house's extra rooms (home/rooms.js): build one with coins and
// wood, or walk into one you've already built.

import { ROOMS, HOUSES, roomsOf, roomBuilt, buildRoom } from '../home/rooms.js';
import { buildRoomMap, ROOM } from '../maps/room.js';
import { gridToCanvas } from '../art/sprites.js';
import { homeLevel } from '../core/catalog.js';

const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const previews = {};

function preview(id) {
  if (!previews[id]) { const m = buildRoomMap(ROOMS[id].style); previews[id] = gridToCanvas(m.ground, m.W, m.H); }
  const c = document.createElement('canvas');
  c.width = ROOM.W; c.height = ROOM.H;
  c.getContext('2d').drawImage(previews[id], 0, 0);
  c.className = 'room-preview';
  return c;
}

/** enter(roomId) walks you into a room (main.js hands it the scene's goTo). */
export function setupRoomsPanel(session, enter) {
  const panel = $('rooms-panel'), list = $('rooms-list'), { store } = session;
  let house = 'cottage';

  function render() {
    if (panel.hidden) return;
    $('rooms-title').textContent = `Rooms of the ${HOUSES[house]}`;
    $('rooms-have').textContent = `You have ${store.balance('coins')} 🪙 and ${store.balance('wood')} 🪵 wood.`;
    list.innerHTML = '';
    for (const [id, r] of roomsOf(house)) {
      const built = roomBuilt(store, id), locked = homeLevel(store) < r.level;
      const row = el('div', `room-row${built ? ' built' : ''}${locked && !built ? ' locked' : ''}`);
      const info = el('div', 'bag-info');
      info.append(el('div', 'bag-name', `${r.emoji} ${r.name}`), el('div', 'bag-sub', built ? `${r.blurb}${store.get('rooms', id) ? ` Built by ${store.get('rooms', id).by}.` : ' (Open in test mode.)'}` : r.blurb));
      if (!built) info.append(el('div', 'room-cost', locked ? `Unlocks at Home Level ${r.level}` : `${r.price} 🪙 · ${r.wood} 🪵`));
      const b = el('button', `btn small${built ? ' primary' : ''}`);
      b.type = 'button';
      if (built) { b.textContent = 'Go in ›'; b.onclick = () => { close(); enter(id); }; }
      else if (locked) { b.textContent = `🔒 Lv ${r.level}`; b.disabled = true; }
      else {
        b.textContent = 'Build';
        b.className = 'btn small primary';
        b.disabled = store.balance('coins') < r.price || store.balance('wood') < r.wood;
        b.onclick = () => session.atomic(() => {
          const res = buildRoom(session, id);
          if (res.error) return session.ui.toast?.(res.error);
          session.sfx?.('fanfare');
          session.ui.toast?.(`The ${r.name} is built! 🔨 Decorate it with things from the Shop.`);
          render();
        });
      }
      row.append(preview(id), info, b);
      list.append(row);
    }
    if (!store.balance('wood')) list.append(el('p', 'bag-aquarium', 'Tip: wood comes from the woods east of the valley. Walk past the Pet House and chop a few trees together!'));
  }

  const open = (which) => { house = which || house; panel.hidden = false; render(); $('rooms-close').focus(); };
  const close = () => { panel.hidden = true; };
  $('rooms-close').onclick = close;
  panel.addEventListener('click', (e) => { if (e.target === panel) close(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) close(); });
  store.onChange(render);
  session.rooms = { open, close };
  return session.rooms;
}
