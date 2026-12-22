// Pets at home play with the things you've placed: nap on cushions and beds,
// eat at the bowls, climb cat trees, bounce on the trampoline, bathe in the
// bubble tub, get fluffed under the dryer, and so on. Every few seconds the
// pets in a place make a plan together (who does what), worked out from the
// shared clock and the save, so you both see the same thing.
//
// The scene's homeMover calls homePlay(scene, c, i, dt) for each pet at home.

import { placedOf, itemArt } from '../home/furniture.js';
import { ownedPets, resolveBuddies } from './buddies.js';
import { petHomes } from './homes.js';
import { sparkleTexture } from '../art/sprites.js';

const SLOT = 13000;      // a new plan this often
const PLAY_CHANCE = 0.65; // how often a pet picks something to play with (when there is something)
const SPEED = 22;

// What each thing is for. act: the animation (ACTS below). z: 'on' (on top of
// it), 'in' (behind its front, peeking out) or 'front' (on the floor before it).
// lift: how high its top is (px above the anchor). n: how many pets fit.
// spread: pets on it spread over this fraction of its width.
export const PLAY = {
  // Pet House
  rug_mint: { act: 'roll', z: 'front', n: 3, spread: 0.6, dy: -10 },
  rug_runner: { act: 'roll', z: 'front', n: 3, spread: 0.8, dy: -6 },
  cushion_lilac: { act: 'sleep', z: 'on', lift: 3 },
  cushion_mint: { act: 'sleep', z: 'on', lift: 3 },
  food_bowl: { act: 'eat', z: 'front', dy: 3 },
  water_bowl: { act: 'drink', z: 'front', dy: 3 },
  toy_ball: { act: 'play', z: 'front', dx: -6, dy: 2 },
  hay_basket: { act: 'eat', z: 'in', lift: 4, n: 2, spread: 0.5 },
  pet_plant: { act: 'sniff', z: 'front', dx: -9, dy: 2 },
  palm: { act: 'sniff', z: 'front', dx: 9, dy: 2 },
  hall_bench: { act: 'rest', z: 'on', lift: 6, n: 2, spread: 0.6 },
  pet_lamp: { act: 'bask', z: 'front', dx: -9, dy: 2 },
  food_counter: { act: 'eat', z: 'front', n: 2, spread: 0.6, dy: 3 },
  cat_tree: { act: 'climb', z: 'on', lift: 27, dx: 2 },
  tent: { act: 'peek', z: 'in', lift: 1 },
  fountain: { act: 'splash', z: 'front', dx: -9, dy: 2 },
  scratch_post: { act: 'scratch', z: 'front', dx: -7, dy: 1 },
  wheel: { act: 'run', z: 'on', lift: 3 },
  dog_house: { act: 'peek', z: 'in', lift: 1 },
  pet_tunnel: { act: 'tunnel', z: 'in', lift: 0 },
  bird_perch: { act: 'perch', z: 'on', lift: 17, dx: 3 },
  ball_pit: { act: 'pit', z: 'in', lift: 2, n: 2, spread: 0.4 },
  // Playroom
  slide: { act: 'slide', z: 'on' },
  cat_tower: { act: 'climb', z: 'on', lift: 30, dx: 0 },
  toy_basket: { act: 'play', z: 'front', dx: -10, dy: 2 },
  trampoline: { act: 'bounce', z: 'on', lift: 3 },
  play_mat: { act: 'hop', z: 'front', n: 2, spread: 0.7, dy: -4 },
  rocking_horse: { act: 'rock', z: 'on', lift: 9, dx: -1 },
  // Pet Spa
  bubble_tub: { act: 'bathe', z: 'in', lift: 11, n: 2, spread: 0.35 },
  groom_table: { act: 'groom', z: 'on', lift: 10, dx: -4 },
  dryer: { act: 'dry', z: 'front', dy: 1 },
  towel_shelf: { act: 'snuggle', z: 'front', dy: 2 },
  spa_lamp: { act: 'bask', z: 'front', dx: -8, dy: 2 },
  spa_rug: { act: 'rest', z: 'front', n: 2, spread: 0.5, dy: -4 },
  // Nap Room
  cloud_bed: { act: 'sleep', z: 'on', lift: 5, n: 2, spread: 0.45 },
  pillow_pile: { act: 'sleep', z: 'on', lift: 5, n: 2, spread: 0.4 },
  moon_lamp: { act: 'bask', z: 'front', dx: -8, dy: 2 },
  hammock: { act: 'swing', z: 'on', lift: 7 },
  star_mobile: { act: 'watch', z: 'front', dy: 2 },
  night_rug: { act: 'sleep', z: 'front', n: 3, spread: 0.6, dy: -5 },
  // Snowy Paddock (Frostfall)
  snow_pile: { act: 'roll', z: 'front', n: 3, spread: 0.6, dy: 2 },
  pet_igloo: { act: 'peek', z: 'in', lift: 1 },
  sled: { act: 'rest', z: 'on', lift: 6, n: 2, spread: 0.5 },
  warm_bowl: { act: 'drink', z: 'front', dy: 3 },
  peek_present: { act: 'peek', z: 'in', lift: 4 },
  mini_tree: { act: 'sniff', z: 'front', dx: -9, dy: 2 },
  candy_post: { act: 'scratch', z: 'front', dx: -6, dy: 1 },
  snow_slide: { act: 'slide', z: 'on' },
  paddock_lamp: { act: 'bask', z: 'front', dx: -8, dy: 2 },
};

function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  // mix the bits well, so similar names and slots still land far apart
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

// ---------- the plan: who plays with what, this slot ----------
const plans = new Map(); // `${place}|${slot}` -> Map petId -> { item, k } | null

function planFor(scene, slot) {
  const place = scene.homePlace, store = scene.session.store;
  const homes = petHomes(store), walking = resolveBuddies(scene.session);
  const pets = ownedPets(store).filter((p) => homes.get(p.id) === place && !walking.has(p.id));
  const items = placedOf(store, place).filter((p) => PLAY[p.item]).sort((a, b) => (a.id < b.id ? -1 : 1));
  // the same pets and things in the same slot make the same plan (and a change makes a new one)
  const key = `${place}|${slot}|${pets.map((p) => p.id).join(',')}|${items.map((p) => `${p.id}@${p.x},${p.y}`).join(',')}`;
  if (plans.has(key)) return plans.get(key);
  const used = new Map(), plan = new Map();
  for (const pet of pets) {
    const r = hash(`${slot}|${pet.id}`);
    let pick = null;
    if (items.length && r < PLAY_CHANCE) {
      const start = Math.floor(hash(`${pet.id}|${slot}|i`) * items.length);
      for (let k = 0; k < items.length; k++) {
        const it = items[(start + k) % items.length], cap = PLAY[it.item].n || 1, u = used.get(it.id) || 0;
        if (u < cap) { used.set(it.id, u + 1); pick = { item: it, k: u, of: cap }; break; }
      }
    }
    plan.set(pet.id, pick);
  }
  if (plans.size > 40) plans.clear();
  plans.set(key, plan);
  return plan;
}

/** Where a pet goes to play with an item: its floor spot, and where it plays. */
function placeAt(pick) {
  const { item: p, k, of } = pick, P = PLAY[p.item], a = itemArt(p.item);
  const spreadPx = of > 1 ? (k / (of - 1) - 0.5) * a.w * (P.spread || 0.5) : 0;
  const x = p.x + (P.dx || 0) + spreadPx, y = p.y + (P.dy || 0);
  const floor = { x, y: P.z === 'front' ? y : p.y + 3 };
  return { floor, play: { x, y: P.z === 'front' ? y : p.y - (P.lift || 0) }, depth: P.z === 'on' ? p.y + 0.5 : P.z === 'in' ? p.y - 0.5 : null, art: a };
}

// ---------- moving and playing ----------
/**
 * Moves one pet at home. scene.homeSpots(): free spots to wander to;
 * scene.homeRoute(from, to): waypoints (the Pet House's arch).
 */
export function homePlay(scene, c, i, dt) {
  const now = Date.now(), slot = Math.floor(now / SLOT), pet = c.home, s = c.sprite;
  const id = c.petId;
  if (!pet.pos) pet.pos = { x: s.x, y: s.y };
  if (slot !== pet.slot) {
    pet.slot = slot;
    const pick = id ? planFor(scene, slot).get(id) : null;
    pet.pick = pick;
    pet.acting = false;
    pet.at = null;
    c.depth = null;
    s.setAngle(0).setAlpha(1);
    let to;
    if (pick) { pet.at = placeAt(pick); to = pet.at.floor; }
    else {
      const spots = scene.homeSpots();
      const r = hash(`${slot}|${id}|spot`);
      to = spots[Math.floor(r * spots.length)];
    }
    pet.path = scene.homeRoute ? scene.homeRoute(pet.pos, to) : [{ ...to }];
    pet.target = pet.path.shift();
    // set off a moment after the others, so they don't all move at once
    pet.leaveAt = now + (i % 5) * 300;
  }
  const t = scene.time.now;
  if (!pet.acting) {
    if (now >= pet.leaveAt) {
      let tx = pet.target.x - pet.pos.x, ty = pet.target.y - pet.pos.y, d = Math.hypot(tx, ty);
      if (d <= 0.5 && pet.path.length) { pet.target = pet.path.shift(); tx = pet.target.x - pet.pos.x; ty = pet.target.y - pet.pos.y; d = Math.hypot(tx, ty); }
      if (d > 0.5) {
        const step = Math.min(d, SPEED * dt);
        pet.pos.x += (tx / d) * step; pet.pos.y += (ty / d) * step;
        if (Math.abs(tx) > 0.5) s.setFlipX(tx < 0);
        s.setPosition(pet.pos.x, pet.pos.y).setScale(1, 1 + Math.sin(t / 90) * 0.06);
        c.shadow.setVisible(true);
        return;
      }
      if (pet.at && !pet.path.length) { pet.acting = true; pet.since = now; }
    }
    s.setPosition(pet.pos.x, pet.pos.y).setScale(1, 1 + Math.sin(t / 400) * 0.04);
    c.shadow.setVisible(true);
    if (!pet.acting) return;
  }
  // playing
  const P = PLAY[pet.pick.item.item], at = pet.at, el = now - pet.since, left = (slot + 1) * SLOT - now;
  const o = ACTS[P.act]({ el, left, t, at, P, pet, c, scene, item: pet.pick.item }) || {};
  const base = at.play;
  // up onto it (and back down at the end), for things you sit on
  const up = P.z === 'on' || P.z === 'in' ? Math.min(1, el / 350) * Math.min(1, left / 350) : 1;
  const u = o.up ?? up; // how far up onto it (climbing sets its own)
  const x = base.x + (o.x || 0), y = at.floor.y + (base.y - at.floor.y) * u + (o.y || 0);
  s.setPosition(x, y).setAngle(o.angle || 0).setScale(o.sx || 1, o.sy || 1).setAlpha(o.alpha ?? 1);
  if (o.flip !== undefined) s.setFlipX(o.flip);
  c.depth = at.depth !== null && up > 0.5 ? at.depth + (o.dz || 0) : null;
  c.shadow.setVisible(P.z === 'front' && !o.air);
  pet.pos.x = base.x; pet.pos.y = at.floor.y; // where it walks off from next time
}

// ---------- little effects ----------
const FX_ROWS = {
  z: [['###', '..#', '.#.', '#..', '###'], '#c9b8ff'],
  heart: [['#.#', '###', '.#.'], '#ff7a9a'],
  crumb: [['#'], '#d9a066'],
  drop: [['.#.', '###', '.#.'], '#8fd0f0'],
  bubble: [['.#.', '#.#', '.#.'], '#f6fbff'],
  chip: [['##'], '#b8743c'],
  note: [['.##', '.#.', '##.'], '#ffd27f'],
  puff: [['.#.', '###'], '#ffffff'],
  dot: [['##', '##'], '#ffffff'],
};
function fx(scene, kind, x, y, opts = {}) {
  let key = kind === 'sparkle' ? sparkleTexture(scene) : `fx_${kind}`;
  if (kind !== 'sparkle' && !scene.textures.exists(key)) {
    const [rows, col] = FX_ROWS[kind], cv = document.createElement('canvas');
    cv.width = rows[0].length; cv.height = rows.length;
    const g = cv.getContext('2d'); g.fillStyle = col;
    rows.forEach((r, yy) => [...r].forEach((ch, xx) => { if (ch === '#') g.fillRect(xx, yy, 1, 1); }));
    scene.textures.addCanvas(key, cv);
  }
  const im = scene.add.image(x, y, key).setDepth(9200).setScale(opts.scale || (kind === 'sparkle' ? 0.5 : 1));
  if (opts.tint) im.setTint(opts.tint);
  scene.tweens.add({ targets: im, x: x + (opts.vx ?? (Math.random() - 0.5) * 6), y: y + (opts.vy ?? -8), alpha: 0, duration: opts.ms || 900, ease: 'Sine.easeOut', onComplete: () => im.destroy() });
}
/** Fires `kind` every `every` ms (per pet), from the pet's head. */
function every(ctx, ms, kind, opts = {}) {
  const { pet, c, scene, t } = ctx;
  pet.fxAt ||= {};
  if (t < (pet.fxAt[kind] || 0)) return;
  pet.fxAt[kind] = t + ms * (0.7 + Math.random() * 0.6);
  const s = c.sprite;
  fx(scene, kind, s.x + (opts.dx ?? (Math.random() - 0.5) * 6), s.y - (opts.up ?? s.height * 0.8), opts);
}
const COLORS = [0xff7a9a, 0x8fd0f0, 0xffe27a, 0x9fe07a, 0xc9b8ff];

// ---------- the animations ----------
// Each gets ctx { el (ms playing), left (ms until the next plan), t, at, P, pet, c, scene, item }
// and returns offsets { x, y, angle, sx, sy, alpha, flip, dz, air }.
const ACTS = {
  sleep(ctx) { every(ctx, 1500, 'z', { dx: 4, vx: 4, ms: 1400 }); return { sy: 0.86 + Math.sin(ctx.t / 600) * 0.04, sx: 1.06 }; },
  rest(ctx) { every(ctx, 3200, 'heart', { ms: 1100 }); return { sy: 0.95 + Math.sin(ctx.t / 500) * 0.03 }; },
  eat(ctx) { every(ctx, 420, 'crumb', { up: 1, vy: 2, ms: 500 }); const b = ctx.t % 520 < 260; return { y: b ? 1 : 0, sy: b ? 0.92 : 1, angle: b ? 6 : 0 }; },
  drink(ctx) { every(ctx, 500, 'drop', { up: 1, vy: -3, ms: 500, scale: 0.7 }); const b = ctx.t % 640 < 320; return { y: b ? 1 : 0, sy: b ? 0.93 : 1 }; },
  roll(ctx) { every(ctx, 2600, 'heart'); const r = Math.sin(ctx.t / 170); return { angle: r * 28, y: -Math.abs(r) * 1.5, sy: 0.92 }; },
  play(ctx) { const k = ctx.t / 260; every(ctx, 1800, 'sparkle'); return { x: Math.sin(k / 2) * 4, y: -Math.abs(Math.sin(k)) * 4, flip: Math.cos(k / 2) < 0, air: true }; },
  hop(ctx) { const k = ctx.t / 220; return { x: Math.round(Math.sin(k / 3) * 3) * 2, y: -Math.abs(Math.sin(k)) * 5, air: true }; },
  sniff(ctx) { every(ctx, 2400, 'heart'); const lean = Math.sin(ctx.t / 400) > 0.3; return { angle: lean ? (ctx.P.dx > 0 ? -10 : 10) : 0, flip: (ctx.P.dx || 0) < 0 ? false : true }; },
  bask(ctx) { every(ctx, 900, 'sparkle', { tint: 0xffd27f }); return { sy: 0.97 + Math.sin(ctx.t / 700) * 0.03, angle: Math.sin(ctx.t / 900) * 3 }; },
  splash(ctx) { every(ctx, 260, 'drop', { up: 10, vy: -6, scale: 0.8 }); const k = ctx.t / 200; return { y: -Math.abs(Math.sin(k)) * 3, flip: false, air: true }; },
  scratch(ctx) { every(ctx, 380, 'chip', { dx: 4, vy: 4 }); return { x: Math.sin(ctx.t / 40) * 1, angle: Math.sin(ctx.t / 60) * 6, flip: false }; },
  snuggle(ctx) { every(ctx, 1600, 'heart'); return { angle: Math.sin(ctx.t / 300) * 6, sy: 0.96 }; },
  watch(ctx) { every(ctx, 800, 'sparkle', { dx: 0, up: 22, tint: 0xfff3b0 }); return { sy: 1.04 + Math.sin(ctx.t / 600) * 0.02, angle: Math.sin(ctx.t / 1200) * 4 }; },
  dry(ctx) { every(ctx, 240, 'puff', { up: 16, vy: 4, vx: (Math.random() - 0.5) * 10 }); const f = 1.1 + Math.sin(ctx.t / 90) * 0.06; return { sx: f, sy: f }; },
  groom(ctx) { every(ctx, 500, 'sparkle'); every(ctx, 1900, 'heart'); return { sx: 1 + Math.sin(ctx.t / 120) * 0.04, angle: Math.sin(ctx.t / 350) * 5 }; },
  bathe(ctx) { every(ctx, 300, 'bubble', { up: 6, vy: -7 }); return { y: Math.sin(ctx.t / 400) * 1, angle: Math.sin(ctx.t / 600) * 5 }; },
  pit(ctx) { if (ctx.t > (ctx.pet.dotAt || 0)) { ctx.pet.dotAt = ctx.t + 350; fx(ctx.scene, 'dot', ctx.c.sprite.x + (Math.random() - 0.5) * 8, ctx.c.sprite.y - 6, { tint: COLORS[Math.floor(Math.random() * COLORS.length)], vy: -6 }); } return { y: -Math.abs(Math.sin(ctx.t / 230)) * 4 }; },
  run(ctx) { every(ctx, 300, 'puff', { up: 6, vx: -8, vy: 0, ms: 400 }); return { y: -Math.abs(Math.sin(ctx.t / 60)) * 1.5, flip: true, sx: 1.02 }; },
  perch(ctx) { every(ctx, 1400, 'note', { dx: 3, vx: 4 }); const flap = ctx.t % 1200 < 300; return { sy: flap ? 1.12 : 1, sx: flap ? 0.92 : 1 }; },
  swing(ctx) { every(ctx, 1700, 'z', { dx: 4, vx: 4, ms: 1400 }); const k = Math.sin(ctx.t / 700); return { x: k * 3, y: Math.abs(k) * -1, angle: k * 8, sy: 0.9 }; },
  rock(ctx) { const k = Math.sin(ctx.t / 380); every(ctx, 2000, 'heart'); return { angle: k * 12, x: k * 1, flip: false }; },
  bounce(ctx) {
    const ph = (ctx.t % 700) / 700, h = Math.sin(ph * Math.PI);
    if (ph < 0.05) every(ctx, 2400, 'heart', { up: 20 });
    return { y: -h * 15, sy: ph < 0.08 || ph > 0.92 ? 0.82 : 1.05, sx: ph < 0.08 || ph > 0.92 ? 1.12 : 0.97, air: true };
  },
  climb(ctx) {
    // walk up to the top, sit there, and come down at the end
    const up = Math.min(1, ctx.el / 1600) * Math.min(1, ctx.left / 1200);
    if (up >= 1) every(ctx, 2400, 'heart');
    return { up, x: up > 0 && up < 1 ? Math.sin(ctx.t / 80) : 0, sy: up >= 1 ? 0.92 + Math.sin(ctx.t / 500) * 0.04 : 1 };
  },
  slide(ctx) {
    // up the ladder on the left, then whee down to the right; again and again
    const a = ctx.at.art, w = a.w, h = a.h, cyc = 2600, ph = (ctx.el % cyc) / cyc;
    let x, y;
    if (ph < 0.45) { const k = ph / 0.45; x = -w / 2 + 6; y = -k * (h - 6); }
    else if (ph < 0.55) { x = -w / 2 + 8; y = -(h - 6); }
    else { const k = (ph - 0.55) / 0.45; x = -w / 2 + 8 + k * (w - 10); y = -(h - 6) + k * (h - 4); if (k > 0.95) every(ctx, 2000, 'sparkle'); }
    return { up: 0, x, y: y - 3, flip: ph < 0.45, angle: ph > 0.55 ? 20 : 0, air: true }; // y from the floor spot (3 below it)
  },
  peek(ctx) {
    // hides inside, then pops its head out now and then
    const cyc = 3000, ph = (ctx.el % cyc) / cyc, w = ctx.at.art.w;
    const out = ph > 0.55 && ph < 0.9;
    return { x: out ? (Math.floor(ctx.el / cyc) % 2 ? 1 : -1) * (w / 2 - 2) : 0, flip: Math.floor(ctx.el / cyc) % 2 === 0, dz: out ? 1 : 0 };
  },
  tunnel(ctx) {
    // through the tunnel and back
    const w = ctx.at.art.w, cyc = 3400, ph = (ctx.el % cyc) / cyc, k = ph < 0.5 ? ph * 2 : 2 - ph * 2;
    return { x: -w / 2 - 2 + k * (w + 4), flip: ph >= 0.5, y: 0 };
  },
};
