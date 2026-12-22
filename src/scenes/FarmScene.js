// Meadow Farm, along the path west from the valley: twelve garden plots in a
// fenced field (two to start, more from the Shop), the greenhouse (build it and
// seasonal crops grow all year), a seed cart, the Crop Log board, and room to
// decorate with farm things. Your walking buddies come along.

import { WalkScene } from './WalkScene.js';
import { FARM, FARM_PLOTS as PLOTS, buildFarm } from '../maps/farm.js';
import { gridToCanvas, sparkleTexture } from '../art/sprites.js';
import { addLighting, seasonName } from '../core/lighting.js';
import { plotData, growth, harvest, cropTexture } from '../home/garden.js';
import { plotCount, CROPS, HARVEST, GREENHOUSE, hasGreenhouse } from '../core/catalog.js';
import { formatLeft } from '../pets/hatching.js';

const ZOOM = 4;
const FEET = { w: 10, h: 3 };
let ART;
const art = () => (ART ||= buildFarm());

export class FarmScene extends WalkScene {
  constructor() { super('farm'); }

  create() {
    const t = art();
    this.room = t;
    if (!this.textures.exists('farm_ground')) {
      this.textures.addCanvas('farm_ground', gridToCanvas(t.ground, t.W, t.H));
      t.sprites.forEach((s, i) => this.textures.addCanvas(`farm_obj_${i}`, gridToCanvas(s.pixels, s.w, s.h)));
    }
    this.add.image(0, 0, 'farm_ground').setOrigin(0).setDepth(-1000);
    t.sprites.forEach((s, i) => this.add.image(s.x, s.y, `farm_obj_${i}`).setOrigin(0).setDepth(s.depth));

    const cam = this.cameras.main;
    cam.setBounds(0, 0, t.W, t.H).setZoom(ZOOM).setRoundPixels(true);
    cam.fadeIn(350, 74, 58, 79);
    this.setupWalk({ zoom: ZOOM, speed: 48, spawn: this.spawn || FARM.SPAWN });
    cam.centerOn(this.me.container.x, this.me.container.y);
    cam.startFollow(this.me.container, true, 0.12, 0.12);
    this.updateLighting = addLighting(this, t.W, t.H, t.lights);
    this.setupCompanions(null);

    const F = FARM.FIELD, GH = FARM.GREENHOUSE, CT = FARM.CART, BD = FARM.BOARD;
    this.setupDecor('farm', {
      bounds: { x1: 6, x2: t.W - 6, y1: 66, y2: t.H - 2 },
      keepClear: [
        { x: F.x0 - 6, y: F.y0 - 12, w: F.x1 - F.x0 + 12, h: F.y1 - F.y0 + 20 }, // the field
        { x: F.x1, y: F.gate.y - 6, w: 22, h: F.gate.h + 12 },                 // its gate
        { x: 170, y: 144, w: t.W - 170, h: 24 },                                // the path in
        { x: GH.door.x - 6, y: GH.bot - 2, w: GH.door.w + 12, h: 20 },          // the greenhouse door
        { x: CT.x - 18, y: CT.y - 8, w: 36, h: 22 }, { x: BD.x - 12, y: BD.y - 6, w: 24, h: 22 },
      ],
      baseSolids: () => this.room.solids,
    });

    // plots: beds, crops and a prompt that follows the plot you're at
    this.plotBeds = this.add.graphics().setDepth(-900);
    this.plotCrops = PLOTS.map((p) => this.add.image(p.x, p.y + 3, cropTexture(this, 'carrot', 0)).setOrigin(0.5, 1).setDepth(p.y + 3).setVisible(false));
    this.plotPrompt = this.makeDynamicPrompt(0, 0, () => { const i = this.nearPlot(); if (i >= 0) this.usePlot(i); });
    this.bedCount = -1;
    this.nextPlotTick = 0;
    this.boards = this.add.graphics().setDepth(GH.bot + 0.5); // planks over the greenhouse until it's built

    this.cartPrompt = this.makePrompt('Seed Cart · Space to buy seeds', CT.x, CT.y - 36, () => this.useCart());
    this.boardPrompt = this.makePrompt('Crop Log · Space to read', BD.x, BD.y - 30, () => this.useBoard());
    this.ghPrompt = this.makeDynamicPrompt(GH.door.x + GH.door.w / 2, GH.bot - 20, () => this.useGreenhouse());
    this.exitPrompt = this.makePrompt('Valley →', t.W - 18, 140, () => this.walkPath(this.findPath({ x: t.W, y: 156 }, t.W, t.H)));

    this.input.on('pointerdown', (p, over) => {
      if (this.session.deco?.active) return;
      if ([this.cartPrompt, this.boardPrompt, this.exitPrompt, this.plotPrompt.chip, this.ghPrompt.chip].some((o) => over.includes(o)) || over.some((o) => o.isAnimal)) return;
      const wp = cam.getWorldPoint(p.x, p.y);
      this.path = null;
      this.wants = null;
      const to = (spot, wants) => { this.walkPath(this.findPath(spot, t.W, t.H)); this.wants = wants; };
      const tapped = PLOTS.findIndex((pl) => Math.abs(wp.x - pl.x) < 10 && Math.abs(wp.y - pl.y) < 7);
      if (tapped >= 0) return to({ x: PLOTS[tapped].x, y: PLOTS[tapped].y + 9 }, tapped);
      if (Math.abs(wp.x - CT.x) < 18 && wp.y > CT.y - 34 && wp.y < CT.y + 4) return to({ x: CT.x, y: CT.y + 8 }, 'cart');
      if (Math.abs(wp.x - BD.x) < 12 && wp.y > BD.y - 28 && wp.y < BD.y + 4) return to({ x: BD.x, y: BD.y + 8 }, 'board');
      if (wp.x > GH.x0 && wp.x < GH.x1 && wp.y > GH.top && wp.y < GH.bot + 4) return to({ x: GH.door.x + GH.door.w / 2, y: GH.bot + 8 }, 'greenhouse');
      this.walkPath(this.findPath({ x: Phaser.Math.Clamp(wp.x, 6, t.W - 1), y: Phaser.Math.Clamp(wp.y, 22, t.H - 1) }, t.W, t.H));
    });
    for (const key of ['SPACE', 'E']) {
      this.keys[key].on('down', () => {
        if (this.session.typing || this.session.deco?.active) return;
        const i = this.nearPlot();
        if (i >= 0) this.usePlot(i);
        else if (this.nearCart()) this.useCart();
        else if (this.nearBoard()) this.useBoard();
        else if (this.atGreenhouse()) this.useGreenhouse();
      });
    }
  }

  nearCart() { const c = this.me.container, CT = FARM.CART; return Math.abs(c.x - CT.x) < 18 && c.y > CT.y && c.y < CT.y + 18; }
  nearBoard() { const c = this.me.container, BD = FARM.BOARD; return Math.abs(c.x - BD.x) < 12 && c.y > BD.y && c.y < BD.y + 16; }
  atGreenhouse() { const c = this.me.container, GH = FARM.GREENHOUSE; return Math.abs(c.x - (GH.door.x + GH.door.w / 2)) < 14 && c.y > GH.bot - 2 && c.y < GH.bot + 16; }
  useCart() { if (this.nearCart()) this.session.seedShop?.open(); }
  useBoard() { if (this.nearBoard()) this.session.farm?.open('log'); }
  useGreenhouse() {
    if (!this.atGreenhouse()) return;
    if (!hasGreenhouse(this.session.store)) this.session.farm?.greenhouse();
    else this.session.ui.toast?.(`🌱 In the greenhouse it's always growing season: plant any seasonal crop in any plot.`);
  }

  // ---------- plots ----------
  nearPlot() {
    const c = this.me.container;
    let best = -1, bd = Infinity;
    PLOTS.forEach((p, i) => {
      const dx = Math.abs(c.x - p.x), dy = c.y - p.y;
      if (dx < 11 && dy > -4 && dy < 13 && dx + Math.abs(dy) < bd) { best = i; bd = dx + Math.abs(dy); }
    });
    return best;
  }

  usePlot(i) {
    const { session } = this, store = session.store;
    if (i >= plotCount(store)) return session.ui.toast?.('This plot is locked. Buy more garden plots in the Shop!');
    const p = plotData(store, i);
    if (!p) return session.garden?.open(i);
    const g = growth(p);
    if (!g.ready) return session.ui.toast?.(`${CROPS[p.crop].name} will be ready in ${formatLeft(g.left)}.`);
    const res = harvest(session, i);
    if (!res) return;
    const name = CROPS[res.crop].name.toLowerCase();
    if (res.golden) session.ui.toast?.(`✨ A golden ${name}! (+${HARVEST - 1} ${name}${HARVEST > 2 ? 's' : ''}) Golden crops sell for triple.`);
    else session.ui.toast?.(`Harvested ${HARVEST} ${name}s!${res.isNew ? ' A new crop for the Crop Log!' : ' Sell, cook or feed them to your pets.'}`);
    session.sfx?.('coin');
    for (let k = 0; k < (res.golden ? 10 : 4); k++) this.sparkleAt(PLOTS[i].x + (Math.random() - 0.5) * 12, PLOTS[i].y - Math.random() * 8);
  }

  sparkleAt(x, y) {
    const sp = this.add.image(x, y, sparkleTexture(this)).setDepth(y + 1).setScale(0.6);
    this.tweens.add({ targets: sp, y: y - 5, alpha: 0, scale: 0.2, duration: 800, onComplete: () => sp.destroy() });
  }

  updatePlots(time) {
    const store = this.session.store, count = plotCount(store);
    if (count !== this.bedCount) {
      this.bedCount = count;
      const g = this.plotBeds.clear();
      PLOTS.forEach((p, i) => {
        if (i >= count) { // a grassy spot waiting to be dug
          g.fillStyle(0x7a5236, 0.5).fillRect(p.x - 9, p.y - 5, 18, 11);
          return;
        }
        g.fillStyle(0x5c3a27).fillRect(p.x - 9, p.y - 5, 18, 11);
        g.fillStyle(0x734a31).fillRect(p.x - 8, p.y - 4, 16, 9);
        g.fillStyle(0x5c3a27);
        for (let k = -2; k <= 3; k += 2) g.fillRect(p.x - 7, p.y + k, 14, 1);
      });
    }
    const near = this.nearPlot();
    if (near >= 0) {
      const p = plotData(store, near);
      let text;
      if (near >= count) text = 'Plot · more in the Shop';
      else if (!p) text = 'Plot · Space to plant';
      else { const g = growth(p); text = g.ready ? `${CROPS[p.crop].name} · Space to harvest` : `${CROPS[p.crop].name} · ${formatLeft(g.left)}`; }
      this.plotPrompt.set(text);
      this.plotPrompt.chip.setPosition(PLOTS[near].x, PLOTS[near].y - 13);
    }
    this.plotPrompt.chip.setVisible(near >= 0);
    if (time < this.nextPlotTick) return;
    this.nextPlotTick = time + 250;
    PLOTS.forEach((pl, i) => {
      const img = this.plotCrops[i], p = i < count ? plotData(store, i) : null;
      img.setVisible(!!p);
      if (!p) return;
      const g = growth(p);
      img.setTexture(cropTexture(this, p.crop, g.stage));
      img.setScale(1, g.ready ? 1 + Math.sin(time / 300 + i) * 0.06 : 1);
      if (g.ready && Math.random() < 0.15) this.sparkleAt(pl.x + (Math.random() - 0.5) * 8, pl.y - 2 - Math.random() * 6);
    });
  }

  drawBoards() {
    const built = hasGreenhouse(this.session.store);
    if (built === this.ghBuilt) return;
    this.ghBuilt = built;
    const g = this.boards.clear(), GH = FARM.GREENHOUSE, D = GH.door;
    if (built) return;
    // planks across the door and a few panes, and a "to build" sign
    g.fillStyle(0x8a5a3c);
    g.fillRect(D.x - 2, GH.bot - 12, D.w + 4, 2).fillRect(D.x - 2, GH.bot - 6, D.w + 4, 2);
    g.fillRect(GH.x0 + 8, GH.bot - 26, 16, 2).fillRect(GH.x1 - 24, GH.bot - 30, 16, 2);
    g.fillStyle(0x4a3a4f).fillRect(D.x + D.w + 4, GH.bot - 12, 1, 12);
    g.fillStyle(0xfff6ea).fillRect(D.x + D.w + 1, GH.bot - 17, 8, 6);
    g.fillStyle(0xe0a83a).fillRect(D.x + D.w + 3, GH.bot - 15, 4, 2);
  }

  free(x, y) {
    const { W, H, EXIT } = FARM;
    const onPath = y > EXIT.y && y < EXIT.y + EXIT.h;
    if (x < 4 || x > (onPath ? W + 2 : W - 4) || y < 22 || y > H - 1) return false;
    const fx = x - FEET.w / 2, fy = y - FEET.h;
    return !this.room.solids.some((s) => fx < s.x + s.w && fx + FEET.w > s.x && fy < s.y + s.h && fy + FEET.h > s.y) && !this.decorBlocked(fx, fy, FEET.w, FEET.h);
  }

  update(time, delta) {
    if (this.leaving) return;
    const dt = Math.min(delta, 100) / 1000;
    this.updateWalk(time, delta);
    this.updateCompanions(time, dt);
    this.updateAnimalTags();
    this.updateLighting();
    this.updateDecor();
    this.updatePlots(time);
    this.drawBoards();

    const store = this.session.store, c = this.me.container;
    this.cartPrompt.setVisible(this.nearCart());
    this.boardPrompt.setVisible(this.nearBoard());
    const atGh = this.atGreenhouse();
    if (atGh) {
      const G = GREENHOUSE;
      this.ghPrompt.set(hasGreenhouse(store) ? `Greenhouse · seasonal crops grow all year (it's ${seasonName()})` : `Greenhouse · Space to build · ${G.price} coins + ${G.wood} wood · Lv ${G.level}`);
    }
    this.ghPrompt.chip.setVisible(atGh);
    this.exitPrompt.setVisible(c.x > FARM.W - 40 && c.y > FARM.EXIT.y - 6 && c.y < FARM.EXIT.y + FARM.EXIT.h + 6);

    if (this.wants != null && !this.moveTarget) {
      const w = this.wants;
      this.wants = null;
      if (typeof w === 'number') { if (this.nearPlot() === w) this.usePlot(w); }
      else if (w === 'cart') this.useCart();
      else if (w === 'board') this.useBoard();
      else if (w === 'greenhouse') this.useGreenhouse();
    }
    if (c.x >= FARM.W - 4.5) this.goTo('valley', { x: 10, y: 152 });
  }
}
