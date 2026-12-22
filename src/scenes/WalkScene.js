import { playerTextures, petTexture, sparkleTexture, lookKey, lookKeyOf } from '../art/sprites.js';
import { resolveBuddies, ownedPets } from '../pets/buddies.js';
import { petHomes } from '../pets/homes.js';
import { PIECES, pieceTexture } from '../maps/decor.js';
import { FURNITURE, itemArt, placedOf, available, fitsIn } from '../home/furniture.js';
import { sideDoorArt } from '../maps/room.js';
import { hasHabitat } from '../core/catalog.js';
import { openAnimalCard } from '../pets/cards.js';
import { setupSeats, updateSeats, seatState, poseActor, standUp } from '../home/together.js';

// On touch screens (no keyboard) the labels say "Tap" instead of "Space": every label is tappable.
const TOUCH = typeof matchMedia === 'function' && matchMedia('(hover: none)').matches;
export const forTouch = (text) => (TOUCH && typeof text === 'string' ? text.replace(/Space to /g, 'Tap to ').replace(/ · Space\b/g, ' · Tap').replace(/\bSpace\b/g, 'Tap') : text);

const EMOTES = { ONE: '♥', TWO: '♪', THREE: 'zzz', FOUR: '!' };
const INK = 0x4a3a4f, CREAM = 0xfff6ea, SHADOW = 0x3a2a5c;
const UI_DEPTH = 9500; // name tags and bubbles sit above the lighting pass

/**
 * Shared base for any place the two of you can walk around in: local
 * movement + collision, remote players, name tags, bubbles and networking.
 * Subclasses call setupWalk() in create() and updateWalk() in update(), and
 * implement free(x, y).
 */
// Where walking buddies trot, behind you: [distance back, up/down].
const FOLLOW_SLOTS = [[12, 2], [23, -4], [23, 8], [34, 2]];

export class WalkScene extends Phaser.Scene {
  /**
   * The doorway to a house's extra rooms (home/rooms.js): drawn on a side
   * wall at (x, y) (its top-left), with a "Rooms" chip when you stand by it.
   */
  setupRoomsDoor(house, x, y, flip) {
    const key = `rooms_door_${flip ? 'r' : 'l'}`;
    if (!this.textures.exists(key)) this.textures.addCanvas(key, sideDoorArt(flip).canvas);
    this.add.image(x, y, key).setOrigin(0).setDepth(y + 24);
    const spot = { x: flip ? x - 10 : x + 17, y: y + 17 };
    this.roomsDoor = { house, spot, rect: { x: x - 2, y: y - 2, w: 11, h: 28 } };
    this.roomsPrompt = this.makePrompt('🚪 More rooms · Space', spot.x + (flip ? -8 : 8), y - 2, () => this.useRoomsDoor());
    this.roomsPrompt.setVisible(false);
    this.wantsRooms = false;
  }

  nearRoomsDoor() {
    const d = this.roomsDoor, c = this.me?.container;
    return !!d && !!c && Math.hypot(c.x - d.spot.x, c.y - d.spot.y) < 14;
  }

  useRoomsDoor() {
    if (this.nearRoomsDoor()) return this.session.rooms?.open(this.roomsDoor.house);
    this.walkPath(this.routeTo ? this.routeTo(this.roomsDoor.spot) : this.findPath(this.roomsDoor.spot, this.cameras.main.getBounds().width, this.cameras.main.getBounds().height));
    this.wantsRooms = true;
  }

  /** A tap on the doorway: walk there and open the rooms. */
  tapRoomsDoor(wx, wy) {
    const r = this.roomsDoor?.rect;
    if (!r || wx < r.x || wx > r.x + r.w || wy < r.y || wy > r.y + r.h) return false;
    this.useRoomsDoor();
    return true;
  }

  updateRoomsDoor() {
    if (!this.roomsDoor) return;
    this.roomsPrompt.setVisible(!this.session.deco?.active && this.nearRoomsDoor());
    if (this.wantsRooms && !this.moveTarget) {
      this.wantsRooms = false;
      if (this.nearRoomsDoor()) this.session.rooms?.open(this.roomsDoor.house);
    }
  }

  /** Where you are, for your partner and the save: the scene, or the room (RoomScene). */
  get place() { return this.roomId || this.scene.key; }

  init(data) {
    this.session = data.session;
    this.roomId = data.roomId || null;
    this.spawn = data.spawn;
    // Phaser reuses scene objects between visits, so reset per-visit flags.
    this.leaving = false;
    this.animalTags = [];
    this.decorPlace = null;
    this.nextPosSave = 0;
    this.wantsDoor = false;
    this.wantsHome = false;
    this.roomsDoor = null;
  }

  setupWalk({ zoom, speed, spawn }) {
    this.events.on('postupdate', () => this.keepPromptsClear());
    this.zoom = zoom;
    this.speed = speed;
    this.actors = new Map();
    this.moveTarget = null;

    const { session } = this;
    session.setPlace(this.place);
    this.me = this.makeActor(session.profile, spawn.x, spawn.y);
    if (spawn.flip) this.me.sprite.setFlipX(true);

    this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,ONE,TWO,THREE,FOUR,SPACE,E', false);
    for (const [name, glyph] of Object.entries(EMOTES)) {
      this.keys[name].on('down', () => { if (!session.typing) session.emote(glyph); });
    }

    const off = session.on((evt) => {
      if (evt.type !== 'bubble') return;
      const actor = evt.userId === 'me' ? this.me : this.actors.get(evt.userId);
      if (actor) this.bubble(actor, evt.text);
    });
    this.events.once('shutdown', off);

    setupSeats(this);
    this.dirty = true;
    this.publish(true);
  }

  // ---------- networking ----------
  publish(force = false) {
    if (!force && !this.dirty) return;
    const c = this.me.container;
    const sent = this.session.publish({
      scene: this.place, x: Math.round(c.x), y: Math.round(c.y),
      flip: this.me.sprite.flipX, moving: this.me.moving, sit: seatState(this),
      ...(this.extraState ? this.extraState() : {}),
    }, force);
    if (sent) this.dirty = false;
  }

  syncRemotes() {
    for (const [id, st] of this.session.remotes) {
      const here = st.scene === this.place;
      let actor = this.actors.get(id);
      if (!here) {
        if (actor) { this.destroyActor(actor); this.actors.delete(id); }
        continue;
      }
      if (!actor) {
        actor = this.makeActor(st, st.x, st.y);
        this.actors.set(id, actor);
      }
      actor.target = { x: st.x, y: st.y };
      actor.moving = !!st.moving;
      actor.fish = st.fish || null;
      actor.sit = st.sit || null;
      actor.sprite.setFlipX(!!st.flip);
      if (actor.name !== st.name) { actor.name = st.name; actor.label.setText(st.name || ''); }
      this.refreshLook(actor, st);
    }
    for (const [id, actor] of this.actors) {
      if (!this.session.remotes.has(id)) { this.destroyActor(actor); this.actors.delete(id); }
    }
  }

  // ---------- actors ----------
  /** Text in world units that renders at a fixed on-screen pixel size. */
  uiText(text, screenPx, extra = {}) {
    const z = this.zoom;
    return this.add.text(0, 0, text, {
      fontFamily: '"Pixelify Sans", "Nunito", sans-serif', fontSize: `${screenPx / z}px`, color: '#4a3a4f', ...extra,
    }).setResolution(Math.min(8, z * (window.devicePixelRatio || 1)));
  }

  makeActor(look, x, y) {
    const textures = playerTextures(this, look);
    const shadow = this.add.ellipse(1, 0, 12, 3.6, SHADOW, 0.3);
    const sprite = this.add.image(0, 0, textures[0]).setOrigin(0.5, 1);
    const container = this.add.container(x, y, [shadow, sprite]);
    const z = this.zoom;
    const label = this.uiText(look.name || '', 13, { backgroundColor: '#fff6ea', padding: { x: 4 / z, y: 1 / z } }).setOrigin(0.5, 1);
    const lift = sprite.height + 2; // the name sits just above the head
    const ui = this.add.container(x, y - lift, [label]).setDepth(UI_DEPTH);
    return { container, sprite, label, ui, textures, lift, lookKey: lookKey(look), name: look.name, moving: false, target: null, bubbleObj: null, phase: Math.random() * 6 };
  }

  /** Swap an actor's textures if their look (character, hair, clothes) changed. */
  refreshLook(actor, look) {
    const key = lookKey(look);
    if (actor.lookKey === key) return;
    const had = actor.lookKey !== undefined;
    actor.lookKey = key;
    if (!had) return; // made with this look
    actor.textures = playerTextures(this, look);
    actor.sprite.setTexture(actor.textures[0]);
    actor.lift = actor.sprite.height + 2;
  }

  destroyActor(actor) {
    actor.container.destroy();
    actor.ui.destroy();
  }

  bubble(actor, text) {
    actor.bubbleObj?.destroy();
    const z = this.zoom;
    const t = this.uiText(text, 15, { wordWrap: { width: 220 / z }, align: 'center' }).setOrigin(0.5, 1);
    const pad = 6 / z, w = t.width + pad * 2, h = t.height + pad, tail = 4 / z;
    const g = this.add.graphics();
    g.fillStyle(CREAM).lineStyle(3 / z, INK)
      .fillRoundedRect(-w / 2, -h, w, h, 6 / z).strokeRoundedRect(-w / 2, -h, w, h, 6 / z)
      .fillTriangle(-tail, 0, tail, 0, 0, tail * 1.5);
    t.setPosition(0, -pad / 2);
    const lift = actor.label.height + 3 / z;
    const box = this.add.container(0, -lift, [g, t]);
    actor.ui.add(box);
    actor.bubbleObj = box;
    this.tweens.add({ targets: box, y: -lift - 1, duration: 200, ease: 'Back.Out' });
    this.time.delayedCall(Math.min(2500 + text.length * 80, 6000), () => {
      if (actor.bubbleObj === box) actor.bubbleObj = null;
      this.tweens.add({ targets: box, alpha: 0, duration: 250, onComplete: () => box.destroy() });
    });
  }

  // ---------- movement ----------
  /** Arrow/WASD direction, or null while typing. */
  inputDir() {
    if (this.session.typing || this.frozen) return { dx: 0, dy: 0 };
    const k = this.keys;
    return {
      dx: (k.D.isDown || k.RIGHT.isDown ? 1 : 0) - (k.A.isDown || k.LEFT.isDown ? 1 : 0),
      dy: (k.S.isDown || k.DOWN.isDown ? 1 : 0) - (k.W.isDown || k.UP.isDown ? 1 : 0),
    };
  }

  moveMe(dt) {
    let { dx, dy } = this.inputDir();
    const c = this.me.container;
    if (this.seat) {
      // seated: moving (or tapping somewhere else) stands you up; a tap that sat you down doesn't
      const fresh = performance.now() - this.seat.t < 350;
      if (this.moveTarget && fresh) { this.moveTarget = null; this.path = null; }
      if (!(dx || dy || this.moveTarget)) { this.me.moving = false; return { dx: 0, dy: 0 }; }
      standUp(this);
      return { dx: 0, dy: 0 };
    }
    if (this.frozen) this.moveTarget = null;
    if (dx || dy) {
      this.moveTarget = null;
      this.path = null;
    } else if (this.moveTarget) {
      const tx = this.moveTarget.x - c.x, ty = this.moveTarget.y - c.y;
      if (Math.hypot(tx, ty) < 1.5) this.moveTarget = this.path?.length ? this.path.shift() : null;
      else { dx = tx; dy = ty; }
    }
    const len = Math.hypot(dx, dy);
    const wasMoving = this.me.moving;
    this.me.moving = len > 0;
    if (len > 0) {
      const step = this.speed * dt;
      const nx = c.x + (dx / len) * step, ny = c.y + (dy / len) * step;
      const bx = c.x, by = c.y;
      if (this.free(nx, c.y)) c.x = nx;
      if (this.free(c.x, ny)) c.y = ny;
      if (this.moveTarget && c.x === bx && c.y === by) { this.moveTarget = null; this.path = null; } // blocked
      if (Math.abs(dx) > 0.01) this.me.sprite.setFlipX(dx < 0);
      this.dirty = true;
    }
    if (wasMoving !== this.me.moving) this.dirty = true;
    return { dx, dy };
  }

  smoothRemote(actor, dt) {
    if (!actor.target) return;
    const c = actor.container;
    const t = 1 - Math.pow(0.001, dt);
    c.x += (actor.target.x - c.x) * t;
    c.y += (actor.target.y - c.y) * t;
  }

  updateWalk(time, delta) {
    this.refreshLook(this.me, this.session.profile); // after changing clothes
    const dt = Math.min(delta, 100) / 1000;
    const move = this.moveMe(dt);
    this.syncRemotes();
    for (const actor of this.actors.values()) this.smoothRemote(actor, dt);
    for (const a of [this.me, ...this.actors.values()]) {
      a.container.setDepth(a.container.y);
      a.ui.setPosition(a.container.x, a.container.y - (a.lift || 16));
      const stepFrame = a.moving && Math.floor(time / 140) % 2 === 1;
      a.sprite.setTexture(a.textures[stepFrame ? 1 : 0]);
      a.sprite.y = a.moving ? -Math.abs(Math.sin(time / 140 * Math.PI / 2)) : 0;
      if (a === this.me) a.sit = seatState(this);
      poseActor(a, time);
    }
    updateSeats(this, time);
    this.publish();
    // Remember where you are, so a reload puts you back here.
    if (time > (this.nextPosSave || 0) && this.session.code) {
      this.nextPosSave = time + 2000;
      try { localStorage.setItem(`slaiden.pos.${this.session.code}`, JSON.stringify({ scene: this.place, x: Math.round(this.me.container.x), y: Math.round(this.me.container.y) })); } catch { /* ignore */ }
    }
    return move;
  }

  /** Every player in this scene, as [userId, container], sorted by id so both screens agree. */
  playersHere() {
    const list = [[this.session.selfId || '', this.me.container]];
    for (const [id, a] of this.actors) list.push([id, a.container]);
    return list.sort((a, b) => (a[0] < b[0] ? -1 : 1));
  }

  /** Walk through a list of waypoints (for spots a straight line can't reach). */
  walkPath(points) {
    const [first, ...rest] = points;
    this.moveTarget = { ...first };
    this.path = rest.map((p) => ({ ...p }));
  }

  /** A dark chip with an arrow, floating at (x, y) in the world. Hidden until shown. */
  /**
   * Makes an animal sprite tappable (opens its animal card) and gives it a name
   * tag that shows when you're close or hovering. `name()` is read every frame,
   * so renames show up right away.
   */
  makeAnimal(sprite, type, id, name) {
    sprite.isAnimal = true;
    sprite.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
      if (this.frozen || [...document.querySelectorAll('.modal, .hatch-show')].some((m) => !m.hidden)) return;
      openAnimalCard(this.session, type, id);
    });
    sprite.on('pointerover', () => (sprite.hovered = true)).on('pointerout', () => (sprite.hovered = false));
    // The background is drawn by the text itself (like player name labels), so it always lines up.
    const z = this.zoom;
    const tag = this.uiText('', 12, { color: '#4a3a4f', backgroundColor: '#fff6ea', padding: { x: 4 / z, y: 1 / z } })
      .setOrigin(0.5, 1).setDepth(UI_DEPTH).setVisible(false);
    (this.animalTags ||= []).push({ sprite, tag, name, shown: null });
  }

  updateAnimalTags() {
    const me = this.me.container;
    for (const a of this.animalTags || []) {
      if (!a.sprite.active) continue;
      const near = Phaser.Math.Distance.Between(me.x, me.y, a.sprite.x, a.sprite.y) < 22;
      const show = !this.frozen && (near || a.sprite.hovered);
      a.tag.setVisible(show);
      if (!show) continue;
      const name = String(a.name() || '').slice(0, 24);
      if (name !== a.shown) {
        a.shown = name;
        a.tag.setText(name);
      }
      a.tag.setPosition(a.sprite.x, a.sprite.y - a.sprite.height - 1);
    }
  }

  /**
   * Waypoints from where you stand to `target`, around furniture: a breadth-first
   * search over a 2 px grid of free spots, then straightened into a few legs.
   * Falls back to walking straight if there's no way through.
   */
  findPath(target, W, H) {
    const c = this.me.container, from = { x: c.x, y: c.y };
    if (this.lineFree(from, target)) return [target];
    const STEP = 2, cols = Math.ceil(W / STEP), rows = Math.ceil(H / STEP);
    const idx = (x, y) => Math.round(y / STEP) * cols + Math.round(x / STEP);
    const start = idx(from.x, from.y), goal = idx(target.x, target.y);
    // Grid spots keep a little room from furniture: you count as at a waypoint within ~1.5 px,
    // so the next leg may start that far off the line and must still not graze an edge.
    const M = 1.6;
    const roomy = (x, y) => this.free(x, y) && this.free(x - M, y) && this.free(x + M, y) && this.free(x, y - M) && this.free(x, y + M)
      && this.free(x - M, y - M) && this.free(x + M, y - M) && this.free(x - M, y + M) && this.free(x + M, y + M);
    const prev = new Int32Array(cols * rows).fill(-1);
    prev[start] = start;
    const queue = [start];
    let found = false;
    for (let q = 0; q < queue.length && !found; q++) {
      const cur = queue[q], cx = cur % cols, cy = (cur / cols) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        const n = ny * cols + nx;
        if (prev[n] !== -1 || (n !== goal && !roomy(nx * STEP, ny * STEP))) continue;
        prev[n] = cur;
        if (n === goal) { found = true; break; }
        queue.push(n);
      }
    }
    if (!found) return [target];
    const cells = [];
    for (let n = goal; n !== start; n = prev[n]) cells.push({ x: (n % cols) * STEP, y: ((n / cols) | 0) * STEP });
    cells.reverse();
    cells[cells.length - 1] = target;
    // Keep only the corners: skip ahead to the furthest point we can walk to in a straight line.
    const out = [];
    let at = from, i = 0;
    while (i < cells.length) {
      let j = cells.length - 1;
      while (j > i && !this.lineFree(at, cells[j])) j--;
      out.push(cells[j]);
      at = cells[j];
      i = j + 1;
    }
    return out;
  }

  lineFree(a, b) {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 0.5);
    for (let i = 1; i <= n; i++) if (!this.free(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n)) return false;
    return true;
  }

  removeAnimal(sprite) {
    this.animalTags = (this.animalTags || []).filter((a) => {
      if (a.sprite !== sprite) return true;
      a.tag.destroy();
      return false;
    });
  }

  // ---------- your pets: walking buddies, and the ones at home ----------
  /** homeMover(pet, index, dt) moves pets nobody is walking with; null hides them (they're at home). */
  setupCompanions(homeMover, homePlace = null) {
    this.homePlace = homeMover ? homePlace : null;
    this.companions = new Map(); // petId -> { sprite, shadow, species }
    this.homeMover = homeMover;
  }

  updateCompanions(time, dt) {
    const walking = resolveBuddies(this.session);
    const keep = new Set(), slots = new Map(); // each leader's pets trail in a little group
    const homes = this.homePlace ? petHomes(this.session.store) : null; // who lives here (pets/homes.js)
    ownedPets(this.session.store).forEach((pet, i) => {
      const who = walking.get(pet.id);
      const slot = who ? (slots.get(who) || 0) : 0;
      if (who) slots.set(who, slot + 1);
      const leader = who === 'me' ? this.me : who ? this.actors.get(who) : null;
      if (!leader && (who || !this.homeMover)) return; // walking somewhere else, or at home
      if (!leader && homes && homes.get(pet.id) !== this.homePlace) return; // lives in another room
      keep.add(pet.id);
      let c = this.companions.get(pet.id);
      const look = `${pet.species}:${!!pet.shiny}${lookKeyOf(pet.look)}`;
      if (c && c.species !== look) { this.dropCompanion(pet.id); c = null; }
      if (!c) {
        const at = leader ? { x: leader.container.x - 11, y: leader.container.y + 2 } : this.homeSpot?.(i) || { x: 0, y: 0 };
        c = {
          species: look,
          sparkly: pet.shiny || pet.rarity === 'Epic' || pet.rarity === 'Legendary',
          nextSparkle: 0,
          sprite: this.add.image(at.x, at.y, petTexture(this, pet.species, !!pet.shiny, pet.look)).setOrigin(0.5, 1),
          shadow: this.add.ellipse(at.x + 1, at.y, 11, 3, SHADOW, 0.3),
          home: { slot: -1, target: { ...at }, path: [] },
          petId: pet.id,
        };
        this.makeAnimal(c.sprite, 'pets', pet.id, () => this.session.store.get('pets', pet.id)?.name);
        this.companions.set(pet.id, c);
      }
      if (leader) {
        if (c.home.slot !== -1 || c.depth != null) { c.home = { slot: -1, target: { x: c.sprite.x, y: c.sprite.y }, path: [] }; c.depth = null; c.sprite.setAngle(0).setAlpha(1); c.shadow.setVisible(true); }
        this.followLeader(c, leader, time, dt, slot);
      } else this.homeMover(c, i, time, dt);
      const s = c.sprite;
      s.setDepth(c.depth ?? s.y); // playing on something (pets/play.js) can put it on top of it, or behind its front
      c.shadow.setPosition(s.x + 1, s.y).setDepth(s.y - 0.5);
      // Rare friends leave a little sparkle now and then.
      if (c.sparkly && time > c.nextSparkle) {
        c.nextSparkle = time + 500 + Math.random() * 900;
        const sp = this.add.image(s.x + (Math.random() - 0.5) * s.width, s.y - Math.random() * s.height, sparkleTexture(this)).setDepth(s.y + 0.5).setScale(0.5);
        this.tweens.add({ targets: sp, y: sp.y - 4, alpha: 0, scale: 0.15, duration: 900, ease: 'Sine.easeOut', onComplete: () => sp.destroy() });
      }
    });
    for (const id of [...this.companions.keys()]) if (!keep.has(id)) this.dropCompanion(id);
  }

  dropCompanion(id) {
    const c = this.companions.get(id);
    if (!c) return;
    this.removeAnimal(c.sprite);
    c.sprite.destroy();
    c.shadow.destroy();
    this.companions.delete(id);
  }

  /** Trots along just behind whoever it's walking with. */
  followLeader(c, leader, time, dt, slot = 0) {
    const m = c.sprite, L = leader.container;
    const side = leader.sprite.flipX ? 1 : -1; // stay behind them
    const [ox, oy] = FOLLOW_SLOTS[slot % FOLLOW_SLOTS.length];
    const tx = L.x + side * ox, ty = L.y + oy;
    const dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy);
    if (d > 120) { m.setPosition(tx, ty); return; } // they came through a door
    if (d > 6) {
      const step = Math.min(d - 5, (d > 40 ? this.speed * 1.7 : this.speed) * dt);
      m.x += (dx / d) * step; m.y += (dy / d) * step;
      if (Math.abs(dx) > 1) m.setFlipX(dx < 0);
      m.setScale(1, 1 + Math.sin(time / 80) * 0.07);
    } else {
      m.setScale(1, 1 + Math.sin(time / 380) * 0.04);
    }
  }

  // ---------- things you've placed (see furniture.js and decorate.js) ----------
  /**
   * place: 'valley' | 'cottage' | 'pethouse'
   * opts.bounds: where an item's anchor may go; opts.keepClear: rects that must
   * stay walkable (doors, the dock…); opts.baseSolids(): the room's own solids;
   * opts.terrainOk(rect): extra ground rules (the pond, the cliff).
   */
  setupDecor(place, opts = {}) {
    // opts.tanks: { [tankPlace]: { rect, depth, open?() } }: fish tanks in this scene you can decorate too
    this.decorPlace = place;
    this.decorOpts = opts;
    this.placedImgs = new Map(); // placed id -> { img, shadow, glow, sig }
    this.fixedImgs = new Map();  // fixed pieces (the axolotl grotto)
    this.decorSolids = [];
    this.decorSig = null;
    this.ghost = null;
    // Decorate mode: the pointer places or picks up items.
    this.input.on('pointermove', (p) => this.moveGhost(p));
    this.input.on('pointerdown', (p) => { if (this.session.deco?.active) this.decoTap(p); });
  }

  itemTexture(key) {
    const tk = `item_${key}`;
    if (!this.textures.exists(tk)) {
      const a = itemArt(key);
      this.textures.addCanvas(tk, a.canvas());
      // the shadow, as its own little image
      if (a.shadow.length) {
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (const [x, y] of a.shadow) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
        const c = document.createElement('canvas');
        c.width = x1 - x0 + 1; c.height = y1 - y0 + 1;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#3a2a5c';
        for (const [x, y] of a.shadow) ctx.fillRect(x - x0, y - y0, 1, 1);
        this.textures.addCanvas(`${tk}_sh`, c);
        a.shadowOrigin = [x0, y0];
      }
    }
    return tk;
  }

  updateDecor() {
    if (!this.decorPlace) return;
    const store = this.session.store;
    const tanks = this.decorOpts.tanks || {};
    const list = [this.decorPlace, ...Object.keys(tanks)].flatMap((pl) => placedOf(store, pl));
    const fixed = this.decorPlace === 'pethouse' && hasHabitat(store, 'grotto') ? ['grotto'] : [];
    const sig = list.map((p) => `${p.id}@${p.x},${p.y}`).join('|') + '#' + fixed.join(',');
    if (sig === this.decorSig) return;
    const first = this.decorSig === null;
    this.decorSig = sig;
    const ids = new Set(list.map((p) => p.id));
    for (const [id, d] of this.placedImgs) if (!ids.has(id)) { this.dropPlaced(d); this.placedImgs.delete(id); }
    this.decorSolids = [];
    for (const p of list) {
      const a = itemArt(p.item);
      if (!a) continue;
      const key = `${p.item}@${p.x},${p.y}`;
      let d = this.placedImgs.get(p.id);
      if (d && d.sig !== key) { this.dropPlaced(d); d = null; }
      if (!d) {
        const tk = this.itemTexture(p.item);
        const tank = tanks[FURNITURE[p.item].place];
        const img = this.add.image(p.x + a.ox, p.y + a.oy, tk).setOrigin(0).setDepth(tank ? tank.depth : a.flat ? -995 : p.y);
        img.placedId = p.id;
        const shadow = this.textures.exists(`${tk}_sh`) ? this.add.image(p.x + a.shadowOrigin[0], p.y + a.shadowOrigin[1], `${tk}_sh`).setOrigin(0).setDepth(-990).setAlpha(0.3) : null;
        const glow = a.glow && this.updateLighting?.addGlow ? this.updateLighting.addGlow(p.x + a.glow[0], p.y + a.glow[1], a.glow[2], a.glow[3]) : null;
        d = { img, shadow, glow, sig: key, item: p.item, x: p.x, y: p.y };
        this.placedImgs.set(p.id, d);
        if (!first && !tank) { img.setOrigin(0.5, 1).setPosition(p.x + a.ox + a.w / 2, p.y + a.oy + a.h); this.tweens.add({ targets: img, scaleY: { from: 0.3, to: 1 }, scaleX: { from: 1.2, to: 1 }, duration: 320, ease: 'Back.Out' }); }
      }
      if (a.solid) this.decorSolids.push({ x: p.x + a.solid.dx, y: p.y + a.solid.dy, w: a.solid.w, h: a.solid.h, id: p.id });
    }
    // The grotto sits inside the aquarium tank at a fixed spot.
    for (const id of fixed) if (!this.fixedImgs.has(id)) {
      const pc = PIECES[id];
      this.fixedImgs.set(id, this.add.image(pc.x, pc.by, pieceTexture(this, id)).setOrigin(0.5, 1).setDepth(pc.depthOverride ?? pc.by));
    }
  }

  dropPlaced(d) {
    d.img.destroy(); d.shadow?.destroy();
    if (d.glow) this.updateLighting?.removeGlow?.(d.glow);
  }

  /** True if a feet box overlaps something you've placed. */
  decorBlocked(fx, fy, fw, fh) {
    return (this.decorSolids || []).some((s) => fx < s.x + s.w && fx + fw > s.x && fy < s.y + s.h && fy + fh > s.y);
  }

  /** Can item `key` go with its anchor at (x, y)? `ignore`: a placed id to leave out (when moving it). */
  canPlace(key, x, y, ignore) {
    const a = itemArt(key), o = this.decorOpts || {}, B = o.bounds;
    const tank = o.tanks?.[FURNITURE[key]?.place];
    if (a && tank) {
      // on the sand, all of it inside the glass
      const T = tank.rect;
      if (tank.open && !tank.open()) return false;
      return x + a.ox >= T.x && x + a.ox + a.w <= T.x + T.w && y >= T.y + T.h - 5 && y <= T.y + T.h && a.h <= T.h;
    }
    if (!a || !B) return false;
    if (x < B.x1 || x > B.x2 || y < B.y1 || y > B.y2) return false;
    const r = a.solid ? { x: x + a.solid.dx, y: y + a.solid.dy, w: a.solid.w, h: a.solid.h } : { x: x - 1, y: y - 2, w: 2, h: 2 };
    const hit = (q) => r.x < q.x + q.w && r.x + r.w > q.x && r.y < q.y + q.h && r.y + r.h > q.y;
    if ((o.keepClear || []).some(hit)) return false;
    if ((o.baseSolids?.() || []).some(hit)) return false;
    if (o.terrainOk && !o.terrainOk(r)) return false;
    if (a.solid) {
      if (this.decorSolids.some((s) => s.id !== ignore && hit(s))) return false;
      // not on top of anyone
      const feet = [this.me.container, ...[...this.actors.values()].map((rm) => rm.container)].filter(Boolean);
      if (feet.some((c) => hit({ x: c.x - 6, y: c.y - 4, w: 12, h: 5 }))) return false;
    }
    return true;
  }

  moveGhost(pointer) {
    const deco = this.session.deco;
    const key = deco?.active && deco.holding;
    if (!key || !itemArt(key) || !fitsIn(key, this.decorPlace)) { if (this.ghost) { this.ghost.destroy(); this.ghost = null; } return; }
    const a = itemArt(key);
    const wp = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    // You point at the middle of the item; its anchor is at the bottom.
    let x = Math.round(wp.x), y = Math.round(wp.y - (a.oy + a.h / 2));
    const tank = this.decorOpts?.tanks?.[FURNITURE[key].place];
    if (tank) { const T = tank.rect; y = Phaser.Math.Clamp(Math.round(wp.y + a.h / 2), T.y + T.h - 5, T.y + T.h); } // tank things sit on the sand
    if (!this.ghost || this.ghost.itemKey !== key) {
      this.ghost?.destroy();
      this.ghost = this.add.image(0, 0, this.itemTexture(key)).setOrigin(0).setDepth(9500).setAlpha(0.75);
      this.ghost.itemKey = key;
    }
    const ok = this.canPlace(key, x, y, deco.moving);
    this.ghost.setPosition(x + a.ox, y + a.oy).setTint(ok ? 0xffffff : 0xff6f7f);
    this.ghost.spot = { x, y, ok };
  }

  decoTap(pointer) {
    const deco = this.session.deco, store = this.session.store;
    if (deco.holding && fitsIn(deco.holding, this.decorPlace)) {
      // Touch has no hover: the first tap shows where it would go, a second tap there places it.
      if (pointer.wasTouch) {
        const wp = this.cameras.main.getWorldPoint(pointer.x, pointer.y), last = this.touchPreview;
        if (!last || Math.hypot(wp.x - last.x, wp.y - last.y) > 8) {
          this.touchPreview = { x: wp.x, y: wp.y };
          this.moveGhost(pointer);
          if (!this.touchHinted) { this.touchHinted = true; this.session.ui.toast?.('Tap the same spot again to place it here.'); }
          return;
        }
        this.touchPreview = null;
      }
      this.moveGhost(pointer);
      const spot = this.ghost?.spot;
      if (!spot?.ok) return this.session.ui.toast?.('Not there: try a clear spot.');
      const id = deco.moving || `pl-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      const where = this.decorOpts?.tanks?.[FURNITURE[deco.holding].place] ? FURNITURE[deco.holding].place : this.decorPlace;
      store.put('placed', id, { item: deco.holding, place: where, x: spot.x, y: spot.y, by: this.session.profile.name || 'Someone' });
      deco.moving = null;
      if (available(store, deco.holding) <= 0) deco.holding = null; // keep going if you have more
      deco.changed?.();
      this.moveGhost(pointer);
      return;
    }
    // Pick up something you placed, to move it.
    const wp = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    let best = null;
    for (const [id, d] of this.placedImgs) {
      const b = d.img.getBounds();
      if (wp.x >= b.x && wp.x < b.right && wp.y >= b.y && wp.y < b.bottom && (!best || d.img.depth > best.d.img.depth)) best = { id, d };
    }
    if (!best) return;
    store.remove('placed', best.id);
    deco.holding = best.d.item;
    deco.moving = null;
    deco.changed?.();
    this.moveGhost(pointer);
  }

  /** A prompt chip whose text can change. Returns { chip, set(text) }. */
  makeDynamicPrompt(x, y, onTap) {
    const z = this.zoom;
    const t = this.uiText('', 15, { color: '#fff6ea' }).setOrigin(0.5, 0.5);
    const g = this.add.graphics();
    const chip = this.add.container(x, y, [g, t]).setDepth(9600).setVisible(false);
    (this.promptChips ||= []).push(chip);
    let shown = null;
    const set = (text) => {
      if (text === shown) return;
      shown = text;
      t.setText(forTouch(text));
      const w = t.width + 18 / z, h = t.height + 10 / z, a = 10 / z;
      g.clear().fillStyle(0x4a3a4f).fillRoundedRect(-w / 2, -h / 2, w, h, 8 / z).fillTriangle(-a / 2, h / 2, a / 2, h / 2, 0, h / 2 + a * 0.7);
      chip.setSize(w, h);
      if (!chip.input) chip.setInteractive({ useHandCursor: true }).on('pointerdown', () => onTap());
      else chip.input.hitArea.setTo(0, 0, w, h);
    };
    return { chip, set };
  }

  makePrompt(text, x, y, onTap) {
    const z = this.zoom;
    const t = this.uiText(forTouch(text), 15, { color: '#fff6ea' }).setOrigin(0.5, 0.5);
    const w = t.width + 18 / z, h = t.height + 10 / z, a = 10 / z;
    const g = this.add.graphics();
    g.fillStyle(0x4a3a4f).fillRoundedRect(-w / 2, -h / 2, w, h, 8 / z)
      .fillTriangle(-a / 2, h / 2, a / 2, h / 2, 0, h / 2 + a * 0.7);
    const chip = this.add.container(x, y, [g, t]).setDepth(9600).setVisible(false);
    chip.setSize(w, h).setInteractive({ useHandCursor: true }).on('pointerdown', () => onTap());
    (this.promptChips ||= []).push(chip);
    return chip;
  }

  /**
   * Keeps tap labels out from under the top bar: on a phone the bar covers the top of the
   * view, so a label there (the egg shrine's, the fireplace's) is nudged down just below it.
   * Each label keeps its own spot; this only adds the nudge.
   */
  keepPromptsClear() {
    const chips = this.promptChips;
    if (!chips?.length || typeof document === 'undefined') return;
    const now = performance.now();
    if (!this.hudCache || now - this.hudCache.at > 500) {
      const cv = this.game.canvas.getBoundingClientRect();
      const pills = [...document.querySelectorAll('.hud-top .pill')].map((e) => e.getBoundingClientRect()).filter((r) => r.width);
      // the menu down the right edge (landscape phones): labels move left, out from under it
      const bar = document.querySelector('.toolbar')?.getBoundingClientRect();
      const side = bar && bar.width && bar.height > bar.width ? bar : null;
      this.hudCache = { at: now, cv, pills, side };
    }
    const { cv, pills, side } = this.hudCache, cam = this.cameras.main;
    if (!cv.width || !pills.length) return;
    const k = (cv.width / this.scale.width) * cam.zoom; // screen px per world px
    for (const chip of chips) {
      if (!chip.visible || !chip.active) continue;
      if (chip.y !== chip.adjY) chip.homeY = chip.y; // moved by its owner since: that's its new spot
      if (chip.x !== chip.adjX) chip.homeX = chip.x;
      let left = cv.left + (chip.homeX - chip.width / 2 - cam.worldView.x) * k, right = left + chip.width * k;
      const sTop = cv.top + (chip.homeY - chip.height / 2 - cam.worldView.y) * k, sBot = sTop + chip.height * k;
      let shiftX = 0;
      if (side && right > side.left - 4 && left < side.right && sBot > side.top && sTop < side.bottom) shiftX = -(right - side.left + 6) / k;
      left += shiftX * k; right += shiftX * k;
      chip.x = chip.homeX + shiftX;
      chip.adjX = chip.x;
      const top = cv.top + (chip.homeY - chip.height / 2 - cam.worldView.y) * k;
      // the lowest bottom of any top-bar pill this label would sit under
      const under = pills.filter((r) => r.right > left && r.left < right).reduce((m, r) => Math.max(m, r.bottom), -Infinity);
      const push = under > top - 2 ? (under + 4 - top) / k : 0;
      chip.y = chip.homeY + push;
      chip.adjY = chip.y;
    }
  }

  /** Fade + zoom toward a point, then switch scene. */
  goTo(sceneKey, spawn, focus, extra) {
    if (this.leaving) return;
    this.leaving = true;
    this.session.sfx?.('door');
    const cam = this.cameras.main;
    if (focus) {
      cam.stopFollow();
      cam.pan(focus.x, focus.y, 450, 'Sine.easeInOut');
      cam.zoomTo(focus.zoom, 450, 'Sine.easeInOut');
    }
    cam.fadeOut(450, 74, 58, 79);
    cam.once('camerafadeoutcomplete', () => this.scene.start(sceneKey, { session: this.session, spawn, ...extra }));
  }
}
