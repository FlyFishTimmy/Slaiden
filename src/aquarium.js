// The shared aquarium in the Pet House. Each kept fish is an entity in the
// save ('aquarium' type), so it syncs to both of you. Fish swim on the shared
// clock, so you see the same fish in the same places on both screens.

import { FISH } from './fishing.js';
import { INTERIOR } from './interior.js';
import { clockLabel } from './lighting.js';
import { deviceId } from './save.js';

export function aquariumFish(store) {
  return store.list('aquarium').filter((f) => FISH[f.species]).sort((a, b) => (a.id < b.id ? -1 : 1));
}

/** Moves one fish of `species` from the bag into the aquarium. Returns an error message, or null on success. */
export function keepFish(store, species, keeperName) {
  if (aquariumFish(store).length >= INTERIOR.TANK_CAPACITY) return 'The aquarium is full!';
  if (!store.spend(`fish_${species}`, 1)) return 'No fish of that kind in the bag.';
  const uid = `${deviceId().slice(0, 8)}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  store.put('aquarium', uid, {
    species, keptBy: keeperName || 'Someone', day: clockLabel().date,
  });
  return null;
}

const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) / 4294967296; };

/** Where a fish is right now: { x, y, faceRight } (sprite centre, native px). */
export function fishPose(id, now = Date.now()) {
  const T = INTERIOR.TANK;
  const r1 = hash(id), r2 = hash(id + 'y'), r3 = hash(id + 's');
  const t = now / 1000;
  const speed = 0.12 + r3 * 0.18;
  const left = T.x + 6, width = T.w - 12;
  const phase = r1 * Math.PI * 2;
  const x = left + (Math.sin(t * speed + phase) * 0.5 + 0.5) * width;
  const faceRight = Math.cos(t * speed + phase) > 0;
  const y = T.y + 4 + r2 * (T.h - 10) + Math.sin(t * 0.9 + phase * 3) * 0.8;
  return { x, y, faceRight };
}
