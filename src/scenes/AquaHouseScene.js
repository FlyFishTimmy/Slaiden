// The Aquarium house by the river: the River tank and the Sea tank, side by
// side. The Sea tank sits under a curtain until the River tank is complete.
// Walk up to a tank (or tap it) to look closer; tap a fish to open its card.

import { WalkScene } from './WalkScene.js';
import { gridToCanvas, fishTexture, sparkleTexture, bubbleTexture } from '../art/sprites.js';
import { addLighting } from '../core/lighting.js';
import { FISH, WATERS, RARITY_COLOR, fishOf } from '../fishing/fishing.js';
import { aquariumFish, fishPose, tankCapacity, missingFish, waterOpen } from '../fishing/aquarium.js';
import { openAnimalCard } from '../pets/cards.js';
import { tankFx } from '../fishing/tankdecor.js';

const ZOOM = 7, VIEW_ZOOM = 13;
const FEET = { w: 10, h: 3 };
export const AQUA = {
  W: 200, H: 110,
  TANKS: {
    river: { x: 10, y: 8, w: 84, h: 46 },
    sea: { x: 106, y: 8, w: 84, h: 46 },
  },
  DOOR: { x: 90, y: 104, w: 20 },
  SPAWN: { x: 100, y: 100 },
  BOUNDS: { x1: 8, x2: 192, y1: 66, y2: 106 },
  LEAVE: { scene: 'coast', spawn: { x: 168, y: 84 } },
  LIGHTS: [[100, 24, 16], [52, 70, 18], [148, 70, 18]],
  LAMPS: [100],
  look: { wall: '#e2f1fa', wall2: '#cfe6f5', wave: '#8fc0f0', waveHi: '#bfe6fb', rug: ['#9fd8ff', '#bfe6fb'], mat: ['#ff9fb2', '#ffd6f0'], frame: ['#6b4430', '#8a5a3c', '#8a5432'] },
};
// The Glacier Aquarium in Frostfall: one wide Ice tank in a frosty hall.
export const ICE = {
  W: 200, H: 110,
  TANKS: { ice: { x: 40, y: 8, w: 120, h: 46 } },
  DOOR: { x: 90, y: 104, w: 20 },
  SPAWN: { x: 100, y: 100 },
  BOUNDS: { x1: 8, x2: 192, y1: 66, y2: 106 },
  LEAVE: { scene: 'winter', spawn: { x: 253, y: 96 } },
  LIGHTS: [[20, 24, 16], [180, 24, 16], [60, 74, 18], [140, 74, 18]],
  LAMPS: [20, 180],
  look: { wall: '#eef6ff', wall2: '#d8e8fa', wave: '#c9ddf5', waveHi: '#ffffff', rug: ['#cfe0f5', '#f4f8ff'], mat: ['#e0453f', '#fff6ea'], frame: ['#5a7fa8', '#8fb8e0', '#4a6a90'], snow: true },
};
const DEPTH = 61; // fish draw above the tank art, below players (whose depth is their y ≥ 66)
const FX = { Epic: { tint: 0xc9b8ff, glow: 26, every: 700 }, Legendary: { tint: 0xffd27f, glow: 34, every: 220 } };

const ARTS = {};
function buildHouse(cfg) {
  const { W, H, TANKS, look: L } = cfg;
  const G = new Array(W * H).fill(null);
  let seed = 777;
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const px = (x, y, c) => { x = Math.floor(x); y = Math.floor(y); if (c && x >= 0 && y >= 0 && x < W && y < H) G[y * W + x] = c; };
  const rect = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(x + i, y + j, c); };
  const ell = (cx, cy, rx, ry, c) => { for (let y = Math.floor(cy - ry - 1); y <= cy + ry; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx; x++) { const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry; if (dx * dx + dy * dy <= 1) px(x, y, c); } };

  // wall: soft blue with a wave border; floor: warm planks
  for (let y = 0; y < 62; y++) for (let x = 0; x < W; x++) px(x, y, (x + Math.round(3 * Math.sin(y / 3))) % 12 === 0 ? L.wall2 : L.wall);
  if (L.snow) { // snowflakes on the frosty wall
    for (let k = 0; k < 26; k++) { const x = 4 + Math.floor(rnd() * (W - 8)), y = 3 + Math.floor(rnd() * 50); for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) px(x + dx, y + dy, k % 3 ? '#ffffff' : '#bfe6fb'); }
  }
  for (let x = 0; x < W; x++) { const wy = 58 + Math.round(1.5 * Math.sin(x / 4)); rect(x, wy, 1, 62 - wy, L.wave); px(x, wy, L.waveHi); }
  rect(0, 62, W, 2, '#6b8fa8');
  for (let y = 64; y < H; y++) for (let x = 0; x < W; x++) px(x, y, (y - 64) % 7 === 6 ? '#a8754a' : (x + Math.floor((y - 64) / 7) * 13) % 31 === 0 ? '#a8754a' : rnd() < 0.08 ? '#c48a50' : '#d29d66');
  rect(0, 64, W, 1, '#8a5a3c');
  // a round rug and the door mat
  ell(100, 88, 34, 10, L.rug[0]); ell(100, 88, 30, 8, L.rug[1]); ell(100, 88, 22, 5, L.rug[0]);
  rect(cfg.DOOR.x, 104, cfg.DOOR.w, 6, L.mat[0]); rect(cfg.DOOR.x + 2, 105, cfg.DOOR.w - 4, 4, L.mat[1]);

  for (const [water, T] of Object.entries(TANKS)) {
    // frame
    rect(T.x - 4, T.y - 4, T.w + 8, T.h + 10, L.frame[0]);
    rect(T.x - 3, T.y - 3, T.w + 6, 1, L.frame[1]);
    rect(T.x - 4, T.y + T.h + 2, T.w + 8, 4, L.frame[2]);
    rect(T.x + 6, T.y + T.h + 6, 4, 8, L.frame[0]); rect(T.x + T.w - 10, T.y + T.h + 6, 4, 8, L.frame[0]);
    if (L.snow) for (let x = T.x - 4; x < T.x + T.w + 4; x++) { px(x, T.y - 5, '#ffffff'); if (x % 7 === 0) rect(x, T.y - 4, 1, 2 + (x % 3), '#e8f7ff'); } // snow and icicles on the frame
    // a brass plaque
    rect(T.x + T.w / 2 - 10, T.y + T.h + 2, 20, 4, '#ffd27f'); rect(T.x + T.w / 2 - 8, T.y + T.h + 3, 16, 1, '#c8962e');
    for (let y = 0; y < T.h; y++) for (let x = 0; x < T.w; x++) {
      const d = y / T.h;
      const c = water === 'river' ? (d < 0.3 ? '#8fd0f0' : d < 0.7 ? '#6fbde8' : '#5aa9e6') : water === 'ice' ? (d < 0.3 ? '#bfe6fb' : d < 0.7 ? '#9fd0f0' : '#7fb8e6') : (d < 0.3 ? '#5aa9e6' : d < 0.7 ? '#3f8de0' : '#2f74c4');
      px(T.x + x, T.y + y, c);
    }
    rect(T.x, T.y, T.w, 1, '#e8f7ff');
    if (water === 'river') {
      // a bare pebble floor (decorate it from the Shop)
      for (let x = 0; x < T.w; x++) for (let y = T.h - 6; y < T.h; y++) px(T.x + x, T.y + y, ['#a39b90', '#8f897f', '#c2baae', '#b5afa3'][Math.floor(rnd() * 4)]);
      // ripple lines of the current
      for (let k = 0; k < 9; k++) { const y = T.y + 6 + Math.floor(rnd() * (T.h - 16)), x = T.x + Math.floor(rnd() * (T.w - 10)); rect(x, y, 6, 1, '#a9def7'); }
    } else if (water === 'ice') {
      // an ice sheet on top, frost on the glass and a bare snowy floor (decorate it from the Shop)
      rect(T.x, T.y, T.w, 3, '#e8f7ff'); for (let x = 0; x < T.w; x += 1) if (rnd() < 0.3) px(T.x + x, T.y + 3, '#d8f0ff');
      for (const cx of [T.x, T.x + T.w - 1]) for (let k = 0; k < 14; k++) px(cx + (cx === T.x ? 1 : -1) * Math.floor(rnd() * 5), T.y + 4 + Math.floor(rnd() * (T.h - 12)), '#e8f7ff');
      for (let x = 0; x < T.w; x++) for (let y = T.h - 6 + Math.round(Math.sin(x / 7)); y < T.h; y++) px(T.x + x, T.y + y, rnd() < 0.15 ? '#dfe9f7' : '#f4f8ff');
    } else {
      // light rays and bare sand (decorate it from the Shop)
      for (let k = 0; k < 4; k++) for (let y = 0; y < T.h - 6; y++) for (let i = 0; i < 4; i++) { const x = T.x + 8 + k * 22 + Math.floor(y * 0.4) + i; if (x < T.x + T.w && (y + i) % 2 === 0) px(x, T.y + y, y < T.h / 2 ? '#7ec4ee' : '#5aa9e6'); }
      for (let x = 0; x < T.w; x++) for (let y = T.h - 6 + Math.round(Math.sin(x / 6)); y < T.h; y++) px(T.x + x, T.y + y, rnd() < 0.15 ? '#e8d09a' : '#f2dfb0');
    }
  }
  // lamps on the wall between the tanks
  for (const lx of cfg.LAMPS) { rect(lx - 2, 20, 4, 6, '#ffd27f'); rect(lx - 3, 26, 6, 2, '#6b4430'); }
  return { W, H, ground: G, lights: cfg.LIGHTS };
}
const house = (key, cfg) => (ARTS[key] ||= buildHouse(cfg));

export class AquaHouseScene extends WalkScene {
  constructor(key, cfg) { super(typeof key === 'string' ? key : 'aquahouse'); this.cfg = cfg || AQUA; }

  create() {
    const key = this.scene.key, r = house(key, this.cfg);
    this.room = { ...r, solids: [] };
    if (!this.textures.exists(`${key}_ground`)) this.textures.addCanvas(`${key}_ground`, gridToCanvas(r.ground, r.W, r.H));
    this.add.image(0, 0, `${key}_ground`).setOrigin(0).setDepth(-1000);

    const cam = this.cameras.main;
    cam.setBounds(0, 0, r.W, r.H).setZoom(ZOOM).setRoundPixels(true).setBackgroundColor('#4a3a4f');
    cam.fadeIn(350, 74, 58, 79);
    this.setupWalk({ zoom: ZOOM, speed: 36, spawn: this.spawn || this.cfg.SPAWN });
    cam.centerOn(this.me.container.x, this.me.container.y);
    cam.startFollow(this.me.container, true, 0.12, 0.12);
    this.updateLighting = addLighting(this, r.W, r.H, r.lights, { strength: { morning: 0.5, golden: 0.7, night: 0.6 } });
    this.setupCompanions(null);

    this.fishSprites = new Map();
    this.nextBubble = 0;
    this.makeGlass();
    this.shown = {};
    this.tanks = Object.fromEntries(Object.entries(this.cfg.TANKS).map(([w, T]) => [`tank_${w}`, { rect: T, depth: DEPTH + 0.2, open: () => this.shown[w] }]));
    this.setupDecor(key, { tanks: this.tanks }); // only the tanks: the floor stays clear
    this.curtains = {};
    this.drawCurtain();

    this.tankPrompts = {};
    for (const w of Object.keys(this.cfg.TANKS)) {
      const T = this.cfg.TANKS[w];
      this.tankPrompts[w] = this.makeDynamicPrompt(T.x + T.w / 2, 62, () => this.view(w));
    }
    this.exitPrompt = this.makePrompt('Outside ↓', 100, 96, () => this.leave());

    this.input.on('pointerdown', (p, over) => {
      if (this.session.deco?.active) return; // decorating: the tap places things
      if (Object.values(this.tankPrompts).some((tp) => over.includes(tp.chip)) || over.includes(this.exitPrompt) || over.some((o) => o.isAnimal)) return;
      const wp = cam.getWorldPoint(p.x, p.y);
      if (this.viewing) return this.inspectFishAt(wp.x, wp.y);
      this.path = null;
      this.wantsTank = null;
      const tank = this.tankAt(wp.x, wp.y);
      if (tank) { this.walkPath(this.findPath({ x: Phaser.Math.Clamp(wp.x, 20, 180), y: 68 }, r.W, r.H)); this.wantsTank = tank; return; }
      const B = this.cfg.BOUNDS;
      this.walkPath(this.findPath({ x: Phaser.Math.Clamp(wp.x, B.x1, B.x2), y: Phaser.Math.Clamp(wp.y, B.y1, B.y2) }, r.W, r.H));
    });
    for (const key of ['SPACE', 'E']) {
      this.keys[key].on('down', () => {
        if (this.session.typing || this.session.deco?.active) return;
        if (this.viewing) this.stepBack();
        else if (this.nearTank()) this.view(this.nearTank());
      });
    }
    this.input.keyboard.addKey('ESC', false).on('down', () => { if (this.viewing) this.stepBack(); });
    this.events.once('shutdown', () => { document.getElementById('aquarium-panel').hidden = true; document.querySelector('#aquarium-panel .aq-nav').classList.remove('no-pan'); });
  }

  tankAt(x, y) {
    for (const [w, T] of Object.entries(this.cfg.TANKS)) if (x >= T.x - 4 && x < T.x + T.w + 4 && y < T.y + T.h + 8) return w;
    return null;
  }

  nearTank() {
    const c = this.me.container;
    if (c.y > 76) return null;
    return this.tankAt(c.x, 0);
  }

  makeGlass() {
    const g = this.add.graphics().setDepth(DEPTH + 0.9);
    g.fillStyle(0xffffff, 0.16);
    for (const T of Object.values(this.cfg.TANKS)) {
      for (const [x0, w, len] of [[T.x + 6, 3, 16], [T.x + 12, 1, 12], [T.x + 56, 2, 14], [T.x + 62, 1, 10]]) for (let k = 0; k < len; k++) g.fillRect(x0 + k, T.y + 2 + k, w, 1);
    }
  }

  /** A curtain over each tank whose water isn't open yet (the Sea tank, until the River tank is full). */
  drawCurtain() {
    for (const [w, T] of Object.entries(this.cfg.TANKS)) {
      const open = waterOpen(this.session.store, w);
      if (open === this.shown[w]) continue;
      this.shown[w] = open;
      this.curtains[w]?.destroy();
      this.curtains[w] = open ? null : this.curtainFor(T);
    }
  }

  curtainFor(T) {
    const g = this.add.graphics().setDepth(DEPTH + 1);
    for (let x = 0; x < T.w + 4; x += 1) g.fillStyle((x % 6) < 3 ? 0xb9a8e6 : 0xa08fd6).fillRect(T.x - 2 + x, T.y - 2, 1, T.h + 4);
    g.fillStyle(0xffd27f).fillRect(T.x - 4, T.y - 4, T.w + 8, 3);
    g.fillStyle(0xfff6ea).fillRoundedRect(T.x + T.w / 2 - 18, T.y + T.h / 2 - 6, 36, 12, 2);
    g.fillStyle(0x4a3a4f).fillRect(T.x + T.w / 2 - 12, T.y + T.h / 2 - 1, 24, 1).fillRect(T.x + T.w / 2 - 8, T.y + T.h / 2 + 2, 16, 1);
    return g;
  }

  syncFish(time) {
    const now = Date.now();
    const seen = new Set();
    for (const [water, T] of Object.entries(this.cfg.TANKS)) {
      if (!this.shown[water]) continue;
      for (const f of aquariumFish(this.session.store, water)) {
        seen.add(f.id);
        let img = this.fishSprites.get(f.id);
        if (!img) {
          img = this.add.image(0, 0, fishTexture(this, f.species)).setDepth(DEPTH + 0.5);
          img.wiggle = Math.random() * 10;
          const fx = FX[FISH[f.species].rarity];
          if (fx) {
            img.fx = fx;
            img.glow = this.add.image(0, 0, 'light_glow').setBlendMode(Phaser.BlendModes.ADD).setTint(fx.tint).setDisplaySize(fx.glow, fx.glow * 0.75).setDepth(DEPTH + 0.4);
            img.nextSparkle = time + Math.random() * fx.every;
          }
          this.fishSprites.set(f.id, img);
        }
        img.fishData = f;
        const pose = fishPose(f.id, f.species, now, T);
        let y = pose.y;
        // Salmon leap now and then, up to the surface and back.
        if (f.species === 'salmon') { const k = ((now / 1000 + img.wiggle) % 7) / 7; if (k < 0.12) y = Math.max(T.y + 3, y - Math.sin((k / 0.12) * Math.PI) * 14); }
        img.setPosition(pose.x, y).setFlipX(pose.faceRight);
        const puff = img.puffUntil > time ? 1.7 : 1;
        img.setScale(puff * (1 + Math.sin(time / 140 + img.wiggle) * 0.03), puff * (1 - Math.sin(time / 140 + img.wiggle) * 0.03));
        if (img.glow) {
          img.glow.setPosition(pose.x, y).setAlpha(0.45 + Math.sin(time / 300 + img.wiggle) * 0.2);
          if (time >= img.nextSparkle) {
            img.nextSparkle = time + img.fx.every * (0.6 + Math.random() * 0.8);
            const behind = img.fx === FX.Legendary ? (pose.faceRight ? -1 : 1) * (img.width / 2) : (Math.random() - 0.5) * img.width;
            this.sparkle(pose.x + behind, y + (Math.random() - 0.5) * img.height);
          }
        }
        // The Pearl Whale blows a few bubbles from its spout (and the Little Narwhal too).
        if ((f.species === 'pearlwhale' || f.species === 'narwhal') && time > (img.nextSpout || 0)) {
          img.nextSpout = time + 2500 + Math.random() * 2500;
          for (let k = 0; k < 3; k++) this.bubble(pose.x + (pose.faceRight ? 3 : -3), y - img.height / 2, 0, k * 140);
        }
      }
    }
    for (const [id, img] of this.fishSprites) {
      if (seen.has(id)) continue;
      img.glow?.destroy();
      img.destroy();
      this.fishSprites.delete(id);
    }
    // bubbles: straight up in the sea, swept sideways by the river's current
    if (time >= this.nextBubble) {
      this.nextBubble = time + 300 + Math.random() * 400;
      const open = Object.keys(this.cfg.TANKS).filter((w) => this.shown[w]), water = open[Math.floor(Math.random() * open.length)], T = this.cfg.TANKS[water];
      this.bubble(T.x + 4 + Math.random() * (T.w - 8), T.y + T.h - 7, water === 'river' ? 18 + Math.random() * 16 : (Math.random() - 0.5) * 6, 0, T);
    }
  }

  bubble(x, y, drift, delay = 0, T = this.tankAt(x, y) && this.cfg.TANKS[this.tankAt(x, y)]) {
    if (!T) return;
    const b = this.add.image(x, y, bubbleTexture(this)).setDepth(DEPTH + 0.6).setAlpha(0.85);
    this.tweens.add({ targets: b, delay, y: T.y + 2, x: Phaser.Math.Clamp(x + drift, T.x + 2, T.x + T.w - 2), duration: 3000 + Math.random() * 2000, ease: 'Sine.easeIn', onComplete: () => b.destroy() });
  }

  sparkle(x, y) {
    const s = this.add.image(x, y, sparkleTexture(this)).setDepth(DEPTH + 0.7).setScale(0.6);
    this.tweens.add({ targets: s, y: y - 4, alpha: 0, scale: 0.2, duration: 900, ease: 'Sine.easeOut', onComplete: () => s.destroy() });
  }

  view(water) {
    if (this.viewing || !water) return;
    if (!this.shown[water]) {
      const before = WATERS[water].after;
      this.session.ui.toast?.(`The ${WATERS[water].tank} opens when the ${WATERS[before].tank} holds one of every ${WATERS[before].name.toLowerCase()} fish (${fishOf(before).length - missingFish(this.session.store, before).length} / ${fishOf(before).length}).`);
      return;
    }
    const T = this.cfg.TANKS[water];
    this.viewing = water;
    this.frozen = true;
    this.moveTarget = null;
    const cam = this.cameras.main;
    cam.stopFollow();
    cam.pan(T.x + T.w / 2, T.y + T.h / 2, 650, 'Sine.easeInOut');
    cam.zoomTo(VIEW_ZOOM, 650, 'Sine.easeInOut');
    for (const a of [this.me, ...this.actors.values()]) a.ui.setVisible(false);
    for (const tp of Object.values(this.tankPrompts)) tp.chip.setVisible(false);
    document.getElementById('aq-left').onclick = document.getElementById('aq-right').onclick = null;
    document.querySelector('#aquarium-panel .aq-nav').classList.add('no-pan');
    this.renderPanel();
    document.getElementById('aquarium-panel').hidden = false;
  }

  stepBack() {
    if (!this.viewing) return;
    this.viewing = null;
    this.frozen = false;
    const cam = this.cameras.main;
    cam.zoomTo(ZOOM, 500, 'Sine.easeInOut');
    cam.pan(this.me.container.x, this.me.container.y, 500, 'Sine.easeInOut', false, (c, progress) => { if (progress === 1) cam.startFollow(this.me.container, true, 0.12, 0.12); });
    for (const a of [this.me, ...this.actors.values()]) a.ui.setVisible(true);
    document.getElementById('aquarium-panel').hidden = true;
    document.querySelector('#aquarium-panel .aq-nav').classList.remove('no-pan');
  }

  renderPanel(info) {
    const w = this.viewing, store = this.session.store;
    const n = aquariumFish(store, w).length, kinds = fishOf(w).length, have = kinds - missingFish(store, w).length;
    document.getElementById('aq-title').textContent = `${WATERS[w].tank} · ${n} / ${tankCapacity(store, w)} fish · ${have} / ${kinds} kinds${have === kinds ? ' ✓' : ''}`;
    const line = document.getElementById('aq-info');
    line.innerHTML = '';
    if (info) {
      const f = FISH[info.species];
      const tag = document.createElement('span');
      tag.className = 'rarity';
      tag.style.color = RARITY_COLOR[f.rarity];
      tag.textContent = f.rarity;
      line.append(`${info.name || f.name} · `, tag, ` · kept by ${info.keptBy} on ${info.day}`);
    } else line.textContent = n ? 'Tap a fish to open its card.' : `It's empty! Catch fish in the ${WATERS[w].name.toLowerCase()}, then choose “Keep in the ${WATERS[w].tank}”.`;
  }

  inspectFishAt(x, y) {
    let best = null, bestD = Infinity;
    for (const img of this.fishSprites.values()) {
      const d = Math.hypot(img.x - x, img.y - y);
      if (d < Math.max(6, img.width / 2 + 2) && d < bestD) { best = img; bestD = d; }
    }
    this.renderPanel(best?.fishData);
    if (!best) return;
    const sp = best.fishData.species, now = this.time.now;
    if (sp === 'puffer') best.puffUntil = now + 1400; // puffs up!
    else if (sp === 'octopus') this.ink(best.x, best.y);
    else this.tweens.add({ targets: best, scaleX: 1.3, scaleY: 1.3, yoyo: true, duration: 160 });
    openAnimalCard(this.session, 'aquarium', best.fishData.id);
  }

  /** A shy little puff of ink. */
  ink(x, y) {
    for (let k = 0; k < 6; k++) {
      const c = this.add.circle(x + (Math.random() - 0.5) * 6, y + (Math.random() - 0.5) * 4, 1.5 + Math.random() * 2, 0x3a2a4a, 0.75).setDepth(DEPTH + 0.8);
      this.tweens.add({ targets: c, scale: 3, alpha: 0, x: c.x + (Math.random() - 0.5) * 10, duration: 1400 + Math.random() * 600, onComplete: () => c.destroy() });
    }
  }

  leave() { this.goTo(this.cfg.LEAVE.scene, this.cfg.LEAVE.spawn); }

  free(x, y) {
    const B = this.cfg.BOUNDS;
    if (y > B.y2 && x >= this.cfg.DOOR.x && x < this.cfg.DOOR.x + this.cfg.DOOR.w && y <= this.cfg.H) return true; // onto the mat
    return x >= B.x1 && x <= B.x2 && y >= B.y1 && y <= B.y2;
  }

  update(time, delta) {
    if (this.leaving) return;
    const dt = Math.min(delta, 100) / 1000;
    const { dy } = this.updateWalk(time, delta);
    this.updateCompanions(time, dt);
    this.updateAnimalTags();
    this.updateLighting();
    this.drawCurtain();
    this.updateDecor();
    tankFx(this, this.tanks, time);
    this.syncFish(time);
    const near = !this.viewing && this.nearTank();
    for (const [w, tp] of Object.entries(this.tankPrompts)) {
      if (w === near) tp.set(!this.shown[w] ? `${WATERS[w].tank} · opens with the ${WATERS[WATERS[w].after].tank}` : `${WATERS[w].tank} · Space to look closer`);
      tp.chip.setVisible(w === near);
    }
    if (this.wantsTank && !this.moveTarget) { const w = this.wantsTank; this.wantsTank = null; if (this.nearTank() === w) this.view(w); }
    const c = this.me.container;
    this.exitPrompt.setVisible(!this.viewing && c.y > 98 && Math.abs(c.x - 100) < 12);
    if (c.y >= this.cfg.H - 2 && dy > 0) this.leave();
  }
}

/** The Glacier Aquarium in Frostfall: the same hall, frosty, with the Ice tank. */
export class IceHouseScene extends AquaHouseScene {
  constructor() { super('icehouse', ICE); }
}
