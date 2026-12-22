// Frostfall's things, drawn like roomdecor.js (d.r, d.e, d.p, 1px margin for
// the outline, anchored at the bottom centre):
// - the Snowy Paddock's decor (place 'winter'): pets live there and play on these;
// - gift-only holiday things (gift: true): never sold, only wrapped under the
//   Holiday Tree for each other (winter/gifts.js);
// - the Snow Globe (reward: true), for filling the Ice tank.

const RED = '#e0453f', RED_D = '#b8322f', GREEN = '#57a254', GREEN_D = '#3f7f47', GOLD = '#ffd27f', GOLD_D = '#e0a83a';
const SNOW = '#f4f8ff', SNOW_D = '#cfdcef', CREAM = '#fff6ea', WOOD = '#a86a3e', WOOD_D = '#6b4430', WOOD_L = '#c98a50';
const GINGER = '#c98a4a', GINGER_D = '#9a6232', ICE = '#bfe6fb', PINK = '#ff9fb2';

/** A little pine with snow on its tips; lights when `lit`. */
const pine = (d, cx, base, h, lit) => {
  for (let k = 0; k < h; k++) { const half = Math.floor((k / h) * (h / 2.2)) + (k % 4 === 3 ? 1 : 0); d.r(cx - half, base - h + k, half * 2 + 1, 1, k % 4 === 0 ? GREEN : GREEN_D); if (k % 4 === 0 && half) { d.p(cx - half, base - h + k, SNOW); d.p(cx + half, base - h + k, SNOW); } }
  if (lit) for (let k = 3; k < h - 1; k += 3) { const half = Math.floor((k / h) * (h / 2.2)); d.p(cx - half + 1, base - h + k, [RED, GOLD, '#8fd0f0', PINK][k % 4]); d.p(cx + half - 1, base - h + k + 1, [GOLD, PINK, RED, '#8fd0f0'][k % 4]); }
};

export const WINTER_DECOR = {
  // ---------- the Snowy Paddock ----------
  snow_pile: { name: 'Snow Pile', price: 15, place: 'winter', w: 23, h: 9, flat: false, draw: (d) => {
    d.e(11, 6, 10, 3, '#b9cbe3'); d.e(11, 5, 9, 3, SNOW); d.e(8, 4, 5, 2, '#ffffff'); d.r(3, 7, 17, 1, SNOW_D); d.p(15, 6, SNOW_D); d.p(13, 3, '#ffffff');
  } },
  pet_igloo: { name: 'Pet Igloo', price: 120, place: 'winter', w: 27, h: 19, draw: (d) => {
    d.e(13, 13, 12, 10, '#b9cbe3'); d.e(12, 12, 11, 9, SNOW); for (const y of [7, 11, 15]) d.r(2, y, 23, 1, '#b9cbe3');
    for (const [x, y] of [[8, 5], [17, 6], [5, 9], [12, 8], [20, 10], [9, 12], [16, 13], [6, 16], [21, 16]]) { d.p(x, y, '#b9cbe3'); d.p(x, y + 1, '#b9cbe3'); }
    d.e(13, 15, 4, 4, '#3a4a6a'); d.r(1, 18, 25, 1, SNOW); d.p(10, 3, '#ffffff'); d.p(11, 3, '#ffffff');
  } },
  sled: { name: 'Little Sled', price: 70, place: 'winter', w: 27, h: 12, draw: (d) => {
    d.r(3, 3, 20, 4, RED); d.r(3, 3, 20, 1, '#ff7a6e'); d.r(4, 5, 18, 1, RED_D);
    d.r(6, 7, 2, 3, WOOD_D); d.r(19, 7, 2, 3, WOOD_D); d.r(2, 10, 22, 1, GOLD_D); d.r(2, 9, 1, 1, GOLD_D); d.p(24, 9, GOLD_D); d.p(25, 8, GOLD_D); d.p(25, 7, GOLD_D);
    d.r(8, 1, 5, 2, '#8fd0f0'); d.r(14, 1, 4, 2, CREAM); // a folded blanket and a cushion
  } },
  warm_bowl: { name: 'Warm Milk Bowl', price: 20, place: 'winter', w: 13, h: 9, draw: (d) => {
    d.e(6, 6, 5, 2, '#8fd0f0'); d.r(2, 4, 9, 2, '#fff6ea'); d.r(1, 5, 11, 1, '#5aa6d0'); d.p(4, 2, '#ffffff'); d.p(5, 1, '#ffffff'); d.p(8, 2, '#ffffff');
  } },
  peek_present: { name: 'Big Present to Peek In', price: 45, place: 'winter', w: 17, h: 16, draw: (d) => {
    d.r(1, 5, 15, 10, '#8fd0f0'); d.r(1, 5, 15, 1, '#bfe6fb'); d.r(7, 5, 3, 10, GOLD); d.r(1, 9, 15, 2, GOLD);
    d.r(0, 3, 17, 2, '#5aa6d0'); d.r(7, 3, 3, 2, GOLD_D); d.e(5, 1, 2, 1, GOLD); d.e(11, 1, 2, 1, GOLD); d.e(4, 11, 2, 2, '#3a4a6a');
  } },
  mini_tree: { name: 'Twinkly Mini Tree', price: 90, place: 'winter', level: 2, w: 17, h: 26, glow: [0, -12, 16, 0.3], draw: (d) => {
    pine(d, 8, 22, 20, true); d.r(7, 22, 3, 3, WOOD_D); d.p(8, 1, GOLD); d.r(7, 2, 3, 1, GOLD); d.p(8, 3, GOLD);
  } },
  candy_post: { name: 'Candy Cane Post', price: 30, place: 'winter', w: 9, h: 22, draw: (d) => {
    for (let y = 5; y < 21; y++) d.r(3, y, 2, 1, (y >> 1) % 2 ? RED : CREAM);
    d.r(3, 3, 2, 2, CREAM); d.r(5, 2, 2, 1, RED); d.r(7, 3, 1, 2, CREAM); d.r(7, 5, 1, 1, RED); d.r(2, 20, 5, 1, SNOW_D);
  } },
  snow_slide: { name: 'Snow Slide', price: 160, place: 'winter', level: 3, w: 37, h: 21, draw: (d) => {
    for (let x = 0; x < 30; x++) { const top = 3 + Math.round(x * 0.55); d.r(x + 3, top, 1, 20 - top, x % 7 === 3 ? SNOW_D : SNOW); d.p(x + 3, top, '#ffffff'); }
    d.r(3, 3, 5, 17, SNOW); d.r(2, 2, 7, 2, ICE); for (let y = 5; y < 19; y += 3) d.r(1, y, 2, 1, WOOD_L);
    d.r(1, 4, 1, 16, WOOD); d.r(33, 19, 3, 1, ICE);
  } },
  paddock_lamp: { name: 'Lantern Post', price: 60, place: 'winter', w: 11, h: 27, glow: [0, -21, 16, 0.4], draw: (d) => {
    d.r(5, 9, 1, 17, '#4a3a4f'); d.r(3, 25, 5, 1, '#4a3a4f'); d.r(3, 3, 5, 6, '#ffe08a'); d.r(4, 4, 3, 4, '#fff6c9'); d.r(2, 2, 7, 1, '#4a3a4f'); d.r(4, 1, 3, 1, '#4a3a4f');
    d.r(2, 9, 7, 2, GREEN); d.p(3, 10, RED); d.p(7, 10, RED); d.p(5, 11, RED); // a wreath
  } },

  // ---------- gifts (wrapped for each other under the Holiday Tree) ----------
  gingerhouse: { name: 'Gingerbread House', price: 120, place: 'cottage', gift: true, w: 21, h: 19, draw: (d) => {
    d.r(3, 9, 15, 9, GINGER); for (let k = 0; k < 8; k++) d.r(2 + k, 9 - k, 17 - 2 * k, 1, k % 2 ? CREAM : GINGER_D);
    d.r(8, 12, 4, 6, GINGER_D); d.p(11, 15, GOLD); d.r(4, 11, 3, 3, '#ffe08a'); d.r(14, 11, 3, 3, '#ffe08a');
    for (const x of [4, 7, 10, 13, 16]) d.p(x, 17, [RED, GREEN, PINK, GOLD, RED][x % 5]); d.r(2, 18, 17, 1, CREAM);
  } },
  deer_plush: { name: 'Reindeer Plush', price: 60, place: 'cottage', gift: true, w: 15, h: 17, draw: (d) => {
    d.p(3, 1, WOOD_D); d.p(4, 2, WOOD_D); d.p(2, 2, WOOD_D); d.p(11, 1, WOOD_D); d.p(10, 2, WOOD_D); d.p(12, 2, WOOD_D);
    d.e(7, 6, 4, 3, '#c98a5a'); d.p(5, 6, '#3b2d40'); d.p(9, 6, '#3b2d40'); d.e(7, 8, 1, 1, '#f6e4cc'); d.p(7, 8, PINK);
    d.e(7, 12, 5, 3, '#c98a5a'); d.e(7, 12, 2, 2, '#f6e4cc'); d.r(3, 10, 9, 1, RED); d.r(3, 15, 3, 1, '#9a6232'); d.r(9, 15, 3, 1, '#9a6232');
  } },
  stockings: { name: 'Two Stockings', price: 50, place: 'cottage', gift: true, w: 21, h: 22, draw: (d) => {
    d.r(2, 1, 17, 2, WOOD); d.r(3, 3, 1, 18, WOOD_D); d.r(17, 3, 1, 18, WOOD_D); d.r(2, 20, 17, 1, WOOD_D);
    const sock = (x, c, c2) => { d.r(x, 4, 4, 2, CREAM); d.r(x, 6, 4, 6, c); d.r(x - 2, 11, 6, 3, c); d.p(x + 1, 8, c2); d.p(x + 2, 10, c2); d.p(x - 1, 12, c2); };
    sock(8, RED, CREAM); sock(14, GREEN, CREAM); d.p(9, 3, GOLD); d.p(15, 3, GOLD);
  } },
  candles: { name: 'Candle Trio', price: 40, place: 'cottage', gift: true, w: 15, h: 13, glow: [0, -9, 12, 0.4], draw: (d) => {
    for (const [x, h] of [[3, 7], [7, 9], [11, 6]]) { d.r(x - 1, 12 - h, 3, h, CREAM); d.p(x, 11 - h, GOLD); d.p(x, 10 - h, '#fff6c9'); }
    d.r(1, 11, 13, 1, GREEN); d.p(2, 10, RED); d.p(12, 10, RED); d.p(6, 11, RED);
  } },
  light_deer: { name: 'Light-up Reindeer', price: 150, place: 'valley', gift: true, w: 21, h: 24, glow: [0, -12, 20, 0.35], draw: (d) => {
    const L = '#fff6c9', L2 = '#ffe08a';
    for (const [x, y] of [[5, 1], [4, 2], [6, 2], [5, 3], [14, 1], [15, 2], [13, 2], [14, 3]]) d.p(x, y, L2);
    d.e(6, 6, 3, 2, L); d.p(5, 6, '#4a3a4f'); d.p(3, 7, PINK); d.r(7, 7, 2, 4, L);
    d.r(7, 10, 10, 5, L); d.r(8, 11, 8, 1, L2); d.r(8, 15, 1, 7, L); d.r(10, 15, 1, 7, L); d.r(14, 15, 1, 7, L); d.r(16, 15, 1, 7, L); d.p(17, 10, L2); d.p(18, 9, L2);
  } },
  present_pile: { name: 'Present Pile', price: 80, place: 'valley', gift: true, w: 25, h: 16, draw: (d) => {
    const box = (x, y, w, h, c, r) => { d.r(x, y, w, h, c); d.r(x + Math.floor(w / 2) - 1, y, 2, h, r); d.r(x, y + Math.floor(h / 2), w, 1, r); d.p(x + Math.floor(w / 2) - 2, y - 1, r); d.p(x + Math.floor(w / 2) + 1, y - 1, r); };
    box(2, 8, 9, 7, RED, GOLD); box(12, 6, 10, 9, GREEN, RED); box(7, 2, 7, 6, '#8fd0f0', CREAM); box(19, 11, 5, 4, PINK, CREAM);
  } },
  snowglobe: { name: 'Snow Globe', price: 0, place: 'cottage', reward: true, w: 17, h: 19, glow: [0, -9, 12, 0.3], draw: (d) => {
    d.e(8, 8, 7, 7, '#cfeefe'); d.e(8, 11, 6, 3, '#ffffff'); pine(d, 8, 12, 8, true); d.e(5, 5, 1, 1, '#ffffff');
    for (const [x, y] of [[4, 8], [11, 4], [12, 9], [6, 3]]) d.p(x, y, '#ffffff');
    d.r(2, 15, 13, 3, WOOD); d.r(2, 15, 13, 1, WOOD_L); d.r(5, 16, 7, 1, GOLD);
  } },
};
