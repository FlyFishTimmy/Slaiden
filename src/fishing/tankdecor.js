// Things for the fish tanks: buy them in the Shop (each tank has its own tab)
// and place them on the sand with Decorate, like any other decor. The tanks
// start bare. Fish swim in front of everything placed here.
//
// Each item: { name, price, place (a tank), level?, w, h, draw(d), bubbles?: [dx, dy], walker?, twinkle?: [dx, dy] }
// draw() works like roomdecor.js (d.r, d.e, d.p; 1px margin for the outline).

import { bubbleTexture, sparkleTexture } from '../art/sprites.js';

/** The tanks you can decorate: which scene each is in and which water it holds. */
export const TANK_PLACES = {
  tank_pond: { name: 'Pond tank', home: 'pethouse', water: 'pond' },
  tank_river: { name: 'River tank', home: 'aquahouse', water: 'river' },
  tank_sea: { name: 'Sea tank', home: 'aquahouse', water: 'sea' },
  tank_ice: { name: 'Ice tank', home: 'icehouse', water: 'ice' },
};
export const isTank = (place) => !!TANK_PLACES[place];
export const tankHomes = () => new Set(Object.values(TANK_PLACES).map((t) => t.home));

const GREEN = '#57a254', GREEN_D = '#3f7f47', GREEN_L = '#9fe07a', STONE = '#8f897f', STONE_L = '#b5afa3', STONE_D = '#6f6a62';
const WOOD = '#a86a3e', WOOD_D = '#6b4430', WOOD_L = '#c98a50', GOLD = '#ffd27f', GOLD_D = '#e0a83a', PINK = '#ff9fb2', PINK_D = '#c0607e';
const CREAM = '#fff6ea', MOSS = '#7cc461';

/** A wavy stalk from the bottom up. */
const stalk = (d, x, h, c, c2, sway = 1.2, base) => {
  const by = base ?? d.h - 2;
  for (let k = 0; k < h; k++) { const xx = x + Math.round(Math.sin(k / 3) * sway); d.p(xx, by - k, k % 4 === 0 ? c2 : c); if (k % 5 === 2 && k < h - 2) d.p(xx + (k % 10 === 2 ? 1 : -1), by - k, c2); }
};
/** A branching coral, fanned out from (cx, bottom). */
const coral = (d, cx, c1, c2, n, len) => {
  for (let k = 0; k < n; k++) {
    const ang = -Math.PI / 2 + (k - (n - 1) / 2) * 0.38;
    for (let s = 0; s < len + (k % 3) * 2; s++) d.p(cx + Math.cos(ang) * s * 0.7 + Math.sin(s / 2) * 0.5, d.h - 2 + Math.sin(ang) * s, s % 4 === 0 ? c2 : c1);
  }
};

export const TANK_DECOR = {
  // ---------- the Ice tank (Glacier Aquarium, Frostfall) ----------
  ice_crystal: { name: 'Ice Crystal', price: 15, place: 'tank_ice', w: 11, h: 18, draw: (d) => {
    d.r(4, 3, 3, 14, '#bfe6fb'); d.r(5, 1, 1, 2, '#e8f7ff'); d.r(1, 8, 3, 9, '#9fd8ff'); d.r(7, 6, 3, 11, '#9fd8ff'); d.p(2, 7, '#e8f7ff'); d.p(8, 5, '#e8f7ff'); d.r(5, 4, 1, 10, '#ffffff');
  } },
  ice_mound: { name: 'Snow Mound', price: 10, place: 'tank_ice', w: 19, h: 8, draw: (d) => {
    d.e(9, 5, 8, 3, '#e8f2ff'); d.e(7, 4, 5, 2, '#ffffff'); d.p(12, 5, '#cfe0f5'); d.p(4, 6, '#cfe0f5');
  } },
  ice_igloo: { name: 'Tiny Igloo', price: 60, place: 'tank_ice', w: 21, h: 13, bubbles: [3, -10], draw: (d) => {
    d.e(10, 9, 9, 7, '#f4f8ff'); for (const y of [5, 8, 11]) d.r(2, y, 17, 1, '#cfdcef'); for (const [x, y] of [[6, 3], [13, 4], [4, 7], [10, 6], [15, 9], [7, 10]]) d.p(x, y, '#cfdcef');
    d.e(10, 11, 3, 3, '#3a4a6a'); d.r(2, 12, 17, 1, '#f4f8ff');
  } },
  ice_candy: { name: 'Candy Cane Coral', price: 40, place: 'tank_ice', level: 2, w: 13, h: 22, draw: (d) => {
    for (let y = 6; y < 21; y++) d.p(4, y, y % 3 === 0 ? '#e0453f' : '#fff6ea');
    for (let y = 9; y < 21; y++) d.p(9, y, y % 3 === 1 ? '#e0453f' : '#fff6ea');
    d.p(5, 4, '#e0453f'); d.p(6, 3, '#fff6ea'); d.p(7, 4, '#e0453f'); d.p(7, 5, '#fff6ea');
    d.p(10, 7, '#fff6ea'); d.p(11, 8, '#e0453f');
  } },
  ice_sled: { name: 'Sunken Sled', price: 50, place: 'tank_ice', level: 2, w: 23, h: 10, draw: (d) => {
    d.r(3, 3, 16, 3, '#c25e48'); d.r(3, 3, 16, 1, '#e07a5f'); d.r(5, 6, 1, 2, '#8a5a3c'); d.r(16, 6, 1, 2, '#8a5a3c');
    d.r(2, 8, 18, 1, '#ffd27f'); d.p(20, 7, '#ffd27f'); d.p(21, 6, '#ffd27f'); d.r(6, 1, 3, 2, '#57a254'); d.p(7, 0, '#e0453f');
  } },
  ice_lights: { name: 'Glow Lantern', price: 90, place: 'tank_ice', level: 3, w: 11, h: 20, twinkle: [0, -13], draw: (d) => {
    d.r(5, 9, 1, 10, '#6b5a70'); d.r(2, 18, 7, 1, '#6b5a70'); d.r(3, 3, 5, 6, '#ffe08a'); d.r(4, 4, 3, 4, '#fff6c9'); d.r(2, 2, 7, 1, '#4a3a4f'); d.r(4, 1, 3, 1, '#4a3a4f');
  } },

  // ---------- the Pond tank (Pet House) ----------
  pond_weed: { name: 'Swaying Weed', price: 10, place: 'tank_pond', w: 7, h: 26, draw: (d) => { stalk(d, 3, 24, GREEN_D, MOSS); } },
  pond_grass: { name: 'Eelgrass Tuft', price: 12, place: 'tank_pond', w: 11, h: 16, draw: (d) => {
    for (const [x, h, c] of [[2, 10, GREEN_D], [4, 14, GREEN], [6, 12, GREEN_D], [8, 9, GREEN]]) stalk(d, x, h, c, GREEN_L, 0.8);
  } },
  pond_stone: { name: 'Mossy Stone', price: 10, place: 'tank_pond', w: 13, h: 8, draw: (d) => {
    d.e(6, 4, 5, 3, STONE); d.e(5, 3, 3, 1, STONE_L); d.r(3, 1, 4, 1, MOSS); d.p(8, 2, MOSS);
  } },
  pond_log: { name: 'Hollow Log', price: 35, place: 'tank_pond', w: 24, h: 10, draw: (d) => {
    d.r(2, 2, 18, 7, WOOD); d.r(2, 2, 18, 1, WOOD_L); d.r(4, 5, 14, 1, WOOD_D); d.e(19, 5, 3, 3, WOOD_L); d.e(19, 5, 2, 2, '#3a2a30');
    d.r(5, 1, 6, 1, MOSS); d.p(13, 1, MOSS);
  } },
  pond_chest: { name: 'Treasure Chest', price: 70, place: 'tank_pond', w: 15, h: 13, bubbles: [0, -12], draw: (d) => {
    d.r(1, 5, 13, 7, WOOD_D); d.r(2, 6, 11, 5, WOOD); d.r(1, 7, 13, 1, GOLD); d.r(6, 6, 3, 4, GOLD);
    d.r(1, 2, 13, 3, WOOD_D); d.r(2, 2, 11, 2, WOOD); for (const x of [3, 6, 9, 11]) d.p(x, 1, '#ffe066'); d.p(7, 0, CREAM);
  } },
  pond_lotus: { name: 'Lotus Stem', price: 30, place: 'tank_pond', w: 11, h: 32, draw: (d) => {
    stalk(d, 5, 26, GREEN_D, GREEN, 0.7); d.e(5, 4, 3, 2, PINK); d.e(5, 3, 2, 1, '#ffd6e0'); d.p(2, 5, PINK_D); d.p(8, 5, PINK_D); d.p(5, 1, '#ffe066');
    d.e(8, 18, 2, 1, GREEN); // a little leaf
  } },
  pond_castle: { name: 'Pink Castle', price: 90, place: 'tank_pond', level: 2, w: 26, h: 33, draw: (d) => {
    const cx = 13, b = 32;
    d.r(cx - 10, b - 12, 20, 12, PINK); d.r(cx - 11, b - 19, 6, 7, PINK); d.r(cx + 5, b - 19, 6, 7, PINK); d.r(cx - 3, b - 24, 6, 12, PINK);
    for (const [tx, ty, tw] of [[cx - 11, b - 20, 6], [cx + 5, b - 20, 6], [cx - 3, b - 25, 6]]) for (let k = 0; k < tw; k += 2) d.p(tx + k, ty, PINK);
    d.r(cx - 10, b - 12, 20, 1, '#ffd6df'); d.r(cx - 3, b - 24, 6, 1, '#ffd6df');
    d.r(cx - 3, b - 7, 6, 7, '#4a3a4f'); d.p(cx - 9, b - 16, '#4a3a4f'); d.p(cx + 8, b - 16, '#4a3a4f'); d.r(cx - 1, b - 20, 2, 3, '#ffd98a');
    d.r(cx, b - 31, 1, 6, PINK_D); d.r(cx + 1, b - 31, 4, 3, GOLD);
  } },
  pond_frog: { name: 'Frog on a Stone', price: 45, place: 'tank_pond', level: 3, w: 14, h: 13, draw: (d) => {
    d.e(7, 10, 6, 2, STONE); d.e(6, 9, 4, 1, STONE_L);
    d.e(7, 5, 4, 3, '#7cc461'); d.e(7, 6, 2, 1, '#d8f5b8'); d.e(4, 2, 1, 1, '#7cc461'); d.e(10, 2, 1, 1, '#7cc461'); d.p(4, 2, '#2a1a20'); d.p(10, 2, '#2a1a20'); d.p(5, 5, '#ff9fb2'); d.p(9, 5, '#ff9fb2');
  } },

  // ---------- the River tank ----------
  river_pebbles: { name: 'Pebble Pile', price: 8, place: 'tank_river', w: 13, h: 6, draw: (d) => {
    for (const [x, y, c] of [[3, 3, STONE], [6, 3, '#c2b49a'], [9, 3, STONE_L], [5, 2, '#a3907c'], [8, 2, STONE_D]]) d.e(x, y, 1, 1, c);
  } },
  river_stone: { name: 'River Stone', price: 10, place: 'tank_river', w: 17, h: 11, draw: (d) => {
    d.e(8, 6, 7, 4, STONE_D); d.e(7, 5, 6, 3, STONE); d.e(6, 3, 3, 1, STONE_L);
  } },
  river_reeds: { name: 'River Reeds', price: 14, place: 'tank_river', w: 11, h: 26, draw: (d) => {
    for (const [x, h] of [[2, 16], [5, 23], [8, 19]]) { stalk(d, x, h, GREEN_D, GREEN, 0.4); d.r(x, d.h - 1 - h, 1, 3, '#8a5a3c'); }
  } },
  river_bubbler: { name: 'Bubble Stone', price: 40, place: 'tank_river', w: 11, h: 8, bubbles: [0, -6], draw: (d) => {
    d.e(5, 4, 4, 2, STONE_D); d.e(5, 3, 3, 1, STONE); d.p(5, 2, '#2f3a4a'); d.p(4, 2, '#2f3a4a');
  } },
  river_driftwood: { name: 'Driftwood', price: 30, place: 'tank_river', w: 25, h: 11, draw: (d) => {
    for (let x = 2; x < 22; x++) { const y = 6 - Math.round(Math.sin(x / 6) * 2); d.r(x, y, 1, 3, x % 5 ? '#b89878' : '#9a7a5a'); d.p(x, y, '#d8c0a0'); }
    for (let k = 0; k < 4; k++) d.p(8 - k, 4 - k, '#b89878'); for (let k = 0; k < 3; k++) d.p(16 + k, 3 - k, '#b89878');
  } },
  river_bridge: { name: 'Little Bridge', price: 60, place: 'tank_river', level: 2, w: 27, h: 12, draw: (d) => {
    for (let x = 1; x < 26; x++) { const top = 2 + Math.round(Math.abs(x - 13) / 4); d.r(x, top, 1, 10 - top, x % 4 ? STONE : STONE_D); d.p(x, top, STONE_L); }
    d.e(13, 11, 6, 4, '#00000000'); // the arch underneath
  } },
  river_wheel: { name: 'Tiny Waterwheel', price: 120, place: 'tank_river', level: 3, w: 21, h: 24, draw: (d) => {
    d.r(2, 10, 2, 13, WOOD_D); d.r(17, 10, 2, 13, WOOD_D);
    d.e(10, 11, 8, 8, WOOD); d.e(10, 11, 6, 6, '#00000000');
    for (let a = 0; a < 8; a++) { const ang = (a / 8) * Math.PI * 2; for (let s = 0; s < 7; s++) d.p(10 + Math.cos(ang) * s, 11 + Math.sin(ang) * s, WOOD_L); }
    d.e(10, 11, 1, 1, GOLD);
  } },

  // ---------- the Sea tank ----------
  sea_star: { name: 'Starfish', price: 12, place: 'tank_sea', w: 9, h: 7, draw: (d) => {
    for (const [x, y] of [[4, 1], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [7, 2], [3, 3], [4, 3], [5, 3], [2, 4], [6, 4], [1, 5], [7, 5]]) d.p(x, y, '#ff9f68');
    d.p(4, 2, '#ffd0a8');
  } },
  sea_shell: { name: 'Scallop Shell', price: 15, place: 'tank_sea', w: 11, h: 8, draw: (d) => {
    d.e(5, 4, 4, 3, '#ffd6e0'); for (const x of [3, 5, 7]) d.r(x, 2, 1, 4, '#f0a6b6'); d.r(4, 6, 3, 1, '#f0a6b6');
  } },
  sea_kelp: { name: 'Kelp', price: 14, place: 'tank_sea', w: 9, h: 34, draw: (d) => {
    stalk(d, 4, 32, '#6b8a3a', '#a8c45a', 1.6); for (let y = 8; y < 30; y += 6) d.e(4 + (y % 12 ? 2 : -2), y, 1, 2, '#8aaa4a');
  } },
  sea_coral_pink: { name: 'Pink Coral', price: 20, place: 'tank_sea', w: 15, h: 17, draw: (d) => coral(d, 7, '#ff8fa3', '#ffd6f0', 5, 11) },
  sea_coral_sun: { name: 'Sun Coral', price: 22, place: 'tank_sea', w: 13, h: 15, draw: (d) => coral(d, 6, '#ff9f5a', '#ffd27f', 4, 10) },
  sea_coral_fan: { name: 'Lilac Fan Coral', price: 25, place: 'tank_sea', level: 2, w: 17, h: 18, draw: (d) => {
    d.e(8, 8, 7, 7, '#c98bd6'); for (let a = 0; a < 7; a++) { const ang = Math.PI + (a / 6) * Math.PI; for (let s = 0; s < 7; s++) d.p(8 + Math.cos(ang) * s, 15 + Math.sin(ang) * s * 1.1, '#f0d0ff'); }
    d.e(8, 16, 2, 1, '#a86ab8');
  } },
  sea_anemone: { name: 'Anemone', price: 35, place: 'tank_sea', w: 15, h: 12, draw: (d) => {
    d.e(7, 9, 5, 2, '#e0708f'); for (let k = 0; k < 7; k++) { const x = 2 + k * 1.7; for (let s = 0; s < 5 + (k % 2) * 2; s++) d.p(x + Math.sin(s / 1.5 + k) * 0.8, 8 - s, s > 3 ? '#ffd6f0' : '#ff9fb8'); }
  } },
  sea_crab: { name: 'Little Crab', price: 60, place: 'tank_sea', walker: true, w: 11, h: 7, draw: (d) => {
    d.r(3, 3, 5, 3, '#ff6f5a'); d.r(4, 2, 3, 1, '#ff8a6a'); d.p(4, 1, '#2a1010'); d.p(6, 1, '#2a1010');
    d.r(1, 2, 2, 2, '#e0553f'); d.r(8, 2, 2, 2, '#e0553f'); for (const x of [2, 4, 6, 8]) d.p(x, 6, '#e0553f');
  } },
  sea_clam: { name: 'Giant Clam', price: 80, place: 'tank_sea', level: 3, twinkle: [0, -5], w: 17, h: 12, draw: (d) => {
    d.e(8, 9, 7, 2, '#9fb0d8'); for (let x = 2; x < 15; x += 3) d.r(x, 8, 1, 3, '#7e8fc0');
    d.e(8, 4, 6, 3, '#b9c8ec'); d.r(3, 6, 11, 1, '#7e8fc0'); d.e(8, 7, 1, 1, CREAM);
  } },
  sea_diver: { name: "Diver's Helmet", price: 90, place: 'tank_sea', level: 3, bubbles: [0, -14], w: 16, h: 16, draw: (d) => {
    d.e(8, 8, 6, 6, '#e0a83a'); d.e(7, 6, 4, 3, GOLD); d.e(8, 8, 3, 3, '#3f6f9a'); d.e(7, 7, 1, 1, '#9fd8ff');
    d.r(2, 13, 12, 2, '#b07a2a'); d.p(3, 5, '#b07a2a'); d.p(13, 5, '#b07a2a'); d.p(8, 2, '#b07a2a');
  } },
  sea_ship: { name: 'Sunken Ship', price: 160, place: 'tank_sea', level: 4, w: 35, h: 24, draw: (d) => {
    for (let y = 13; y < 22; y++) { const ins = Math.max(0, y - 18) * 2; d.r(2 + ins, y, 30 - ins * 2 - (y < 16 ? 4 : 0), 1, y % 3 ? '#7a5236' : '#5e3e28'); }
    d.r(3, 12, 25, 1, '#a07048'); d.r(12, 2, 2, 11, '#5e3e28'); d.r(14, 3, 9, 6, '#d8ccb0'); d.r(14, 3, 9, 1, CREAM); d.p(20, 6, '#b8aa8a');
    for (const x of [8, 16, 23]) d.e(x, 16, 1, 1, '#2a3a5a');
    d.r(26, 9, 1, 4, '#5e3e28'); d.r(27, 9, 2, 1, '#5e3e28'); // a broken mast
    d.r(4, 20, 3, 2, MOSS); d.p(30, 18, MOSS);
  } },
};

/**
 * Bubbles rising from chests and helmets, a crab that scuttles about, and a
 * pearl that twinkles. Call every frame with the scene's tanks:
 * { [tankPlace]: { rect: {x, y, w, h}, depth } }.
 */
export function tankFx(scene, tanks, time) {
  for (const [, p] of scene.placedImgs || []) {
    const D = TANK_DECOR[p.item];
    if (!D) continue;
    const T = tanks[D.place]?.rect, depth = tanks[D.place]?.depth;
    if (!T) continue;
    if (D.bubbles && time > (p.nextFx || 0)) {
      p.nextFx = time + 900 + Math.random() * 1400;
      const bx = p.x + D.bubbles[0], by = p.y + D.bubbles[1];
      for (let k = 0; k < (Math.random() < 0.4 ? 3 : 1); k++) {
        const b = scene.add.image(bx + (Math.random() - 0.5) * 2, by, bubbleTexture(scene)).setDepth(depth + 0.4).setAlpha(0.85);
        scene.tweens.add({ targets: b, delay: k * 160, y: T.y + 2, x: b.x + (Math.random() - 0.5) * 5, duration: 2600 + Math.random() * 1200, ease: 'Sine.easeIn', onComplete: () => b.destroy() });
      }
    }
    if (D.twinkle && time > (p.nextFx || 0)) {
      p.nextFx = time + 1600 + Math.random() * 2000;
      const s = scene.add.image(p.x + D.twinkle[0], p.y + D.twinkle[1], sparkleTexture(scene)).setDepth(depth + 0.4).setScale(0.5);
      scene.tweens.add({ targets: s, alpha: 0, scale: 0.15, duration: 800, onComplete: () => s.destroy() });
    }
    if (D.walker) {
      // scuttle one way, stop, scuttle back, staying on the sand and in the tank
      const k = ((time / 1000 + (p.x % 7)) % 12) / 12, s = k < 0.4 ? k / 0.4 : k < 0.5 ? 1 : k < 0.9 ? 1 - (k - 0.5) / 0.4 : 0;
      const lo = Math.max(T.x + D.w / 2, p.x - 14), hi = Math.min(T.x + T.w - D.w / 2, p.x + 14);
      const x = Math.round(lo + (hi - lo) * s), moving = (k < 0.4 || (k > 0.5 && k < 0.9));
      p.img.setPosition(x - Math.floor(D.w / 2), p.y - D.h - (moving && Math.floor(time / 120) % 2 ? 1 : 0));
    }
  }
}
