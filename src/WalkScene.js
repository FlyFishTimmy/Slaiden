import { playerTextures, petTexture, sparkleTexture } from './sprites.js';
import { resolveBuddies, ownedPets } from './buddies.js';
import { PIECES, ownsPiece, pieceTexture } from './decor.js';
import { openAnimalCard } from './cards.js';

const EMOTES = { ONE: '♥', TWO: '♪', THREE: 'zzz', FOUR: '!' };
const INK = 0x4a3a4f, CREAM = 0xfff6ea, SHADOW = 0x3a2a5c;
const UI_DEPTH = 9500; // name tags and bubbles sit above the lighting pass

/**
 * Shared base for any place the two of you can walk around in: local
 * movement + collision, remote players, name tags, bubbles and networking.
 * Subclasses call setupWalk() in create() and updateWalk() in update(), and
 * implement free(x, y).
 */
export class WalkScene extends Phaser.Scene {
  init(data) {
    this.session = data.session;
    this.spawn = data.spawn;
    // Phaser reuses scene objects between visits, so reset per-visit flags.
    this.leaving = false;
    this.animalTags = [];
    this.decorPlace = null;
    this.nextPosSave = 0;
    this.wantsDoor = false;
    this.wantsHome = false;
  }

  setupWalk({ zoom, speed, spawn }) {
    this.zoom = zoom;
    this.speed = speed;
    this.actors = new Map();
    this.moveTarget = null;

    const { session } = this;
    session.setPlace(this.scene.key);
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

    this.dirty = true;
    this.publish(true);
  }

  // ---------- networking ----------
  publish(force = false) {
    if (!force && !this.dirty) return;
    const c = this.me.container;
    const sent = this.session.publish({
      scene: this.scene.key, x: Math.round(c.x), y: Math.round(c.y),
      flip: this.me.sprite.flipX, moving: this.me.moving,
      ...(this.extraState ? this.extraState() : {}),
    }, force);
    if (sent) this.dirty = false;
  }

  syncRemotes() {
    for (const [id, st] of this.session.remotes) {
      const here = st.scene === this.scene.key;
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
      actor.sprite.setFlipX(!!st.flip);
      if (actor.name !== st.name) { actor.name = st.name; actor.label.setText(st.name || ''); }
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
    return { container, sprite, label, ui, textures, lift, name: look.name, moving: false, target: null, bubbleObj: null };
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
    }
    this.publish();
    // Remember where you are, so a reload puts you back here.
    if (time > (this.nextPosSave || 0) && this.session.code) {
      this.nextPosSave = time + 2000;
      try { localStorage.setItem(`slaiden.pos.${this.session.code}`, JSON.stringify({ scene: this.scene.key, x: Math.round(this.me.container.x), y: Math.round(this.me.container.y) })); } catch { /* ignore */ }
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
      if (!this.frozen) openAnimalCard(this.session, type, id);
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
  setupCompanions(homeMover) {
    this.companions = new Map(); // petId -> { sprite, shadow, species }
    this.homeMover = homeMover;
  }

  updateCompanions(time, dt) {
    const walking = resolveBuddies(this.session);
    const keep = new Set();
    ownedPets(this.session.store).forEach((pet, i) => {
      const who = walking.get(pet.id);
      const leader = who === 'me' ? this.me : who ? this.actors.get(who) : null;
      if (!leader && (who || !this.homeMover)) return; // walking somewhere else, or at home
      keep.add(pet.id);
      let c = this.companions.get(pet.id);
      const look = `${pet.species}:${!!pet.shiny}`;
      if (c && c.species !== look) { this.dropCompanion(pet.id); c = null; }
      if (!c) {
        const at = leader ? { x: leader.container.x - 11, y: leader.container.y + 2 } : this.homeSpot?.(i) || { x: 0, y: 0 };
        c = {
          species: look,
          sparkly: pet.shiny || pet.rarity === 'Epic' || pet.rarity === 'Legendary',
          nextSparkle: 0,
          sprite: this.add.image(at.x, at.y, petTexture(this, pet.species, !!pet.shiny)).setOrigin(0.5, 1),
          shadow: this.add.ellipse(at.x + 1, at.y, 11, 3, SHADOW, 0.3),
          home: { slot: -1, target: { ...at }, path: [] },
        };
        this.makeAnimal(c.sprite, 'pets', pet.id, () => this.session.store.get('pets', pet.id)?.name);
        this.companions.set(pet.id, c);
      }
      if (leader) this.followLeader(c, leader, time, dt);
      else this.homeMover(c, i, time, dt);
      const s = c.sprite;
      s.setDepth(s.y);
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
  followLeader(c, leader, time, dt) {
    const m = c.sprite, L = leader.container;
    const side = leader.sprite.flipX ? 1 : -1; // stay behind them
    const tx = L.x + side * 11, ty = L.y + 2;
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

  // ---------- things you've built or bought, shown where they belong ----------
  setupDecor(place) {
    this.decorPlace = place;
    this.decorImgs = new Map(); // id -> { img, glow }
    this.decorSolids = [];
    this.decorSig = null;
  }

  updateDecor() {
    if (!this.decorPlace) return;
    const store = this.session.store;
    const owned = Object.keys(PIECES).filter((id) => PIECES[id].place === this.decorPlace && ownsPiece(store, id));
    const sig = owned.join(',');
    if (sig === this.decorSig) return;
    this.decorSig = sig;
    for (const [id, d] of this.decorImgs) if (!owned.includes(id)) { d.img.destroy(); d.glow?.destroy(); this.decorImgs.delete(id); }
    this.decorSolids = [];
    for (const id of owned) {
      const p = PIECES[id];
      if (!this.decorImgs.has(id)) {
        const img = this.add.image(p.x, p.by, pieceTexture(this, id)).setOrigin(0.5, 1).setDepth(p.depthOverride ?? p.by);
        const glow = p.glow && this.textures.exists('light_glow')
          ? this.add.image(p.x + p.glow[0], p.by + p.glow[1], 'light_glow').setDisplaySize(p.glow[2], p.glow[2]).setBlendMode(Phaser.BlendModes.ADD).setDepth(9003).setAlpha(0.5)
          : null;
        this.decorImgs.set(id, { img, glow });
        if (this.decorSig !== null && this.time) this.tweens.add({ targets: img, scaleY: { from: 0.2, to: 1 }, duration: 380, ease: 'Back.Out' });
      }
      for (const s of p.solids || []) this.decorSolids.push({ x: p.x + s.dx, y: p.by + s.dy, w: s.w, h: s.h });
    }
  }

  /** True if a feet box overlaps something you've built. */
  decorBlocked(fx, fy, fw, fh) {
    return (this.decorSolids || []).some((s) => fx < s.x + s.w && fx + fw > s.x && fy < s.y + s.h && fy + fh > s.y);
  }

  /** A prompt chip whose text can change. Returns { chip, set(text) }. */
  makeDynamicPrompt(x, y, onTap) {
    const z = this.zoom;
    const t = this.uiText('', 15, { color: '#fff6ea' }).setOrigin(0.5, 0.5);
    const g = this.add.graphics();
    const chip = this.add.container(x, y, [g, t]).setDepth(9600).setVisible(false);
    let shown = null;
    const set = (text) => {
      if (text === shown) return;
      shown = text;
      t.setText(text);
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
    const t = this.uiText(text, 15, { color: '#fff6ea' }).setOrigin(0.5, 0.5);
    const w = t.width + 18 / z, h = t.height + 10 / z, a = 10 / z;
    const g = this.add.graphics();
    g.fillStyle(0x4a3a4f).fillRoundedRect(-w / 2, -h / 2, w, h, 8 / z)
      .fillTriangle(-a / 2, h / 2, a / 2, h / 2, 0, h / 2 + a * 0.7);
    const chip = this.add.container(x, y, [g, t]).setDepth(9600).setVisible(false);
    chip.setSize(w, h).setInteractive({ useHandCursor: true }).on('pointerdown', () => onTap());
    return chip;
  }

  /** Fade + zoom toward a point, then switch scene. */
  goTo(sceneKey, spawn, focus) {
    if (this.leaving) return;
    this.leaving = true;
    const cam = this.cameras.main;
    if (focus) {
      cam.stopFollow();
      cam.pan(focus.x, focus.y, 450, 'Sine.easeInOut');
      cam.zoomTo(focus.zoom, 450, 'Sine.easeInOut');
    }
    cam.fadeOut(450, 74, 58, 79);
    cam.once('camerafadeoutcomplete', () => this.scene.start(sceneKey, { session: this.session, spawn }));
  }
}
