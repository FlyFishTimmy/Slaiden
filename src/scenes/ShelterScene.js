// Inside the animal shelter: today's animals each have a cosy bed and a little
// note on a stand. Walk up to one (or tap it) to read about them and adopt.

import { WalkScene } from './WalkScene.js';
import { gridToCanvas, petTexture, sparkleTexture } from '../art/sprites.js';
import { addLighting } from '../core/lighting.js';
import { todayKey } from '../core/catalog.js';
import { isAdopted } from '../pets/shelter.js';

const ZOOM = 7;
export const SHELTER_IN = {
  W: 200, H: 110,
  BEDS: [{ x: 36, y: 74 }, { x: 78, y: 74 }, { x: 122, y: 74 }, { x: 164, y: 74 }],
  DESK: { x: 30, y: 96 },
  DOOR: { x: 90, y: 104, w: 20 },
  SPAWN: { x: 100, y: 100 },
  BOUNDS: { x1: 8, x2: 192, y1: 66, y2: 106 },
};

let ART;
function buildRoom() {
  const { W, H, BEDS } = SHELTER_IN;
  const G = new Array(W * H).fill(null);
  let seed = 99;
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const px = (x, y, c) => { x = Math.floor(x); y = Math.floor(y); if (c && x >= 0 && y >= 0 && x < W && y < H) G[y * W + x] = c; };
  const rect = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(x + i, y + j, c); };
  const ell = (cx, cy, rx, ry, c) => { for (let y = Math.floor(cy - ry - 1); y <= cy + ry; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx; x++) { const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry; if (dx * dx + dy * dy <= 1) px(x, y, c); } };

  // wall: warm peach with paw prints; floor: honey planks
  for (let y = 0; y < 62; y++) for (let x = 0; x < W; x++) px(x, y, y > 48 ? '#f6d9c4' : '#fde8d8');
  for (let y = 6; y < 46; y += 12) for (let x = (y / 12 % 2) * 10 + 6; x < W; x += 20) { px(x, y, '#f4c9b5'); px(x + 2, y, '#f4c9b5'); px(x - 1, y + 2, '#f4c9b5'); px(x + 3, y + 2, '#f4c9b5'); rect(x, y + 2, 3, 2, '#f4c9b5'); }
  rect(0, 48, W, 1, '#e8b9a0'); rect(0, 62, W, 2, '#c48a6a');
  for (let y = 64; y < H; y++) for (let x = 0; x < W; x++) px(x, y, (y - 64) % 7 === 6 ? '#b8834e' : (x + Math.floor((y - 64) / 7) * 17) % 29 === 0 ? '#b8834e' : rnd() < 0.07 ? '#e0a96a' : '#eab47a');
  rect(0, 64, W, 1, '#9a6a3c');
  // a big rug and the door mat
  ell(100, 90, 60, 11, '#ffb3c0'); ell(100, 90, 56, 9, '#ffd6df'); ell(100, 90, 46, 6, '#ffb3c0');
  rect(SHELTER_IN.DOOR.x, 104, SHELTER_IN.DOOR.w, 6, '#b8e3d0'); rect(SHELTER_IN.DOOR.x + 2, 105, SHELTER_IN.DOOR.w - 4, 4, '#dff5ea');
  // framed pictures of animals that found homes
  for (const [fx, c] of [[14, '#ffd27f'], [58, '#b8e3d0'], [140, '#b9a8e6'], [180, '#ff9fb2']]) {
    rect(fx - 6, 14, 12, 12, '#8a5a3c'); rect(fx - 5, 15, 10, 10, c); ell(fx, 22, 3, 3, '#fff6ea'); px(fx - 1, 21, '#4a3a4f'); px(fx + 1, 21, '#4a3a4f'); px(fx - 3, 19, '#fff6ea'); px(fx + 3, 19, '#fff6ea');
  }
  // a banner: "Today's friends"
  rect(74, 8, 52, 12, '#ff8fab'); rect(74, 8, 52, 1, '#ffd6df'); rect(74, 19, 52, 1, '#c0607e');
  for (let x = 74; x < 126; x += 4) { px(x, 20, '#ff8fab'); px(x + 1, 21, '#ff8fab'); }
  // beds: round cushions in a row, each with a note stand
  for (const [i, b] of BEDS.entries()) {
    const c = ['#8fb8ff', '#ffd27f', '#b8e3d0', '#ff9fb2'][i];
    ell(b.x, b.y - 2, 13, 4.5, '#8a5a3c'); ell(b.x, b.y - 2.5, 12, 3.8, c); ell(b.x, b.y - 2, 9, 2.4, '#fff6ea');
    rect(b.x + 13, b.y - 14, 2, 12, '#8a5a3c');
    rect(b.x + 10, b.y - 20, 8, 7, '#fff6ea'); rect(b.x + 10, b.y - 20, 8, 1, '#e3cfc6'); rect(b.x + 11, b.y - 18, 5, 1, '#b5a59a'); rect(b.x + 11, b.y - 16, 4, 1, '#b5a59a'); px(b.x + 14, b.y - 21, '#ff6f8f');
  }
  // the keeper's desk
  const D = SHELTER_IN.DESK;
  rect(D.x - 14, D.y - 10, 28, 10, '#b8743c'); rect(D.x - 14, D.y - 10, 28, 2, '#d29d66'); rect(D.x - 14, D.y - 1, 28, 1, '#8a5432');
  rect(D.x + 4, D.y - 14, 6, 4, '#fff6ea'); rect(D.x - 10, D.y - 13, 5, 3, '#ffb3c0');
  return { W, H, ground: G, lights: [[36, 40, 16], [100, 40, 18], [164, 40, 16]] };
}
const room = () => (ART ||= buildRoom());

export class ShelterScene extends WalkScene {
  constructor() { super('shelterhouse'); }

  create() {
    const r = room();
    this.room = { ...r, solids: [{ x: SHELTER_IN.DESK.x - 14, y: SHELTER_IN.DESK.y - 4, w: 28, h: 4 }] };
    if (!this.textures.exists('shelter_ground')) this.textures.addCanvas('shelter_ground', gridToCanvas(r.ground, r.W, r.H));
    this.add.image(0, 0, 'shelter_ground').setOrigin(0).setDepth(-1000);
    const cam = this.cameras.main;
    cam.setBounds(0, 0, r.W, r.H).setZoom(ZOOM).setRoundPixels(true).setBackgroundColor('#4a3a4f');
    cam.fadeIn(350, 74, 58, 79);
    this.setupWalk({ zoom: ZOOM, speed: 36, spawn: this.spawn || SHELTER_IN.SPAWN });
    cam.centerOn(this.me.container.x, this.me.container.y);
    cam.startFollow(this.me.container, true, 0.12, 0.12);
    this.updateLighting = addLighting(this, r.W, r.H, r.lights, { strength: { morning: 0.5, golden: 0.7, night: 0.6 } });
    this.setupCompanions(null);

    // the keeper: a hamster in a little apron
    const D = SHELTER_IN.DESK;
    this.keeper = this.add.image(D.x - 2, D.y - 9, petTexture(this, 'hamster', false, { coat: 0, extra: 'scarf' })).setOrigin(0.5, 1).setDepth(D.y - 9);
    this.uiText('Hazel', 12, { color: '#4a3a4f', backgroundColor: '#fff6ea', padding: { x: 3 / ZOOM, y: 1 / ZOOM } }).setOrigin(0.5, 1).setPosition(D.x - 2, D.y - 22).setDepth(9500);
    this.title = this.uiText('', 12, { color: '#fff6ea' }).setOrigin(0.5, 0.5).setPosition(100, 14).setDepth(9500);

    this.notePrompt = this.makeDynamicPrompt(100, 50, () => this.readNear());
    this.keeperPrompt = this.makePrompt('Hazel · Space to say hi', D.x - 2, D.y - 30, () => this.greet());
    this.exitPrompt = this.makePrompt('Outside ↓', 100, 96, () => this.leave());
    this.animals = [];
    this.loadAnimals();

    this.input.on('pointerdown', (p, over) => {
      if ([this.notePrompt.chip, this.keeperPrompt, this.exitPrompt].some((o) => over.includes(o)) || over.some((o) => o.isAnimal)) return;
      const wp = cam.getWorldPoint(p.x, p.y);
      this.path = null;
      this.wantsRead = null;
      const a = this.animals.find((x) => x.img && Math.abs(wp.x - x.img.x) < 12 && wp.y > x.img.y - 18 && wp.y < x.img.y + 4)
        || this.animals.find((x) => Math.abs(wp.x - (x.bed.x + 14)) < 6 && wp.y > x.bed.y - 24 && wp.y < x.bed.y - 8);
      if (a) { this.walkPath(this.findPath({ x: a.bed.x, y: a.bed.y + 8 }, r.W, r.H)); this.wantsRead = a; return; }
      const B = SHELTER_IN.BOUNDS;
      this.walkPath(this.findPath({ x: Phaser.Math.Clamp(wp.x, B.x1, B.x2), y: Phaser.Math.Clamp(wp.y, B.y1, B.y2) }, r.W, r.H));
    });
    for (const key of ['SPACE', 'E']) {
      this.keys[key].on('down', () => {
        if (this.session.typing) return;
        if (this.nearAnimal()) this.readNear();
        else if (this.nearKeeper()) this.greet();
      });
    }
    this.events.once('shutdown', () => this.session.shelter?.close());
  }

  /** Today's animals on their beds (rebuilt when the real day changes). */
  loadAnimals() {
    for (const a of this.animals) { a.img?.destroy(); a.tag?.destroy(); }
    this.day = todayKey();
    const list = this.session.shelter?.today(this.day) || [];
    this.title.setText(`Today's friends · ${list.length}`);
    this.animals = SHELTER_IN.BEDS.map((bed, i) => {
      const a = list[i];
      if (!a) return { bed, empty: true };
      const img = this.add.image(bed.x, bed.y - 3, petTexture(this, a.species, a.shiny, a.look)).setOrigin(0.5, 1).setDepth(bed.y);
      const tag = this.uiText(a.name, 12, { color: '#4a3a4f', backgroundColor: '#fff6ea', padding: { x: 3 / ZOOM, y: 1 / ZOOM } }).setOrigin(0.5, 1).setDepth(9500);
      return { bed, a, img, tag, phase: Math.random() * 10, nextSparkle: 0 };
    });
    this.animals = this.animals.filter((x) => !x.empty);
  }

  nearAnimal() {
    const c = this.me.container;
    return this.animals.find((x) => Math.abs(c.x - x.bed.x) < 18 && c.y < x.bed.y + 16) || null;
  }
  nearKeeper() { const c = this.me.container, D = SHELTER_IN.DESK; return Math.abs(c.x - D.x) < 18 && c.y > D.y - 2 && c.y < D.y + 12; }

  readNear() { const x = this.nearAnimal(); if (x) this.session.shelter?.open(this.day, x.a); }

  greet() {
    const left = this.animals.filter((x) => !isAdopted(this.session.store, this.day, x.a.slot)).length;
    this.session.ui.toast?.(left ? `Hazel: "Welcome! ${left === 1 ? 'One friend is' : `${left} friends are`} hoping for a home today. Read their notes! New friends arrive every morning."` : 'Hazel: "Everyone found a home today, thanks to you! Come back tomorrow."');
  }

  leave() { const D = { x: 32, y: 182 }; this.goTo('town', D); }

  free(x, y) {
    const B = SHELTER_IN.BOUNDS, DO = SHELTER_IN.DOOR;
    if (y > B.y2 && x >= DO.x && x < DO.x + DO.w && y <= SHELTER_IN.H) return true;
    if (!(x >= B.x1 && x <= B.x2 && y >= B.y1 && y <= B.y2)) return false;
    const fx = x - 5, fy = y - 3;
    return !this.room.solids.some((s) => fx < s.x + s.w && fx + 10 > s.x && fy < s.y + s.h && fy + 3 > s.y);
  }

  update(time, delta) {
    if (this.leaving) return;
    const dt = Math.min(delta, 100) / 1000;
    const { dy } = this.updateWalk(time, delta);
    this.updateCompanions(time, dt);
    this.updateAnimalTags();
    this.updateLighting();
    if (todayKey() !== this.day) this.loadAnimals();
    const store = this.session.store;
    for (const x of this.animals) {
      const gone = isAdopted(store, this.day, x.a.slot);
      x.img.setVisible(!gone);
      // A little idle life: breathing, and a happy hop now and then.
      const k = (time / 1000 + x.phase) % 6;
      const hop = k < 0.4 ? -Math.sin((k / 0.4) * Math.PI) * 3 : 0;
      x.img.setPosition(x.bed.x + Math.sin(time / 1700 + x.phase) * 2, x.bed.y - 3 + hop).setFlipX(Math.sin(time / 1700 + x.phase) < 0);
      x.img.setScale(1, 1 + Math.sin(time / 380 + x.phase) * 0.03);
      x.tag.setText(gone ? `${x.a.name} · adopted 💕` : x.a.name).setPosition(x.bed.x, x.bed.y - 4 - (gone ? 4 : x.img.height + 1));
      if (!gone && (x.a.shiny || x.a.rarity === 'Epic' || x.a.rarity === 'Legendary') && time > x.nextSparkle) {
        x.nextSparkle = time + 600 + Math.random() * 900;
        const s = this.add.image(x.img.x + (Math.random() - 0.5) * x.img.width, x.img.y - Math.random() * x.img.height, sparkleTexture(this)).setDepth(x.bed.y + 1).setScale(0.6);
        this.tweens.add({ targets: s, y: s.y - 4, alpha: 0, duration: 900, onComplete: () => s.destroy() });
      }
    }
    this.keeper.setScale(1, 1 + Math.sin(time / 420) * 0.04);
    const near = this.nearAnimal();
    if (near) {
      const gone = isAdopted(store, this.day, near.a.slot);
      this.notePrompt.set(gone ? `${near.a.name} went home with you 💕` : `${near.a.name}'s note · Space to read`);
      this.notePrompt.chip.setPosition(near.bed.x, near.bed.y - 30);
    }
    this.notePrompt.chip.setVisible(!!near);
    this.keeperPrompt.setVisible(!near && this.nearKeeper());
    if (this.wantsRead && !this.moveTarget) { const w = this.wantsRead; this.wantsRead = null; if (this.nearAnimal() === w) this.readNear(); }
    const c = this.me.container;
    this.exitPrompt.setVisible(c.y > 98 && Math.abs(c.x - 100) < 12);
    if (c.y >= SHELTER_IN.H - 2 && dy > 0) this.leave();
  }
}
