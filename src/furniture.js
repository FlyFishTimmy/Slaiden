// Everything you can buy and place yourself: outdoor decorations, furniture
// for the cottage and the Pet House, and the habitats. Most art comes from the
// scene builders (see compose.js), so it looks exactly like the old fixed
// scenery; a few things are drawn here or in decor.js.
//
// Ownership: counter `furn_<key>` (how many you've bought). Placement: entity
// 'placed' → { item, place, x, y, by } where (x, y) is the item's anchor
// (bottom centre, where it touches the floor).

import { buildWorld } from './world.js';
import { buildCottage } from './cottage.js';
import { buildInterior } from './interior.js';
import { PIECES, pieceRaw } from './decor.js';
import { gridToCanvas } from './sprites.js';
import { hasHabitat, hasDecor, HABITATS } from './catalog.js';

export const PLACES = { valley: 'Outdoors', cottage: 'Cottage', pethouse: 'Pet House' };

// key: { name, price, place, level?, from: 'valley' | 'cottage' | 'pethouse' | 'piece' | 'paint', glow?: [dx, dy, r, min] }
export const FURNITURE = {
  // ---------- outdoors ----------
  flowers_mix: { name: 'Wildflowers', price: 12, place: 'valley', from: 'paint' },
  flowers_pink: { name: 'Pink Posies', price: 12, place: 'valley', from: 'paint' },
  flowers_lilac: { name: 'Lilac Bells', price: 15, place: 'valley', from: 'paint' },
  flowers_sun: { name: 'Little Sunflowers', price: 18, place: 'valley', from: 'paint', level: 2 },
  rock: { name: 'Mossy Rock', price: 10, place: 'valley', from: 'valley' },
  bush: { name: 'Round Bush', price: 30, place: 'valley', from: 'valley' },
  bush_pink: { name: 'Berry Bush', price: 40, place: 'valley', from: 'valley' },
  bush_yellow: { name: 'Lemon Bush', price: 40, place: 'valley', from: 'valley', level: 2 },
  bush_lilac: { name: 'Lilac Bush', price: 45, place: 'valley', from: 'valley', level: 3 },
  tree_green: { name: 'Leafy Tree', price: 80, place: 'valley', from: 'valley' },
  tree_amber: { name: 'Autumn Tree', price: 120, place: 'valley', from: 'valley', level: 2 },
  tree_cherry: { name: 'Cherry Blossom', price: 180, place: 'valley', from: 'valley', level: 3 },
  fence_short: { name: 'Short Fence', price: 15, place: 'valley', from: 'valley' },
  fence: { name: 'Long Fence', price: 45, place: 'valley', from: 'valley' },
  fence_post: { name: 'Fence Post', price: 6, place: 'valley', from: 'valley' },
  garden_sign: { name: 'Garden Sign', price: 25, place: 'valley', from: 'valley' },
  mailbox: { name: 'Mailbox', price: 40, place: 'valley', from: 'valley' },
  bench: { name: 'Park Bench', price: 70, place: 'valley', from: 'valley' },
  lamp: { name: 'Street Lamp', price: 90, place: 'valley', from: 'valley', glow: [0, -25, 18, 0] },
  yard_cushion: { name: 'Pet Cushion', price: 40, place: 'valley', from: 'valley' },
  yard_bowls: { name: 'Food Bowls', price: 20, place: 'valley', from: 'valley' },
  yard_ball: { name: 'Bouncy Ball', price: 12, place: 'valley', from: 'valley' },
  yard_hay: { name: 'Hay Pile', price: 30, place: 'valley', from: 'valley' },
  picnic: { name: 'Picnic Blanket', price: 120, place: 'valley', from: 'piece', level: 2 },
  arch: { name: 'Flower Arch', price: 250, place: 'valley', from: 'piece', level: 3 },
  // habitats (bought in the Shop's Habitats tab; placed like everything else)
  pond: { name: 'Pond Corner', place: 'valley', from: 'piece', habitat: true },
  spring: { name: 'Hot Spring', place: 'valley', from: 'piece', habitat: true },
  ice: { name: 'Ice Nook', place: 'valley', from: 'piece', habitat: true },
  cloud: { name: 'Cloud Nest', place: 'valley', from: 'piece', habitat: true },
  stars: { name: 'Star Garden', place: 'valley', from: 'piece', habitat: true },
  glade: { name: 'Mushroom Glade', place: 'valley', from: 'piece', habitat: true },
  bamboo: { name: 'Bamboo Grove', place: 'valley', from: 'piece', habitat: true },
  dunes: { name: 'Sunny Dunes', place: 'valley', from: 'piece', habitat: true },
  lagoon: { name: 'Shell Lagoon', place: 'valley', from: 'piece', habitat: true },
  lantern: { name: 'Lantern Shrine', place: 'valley', from: 'piece', habitat: true, glow: [0, -12, 18, 0.35] },

  // ---------- cottage ----------
  rug_heart: { name: 'Heart Rug', price: 80, place: 'cottage', from: 'cottage' },
  rug_round: { name: 'Honey Rug', price: 50, place: 'cottage', from: 'cottage' },
  bed: { name: 'Bed for Two', price: 150, place: 'cottage', from: 'cottage' },
  nightstand: { name: 'Nightstand', price: 50, place: 'cottage', from: 'cottage', glow: [0, -15, 11, 0.45] },
  bookshelf: { name: 'Bookshelf', price: 90, place: 'cottage', from: 'cottage' },
  desk: { name: 'Writing Desk', price: 80, place: 'cottage', from: 'cottage' },
  floor_lamp: { name: 'Floor Lamp', price: 60, place: 'cottage', from: 'cottage', glow: [0, -26, 12, 0.45] },
  couch: { name: 'Comfy Couch', price: 140, place: 'cottage', from: 'cottage' },
  table: { name: 'Little Table', price: 70, place: 'cottage', from: 'cottage' },
  chair_l: { name: 'Chair', price: 25, place: 'cottage', from: 'cottage' },
  chair_r: { name: 'Chair (facing left)', price: 25, place: 'cottage', from: 'cottage' },
  kitchen: { name: 'Kitchen Island', price: 160, place: 'cottage', from: 'cottage', level: 2 },
  pet_bed: { name: 'Pet Bed', price: 40, place: 'cottage', from: 'cottage' },
  plant_small: { name: 'Small Plant', price: 20, place: 'cottage', from: 'cottage' },
  plant_big: { name: 'Big Plant', price: 35, place: 'cottage', from: 'cottage' },
  wardrobe: { name: 'Wardrobe', price: 0, place: 'cottage', from: 'paint', starter: true }, // you start with one
  trophy: { name: 'Aquarium Trophy', price: 0, place: 'cottage', from: 'paint', reward: true, glow: [0, -12, 14, 0.3] }, // for filling all three tanks
  records: { name: 'Record Player', price: 300, place: 'cottage', from: 'piece', level: 4 },
  starlamp: { name: 'Star Lamp', price: 600, place: 'cottage', from: 'piece', level: 7, glow: [0, -15, 26, 0.3] },

  // ---------- pet house ----------
  rug_mint: { name: 'Mint Rug', price: 70, place: 'pethouse', from: 'pethouse' },
  rug_runner: { name: 'Blue Runner', price: 60, place: 'pethouse', from: 'pethouse' },
  cushion_lilac: { name: 'Lilac Cushion', price: 40, place: 'pethouse', from: 'pethouse' },
  cushion_mint: { name: 'Mint Cushion', price: 40, place: 'pethouse', from: 'pethouse' },
  food_bowl: { name: 'Food Bowl', price: 15, place: 'pethouse', from: 'pethouse' },
  water_bowl: { name: 'Water Bowl', price: 15, place: 'pethouse', from: 'pethouse' },
  toy_ball: { name: 'Toy Ball', price: 10, place: 'pethouse', from: 'pethouse' },
  hay_basket: { name: 'Hay Basket', price: 35, place: 'pethouse', from: 'pethouse' },
  pet_plant: { name: 'Potted Plant', price: 30, place: 'pethouse', from: 'pethouse' },
  palm: { name: 'Palm Pot', price: 35, place: 'pethouse', from: 'pethouse' },
  hall_bench: { name: 'Aquarium Bench', price: 50, place: 'pethouse', from: 'pethouse' },
  pet_lamp: { name: 'Floor Lamp', price: 60, place: 'pethouse', from: 'pethouse', glow: [0, -28, 12, 0.4] },
  food_counter: { name: 'Treat Counter', price: 120, place: 'pethouse', from: 'pethouse', level: 2 },
  cat_tree: { name: 'Cat Tree', price: 110, place: 'pethouse', from: 'pethouse', level: 2 },
  tent: { name: 'Pet Tent', price: 200, place: 'pethouse', from: 'piece', level: 3 },
  fountain: { name: 'Bubble Fountain', price: 450, place: 'pethouse', from: 'piece', level: 5 },
};

// ---------- hand-drawn flower patches ----------
const FLOWER_ROWS = {
  flowers_mix: ['..p.....y..', '.pyp...yyy.', '..p.l...y..', '..g.lyl.g..', '.g.g.l.g...', '....g.g....'],
  flowers_pink: ['.p...p....', 'pyp.pyp.p.', '.p.g.p.pyp', '.g.g.g..p.', '..g...g.g.'],
  flowers_lilac: ['.l..l...', 'lll.lll.', '.l..l.l.', '.g..g.l.', '.g.g..g.', '..g..g..'],
  flowers_sun: ['.yyy...yyy.', 'yyoyy.yyoyy', '.yyy...yyy.', '..g.....g..', '.gg..y..gg.', '..g.yoy.g..', '..g..y..g..', '..g..g..g..'],
};
const FLOWER_PAL = { p: '#ff9fb2', y: '#ffe27a', l: '#b9a8e6', g: '#4f8f45', o: '#c9792e', w: '#fff6ea' };
// other hand-drawn things: rows, palette, and the solid footprint (relative to the anchor)
const PAINTED = {
  trophy: {
    rows: [
      '...oooooooo...',
      '.ooyyyyyyyyoo.',
      'oyoyhyyyyyyoyo',
      'oyoyhybbbyyoyo',
      'oyoyybbwbbyoyo',
      '.ooyybbbbbyoo.',
      '...oyyyyyyo...',
      '....oyyyyo....',
      '.....oyyo.....',
      '.....oyyo.....',
      '...oooooooo...',
      '..owwwwwwwwo..',
      '..oddddddddo..',
      '..oooooooooo..',
    ],
    pal: { o: '#6b4430', y: '#ffd27f', h: '#fff6c8', b: '#5aa9e6', w: '#fff6ea', d: '#b8743c' },
    solid: { dx: -6, dy: -3, w: 12, h: 3 },
    shadow: true,
  },
  wardrobe: {
    rows: [
      '.oooooooooooooooo.',
      'oWWWWWWWWWWWWWWWWo',
      'oWDDDDDDDoDDDDDDWo',
      'oWDLLLLLDoDLLLLDWo',
      'oWDLDDDLDoDLDDLDWo',
      'oWDLDpDLDoDLDpLDWo',
      'oWDLDDDLDoDLDDLDWo',
      'oWDLLLLLDoDLLLLDWo',
      'oWDDDDDDGoGDDDDDWo',
      'oWDDDDDDGoGDDDDDWo',
      'oWDLLLLLDoDLLLLDWo',
      'oWDLDDDLDoDLDDLDWo',
      'oWDLDDDLDoDLDDLDWo',
      'oWDLLLLLDoDLLLLDWo',
      'oWDDDDDDDoDDDDDDWo',
      'oWWWWWWWWWWWWWWWWo',
      'oSSSSSSSSSSSSSSSSo',
      '.oSo..........oSo.',
    ],
    pal: { o: '#4a3a4f', W: '#b57d4e', D: '#d29d66', L: '#e8bb84', G: '#ffd27f', p: '#ff8fab', S: '#8a5432' },
    solid: { dx: -9, dy: -4, w: 18, h: 4 },
    shadow: true,
  },
};

// ---------- art ----------
let BUILT = null;
const built = () => (BUILT ||= { valley: buildWorld().items, cottage: buildCottage().items, pethouse: buildInterior().items });
const artCache = {};

/** { w, h, ox, oy, canvas(), shadow: [[dx, dy]], solid: { dx, dy, w, h } | null, flat } for an item. */
export function itemArt(key) {
  if (artCache[key]) return artCache[key];
  const f = FURNITURE[key];
  if (!f) return null;
  let art;
  if (f.from === 'paint') {
    const P = PAINTED[key], rows = P ? P.rows : FLOWER_ROWS[key], pal = P ? P.pal : FLOWER_PAL, w = rows[0].length, h = rows.length;
    const pixels = rows.join('').split('').map((ch) => pal[ch] || null);
    const ox = -Math.floor(w / 2), shadow = [];
    if (P?.shadow) for (let y = -2; y <= 1; y++) for (let x = ox; x < ox + w + 2; x++) shadow.push([x, y]);
    art = { w, h, ox, oy: -h, pixels, shadow, solid: P?.solid || null, flat: false };
  } else if (f.from === 'piece') {
    const p = PIECES[key], pc = pieceRaw(key);
    const ox = -Math.round(p.w / 2), shadow = [];
    const rx = p.w / 2.4, ry = 2;
    for (let y = -3; y <= 2; y++) for (let x = Math.floor(-rx) - 1; x <= rx + 1; x++) if (((x + 0.5 - 1) / rx) ** 2 + ((y + 0.5) / ry) ** 2 <= 1) shadow.push([x + 1, y]);
    const s = p.solids?.[0];
    art = { w: p.w, h: p.h, ox, oy: -p.h, canvasSrc: pc, shadow: p.kind === 'habitat' || key === 'picnic' ? [] : shadow, solid: s ? { dx: s.dx, dy: s.dy, w: s.w, h: s.h } : null, flat: key === 'picnic' };
  } else {
    const it = built()[f.from][key];
    if (!it) return null;
    art = { ...it };
  }
  art.glow = f.glow || null;
  art.canvas = () => art.canvasSrc || gridToCanvas(art.pixels, art.w, art.h);
  return (artCache[key] = art);
}

/** A menu picture of an item, scaled to fit `size` px. */
export function itemPreview(key, size = 48) {
  const a = itemArt(key);
  const src = a.canvas();
  const scale = Math.max(1, Math.min(4, Math.floor(size / Math.max(a.w, a.h))));
  const c = document.createElement('canvas');
  c.width = a.w * scale; c.height = a.h * scale;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src, 0, 0, c.width, c.height);
  return c;
}

// ---------- ownership ----------
const legacy = (store, key) => {
  const f = FURNITURE[key];
  if (f.habitat) return hasHabitat(store, key) ? 1 : 0;
  return f.from === 'piece' && hasDecor(store, key) ? 1 : 0; // bought before free placement
};
export const ownedCount = (store, key) => store.balance(`furn_${key}`) + legacy(store, key) + (FURNITURE[key].starter ? 1 : 0);
export const placedOf = (store, place) => store.list('placed').filter((p) => FURNITURE[p.item] && Number.isFinite(p.x) && Number.isFinite(p.y) && (!place || p.place === place));
export const placedCount = (store, key) => placedOf(store).filter((p) => p.item === key).length;
export const available = (store, key) => Math.max(0, ownedCount(store, key) - placedCount(store, key));
export const placeableHabitats = () => Object.keys(HABITATS).filter((k) => FURNITURE[k]);
