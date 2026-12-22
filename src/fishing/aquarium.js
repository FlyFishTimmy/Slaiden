// The tanks. Each kept fish is an entity in the save ('aquarium' type), so it
// syncs to both of you, and lives in its own water's tank: the Pond tank in the
// Pet House, the River and Sea tanks in the Aquarium house by the river, the
// Ice tank in the Glacier Aquarium in Frostfall. Fish
// swim on the shared clock, so you see the same fish in the same places.

import { FISH, WATERS, fishOf } from './fishing.js';
import { INTERIOR } from '../maps/interior.js';
import { clockLabel } from '../core/lighting.js';
import { deviceId } from '../core/save.js';
import { FISH_SPRITES } from '../art/sprites.js';
import { hasHabitat, gainXp, XP } from '../core/catalog.js';
import { TEST } from '../core/testmode.js';

export const waterOf = (species) => FISH[species]?.water || 'pond';

/** Every kept fish (optionally only one water's tank). */
export function aquariumFish(store, water) {
  return store.list('aquarium').filter((f) => FISH[f.species] && (!water || waterOf(f.species) === water)).sort((a, b) => (a.id < b.id ? -1 : 1));
}

export const tankCapacity = (store, water = 'pond') => (water === 'pond' ? 40 + (hasHabitat(store, 'grotto') ? 20 : 0) : 30);

/** Fish of a water that aren't in its tank yet. */
export function missingFish(store, water) {
  const have = new Set(aquariumFish(store, water).map((f) => f.species));
  return fishOf(water).filter((id) => !have.has(id));
}
export const tankComplete = (store, water) => missingFish(store, water).length === 0;

/** Can you fish (and keep fish) in this water yet? */
export function waterOpen(store, water) {
  const after = WATERS[water]?.after;
  if (!after || TEST) return true; // test mode: every water is open, to look around
  if (store.get('waters', water)) return true; // opened once, stays open
  return waterOpen(store, after) && tankComplete(store, after);
}

/** Moves one fish of `species` from the bag into its tank. Returns { id } on success, or { error }. */
export function keepFish(store, species, keeperName) {
  const water = waterOf(species), tank = WATERS[water].tank;
  if (!waterOpen(store, water)) return { error: `The ${tank} isn't open yet.` };
  if (aquariumFish(store, water).length >= tankCapacity(store, water)) {
    return { error: water === 'pond' ? 'The Pond tank is full! The Axolotl Grotto habitat adds room.' : `The ${tank} is full!` };
  }
  if (!store.spend(`fish_${species}`, 1)) return { error: 'No fish of that kind in the bag.' };
  const isNew = missingFish(store, water).includes(species);
  const uid = `${deviceId().slice(0, 8)}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  store.put('aquarium', uid, {
    species, keptBy: keeperName || 'Someone', day: clockLabel().date,
  });
  gainXp(store, isNew ? XP.newKind : XP.keep);
  return { id: uid, isNew };
}

const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) / 4294967296; };

/** Where a fish is right now: { x, y, faceRight } (sprite centre, native px). `T` is the tank's water rectangle. */
export function fishPose(id, species, now = Date.now(), T = INTERIOR.TANK) {
  const art = FISH_SPRITES[species] || FISH_SPRITES.minnow;
  const fw = art.rows[0].length, fh = art.rows.length;
  const r1 = hash(id), r2 = hash(id + 'y'), r3 = hash(id + 's');
  const t = now / 1000;
  const slow = species === 'starfish' || species === 'seahorse' || species === 'moonjelly' ? 0.45 : 1; // drifters
  const speed = (0.05 + r3 * 0.07) * (fw < 12 ? 1.6 : fw > 17 ? 0.75 : 1) * slow; // little fish dart, big ones glide
  const phase = r1 * Math.PI * 2;
  const left = T.x + fw / 2 + 2, width = Math.max(1, T.w - fw - 4);
  const x = left + (Math.sin(t * speed + phase) * 0.5 + 0.5) * width;
  const faceRight = Math.cos(t * speed + phase) > 0;
  const top = T.y + fh / 2 + 2, bottom = T.y + T.h - 9 - fh / 2;
  const bob = species === 'moonjelly' ? Math.sin(t * 1.4 + phase) * 3 : 0; // jellies pulse up and down
  // Crayfish, loaches and starfish keep to the bottom.
  if (species === 'crayfish' || species === 'loach' || species === 'starfish' || species === 'gingergoby') return { x, y: bottom + 4 - r2 * 2, faceRight };
  const y = Math.min(bottom, Math.max(top, top + r2 * (bottom - top) + Math.sin(t * 0.13 + phase * 2) * 4 + Math.sin(t * 0.9 + phase * 3) * 0.7 + bob));
  return { x, y, faceRight };
}
