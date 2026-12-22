// Everything you can buy and place yourself: outdoor decorations, furniture
// for the cottage and the Pet House, and the habitats. Most art comes from the
// scene builders (see compose.js), so it looks exactly like the old fixed
// scenery; a few things are drawn here or in decor.js.
//
// Ownership: counter `furn_<key>` (how many you've bought). Placement: entity
// 'placed' → { item, place, x, y, by } where (x, y) is the item's anchor
// (bottom centre, where it touches the floor).

import { buildWorld } from '../maps/world.js';
import { buildCottage } from '../maps/cottage.js';
import { buildInterior } from '../maps/interior.js';
import { PIECES, pieceRaw } from '../maps/decor.js';
import { gridToCanvas } from '../art/sprites.js';
import { hasHabitat, hasDecor, HABITATS } from '../core/catalog.js';
import { ROOM_DECOR, drawItem } from './roomdecor.js';
import { ROOMS, isRoom, houseOf } from './rooms.js';
import { TANK_DECOR, TANK_PLACES } from '../fishing/tankdecor.js';

export const PLACES = { valley: 'Outdoors', cottage: 'Cottage', pethouse: 'Pet House' };
for (const [id, r] of Object.entries(ROOMS)) PLACES[id] = r.name; // the extra rooms
for (const [id, t] of Object.entries(TANK_PLACES)) PLACES[id] = t.name; // the fish tanks
PLACES.winter = 'Snowy Paddock'; // in Frostfall: the pets' winter home
PLACES.farm = 'Meadow Farm'; // west of the valley: the garden

/** Whether an item can go in a place: its own place, a room of its house, or a tank in that scene. */
export const fitsIn = (key, place) => {
  const f = FURNITURE[key];
  return !!f && (f.place === place || (isRoom(place) && f.place === houseOf(place)) || TANK_PLACES[f.place]?.home === place);
};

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
  garden_sign: { name: 'Farm Signpost', price: 25, place: 'valley', from: 'valley' },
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
  // ---------- more to decorate with (hand-drawn, see PAINTED) ----------
  birdbath: { name: 'Bird Bath', price: 90, place: 'valley', from: 'paint', level: 2 },
  gnome: { name: 'Garden Gnome', price: 45, place: 'valley', from: 'paint' },
  beehive: { name: 'Beehive', price: 110, place: 'valley', from: 'paint', level: 3 },
  snowman: { name: 'Snowman', price: 60, place: 'valley', from: 'paint' },
  stone_lantern: { name: 'Stone Lantern', price: 160, place: 'valley', from: 'paint', level: 4, glow: [0, -11, 16, 0.3] },
  hay_bale: { name: 'Hay Bale', price: 25, place: 'valley', from: 'paint' },
  pumpkins: { name: 'Pumpkin Patch', price: 50, place: 'valley', from: 'paint', level: 2 },
  birdhouse: { name: 'Bird House', price: 70, place: 'valley', from: 'paint', level: 2 },
  swing: { name: 'Swing Set for Two', price: 320, place: 'valley', from: 'paint', level: 5 },
  fairy_lights: { name: 'Fairy Lights', price: 140, place: 'valley', from: 'paint', level: 3, glow: [0, -10, 22, 0.25] },
  campfire: { name: 'Campfire', price: 150, place: 'valley', from: 'paint', level: 2, glow: [0, -8, 26, 0.35] },
  stepping_stones: { name: 'Stepping Stones', price: 20, place: 'valley', from: 'paint' },
  xmas_tree: { name: 'Cosy Holiday Tree', price: 180, place: 'cottage', from: 'paint', level: 2, glow: [0, -12, 18, 0.35] },
  piano: { name: 'Little Piano', price: 450, place: 'cottage', from: 'paint', level: 5 },
  armchair: { name: 'Lilac Armchair', price: 120, place: 'cottage', from: 'paint', level: 2 },
  retro_tv: { name: 'Retro TV', price: 200, place: 'cottage', from: 'paint', level: 3, glow: [-1, -9, 10, 0.3] },
  teddy: { name: 'Big Teddy', price: 60, place: 'cottage', from: 'paint' },
  beanbag: { name: 'Beanbag', price: 70, place: 'cottage', from: 'paint' },
  clock: { name: 'Grandfather Clock', price: 260, place: 'cottage', from: 'paint', level: 4 },
  fishbowl: { name: 'Fish Bowl', price: 90, place: 'cottage', from: 'paint', level: 2 },
  scratch_post: { name: 'Scratching Post', price: 50, place: 'pethouse', from: 'paint' },
  wheel: { name: 'Hamster Wheel', price: 80, place: 'pethouse', from: 'paint', level: 2 },
  dog_house: { name: 'Dog House', price: 160, place: 'pethouse', from: 'paint', level: 3 },
  pet_tunnel: { name: 'Play Tunnel', price: 60, place: 'pethouse', from: 'paint' },
  bird_perch: { name: 'Bird Perch', price: 55, place: 'pethouse', from: 'paint', level: 2 },
  ball_pit: { name: 'Ball Pit', price: 140, place: 'pethouse', from: 'paint', level: 3 },
};
// the extra rooms' own things (roomdecor.js)
for (const [key, d] of Object.entries(ROOM_DECOR)) {
  FURNITURE[key] = { name: d.name, price: d.price, place: d.place, from: 'draw', ...(d.level ? { level: d.level } : {}), ...(d.glow ? { glow: d.glow } : {}), ...(d.gift ? { gift: true } : {}), ...(d.reward ? { reward: true } : {}) };
}

// the fish tanks' own things (fishing/tankdecor.js)
for (const [key, d] of Object.entries(TANK_DECOR)) {
  FURNITURE[key] = { name: d.name, price: d.price, place: d.place, from: 'draw', tank: true, ...(d.level ? { level: d.level } : {}) };
}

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
  birdbath: {
    rows: [
      '...ooooooeBo..',
      '.oosbbbbbBBko.',
      'osbbbwwbbbbbso',
      'ossbbbbbbbbsso',
      '.oossssssssoo.',
      '...oosSssoo...',
      '....osSsso....',
      '....osSsso....',
      '....osSsso....',
      '....osSsso....',
      '....osSsso....',
      '....osSsso....',
      '...oosSssoo...',
      '..oSSSSSSSSo..',
      '..osssssssso..',
      '...oooooooo...',
    ],
    pal: { o: '#6b6560', s: '#c2baae', S: '#e0dad0', b: '#7ec4ee', w: '#e8f7ff', B: '#ff9f68', k: '#ffd27f', e: '#3b2d40' },
    solid: { dx: -3, dy: -3, w: 6, h: 3 },
    shadow: true,
  },
  gnome: {
    rows: [
      '...oRRo...',
      '..oRRRRo..',
      '..oRRRRo..',
      '.oRRRRRRo.',
      '.oRRRRRRo.',
      'oRRRRRRRRo',
      '.okekkeko.',
      '.okknnkko.',
      '.oWWWWWWo.',
      'oBWWWWWWBo',
      'oBBWWWWBBo',
      'oBBBBBBBBo',
      '.oNNooNNo.',
      '..oo..oo..',
    ],
    pal: { o: '#4a3a4f', R: '#e0453f', k: '#ffe0c7', e: '#3b2d40', n: '#ff9fb2', W: '#fffaf3', B: '#5a8fd6', N: '#6b4430' },
    solid: { dx: -3, dy: -2, w: 6, h: 2 },
    shadow: true,
  },
  beehive: {
    rows: [
      '....oyo...o.',
      '....oooo.oyo',
      '...oYYYYo.o.',
      '..oYYYYYYo..',
      '..oYYYYYYo..',
      '...oHHHHo...',
      '..oYYYYYo...',
      '..oHHHHHHo..',
      '.oYYYYYYYo..',
      '.oHHHddHHHo.',
      '.oYYYYYYYYo.',
      '..oSSSSSSo..',
      '..oSooooSo..',
      '..oSo..oSo..',
      '...o....o...',
    ],
    pal: { o: '#6b4a1a', Y: '#f2c46d', H: '#d9a24a', d: '#4a3a4f', S: '#8a5a3c', y: '#ffd27f' },
    solid: { dx: -4, dy: -2, w: 8, h: 2 },
    shadow: true,
  },
  snowman: {
    rows: [
      '....oKKKKo....',
      '....oKKKKo....',
      '...ooKKKKoo...',
      '..oKKKKKKKKo..',
      '...oWWWWWWo...',
      '...oWWWWWWo...',
      '..oWWeWWeWWo..',
      '...oWWWnnWo...',
      'o..oWWWWWWo..o',
      'AooSSSSSSSSooA',
      'oAooWWWWSSooAo',
      '.oAWWWWWSSWAo.',
      '.oWWWWWdWWWWo.',
      '.oWWWWWWWWWWo.',
      '.oWWWWWdWWWWo.',
      '..oWWWWWWWWo..',
      '...oWWWdWWo...',
      '....oooooo....',
    ],
    pal: { o: '#8fa0b8', W: '#ffffff', K: '#3b3440', e: '#3b2d40', n: '#ff9f45', S: '#e0453f', d: '#4a3a4f', A: '#8a5a3c' },
    solid: { dx: -5, dy: -3, w: 10, h: 3 },
    shadow: true,
  },
  stone_lantern: {
    rows: [
      '..ooSSoo..',
      'ooSSSSSSoo',
      'SSSSSSSSSS',
      'SSSSSSSSSS',
      'ooDDDDDDoo',
      '.oSSLLSSo.',
      '.oSSLLSSo.',
      '.oSSLLSSo.',
      'oSSSSSSSSo',
      'oSSSSSSSSo',
      '.ooSSSSoo.',
      '..oSSSSo..',
      '..oSSSSo..',
      '..oSSSSo..',
      '.oSSSSSSo.',
      'oSSSSSSSSo',
      '.oooooooo.',
    ],
    pal: { o: '#6f6a62', S: '#b5afa3', D: '#8f897f', L: '#ffe08a' },
    solid: { dx: -4, dy: -2, w: 8, h: 2 },
    shadow: true,
  },
  hay_bale: {
    rows: [
      '.oooooooooooo.',
      'ohHHhHRhHHhHHo',
      'ohHHhHRhHHhHHo',
      'ohHHhHRhHHhHHo',
      'oRRRRRRRRRRRRo',
      'ohHHhHRhHHhHHo',
      'ohHHhHRhHHhHHo',
      'ohHHhHRhHHhHHo',
      '.oooooooooooo.',
    ],
    pal: { o: '#8a6a30', H: '#f2c46d', h: '#d9a24a', R: '#b8743c' },
    solid: { dx: -7, dy: -4, w: 14, h: 4 },
    shadow: true,
  },
  pumpkins: {
    rows: [
      '...........oo...',
      '....oo....oglo..',
      '...oglo.ooogoo..',
      '.ooogoooPpPpPpo.',
      'oPpPpPpPPpPpPpPo',
      'oPpPpPpPPpPpPpPo',
      'PPpPpPpPPpPpPpPo',
      'oPpPpPpPPpPpPpPo',
      'oPpPpPpoPpPpPpo.',
      '.oooooo.oooooo..',
    ],
    pal: { o: '#8a4a12', P: '#ff9f45', p: '#e07a2a', g: '#57a254', l: '#7cc461' },
    solid: { dx: -7, dy: -3, w: 14, h: 3 },
    shadow: true,
  },
  birdhouse: {
    rows: [
      '...oRo...',
      '..oRRRo..',
      '.oRRRRRo.',
      'oRRRRRRRo',
      '.oWWWWWo.',
      '.oWWdWWo.',
      '.oWdddWo.',
      '.oWWdWWo.',
      '.oWWWWWo.',
      '..oPPPo..',
      '...oPo...',
      '...oPo...',
      '...oPo...',
      '...oPo...',
      '...oPo...',
      '...oPo...',
      '...oPo...',
      '...oPo...',
      '...oPo...',
      '..oPPPo..',
    ],
    pal: { o: '#4a3a4f', R: '#5aa9e6', W: '#fff6ea', d: '#4a3a4f', P: '#8a5a3c' },
    solid: { dx: -2, dy: -2, w: 4, h: 2 },
    shadow: true,
  },
  swing: {
    rows: [
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
      'oTooooooooooooooooooooooooooTo',
      'oTo.....r...r....r...r.....oTo',
      'oTo.....r...r....r...r.....oTo',
      '.oTo....r...r....r...r....oTo.',
      '.oTo....r...r....r...r....oTo.',
      '.oTo....r...r....r...r....oTo.',
      '..oTo...r...r....r...r...oTo..',
      '..oTo...r...r....r...r...oTo..',
      '..oTo...r...r....r...r...oTo..',
      '...oTo..r...r....r...r..oTo...',
      '...oTo.ooooooo..ooooooo.oTo...',
      '...oTo.oSSSSSo..oSSSSSo.oTo...',
      '....oTooSSSSSo..oSSSSSooTo....',
      '....oToooooooo..ooooooooTo....',
      '....oTo................oTo....',
      '.....oTo..............oTo.....',
      '.....oTo..............oTo.....',
      '.....oTo..............oTo.....',
    ],
    pal: { o: '#5c3a27', T: '#8a5a3c', r: '#e3d6c6', S: '#ff8fab' },
    solid: { dx: -15, dy: -2, w: 4, h: 2 },
    shadow: true,
  },
  campfire: {
    rows: [
      '.......oo.......',
      '......oLLo......',
      '..oo.oLLLLo.oo..',
      '.oLLooLddLooLLo.',
      'gGoLLLdddLLLoGg.',
      'GgGoLLLLLLLoGgG.',
      '.gGGoooooooGGg..',
      '..gggGGGGGggg...',
    ],
    pal: { o: '#4a2c20', L: '#8a5a3c', d: '#5c3a27', g: '#9a93a6', G: '#c9c2d2' },
    solid: { dx: -6, dy: -4, w: 12, h: 4 },
    shadow: false,
  },
  fairy_lights: {
    rows: [
      'PP......................PP',
      'PP......................PP',
      'PPww..................wwPP',
      'PP.Yww..............ww..PP',
      'PP.Y..www........www.G..PP',
      'PP....G..wwwwwwww.Y..G..PP',
      'PP....G..B..V..R..Y.....PP',
      'PP.......B..V..R........PP',
      'PP......................PP',
      'PP......................PP',
      'PP......................PP',
      'PP......................PP',
      'PP......................PP',
      'PP......................PP',
    ],
    pal: { o: '#5c3a27', P: '#8a5a3c', w: '#6b5a70', R: '#ff8fab', Y: '#ffe08a', G: '#b8e3d0', B: '#9fd8ff', V: '#c9b8ff' },
    solid: { dx: -13, dy: -2, w: 3, h: 2 },
    shadow: false,
  },
  stepping_stones: {
    rows: [
      '......SSSS......',
      'SSSSS.SsSS......',
      'SsSSS..SS..SSSSS',
      '.SSS.......SsSSS',
      '...SSSS..SSSSSS.',
      '...SsSS..SsSSS..',
      '....SS....SSS...',
    ],
    pal: { S: '#c2baae', s: '#e0dad0' },
    solid: null,
    shadow: false, flat: true,
  },
  xmas_tree: {
    rows: [
      '.......oYo......',
      '......oYYYo.....',
      '......ooYo......',
      '.....ogggo......',
      '.....oGGGGo.....',
      '....oGGGGGo.....',
      '....ogRggggo....',
      '...oGGGGGGGo....',
      '....oGGGGGBo....',
      '...ogggWgggo....',
      '...oGYGGGGGGo...',
      '..oGGGGGGRGGo...',
      '..oggggggggggo..',
      '..oGGGGGGGGGVo..',
      '.oGGBGGGGGGGGo..',
      '.oggggggYgggggo.',
      'oGGWGGGGGGGRGGo.',
      '.ooooooTTToooo..',
      '.....ooTTToo....',
      '....opppppppo...',
      '....oPPPPPPPo...',
      '....oPPPPPPPo...',
    ],
    pal: { o: '#2e4a30', G: '#3f7f47', g: '#57a254', Y: '#ffd27f', R: '#ff6f7f', B: '#9fd8ff', V: '#c9b8ff', W: '#fff6ea', T: '#8a5a3c', P: '#e0453f', p: '#ff8fab' },
    solid: { dx: -5, dy: -3, w: 10, h: 3 },
    shadow: true,
  },
  piano: {
    rows: [
      'obbbbbbbbbbbbbbbbbbo',
      'oBBBBBBBGGGGBBBBBBBo',
      'oBddddddddddddddddBo',
      'oBddddddddddddddddBo',
      'oBBBBBBBBBBBBBBBBBBo',
      'oBBBBBBBBBBBBBBBBBBo',
      'oBBBBBBBBBBBBBBBBBBo',
      'oBBBBBBBBBBBBBBBBBBo',
      'oBBBBBBBBBBBBBBBBBBo',
      'oWKWKWKWKWKWKWKWKWWo',
      'oWWWWWWWWWWWWWWWWWWo',
      'oBBBBBBBBBBBBBBBBBBo',
      '.oBBooooooooooooBBo.',
      '.oBBo..........oBBo.',
      '.oBBo..........oBBo.',
    ],
    pal: { o: '#2a1f2a', B: '#4a3a4f', b: '#6b5a70', d: '#3b2d40', G: '#ffd27f', W: '#fffaf3', K: '#2a1f2a' },
    solid: { dx: -10, dy: -4, w: 20, h: 4 },
    shadow: true,
  },
  armchair: {
    rows: [
      '.oCCCCCCCCCCo.',
      '.oCccccccccCo.',
      '.oCccccccccCo.',
      'ooCccchhcccCoo',
      'AAAccccccccAAA',
      'AAAccccccccAAA',
      'AAACCCCCCCCAAA',
      'AAAccccccccAAA',
      'AAACCCCCCCCAAA',
      'AAACCCCCCCCAAA',
      'AAACCCCCCCCAAA',
      'oLLooooooooLLo',
      'oLLo......oLLo',
    ],
    pal: { o: '#4a3a4f', C: '#b9a8e6', c: '#d6c9f5', A: '#9f8fd6', L: '#8a5a3c', h: '#ff9fb2' },
    solid: { dx: -7, dy: -4, w: 14, h: 4 },
    shadow: true,
  },
  retro_tv: {
    rows: [
      '..oao....oao..',
      '...oaooooao...',
      'oooooaaaaooooo',
      'TTTTTTTTTTTTTT',
      'TSSSSSSSSSTTTT',
      'TSssssSSSSTKKT',
      'TSssssSSSSTTTT',
      'TSSSSSSSSSTKKT',
      'TSSSSSSSSSTTTT',
      'TSSSSSSSSSTRGT',
      'TSSSSSSSSSTTTT',
      'TTTTTTTTTTTTTT',
      'ooTTooooooTToo',
      '.oTTo....oTTo.',
      '.oTTo....oTTo.',
    ],
    pal: { o: '#4a3a4f', a: '#6b5a70', T: '#d29d66', S: '#6fa8c9', s: '#bfe6fb', K: '#8a5432', R: '#ff6f7f', G: '#7cc461' },
    solid: { dx: -7, dy: -3, w: 14, h: 3 },
    shadow: true,
  },
  teddy: {
    rows: [
      '.oBBooooBBo.',
      'oBBBBBBBBBBo',
      'oBBBBBBBBbBo',
      '.oBBBBBBBBo.',
      '.oBBeBBeBBo.',
      '.oBBbbbBBBo.',
      '..oBbebBBo..',
      '..oBRRRRBo..',
      '.oBBbbbbBBo.',
      'oBBbbbbbbBBo',
      '.oBBbbbbBBo.',
      '..oBBBBBBo..',
    ],
    pal: { o: '#5c3a27', B: '#c99a5b', b: '#f2dcc0', e: '#3b2d40', R: '#e0457b' },
    solid: { dx: -4, dy: -2, w: 8, h: 2 },
    shadow: true,
  },
  beanbag: {
    rows: [
      '................',
      '....oooooooo....',
      '..ooPppppPPPoo..',
      '.oPppppppppPPPo.',
      'oPpppwwpppppPPPo',
      'oPPppppppppPPPPo',
      'oPPPPppppPPPPPPo',
      'oPPPPPPPPPPPPPPo',
      '.oPPPPPPPPPPPPo.',
      '..ooPPPPPPPPoo..',
    ],
    pal: { o: '#4a3a4f', P: '#ff8fab', p: '#ffb3c8', w: '#ffd6e4' },
    solid: { dx: -7, dy: -3, w: 14, h: 3 },
    shadow: true,
  },
  clock: {
    rows: [
      'oWWWWWWWo',
      'oWWWGWWWo',
      'oWFFFFFWo',
      'oWFFKFFWo',
      'oFFFKKFFo',
      'oWFFFFFWo',
      'oWFFFFFWo',
      'oWWWFWWWo',
      'oWWWWWWWo',
      '.oWWWWWo.',
      '.oWDDDWo.',
      '.oWDgDWo.',
      '.oWDgDWo.',
      '.oWDgDWo.',
      '.oWDgDWo.',
      '.oWDGDWo.',
      '.oWDDDWo.',
      '.oWDDDWo.',
      '.oWWWWWo.',
      'oWWWWWWWo',
      'oWWWWWWWo',
      'oWWWWWWWo',
      'oWWoooWWo',
      'oWWo.oWWo',
    ],
    pal: { o: '#4a2a1f', W: '#a8754a', D: '#6b4430', F: '#fff6ea', K: '#3b2d40', G: '#ffd27f', g: '#c8962e' },
    solid: { dx: -4, dy: -3, w: 8, h: 3 },
    shadow: true,
  },
  fishbowl: {
    rows: [
      '...oooooo...',
      '.ooBbbbbBoo.',
      'oBbbwbbbbbBo',
      'oBbbbbbbbbBo',
      'oBbbFFfbbbBo',
      'oBbbbbbbFbBo',
      'oBBBbbbbBBBo',
      'oBBBBBBBBBBo',
      '.oobbbbbboo.',
      '..oooooooo..',
      '.otttttttto.',
      '.oTTTTTTTTo.',
    ],
    pal: { o: '#4a3a4f', B: '#bfe6fb', b: '#7ec4ee', F: '#ff9f45', f: '#ffd27f', w: '#ffffff', T: '#b8743c', t: '#d29d66' },
    solid: { dx: -4, dy: -2, w: 8, h: 2 },
    shadow: true,
  },
  scratch_post: {
    rows: [
      'oCCCCCCCCo',
      'CCCCCCCCCC',
      'oCCCCCCCCo',
      '.oorrrroo.',
      '..oRRRRsBo',
      '..orrrrobo',
      '..oRRRRoo.',
      '..orrrro..',
      '..oRRRRo..',
      '..orrrro..',
      '..oRRRRo..',
      '..orrrro..',
      '..oRRRRo..',
      '..orrrro..',
      '..oRRRRo..',
      'ooorrrrooo',
      'CCCCCCCCCC',
      'CCCCCCCCCC',
    ],
    pal: { o: '#4a3a4f', C: '#b9a8e6', R: '#e8c88a', r: '#c9a66a', B: '#ff8fab', b: '#ffb3c8', s: '#e3d6c6' },
    solid: { dx: -5, dy: -2, w: 10, h: 2 },
    shadow: true,
  },
  wheel: {
    rows: [
      '...ooWWWWWWoo...',
      '..oWWWWsWWWWWo..',
      '.oWWWoosoooWWWo.',
      '.oWoo.oso..ooWo.',
      'oWWo...oso..oWWo',
      'oWo....oso...oWo',
      'oWoooooHHoooooWo',
      'oWsssssHHsssssWo',
      'oWoooooosoooooWo',
      'oWWo...oso..oWWo',
      '.oWoo.oBBo.ooWo.',
      '.oWWWooBBooWWWo.',
      '..oWWWWBBWWWWo..',
      '...ooWWBBWWoo...',
      '..oBBBBBBBBBBo..',
      '..oBBBBBBBBBBo..',
    ],
    pal: { o: '#4a3a4f', W: '#8fb8ff', s: '#c9dcff', H: '#ffd27f', B: '#6b8fd6' },
    solid: { dx: -6, dy: -2, w: 12, h: 2 },
    shadow: true,
  },
  dog_house: {
    rows: [
      '......orrrro......',
      '.....oRRRRRRo.....',
      '....orrrrrrrro....',
      '...oRRRRRRRRRRo...',
      '..orrrrrrrrrrrro..',
      '.oRRRRRRRRRRRRRRo.',
      'orrrrrrrrrrrrrrrro',
      '.oWWWWWWWWWWWWWWo.',
      '.oWWWWSSSSSSWWWWo.',
      '.oWWWWSnnnSSWWWWo.',
      '.oWWWWddddddWWWWo.',
      '.oWWWWddddddWWWWo.',
      '.oWWWWddddddWWWWo.',
      '.oWWWWWddddWWWWWo.',
      '.oWWWWWddddWWWWWo.',
      'oGGGGGGGGGGGGGGGGo',
    ],
    pal: { o: '#4a3a4f', R: '#e0453f', r: '#ff6f7f', W: '#d29d66', d: '#3b2d40', S: '#fff6ea', n: '#6b4430', G: '#8a5432' },
    solid: { dx: -8, dy: -4, w: 16, h: 4 },
    shadow: true,
  },
  pet_tunnel: {
    rows: [
      '.o.oooTTTTTTTTTToooo..',
      'otoTtTTtTTtTTtTTtTTto.',
      'otddtTTtTTtTTtTTtTddo.',
      'oddddTTtTTtTTtTTtddddo',
      'TddddTTtTTtTTtTTtddddT',
      'oddddTTtTTtTTtTTtddddo',
      'otddtTTtTTtTTtTTtTddo.',
      'otoTtTTtTTtTTtTTtTTto.',
      '.o.oooTTTTTTTTTToooo..',
    ],
    pal: { o: '#4a3a4f', T: '#7cc461', t: '#57a254', d: '#2e4a30' },
    solid: { dx: -9, dy: -3, w: 18, h: 3 },
    shadow: true,
  },
  bird_perch: {
    rows: [
      '..oo........',
      '.oBBooo.....',
      'oBeBkPPo....',
      'oLBBoPPoooo.',
      'oPPPPPPPPPPo',
      '.ooooPPoooo.',
      '....oPPo....',
      '....oPPo..o.',
      '....oPPo.oLo',
      '..oooPPooLo.',
      '.oPPPPPPPPo.',
      '..oooPPooo..',
      '....oPPo....',
      '....oPPo....',
      '....oPPo....',
      '....oPPo....',
      '....oPPo....',
      '...ooPPoo...',
      '..oPPPPPPo..',
      '..oPPPPPPo..',
    ],
    pal: { o: '#4a3a4f', P: '#a8754a', B: '#9fd8ff', k: '#ffd27f', e: '#3b2d40', L: '#7cc461' },
    solid: { dx: -3, dy: -2, w: 6, h: 2 },
    shadow: true,
  },
  ball_pit: {
    rows: [
      '.oRo.ooBBBoo.oVo..',
      'oRRRoYoBBBoGoVVVo.',
      'oRRRYYYGBoYGGVVVVo',
      'wwRwRYGGGYYYGBVVVV',
      'WWWRRRGGGYYYBBBVVV',
      'WWWRRRWGWWYWBBBWVW',
      'WWWWRWWWWWWWWBWWWW',
      'WWWWWWWWWWWWWWWWWW',
      'WWWWWWWWWWWWWWWWWW',
      'WWWWWWWWWWWWWWWWWW',
    ],
    pal: { o: '#4a3a4f', W: '#8fb8ff', w: '#c9dcff', R: '#ff6f7f', Y: '#ffd27f', B: '#5aa9e6', G: '#7cc461', V: '#c9b8ff' },
    solid: { dx: -9, dy: -4, w: 18, h: 4 },
    shadow: true,
  },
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
    art = { w, h, ox, oy: -h, pixels, shadow, solid: P?.solid || null, flat: !!P?.flat };
  } else if (f.from === 'draw') {
    const D = ROOM_DECOR[key] || TANK_DECOR[key], { w, h, pixels } = drawItem(D), ox = -Math.floor(w / 2), shadow = [];
    if (!D.flat && !f.tank) for (let y = -1; y <= 0; y++) for (let x = ox + 1; x < ox + w - 1; x++) shadow.push([x, y]);
    const solid = D.flat || f.tank ? null : D.solid || { dx: ox + 1, dy: -4, w: w - 2, h: 4 };
    art = { w, h, ox, oy: -h, pixels, shadow, solid, flat: !!D.flat };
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
