// The shared aquarium in the Pet House. Each kept fish is an entity in the
// save ('aquarium' type), so it syncs to both of you. Fish swim on the shared
// clock, so you see the same fish in the same places on both screens.

import { FISH } from './fishing.js';
import { INTERIOR } from './interior.js';
import { clockLabel } from './lighting.js';
import { deviceId } from './save.js';
import { FISH_SPRITES } from './sprites.js';
import { tankCapacity, gainXp, XP } from './catalog.js';

export function aquariumFish(store) {
  return store.list('aquarium').filter((f) => FISH[f.species]).sort((a, b) => (a.id < b.id ? -1 : 1));
}

/** Moves one fish of `species` from the bag into the aquarium. Returns { id } on success, or { error }. */
export function keepFish(store, species, keeperName) {
  if (aquariumFish(store).length >= tankCapacity(store)) return { error: 'The aquarium is full! The Axolotl Grotto habitat adds room.' };
  if (!store.spend(`fish_${species}`, 1)) return { error: 'No fish of that kind in the bag.' };
  const uid = `${deviceId().slice(0, 8)}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  store.put('aquarium', uid, {
    species, keptBy: keeperName || 'Someone', day: clockLabel().date,
  });
  gainXp(store, XP.keep);
  return { id: uid };
}

const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) / 4294967296; };

/** Where a fish is right now: { x, y, faceRight } (sprite centre, native px). */
export function fishPose(id, species, now = Date.now()) {
  const T = INTERIOR.TANK;
  const art = FISH_SPRITES[species] || FISH_SPRITES.minnow;
  const fw = art.rows[0].length, fh = art.rows.length;
  const r1 = hash(id), r2 = hash(id + 'y'), r3 = hash(id + 's');
  const t = now / 1000;
  const speed = (0.05 + r3 * 0.07) * (fw < 12 ? 1.6 : fw > 17 ? 0.75 : 1); // little fish dart, big ones glide
  const phase = r1 * Math.PI * 2;
  const left = T.x + fw / 2 + 2, width = T.w - fw - 4;
  const x = left + (Math.sin(t * speed + phase) * 0.5 + 0.5) * width;
  const faceRight = Math.cos(t * speed + phase) > 0;
  const top = T.y + fh / 2 + 2, bottom = T.y + T.h - 9 - fh / 2;
  const y = Math.min(bottom, Math.max(top, top + r2 * (bottom - top) + Math.sin(t * 0.13 + phase * 2) * 4 + Math.sin(t * 0.9 + phase * 3) * 0.7));
  return { x, y, faceRight };
}
