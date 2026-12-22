// Everything you can earn, build and unlock, in one place. Prices are coins
// unless noted. `level` is the Home Level needed before it shows up for sale.
// Ownership lives in the shared save (see the helpers at the bottom), so it
// syncs to both of you and survives reloads.

// ---------- Home Level ----------
// XP to go from level L to L+1: 150, 330, 570, 870, 1230, … (a typical day of
// playing together earns ~300–450 XP: Level 2 in the first session, Level 5
// in about a week, Level 10 after a month or so).
export const xpToNext = (level) => 150 + 150 * (level - 1) + 30 * (level - 1) ** 2;
const oldXpToNext = (level) => 100 + 50 * (level - 1); // the first, much faster curve
function levelOn(curve, xp) {
  let level = 1, floor = 0;
  while (xp >= floor + curve(level)) { floor += curve(level); level++; }
  return { level, into: xp - floor, need: curve(level), floor };
}
export const levelFromXp = (xp) => { const { level, into, need } = levelOn(xpToNext, xp); return { level, into, need }; };

/**
 * Saves from before the slower curve keep their level: the XP they had is
 * mapped once to the same level and progress on the new curve. The mapping is
 * stored (not the counter changed), so both of you compute the same thing.
 */
export function migrateXp(store) {
  if (store.get('flags', 'xp_v2')) return;
  const base = store.balance('xp'), o = levelOn(oldXpToNext, base);
  let start = 0;
  for (let l = 1; l < o.level; l++) start += xpToNext(l);
  start += Math.floor((o.into / o.need) * xpToNext(o.level));
  store.put('flags', 'xp_v2', { base, start });
}

// Fishing pays mostly for discoveries (a new kind in a tank), not for grinding.
export const XP = {
  catch: 0, catchBonus: { Common: 0, Uncommon: 0, Rare: 1, Epic: 3, Legendary: 10 }, token: 1,
  newKind: 30, keep: 0, hatch: 60, build: 80, decor: 15, upgrade: 40, harvest: 8, trip: 25, daily: 40, feed: 1, pet: 1,
};

// ---------- the market (fish and crops) ----------
// It pays full price for the first MARKET coins of fish and crops each day
// (shared), then a tenth: fishing and gardening stay worth it without
// flooding you with coins (crops used to sell without a limit, which made
// replanting endless money). Village requests are the other way to cash in.
export const MARKET = 400;
export const FISH_MARKET = MARKET;
export function fishPrice(store, value, n) {
  const day = todayKey(), sold = store.get('market', day)?.coins || 0;
  let pay = 0, left = Math.max(0, MARKET - sold);
  for (let i = 0; i < n; i++) { if (left >= value) { pay += value; left -= value; } else { pay += Math.max(1, Math.round(value / 10)); left = 0; } }
  return pay;
}
export const sellFish = (store, id, value, n) => sellGoods(store, `fish_${id}`, value, n);
/** Sells n of a counter (a fish or a crop) at the market. Returns the coins paid. */
export function sellGoods(store, key, value, n) {
  if (!store.spend(key, n)) return 0;
  const pay = fishPrice(store, value, n), day = todayKey();
  store.add('coins', pay);
  store.put('market', day, { coins: (store.get('market', day)?.coins || 0) + Math.min(pay, value * n) });
  return pay;
}
export const marketLeft = (store) => Math.max(0, MARKET - (store.get('market', todayKey())?.coins || 0));

// ---------- habitats: they unlock which animals can hatch ----------
export const STARTER_SPECIES = ['mochi', 'hamster', 'bun', 'pip'];
export const HABITATS = {
  pond: { name: 'Pond Corner', price: 150, level: 2, unlocks: ['duck', 'frog', 'turtle'], hint: 'loves splashing in shallow water', desc: 'A little pond in the pet yard.' },
  spring: { name: 'Hot Spring', price: 400, level: 4, unlocks: ['capy', 'redpanda', 'ember'], hint: 'loves warm, steamy water', desc: 'A steamy pool for cozy soaks.' },
  ice: { name: 'Ice Nook', price: 500, level: 5, unlocks: ['penguin'], hint: 'loves snow and ice', desc: 'A tiny igloo that never melts.' },
  grotto: { name: 'Axolotl Grotto', price: 700, level: 6, unlocks: ['axolotl'], hint: 'lives in an underwater grotto', desc: 'A grotto in the aquarium, and room for 20 more fish.' },
  cloud: { name: 'Cloud Nest', price: 1500, level: 8, unlocks: ['nimbus'], hint: 'sleeps high up on a cloud', desc: 'A nest on a fluffy cloud.' },
  stars: { name: 'Star Garden', price: 2000, level: 9, unlocks: ['unicorn'], hint: 'visits gardens full of stars', desc: 'Flowers that glow like stars.' },
  glade: { name: 'Mushroom Glade', price: 300, level: 3, unlocks: ['hedgehog', 'snail'], hint: 'snuffles about under mushrooms', desc: 'A ring of spotty mushrooms in soft moss.' },
  bamboo: { name: 'Bamboo Grove', price: 650, level: 5, unlocks: ['tanuki', 'panda'], hint: 'munches bamboo in the shade', desc: 'Tall green bamboo that rustles in the wind.' },
  dunes: { name: 'Sunny Dunes', price: 900, level: 6, unlocks: ['fennec'], hint: 'loves warm sand and sunshine', desc: 'A little sand dune with a happy cactus.' },
  lagoon: { name: 'Shell Lagoon', price: 1300, level: 7, unlocks: ['otter', 'seal'], hint: 'splashes in a cool lagoon', desc: 'A clear pool with shells and a flat sunning rock.' },
  lantern: { name: 'Lantern Shrine', price: 3200, level: 10, unlocks: ['kitsune'], hint: 'is drawn to glowing lanterns', desc: 'A tiny shrine with lanterns that glow all night.' },
};

// ---------- decor: things that make home cozier ----------
export const DECOR = {
  picnic: { name: 'Picnic Blanket', price: 120, level: 2, where: 'Valley', desc: 'Snacks for two by the path.' },
  tent: { name: 'Pet Tent', price: 200, level: 3, where: 'Pet House', desc: 'A striped tent to nap in.' },
  arch: { name: 'Flower Arch', price: 250, level: 3, where: 'Valley', desc: 'Walk under flowers on the way up.' },
  records: { name: 'Record Player', price: 300, level: 4, where: 'Cottage', desc: 'Soft songs for slow evenings.' },
  fountain: { name: 'Bubble Fountain', price: 450, level: 5, where: 'Aquarium hall', desc: 'It bubbles and sparkles.' },
  starlamp: { name: 'Star Lamp', price: 600, level: 7, where: 'Cottage', desc: 'Stars on the walls at night.' },
};

// ---------- upgrades ----------
export const RODS = [
  { name: 'Bamboo Rod', zone: 1, luck: 1 },
  { name: 'Sturdy Rod', price: 200, level: 2, zone: 1.2, luck: 1.25, desc: 'Bigger catch zone, a bit luckier.' },
  { name: 'Lucky Rod', price: 600, level: 4, zone: 1.35, luck: 1.6, desc: 'Rare fish bite more often.' },
  { name: 'Starry Rod', price: 1500, level: 7, zone: 1.5, luck: 2.2, desc: 'The best rod in the valley.' },
];
export const GARDEN = [
  { plots: 2 },
  { plots: 4, price: 150, level: 2, name: 'Two more garden plots' },
  { plots: 6, price: 400, level: 4, name: 'Two more garden plots' },
];

// ---------- garden crops ----------
export const CROPS = {
  carrot: { name: 'Carrot', seed: 10, min: 4, value: 22, level: 1, food: 10, color: '#ff9f45' },
  strawberry: { name: 'Strawberry', seed: 25, min: 8, value: 50, level: 2, food: 15, color: '#ff5a6e' },
  pumpkin: { name: 'Pumpkin', seed: 60, min: 15, value: 120, level: 4, food: 20, color: '#f2a93b' },
  moonberry: { name: 'Moonberry', seed: 120, min: 24, value: 240, level: 6, food: 40, color: '#9f8fff' },
};
export const HARVEST = 2; // crops per plot

// ---------- pet food ----------
export const KIBBLE = { name: 'Kibble', price: 8, food: 8 };
export const BOND_HEARTS = [20, 60, 120, 200, 300]; // bond points for ♥1 … ♥5

// ---------- adventures ----------
export const TRIPS = {
  meadow: { name: 'Meadow Stroll', min: 10, level: 1, coins: [30, 60], token: 0.03, find: 'carrot', desc: 'A gentle walk through the flowers.' },
  woods: { name: 'Whisper Woods', min: 30, level: 3, coins: [90, 160], token: 0.1, find: 'strawberry', desc: 'Old trees that hum softly.' },
  caves: { name: 'Crystal Caves', min: 60, level: 5, coins: [220, 360], token: 0.25, find: 'pumpkin', desc: 'Glittering tunnels. Brave pets do best.' },
  sky: { name: 'Sky Isles', min: 120, level: 8, coins: [450, 700], token: 0.6, find: 'moonberry', desc: 'Islands above the clouds.' },
};
export const RARITY_BOOST = { Common: 1, Uncommon: 1.15, Rare: 1.3, Epic: 1.5, Legendary: 1.8 };

// ---------- token exchange ----------
export const EXCHANGE = { coins: 250, perDay: 3 };

// ---------- helpers over the shared save ----------
export const homeXp = (store) => { const m = store.get('flags', 'xp_v2'); return m ? Math.max(0, m.start + store.balance('xp') - m.base) : store.balance('xp'); };
export const homeLevel = (store) => levelFromXp(homeXp(store)).level;
export const hasHabitat = (store, id) => !!store.get('habitats', id);
export const hasDecor = (store, id) => !!store.get('decor', id);
export const rodLevel = (store) => Math.min(RODS.length - 1, store.get('upgrades', 'rod')?.level || 0);
export const gardenLevel = (store) => Math.min(GARDEN.length - 1, store.get('upgrades', 'garden')?.level || 0);
export const plotCount = (store) => GARDEN[gardenLevel(store)].plots;
// Tank sizes live in aquarium.js (one tank per water).

// ---------- the Snowy Paddock (Frostfall): a winter home for pets, and winter friends to hatch ----------
// The paddock is cheap and early, so its rarer friends also wait for Home Level, in step with
// the habitats (Rare ~Lv 5, Epic ~Lv 7, Legendary ~Lv 10): building it never skips ahead.
export const PADDOCK = { name: 'Snowy Paddock', price: 300, wood: 6, level: 2, cap: 8, unlocks: ['snowchick', 'fawn', 'owl', 'polarcub', 'twinkledeer'], hint: 'loves snow and twinkly lights' };
export const WINTER_LEVELS = { snowchick: 2, fawn: 2, owl: 5, polarcub: 7, twinkledeer: 10 };
export const paddockBuilt = (store) => !!store.get('winter', 'paddock');

export function unlockedSpecies(store) {
  const set = new Set(STARTER_SPECIES);
  for (const [id, h] of Object.entries(HABITATS)) if (hasHabitat(store, id)) h.unlocks.forEach((s) => set.add(s));
  if (paddockBuilt(store)) { const lvl = homeLevel(store); PADDOCK.unlocks.forEach((s) => { if (lvl >= WINTER_LEVELS[s]) set.add(s); }); }
  return set;
}
export const habitatOf = (species) => Object.entries(HABITATS).find(([, h]) => h.unlocks.includes(species)) || (PADDOCK.unlocks.includes(species) ? ['paddock', WINTER_LEVELS[species] > PADDOCK.level ? { ...PADDOCK, name: `${PADDOCK.name} and reach Home Level ${WINTER_LEVELS[species]}` } : PADDOCK] : null);

/** Day key shared across time zones, for daily things. */
export const todayKey = () => new Date().toISOString().slice(0, 10);

/** Gives XP (shared Home Level). */
export const gainXp = (store, n) => { if (n > 0) store.add('xp', n); };

/** Bond hearts (0–5) from a pet's bond points; never less than hearts it started with. */
export function bondHearts(pet) {
  const pts = pet.bondXp || 0;
  return Math.max(pet.bond || 0, BOND_HEARTS.filter((n) => pts >= n).length);
}
