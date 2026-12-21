// Things to do together: sit on benches, the couch, chairs, the picnic
// blanket, the swing set or around a campfire. Sitting is shown to your
// partner (you're sent as seated), and when you're both sitting together,
// little hearts float up and after a few seconds there's a moment that fits
// the spot: marshmallows at the campfire, swinging side by side, a picnic (or
// a shooting star at night), movie night on the couch with a TV nearby, or
// just cozy time. Each kind of moment gives a few coins once a day.
//
// Seats are relative to an item's anchor (bottom centre). `drop` is how far
// the body sinks when seated (the legs are cropped off, which reads as
// sitting); `ground` seats are on the floor (depth follows the sitter).

import { placedOf } from './furniture.js';
import { ROOM_SEATS } from './roomdecor.js';
import { todayKey } from '../core/catalog.js';
import { clockLabel } from '../core/lighting.js';

export const SEATS = {
  bench: { kind: 'cozy', drop: 4, seats: [{ dx: -4, dy: -2 }, { dx: 4, dy: -2 }] },
  hall_bench: { kind: 'cozy', drop: 4, seats: [{ dx: -7, dy: -1 }, { dx: 7, dy: -1 }] },
  couch: { kind: 'cozy', drop: 5, seats: [{ dx: -11, dy: -2 }, { dx: 0, dy: -2 }, { dx: 11, dy: -2 }] },
  armchair: { kind: 'cozy', drop: 4, seats: [{ dx: 0, dy: -2 }] },
  beanbag: { kind: 'cozy', drop: 5, seats: [{ dx: 0, dy: -2 }] },
  chair_l: { kind: 'cozy', drop: 3, seats: [{ dx: 0, dy: -1, flip: false }] },
  chair_r: { kind: 'cozy', drop: 3, seats: [{ dx: 0, dy: -1, flip: true }] },
  picnic: { kind: 'picnic', drop: 5, seats: [{ dx: -5, dy: -3 }, { dx: 5, dy: -3 }] },
  swing: { kind: 'swing', drop: 4, swing: true, seats: [{ dx: -5, dy: -5 }, { dx: 4, dy: -5 }] },
  campfire: { kind: 'campfire', drop: 3, ground: true, seats: [{ dx: -13, dy: 1, flip: false }, { dx: 13, dy: 1, flip: true }] },
};
Object.assign(SEATS, ROOM_SEATS); // the extra rooms' chairs, beds and the bathtub

export const MOMENTS = {
  cozy: { glyph: '♥', text: 'Cozy time together 💕', coins: 10 },
  movie: { glyph: '🍿', text: 'Movie night on the couch! 🍿', coins: 15 },
  picnic: { glyph: '🧺', text: 'A little picnic together 🧺', coins: 15 },
  tea: { glyph: '☕', text: 'Tea for two ☕', coins: 15 },
  bath: { glyph: '🫧', text: 'A bubble bath together 🫧', coins: 15 },
  stars: { glyph: '🌠', text: 'A shooting star! Make a wish together 🌠', coins: 20 },
  swing: { glyph: '♪', text: 'Wheee! Swinging side by side 💕', coins: 15 },
  campfire: { glyph: '🍡', text: 'You roasted marshmallows together! 🍡', coins: 20 },
};

const TOGETHER_MS = 5000;   // sitting together this long makes a moment
const HEART_EVERY = 1500;
const NEAR_SEATS = 30;      // two separate seats this close still count as together (chairs at a table)

function heartTexture(scene) {
  if (scene.textures.exists('mini_heart')) return 'mini_heart';
  const rows = ['.o.o.', 'ohoho', 'ohhho', '.oho.', '..o..'];
  const c = document.createElement('canvas');
  c.width = 5; c.height = 5;
  const ctx = c.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((ch, x) => {
    if (ch === '.') return;
    ctx.fillStyle = ch === 'o' ? '#ff5f8a' : '#ffc2d4';
    ctx.fillRect(x, y, 1, 1);
  }));
  scene.textures.addCanvas('mini_heart', c);
  return 'mini_heart';
}

/** Every seat in this scene's placed furniture, in world coordinates. */
export function seatsHere(scene) {
  if (!scene.decorPlace) return [];
  const out = [];
  for (const p of placedOf(scene.session.store, scene.decorPlace)) {
    const def = SEATS[p.item];
    if (!def) continue;
    def.seats.forEach((s, i) => out.push({ id: `${p.id}:${i}`, pid: p.id, item: p.item, def, x: p.x + s.dx, y: p.y + s.dy, z: p.y, flip: s.flip }));
  }
  return out;
}

const takenBy = (scene) => new Set([...scene.actors.values()].map((a) => a.sit?.id).filter(Boolean));

/** The free seat you're standing next to, or null. */
export function nearestSeat(scene) {
  const c = scene.me.container, taken = takenBy(scene);
  let best = null, bd = 13;
  for (const s of seatsHere(scene)) {
    if (taken.has(s.id)) continue;
    const d = Math.hypot(c.x - s.x, c.y - (s.y + 5));
    if (d < bd) { best = s; bd = d; }
  }
  return best;
}

export function setupSeats(scene) {
  scene.seat = null;
  scene.togetherSince = 0;
  scene.momentDone = false;
  scene.nextHeart = 0;
  scene.fireFx = new Map();
  scene.seatPrompt = scene.makeDynamicPrompt(0, 0, () => trySit(scene));
  heartTexture(scene);
}

/** Space / the chip: sit on the seat you're next to (or stand up). Returns whether it did anything. */
export function trySit(scene) {
  if (scene.seat) { standUp(scene); return true; }
  if (scene.session.deco?.active) return false;
  const s = nearestSeat(scene);
  if (!s) return false;
  const c = scene.me.container;
  scene.seat = { ...s, from: { x: c.x, y: c.y }, t: performance.now() };
  scene.moveTarget = null;
  scene.path = null;
  c.setPosition(s.x, s.y);
  if (s.flip !== undefined) scene.me.sprite.setFlipX(s.flip);
  scene.dirty = true;
  scene.session.sfx?.('pop');
  return true;
}

export function standUp(scene) {
  const seat = scene.seat;
  if (!seat) return;
  scene.seat = null;
  const c = scene.me.container;
  if (scene.free(seat.from.x, seat.from.y)) c.setPosition(seat.from.x, seat.from.y);
  else if (scene.free(seat.x, seat.y + 6)) c.setPosition(seat.x, seat.y + 6);
  scene.togetherSince = 0;
  scene.momentDone = false;
  scene.dirty = true;
}

/** What to send about your seat (partner draws you seated). */
export function seatState(scene) {
  const s = scene.seat;
  return s ? { id: s.id, d: s.def.drop, sw: s.def.swing ? 1 : 0, z: s.def.ground ? null : s.z } : null;
}

/** Draws an actor seated (or standing again). Called every frame after its walk frame is set. */
export function poseActor(a, time) {
  const sit = a.sit, sp = a.sprite;
  if (sit) {
    const h = sp.frame.height;
    sp.setCrop(0, 0, sp.frame.width, h - sit.d);
    const sway = sit.sw ? Math.sin(time / 420 + (a.phase || 0)) : 0;
    sp.y = sit.d + (sit.sw ? -Math.abs(sway) * 1.2 : 0);
    sp.x = sway * 2;
    a.container.list[0]?.setVisible(false); // no shadow while seated
    if (sit.z != null) a.container.setDepth(sit.z + 1);
    a.cropped = true;
  } else if (a.cropped) {
    sp.setCrop();
    sp.x = 0;
    a.container.list[0]?.setVisible(true);
    a.cropped = false;
  }
}

/** Seat prompt, hearts, moments, and campfire flames. Called every frame. */
export function updateSeats(scene, time) {
  if (!scene.seatPrompt) return;
  const { session } = scene;
  // the "Sit" chip
  const near = !scene.seat && !session.deco?.active && !scene.frozen ? nearestSeat(scene) : null;
  if (near) {
    scene.seatPrompt.set(near.item === 'swing' ? 'Swing · Space' : 'Sit · Space');
    scene.seatPrompt.chip.setPosition(near.x, near.y - 22).setVisible(true);
  } else scene.seatPrompt.chip.setVisible(false);

  // together?
  const partner = [...scene.actors.values()].find((a) => a.sit);
  const mine = scene.seat;
  const together = mine && partner && (partner.sit.id.split(':')[0] === mine.pid
    || Math.hypot(partner.container.x - scene.me.container.x, partner.container.y - scene.me.container.y) < NEAR_SEATS);
  if (together) {
    if (!scene.togetherSince) scene.togetherSince = time;
    if (time > scene.nextHeart) {
      scene.nextHeart = time + HEART_EVERY;
      floatHeart(scene, (partner.container.x + scene.me.container.x) / 2, Math.min(partner.container.y, scene.me.container.y) - 20);
    }
    if (!scene.momentDone && time - scene.togetherSince > TOGETHER_MS) {
      scene.momentDone = true;
      moment(scene, momentKind(scene, mine));
    }
  } else if (scene.togetherSince) {
    scene.togetherSince = 0;
  }

  updateFires(scene, time);
}

function momentKind(scene, seat) {
  const kind = seat.def.kind;
  if (kind === 'picnic' && clockLabel().isNight) return 'stars';
  if (seat.item === 'couch' && placedOf(scene.session.store, scene.decorPlace).some((p) => p.item === 'retro_tv' && Math.hypot(p.x - seat.x, p.y - seat.y) < 80)) return 'movie';
  return kind;
}

function moment(scene, kind) {
  const { session } = scene, store = session.store;
  const m = MOMENTS[kind] || MOMENTS.cozy;
  const key = `${todayKey()}:${kind}`;
  const fresh = !store.get('together', key);
  session.atomic(() => {
    if (store.get('together', key)) return;
    store.put('together', key, { by: session.profile.name || '', at: Date.now() });
    store.add('coins', m.coins);
  });
  scene.bubble(scene.me, m.glyph);
  session.sfx?.(kind === 'stars' ? 'sparkle' : 'ding');
  session.ui.toast?.(`${m.text}${fresh ? ` +${m.coins} coins` : ''}`);
  if (kind === 'stars') shootingStar(scene);
  for (let i = 0; i < 5; i++) scene.time.delayedCall(i * 140, () => floatHeart(scene, scene.me.container.x + (Math.random() - 0.5) * 16, scene.me.container.y - 20));
}

function floatHeart(scene, x, y) {
  const h = scene.add.image(x, y, 'mini_heart').setDepth(9400).setAlpha(0.95);
  scene.tweens.add({ targets: h, y: y - 10, x: x + (Math.random() - 0.5) * 6, alpha: 0, duration: 1500, ease: 'Sine.easeOut', onComplete: () => h.destroy() });
}

function shootingStar(scene) {
  const v = scene.cameras.main.worldView;
  const x = v.x + v.width * (0.2 + Math.random() * 0.3), y = v.y + v.height * 0.12;
  const g = scene.add.graphics().setDepth(9450);
  const tail = { t: 0 };
  scene.tweens.add({
    targets: tail, t: 1, duration: 1100, ease: 'Sine.easeIn',
    onUpdate: () => {
      const hx = x + tail.t * v.width * 0.35, hy = y + tail.t * v.height * 0.18;
      g.clear();
      for (let i = 0; i < 10; i++) {
        g.fillStyle(i === 0 ? 0xffffff : 0xfff3b0, (1 - i / 10) * (1 - tail.t * 0.6));
        g.fillRect(hx - i * 2, hy - i, 1, 1);
      }
    },
    onComplete: () => g.destroy(),
  });
}

// Flickering flames and rising embers on every campfire in this scene.
function updateFires(scene, time) {
  if (!scene.decorPlace) return;
  const fires = placedOf(scene.session.store, scene.decorPlace).filter((p) => p.item === 'campfire');
  const keep = new Set();
  for (const p of fires) {
    keep.add(p.id);
    let fx = scene.fireFx.get(p.id);
    if (!fx) { fx = { g: scene.add.graphics(), next: 0, ember: 0 }; scene.fireFx.set(p.id, fx); }
    fx.g.setDepth(p.y + 0.2);
    if (time > fx.next) {
      fx.next = time + 110;
      const g = fx.g.clear();
      const cols = [0xff5a3c, 0xff8a3a, 0xffd27f, 0xfff3b0];
      for (let i = -3; i <= 3; i++) {
        const hgt = Math.max(0, Math.round((5 - Math.abs(i)) * (0.7 + Math.random() * 0.7)));
        for (let k = 0; k < hgt; k++) {
          const tip = k >= hgt - 1, core = Math.abs(i) < 2 && k < hgt - 2;
          g.fillStyle(core ? (k < 2 ? cols[3] : cols[2]) : tip ? cols[0] : cols[1]);
          g.fillRect(p.x + i - 1, p.y - 6 - k, 1, 1);
        }
      }
    }
    if (time > fx.ember) {
      fx.ember = time + 260 + Math.random() * 400;
      const e = scene.add.rectangle(p.x + (Math.random() - 0.5) * 6, p.y - 9, 1, 1, Math.random() < 0.5 ? 0xffd27f : 0xff8a3a).setDepth(p.y + 0.3);
      scene.tweens.add({ targets: e, y: e.y - 8 - Math.random() * 6, x: e.x + (Math.random() - 0.5) * 4, alpha: 0, duration: 1100, onComplete: () => e.destroy() });
    }
  }
  for (const [id, fx] of scene.fireFx) if (!keep.has(id)) { fx.g.destroy(); scene.fireFx.delete(id); }
}
