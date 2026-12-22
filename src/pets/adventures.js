// Pet adventures: send a pet on a timed trip, collect coins (and maybe tokens
// or crops) when they're back. Trips run on real time, so they continue while
// you're offline. Rarer pets bring back more; traits help too.
//
// Pacing: only a few pets can be out at once (more as your Home Level grows),
// and the first TRIPS_FULL trips back each day bring full treasure; after that
// pets bring back a third (they're tired!). Without this a big family of pets
// on long trips made tens of thousands of coins a day.

import { TRIPS, RARITY_BOOST, CROPS, homeLevel, gainXp, XP, bondHearts, todayKey } from '../core/catalog.js';

export const TRIPS_FULL = 5;
export const tripSlots = (level) => (level >= 8 ? 4 : level >= 5 ? 3 : 2);
export const tripsToday = (store) => store.get('tripday', todayKey())?.n || 0;
import { PETS, petCanvas } from '../art/sprites.js';
import { ownedPets } from './buddies.js';
import { rng, formatLeft } from './hatching.js';

const $ = (id) => document.getElementById(id);

/** How long a trip takes for this pet, in ms. Zoomies pets are quicker. */
export function tripMs(dest, pet) {
  const base = TRIPS[dest].min * 60000;
  return Math.round(base * (pet?.traits?.includes('Zoomies') ? 0.8 : 1));
}

/** What a trip brings back. Decided by the trip itself, so both screens agree. */
export function tripLoot(trip, pet) {
  const t = TRIPS[trip.dest], r = rng(`${trip.pet}:${trip.start}`);
  const traits = pet?.traits || [];
  let mult = RARITY_BOOST[pet?.rarity] || 1;
  if (traits.includes('Brave')) mult *= 1.15;
  if (traits.includes('Sunny')) mult *= 1.1;
  if (pet?.shiny) mult *= 1.2;
  mult *= 1 + 0.05 * bondHearts(pet || {});
  const coins = Math.round((t.coins[0] + r() * (t.coins[1] - t.coins[0])) * mult);
  let tokenChance = t.token * (traits.includes('Curious') ? 1.5 : 1);
  let tokens = 0;
  while (tokenChance > 0) { if (r() < Math.min(1, tokenChance)) tokens++; tokenChance -= 1; }
  const cropChance = traits.includes('Foodie') ? 0.9 : 0.45;
  const crops = r() < cropChance ? 1 + Math.floor(r() * 2) : 0;
  // the deep trips sometimes bring back seeds for wild crops you can't buy
  const seed = t.seed && r() < t.seed[1] ? t.seed[0] : null;
  return { coins, tokens, crop: crops ? t.find : null, crops, seed };
}

export function startTrip(session, petId, dest) {
  const { store } = session, pet = store.get('pets', petId), t = TRIPS[dest];
  if (!pet) return { error: 'That pet is not here.' };
  if (store.get('trips', petId)) return { error: `${pet.name} is already on an adventure.` };
  if (homeLevel(store) < t.level) return { error: `${t.name} unlocks at Home Level ${t.level}.` };
  const slots = tripSlots(homeLevel(store));
  if (store.list('trips').length >= slots) return { error: `${slots} pets can explore at once. Wait for one to come home first!` };
  const start = Date.now();
  store.put('trips', petId, { pet: petId, dest, start, dur: tripMs(dest, pet), by: session.profile.name || 'Someone' });
  session.dropBuddy?.(petId);
  return { ok: true };
}

export function collectTrip(session, petId) {
  const { store } = session, trip = store.get('trips', petId);
  if (!trip || Date.now() < trip.start + trip.dur) return null;
  const pet = store.get('pets', petId);
  const loot = tripLoot(trip, pet), day = todayKey(), done = tripsToday(store);
  if (done >= TRIPS_FULL) { loot.coins = Math.ceil(loot.coins / 3); loot.tokens = 0; loot.tired = true; }
  store.put('tripday', day, { n: done + 1 });
  store.remove('trips', petId);
  store.add('coins', loot.coins);
  if (loot.tokens) store.add('tokens', loot.tokens);
  if (loot.crop) store.add(`crop_${loot.crop}`, loot.crops);
  if (loot.seed) store.add(`seed_${loot.seed}`, 1);
  if (pet) store.put('pets', petId, { ...pet, bondXp: (pet.bondXp || 0) + 5 });
  gainXp(store, XP.trip + TRIPS[trip.dest].level * 5);
  return { ...loot, pet };
}

const lootText = (l) => [`${l.coins} coins`, l.tokens ? `${l.tokens} token${l.tokens > 1 ? 's' : ''}` : '', l.crop ? `${l.crops} ${CROPS[l.crop].name.toLowerCase()}${l.crops > 1 ? 's' : ''}` : '', l.seed ? `a ${CROPS[l.seed].name} seed 🌱` : ''].filter(Boolean).join(', ');

export function setupAdventures(session) {
  const { store, ui } = session;
  const panel = $('trip-panel'), list = $('trip-list');
  let dest = 'meadow';
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  function render() {
    if (panel.hidden) return;
    list.innerHTML = '';
    const level = homeLevel(store), now = Date.now();

    // Pets that are away.
    const trips = store.list('trips'), slots = tripSlots(level), full = trips.length >= slots;
    const fullLeft = Math.max(0, TRIPS_FULL - tripsToday(store));
    list.append(el('p', 'bag-aquarium', `${slots} pets can explore at once${slots < 4 ? ' (more at higher Home Levels)' : ''}. ${fullLeft ? `${fullLeft} more trip${fullLeft > 1 ? 's' : ''} today bring${fullLeft > 1 ? '' : 's'} back full treasure.` : 'Today\u2019s big treasure is found; trips still bring back a little.'}`));
    if (trips.length) {
      list.append(el('h3', 'help-title', `Out exploring · ${trips.length} / ${slots}`));
      for (const trip of trips) {
        const pet = store.get('pets', trip.id);
        const left = trip.start + trip.dur - now;
        const r = el('div', 'egg-row');
        r.append(petCanvas(pet?.species || 'mochi', 3, !!pet?.shiny, pet?.look));
        const info = el('div', 'bag-info');
        info.append(el('div', 'bag-name', `${pet?.name || 'A pet'} · ${TRIPS[trip.dest].name}`), el('div', 'bag-sub', left > 0 ? `Back in ${formatLeft(left)}` : 'Back home with treasure!'));
        const b = el('button', 'btn small primary', left > 0 ? '⏳' : 'Collect');
        b.type = 'button';
        b.disabled = left > 0;
        b.onclick = () => {
          const got = collectTrip(session, trip.id);
          if (got) ui.toast?.(`${got.pet?.name || 'Your pet'} brought back ${lootText(got)}!${got.tired ? ' (A small haul: the best treasure is found on the first trips of the day.)' : ''}`);
          render();
        };
        r.append(info, b);
        list.append(r);
      }
    }

    // Destinations.
    list.append(el('h3', 'help-title', 'Where to?'));
    const tabs = el('div', 'trip-dests');
    for (const [id, t] of Object.entries(TRIPS)) {
      const locked = level < t.level;
      const b = el('button', `trip-dest${id === dest ? ' active' : ''}${locked ? ' locked' : ''}`);
      b.type = 'button';
      b.append(el('strong', null, locked ? `🔒 ${t.name}` : t.name), el('span', null, locked ? `Home Level ${t.level}` : `${t.min} min · ${t.coins[0]}–${t.coins[1]} coins`));
      b.disabled = locked;
      b.onclick = () => { dest = id; render(); };
      tabs.append(b);
    }
    list.append(tabs, el('p', 'bag-aquarium', TRIPS[dest].desc + (TRIPS[dest].token ? ` Sometimes finds tokens.` : '')));

    // Who goes?
    const pets = ownedPets(store);
    if (!pets.length) list.append(el('p', 'bag-aquarium', 'Everyone is out exploring!'));
    for (const pet of pets) {
      const r = el('div', 'egg-row');
      r.append(petCanvas(pet.species, 3, !!pet.shiny, pet.look));
      const info = el('div', 'bag-info');
      const good = (pet.traits || []).filter((x) => ['Brave', 'Curious', 'Zoomies', 'Foodie', 'Sunny'].includes(x));
      info.append(el('div', 'bag-name', `${pet.name || PETS[pet.species].name} · ${pet.rarity}`),
        el('div', 'bag-sub', `${formatLeft(tripMs(dest, pet))}${good.length ? ` · ${good.join(', ')} helps!` : ''}`));
      const b = el('button', 'btn small primary', full ? 'Full' : 'Send');
      b.type = 'button';
      b.disabled = full;
      b.onclick = () => {
        const res = startTrip(session, pet.id, dest);
        if (res.error) return ui.toast?.(res.error);
        ui.toast?.(`${pet.name} set off for ${TRIPS[dest].name}!`);
        render();
      };
      r.append(info, b);
      list.append(r);
    }
  }

  store.onChange(render);
  setInterval(render, 1000);
  // Let you know when a pet is back.
  const told = new Set();
  setInterval(() => {
    for (const trip of store.list('trips')) {
      if (Date.now() >= trip.start + trip.dur && !told.has(`${trip.id}:${trip.start}`)) {
        told.add(`${trip.id}:${trip.start}`);
        ui.toast?.(`${store.get('pets', trip.id)?.name || 'A pet'} is back from ${TRIPS[trip.dest].name}! Collect in Adventure.`);
      }
    }
  }, 5000);

  const open = () => { panel.hidden = false; session.typing = true; render(); $('trip-close').focus(); };
  const close = () => { panel.hidden = true; session.typing = false; };
  $('trip-close').onclick = close;
  panel.addEventListener('click', (e) => { if (e.target === panel) close(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) close(); });
  session.adventures = { open, close, toggle: () => (panel.hidden ? open() : close()) };
  return session.adventures;
}
