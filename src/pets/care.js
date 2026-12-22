// Caring for pets: feeding and petting grow their bond. Each new bond heart
// pays a little reward. Bond lives on the pet in the shared save.

import { CROPS, KIBBLE, BOND_HEARTS, XP, RECIPES, GOLDEN, bondHearts, gainXp } from '../core/catalog.js';

const PET_COOLDOWN = 10 * 60 * 1000;
const lastPet = new Map(); // petId -> time, this device only

/** Foods you have: [{ id, name, amount, food }] — kibble, crops (and golden ones) and dishes. */
export function foods(store) {
  const out = [{ id: 'food_kibble', name: KIBBLE.name, amount: store.balance('food_kibble'), food: KIBBLE.food }];
  for (const [id, c] of Object.entries(CROPS)) out.push({ id: `crop_${id}`, name: c.name, amount: store.balance(`crop_${id}`), food: c.food }, { id: `gold_${id}`, name: `Golden ${c.name}`, amount: store.balance(`gold_${id}`), food: c.food * GOLDEN.food });
  for (const [id, r] of Object.entries(RECIPES)) out.push({ id: `dish_${id}`, name: r.name, amount: store.balance(`dish_${id}`), food: r.food });
  return out.filter((f) => f.amount > 0);
}

function addBond(session, petId, pts) {
  const { store } = session, pet = store.get('pets', petId);
  if (!pet) return null;
  const before = bondHearts(pet);
  const next = { ...pet, bondXp: (pet.bondXp || 0) + pts };
  const after = bondHearts(next);
  next.bond = after;
  store.put('pets', petId, next);
  if (after > before) {
    const coins = 25 * after;
    store.add('coins', coins);
    gainXp(store, 20 * after);
    session.ui.toast?.(`💖 ${pet.name} and you are closer than ever! Bond ♥${after} · +${coins} coins`);
  }
  return next;
}

/** Feed with a food id from foods(). Prefers the pet's favourite if it's a Foodie. */
export function feedPet(session, petId, foodId) {
  const { store } = session, pet = store.get('pets', petId);
  const f = foods(store).find((x) => x.id === foodId);
  if (!pet || !f) return { error: 'No food like that in the bag.' };
  if (!store.spend(foodId, 1)) return { error: 'No food like that in the bag.' };
  const pts = Math.round(f.food * (pet.traits?.includes('Foodie') ? 1.5 : 1));
  session.sfx?.('munch');
  addBond(session, petId, pts);
  gainXp(store, XP.feed);
  return { ok: true, pts, name: f.name };
}

export function petPet(session, petId) {
  const now = Date.now(), last = lastPet.get(petId) || 0;
  if (now - last < PET_COOLDOWN) return { ok: true, pts: 0 }; // still lovely, just no points
  lastPet.set(petId, now);
  const pet = session.store.get('pets', petId);
  session.sfx?.('pet');
  const pts = pet?.traits?.includes('Cuddly') ? 4 : 2;
  addBond(session, petId, pts);
  gainXp(session.store, XP.pet);
  return { ok: true, pts };
}

/** "12 / 20 to ♥2" */
export function bondProgress(pet) {
  const h = bondHearts(pet), pts = pet.bondXp || 0;
  if (h >= BOND_HEARTS.length) return 'Best friends forever!';
  const need = BOND_HEARTS[h];
  return `${Math.min(pts, need)} / ${need} bond to ♥${h + 1}`;
}
