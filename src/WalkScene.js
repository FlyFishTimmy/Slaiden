import { playerTextures } from './sprites.js';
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
    this.wantsDoor = false;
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
    const ui = this.add.container(x, y - 16, [label]).setDepth(UI_DEPTH);
    return { container, sprite, label, ui, textures, name: look.name, moving: false, target: null, bubbleObj: null };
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
      a.ui.setPosition(a.container.x, a.container.y - 16);
      const stepFrame = a.moving && Math.floor(time / 140) % 2 === 1;
      a.sprite.setTexture(a.textures[stepFrame ? 1 : 0]);
      a.sprite.y = a.moving ? -Math.abs(Math.sin(time / 140 * Math.PI / 2)) : 0;
    }
    this.publish();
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
    const t = this.uiText('', 12, { color: '#4a3a4f' }).setOrigin(0.5, 1);
    const bg = this.add.graphics();
    const tag = this.add.container(0, 0, [bg, t]).setDepth(UI_DEPTH).setVisible(false);
    (this.animalTags ||= []).push({ sprite, tag, t, bg, name, shown: null });
  }

  updateAnimalTags() {
    const z = this.zoom, me = this.me.container;
    for (const a of this.animalTags || []) {
      const near = Phaser.Math.Distance.Between(me.x, me.y, a.sprite.x, a.sprite.y) < 22;
      const show = !this.frozen && (near || a.sprite.hovered);
      a.tag.setVisible(show);
      if (!show) continue;
      const name = String(a.name() || '').slice(0, 24);
      if (name !== a.shown) {
        a.shown = name;
        a.t.setText(name);
        const w = a.t.width + 10 / z, h = a.t.height + 4 / z;
        a.bg.clear().fillStyle(CREAM, 0.95).fillRoundedRect(-w / 2, -h, w, h, 5 / z).lineStyle(1.5 / z, INK).strokeRoundedRect(-w / 2, -h, w, h, 5 / z);
        a.t.setY(-2 / z);
      }
      a.tag.setPosition(a.sprite.x, a.sprite.y - a.sprite.height - 1);
    }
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
