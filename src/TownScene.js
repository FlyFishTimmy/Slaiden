import { WalkScene } from './WalkScene.js';
import { TOWN, buildTown } from './town.js';
import { gridToCanvas, petTexture } from './sprites.js';
import { addLighting } from './lighting.js';
import { addAmbient } from './ambient.js';

const ZOOM = 4;
const FEET = { w: 10, h: 3 };
let TOWN_ART; // built once
const town = () => (TOWN_ART ||= buildTown());

// Shopkeepers: Bramble the bunny (tailor) and Posy the hamster (seeds).
const KEEPERS = [
  { key: 'tailor', name: 'Bramble', species: 'bun', at: TOWN.TAILOR, label: "Bramble's Tailor · Space to shop", greet: 'Bramble: "Something cute to wear?"' },
  { key: 'seeds', name: 'Posy', species: 'hamster', at: TOWN.SEEDS, label: "Posy's Seeds · Space to shop", greet: 'Posy: "Fresh seeds, just for you!"' },
];

export class TownScene extends WalkScene {
  constructor() { super('town'); }

  create() {
    const t = town();
    this.room = t;
    if (!this.textures.exists('town_ground')) {
      this.textures.addCanvas('town_ground', gridToCanvas(t.ground, t.W, t.H));
      t.sprites.forEach((s, i) => this.textures.addCanvas(`town_obj_${i}`, gridToCanvas(s.pixels, s.w, s.h)));
    }
    this.add.image(0, 0, 'town_ground').setOrigin(0).setDepth(-1000);
    t.sprites.forEach((s, i) => this.add.image(s.x, s.y, `town_obj_${i}`).setOrigin(0).setDepth(s.depth));

    const cam = this.cameras.main;
    cam.setBounds(0, 0, t.W, t.H).setZoom(ZOOM).setRoundPixels(true);
    cam.centerOn(t.W / 2, t.H / 2);
    cam.fadeIn(350, 74, 58, 79);

    this.setupWalk({ zoom: ZOOM, speed: 48, spawn: this.spawn || TOWN.SPAWN });
    this.updateLighting = addLighting(this, t.W, t.H, t.lights);
    this.setupCompanions(null);
    this.ambient = addAmbient(this, {
      area: { x: 20, y: 60, w: 272, h: 120 },
      water: [{ x: TOWN.FOUNTAIN.x, y: TOWN.FOUNTAIN.y, rx: 14, ry: 3.5 }],
      skyTop: 20,
    });

    // shopkeepers, gently bobbing behind their stalls
    this.keepers = KEEPERS.map((k) => {
      const img = this.add.image(k.at.x, k.at.y, petTexture(this, k.species)).setOrigin(0.5, 1).setDepth(k.at.y);
      const tag = this.uiText(k.name, 13, { backgroundColor: '#fff6ea', padding: { x: 4 / ZOOM, y: 1 / ZOOM } }).setOrigin(0.5, 1).setPosition(k.at.x, k.at.y - img.height - 1).setDepth(9500);
      const prompt = this.makePrompt(k.label, k.at.x, k.at.y + 2, () => this.shop(k));
      return { ...k, img, tag, prompt };
    });
    this.boardPrompt = this.makePrompt('Daily Games · Space to play', TOWN.BOARD.x, TOWN.BOARD.y - 32, () => this.session.daily?.open());
    this.exitPrompt = this.makePrompt('To the valley ↓', 148, 156, () => this.leave());

    this.input.on('pointerdown', (p, over) => {
      if (this.session.deco?.active) return;
      if (this.keepers.some((k) => over.includes(k.prompt)) || over.includes(this.exitPrompt) || over.includes(this.boardPrompt)) return;
      const wp = cam.getWorldPoint(p.x, p.y);
      this.path = null;
      const keeper = this.keepers.find((k) => Math.abs(wp.x - k.at.x) < 14 && wp.y > k.at.y - 20 && wp.y < k.at.y + 12);
      if (keeper) { this.walkPath(this.findPath({ x: keeper.at.x, y: keeper.at.y + 16 }, t.W, t.H)); this.wantsShop = keeper; return; }
      this.wantsShop = null;
      if (Math.abs(wp.x - TOWN.BOARD.x) < 16 && wp.y > TOWN.BOARD.y - 30 && wp.y < TOWN.BOARD.y + 4) { this.walkPath(this.findPath({ x: TOWN.BOARD.x, y: TOWN.BOARD.y + 10 }, t.W, t.H)); this.wantsBoard = true; return; }
      this.wantsBoard = false;
      this.walkPath(this.findPath({ x: Phaser.Math.Clamp(wp.x, 6, t.W - 6), y: Phaser.Math.Clamp(wp.y, 34, t.H - 1) }, t.W, t.H));
    });
    for (const key of ['SPACE', 'E']) {
      this.keys[key].on('down', () => {
        if (this.session.typing) return;
        const k = this.nearKeeper();
        if (k) this.shop(k);
        else if (this.nearBoard()) this.session.daily?.open();
      });
    }
  }

  nearKeeper() {
    const c = this.me.container;
    return this.keepers.find((k) => Math.abs(c.x - k.at.x) < 16 && c.y > k.at.y && c.y < k.at.y + 26) || null;
  }

  nearBoard() {
    const c = this.me.container, B = TOWN.BOARD;
    return Math.abs(c.x - B.x) < 18 && c.y > B.y && c.y < B.y + 18;
  }

  shop(k) {
    this.session.ui.toast?.(k.greet);
    if (k.key === 'tailor') this.session.clothes?.open('shop');
    else this.session.seedShop?.open();
  }

  leave() { this.goTo('valley', { x: 148, y: 50 }); }

  free(x, y) {
    if (x < 4 || x > TOWN.W - 4 || y < 34 || y > TOWN.H) return false;
    const fx = x - FEET.w / 2, fy = y - FEET.h;
    // the stairs are the only way off the bottom edge
    if (y > TOWN.H - 4 && (x < TOWN.EXIT.x + 2 || x > TOWN.EXIT.x + TOWN.EXIT.w - 2)) return false;
    return !this.room.solids.some((s) => fx < s.x + s.w && fx + FEET.w > s.x && fy < s.y + s.h && fy + FEET.h > s.y);
  }

  update(time, delta) {
    if (this.leaving) return;
    const dt = Math.min(delta, 100) / 1000;
    const { dy } = this.updateWalk(time, delta);
    this.updateCompanions(time, dt);
    this.updateAnimalTags();
    this.updateLighting();
    this.ambient(time, dt);
    for (const k of this.keepers) k.img.setScale(1, 1 + Math.sin(time / 400 + k.at.x) * 0.04);
    const near = this.nearKeeper();
    for (const k of this.keepers) k.prompt.setVisible(k === near);
    if (this.wantsShop && !this.moveTarget) { const k = this.wantsShop; this.wantsShop = null; if (this.nearKeeper() === k) this.shop(k); }
    this.boardPrompt.setVisible(this.nearBoard());
    if (this.wantsBoard && !this.moveTarget) { this.wantsBoard = false; if (this.nearBoard()) this.session.daily?.open(); }
    const c = this.me.container;
    this.exitPrompt.setVisible(c.y > 162 && Math.abs(c.x - 148) < 14);
    if (c.y >= TOWN.H - 3 && dy > 0) this.leave();
  }
}
