import { WalkScene } from './WalkScene.js';
import { INTERIOR, buildInterior } from './interior.js';
import { gridToCanvas, petTexture } from './sprites.js';
import { addLighting } from './lighting.js';

const ZOOM = 7;
const FEET = { w: 10, h: 3 };
const PET_SPOTS = [[50, 60], [89, 62], [122, 70], [60, 90], [112, 90], [140, 62], [46, 72], [104, 52]];

let ROOM; // built once, shared by every visit
const room = () => (ROOM ||= buildInterior());

export class PetHouseScene extends WalkScene {
  constructor() { super('pethouse'); }

  create() {
    const r = room();
    this.room = r;
    if (!this.textures.exists('house_ground')) {
      this.textures.addCanvas('house_ground', gridToCanvas(r.ground, r.W, r.H));
      r.sprites.forEach((s, i) => this.textures.addCanvas(`house_obj_${i}`, gridToCanvas(s.pixels, s.w, s.h)));
    }
    this.add.image(0, 0, 'house_ground').setOrigin(0).setDepth(-1000);
    r.sprites.forEach((s, i) => this.add.image(s.x, s.y, `house_obj_${i}`).setOrigin(0).setDepth(s.depth));

    const cam = this.cameras.main;
    cam.setBounds(0, 0, r.W, r.H).setZoom(ZOOM).setRoundPixels(true).setBackgroundColor('#4a3a4f');
    cam.centerOn(r.W / 2, r.H / 2);
    cam.fadeIn(350, 74, 58, 79);

    this.setupWalk({ zoom: ZOOM, speed: 36, spawn: this.spawn || INTERIOR.SPAWN });
    this.updateLighting = addLighting(this, r.W, r.H, r.lights, { strength: { morning: 0.5, golden: 0.7, night: 0.6 } });

    const [sx, sy] = PET_SPOTS[0];
    this.pet = {
      sprite: this.add.image(sx, sy, petTexture(this, 'mochi')).setOrigin(0.5, 1),
      shadow: this.add.ellipse(sx + 1, sy, 11, 3, 0x3a2a5c, 0.3),
      slot: -1, target: { x: sx, y: sy },
    };

    this.makeShrinePrompt();

    this.input.on('pointerdown', (p, over) => {
      if (over.includes(this.shrinePrompt)) return;
      const wp = cam.getWorldPoint(p.x, p.y);
      const B = INTERIOR.BOUNDS, D = INTERIOR.DOOR;
      // Tapping the door mat walks out.
      if (wp.x >= D.x && wp.x < D.x + D.w && wp.y >= D.y) {
        this.moveTarget = { x: D.x + D.w / 2, y: B.y2 };
        this.wantsDoor = true;
        return;
      }
      this.moveTarget = { x: Phaser.Math.Clamp(wp.x, B.x1, B.x2), y: Phaser.Math.Clamp(wp.y, B.y1, B.y2) };
      this.wantsDoor = false;
    });
    for (const key of ['SPACE', 'E']) {
      this.keys[key].on('down', () => { if (!this.session.typing && this.nearShrine()) this.useShrine(); });
    }
  }

  // ---------- egg shrine ----------
  makeShrinePrompt() {
    const z = ZOOM;
    const t = this.uiText('Egg Shrine · coming soon', 15, { color: '#fff6ea' }).setOrigin(0.5, 0.5);
    const w = t.width + 18 / z, h = t.height + 10 / z;
    const g = this.add.graphics();
    g.fillStyle(0x4a3a4f).fillRoundedRect(-w / 2, -h / 2, w, h, 8 / z)
      .fillTriangle(-1.5, h / 2, 1.5, h / 2, 0, h / 2 + 1.5);
    this.shrinePrompt = this.add.container(INTERIOR.SHRINE.x, 13, [g, t]).setDepth(9600).setVisible(false);
    this.shrinePrompt.setSize(w, h).setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.useShrine());
  }

  nearShrine() {
    const c = this.me.container;
    return Phaser.Math.Distance.Between(c.x, c.y, INTERIOR.SHRINE.x, INTERIOR.SHRINE.y) < 18;
  }

  useShrine() {
    this.session.ui.toast?.('Hatching eggs arrives with the Pets update!');
  }

  // ---------- movement ----------
  free(x, y) {
    const B = INTERIOR.BOUNDS;
    if (x < B.x1 || x > B.x2 || y < B.y1 || y > B.y2) return false;
    const fx = x - FEET.w / 2, fy = y - FEET.h;
    return !this.room.solids.some((s) => fx < s.x + s.w && fx + FEET.w > s.x && fy < s.y + s.h && fy + FEET.h > s.y);
  }

  atDoor() {
    const c = this.me.container, D = INTERIOR.DOOR;
    return c.x >= D.x && c.x < D.x + D.w && c.y >= INTERIOR.BOUNDS.y2 - 0.5;
  }

  update(time, delta) {
    if (this.leaving) return;
    const { dy } = this.updateWalk(time, delta);
    this.updatePet(Math.min(delta, 100) / 1000);
    this.updateLighting();
    this.shrinePrompt.setVisible(this.nearShrine());
    if (this.atDoor() && (dy > 0 || (this.wantsDoor && !this.moveTarget))) {
      this.goTo('valley', { x: 240, y: 124 });
    }
  }

  // The pet picks a new spot every 4s from the shared clock, so both screens agree without sending anything.
  updatePet(dt) {
    const pet = this.pet;
    const slot = Math.floor(Date.now() / 4000);
    if (slot !== pet.slot) {
      pet.slot = slot;
      const r = Math.abs(Math.sin(slot * 12.9898) * 43758.5453) % 1;
      const [x, y] = PET_SPOTS[Math.floor(r * PET_SPOTS.length)];
      pet.target = { x, y };
    }
    const s = pet.sprite;
    const tx = pet.target.x - s.x, ty = pet.target.y - s.y;
    const d = Math.hypot(tx, ty);
    if (d > 0.5) {
      const step = Math.min(d, 16 * dt);
      s.x += (tx / d) * step;
      s.y += (ty / d) * step;
      if (Math.abs(tx) > 0.5) s.setFlipX(tx < 0);
      s.setScale(1, 1 + Math.sin(this.time.now / 90) * 0.06);
    } else {
      s.setScale(1, 1 + Math.sin(this.time.now / 400) * 0.04);
    }
    s.setDepth(s.y);
    pet.shadow.setPosition(s.x + 1, s.y).setDepth(s.y - 0.5);
  }
}
