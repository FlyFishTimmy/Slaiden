import { WalkScene } from './WalkScene.js';
import { petTexture } from './sprites.js';

// Interim Pet House interior (the room from step 1) until the interior gets its own design.
const W = 480, H = 320, FLOOR_Y = 140;
const ZOOM = 4;
const BOUNDS = { x1: 12, x2: W - 12, y1: FLOOR_Y + 12, y2: H - 6 };
const FEET = { w: 10, h: 3 };
const MAT = { x: 216, y: 300, w: 48, h: 20 }; // walk down onto it to go outside

const C = {
  outline: 0x4a3a4f, wall: 0xfde4e1, wallStripe: 0xfad7d3, floor: 0xf2c9a5, floorLine: 0xe2b48c,
  window: 0xcfeefe, rug: 0xff9fb2, rugInner: 0xffb8c6, wood: 0xb8836a, woodDark: 0x96664f,
  mint: 0xb8e3d0, leaf: 0x6cc4a1, pot: 0xff8fab, cream: 0xfff6ea, mat: 0x8fb8ff, book: [0x8fb8ff, 0xffd27f, 0xff8fab, 0xb9a8e6],
};

const SOLIDS = [
  { x: 24, y: FLOOR_Y, w: 72, h: 14 },   // bookshelf
  { x: 296, y: FLOOR_Y, w: 28, h: 12 },  // plant
  { x: 372, y: FLOOR_Y, w: 86, h: 40 },  // bed
];
const PET_SPOTS = [[150, 200], [240, 235], [330, 210], [200, 280], [300, 280], [110, 250], [400, 250], [260, 180]];
const inRect = (x, y, r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;

export class PetHouseScene extends WalkScene {
  constructor() { super('pethouse'); }

  create() {
    this.drawRoom();
    const cam = this.cameras.main;
    cam.setBounds(0, 0, W, H).setZoom(ZOOM).setRoundPixels(true).setBackgroundColor('#4a3a4f');
    cam.fadeIn(350, 74, 58, 79);

    this.setupWalk({ zoom: ZOOM, speed: 60, spawn: this.spawn || { x: 240, y: 296 } });
    cam.startFollow(this.me.container, true, 0.12, 0.12, 0, 8);

    this.pet = { sprite: this.add.image(PET_SPOTS[0][0], PET_SPOTS[0][1], petTexture(this, 'mochi')).setOrigin(0.5, 1), slot: -1, target: { x: 0, y: 0 } };

    this.input.on('pointerdown', (p) => {
      const wp = cam.getWorldPoint(p.x, p.y);
      this.moveTarget = { x: Phaser.Math.Clamp(wp.x, BOUNDS.x1, BOUNDS.x2), y: Phaser.Math.Clamp(wp.y, BOUNDS.y1, BOUNDS.y2) };
    });
  }

  free(x, y) {
    if (x < BOUNDS.x1 || x > BOUNDS.x2 || y < BOUNDS.y1 || y > BOUNDS.y2) return false;
    const fx = x - FEET.w / 2, fy = y - FEET.h;
    return !SOLIDS.some((s) => fx < s.x + s.w && fx + FEET.w > s.x && fy < s.y + s.h && fy + FEET.h > s.y);
  }

  update(time, delta) {
    if (this.leaving) return;
    const { dy } = this.updateWalk(time, delta);
    this.updatePet(Math.min(delta, 100) / 1000);
    const c = this.me.container;
    if (dy > 0 && inRect(c.x, c.y, MAT) && c.y >= BOUNDS.y2 - 1) {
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
    if (d > 1) {
      const step = Math.min(d, 30 * dt);
      s.x += (tx / d) * step;
      s.y += (ty / d) * step;
      s.setFlipX(tx < 0);
      s.setScale(1, 1 + Math.sin(this.time.now / 90) * 0.06);
    } else {
      s.setScale(1, 1 + Math.sin(this.time.now / 400) * 0.04);
    }
    s.setDepth(s.y);
  }

  drawRoom() {
    const g = this.add.graphics().setDepth(-1000);
    g.fillStyle(C.wall).fillRect(0, 0, W, FLOOR_Y);
    g.fillStyle(C.wallStripe);
    for (let x = 20; x < W; x += 40) g.fillRect(x, 0, 20, FLOOR_Y);
    g.fillStyle(C.floor).fillRect(0, FLOOR_Y, W, H - FLOOR_Y);
    g.fillStyle(C.floorLine);
    for (let y = FLOOR_Y + 24; y < H; y += 24) g.fillRect(0, y, W, 2);
    g.fillStyle(C.outline).fillRect(0, FLOOR_Y - 2, W, 4);

    // window
    g.fillStyle(C.outline).fillRect(196, 36, 88, 64);
    g.fillStyle(C.window).fillRect(200, 40, 80, 56);
    g.fillStyle(0xffffff).fillRect(206, 46, 14, 6).fillRect(250, 56, 18, 6);
    g.fillStyle(C.outline).fillRect(238, 40, 4, 56).fillRect(200, 66, 80, 3);

    // rug
    g.fillStyle(C.outline).fillEllipse(240, 236, 228, 82);
    g.fillStyle(C.rug).fillEllipse(240, 236, 220, 74);
    g.fillStyle(C.rugInner).fillEllipse(240, 236, 160, 46);

    // doormat (exit)
    g.fillStyle(C.outline).fillRect(MAT.x - 2, MAT.y, MAT.w + 4, H - MAT.y);
    g.fillStyle(C.mat).fillRect(MAT.x, MAT.y + 2, MAT.w, H - MAT.y - 2);
    g.fillStyle(C.cream);
    for (let x = MAT.x + 4; x < MAT.x + MAT.w - 2; x += 6) g.fillRect(x, MAT.y + 6, 3, 3);

    // bookshelf
    const s = this.add.graphics().setDepth(FLOOR_Y + 14);
    s.fillStyle(C.outline).fillRect(22, 58, 76, 96);
    s.fillStyle(C.wood).fillRect(26, 62, 68, 88);
    for (let row = 0; row < 3; row++) {
      const y = 66 + row * 28;
      s.fillStyle(C.woodDark).fillRect(26, y + 22, 68, 4);
      for (let i = 0; i < 6; i++) {
        s.fillStyle(C.book[(i + row) % 4]).fillRect(30 + i * 10, y + 4 + (i % 2) * 3, 8, 18 - (i % 2) * 3);
      }
    }

    // plant
    const p = this.add.graphics().setDepth(FLOOR_Y + 12);
    p.fillStyle(C.outline).fillEllipse(310, 112, 34, 48);
    p.fillStyle(C.leaf).fillEllipse(310, 112, 28, 42);
    p.fillStyle(C.outline).fillRect(298, 128, 24, 24);
    p.fillStyle(C.pot).fillRect(301, 131, 18, 18);

    // bed
    const b = this.add.graphics().setDepth(FLOOR_Y + 40);
    b.fillStyle(C.outline).fillRect(370, 104, 90, 78);
    b.fillStyle(C.wood).fillRect(374, 108, 82, 24);
    b.fillStyle(C.mint).fillRect(374, 128, 82, 50);
    b.fillStyle(C.outline).fillRect(380, 132, 30, 18);
    b.fillStyle(C.cream).fillRect(382, 134, 26, 14);
  }
}
