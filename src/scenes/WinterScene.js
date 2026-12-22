// Frostfall, up the snowy path from the town's top-left corner. Gifts for each
// other go under the Holiday Tree (Juniper wraps them at her stall); the Snowy
// Paddock is a winter home for pets (build it once, then move pets in from
// their cards); ice-fish at the hole in the frozen pond; and the Glacier
// Aquarium holds the Ice tank. Snow falls all day; the lights twinkle at night.

import { WalkScene } from './WalkScene.js';
import { WINTER, buildWinter } from '../maps/winter.js';
import { gridToCanvas, petTexture } from '../art/sprites.js';
import { addLighting } from '../core/lighting.js';
import { Fishing } from '../fishing/fishing.js';
import { homePlay } from '../pets/play.js';
import { homeCounts } from '../pets/homes.js';
import { paddockBuilt, PADDOCK } from '../core/catalog.js';
import { giftsUnder, giftsFor, PAPERS } from '../winter/gifts.js';

const ZOOM = 4;
const FEET = { w: 10, h: 3 };
let ART;
const art = () => (ART ||= buildWinter());
const LIGHT_COLORS = [0xff5a6e, 0xffd27f, 0x8fd0f0, 0xff9fb2, 0x9fe07a];

export class WinterScene extends WalkScene {
  constructor() { super('winter'); }

  create() {
    const t = art();
    this.room = t;
    if (!this.textures.exists('winter_ground')) {
      this.textures.addCanvas('winter_ground', gridToCanvas(t.ground, t.W, t.H));
      t.sprites.forEach((s, i) => this.textures.addCanvas(`winter_obj_${i}`, gridToCanvas(s.pixels, s.w, s.h)));
    }
    this.add.image(0, 0, 'winter_ground').setOrigin(0).setDepth(-1000);
    t.sprites.forEach((s, i) => this.add.image(s.x, s.y, `winter_obj_${i}`).setOrigin(0).setDepth(s.depth));

    const cam = this.cameras.main;
    cam.setBounds(0, 0, t.W, t.H).setZoom(ZOOM).setRoundPixels(true);
    cam.fadeIn(350, 74, 58, 79);
    this.setupWalk({ zoom: ZOOM, speed: 48, spawn: this.spawn || WINTER.SPAWN });
    cam.centerOn(this.me.container.x, this.me.container.y);
    cam.startFollow(this.me.container, true, 0.12, 0.12);
    this.updateLighting = addLighting(this, t.W, t.H, t.lights);

    // pets who live in the Snowy Paddock wander and play in it
    const P = WINTER.PADDOCK;
    const spots = [];
    for (let y = P.y0 + 16; y < P.y1 - 6; y += 14) for (let x = P.x0 + 12; x < P.x1 - 8; x += 16) spots.push({ x, y });
    this.homeSpot = (i) => spots[(i * 5) % spots.length];
    this.homeSpots = () => spots;
    this.setupCompanions((c, i, time, dt) => homePlay(this, c, i, dt), 'winter');
    this.setupDecor('winter', {
      bounds: { x1: P.x0 + 6, x2: P.x1 - 6, y1: P.y0 + 12, y2: P.y1 - 4 },
      keepClear: [{ x: P.gate.x, y: P.y1 - 14, w: P.gate.w, h: 16 }],
      baseSolids: () => this.room.solids,
    });

    // Juniper the penguin wraps gifts at her stall
    const S = WINTER.STALL;
    this.keeper = this.add.image(S.x, S.y, petTexture(this, 'penguin')).setOrigin(0.5, 1).setDepth(S.y);
    this.keeperTag = this.uiText('Juniper', 13, { backgroundColor: '#fff6ea', padding: { x: 4 / ZOOM, y: 1 / ZOOM } }).setOrigin(0.5, 1).setPosition(S.x, S.y - this.keeper.height - 1).setDepth(9500);
    // a little santa hat on her
    this.add.graphics().setDepth(S.y + 0.1).fillStyle(0xe0453f).fillTriangle(S.x - 5, S.y - 11, S.x + 3, S.y - 11, S.x + 6, S.y - 17).fillStyle(0xfff6ea).fillRect(S.x - 5, S.y - 12, 9, 2).fillCircle(S.x + 6, S.y - 17, 1.2);

    const T = WINTER.TREE, A = WINTER.AQUA, D = A.door, F = WINTER.FISH_SPOT;
    this.wrapPrompt = this.makePrompt("Juniper's Gift Wrap · Space to wrap a gift", S.x, S.y + 4, () => this.session.gifts?.open('wrap'));
    this.treePrompt = this.makeDynamicPrompt(T.x, T.y + 2, () => this.session.gifts?.open('tree'));
    this.gatePrompt = this.makeDynamicPrompt(P.gate.x + P.gate.w / 2, P.y1 - 16, () => this.session.gifts?.paddock());
    this.doorPrompt = this.makePrompt('Glacier Aquarium · Space to go in', D.x + D.w / 2, D.y - 14, () => this.enterAquarium());
    this.holePrompt = this.makePrompt('Ice hole · Space to fish', WINTER.HOLE.x, WINTER.HOLE.y - 16, () => this.fish());
    this.exitPrompt = this.makePrompt('To town ↓', 156, 172, () => this.leave());

    this.rod = new Fishing(this, { water: 'ice', cast: { x: WINTER.HOLE.x - F.x, y: WINTER.HOLE.y - F.y }, faceLeft: false });
    this.extraState = () => this.rod.publicState();
    this.events.once('shutdown', () => this.rod.cancel());

    this.giftGfx = this.add.graphics();
    this.lightsGfx = this.add.graphics().setDepth(T.y + 0.5);
    this.setupSnow();

    this.input.on('pointerdown', (p, over) => {
      if (this.session.deco?.active) return;
      if (this.rod.active) return this.rod.press(); // a tap anywhere reels in
      if ([this.wrapPrompt, this.doorPrompt, this.holePrompt, this.exitPrompt, this.treePrompt.chip, this.gatePrompt.chip].some((o) => over.includes(o)) || over.some((o) => o.isAnimal)) return;
      const wp = cam.getWorldPoint(p.x, p.y);
      this.path = null;
      this.wants = null;
      const to = (spot, wants) => { this.walkPath(this.findPath(spot, t.W, t.H)); this.wants = wants; };
      if (Math.abs(wp.x - S.x) < 18 && wp.y > S.y - 40 && wp.y < S.y + 10) return to({ x: S.x, y: S.y + 16 }, 'wrap');
      if (Math.abs(wp.x - T.x) < 26 && wp.y > T.y - 66 && wp.y < T.y + 6) return to({ x: T.x, y: T.y + 12 }, 'tree');
      if (wp.x > A.x0 && wp.x < A.x1 && wp.y > A.top && wp.y < A.bot + 4) return to({ x: D.x + D.w / 2, y: A.bot + 8 }, 'door');
      if (Math.hypot(wp.x - WINTER.HOLE.x, wp.y - WINTER.HOLE.y) < 9) return to(F, 'fish');
      if (!paddockBuilt(this.session.store) && wp.x > P.x0 && wp.x < P.x1 && wp.y > P.y0 - 10 && wp.y < P.y1 + 4) return to({ x: P.gate.x + P.gate.w / 2, y: P.y1 + 8 }, 'gate');
      this.walkPath(this.findPath({ x: Phaser.Math.Clamp(wp.x, 6, t.W - 6), y: Phaser.Math.Clamp(wp.y, 34, t.H - 1) }, t.W, t.H));
    });
    for (const key of ['SPACE', 'E']) {
      this.keys[key].on('down', () => {
        if (this.session.typing || this.session.deco?.active) return;
        if (this.rod.active) this.rod.press();
        else if (this.atHole()) this.fish();
        else if (this.nearKeeper()) this.session.gifts?.open('wrap');
        else if (this.nearTree()) this.session.gifts?.open('tree');
        else if (this.atDoor()) this.enterAquarium();
        else if (this.nearGate() && !paddockBuilt(this.session.store)) this.session.gifts?.paddock();
      });
    }
  }

  nearKeeper() { const c = this.me.container, S = WINTER.STALL; return Math.abs(c.x - S.x) < 16 && c.y > S.y + 6 && c.y < S.y + 30; }
  nearTree() { const c = this.me.container, T = WINTER.TREE; return Math.abs(c.x - T.x) < 22 && c.y > T.y && c.y < T.y + 22; }
  nearGate() { const c = this.me.container, P = WINTER.PADDOCK; return Math.abs(c.x - (P.gate.x + P.gate.w / 2)) < 16 && c.y > P.y1 - 4 && c.y < P.y1 + 20; }
  atDoor() { const c = this.me.container, A = WINTER.AQUA, D = A.door; return c.x > D.x - 4 && c.x < D.x + D.w + 4 && c.y > A.bot - 2 && c.y < A.bot + 16; }
  atHole() { const c = this.me.container, F = WINTER.FISH_SPOT; return Math.hypot(c.x - F.x, c.y - F.y) < 10; }

  fish() {
    if (!this.atHole()) return;
    this.me.moving = false;
    this.rod.press();
  }

  enterAquarium() { if (this.atDoor()) this.goTo('icehouse', null); }
  leave() { this.goTo('town', { x: 16, y: 40 }); }

  // ---------- snow, lights, gifts ----------
  setupSnow() {
    const { W, H } = WINTER;
    this.flakes = [];
    for (let k = 0; k < 90; k++) {
      const big = k % 5 === 0;
      const f = this.add.rectangle(Math.random() * W, Math.random() * H, big ? 1.5 : 1, big ? 1.5 : 1, 0xffffff, big ? 0.95 : 0.8).setDepth(9000);
      f.speed = (big ? 14 : 8) + Math.random() * 8;
      f.sway = Math.random() * Math.PI * 2;
      this.flakes.push(f);
    }
  }

  updateSnow(time, dt) {
    const { W, H } = WINTER;
    for (const f of this.flakes) {
      f.y += f.speed * dt;
      f.x += Math.sin(time / 900 + f.sway) * 6 * dt;
      if (f.y > H + 2) { f.y = -2; f.x = Math.random() * W; }
      if (f.x < -2) f.x = W + 1; else if (f.x > W + 2) f.x = -1;
    }
  }

  /** The Holiday Tree's lights and the string of bulbs twinkle, two colours at a time. */
  drawLights(time) {
    const step = Math.floor(time / 600);
    if (step === this.lightStep) return;
    this.lightStep = step;
    const g = this.lightsGfx.clear(), T = WINTER.TREE, top = T.y - 64;
    let k = 0;
    for (let tier = 0; tier < 4; tier++) {
      for (let j = 0; j < 7; j++) {
        const y = top + 10 + tier * 15 + (j % 2) * 4 + 3, half = 4 + tier * 6 + ((y - top - 4) % 15) * 0.9;
        const x = T.x + Math.round((j / 6 - 0.5) * 2 * (half - 2));
        const on = (k + step) % 3 !== 0;
        g.fillStyle(LIGHT_COLORS[(k + (on ? 0 : 2)) % LIGHT_COLORS.length], on ? 1 : 0.5).fillRect(x, y, 1, 1);
        k++;
      }
    }
    // the string between the front lamps
    for (let x = 136; x < 180; x += 4) {
      const sag = Math.round(Math.sin(((x - 134) / 46) * Math.PI) * 6), on = ((x >> 2) + step) % 2 === 0;
      g.fillStyle(LIGHT_COLORS[(x >> 2) % LIGHT_COLORS.length], on ? 1 : 0.45).fillRect(x, 129 + sag, 1, 2);
    }
  }

  /** Wrapped gifts, in their paper, round the foot of the tree. */
  drawGifts() {
    const gifts = giftsUnder(this.session.store);
    const sig = gifts.map((g) => `${g.id}:${g.paper}`).join(',');
    if (sig === this.giftSig) return;
    this.giftSig = sig;
    const g = this.giftGfx.clear().setDepth(WINTER.TREE.y + 1), T = WINTER.TREE;
    const SPOTS = [[-14, 4], [10, 5], [-4, 7], [18, 2], [-22, 2], [2, 3], [-12, 9], [14, 9]];
    gifts.slice(0, SPOTS.length).forEach((gift, i) => {
      const paper = PAPERS[gift.paper] || PAPERS.red, [dx, dy] = SPOTS[i], w = 6 + (i % 3), h = 4 + ((i + 1) % 3);
      const x = T.x + dx, y = T.y + dy - h;
      g.fillStyle(0x4a3a4f).fillRect(x - 1, y - 1, w + 2, h + 2);
      g.fillStyle(paper.color).fillRect(x, y, w, h);
      g.fillStyle(paper.ribbon).fillRect(x + (w >> 1), y, 1, h).fillRect(x, y + (h >> 1), w, 1).fillRect(x + (w >> 1) - 1, y - 2, 1, 1).fillRect(x + (w >> 1) + 1, y - 2, 1, 1);
    });
  }

  free(x, y) {
    const { W, H, EXIT } = WINTER;
    if (x < 4 || x > W - 4 || y < 34 || y > H) return false;
    // the path is the only way off the bottom edge
    if (y > H - 4 && (x < EXIT.x + 2 || x > EXIT.x + EXIT.w - 2)) return false;
    const fx = x - FEET.w / 2, fy = y - FEET.h;
    return !this.room.solids.some((s) => fx < s.x + s.w && fx + FEET.w > s.x && fy < s.y + s.h && fy + FEET.h > s.y);
  }

  update(time, delta) {
    if (this.leaving) return;
    const dt = Math.min(delta, 100) / 1000;
    const { dy } = this.updateWalk(time, delta);
    this.updateCompanions(time, dt);
    this.updateAnimalTags();
    this.updateLighting();
    this.updateDecor();
    this.updateSnow(time, dt);
    this.drawLights(time);
    this.drawGifts();
    this.keeper.setScale(1, 1 + Math.sin(time / 400) * 0.04);

    if (this.me.moving && this.rod.active) this.rod.cancel();
    this.rod.update(time);
    const store = this.session.store;
    this.holePrompt.setVisible(!this.rod.active && this.atHole());
    this.wrapPrompt.setVisible(this.nearKeeper());
    this.doorPrompt.setVisible(this.atDoor());
    const nearTree = this.nearTree();
    if (nearTree || time > (this.nextTreeCheck || 0)) {
      this.nextTreeCheck = time + 1500;
      const mine = giftsFor(this.session).length;
      this.treePrompt.set(nearTree ? `Holiday Tree · Space to look under it${mine ? ` · 🎁 ${mine} for you` : ''}` : `🎁 ${mine} for you`);
      this.treePrompt.chip.setVisible(nearTree || mine > 0);
    }
    const nearGate = this.nearGate();
    if (nearGate) {
      const built = paddockBuilt(store);
      this.gatePrompt.set(built ? `Snowy Paddock · ${homeCounts(store).get('winter') || 0} / ${PADDOCK.cap} pets · move pets here from their cards` : 'Snowy Paddock · Space to build it');
    }
    this.gatePrompt.chip.setVisible(nearGate);
    const c = this.me.container;
    this.exitPrompt.setVisible(c.y > 176 && Math.abs(c.x - 156) < 14);

    if (this.wants && !this.moveTarget) {
      const w = this.wants;
      this.wants = null;
      if (w === 'wrap' && this.nearKeeper()) this.session.gifts?.open('wrap');
      else if (w === 'tree' && this.nearTree()) this.session.gifts?.open('tree');
      else if (w === 'door') this.enterAquarium();
      else if (w === 'fish') this.fish();
      else if (w === 'gate' && this.nearGate()) this.session.gifts?.paddock();
    }
    if (c.y >= WINTER.H - 3 && dy > 0) this.leave();
  }
}
