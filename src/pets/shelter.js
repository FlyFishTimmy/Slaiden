// The animal shelter in town. Every real day (UTC, the same for both of you)
// a few animals are waiting there, each with a name, a little note about
// them, and often a coat or extra you can't hatch. Only species you've
// unlocked turn up. The day's animals are fixed the first time either of you
// looks (stored in the save), so they don't shuffle when you unlock more.

import { PETS, PET_RARITIES, petCanvas, lookText } from '../art/sprites.js';
import { RARITY_COLOR } from '../fishing/fishing.js';
import { TRAITS, rng } from './hatching.js';
import { unlockedSpecies, todayKey, gainXp } from '../core/catalog.js';
import { clockLabel } from '../core/lighting.js';
import { openAnimalCard } from './cards.js';

export const SHELTER_SIZE = 4;
const WEIGHT = { Common: 40, Uncommon: 30, Rare: 17, Epic: 9, Legendary: 4 };
export const PRICE = { Common: 150, Uncommon: 260, Rare: 500, Epic: 950, Legendary: 2200 };
export const SHELTER_SHINY = 0.04;
const ADOPT_XP = 40;

export const NAMES = [
  'Biscuit', 'Maple', 'Pebble', 'Clover', 'Mochi', 'Pudding', 'Waffles', 'Juniper', 'Bramble', 'Sprout', 'Pickle', 'Noodle',
  'Toffee', 'Peaches', 'Button', 'Hazel', 'Marbles', 'Sunny', 'Olive', 'Dumpling', 'Pip', 'Tofu', 'Muffin', 'Willow',
  'Cocoa', 'Bean', 'Sesame', 'Pumpkin', 'Fern', 'Nugget', 'Basil', 'Truffle', 'Kiwi', 'Sorbet', 'Pancake', 'Poppy',
  'Ginger', 'Taro', 'Bubbles', 'Lulu', 'Miso', 'Cinnamon', 'Daisy', 'Pretzel', 'Bonbon', 'Ziggy', 'Nori', 'Plum',
  'Wiggles', 'Cupcake', 'Honey', 'Tater', 'Snickers', 'Lentil', 'Fig', 'Puffin', 'Marshmallow', 'Acorn', 'Remy', 'Bao',
];

// Little notes: one line per trait, written as the shelter keeper would.
const TRAIT_NOTES = {
  Sleepy: ['I nap in every sunbeam and snore very softly', 'naps in every sunbeam and snores very softly'],
  Brave: ['I sniff everything new first, then guard it', 'sniffs everything new first, then guards it'],
  Foodie: ['I do a little dance for snacks', 'will do a little dance for a snack'],
  Shy: ['I hide behind the water bowl at first, but then I never leave your side', 'is shy at first, then never leaves your side'],
  Curious: ['I have to see what is inside every box', 'has to see what is inside every box'],
  Playful: ['I bring you toys whether you asked or not', 'brings everyone toys whether they asked or not'],
  Cuddly: ['I melt into a puddle when you pick me up', 'melts into a puddle when picked up'],
  Sassy: ['I have opinions about everything (mostly correct ones)', 'has opinions about everything, mostly correct ones'],
  Gentle: ['I am very careful with flowers and little ones', 'is very careful with flowers and little ones'],
  Zoomies: ['I do laps of the room at exactly bedtime', 'does laps of the room at exactly bedtime'],
  Chatty: ['I answer every question with a little squeak', 'answers every question with a little squeak'],
  Dreamy: ['I stare out of the window like I am writing poetry', 'stares out of the window like they are writing poetry'],
  Clumsy: ['I trip over my own feet, adorably', 'trips over their own feet, adorably'],
  Sunny: ['I am in a good mood every single day', 'is in a good mood every single day'],
};
const OPENERS = ['Hi, I\'m', 'Hello! My name is', 'Psst, it\'s me,', 'Nice to meet you, I\'m'];

/** The animals for one day: deterministic from the room code, the day and what's unlocked. */
export function rollShelter(code, day, unlocked) {
  const r = rng(`shelter:${code}:${day}`);
  const pool = Object.keys(PETS).filter((id) => unlocked.has(id));
  const names = new Set();
  const out = [];
  for (let i = 0; i < SHELTER_SIZE && pool.length; i++) {
    const total = pool.reduce((s, id) => s + WEIGHT[PETS[id].rarity], 0);
    let pick = r() * total, species = pool[0];
    for (const id of pool) { species = id; if ((pick -= WEIGHT[PETS[id].rarity]) < 0) break; }
    let name;
    do name = NAMES[Math.floor(r() * NAMES.length)]; while (names.has(name));
    names.add(name);
    const traits = [];
    while (traits.length < 2) { const t = TRAITS[Math.floor(r() * TRAITS.length)]; if (!traits.includes(t)) traits.push(t); }
    // Most shelter animals have something you can't hatch: another coat, an extra, or both.
    let coat = r() < 0.7 ? 1 + Math.floor(r() * 4) : 0;
    let extra = r() < 0.6 ? ['bow', 'flower', 'scarf', 'spots'][Math.floor(r() * 4)] : null;
    if (!coat && !extra) coat = 1 + Math.floor(r() * 4);
    const shiny = r() < SHELTER_SHINY;
    const rarity = PETS[species].rarity;
    const price = Math.round((PRICE[rarity] * (coat ? 1.15 : 1) * (extra ? 1.1 : 1) * (shiny ? 3 : 1)) / 10) * 10;
    const opener = OPENERS[Math.floor(r() * OPENERS.length)];
    out.push({ slot: i, species, rarity, name, traits, look: { coat, extra }, shiny, price, opener });
  }
  return out;
}

/** Today's animals, fixed in the save the first time anyone looks. */
export function todaysShelter(session, day = todayKey()) {
  const { store } = session;
  const saved = store.get('shelter', day);
  if (saved && Array.isArray(saved.animals)) return saved.animals.filter((a) => PETS[a.species]);
  const animals = rollShelter(session.code || 'solo', day, unlockedSpecies(store));
  store.put('shelter', day, { animals });
  return animals;
}

export const adoptedId = (day, slot) => `pet-shelter-${day}-${slot}`;
export const isAdopted = (store, day, slot) => !!store.get('pets', adoptedId(day, slot));

/** The keeper's little note about an animal. */
export function noteFor(a) {
  const looks = lookText(a.species, a.look);
  const [t1, t2] = a.traits.map((t) => TRAIT_NOTES[t] || ['love new friends', 'is a very good friend']);
  const also = t2[0].startsWith('I am ') ? `I'm also ${t2[0].slice(5)}` : t2[0].startsWith('I ') ? `I also ${t2[0].slice(2)}` : `I also ${t2[0]}`;
  return `${a.opener} ${a.name}! ${t1[0]}. The keeper says ${also}.`
    + (a.shiny ? ' I sparkle a little, too ✨' : '')
    + (looks ? ` (${looks})` : '');
}

/** Adopts an animal. Returns { id } or { error }. */
export function adopt(session, day, a) {
  const { store } = session;
  const id = adoptedId(day, a.slot);
  if (store.get('pets', id)) return { error: `${a.name} already went home with you!` };
  if (!store.spend('coins', a.price)) return { error: `${a.name} costs ${a.price} coins.` };
  store.put('pets', id, {
    species: a.species, rarity: a.rarity, traits: a.traits, shiny: !!a.shiny, look: a.look, name: a.name,
    bond: 0, bondXp: 0, day: clockLabel().date, adoptedBy: session.profile.name || 'Someone',
  });
  store.put('met', a.species, { at: Date.now() });
  gainXp(store, ADOPT_XP);
  return { id };
}

// ---------- the adoption card ----------
const $ = (id) => document.getElementById(id);
export function setupShelter(session) {
  const panel = $('shelter-panel'), card = $('shelter-card');
  let showing = null;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  function render() {
    if (!showing) return;
    const { day, a } = showing, { store } = session;
    const adopted = isAdopted(store, day, a.slot);
    card.innerHTML = '';
    card.append(el('div', 'ac-kicker', adopted ? 'Adopted!' : 'Looking for a home'));
    const art = petCanvas(a.species, 8, a.shiny, a.look);
    art.className = 'ac-art';
    card.append(art, el('h2', 'level-title', a.name));
    const sub = el('div', 'ac-fact');
    const tag = el('span', 'rarity', a.rarity);
    tag.style.color = RARITY_COLOR[a.rarity];
    sub.append(`${a.shiny ? 'Shiny ' : ''}${PETS[a.species].name} · `, tag, ` · ${a.traits.join(' · ')}`);
    card.append(sub, el('p', 'shelter-note', noteFor(a)));
    const row = el('div', 'shelter-btns');
    if (adopted) {
      const see = el('button', 'btn primary', `See ${a.name}'s card`);
      see.type = 'button';
      see.onclick = () => { close(); openAnimalCard(session, 'pets', adoptedId(day, a.slot)); };
      row.append(see);
    } else {
      const buy = el('button', 'btn primary', `Adopt ${a.name} · ${a.price} coins`);
      buy.type = 'button';
      buy.disabled = store.balance('coins') < a.price;
      buy.onclick = () => session.atomic(() => {
        const res = adopt(session, day, a);
        if (res.error) return session.ui.toast?.(res.error);
        session.music?.jingle?.();
        session.say?.(`Adopted ${a.name} from the shelter! 💕`);
        close();
        openAnimalCard(session, 'pets', res.id);
      });
      row.append(buy);
      if (buy.disabled) row.append(el('div', 'bag-sub', `You have ${store.balance('coins')} coins.`));
    }
    const bye = el('button', 'btn', 'Maybe later');
    bye.type = 'button';
    bye.onclick = close;
    row.append(bye);
    card.append(row);
  }
  function open(day, a) { showing = { day, a }; panel.hidden = false; session.typing = true; render(); }
  function close() { showing = null; panel.hidden = true; session.typing = false; }
  panel.addEventListener('click', (e) => { if (e.target === panel) close(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) close(); });
  session.store.onChange(() => { if (!panel.hidden) render(); });
  session.shelter = { open, close, today: (day) => todaysShelter(session, day) };
  return session.shelter;
}

export { PET_RARITIES };
