import { WalkScene } from './WalkScene.js';
import { COTTAGE, buildCottage } from '../maps/cottage.js';
import { gridToCanvas } from '../art/sprites.js';
import { addLighting } from '../core/lighting.js';
import { placedOf } from '../home/furniture.js';
import { trySit } from '../home/together.js';
import { itemArt } from '../home/furniture.js';

const ZOOM = 7;
const FEET = { w: 10, h: 3 };
// Things you can use: the fireplace (always here) and furniture you've placed.
const FIRE = { key: 'fire', at: { x: 149, y: 44 }, r: 16, label: 'Fireplace · Space to cuddle up', y: 2 };
const USABLE = {
  bed: { label: 'Bed · Space to rest', r: 22 },
  wardrobe: { label: 'Wardrobe · Space to change', r: 16 },
  desk: { label: 'Writing desk · Space to write a letter', r: 14 },
};
const WARDROBE_START = { x: 40, y: 47 }; // where your first wardrobe goes

let HOME; // built once, shared by every visit
const home = () => (HOME ||= buildCottage());

export class CottageScene extends WalkScene {
  constructor() { super('cottage'); }

  create() {
    const r = home();
    this.room = r;
    if (!this.textures.exists('cottage_ground')) {
      this.textures.addCanvas('cottage_ground', gridToCanvas(r.ground, r.W, r.H));
      r.sprites.forEach((s, i) => this.textures.addCanvas(`cottage_obj_${i}`, gridToCanvas(s.pixels, s.w, s.h)));
    }
    this.add.image(0, 0, 'cottage_ground').setOrigin(0).setDepth(-1000);
    r.sprites.forEach((s, i) => this.add.image(s.x, s.y, `cottage_obj_${i}`).setOrigin(0).setDepth(s.depth));

    const cam = this.cameras.main;
    cam.setBounds(0, 0, r.W, r.H).setZoom(ZOOM).setRoundPixels(true).setBackgroundColor('#4a3a4f');
    cam.centerOn(r.W / 2, r.H / 2);
    cam.fadeIn(350, 74, 58, 79);

    this.setupWalk({ zoom: ZOOM, speed: 36, spawn: this.spawn || COTTAGE.SPAWN });
    this.updateLighting = addLighting(this, r.W, r.H, r.lights, { strength: { morning: 0.5, golden: 0.75, night: 0.7 } });
    this.setupCompanions(null); // your buddy comes in with you; the others are at the Pet House

    const B = COTTAGE.BOUNDS, D = COTTAGE.DOOR;
    this.setupDecor('cottage', {
      bounds: { x1: B.x1 + 2, x2: B.x2 - 2, y1: B.y1 + 2, y2: B.y2 },
      keepClear: [{ x: D.x - 4, y: 88, w: D.w + 8, h: 22 }, { x: 132, y: 34, w: 34, h: 14 }], // door mat, hearth
      baseSolids: () => this.room.solids,
    });
    // You start with a wardrobe, already standing by the wall (move it any time).
    const st = this.session.store;
    if (!st.get('flags', 'wardrobe_placed')) {
      st.put('flags', 'wardrobe_placed', { at: Date.now() });
      if (!placedOf(st, 'cottage').some((p) => p.item === 'wardrobe')) st.put('placed', 'pl-wardrobe', { item: 'wardrobe', place: 'cottage', ...WARDROBE_START, by: 'home' });
    }
    this.flames = this.add.graphics().setDepth(37.5);
    this.nextFlicker = 0;
    FIRE.prompt = this.makePrompt(FIRE.label, FIRE.at.x, FIRE.y, () => this.use(FIRE));
    this.usePrompt = this.makeDynamicPrompt(0, 0, () => { const s = this.nearSpot(); if (s) this.use(s); });
    this.setupRoomsDoor('cottage', 0, 52, false);

    this.input.on('pointerdown', (p, over) => {
      if (this.session.deco?.active) return; // decorating: the tap places things
      if (over.includes(FIRE.prompt) || over.includes(this.usePrompt.chip) || over.includes(this.roomsPrompt) || over.some((o) => o.isAnimal)) return;
      const wp = cam.getWorldPoint(p.x, p.y);
      if (this.tapRoomsDoor(wp.x, wp.y)) return;
      this.path = null;
      if (wp.x >= D.x && wp.x < D.x + D.w && wp.y >= D.y) {
        this.walkPath(this.routeTo({ x: D.x + D.w / 2, y: B.y2 }));
        this.wantsDoor = true;
        return;
      }
      this.walkPath(this.routeTo({ x: Phaser.Math.Clamp(wp.x, B.x1, B.x2), y: Phaser.Math.Clamp(wp.y, B.y1, B.y2) }));
      this.wantsDoor = false;
    });
    for (const key of ['SPACE', 'E']) {
      this.keys[key].on('down', () => {
        if (this.session.typing || this.session.deco?.active) return;
        if (this.seat) { trySit(this); return; } // stand up
        const s = this.nearSpot();
        if (s) this.use(s);
        else if (this.nearRoomsDoor()) this.useRoomsDoor();
        else trySit(this);
      });
    }
  }

  /** The closest thing you can use: the fireplace or a placed bed, wardrobe, desk, couch. */
  nearSpot() {
    const c = this.me.container;
    let best = null, bd = Infinity;
    const spots = [FIRE, ...placedOf(this.session.store, 'cottage').filter((p) => USABLE[p.item]).map((p) => {
      const a = itemArt(p.item);
      return { key: p.item, ...USABLE[p.item], at: { x: p.x, y: p.y + 4 }, y: p.y + a.oy - 3 };
    })];
    for (const s of spots) {
      const d = Phaser.Math.Distance.Between(c.x, c.y, s.at.x, s.at.y);
      if (d < s.r && d < bd) { best = s; bd = d; }
    }
    return best;
  }

  use(spot) {
    if (spot.key === 'wardrobe') return this.session.clothes?.open('wardrobe');
    if (spot.key === 'bed') { this.session.emote('zzz'); this.session.ui.toast?.('Cozy… a little nap never hurts.'); }
    else if (spot.key === 'fire') { this.session.emote('♥'); this.session.ui.toast?.('Toasty warm by the fire.'); }
    else this.session.letters?.open({ name: 'write' });
  }

  // Little flickering flames in the fireplace.
  drawFlames(time) {
    if (time < this.nextFlicker) return;
    this.nextFlicker = time + 110;
    const g = this.flames.clear(), F = COTTAGE.FIRE;
    const cols = [0xff5a3c, 0xff8a3a, 0xffd27f, 0xfff3b0];
    for (let i = -6; i <= 6; i++) {
      const h = Math.max(0, Math.round((7 - Math.abs(i)) * (0.6 + Math.random() * 0.6)));
      for (let k = 0; k < h; k++) {
        const tip = k >= h - 1, core = Math.abs(i) < 3 && k < h - 2;
        g.fillStyle(core ? (k < 2 ? cols[3] : cols[2]) : tip ? cols[0] : cols[1]);
        g.fillRect(F.x + i, F.y + 5 - k, 1, 1);
      }
    }
    if (Math.random() < 0.3) { g.fillStyle(0xffd27f); g.fillRect(F.x + Math.round((Math.random() - 0.5) * 8), F.y - 3 - Math.round(Math.random() * 3), 1, 1); }
  }

  routeTo(target) {
    return this.findPath(target, COTTAGE.W, COTTAGE.H);
  }

  free(x, y) {
    const B = COTTAGE.BOUNDS;
    if (x < B.x1 || x > B.x2 || y < B.y1 || y > B.y2) return false;
    const fx = x - FEET.w / 2, fy = y - FEET.h;
    if (this.decorBlocked(fx, fy, FEET.w, FEET.h)) return false;
    return !this.room.solids.some((s) => fx < s.x + s.w && fx + FEET.w > s.x && fy < s.y + s.h && fy + FEET.h > s.y);
  }

  atDoor() {
    const c = this.me.container, D = COTTAGE.DOOR;
    return c.x >= D.x && c.x < D.x + D.w && c.y >= COTTAGE.BOUNDS.y2 - 0.5;
  }

  update(time, delta) {
    if (this.leaving) return;
    const dt = Math.min(delta, 100) / 1000;
    const { dy } = this.updateWalk(time, delta);
    this.updateCompanions(time, dt);
    this.updateAnimalTags();
    this.updateLighting();
    this.updateDecor();
    this.drawFlames(time);
    this.updateRoomsDoor();
    const near = this.session.deco?.active ? null : this.nearSpot();
    FIRE.prompt.setVisible(near === FIRE);
    if (near && near !== FIRE) { this.usePrompt.set(near.label); this.usePrompt.chip.setPosition(near.at.x, near.y); }
    this.usePrompt.chip.setVisible(!!near && near !== FIRE);
    if (this.atDoor() && (dy > 0 || (this.wantsDoor && !this.moveTarget))) {
      this.goTo('valley', { x: 58, y: 117 });
    }
  }
}
