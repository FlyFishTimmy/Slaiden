// The riverside past the town: fish from the bridge (river fish) and visit the
// Aquarium house (River and Sea tanks). Once the River tank is complete the
// sea gate in the hedge opens: walk the dune path down to the beach and out on
// the pier to fish in the sea.

import { WalkScene } from './WalkScene.js';
import { COAST, buildCoast, riverX, RIVER_HALF, seaEdge } from '../maps/coast.js';
import { gridToCanvas } from '../art/sprites.js';
import { addLighting } from '../core/lighting.js';
import { addAmbient } from '../maps/ambient.js';
import { Fishing, fishOf } from '../fishing/fishing.js';
import { waterOpen, missingFish } from '../fishing/aquarium.js';

const ZOOM = 4;
const FEET = { w: 10, h: 3 };
let ART;
const art = () => (ART ||= buildCoast());

export class CoastScene extends WalkScene {
  constructor() { super('coast'); }

  create() {
    const t = art();
    this.room = t;
    if (!this.textures.exists('coast_ground')) {
      this.textures.addCanvas('coast_ground', gridToCanvas(t.ground, t.W, t.H));
      t.sprites.forEach((s, i) => this.textures.addCanvas(`coast_obj_${i}`, gridToCanvas(s.pixels, s.w, s.h)));
    }
    this.add.image(0, 0, 'coast_ground').setOrigin(0).setDepth(-1000);
    t.sprites.forEach((s, i) => this.add.image(s.x, s.y, `coast_obj_${i}`).setOrigin(0).setDepth(s.depth));

    const cam = this.cameras.main;
    cam.setBounds(0, 0, t.W, t.H).setZoom(ZOOM).setRoundPixels(true);
    cam.fadeIn(350, 74, 58, 79);

    this.setupWalk({ zoom: ZOOM, speed: 48, spawn: this.spawn || COAST.FROM_TOWN });
    cam.centerOn(this.me.container.x, this.me.container.y);
    cam.startFollow(this.me.container, true, 0.12, 0.12);
    cam.setDeadzone(cam.width / ZOOM * 0.4, t.H);
    this.updateLighting = addLighting(this, t.W, t.H, t.lights);
    this.setupCompanions(null);
    this.ambient = addAmbient(this, {
      area: { x: 10, y: 30, w: t.W - 20, h: 150 },
      water: [{ x: riverX(140), y: 140, rx: 10, ry: 3 }, { x: 678, y: 100, rx: 14, ry: 4 }, { x: 668, y: 170, rx: 14, ry: 4 }],
      skyTop: 24,
    });

    // One rod for each water; the one you use depends on where you stand.
    this.river = new Fishing(this, { water: 'river', cast: { x: -6, y: 14 } });
    this.sea = new Fishing(this, { water: 'sea', cast: { x: 2, y: 15 }, faceLeft: false });
    this.extraState = () => (this.sea.active ? this.sea : this.river).publicState();
    this.events.once('shutdown', () => { this.river.cancel(); this.sea.cancel(); });

    const { RIVER_SPOT: R, SEA_SPOT: S, DOOR: D } = COAST;
    this.riverPrompt = this.makePrompt('Bridge · Space to fish the river', R.x, R.y - 20, () => this.fish(this.river));
    this.seaPrompt = this.makePrompt('Pier · Space to fish the sea', S.x - 8, S.y - 20, () => this.fish(this.sea));
    this.doorPrompt = this.makePrompt('Aquarium house · Space to go in', D.x + D.w / 2, D.y - 18, () => this.enterHouse());
    this.backPrompt = this.makePrompt('To town ←', 18, 82, () => this.leave());
    const G = COAST.GATE;
    this.gatePrompt = this.makeDynamicPrompt(G.x - 22, G.y0 - 30, () => this.session.fishLog?.open());
    this.drawGate(true);

    this.input.on('pointerdown', (p, over) => {
      if (this.session.deco?.active) return;
      const active = this.river.active ? this.river : this.sea.active ? this.sea : null;
      if (active) return active.press(); // a tap anywhere reels in
      if ([this.riverPrompt, this.seaPrompt, this.doorPrompt, this.backPrompt, this.gatePrompt.chip].some((o) => over.includes(o))) return;
      const wp = cam.getWorldPoint(p.x, p.y);
      this.path = null;
      this.wants = null;
      const near = (q, r) => Math.hypot(wp.x - q.x, wp.y - q.y) < r;
      if (Math.abs(wp.x - riverX(wp.y)) < RIVER_HALF && wp.y > 104 && wp.y < 130) { this.walkTo(R, 'river'); return; }
      if (wp.x > seaEdge(wp.y) && waterOpen(this.session.store, 'sea') && wp.y > 128) { this.walkTo(S, 'sea'); return; }
      if (wp.x >= D.x - 4 && wp.x < D.x + D.w + 4 && wp.y > D.y - 20 && wp.y < D.y + 4) { this.walkTo({ x: D.x + D.w / 2, y: D.y + 14 }, 'house'); return; }
      if (near(R, 6)) { this.walkTo(R, 'river'); return; }
      this.walkPath(this.findPath({ x: Phaser.Math.Clamp(wp.x, 4, t.W - 4), y: Phaser.Math.Clamp(wp.y, 26, t.H - 1) }, t.W, t.H));
    });
    for (const key of ['SPACE', 'E']) {
      this.keys[key].on('down', () => {
        if (this.session.typing || this.session.deco?.active) return;
        if (this.river.active) this.river.press();
        else if (this.sea.active) this.sea.press();
        else if (this.atRiver()) this.fish(this.river);
        else if (this.atSea()) this.fish(this.sea);
        else if (this.atDoor()) this.enterHouse();
      });
    }
  }

  walkTo(spot, wants) {
    this.walkPath(this.findPath(spot, COAST.W, COAST.H));
    this.wants = wants;
  }

  fish(rod) {
    if (rod === this.river ? !this.atRiver() : !this.atSea()) return;
    this.me.moving = false;
    rod.press();
  }

  atRiver() { const c = this.me.container, R = COAST.RIVER_SPOT; return Math.hypot(c.x - R.x, c.y - R.y) < 12; }
  atSea() { const c = this.me.container, S = COAST.SEA_SPOT; return waterOpen(this.session.store, 'sea') && Math.hypot(c.x - S.x, c.y - S.y) < 14; }
  atDoor() { const c = this.me.container, D = COAST.DOOR; return c.x > D.x - 2 && c.x < D.x + D.w + 2 && c.y < D.y + 20; }

  enterHouse() { if (this.atDoor()) this.goTo('aquahouse', null); }
  leave() { this.goTo('town', { x: 300, y: 96 }); }

  /** The sea gate: shut and padlocked until the River tank is full, then swung open. */
  drawGate(first) {
    this.gate?.destroy();
    const was = this.seaOpen;
    this.seaOpen = waterOpen(this.session.store, 'sea');
    const { GATE: G, HEDGE: HG } = COAST;
    const g = this.add.graphics().setDepth(G.y1 - 1);
    const x = HG.x + 5, w = HG.w - 10;
    if (!this.seaOpen) {
      for (let y = G.y0 - 8; y < G.y1; y += 3) { g.fillStyle(0xb8743c).fillRect(x, y, w, 2); g.fillStyle(0x8a5432).fillRect(x, y + 2, w, 1); }
      g.fillStyle(0x6b4430).fillRect(x + 1, G.y0 - 8, 1, G.y1 - G.y0 + 8).fillRect(x + w - 2, G.y0 - 8, 1, G.y1 - G.y0 + 8);
      const ly = (G.y0 + G.y1) / 2 - 4; // padlock
      g.fillStyle(0x4a3a4f).fillRect(x + w / 2 - 2, ly - 3, 4, 1).fillRect(x + w / 2 - 2, ly - 3, 1, 3).fillRect(x + w / 2 + 1, ly - 3, 1, 3);
      g.fillStyle(0xffd27f).fillRect(x + w / 2 - 2, ly, 5, 4);
      g.fillStyle(0x4a3a4f).fillRect(x + w / 2, ly + 1, 1, 2);
    } else {
      // the two halves, swung back against the hedge
      for (const [y0, h] of [[G.y0 - 9, 7], [G.y1 - 2, 7]]) { g.fillStyle(0xb8743c).fillRect(x - 2, y0, w + 4, h); g.fillStyle(0x8a5432).fillRect(x - 2, y0 + h - 1, w + 4, 1).fillRect(x - 2 + (w + 4) / 2, y0, 1, h); }
    }
    this.gate = g;
    if (!first && !was && this.seaOpen) this.gateOpened();
  }

  /** The River tank just filled while you're here: the gate swings open. */
  gateOpened() {
    const { GATE: G, HEDGE: HG } = COAST;
    this.session.sfx?.('fanfare', 2);
    const t = this.uiText('The sea gate is open!', 15, { color: '#fff6ea' }).setOrigin(0.5).setDepth(9700);
    t.setPosition(HG.x + HG.w / 2, G.y0 - 34).setStroke('#4a3a4f', 6 / ZOOM);
    this.tweens.add({ targets: t, y: t.y - 10, alpha: 0, delay: 2200, duration: 900, onComplete: () => t.destroy() });
  }

  free(x, y) {
    const { W, H, BRIDGE: B, PIER: P } = COAST;
    if (x < 1 || x > W - 2 || y < 26 || y > H - 1) return false;
    // off the left edge only along the path back to town
    if (x < 4 && (y < 88 || y > 104)) return false;
    const onBridge = x >= B.x && x < B.x + B.w && y > B.y + 3 && y < B.y + B.h - 1;
    if (!onBridge && Math.abs(x - riverX(y)) < RIVER_HALF + 2) return false;
    const onPier = x >= P.x && x < P.x + P.w - 2 && y > P.y + 2 && y < P.y + P.h;
    if (!onPier && x > seaEdge(y) - 2) return false;
    if (!this.seaOpen && x > COAST.HEDGE.x - 3) return false;
    const fx = x - FEET.w / 2, fy = y - FEET.h;
    return !this.room.solids.some((s) => fx < s.x + s.w && fx + FEET.w > s.x && fy < s.y + s.h && fy + FEET.h > s.y);
  }

  update(time, delta) {
    if (this.leaving) return;
    const dt = Math.min(delta, 100) / 1000;
    const { dx } = this.updateWalk(time, delta);
    this.updateCompanions(time, dt);
    this.updateAnimalTags();
    this.updateLighting();
    this.ambient(time, dt);
    const store = this.session.store;
    if (this.seaOpen !== waterOpen(store, 'sea')) this.drawGate(false);

    for (const rod of [this.river, this.sea]) {
      if (this.me.moving && rod.active) rod.cancel();
      rod.update(time);
    }
    const fishing = this.river.active || this.sea.active;
    this.riverPrompt.setVisible(!fishing && this.atRiver());
    this.seaPrompt.setVisible(!fishing && this.atSea());
    this.doorPrompt.setVisible(this.atDoor());
    const c = this.me.container;
    this.backPrompt.setVisible(c.x < 30 && c.y > 84 && c.y < 108);
    const nearGate = !this.seaOpen && c.x > COAST.HEDGE.x - 30;
    if (nearGate) {
      const left = missingFish(store, 'river').length, all = fishOf('river').length;
      this.gatePrompt.set(`🔒 The sea gate opens when the River tank is full · ${all - left} / ${all} kinds`);
    }
    this.gatePrompt.chip.setVisible(nearGate);

    if (this.wants && !this.moveTarget) {
      const w = this.wants;
      this.wants = null;
      if (w === 'river') this.fish(this.river);
      else if (w === 'sea') this.fish(this.sea);
      else if (w === 'house') this.enterHouse();
    }
    if (c.x <= 3 && dx < 0) this.leave();
  }
}
