// Extra rooms for the cottage and the Pet House. A doorway in each house
// opens the rooms list: build a new room (coins + wood from the woods + a
// level), or walk into one you've built. Each room is its own little place
// (scenes/RoomScene.js) that you decorate like the others: its own themed
// decor, plus anything from its house (cottage furniture in cottage rooms,
// Pet House things in Pet House rooms).
//
// Save: 'rooms' → room id = { by, at }.

import { PLACE_NAMES } from '../core/session.js';
import { homeLevel } from '../core/catalog.js';
import { TEST } from '../core/testmode.js';

// style: the wall, its pattern, the floor and the window(s) (see maps/room.js).
export const ROOMS = {
  kitchen: { house: 'cottage', name: 'Kitchen', emoji: '🍳', price: 400, wood: 8, level: 2, blurb: 'A sunny kitchen. Put a Cozy Stove in it and cook your crops into dishes.',
    style: { wall: '#cfeadb', wall2: '#b8dcc8', trim: '#8fbfa6', pattern: 'tiles', floor: 'checker', floorA: '#f3ead8', floorB: '#d8c7a8', windows: 1 } },
  bedroom: { house: 'cottage', name: 'Bedroom', emoji: '🛏️', price: 600, wood: 12, level: 3, blurb: 'Somewhere cozy to sleep in on lazy days.',
    style: { wall: '#e3d3f5', wall2: '#d2bdee', trim: '#a990cf', pattern: 'stars', floor: 'carpet', floorA: '#c9a8d8', floorB: '#b896c9', windows: 1 } },
  bathroom: { house: 'cottage', name: 'Bathroom', emoji: '🛁', price: 800, wood: 16, level: 4, blurb: 'Bubble baths for two.',
    style: { wall: '#d6ecf7', wall2: '#bfe0f0', trim: '#8fc0da', pattern: 'tiles', floor: 'tiles', floorA: '#f6f8fb', floorB: '#dde7ef', windows: 1 } },
  sunroom: { house: 'cottage', name: 'Sunroom', emoji: '🌿', price: 1200, wood: 24, level: 6, blurb: 'Big windows, plants everywhere, and a telescope for the night sky.',
    style: { wall: '#fff2cf', wall2: '#ffe7ad', trim: '#e0b860', pattern: 'glass', floor: 'terracotta', floorA: '#e3a27a', floorB: '#cf8a64', windows: 3 } },
  playroom: { house: 'pethouse', name: 'Playroom', emoji: '🧸', price: 500, wood: 10, level: 2, blurb: 'Slides, towers and toys for your pets.',
    style: { wall: '#fff0b8', wall2: '#ffe48a', trim: '#e8b94a', pattern: 'dots', floor: 'foam', floorA: '#8fd0f0', floorB: '#ffb3c7', windows: 1 } },
  petspa: { house: 'pethouse', name: 'Pet Spa', emoji: '🫧', price: 900, wood: 18, level: 4, blurb: 'Bubbles, brushes and fluffy towels.',
    style: { wall: '#c9efe8', wall2: '#a9e2d8', trim: '#6fc2b4', pattern: 'waves', floor: 'deck', floorA: '#e8c79a', floorB: '#d2ad7c', windows: 1 } },
  naproom: { house: 'pethouse', name: 'Nap Room', emoji: '🌙', price: 1100, wood: 22, level: 5, blurb: 'Soft beds and a night-light for sleepy pets.',
    style: { wall: '#3f4a7a', wall2: '#36406c', trim: '#2b3358', pattern: 'night', floor: 'carpet', floorA: '#7a6fa8', floorB: '#6c6299', windows: 1, dark: true } },
};
export const HOUSES = { cottage: 'cottage', pethouse: 'Pet House' };

for (const [id, r] of Object.entries(ROOMS)) PLACE_NAMES[id] = `the ${r.name.toLowerCase()}`;

export const isRoom = (place) => !!ROOMS[place];
export const roomBuilt = (store, id) => TEST || !!store.get('rooms', id); // test mode: every room, to look around
export const roomsOf = (house) => Object.entries(ROOMS).filter(([, r]) => r.house === house);
/** The house a place belongs to (a room's house, or the place itself). */
export const houseOf = (place) => ROOMS[place]?.house || place;

/** Build a room. Returns { error } or { ok }. */
export function buildRoom(session, id) {
  const { store } = session, r = ROOMS[id];
  if (!r) return { error: 'No such room.' };
  if (roomBuilt(store, id)) return { error: `The ${r.name} is already built.` };
  if (homeLevel(store) < r.level) return { error: `The ${r.name} needs level ${r.level}.` };
  if (store.balance('wood') < r.wood) return { error: `You need ${r.wood} wood (you have ${store.balance('wood')}). Chop trees in the woods east of the valley!` };
  if (store.balance('coins') < r.price) return { error: `You need ${r.price} coins.` };
  store.spend('coins', r.price);
  store.spend('wood', r.wood);
  store.put('rooms', id, { by: session.profile.name || 'Someone', at: Date.now() });
  return { ok: true };
}
