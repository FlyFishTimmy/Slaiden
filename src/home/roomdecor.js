// Decor for the extra rooms (home/rooms.js). Drawn in code with a few
// shapes and an automatic dark outline, so a new item is a few lines.
// Each: { name, price, place (the room), level?, glow?, w, h, draw(d), solid?, flat? }
// draw(d) gets d.r(x, y, w, h, c), d.e(cx, cy, rx, ry, c), d.p(x, y, c);
// leave a 1px margin for the outline. The anchor is the bottom centre.

const INK = '#4a3a4f';
const W = '#fff6ea', CREAM = '#f3e6cf', WOOD = '#b8743c', WOOD_D = '#8a5a3c', WOOD_L = '#d9a066';
const GOLD = '#ffd27f', PINK = '#ff9fb8', PINK_D = '#e0708f', MINT = '#a9e2d0', MINT_D = '#6fc2a8';
const BLUE = '#8fd0f0', BLUE_D = '#5aa6d0', LILAC = '#c9b3ef', LILAC_D = '#9f86d6', NAVY = '#3f4a7a';
const LEAF = '#6cb85c', LEAF_D = '#4f8f45', STEEL = '#c9d3dc', STEEL_D = '#97a6b4', RED = '#e0525a';

import { WINTER_DECOR } from '../winter/decor.js';
import { FARM_DECOR } from '../farm/decor.js';

export const ROOM_DECOR = {
  // ---------- kitchen ----------
  fridge: { name: 'Mint Fridge', price: 140, place: 'kitchen', w: 16, h: 28, draw: (d) => {
    d.r(1, 1, 14, 26, MINT); d.r(1, 1, 3, 26, '#c9f0e2'); d.r(1, 10, 14, 1, MINT_D); d.r(12, 4, 1, 4, W); d.r(12, 13, 1, 6, W);
    d.p(6, 4, PINK); d.p(8, 5, GOLD); d.r(5, 15, 4, 3, W); d.p(6, 16, RED); // magnets and a note
  } },
  stove: { name: 'Cozy Stove', price: 160, place: 'kitchen', w: 18, h: 20, glow: [0, -12, 10, 0.3], draw: (d) => {
    d.r(1, 6, 16, 13, W); d.r(1, 6, 16, 2, STEEL); d.r(3, 10, 12, 7, NAVY); d.r(4, 11, 10, 2, '#ff9a5a'); d.r(4, 13, 10, 3, '#5a4a7a');
    d.r(3, 3, 6, 3, '#e0707a'); d.r(2, 2, 8, 1, '#c95a66'); d.p(5, 1, W); d.p(6, 0, W); // a little pot, steaming
    d.e(13, 4, 2, 1, STEEL_D);
  } },
  sink: { name: 'Kitchen Sink', price: 120, place: 'kitchen', w: 22, h: 18, draw: (d) => {
    d.r(1, 6, 20, 11, WOOD); d.r(1, 6, 20, 3, CREAM); d.r(5, 6, 10, 2, STEEL_D); d.r(9, 1, 2, 5, STEEL); d.r(9, 1, 4, 1, STEEL);
    d.r(3, 11, 7, 5, WOOD_L); d.r(12, 11, 7, 5, WOOD_L); d.p(9, 13, GOLD); d.p(12, 13, GOLD); d.p(17, 5, LEAF); d.r(16, 6, 3, 1, PINK);
  } },
  k_counter: { name: 'Baking Counter', price: 110, place: 'kitchen', w: 22, h: 18, draw: (d) => {
    d.r(1, 7, 20, 10, WOOD); d.r(1, 7, 20, 2, CREAM); d.r(3, 11, 16, 1, WOOD_D); d.r(3, 14, 16, 1, WOOD_D);
    d.e(6, 5, 4, 2, '#e8b070'); d.r(3, 5, 7, 1, '#c98a4a'); // a loaf
    d.e(15, 5, 3, 2, PINK); d.r(13, 3, 5, 2, W); d.p(15, 2, RED); // a cake with a cherry
  } },
  spice_shelf: { name: 'Spice Shelf', price: 60, place: 'kitchen', w: 18, h: 18, draw: (d) => {
    d.r(1, 1, 16, 16, WOOD); d.r(2, 2, 14, 14, WOOD_D); d.r(2, 7, 14, 1, WOOD); d.r(2, 12, 14, 1, WOOD);
    [[3, RED], [6, GOLD], [9, LEAF], [12, PINK]].forEach(([x, c]) => { d.r(x, 3, 2, 4, c); d.p(x, 3, W); });
    [[3, BLUE], [7, '#e8b070'], [11, LILAC]].forEach(([x, c]) => d.r(x, 9, 3, 3, c));
    d.r(3, 14, 12, 2, CREAM);
  } },
  tea_table: { name: 'Tea Table for Two', price: 180, place: 'kitchen', level: 3, w: 34, h: 18, draw: (d) => {
    d.r(2, 8, 6, 9, PINK); d.r(26, 8, 6, 9, PINK); d.r(2, 8, 6, 2, PINK_D); d.r(26, 8, 6, 2, PINK_D); // stools
    d.e(17, 7, 9, 3, W); d.r(16, 9, 2, 8, WOOD_D); d.r(12, 16, 10, 1, WOOD_D);
    d.r(13, 4, 3, 3, LILAC); d.p(16, 5, LILAC); d.r(19, 5, 2, 2, W); d.p(14, 3, W); // teapot and a cup
  } },

  // ---------- bedroom ----------
  canopy_bed: { name: 'Canopy Bed', price: 320, place: 'bedroom', level: 3, w: 34, h: 34, draw: (d) => {
    d.r(2, 1, 30, 4, LILAC); d.r(2, 4, 30, 1, LILAC_D); for (let x = 3; x < 32; x += 4) d.e(x + 1, 5, 2, 1, LILAC);
    d.r(2, 5, 2, 28, WOOD); d.r(30, 5, 2, 28, WOOD); d.r(4, 5, 3, 14, '#efe3ff'); d.r(27, 5, 3, 14, '#efe3ff');
    d.r(4, 14, 26, 6, WOOD_L); d.r(7, 16, 8, 4, W); d.r(19, 16, 8, 4, W);
    d.r(4, 20, 26, 11, PINK); d.r(4, 20, 26, 2, '#ffc4d4'); for (let x = 6; x < 29; x += 5) d.p(x, 25, W); d.r(4, 30, 26, 2, PINK_D);
  } },
  dresser: { name: 'Painted Dresser', price: 130, place: 'bedroom', w: 20, h: 20, draw: (d) => {
    d.r(1, 4, 18, 15, '#f2d6e2'); d.r(1, 4, 18, 2, '#e5bcd0');
    for (const y of [7, 11, 15]) { d.r(3, y, 14, 3, W); d.p(10, y + 1, GOLD); }
    d.r(4, 1, 3, 3, LEAF); d.p(5, 0, PINK); d.r(13, 2, 4, 2, LILAC);
  } },
  vanity: { name: 'Vanity Mirror', price: 170, place: 'bedroom', level: 2, w: 18, h: 26, draw: (d) => {
    d.e(9, 7, 6, 6, GOLD); d.e(9, 7, 5, 5, '#d9f1ff'); d.r(6, 4, 2, 3, W);
    d.r(1, 13, 16, 4, W); d.r(1, 13, 16, 1, '#e5bcd0'); d.r(2, 17, 2, 8, WOOD_L); d.r(14, 17, 2, 8, WOOD_L);
    d.r(4, 11, 2, 2, PINK); d.r(11, 11, 3, 2, LILAC);
  } },
  toy_chest: { name: 'Toy Chest', price: 70, place: 'bedroom', w: 18, h: 14, draw: (d) => {
    d.r(1, 4, 16, 9, '#8fc8e8'); d.r(1, 3, 16, 3, BLUE_D); d.r(7, 6, 4, 3, GOLD);
    d.e(4, 2, 2, 2, RED); d.r(12, 0, 3, 3, LEAF);
  } },
  star_rug: { name: 'Starry Rug', price: 80, place: 'bedroom', flat: true, w: 32, h: 12, draw: (d) => {
    d.e(16, 6, 15, 5, LILAC_D); d.e(16, 6, 13, 4, LILAC);
    for (const [x, y] of [[8, 5], [16, 4], [24, 6], [12, 7], [20, 7]]) { d.p(x, y, GOLD); d.p(x - 1, y, '#ffe9a8'); d.p(x + 1, y, '#ffe9a8'); d.p(x, y - 1, '#ffe9a8'); d.p(x, y + 1, '#ffe9a8'); }
  } },
  window_seat: { name: 'Window Seat', price: 150, place: 'bedroom', level: 2, w: 30, h: 14, draw: (d) => {
    d.r(1, 6, 28, 7, WOOD_L); d.r(1, 4, 28, 3, PINK); d.r(1, 4, 28, 1, '#ffc4d4');
    d.r(3, 1, 6, 4, W); d.r(21, 1, 6, 4, LILAC); d.r(1, 10, 28, 1, WOOD);
  } },

  // ---------- bathroom ----------
  bathtub: { name: 'Bubble Bathtub', price: 260, place: 'bathroom', level: 4, w: 34, h: 18, draw: (d) => {
    d.r(2, 6, 30, 9, W); d.e(17, 6, 15, 2, '#e8eef4'); d.r(3, 6, 28, 2, BLUE); d.r(2, 13, 30, 2, '#dde7ef');
    for (const [x, r] of [[6, 2], [10, 3], [15, 2], [20, 3], [25, 2], [28, 2]]) d.e(x, 5, r, r - 1 || 1, '#f6fbff');
    d.r(3, 15, 2, 2, GOLD); d.r(29, 15, 2, 2, GOLD); d.r(30, 2, 2, 4, STEEL); d.p(29, 2, STEEL);
  } },
  toilet: { name: 'Little Loo', price: 90, place: 'bathroom', w: 12, h: 18, draw: (d) => {
    d.r(2, 1, 8, 7, W); d.r(2, 1, 8, 1, '#dde7ef'); d.p(8, 3, STEEL_D);
    d.e(6, 10, 4, 2, W); d.e(6, 10, 3, 1, '#dde7ef'); d.r(4, 12, 4, 5, W);
  } },
  basin: { name: 'Wash Basin', price: 110, place: 'bathroom', w: 14, h: 24, draw: (d) => {
    d.e(7, 4, 4, 4, '#d9f1ff'); d.e(7, 4, 3, 3, '#eef8ff'); d.r(5, 2, 1, 2, W);
    d.r(1, 10, 12, 3, W); d.r(3, 10, 8, 1, '#dde7ef'); d.r(6, 13, 2, 10, W); d.r(4, 22, 6, 1, '#dde7ef'); d.r(6, 8, 2, 2, STEEL);
  } },
  towel_rack: { name: 'Towel Rack', price: 60, place: 'bathroom', w: 14, h: 22, draw: (d) => {
    d.r(1, 2, 1, 19, GOLD); d.r(12, 2, 1, 19, GOLD); d.r(1, 2, 12, 1, GOLD); d.r(1, 11, 12, 1, GOLD);
    d.r(3, 3, 8, 7, PINK); d.r(3, 6, 8, 1, W); d.r(3, 12, 8, 5, MINT); d.r(3, 14, 8, 1, W);
  } },
  bath_mat: { name: 'Fluffy Bath Mat', price: 35, place: 'bathroom', flat: true, w: 20, h: 8, draw: (d) => {
    d.r(1, 1, 18, 6, MINT); for (let x = 2; x < 18; x += 2) { d.p(x, 1, '#c9f0e2'); d.p(x + 1, 6, MINT_D); }
  } },
  rubber_duck: { name: 'Rubber Duck', price: 15, place: 'bathroom', w: 9, h: 8, draw: (d) => {
    d.e(4, 5, 3, 2, '#ffe27a'); d.e(5, 2, 2, 2, '#ffe27a'); d.p(5, 2, INK); d.r(7, 2, 1, 1, '#ff9a3a');
  } },

  // ---------- sunroom ----------
  wicker_chair: { name: 'Wicker Chair', price: 110, place: 'sunroom', w: 18, h: 22, draw: (d) => {
    d.e(9, 8, 7, 7, '#e0b870'); d.e(9, 8, 5, 5, '#c99a50'); for (let y = 3; y < 15; y += 2) d.r(4, y, 10, 1, '#d4a860');
    d.r(4, 12, 10, 3, PINK); d.r(6, 15, 6, 6, '#c99a50'); d.r(5, 20, 8, 1, '#a07838');
  } },
  daybed: { name: 'Sunny Daybed', price: 240, place: 'sunroom', level: 6, w: 34, h: 16, draw: (d) => {
    d.r(1, 2, 32, 4, '#e0b870'); d.r(1, 6, 32, 7, '#fff0c4'); d.r(1, 6, 32, 1, W); d.r(1, 12, 32, 3, '#c99a50');
    d.r(3, 4, 7, 4, PINK); d.r(24, 4, 7, 4, MINT); d.r(2, 15, 2, 1, WOOD_D); d.r(30, 15, 2, 1, WOOD_D);
  } },
  telescope: { name: 'Star Telescope', price: 300, place: 'sunroom', level: 6, w: 18, h: 26, draw: (d) => {
    for (let i = 0; i < 12; i++) d.r(3 + i, 12 - i, 3, 3, i < 2 ? GOLD : NAVY); d.r(14, 0, 3, 3, GOLD);
    d.r(8, 12, 2, 2, GOLD); d.r(8, 14, 1, 11, WOOD_D); d.r(4, 24, 10, 1, WOOD_D); d.p(4, 23, WOOD_D); d.p(13, 23, WOOD_D); d.r(5, 19, 8, 1, WOOD);
  } },
  easel: { name: 'Painting Easel', price: 120, place: 'sunroom', w: 16, h: 26, draw: (d) => {
    d.r(2, 2, 12, 12, W); d.r(3, 3, 10, 6, BLUE); d.r(3, 9, 10, 4, LEAF); d.e(10, 5, 2, 2, GOLD); d.r(4, 8, 3, 2, PINK);
    d.r(7, 0, 2, 2, WOOD); d.r(3, 14, 1, 11, WOOD); d.r(12, 14, 1, 11, WOOD); d.r(1, 15, 14, 1, WOOD_D);
  } },
  monstera: { name: 'Monstera', price: 70, place: 'sunroom', w: 18, h: 24, draw: (d) => {
    for (const [x, y, r] of [[5, 8, 4], [12, 6, 4], [9, 3, 3], [4, 13, 3], [14, 12, 3]]) d.e(x, y, r, r - 1, LEAF);
    for (const [x, y] of [[5, 8], [12, 6], [9, 3]]) d.p(x, y, LEAF_D);
    d.r(8, 10, 1, 7, LEAF_D); d.r(5, 16, 8, 7, '#e3a27a'); d.r(4, 16, 10, 2, '#cf8a64');
  } },
  plant_stand: { name: 'Hanging Ivy Stand', price: 85, place: 'sunroom', level: 6, w: 14, h: 28, draw: (d) => {
    d.r(6, 1, 2, 26, WOOD); d.r(2, 1, 10, 1, WOOD); d.r(3, 2, 1, 3, STEEL); d.e(3, 7, 2, 2, '#e3a27a');
    for (let y = 8; y < 16; y += 2) { d.p(2, y, LEAF); d.p(4, y + 1, LEAF_D); }
    d.r(3, 26, 8, 1, WOOD_D); d.e(10, 18, 2, 2, '#e3a27a'); d.p(10, 15, LEAF); d.p(11, 16, PINK);
  } },

  // ---------- playroom ----------
  slide: { name: 'Pet Slide', price: 220, place: 'playroom', level: 3, w: 30, h: 26, draw: (d) => {
    d.r(2, 4, 2, 21, '#ffb3c7'); d.r(9, 4, 2, 21, '#ffb3c7'); for (let y = 8; y < 24; y += 4) d.r(4, y, 5, 1, W);
    d.r(2, 3, 9, 2, GOLD); for (let i = 0; i < 17; i++) d.r(10 + i, 4 + i, 3, 2, BLUE); d.r(26, 22, 3, 3, BLUE_D);
  } },
  cat_tower: { name: 'Cloud Cat Tower', price: 180, place: 'playroom', level: 2, w: 20, h: 34, draw: (d) => {
    d.r(9, 4, 3, 28, '#e8c79a'); for (let y = 6; y < 30; y += 3) d.r(9, y, 3, 1, '#d2ad7c');
    d.e(10, 4, 7, 3, W); d.e(6, 15, 5, 2, W); d.e(14, 22, 5, 2, W); d.r(4, 31, 13, 2, MINT);
    d.p(14, 6, GOLD); d.p(15, 7, GOLD); d.r(4, 17, 1, 4, PINK); d.e(4, 21, 1, 1, PINK);
  } },
  toy_basket: { name: 'Toy Basket', price: 50, place: 'playroom', w: 16, h: 12, draw: (d) => {
    d.e(5, 4, 3, 3, RED); d.e(11, 3, 3, 3, BLUE); d.r(7, 1, 3, 3, GOLD);
    d.r(1, 5, 14, 6, '#e0b870'); for (let x = 2; x < 15; x += 2) d.r(x, 5, 1, 6, '#c99a50'); d.r(1, 5, 14, 1, '#a07838');
  } },
  trampoline: { name: 'Bouncy Trampoline', price: 150, place: 'playroom', level: 2, w: 26, h: 12, draw: (d) => {
    d.e(13, 5, 12, 4, BLUE_D); d.e(13, 5, 10, 3, NAVY); d.r(4, 8, 2, 3, STEEL_D); d.r(20, 8, 2, 3, STEEL_D); d.r(12, 9, 2, 2, STEEL_D);
  } },
  play_mat: { name: 'Hopscotch Mat', price: 60, place: 'playroom', flat: true, w: 30, h: 12, draw: (d) => {
    const C = [PINK, GOLD, BLUE, LEAF, LILAC]; for (let i = 0; i < 5; i++) d.r(1 + i * 6, 1 + (i % 2), 5, 9, C[i]);
    for (let i = 0; i < 5; i++) d.p(3 + i * 6, 5 + (i % 2), W);
  } },
  rocking_horse: { name: 'Rocking Horse', price: 120, place: 'playroom', level: 3, w: 22, h: 18, draw: (d) => {
    d.e(11, 15, 9, 2, WOOD); d.e(11, 14, 8, 1, '#00000000'); d.r(5, 10, 1, 4, WOOD_D); d.r(16, 10, 1, 4, WOOD_D);
    d.e(10, 8, 7, 3, W); d.r(15, 2, 3, 7, W); d.r(15, 2, 5, 3, W); d.p(18, 3, INK); d.r(13, 2, 2, 6, PINK); d.r(3, 6, 2, 3, PINK); d.r(8, 5, 4, 2, RED);
  } },

  // ---------- pet spa ----------
  bubble_tub: { name: 'Bubble Tub', price: 200, place: 'petspa', level: 4, w: 26, h: 18, draw: (d) => {
    d.e(13, 11, 12, 6, '#e8c79a'); d.e(13, 9, 11, 3, BLUE); d.r(2, 11, 22, 5, '#e8c79a'); d.r(2, 15, 22, 1, '#d2ad7c');
    for (const [x, y, r] of [[6, 7, 2], [10, 6, 3], [15, 6, 2], [19, 7, 3], [12, 2, 1], [17, 3, 1]]) d.e(x, y, r, r, '#f6fbff');
  } },
  groom_table: { name: 'Grooming Table', price: 140, place: 'petspa', level: 4, w: 22, h: 16, draw: (d) => {
    d.r(1, 5, 20, 3, MINT); d.r(1, 5, 20, 1, '#c9f0e2'); d.r(3, 8, 2, 7, STEEL); d.r(17, 8, 2, 7, STEEL); d.r(3, 12, 16, 1, STEEL_D);
    d.r(4, 2, 5, 3, PINK); d.r(5, 1, 1, 1, PINK_D); d.r(13, 3, 6, 2, WOOD_L); for (let x = 13; x < 19; x += 2) d.p(x, 2, WOOD_D); // a brush
  } },
  dryer: { name: 'Fluff Dryer', price: 120, place: 'petspa', level: 5, w: 16, h: 26, draw: (d) => {
    d.e(8, 6, 6, 5, LILAC); d.e(8, 8, 4, 2, LILAC_D); d.r(7, 11, 2, 12, STEEL); d.r(3, 23, 10, 2, STEEL_D); d.p(12, 4, W);
  } },
  towel_shelf: { name: 'Towel Shelf', price: 80, place: 'petspa', w: 16, h: 20, draw: (d) => {
    d.r(1, 1, 14, 18, WOOD); d.r(2, 2, 12, 16, WOOD_D); d.r(2, 9, 12, 1, WOOD);
    d.r(3, 4, 10, 2, PINK); d.r(3, 6, 10, 2, MINT); d.r(3, 12, 10, 2, LILAC); d.r(3, 14, 10, 2, W); d.r(3, 16, 10, 1, GOLD);
  } },
  spa_lamp: { name: 'Salt Lamp', price: 90, place: 'petspa', level: 4, w: 10, h: 16, glow: [0, -9, 16, 0.4], draw: (d) => {
    d.e(5, 7, 3, 5, '#ffb07a'); d.e(4, 6, 1, 3, '#ffd6b0'); d.r(2, 12, 6, 3, WOOD_D);
  } },
  spa_rug: { name: 'Pebble Mat', price: 45, place: 'petspa', flat: true, w: 24, h: 10, draw: (d) => {
    d.e(12, 5, 11, 4, MINT_D); for (const [x, y] of [[6, 4], [11, 6], [16, 4], [19, 6], [9, 3]]) d.e(x, y, 2, 1, '#e8eef4');
  } },

  // ---------- nap room ----------
  cloud_bed: { name: 'Cloud Bed', price: 160, place: 'naproom', level: 5, w: 28, h: 14, draw: (d) => {
    for (const [x, y, r] of [[6, 8, 5], [13, 6, 6], [21, 8, 5]]) d.e(x, y, r, r - 1, W); d.r(2, 9, 24, 4, W); d.r(3, 12, 22, 1, '#dde7ef');
    d.e(14, 8, 6, 2, '#efe3ff');
  } },
  pillow_pile: { name: 'Pillow Pile', price: 70, place: 'naproom', w: 22, h: 12, draw: (d) => {
    d.e(6, 8, 5, 3, LILAC); d.e(15, 8, 5, 3, PINK); d.e(11, 4, 5, 3, MINT); d.p(11, 4, W); d.p(6, 8, W); d.p(15, 8, W);
  } },
  moon_lamp: { name: 'Moon Night-Light', price: 110, place: 'naproom', level: 5, w: 12, h: 18, glow: [0, -10, 22, 0.45], draw: (d) => {
    for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) if (x * x + y * y <= 25 && (x - 3) ** 2 + (y + 1) ** 2 > 12) d.p(6 + x, 6 + y, x < -2 ? '#f0dc80' : '#fff3b0'); d.r(5, 11, 2, 4, GOLD); d.r(3, 15, 6, 2, WOOD_D);
  } },
  hammock: { name: 'Pet Hammock', price: 150, place: 'naproom', level: 5, w: 32, h: 18, draw: (d) => {
    d.r(1, 1, 2, 16, WOOD); d.r(29, 1, 2, 16, WOOD); d.r(0, 16, 4, 1, WOOD_D); d.r(28, 16, 4, 1, WOOD_D);
    for (let x = 3; x < 29; x++) { const y = 3 + Math.round(5 * Math.sin(((x - 3) / 26) * Math.PI)); d.r(x, y, 1, 3, x % 4 < 2 ? LILAC : '#efe3ff'); }
  } },
  star_mobile: { name: 'Star Mobile', price: 90, place: 'naproom', w: 16, h: 26, draw: (d) => {
    d.r(7, 1, 1, 24, WOOD); d.r(4, 24, 7, 1, WOOD_D); d.r(2, 2, 12, 1, WOOD);
    for (const [x, len, c] of [[2, 5, GOLD], [6, 8, '#fff3b0'], [10, 4, GOLD], [13, 7, '#fff3b0']]) { d.r(x, 3, 1, len, '#e8eef4'); d.p(x, 3 + len, c); d.p(x - 1, 3 + len, c); d.p(x + 1, 3 + len, c); d.p(x, 2 + len, c); d.p(x, 4 + len, c); }
  } },
  night_rug: { name: 'Moonlit Rug', price: 80, place: 'naproom', flat: true, w: 30, h: 12, draw: (d) => {
    d.e(15, 6, 14, 5, NAVY); d.e(15, 6, 12, 4, '#5a6aa8'); d.e(10, 6, 3, 3, '#fff3b0'); d.e(11, 5, 3, 3, '#5a6aa8');
    for (const [x, y] of [[18, 4], [22, 7], [25, 5], [17, 8]]) d.p(x, y, '#fff3b0');
  } },
};

// Two can sit on these (see together.js); the bath is its own little moment.
export const ROOM_SEATS = {
  tea_table: { kind: 'tea', drop: 3, seats: [{ dx: -12, dy: -3, flip: false }, { dx: 12, dy: -3, flip: true }] },
  window_seat: { kind: 'cozy', drop: 4, seats: [{ dx: -6, dy: -4 }, { dx: 6, dy: -4 }] },
  canopy_bed: { kind: 'cozy', drop: 6, seats: [{ dx: -6, dy: -5 }, { dx: 6, dy: -5 }] },
  bathtub: { kind: 'bath', drop: 9, seats: [{ dx: -7, dy: -5, flip: false }, { dx: 7, dy: -5, flip: true }] },
  wicker_chair: { kind: 'cozy', drop: 6, seats: [{ dx: 0, dy: -6 }] },
  daybed: { kind: 'cozy', drop: 4, seats: [{ dx: -7, dy: -4 }, { dx: 7, dy: -4 }] },
  pillow_pile: { kind: 'cozy', drop: 4, seats: [{ dx: -4, dy: -2 }, { dx: 5, dy: -2 }] },
};

/** Turn an item's draw() into pixels with a dark outline: { w, h, pixels }. */
// Frostfall's paddock decor and the holiday gifts (winter/decor.js)
Object.assign(ROOM_DECOR, WINTER_DECOR, FARM_DECOR);

export function drawItem(def) {
  const { w, h } = def, P = new Array(w * h).fill(null);
  const ok = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const d = {
    w, h,
    p: (x, y, c) => { x = Math.round(x); y = Math.round(y); if (ok(x, y)) P[y * w + x] = c === '#00000000' ? null : c; },
    r: (x, y, ww, hh, c) => { for (let j = 0; j < hh; j++) for (let i = 0; i < ww; i++) d.p(x + i, y + j, c); },
    e: (cx, cy, rx, ry, c) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x / (rx + 0.4)) ** 2 + (y / (ry + 0.4)) ** 2 <= 1) d.p(cx + x, cy + y, c); },
  };
  def.draw(d);
  const out = P.slice();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (P[y * w + x]) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => ok(x + dx, y + dy) && P[(y + dy) * w + x + dx])) out[y * w + x] = INK;
  }
  return { w, h, pixels: out };
}
