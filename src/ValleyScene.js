import { WalkScene } from './WalkScene.js';
import { buildWorld } from './world.js';
import { gridToCanvas, petTexture, heartBubbleTexture, PETS } from './sprites.js';
import { addLighting } from './lighting.js';
import { Fishing } from './fishing.js';

export const VALLEY_W = 312;
export const VALLEY_H = 192;
export const VALLEY_ZOOM = 4;

let WORLD; // built once, shared by every visit
const world = () => (WORLD ||= buildWorld());

// Collision for things the handoff draws but doesn't list as solid (native px, feet coordinates).
const EXTRA_SOLIDS = [
  { x: 26, y: 84, w: 64, h: 26 },   // cottage
  { x: 198, y: 92, w: 84, h: 26 },  // pet house
  { x: 71, y: 109, w: 5, h: 4 },    // mailbox
  { x: 151, y: 154, w: 16, h: 8 },  // bench
  { x: 49, y: 143, w: 6, h: 4 },    // garden sign
  { x: 4, y: 126, w: 44, h: 5 },    // garden fence (top)
  { x: 45, y: 126, w: 4, h: 53 },   // garden fence (side)
  { x: 236, y: 132, w: 24, h: 5 },  // pet yard fence, left of gate
  { x: 276, y: 132, w: 36, h: 5 },  // pet yard fence, right of gate
  { x: 235, y: 132, w: 4, h: 64 },  // pet yard fence (side)
];
const DOCK = { x: 120, y: 144, w: 14, h: 34 };
const DOOR = { x: 228, y: 94, w: 24, h: 24 };      // the Pet House barn door (tap target)
const DOOR_ZONE = { x: 229, y: 116, w: 22, h: 10 }; // stand here to go in
const FEET = { w: 10, h: 3 };
const DOCK_END = { x: 120, y: 164, w: 14, h: 15 }; // stand here to fish
const LIGHTS = [[39, 93, 16], [77, 93, 16], [212, 101, 14], [268, 101, 14], [240, 38, 18], [133, 87, 16], [165, 87, 16]];

const inRect = (x, y, r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;

export class ValleyScene extends WalkScene {
  constructor() { super('valley'); }

  create() {
    const w = world();
    this.world = w;
    this.solids = [...w.solids, ...EXTRA_SOLIDS];

    if (!this.textures.exists('valley_ground')) {
      this.textures.addCanvas('valley_ground', gridToCanvas(w.ground, w.W, w.H));
      w.sprites.forEach((s, i) => this.textures.addCanvas(`valley_obj_${i}`, gridToCanvas(s.pixels, s.w, s.h)));
    }
    this.add.image(0, 0, 'valley_ground').setOrigin(0).setDepth(-1000);
    w.sprites.forEach((s, i) => this.add.image(s.x, s.y, `valley_obj_${i}`).setOrigin(0).setDepth(s.depth));

    const cam = this.cameras.main;
    cam.setBounds(0, 0, VALLEY_W, VALLEY_H).setZoom(VALLEY_ZOOM).setRoundPixels(true);
    cam.centerOn(VALLEY_W / 2, VALLEY_H / 2);
    cam.fadeIn(350, 74, 58, 79);

    this.setupWalk({ zoom: VALLEY_ZOOM, speed: 48, spawn: this.spawn || { x: 148 + Math.round(Math.random() * 16 - 8), y: 134 } });

    this.makePets();
    this.makeDoorPrompt();
    this.fishing = new Fishing(this);
    this.extraState = () => this.fishing.publicState();
    this.dockPrompt = this.makePrompt('Dock · Space to fish', 127, 141, () => this.useDock());
    this.events.once('shutdown', () => this.fishing.cancel());
    this.updateLighting = addLighting(this, VALLEY_W, VALLEY_H, LIGHTS);

    this.input.on('pointerdown', (p, over) => {
      if (over.includes(this.doorPrompt) || over.includes(this.dockPrompt) || (!this.fishing.active && over.some((o) => o.isAnimal))) return;
      if (this.fishing.active) return this.fishing.press(); // a tap anywhere reels in
      this.path = null;
      const wp = cam.getWorldPoint(p.x, p.y);
      if (inRect(wp.x, wp.y, DOCK) || inRect(wp.x, wp.y, DOCK_END)) { this.useDock(); return; }
      if (inRect(wp.x, wp.y, DOOR) || inRect(wp.x, wp.y, DOOR_ZONE)) {
        this.moveTarget = { x: 240, y: 121 };
        this.wantsDoor = true;
      } else {
        this.moveTarget = { x: Phaser.Math.Clamp(wp.x, 4, VALLEY_W - 4), y: Phaser.Math.Clamp(wp.y, 8, VALLEY_H - 1) };
        this.wantsDoor = false;
      }
    });
    for (const key of ['SPACE', 'E']) {
      this.keys[key].on('down', () => {
        if (this.session.typing) return;
        if (this.atDoor()) this.enterPetHouse();
        else if (this.fishing.active || this.atDock()) this.fishing.press();
      });
    }
  }

  // ---------- pets ----------
  makePets() {
    const at = (id, x, y) => this.add.image(x, y, petTexture(this, id)).setOrigin(0.5, 1).setDepth(y);
    const shadow = (x, y) => this.add.ellipse(x + 1, y, 11, 3, 0x3a2a5c, 0.3).setDepth(y - 0.5);
    // Mochi follows whichever of you has the lowest id, so it's the same on both screens.
    this.mochi = { sprite: at('mochi', 128, 144), shadow: shadow(128, 144) };
    // Yard pets idle in place (they become real, collectable pets in the Pets step).
    this.yardPets = [['pip', 258, 160], ['bun', 290, 151], ['ember', 272, 180]].map(([id, x, y], i) => {
      shadow(x, y);
      return { sprite: at(id, x, y), phase: i * 1.7 };
    });
    this.bunHeart = this.add.image(288, 137, heartBubbleTexture(this)).setOrigin(0.5, 1).setDepth(9500);
    this.makeAnimal(this.mochi.sprite, 'pets', 'mochi', () => this.session.store.get('pets', 'mochi')?.name);
    ['pip', 'bun', 'ember'].forEach((id, i) => this.makeAnimal(this.yardPets[i].sprite, 'visitor', id, () => `${PETS[id].name} · visitor`));
  }

  updatePets(time, dt) {
    const players = this.playersHere();
    const leader = players[0][1];
    const m = this.mochi.sprite;
    const side = leader === this.me.container ? (this.me.sprite.flipX ? 1 : -1) : -1;
    const tx = leader.x + side * 11, ty = leader.y + 2;
    const dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy);
    if (d > 6) {
      const step = Math.min(d - 5, (d > 40 ? 80 : 46) * dt);
      m.x += (dx / d) * step; m.y += (dy / d) * step;
      if (Math.abs(dx) > 1) m.setFlipX(dx < 0);
      m.setScale(1, 1 + Math.sin(time / 80) * 0.07);
    } else {
      m.setScale(1, 1 + Math.sin(time / 380) * 0.04);
    }
    m.setDepth(m.y);
    this.mochi.shadow.setPosition(m.x + 1, m.y).setDepth(m.y - 0.5);

    for (const p of this.yardPets) p.sprite.setScale(1, 1 + Math.sin(time / 420 + p.phase) * 0.05);
    const beat = (time / 1000) % 5;
    this.bunHeart.setVisible(beat < 3).setY(137 - (beat < 3 ? Math.sin(beat * 2) * 1 : 0));
  }

  // ---------- door ----------
  makeDoorPrompt() {
    const z = VALLEY_ZOOM;
    const t = this.uiText('Pet House · tap to enter', 14, { color: '#fff6ea' }).setOrigin(0.5, 0.5);
    const w = t.width + 16 / z, h = t.height + 8 / z;
    const g = this.add.graphics();
    g.fillStyle(0x4a3a4f).fillRoundedRect(-w / 2, -h / 2, w, h, 8 / z)
      .fillTriangle(-3, h / 2, 3, h / 2, 0, h / 2 + 3);
    this.doorPrompt = this.add.container(240, 72, [g, t]).setDepth(9600).setVisible(false);
    this.doorPrompt.setSize(w, h).setInteractive({ useHandCursor: true }).on('pointerdown', (p, lx, ly, e) => {
      e.stopPropagation();
      this.atDoor() ? this.enterPetHouse() : ((this.moveTarget = { x: 240, y: 121 }), (this.wantsDoor = true));
    });
  }

  atDock() {
    const c = this.me.container;
    return inRect(c.x, c.y, DOCK_END);
  }

  useDock() {
    if (this.atDock()) this.fishing.press();
    else this.walkPath([{ x: 127, y: 147 }, { x: 127, y: 172 }]);
  }

  atDoor() {
    const c = this.me.container;
    return inRect(c.x, c.y, DOOR_ZONE);
  }

  enterPetHouse() {
    this.goTo('pethouse', null, { x: 240, y: 104, zoom: 7 });
  }

  // ---------- collision ----------
  free(x, y) {
    const w = this.world;
    if (x < 4 || x > VALLEY_W - 4 || y < 8 || y > VALLEY_H - 1) return false;
    const fx = x - FEET.w / 2, fy = y - FEET.h;
    for (const s of this.solids) {
      if (fx < s.x + s.w && fx + FEET.w > s.x && fy < s.y + s.h && fy + FEET.h > s.y) return false;
    }
    // Cliff face: only the stairs go through it.
    for (const sx of [fx, x, fx + FEET.w]) {
      const top = w.cliffTop(Math.floor(sx));
      const onStairs = sx > w.ST0 + 1 && sx < w.ST1 - 1;
      if (!onStairs && y >= top - 1 && y <= top + w.FACE + 2) return false;
    }
    // Pond (the dock is walkable).
    const p = w.pond, ex = (x - p.x) / (p.rx + 1), ey = (y - p.y) / (p.ry + 1);
    if (ex * ex + ey * ey < 1 && !inRect(x, y, DOCK)) return false;
    return true;
  }

  update(time, delta) {
    if (this.leaving) return;
    const { dy } = this.updateWalk(time, delta);
    this.updatePets(time, Math.min(delta, 100) / 1000);
    this.updateAnimalTags();
    this.updateLighting();
    if (this.me.moving && this.fishing.active) this.fishing.cancel();
    this.fishing.update(time);
    this.dockPrompt.setVisible(!this.fishing.active && Phaser.Math.Distance.Between(this.me.container.x, this.me.container.y, 127, 170) < 18);

    const near = this.atDoor() || Phaser.Math.Distance.Between(this.me.container.x, this.me.container.y, 240, 121) < 26;
    this.doorPrompt.setVisible(near);
    if (this.atDoor() && (dy < 0 || (this.wantsDoor && !this.moveTarget))) this.enterPetHouse();
  }
}
