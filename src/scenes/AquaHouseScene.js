// The Aquarium house by the river: the River tank and the Sea tank, side by
// side. The Sea tank sits under a curtain until the River tank is complete.
// Walk up to a tank (or tap it) to look closer; tap a fish to open its card.

import { WalkScene } from './WalkScene.js';
import { gridToCanvas, fishTexture, sparkleTexture, bubbleTexture } from '../art/sprites.js';
import { addLighting } from '../core/lighting.js';
import { FISH, WATERS, RARITY_COLOR, fishOf } from '../fishing/fishing.js';
import { aquariumFish, fishPose, tankCapacity, missingFish, waterOpen } from '../fishing/aquarium.js';
import { openAnimalCard } from '../pets/cards.js';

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
};
const DEPTH = 61; // fish draw above the tank art, below players (whose depth is their y ≥ 66)
const FX = { Epic: { tint: 0xc9b8ff, glow: 26, every: 700 }, Legendary: { tint: 0xffd27f, glow: 34, every: 220 } };

let ART;
function buildHouse() {
  const { W, H, TANKS } = AQUA;
  const G = new Array(W * H).fill(null);
  let seed = 777;
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const px = (x, y, c) => { x = Math.floor(x); y = Math.floor(y); if (c && x >= 0 && y >= 0 && x < W && y < H) G[y * W + x] = c; };
  const rect = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(x + i, y + j, c); };
  const ell = (cx, cy, rx, ry, c) => { for (let y = Math.floor(cy - ry - 1); y <= cy + ry; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx; x++) { const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry; if (dx * dx + dy * dy <= 1) px(x, y, c); } };

  // wall: soft blue with a wave border; floor: warm planks
  for (let y = 0; y < 62; y++) for (let x = 0; x < W; x++) px(x, y, (x + Math.round(3 * Math.sin(y / 3))) % 12 === 0 ? '#cfe6f5' : '#e2f1fa');
  for (let x = 0; x < W; x++) { const wy = 58 + Math.round(1.5 * Math.sin(x / 4)); rect(x, wy, 1, 62 - wy, '#8fc0f0'); px(x, wy, '#bfe6fb'); }
  rect(0, 62, W, 2, '#6b8fa8');
  for (let y = 64; y < H; y++) for (let x = 0; x < W; x++) px(x, y, (y - 64) % 7 === 6 ? '#a8754a' : (x + Math.floor((y - 64) / 7) * 13) % 31 === 0 ? '#a8754a' : rnd() < 0.08 ? '#c48a50' : '#d29d66');
  rect(0, 64, W, 1, '#8a5a3c');
  // a round rug and the door mat
  ell(100, 88, 34, 10, '#9fd8ff'); ell(100, 88, 30, 8, '#bfe6fb'); ell(100, 88, 22, 5, '#9fd8ff');
  rect(AQUA.DOOR.x, 104, AQUA.DOOR.w, 6, '#ff9fb2'); rect(AQUA.DOOR.x + 2, 105, AQUA.DOOR.w - 4, 4, '#ffd6f0');

  for (const [water, T] of Object.entries(TANKS)) {
    // frame
    rect(T.x - 4, T.y - 4, T.w + 8, T.h + 10, '#6b4430');
    rect(T.x - 3, T.y - 3, T.w + 6, 1, '#8a5a3c');
    rect(T.x - 4, T.y + T.h + 2, T.w + 8, 4, '#8a5432');
    rect(T.x + 6, T.y + T.h + 6, 4, 8, '#6b4430'); rect(T.x + T.w - 10, T.y + T.h + 6, 4, 8, '#6b4430');
    // a brass plaque
    rect(T.x + T.w / 2 - 10, T.y + T.h + 2, 20, 4, '#ffd27f'); rect(T.x + T.w / 2 - 8, T.y + T.h + 3, 16, 1, '#c8962e');
    for (let y = 0; y < T.h; y++) for (let x = 0; x < T.w; x++) {
      const d = y / T.h;
      const c = water === 'river' ? (d < 0.3 ? '#8fd0f0' : d < 0.7 ? '#6fbde8' : '#5aa9e6') : (d < 0.3 ? '#5aa9e6' : d < 0.7 ? '#3f8de0' : '#2f74c4');
      px(T.x + x, T.y + y, c);
    }
    rect(T.x, T.y, T.w, 1, '#e8f7ff');
    if (water === 'river') {
      // pebbles, two big stones, swaying weeds
      for (let x = 0; x < T.w; x++) for (let y = T.h - 6; y < T.h; y++) px(T.x + x, T.y + y, ['#a39b90', '#8f897f', '#c2baae', '#b5afa3'][Math.floor(rnd() * 4)]);
      ell(T.x + 18, T.y + T.h - 7, 9, 6, '#8f897f'); ell(T.x + 16, T.y + T.h - 9, 5, 3, '#b5afa3');
      ell(T.x + 64, T.y + T.h - 6, 7, 5, '#7d776e'); ell(T.x + 62, T.y + T.h - 8, 4, 2, '#a39b90');
      for (const wx of [6, 32, 44, 76]) for (let k = 0; k < 18 + (wx % 5); k++) px(T.x + wx + Math.round(Math.sin(k / 3) * 1.5), T.y + T.h - 6 - k, k % 2 ? '#4f8f45' : '#6aa35a');
      // ripple lines of the current
      for (let k = 0; k < 9; k++) { const y = T.y + 6 + Math.floor(rnd() * (T.h - 16)), x = T.x + Math.floor(rnd() * (T.w - 10)); rect(x, y, 6, 1, '#a9def7'); }
    } else {
      // light rays, sand, coral and a shell
      for (let k = 0; k < 4; k++) for (let y = 0; y < T.h - 6; y++) for (let i = 0; i < 4; i++) { const x = T.x + 8 + k * 22 + Math.floor(y * 0.4) + i; if (x < T.x + T.w && (y + i) % 2 === 0) px(x, T.y + y, y < T.h / 2 ? '#7ec4ee' : '#5aa9e6'); }
      for (let x = 0; x < T.w; x++) for (let y = T.h - 6 + Math.round(Math.sin(x / 6)); y < T.h; y++) px(T.x + x, T.y + y, rnd() < 0.15 ? '#e8d09a' : '#f2dfb0');
      const coral = (cx, c1, c2, n) => { for (let k = 0; k < n; k++) { const ang = -Math.PI / 2 + (k - n / 2) * 0.35; for (let s = 0; s < 12 + (k % 3) * 3; s++) px(cx + Math.cos(ang) * s * 0.7 + Math.sin(s / 2) * 0.6, T.y + T.h - 5 + Math.sin(ang) * s, s % 4 === 0 ? c2 : c1); } };
      coral(T.x + 14, '#ff8fa3', '#ffd6f0', 5); coral(T.x + 52, '#ff9f5a', '#ffd27f', 4); coral(T.x + 74, '#c98bd6', '#f0d0ff', 4);
      ell(T.x + 34, T.y + T.h - 4, 3, 2, '#ffd6f0'); px(T.x + 34, T.y + T.h - 5, '#fff6ea');
    }
  }
  // lamps on the wall between the tanks
  rect(98, 20, 4, 6, '#ffd27f'); rect(97, 26, 6, 2, '#6b4430');
  return { W, H, ground: G, lights: [[100, 24, 16], [52, 70, 18], [148, 70, 18]] };
}
const house = () => (ART ||= buildHouse());

export class AquaHouseScene extends WalkScene {
  constructor() { super('aquahouse'); }

  create() {
    const r = house();
    this.room = { ...r, solids: [] };
    if (!this.textures.exists('aqua_ground')) this.textures.addCanvas('aqua_ground', gridToCanvas(r.ground, r.W, r.H));
    this.add.image(0, 0, 'aqua_ground').setOrigin(0).setDepth(-1000);

    const cam = this.cameras.main;
    cam.setBounds(0, 0, r.W, r.H).setZoom(ZOOM).setRoundPixels(true).setBackgroundColor('#4a3a4f');
    cam.fadeIn(350, 74, 58, 79);
    this.setupWalk({ zoom: ZOOM, speed: 36, spawn: this.spawn || AQUA.SPAWN });
    cam.centerOn(this.me.container.x, this.me.container.y);
    cam.startFollow(this.me.container, true, 0.12, 0.12);
    this.updateLighting = addLighting(this, r.W, r.H, r.lights, { strength: { morning: 0.5, golden: 0.7, night: 0.6 } });
    this.setupCompanions(null);

    this.fishSprites = new Map();
    this.nextBubble = 0;
    this.makeGlass();
    this.crab = this.makeCrab();
    this.curtain = null;
    this.drawCurtain();

    this.tankPrompts = {};
    for (const w of Object.keys(AQUA.TANKS)) {
      const T = AQUA.TANKS[w];
      this.tankPrompts[w] = this.makeDynamicPrompt(T.x + T.w / 2, 62, () => this.view(w));
    }
    this.exitPrompt = this.makePrompt('Outside ↓', 100, 96, () => this.leave());

    this.input.on('pointerdown', (p, over) => {
      if (Object.values(this.tankPrompts).some((tp) => over.includes(tp.chip)) || over.includes(this.exitPrompt) || over.some((o) => o.isAnimal)) return;
      const wp = cam.getWorldPoint(p.x, p.y);
      if (this.viewing) return this.inspectFishAt(wp.x, wp.y);
      this.path = null;
      this.wantsTank = null;
      const tank = this.tankAt(wp.x, wp.y);
      if (tank) { this.walkPath(this.findPath({ x: Phaser.Math.Clamp(wp.x, 20, 180), y: 68 }, r.W, r.H)); this.wantsTank = tank; return; }
      const B = AQUA.BOUNDS;
      this.walkPath(this.findPath({ x: Phaser.Math.Clamp(wp.x, B.x1, B.x2), y: Phaser.Math.Clamp(wp.y, B.y1, B.y2) }, r.W, r.H));
    });
    for (const key of ['SPACE', 'E']) {
      this.keys[key].on('down', () => {
        if (this.session.typing) return;
        if (this.viewing) this.stepBack();
        else if (this.nearTank()) this.view(this.nearTank());
      });
    }
    this.input.keyboard.addKey('ESC', false).on('down', () => { if (this.viewing) this.stepBack(); });
    this.events.once('shutdown', () => { document.getElementById('aquarium-panel').hidden = true; document.querySelector('#aquarium-panel .aq-nav').classList.remove('no-pan'); });
  }

  tankAt(x, y) {
    for (const [w, T] of Object.entries(AQUA.TANKS)) if (x >= T.x - 4 && x < T.x + T.w + 4 && y < T.y + T.h + 8) return w;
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
    for (const T of Object.values(AQUA.TANKS)) {
      for (const [x0, w, len] of [[T.x + 6, 3, 16], [T.x + 12, 1, 12], [T.x + 56, 2, 14], [T.x + 62, 1, 10]]) for (let k = 0; k < len; k++) g.fillRect(x0 + k, T.y + 2 + k, w, 1);
    }
  }

  /** A little crab scuttling sideways on the sand of the sea tank. */
  makeCrab() {
    const g = this.add.graphics().setDepth(DEPTH + 0.6);
    const c = (x, y, w, h, col) => g.fillStyle(col).fillRect(x, y, w, h);
    c(-3, -2, 6, 3, 0xff6f5a); c(-2, -3, 4, 1, 0xff8a6a); c(-2, -4, 1, 1, 0x2a1010); c(1, -4, 1, 1, 0x2a1010);
    c(-5, -3, 2, 2, 0xe0553f); c(3, -3, 2, 2, 0xe0553f); c(-3, 1, 1, 1, 0xe0553f); c(-1, 1, 1, 1, 0xe0553f); c(0, 1, 1, 1, 0xe0553f); c(2, 1, 1, 1, 0xe0553f);
    return g;
  }

  drawCurtain() {
    const open = waterOpen(this.session.store, 'sea');
    if (open === this.seaShown) return;
    this.seaShown = open;
    this.curtain?.destroy();
    this.curtain = null;
    this.crab.setVisible(open);
    if (open) return;
    const T = AQUA.TANKS.sea, g = this.add.graphics().setDepth(DEPTH + 1);
    for (let x = 0; x < T.w + 4; x += 1) g.fillStyle((x % 6) < 3 ? 0xb9a8e6 : 0xa08fd6).fillRect(T.x - 2 + x, T.y - 2, 1, T.h + 4);
    g.fillStyle(0xffd27f).fillRect(T.x - 4, T.y - 4, T.w + 8, 3);
    g.fillStyle(0xfff6ea).fillRoundedRect(T.x + T.w / 2 - 18, T.y + T.h / 2 - 6, 36, 12, 2);
    g.fillStyle(0x4a3a4f).fillRect(T.x + T.w / 2 - 12, T.y + T.h / 2 - 1, 24, 1).fillRect(T.x + T.w / 2 - 8, T.y + T.h / 2 + 2, 16, 1);
    this.curtain = g;
  }

  syncFish(time) {
    const now = Date.now();
    const seen = new Set();
    for (const [water, T] of Object.entries(AQUA.TANKS)) {
      if (water === 'sea' && !this.seaShown) continue;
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
        // The Pearl Whale blows a few bubbles from its spout.
        if (f.species === 'pearlwhale' && time > (img.nextSpout || 0)) {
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
      const water = !this.seaShown || Math.random() < 0.5 ? 'river' : 'sea', T = AQUA.TANKS[water];
      this.bubble(T.x + 4 + Math.random() * (T.w - 8), T.y + T.h - 7, water === 'river' ? 18 + Math.random() * 16 : (Math.random() - 0.5) * 6, 0, T);
    }
    // the crab: scuttle, stop, scuttle back
    if (this.seaShown) { const T = AQUA.TANKS.sea, k = (now / 1000) % 16; const s = k < 8 ? k / 8 : 1 - (k - 8) / 8; this.crab.setPosition(Math.round(T.x + 10 + s * (T.w - 20)), T.y + T.h - 2 - (Math.floor(now / 120) % 2)); }
  }

  bubble(x, y, drift, delay = 0, T = this.tankAt(x, y) && AQUA.TANKS[this.tankAt(x, y)]) {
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
    if (water === 'sea' && !this.seaShown) {
      this.session.ui.toast?.(`The Sea tank opens when the River tank holds one of every river fish (${fishOf('river').length - missingFish(this.session.store, 'river').length} / ${fishOf('river').length}).`);
      return;
    }
    const T = AQUA.TANKS[water];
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

  leave() { this.goTo('coast', { x: 168, y: 84 }); }

  free(x, y) {
    const B = AQUA.BOUNDS;
    if (y > B.y2 && x >= AQUA.DOOR.x && x < AQUA.DOOR.x + AQUA.DOOR.w && y <= AQUA.H) return true; // onto the mat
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
    this.syncFish(time);
    const near = !this.viewing && this.nearTank();
    for (const [w, tp] of Object.entries(this.tankPrompts)) {
      if (w === near) tp.set(w === 'sea' && !this.seaShown ? 'Sea tank · opens with the River tank' : `${WATERS[w].tank} · Space to look closer`);
      tp.chip.setVisible(w === near);
    }
    if (this.wantsTank && !this.moveTarget) { const w = this.wantsTank; this.wantsTank = null; if (this.nearTank() === w) this.view(w); }
    const c = this.me.container;
    this.exitPrompt.setVisible(!this.viewing && c.y > 98 && Math.abs(c.x - 100) < 12);
    if (c.y >= AQUA.H - 2 && dy > 0) this.leave();
  }
}
