import { WalkScene } from './WalkScene.js';
import { buildWorld } from '../maps/world.js';
import { gridToCanvas, petTexture, heartBubbleTexture, PETS } from '../art/sprites.js';
import { addLighting } from '../core/lighting.js';
import { Fishing } from '../fishing/fishing.js';
import { PLOTS, plotData, growth, harvest, cropTexture } from '../home/garden.js';
import { plotCount, CROPS, HARVEST } from '../core/catalog.js';
import { sparkleTexture } from '../art/sprites.js';
import { formatLeft } from '../pets/hatching.js';
import { addAmbient } from '../maps/ambient.js';
import { placedOf } from '../home/furniture.js';
import { trySit } from '../home/together.js';
import { treeState, treeCanvas, waterTree, treeLabel, prizeText, STAGES } from '../home/ourtree.js';
import { FOREST, buildForest, forestTreeArt } from '../maps/forest.js';
import { addObservatory, OBS_SOLID, OBS_CLEAR } from '../home/observatory.js';
import { SWINGS, CHOPS_PER_DAY, isFelled, chopsToday, fellTree } from '../home/woods.js';

export const VALLEY_W = 312; // what fits on screen (the game's size)
export const WORLD_W = FOREST.X0 + FOREST.W; // the valley plus the woods to the east
export const VALLEY_H = 192;
export const VALLEY_ZOOM = 4;

let WORLD; // built once, shared by every visit
const world = () => (WORLD ||= buildWorld());
let WOODS;
const woods = () => (WOODS ||= buildForest());

// Collision for things the handoff draws but doesn't list as solid (native px, feet coordinates).
// Our Tree (ourtree.js): its spot in the valley, by its trunk's foot.
const TREE = { x: 200, y: 172 };
const TREE_TAP = { x: TREE.x - 16, y: TREE.y - 46, w: 32, h: 50 };

const EXTRA_SOLIDS = [
  { x: TREE.x - 3, y: TREE.y - 3, w: 6, h: 3 }, // our tree's trunk
  { x: 26, y: 84, w: 64, h: 26 },   // cottage
  { x: 198, y: 92, w: 84, h: 26 },  // pet house
  OBS_SOLID, // the old observatory's base
];
// Places that must stay clear when decorating (doors, the dock, the stairs, the plots).
const KEEP_CLEAR = [
  { x: 44, y: 106, w: 28, h: 18 },   // cottage door
  { x: 222, y: 112, w: 36, h: 16 },  // pet house door
  { x: 116, y: 140, w: 22, h: 40 },  // dock
  { x: 134, y: 24, w: 28, h: 32 },   // stairs to town
  { x: TREE.x - 14, y: TREE.y - 10, w: 28, h: 18 }, // our tree
  OBS_CLEAR, // the old observatory
];
const DOCK = { x: 120, y: 144, w: 14, h: 34 };
const DOOR = { x: 228, y: 94, w: 24, h: 24 };      // the Pet House barn door (tap target)
const DOOR_ZONE = { x: 229, y: 116, w: 22, h: 10 }; // stand here to go in
const HOME_DOOR = { x: 50, y: 92, w: 16, h: 18 };     // the cottage door (tap target)
const HOME_ZONE = { x: 50, y: 112, w: 16, h: 8 };     // stand here to go home
const FEET = { w: 10, h: 3 };
const DOCK_END = { x: 120, y: 164, w: 14, h: 15 }; // stand here to fish
const LIGHTS = [[39, 93, 16], [77, 93, 16], [212, 101, 14], [268, 101, 14], [240, 38, 18]];
const STAIRS_TOP = { x: 140, y: 26, w: 16, h: 8 }; // walk up here to go to town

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
    if (!this.textures.exists('forest_ground')) this.textures.addCanvas('forest_ground', gridToCanvas(woods().ground, FOREST.W, FOREST.H));
    this.add.image(FOREST.X0, 0, 'forest_ground').setOrigin(0).setDepth(-1000);
    w.sprites.forEach((s, i) => this.add.image(s.x, s.y, `valley_obj_${i}`).setOrigin(0).setDepth(s.depth));

    const cam = this.cameras.main;
    cam.setBounds(0, 0, WORLD_W, VALLEY_H).setZoom(VALLEY_ZOOM).setRoundPixels(true);
    cam.centerOn(VALLEY_W / 2, VALLEY_H / 2);
    cam.fadeIn(350, 74, 58, 79);

    this.setupWalk({ zoom: VALLEY_ZOOM, speed: 48, spawn: this.spawn || { x: (this.session.profile.style === 'girl' ? 168 : 128) + Math.round(Math.random() * 6 - 3), y: 134 } }); // side by side, a few steps apart

    // The camera stays put in the valley and only slides over when you walk toward the woods.
    cam.startFollow(this.me.container, true, 0.12, 0.12);
    cam.setDeadzone(VALLEY_W * 0.8, VALLEY_H);
    cam.centerOn(this.me.container.x < VALLEY_W * 0.85 ? VALLEY_W / 2 : Math.min(WORLD_W - VALLEY_W / 2, this.me.container.x), VALLEY_H / 2);
    this.setupWoods();

    this.makePets();
    this.makeDoorPrompt();
    this.fishing = new Fishing(this);
    this.extraState = () => this.fishing.publicState();
    this.dockPrompt = this.makePrompt('Dock · Space to fish', 127, 141, () => this.useDock());
    this.homePrompt = this.makePrompt('Our Cottage · tap to enter', 58, 88, () => (this.atHomeDoor() ? this.enterCottage() : ((this.moveTarget = { x: 58, y: 114 }), (this.wantsHome = true))));
    this.events.once('shutdown', () => this.fishing.cancel());
    this.treeImg = this.add.image(TREE.x, TREE.y + 2, '__DEFAULT').setOrigin(0.5, 1).setDepth(TREE.y);
    this.treeKey = null;
    this.treePrompt = this.makeDynamicPrompt(TREE.x, TREE.y - 50, () => (this.nearTree() ? this.waterOurTree() : this.walkToTree()));
    this.wantsTree = false;
    this.updateLighting = addLighting(this, WORLD_W, VALLEY_H, LIGHTS);
    this.setupDecor('valley', {
      bounds: { x1: 6, x2: WORLD_W - FOREST.EDGE - 6, y1: 52, y2: VALLEY_H - 2 },
      keepClear: [...KEEP_CLEAR, ...PLOTS.map((p) => ({ x: p.x - 8, y: p.y - 5, w: 16, h: 14 }))],
      baseSolids: () => this.solids,
      terrainOk: (r) => [[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.h], [r.x + r.w, r.y + r.h], [r.x + r.w / 2, r.y + r.h / 2]].every(([x, y]) => this.terrainFree(x, y)) && this.clearOfTrees(r),
    });
    this.setupPlots();
    this.obs = addObservatory(this);
    const pond = w.pond;
    this.ambient = addAmbient(this, {
      area: { x: 10, y: 56, w: VALLEY_W - 20, h: VALLEY_H - 64 },
      water: [{ x: pond.x, y: pond.y, rx: pond.rx - 2, ry: pond.ry - 2 }],
      trees: () => placedOf(this.session.store, 'valley').filter((p) => p.item.startsWith('tree_')).map((p) => ({ x: p.x, y: p.y, kind: p.item.slice(5) })),
      skyTop: 26,
    });
    this.townPrompt = this.makePrompt('Town ↑ · shops', 148, 50, () => this.walkPath(this.findPath({ x: 148, y: 30 }, WORLD_W, VALLEY_H)));

    this.input.on('pointerdown', (p, over) => {
      if (this.session.deco?.active) return; // decorating: the tap places things
      if (over.includes(this.townPrompt)) return;
      if (over.includes(this.doorPrompt) || over.includes(this.dockPrompt) || over.includes(this.homePrompt) || over.includes(this.plotPrompt.chip) || over.includes(this.treePrompt.chip) || over.includes(this.seatPrompt?.chip) || over.includes(this.chopPrompt.chip) || over.includes(this.obs.prompt.chip) || (!this.fishing.active && over.some((o) => o.isAnimal))) return;
      if (this.fishing.active) return this.fishing.press(); // a tap anywhere reels in
      this.path = null;
      this.wantsTree = false;
      this.wantsChop = null;
      this.obs.cancel();
      { const t = cam.getWorldPoint(p.x, p.y); if (inRect(t.x, t.y, TREE_TAP)) return this.walkToTree(); }
      { const t = cam.getWorldPoint(p.x, p.y); if (this.obs.tap(t.x, t.y)) return; }
      { const t = cam.getWorldPoint(p.x, p.y), ft = this.forestTreeAt(t.x, t.y); if (ft) return this.walkToChop(ft); }
      const wp = cam.getWorldPoint(p.x, p.y);
      if (inRect(wp.x, wp.y, DOCK) || inRect(wp.x, wp.y, DOCK_END)) { this.useDock(); return; }
      const tapped = PLOTS.findIndex((pl) => Math.abs(wp.x - pl.x) < 8 && Math.abs(wp.y - pl.y) < 6);
      if (tapped >= 0) {
        // Walk to just below the plot, then use it.
        this.walkPath(this.findPath({ x: PLOTS[tapped].x, y: PLOTS[tapped].y + 4 }, WORLD_W, VALLEY_H));
        this.wantsPlot = tapped;
        this.wantsDoor = this.wantsHome = false;
        return;
      }
      this.wantsPlot = -1;
      if (inRect(wp.x, wp.y, HOME_DOOR) || inRect(wp.x, wp.y, HOME_ZONE)) {
        this.walkPath(this.findPath({ x: 58, y: 114 }, WORLD_W, VALLEY_H));
        this.wantsHome = true;
        this.wantsDoor = false;
        return;
      }
      this.wantsHome = false;
      if (inRect(wp.x, wp.y, DOOR) || inRect(wp.x, wp.y, DOOR_ZONE)) {
        this.walkPath(this.findPath({ x: 240, y: 121 }, WORLD_W, VALLEY_H));
        this.wantsDoor = true;
      } else {
        this.walkPath(this.findPath({ x: Phaser.Math.Clamp(wp.x, 6, WORLD_W - FOREST.EDGE - 4), y: Phaser.Math.Clamp(wp.y, 28, VALLEY_H - 1) }, WORLD_W, VALLEY_H));
        this.wantsDoor = false;
      }
    });
    for (const key of ['SPACE', 'E']) {
      this.keys[key].on('down', () => {
        if (this.session.typing || this.session.deco?.active) return;
        if (this.seat) trySit(this); // stand up
        else if (this.atDoor()) this.enterPetHouse();
        else if (this.atHomeDoor()) this.enterCottage();
        else if (this.fishing.active || this.atDock()) this.fishing.press();
        else if (this.nearPlot() >= 0) this.usePlot(this.nearPlot());
        else if (this.nearTree()) this.waterOurTree();
        else if (this.obs.near()) this.obs.use();
        else if (this.nearForestTree()) this.swingAt(this.nearForestTree());
        else trySit(this);
      });
    }
  }

  // ---------- pets ----------
  makePets() {
    const at = (id, x, y) => this.add.image(x, y, petTexture(this, id)).setOrigin(0.5, 1).setDepth(y);
    const shadow = (x, y) => this.add.ellipse(x + 1, y, 11, 3, 0x3a2a5c, 0.3).setDepth(y - 0.5);
    // Your walking buddies follow you; pets at home stay in the Pet House.
    this.setupCompanions(null);
    // Yard pets idle in place (they become real, collectable pets in the Pets step).
    this.yardPets = [['pip', 258, 160], ['bun', 290, 151], ['ember', 272, 180]].map(([id, x, y], i) => {
      shadow(x, y);
      return { sprite: at(id, x, y), phase: i * 1.7 };
    });
    this.bunHeart = this.add.image(288, 137, heartBubbleTexture(this)).setOrigin(0.5, 1).setDepth(9500);
    ['pip', 'bun', 'ember'].forEach((id, i) => this.makeAnimal(this.yardPets[i].sprite, 'visitor', id, () => `${PETS[id].name} · visitor`));
  }

  updatePets(time, dt) {
    this.updateCompanions(time, dt);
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

  // ---------- garden ----------
  setupPlots() {
    this.plotBeds = this.add.graphics().setDepth(-900);
    this.plotCrops = PLOTS.map((p) => this.add.image(p.x, p.y + 3, cropTexture(this, 'carrot', 0)).setOrigin(0.5, 1).setDepth(p.y + 3).setVisible(false));
    this.plotPrompt = this.makeDynamicPrompt(0, 0, () => { const i = this.nearPlot(); if (i >= 0) this.usePlot(i); });
    this.bedCount = -1;
    this.wantsPlot = -1;
    this.nextPlotTick = 0;
  }

  nearPlot() {
    const c = this.me.container;
    let best = -1, bd = Infinity;
    PLOTS.forEach((p, i) => {
      const dx = Math.abs(c.x - p.x), dy = c.y - p.y;
      if (dx < 9 && dy > -6 && dy < 9 && dx + Math.abs(dy) < bd) { best = i; bd = dx + Math.abs(dy); }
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
    const crop = harvest(session, i);
    if (crop) {
      session.ui.toast?.(`Harvested ${HARVEST} ${CROPS[crop].name.toLowerCase()}s! Sell them or feed your pets (Bag).`);
      for (let k = 0; k < 4; k++) this.sparkleAt(PLOTS[i].x + (Math.random() - 0.5) * 10, PLOTS[i].y - Math.random() * 6);
    }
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
        if (i >= count) return;
        g.fillStyle(0x5c3a27).fillRect(p.x - 7, p.y - 4, 14, 9);
        g.fillStyle(0x734a31).fillRect(p.x - 6, p.y - 3, 12, 7);
        g.fillStyle(0x5c3a27);
        for (let k = -2; k <= 2; k += 2) g.fillRect(p.x - 5, p.y + k, 10, 1);
      });
    }
    // The prompt follows the plot you're at.
    const near = this.nearPlot();
    if (near >= 0) {
      const p = plotData(store, near);
      let text;
      if (near >= count) text = 'Plot · more in the Shop';
      else if (!p) text = 'Plot · Space to plant';
      else { const g = growth(p); text = g.ready ? `${CROPS[p.crop].name} · Space to harvest` : `${CROPS[p.crop].name} · ${formatLeft(g.left)}`; }
      this.plotPrompt.set(text);
      this.plotPrompt.chip.setPosition(PLOTS[near].x, PLOTS[near].y - 12);
    }
    this.plotPrompt.chip.setVisible(near >= 0);
    if (this.wantsPlot >= 0 && !this.moveTarget) { const i = this.wantsPlot; this.wantsPlot = -1; if (this.nearPlot() === i) this.usePlot(i); }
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

  atHomeDoor() {
    const c = this.me.container;
    return inRect(c.x, c.y, HOME_ZONE);
  }

  enterCottage() {
    this.goTo('cottage', null, { x: 58, y: 100, zoom: 7 });
  }

  enterPetHouse() {
    this.goTo('pethouse', null, { x: 240, y: 104, zoom: 7 });
  }

  // ---------- collision ----------
  // ---------- the woods (maps/forest.js, home/woods.js) ----------
  setupWoods() {
    this.forestSprites = new Map(); // tree id -> { img, shadow, tree }
    this.chopHits = new Map();
    this.nextSwing = 0;
    this.wantsChop = null;
    this.woodSolids = [];
    this.chopPrompt = this.makeDynamicPrompt(0, 0, () => { const t = this.nearForestTree(); if (t) this.swingAt(t); });
    for (const t of woods().trees) {
      const key = `forest_${t.kind}`;
      if (!this.textures.exists(key)) this.textures.addCanvas(key, forestTreeArt(t.kind).canvas);
    }
    this.syncWoods(true);
  }

  standingTrees() {
    const store = this.session.store;
    return woods().trees.filter((t) => !isFelled(store, t.id));
  }

  /** Adds sprites for standing trees, and fells the ones that are gone (your partner's too). */
  syncWoods(first = false) {
    const standing = new Set(this.standingTrees().map((t) => t.id));
    for (const t of woods().trees) {
      const s = this.forestSprites.get(t.id);
      if (standing.has(t.id) && !s) {
        const img = this.add.image(t.x, t.y, `forest_${t.kind}`).setOrigin(0.5, 1).setDepth(t.y);
        const shadow = this.add.ellipse(t.x + 1, t.y, 14, 4, 0x3a2a5c, 0.3).setDepth(t.y - 0.5);
        this.forestSprites.set(t.id, { img, shadow, tree: t });
      } else if (!standing.has(t.id) && s) {
        this.forestSprites.delete(t.id);
        if (first) { s.img.destroy(); s.shadow.destroy(); continue; }
        this.tweens.add({ targets: s.img, angle: t.x > this.me.container.x ? 88 : -88, alpha: 0, duration: 700, ease: 'Quad.easeIn', onComplete: () => s.img.destroy() });
        this.tweens.add({ targets: s.shadow, alpha: 0, duration: 700, onComplete: () => s.shadow.destroy() });
        this.leafBurst(t.x, t.y - 14, 10);
      }
    }
    this.woodSolids = this.standingTrees().map((t) => ({ x: t.x - 3, y: t.y - 3, w: 6, h: 3 }));
  }

  /** No decorating on top of a standing tree. */
  clearOfTrees(r) {
    return this.standingTrees().every((t) => r.x > t.x + 9 || r.x + r.w < t.x - 9 || r.y > t.y + 3 || r.y + r.h < t.y - 12);
  }

  forestTreeAt(x, y) {
    return this.standingTrees().find((t) => x > t.x - 9 && x < t.x + 9 && y > t.y - 28 && y < t.y + 3) || null;
  }

  nearForestTree() {
    const c = this.me.container;
    let best = null, bd = 14;
    for (const t of this.standingTrees()) {
      const d = Math.hypot(c.x - t.x, c.y - (t.y + 5));
      if (d < bd) { best = t; bd = d; }
    }
    return best;
  }

  walkToChop(t) {
    this.walkPath(this.findPath({ x: t.x + (this.me.container.x < t.x ? -6 : 6), y: t.y + 5 }, WORLD_W, VALLEY_H));
    this.wantsChop = t.id;
  }

  swingAt(t) {
    const now = performance.now();
    if (now < this.nextSwing) return;
    this.nextSwing = now + 320;
    const { session } = this, me = session.profile.name || 'You';
    if (chopsToday(session.store, me) >= CHOPS_PER_DAY) {
      return session.ui.toast?.(`You've felled ${CHOPS_PER_DAY} trees today and your arms are tired. More tomorrow! 🌙`);
    }
    this.me.sprite.setFlipX(t.x < this.me.container.x);
    const s = this.forestSprites.get(t.id);
    if (s) this.tweens.add({ targets: s.img, angle: { from: -4, to: 4 }, duration: 60, yoyo: true, repeat: 1, onComplete: () => s.img.setAngle(0) });
    session.sfx?.('thump');
    this.leafBurst(t.x, t.y - 16, 3);
    const hits = (this.chopHits.get(t.id) || 0) + 1;
    this.chopHits.set(t.id, hits);
    if (hits < SWINGS) return;
    this.chopHits.delete(t.id);
    Promise.resolve(session.atomic(() => fellTree(session, t))).then((res) => {
      if (!res || res.error === 'gone') return;
      if (res.error === 'tired') return session.ui.toast?.(`You've felled ${CHOPS_PER_DAY} trees today. More tomorrow! 🌙`);
      session.sfx?.('crack');
      const extra = res.bonus?.tokens ? ' and an egg token hidden in a nest! ✨' : res.bonus?.coins ? ` and ${res.bonus.coins} coins in a hollow!` : '.';
      session.ui.toast?.(`Timber! 🌲 +${res.wood} wood${extra}${res.left ? ` (${res.left} more today)` : ' That\'s all for today.'}`);
      this.syncWoods();
    });
  }

  leafBurst(x, y, n) {
    for (let i = 0; i < n; i++) {
      const l = this.add.rectangle(x + (Math.random() - 0.5) * 12, y + (Math.random() - 0.5) * 8, 1, 1, Math.random() < 0.5 ? 0x6cb85c : 0xd9a04a).setDepth(9000);
      this.tweens.add({ targets: l, y: l.y + 10 + Math.random() * 8, x: l.x + (Math.random() - 0.5) * 10, alpha: 0, duration: 900 + Math.random() * 500, onComplete: () => l.destroy() });
    }
  }

  updateWoods() {
    const felledSig = this.standingTrees().length;
    if (felledSig !== this.forestSprites.size) this.syncWoods();
    const t = !this.session.deco?.active && !this.seat ? this.nearForestTree() : null;
    if (t) {
      const left = CHOPS_PER_DAY - chopsToday(this.session.store, this.session.profile.name || 'You');
      this.chopPrompt.set(left > 0 ? `🪓 Chop · Space${this.chopHits.get(t.id) ? ` (${this.chopHits.get(t.id)}/${SWINGS})` : ''}` : 'Too tired today 🌙');
      this.chopPrompt.chip.setPosition(t.x, t.y - 32);
    }
    this.chopPrompt.chip.setVisible(!!t);
    if (this.wantsChop && !this.moveTarget) {
      const near = this.nearForestTree();
      if (near && near.id === this.wantsChop) this.swingAt(near);
      this.wantsChop = null;
    }
  }

  // ---------- our tree ----------
  nearTree() {
    const c = this.me.container;
    return Phaser.Math.Distance.Between(c.x, c.y, TREE.x, TREE.y + 6) < 20;
  }

  walkToTree() {
    this.walkPath(this.findPath({ x: TREE.x, y: TREE.y + 7 }, WORLD_W, VALLEY_H));
    this.wantsTree = true;
  }

  partnerName() {
    return this.session.remotes.values().next().value?.name || null;
  }

  updateTree() {
    const me = this.session.profile.name || 'You';
    const st = treeState(this.session.store, me);
    const key = `ourtree_${st.stage}_${st.iWatered ? 1 : 0}`;
    if (key !== this.treeKey) {
      if (!this.textures.exists(key)) this.textures.addCanvas(key, treeCanvas(st.stage, st.iWatered));
      this.treeImg.setTexture(key);
      this.treeKey = key;
    }
    const near = this.nearTree();
    if (near) {
      this.treePrompt.set(treeLabel(st, this.partnerName()));
      this.treePrompt.chip.setPosition(TREE.x, Math.max(12, TREE.y - this.treeImg.height + 6));
    }
    this.treePrompt.chip.setVisible(near && !this.session.deco?.active);
    if (this.wantsTree && !this.moveTarget) {
      this.wantsTree = false;
      if (near) this.waterOurTree();
    }
  }

  waterOurTree() {
    const { session } = this;
    Promise.resolve(session.atomic(() => waterTree(session))).then((res) => {
      if (!res) return;
      const st = treeState(session.store, session.profile.name || 'You');
      if (res.already) {
        return session.ui.toast?.(st.bothToday ? 'You both watered it today 💕 Come back tomorrow!' : `You watered it today 💧 It grows when ${this.partnerName() || 'your partner'} waters it too.`);
      }
      session.sfx?.('pop');
      this.waterDrops();
      if (res.prizes.length) {
        const top = res.prizes[res.prizes.length - 1];
        session.ui.toast?.(`🌳 Our tree grew into ${STAGES[top.stage].name}! You got ${res.prizes.map(prizeText).join(' + ')}.`);
        session.sfx?.('fanfare', 2);
      } else if (!st.bothToday) {
        session.ui.toast?.(`💧 Watered! It grows today once ${this.partnerName() || 'your partner'} waters it too.`);
      }
    });
  }

  waterDrops() {
    for (let i = 0; i < 9; i++) {
      const x = TREE.x + (Math.random() - 0.5) * 14, y0 = TREE.y - 14 - Math.random() * 8;
      const d = this.add.rectangle(x, y0, 1, 2, 0x8fd3ff).setDepth(TREE.y + 1).setAlpha(0);
      this.tweens.add({ targets: d, alpha: 1, y: TREE.y + 1, delay: i * 60, duration: 420, ease: 'Quad.easeIn', onComplete: () => d.destroy() });
    }
  }

  free(x, y) {
    const w = this.world;
    if (x < 4 || x > WORLD_W - FOREST.EDGE || y < 8 || y > VALLEY_H - 1) return false;
    const fx = x - FEET.w / 2, fy = y - FEET.h;
    for (const s of this.solids) {
      if (fx < s.x + s.w && fx + FEET.w > s.x && fy < s.y + s.h && fy + FEET.h > s.y) return false;
    }
    for (const s of this.woodSolids || []) {
      if (fx < s.x + s.w && fx + FEET.w > s.x && fy < s.y + s.h && fy + FEET.h > s.y) return false;
    }
    if (this.decorBlocked(fx, fy, FEET.w, FEET.h)) return false;
    // Cliff face: only the stairs go through it; above the cliff only the stairs top.
    for (const sx of [fx, x, fx + FEET.w]) {
      const top = w.cliffTop(Math.floor(sx));
      const onStairs = sx > w.ST0 + 1 && sx < w.ST1 - 1;
      if (!onStairs && y <= top + w.FACE + 2) return false;
    }
    // Pond (the dock is walkable).
    const p = w.pond, ex = (x - p.x) / (p.rx + 1), ey = (y - p.y) / (p.ry + 1);
    if (ex * ex + ey * ey < 1 && !inRect(x, y, DOCK)) return false;
    return true;
  }

  /** Ground you could build on: not the cliff, not in the pond. */
  terrainFree(x, y) {
    const w = this.world;
    if (y <= w.cliffTop(Math.floor(x)) + w.FACE + 4) return false;
    const p = w.pond, ex = (x - p.x) / (p.rx + 2), ey = (y - p.y) / (p.ry + 2);
    return ex * ex + ey * ey >= 1;
  }

  update(time, delta) {
    if (this.leaving) return;
    const { dy } = this.updateWalk(time, delta);
    this.updatePets(time, Math.min(delta, 100) / 1000);
    this.updateAnimalTags();
    this.updateLighting();
    this.updateDecor();
    this.updatePlots(time);
    this.updateTree();
    this.updateWoods(time);
    this.obs.update();
    { // in the woods the camera keeps you nearer the middle, so the far end (the observatory) comes into view
      const dz = this.me.container.x > VALLEY_W ? VALLEY_W * 0.3 : VALLEY_W * 0.8;
      if (dz !== this.deadzoneW) { this.deadzoneW = dz; this.cameras.main.setDeadzone(dz, VALLEY_H); }
    }
    this.ambient(time, Math.min(delta, 100) / 1000);
    if (this.me.moving && this.fishing.active) this.fishing.cancel();
    this.fishing.update(time);
    this.dockPrompt.setVisible(!this.fishing.active && Phaser.Math.Distance.Between(this.me.container.x, this.me.container.y, 127, 170) < 18);

    const near = this.atDoor() || Phaser.Math.Distance.Between(this.me.container.x, this.me.container.y, 240, 121) < 26;
    this.doorPrompt.setVisible(near);
    if (this.atDoor() && ((dy < 0 && !this.moveTarget) || (this.wantsDoor && !this.moveTarget))) this.enterPetHouse(); // a walk that only passes over the mat doesn't go in
    const c = this.me.container;
    this.homePrompt.setVisible(this.atHomeDoor() || Phaser.Math.Distance.Between(c.x, c.y, 58, 114) < 22);
    if (this.atHomeDoor() && ((dy < 0 && !this.moveTarget) || (this.wantsHome && !this.moveTarget))) this.enterCottage();
    this.townPrompt.setVisible(Math.abs(c.x - 148) < 14 && c.y < 66 && c.y > 34);
    if (inRect(c.x, c.y, STAIRS_TOP) && dy <= 0) this.goTo('town', null, { x: 148, y: 20, zoom: 5 });
  }
}
