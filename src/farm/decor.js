// Meadow Farm's things, drawn like roomdecor.js (d.r, d.e, d.p, 1px margin for
// the outline, anchored at the bottom centre):
// - farm decor to buy (place 'farm');
// - rewards (reward: true): the Prize Scarecrow and the Golden Watering Can for
//   filling the Crop Log, and the Recipe Shelf for cooking every dish.

const WOOD = '#a86a3e', WOOD_D = '#6b4430', WOOD_L = '#c98a50', HAY = '#e8c46a', HAY_D = '#c9a040', HAY_L = '#f6dc8a';
const RED = '#c9493f', RED_D = '#9a3530', CREAM = '#fff6ea', GOLD = '#ffd27f', GOLD_D = '#e0a83a', GOLD_L = '#fff3b0';
const LEAF = '#62b45a', LEAF_D = '#3e8a48', BLUE = '#8fd0f0', BLUE_D = '#5aa6d0', PINK = '#ff9fb2', STEEL = '#c9d3dc', STEEL_D = '#97a6b4';

export const FARM_DECOR = {
  hay_bale: { name: 'Hay Bale', price: 20, place: 'farm', w: 16, h: 10, draw: (d) => {
    d.r(1, 1, 14, 8, HAY); d.r(1, 1, 14, 1, HAY_L); d.r(4, 1, 1, 8, HAY_D); d.r(11, 1, 1, 8, HAY_D); d.r(1, 8, 14, 1, HAY_D); d.p(7, 4, HAY_L); d.p(9, 6, HAY_D);
  } },
  pumpkin_stack: { name: 'Pumpkin Stack', price: 40, place: 'farm', w: 17, h: 14, draw: (d) => {
    d.e(5, 10, 4, 3, '#f2a93b'); d.e(12, 10, 4, 3, '#ff9f45'); d.e(8.5, 5, 3.5, 3, '#ffb35a');
    for (const x of [5, 12]) d.r(x, 8, 1, 5, '#d98a2a'); d.r(8, 3, 1, 5, '#d98a2a'); d.r(8, 1, 2, 2, LEAF_D); d.p(10, 1, LEAF);
  } },
  wheelbarrow: { name: 'Wheelbarrow', price: 45, place: 'farm', w: 23, h: 12, draw: (d) => {
    d.r(4, 3, 12, 5, RED); d.r(4, 3, 12, 1, '#e06a5a'); d.r(5, 2, 3, 1, '#ff9f45'); d.r(9, 1, 3, 2, '#ff5a6e'); d.r(12, 2, 3, 1, LEAF);
    d.e(6, 9, 2, 2, WOOD_D); d.p(6, 9, WOOD_L); d.r(15, 6, 6, 1, WOOD_D); d.r(14, 8, 1, 3, WOOD_D);
  } },
  sprinkler: { name: 'Sprinkler', price: 60, place: 'farm', w: 15, h: 13, draw: (d) => {
    d.r(7, 6, 1, 6, STEEL_D); d.r(5, 11, 5, 1, STEEL_D); d.r(5, 5, 5, 2, STEEL); d.r(6, 4, 3, 1, STEEL);
    for (const [x, y] of [[2, 3], [12, 3], [1, 6], [13, 6], [4, 1], [10, 1], [7, 1]]) d.p(x, y, BLUE);
    d.p(3, 2, '#bfe6fb'); d.p(11, 2, '#bfe6fb');
  } },
  beehive: { name: 'Beehive', price: 90, place: 'farm', level: 3, w: 13, h: 17, draw: (d) => {
    d.r(5, 12, 3, 4, WOOD_D); d.r(2, 15, 9, 1, WOOD_D);
    d.e(6.5, 8, 5, 4.5, HAY); for (const y of [6, 8, 10]) d.r(2, y, 9, 1, HAY_D); d.r(4, 3, 5, 1, HAY_D); d.e(6.5, 10, 1.5, 1, '#6b4430');
    d.p(1, 2, '#3b2d40'); d.p(2, 2, GOLD); d.p(11, 5, '#3b2d40'); d.p(12, 5, GOLD); d.p(10, 1, GOLD);
  } },
  flower_cart: { name: 'Flower Cart', price: 80, place: 'farm', level: 2, w: 23, h: 17, draw: (d) => {
    d.r(2, 7, 18, 5, WOOD); d.r(2, 7, 18, 1, WOOD_L); d.r(2, 11, 18, 1, WOOD_D);
    for (let x = 3; x < 19; x += 2) { d.p(x, 6, LEAF); d.p(x + 1, 5, [PINK, GOLD, CREAM, '#b9a8e6'][x % 4]); d.p(x, 4, [GOLD, PINK, '#ff5a6e', CREAM][x % 4]); }
    d.e(6, 13, 2, 2, WOOD_D); d.e(16, 13, 2, 2, WOOD_D); d.r(20, 9, 2, 1, WOOD_D);
  } },
  veggie_sign: { name: 'Veggie Sign', price: 25, place: 'farm', w: 15, h: 17, draw: (d) => {
    d.r(7, 9, 1, 7, WOOD_D); d.r(1, 1, 13, 9, WOOD); d.r(2, 2, 11, 7, '#e3c79a');
    d.r(3, 4, 2, 3, '#ff9f45'); d.p(3, 3, LEAF); d.e(8, 5, 1.5, 1.5, '#ff5a6e'); d.p(8, 3, LEAF); d.r(10, 4, 2, 3, '#9f8fff'); d.p(10, 3, LEAF);
  } },
  bird_bath: { name: 'Bird Bath', price: 55, place: 'farm', level: 2, w: 15, h: 13, draw: (d) => {
    d.r(6, 6, 3, 5, '#c4beb2'); d.r(4, 11, 7, 1, '#9c968c'); d.e(7.5, 4.5, 6, 2, '#c4beb2'); d.e(7.5, 4, 5, 1, BLUE); d.p(5, 3, '#bfe6fb');
    d.p(11, 1, '#5a8fd6'); d.p(12, 1, '#5a8fd6'); d.p(12, 0, '#3b2d40'); d.p(13, 1, '#ffd27f');
  } },
  windmill: { name: 'Little Windmill', price: 240, place: 'farm', level: 5, w: 23, h: 33, draw: (d) => {
    for (let y = 14; y < 32; y++) { const half = 3 + Math.round((y - 14) * 0.25); d.r(11 - half, y, half * 2 + 1, 1, y % 4 === 0 ? '#e3d6c2' : CREAM); }
    d.r(9, 26, 5, 6, WOOD_D); d.r(9, 18, 5, 3, BLUE_D);
    for (let k = 0; k < 4; k++) { const ang = Math.PI / 4 + (k * Math.PI) / 2; for (let r = 2; r < 10; r++) d.p(11 + Math.round(Math.cos(ang) * r), 11 + Math.round(Math.sin(ang) * r), r > 3 ? (k % 2 ? CREAM : RED) : WOOD_D); }
    d.r(10, 10, 3, 3, WOOD_D); for (let k = 0; k < 5; k++) d.p(8 + k, 13 - (k % 2), RED_D);
  } },
  lamb_pen: { name: 'Lamb Pen', price: 180, place: 'farm', level: 4, w: 29, h: 18, draw: (d) => {
    d.r(1, 8, 27, 1, WOOD); d.r(1, 12, 27, 1, WOOD); for (const x of [1, 9, 18, 27]) d.r(x, 6, 1, 11, WOOD_D);
    d.e(13, 11, 5, 3, CREAM); d.e(11, 10, 2, 2, '#ffffff'); d.e(17, 9, 2, 2, '#3b2d40'); d.p(17, 9, '#ffffff'); d.r(10, 14, 1, 2, '#3b2d40'); d.r(15, 14, 1, 2, '#3b2d40');
    d.r(1, 16, 27, 1, '#8fd473');
  } },

  // ---------- rewards ----------
  prize_scarecrow: { name: 'Prize Scarecrow', price: 0, place: 'farm', reward: true, w: 21, h: 31, draw: (d) => {
    d.r(10, 9, 1, 21, WOOD_D); d.r(2, 13, 17, 1, WOOD_D);
    d.r(7, 12, 7, 10, '#5a8fd6'); d.r(7, 12, 7, 1, '#7fb3ff'); d.r(9, 15, 3, 3, GOLD); d.p(10, 16, GOLD_L); // a blue ribbon rosette
    d.r(9, 18, 1, 3, '#ff5a6e'); d.r(11, 18, 1, 3, '#ff5a6e');
    d.r(2, 12, 4, 3, HAY); d.r(15, 12, 4, 3, HAY); d.p(1, 14, HAY_D); d.p(19, 14, HAY_D);
    d.e(10.5, 8, 3.5, 3.5, '#f2d9a8'); d.p(9, 7, '#3b2d40'); d.p(12, 7, '#3b2d40'); d.r(9, 10, 4, 1, '#d9a040'); d.p(8, 9, PINK); d.p(13, 9, PINK);
    d.r(5, 4, 11, 1, '#c98a50'); d.r(7, 1, 7, 3, '#c98a50'); d.r(7, 3, 7, 1, RED); d.p(14, 2, '#ff9fb2'); d.p(15, 1, '#ffd27f');
    d.r(3, 29, 15, 1, '#8fd473');
  } },
  gold_can: { name: 'Golden Watering Can', price: 0, place: 'farm', reward: true, w: 21, h: 15, glow: [0, -7, 12, 0.35], draw: (d) => {
    d.r(4, 5, 10, 8, GOLD); d.r(4, 5, 10, 1, GOLD_L); d.r(4, 12, 10, 1, GOLD_D); d.r(5, 7, 1, 4, GOLD_L);
    d.r(14, 8, 2, 1, GOLD_D); d.r(16, 6, 1, 2, GOLD_D); d.r(17, 4, 2, 2, GOLD_D); d.p(19, 3, GOLD); // the spout
    d.r(6, 2, 6, 1, GOLD_D); d.r(5, 3, 1, 2, GOLD_D); d.r(12, 3, 1, 2, GOLD_D); // the handle
    d.p(19, 6, BLUE); d.p(19, 8, BLUE); d.p(18, 10, BLUE); d.p(2, 3, GOLD_L); d.p(1, 7, GOLD_L);
  } },
  recipe_shelf: { name: 'Recipe Shelf', price: 0, place: 'kitchen', reward: true, w: 23, h: 25, draw: (d) => {
    d.r(1, 1, 21, 23, WOOD); d.r(2, 2, 19, 21, WOOD_D); for (const y of [8, 15, 22]) d.r(1, y, 21, 1, WOOD_L);
    // cookbooks, jars and a pie
    [['#ff5a6e', 3], ['#5a8fd6', 5], ['#7cc461', 7], ['#ffd27f', 9]].forEach(([c, x]) => d.r(x, 3, 2, 5, c));
    d.r(12, 4, 3, 4, '#bfe6fb'); d.r(12, 5, 3, 3, '#ff5a6e'); d.r(16, 4, 3, 4, '#bfe6fb'); d.r(16, 5, 3, 3, '#9f8fff');
    d.e(7, 13, 4, 1.5, '#e0a050'); d.r(3, 13, 9, 1, '#c98a40'); d.p(6, 12, '#fff3b0'); d.r(14, 10, 5, 5, CREAM); d.p(16, 12, RED);
    d.r(4, 17, 4, 5, STEEL); d.r(4, 17, 4, 1, STEEL_D); d.r(11, 18, 8, 4, '#f2a93b'); d.p(14, 17, LEAF);
  } },
};
