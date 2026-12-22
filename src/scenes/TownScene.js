import { WalkScene } from './WalkScene.js';
import { TOWN, buildTown } from '../maps/town.js';
import { gridToCanvas, petTexture } from '../art/sprites.js';
import { addLighting } from '../core/lighting.js';
import { addAmbient } from '../maps/ambient.js';
import { waterOpen, missingFish } from '../fishing/aquarium.js';
import { fishOf } from '../fishing/fishing.js';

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
    this.requestsPrompt = this.makeDynamicPrompt(TOWN.REQUESTS.x, TOWN.REQUESTS.y - 44, () => this.session.requests?.open());
    this.boardPrompt = this.makePrompt('Daily Games · Space to play', TOWN.BOARD.x, TOWN.BOARD.y - 32, () => this.session.daily?.open());
    this.exitPrompt = this.makePrompt('To the valley ↓', 148, 156, () => this.leave());
    const SD = TOWN.SHELTER.door;
    this.shelterPrompt = this.makePrompt('Animal Shelter · Space to go in', SD.x + SD.w / 2, SD.y - 10, () => this.enterShelter());
    this.eastPrompt = this.makeDynamicPrompt(238, 78, () => (this.riverOpen ? this.toCoast() : this.session.fishLog?.open()));
    this.northPrompt = this.makePrompt('To Frostfall ❄ ↑', 22, TOWN.NORTH.archY + 2, () => this.toWinter());
    this.drawLog();

    this.input.on('pointerdown', (p, over) => {
      if (this.session.deco?.active) return;
      if (this.keepers.some((k) => over.includes(k.prompt)) || over.includes(this.exitPrompt) || over.includes(this.boardPrompt) || over.includes(this.requestsPrompt.chip) || over.includes(this.eastPrompt.chip) || over.includes(this.shelterPrompt) || over.includes(this.northPrompt)) return;
      const wp = cam.getWorldPoint(p.x, p.y);
      this.path = null;
      const keeper = this.keepers.find((k) => Math.abs(wp.x - k.at.x) < 14 && wp.y > k.at.y - 20 && wp.y < k.at.y + 12);
      if (keeper) { this.walkPath(this.findPath({ x: keeper.at.x, y: keeper.at.y + 16 }, t.W, t.H)); this.wantsShop = keeper; return; }
      this.wantsShop = null;
      if (Math.abs(wp.x - TOWN.BOARD.x) < 16 && wp.y > TOWN.BOARD.y - 30 && wp.y < TOWN.BOARD.y + 4) { this.walkPath(this.findPath({ x: TOWN.BOARD.x, y: TOWN.BOARD.y + 10 }, t.W, t.H)); this.wantsBoard = true; return; }
      this.wantsBoard = false;
      const RQ = TOWN.REQUESTS;
      if (Math.abs(wp.x - RQ.x) < 18 && wp.y > RQ.y - 38 && wp.y < RQ.y + 4) { this.walkPath(this.findPath({ x: RQ.x, y: RQ.y + 10 }, t.W, t.H)); this.wantsRequests = true; return; }
      this.wantsRequests = false;
      const SH = TOWN.SHELTER;
      if (wp.x > SH.x0 && wp.x < SH.x1 && wp.y > SH.top && wp.y < SH.bot + 4) { this.walkPath(this.findPath({ x: SH.door.x + SH.door.w / 2, y: SH.bot + 6 }, t.W, t.H)); this.wantsShelter = true; return; }
      this.wantsShelter = false;
      const N = TOWN.NORTH;
      if (wp.x < N.x1 + 4 && wp.y < N.archY + 2) { this.walkPath(this.findPath({ x: (N.x0 + N.x1) / 2, y: N.archY - 20 }, t.W, t.H)); this.wantsWinter = true; return; }
      this.wantsWinter = false;
      this.walkPath(this.findPath({ x: Phaser.Math.Clamp(wp.x, 6, t.W - 6), y: Phaser.Math.Clamp(wp.y, 34, t.H - 1) }, t.W, t.H));
    });
    for (const key of ['SPACE', 'E']) {
      this.keys[key].on('down', () => {
        if (this.session.typing) return;
        const k = this.nearKeeper();
        if (k) this.shop(k);
        else if (this.nearBoard()) this.session.daily?.open();
        else if (this.nearRequests()) this.session.requests?.open();
        else if (this.nearShelter()) this.enterShelter();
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

  nearRequests() {
    const c = this.me.container, R = TOWN.REQUESTS;
    return Math.abs(c.x - R.x) < 18 && c.y > R.y && c.y < R.y + 18;
  }

  shop(k) {
    this.session.ui.toast?.(k.greet);
    if (k.key === 'tailor') this.session.clothes?.open('shop');
    else this.session.seedShop?.open();
  }

  leave() { this.goTo('valley', { x: 148, y: 50 }); }

  nearShelter() {
    const c = this.me.container, D = TOWN.SHELTER.door;
    return c.x > D.x - 6 && c.x < D.x + D.w + 6 && c.y > TOWN.SHELTER.bot && c.y < TOWN.SHELTER.bot + 12;
  }
  enterShelter() { if (this.nearShelter()) this.goTo('shelterhouse', null); }
  toCoast() { if (this.riverOpen) this.goTo('coast', { x: 10, y: 96 }); }
  toWinter() { this.goTo('winter', { x: 156, y: 188 }); }

  /** A fallen log across the east street, until the Pond tank is complete. */
  drawLog() {
    this.riverOpen = waterOpen(this.session.store, 'river');
    this.log?.destroy();
    this.log = null;
    if (this.riverOpen) return;
    const g = this.add.graphics().setDepth(104);
    const x = 296;
    g.fillStyle(0x6b4430).fillRect(x - 1, 84, 9, 22);
    g.fillStyle(0x8a5a3c).fillRect(x, 84, 7, 22);
    g.fillStyle(0xa8754a).fillRect(x + 1, 85, 2, 20);
    g.fillStyle(0xd29d66).fillEllipse(x + 3.5, 84, 8, 3);
    g.fillStyle(0xa8754a).fillEllipse(x + 3.5, 84, 4, 1.5);
    g.fillStyle(0x57a254).fillRect(x + 4, 92, 3, 2).fillRect(x + 1, 99, 2, 2);
    g.fillStyle(0xff9fb2).fillRect(x + 5, 91, 1, 1);
    this.log = g;
  }

  free(x, y) {
    const N = TOWN.NORTH;
    if (x < 4 || x > TOWN.W - 4 || y > TOWN.H) return false;
    if (y < 34 && (y < 22 || x < N.x0 + 5 || x > N.x1 - 5)) return false; // up through the hedge only on the Frostfall path
    const fx = x - FEET.w / 2, fy = y - FEET.h;
    // the stairs are the only way off the bottom edge
    if (y > TOWN.H - 4 && (x < TOWN.EXIT.x + 2 || x > TOWN.EXIT.x + TOWN.EXIT.w - 2)) return false;
    // east: along the street only, and only once the log is cleared
    if (x > 292 && (y < TOWN.EAST.y0 || y > TOWN.EAST.y1 + 4 || !this.riverOpen)) return false;
    return !this.room.solids.some((s) => fx < s.x + s.w && fx + FEET.w > s.x && fy < s.y + s.h && fy + FEET.h > s.y);
  }

  update(time, delta) {
    if (this.leaving) return;
    const dt = Math.min(delta, 100) / 1000;
    const { dx, dy } = this.updateWalk(time, delta);
    this.updateCompanions(time, dt);
    this.updateAnimalTags();
    this.updateLighting();
    this.ambient(time, dt);
    for (const k of this.keepers) k.img.setScale(1, 1 + Math.sin(time / 400 + k.at.x) * 0.04);
    const near = this.nearKeeper();
    for (const k of this.keepers) k.prompt.setVisible(k === near);
    if (this.wantsShop && !this.moveTarget) { const k = this.wantsShop; this.wantsShop = null; if (this.nearKeeper() === k) this.shop(k); }
    this.boardPrompt.setVisible(this.nearBoard());
    const nearRq = this.nearRequests();
    if (nearRq || time > (this.nextRqCheck || 0)) {
      this.nextRqCheck = time + 1500;
      const n = this.session.requests?.ready() || 0;
      this.requestsPrompt.set(nearRq ? `Village Requests · Space to look${n ? ` · ${n} ready!` : ''}` : `✉ ${n} ready`);
      this.requestsPrompt.chip.setVisible(nearRq || n > 0);
    }
    if (this.wantsRequests && !this.moveTarget) { this.wantsRequests = false; if (this.nearRequests()) this.session.requests?.open(); }
    this.shelterPrompt.setVisible(this.nearShelter());
    if (this.wantsShelter && !this.moveTarget) { this.wantsShelter = false; this.enterShelter(); }
    if (this.wantsBoard && !this.moveTarget) { this.wantsBoard = false; if (this.nearBoard()) this.session.daily?.open(); }
    const c = this.me.container;
    this.exitPrompt.setVisible(c.y > 162 && Math.abs(c.x - 148) < 14);
    if (c.y >= TOWN.H - 3 && dy > 0) this.leave();
    if (this.riverOpen !== waterOpen(this.session.store, 'river')) this.drawLog();
    const nearEast = c.x > 262 && c.y > 80 && c.y < 110;
    if (nearEast) {
      const all = fishOf('pond').length, have = all - missingFish(this.session.store, 'pond').length;
      this.eastPrompt.set(this.riverOpen ? 'To the river →' : `A fallen log · fill the Pond tank to clear it (${have} / ${all} kinds)`);
    }
    this.eastPrompt.chip.setVisible(nearEast);
    if (this.riverOpen && c.x >= TOWN.W - 5 && dx > 0) this.toCoast();
    const N = TOWN.NORTH;
    this.northPrompt.setVisible(c.x < N.x1 + 12 && c.y < N.archY + 24);
    // through the arch and up the path: off to Frostfall
    if (c.x < N.x1 && c.y <= N.archY - 18 && dy < 0) this.toWinter();
    if (this.wantsWinter && !this.moveTarget) { this.wantsWinter = false; if (c.y <= N.archY - 14 && c.x < N.x1) this.toWinter(); }
  }
}
