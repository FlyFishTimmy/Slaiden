// Where each pet lives when it isn't out walking: the Pet House itself, or
// one of the pet rooms you've built (home/rooms.js). A pet you've moved keeps
// its home (saved on the pet as `home`); the rest are spread out on their own,
// filling the emptiest place first, so no room gets crowded. Worked out the
// same way on both screens, so nothing needs saving until you move a pet.

import { ownedPets } from './buddies.js';
import { roomsOf, roomBuilt, ROOMS } from '../home/rooms.js';
import { paddockBuilt } from '../core/catalog.js';

export const ROOM_CAP = 8; // pets per pet room; the Pet House takes everyone else

/** The places pets can live: the Pet House, then each built pet room. */
export const petPlaces = (store) => ['pethouse', ...roomsOf('pethouse').map(([id]) => id).filter((id) => roomBuilt(store, id)), ...(paddockBuilt(store) ? ['winter'] : [])];
export const placeName = (place) => (place === 'pethouse' ? 'the Pet House' : place === 'winter' ? 'the Snowy Paddock' : `the ${ROOMS[place]?.name || place}`);

/** Map petId -> place, for every pet at home (walking ones too: it's where they go back to). */
export function petHomes(store) {
  const places = petPlaces(store), count = new Map(places.map((p) => [p, 0])), homes = new Map();
  const pets = ownedPets(store);
  const auto = [];
  for (const pet of pets) {
    if (pet.home && count.has(pet.home) && (pet.home === 'pethouse' || count.get(pet.home) < ROOM_CAP)) {
      homes.set(pet.id, pet.home);
      count.set(pet.home, count.get(pet.home) + 1);
    } else auto.push(pet);
  }
  for (const pet of auto) {
    let best = 'pethouse';
    for (const p of places) if (p !== 'pethouse' && count.get(p) < ROOM_CAP && count.get(p) < count.get(best)) best = p;
    homes.set(pet.id, best);
    count.set(best, count.get(best) + 1);
  }
  return homes;
}

/** How many pets live in each place: Map place -> n. */
export function homeCounts(store) {
  const c = new Map(petPlaces(store).map((p) => [p, 0]));
  for (const place of petHomes(store).values()) c.set(place, (c.get(place) || 0) + 1);
  return c;
}

/** Move a pet to a new home. Returns { error } or { ok }. */
export function movePet(store, petId, place) {
  const pet = store.get('pets', petId);
  if (!pet) return { error: 'No such pet.' };
  if (!petPlaces(store).includes(place)) return { error: 'That room isn\'t built yet.' };
  const here = petHomes(store).get(petId);
  if (here === place) return { ok: true };
  // Only pets someone chose a room for count: the ones that were put there on their own just move along.
  const chosen = ownedPets(store).filter((p) => p.id !== petId && p.home === place).length;
  if (place !== 'pethouse' && chosen >= ROOM_CAP) return { error: `${placeName(place)[0].toUpperCase()}${placeName(place).slice(1)} is full (${ROOM_CAP} pets). Move someone out first.` };
  store.put('pets', petId, { ...pet, home: place });
  return { ok: true };
}
