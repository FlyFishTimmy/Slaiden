import { WalkScene } from './WalkScene.js';
import { trySit } from '../home/together.js';
import { INTERIOR, buildInterior } from '../maps/interior.js';
import { gridToCanvas, fishTexture, sparkleTexture, bubbleTexture, heartBubbleTexture } from '../art/sprites.js';
import { addLighting } from '../core/lighting.js';
import { FISH, RARITY_COLOR } from '../fishing/fishing.js';
import { aquariumFish, fishPose, tankCapacity, missingFish } from '../fishing/aquarium.js';
import { fishOf } from '../fishing/fishing.js';
import { openAnimalCard } from '../pets/cards.js';
import { shrineEgg, eggTimes, eggTexture, formatLeft, patEgg, partnerPat, hatchEgg, CUDDLE } from '../pets/hatching.js';

const ZOOM = 7;
const VIEW_ZOOM = 13; // looking closely at the glass
const FEET = { w: 10, h: 3 };
const ROOM_SPOTS = [[220, 60], [259, 62], [292, 70], [230, 90], [282, 90], [310, 62], [216, 72], [274, 52]];
const HALL_SPOTS = [[40, 80], [85, 100], [130, 80], [100, 76]];
const PET_SPOTS = [...ROOM_SPOTS, ...HALL_SPOTS];
const T = INTERIOR.TANK;
const FX = { Epic: { tint: 0xc9b8ff, glow: 26, every: 700 }, Legendary: { tint: 0xffd27f, glow: 34, every: 220 } };

let ROOM; // built once, shared by every visit
const room = () => (ROOM ||= buildInterior());
const inHall = (x) => x < INTERIOR.HALL - 5;

export class PetHouseScene extends WalkScene {
  constructor() { super('pethouse'); }

  create() {
    const r = room();
    this.room = r;
    if (!this.textures.exists('house_ground')) {
      this.textures.addCanvas('house_ground', gridToCanvas(r.ground, r.W, r.H));
      r.sprites.forEach((s, i) => this.textures.addCanvas(`house_obj_${i}`, gridToCanvas(s.pixels, s.w, s.h)));
    }
    this.add.image(0, 0, 'house_ground').setOrigin(0).setDepth(-1000);
    r.sprites.forEach((s, i) => this.add.image(s.x, s.y, `house_obj_${i}`).setOrigin(0).setDepth(s.depth));

    const cam = this.cameras.main;
    cam.setBounds(0, 0, r.W, r.H).setZoom(ZOOM).setRoundPixels(true).setBackgroundColor('#4a3a4f');
    cam.fadeIn(350, 74, 58, 79);

    this.setupWalk({ zoom: ZOOM, speed: 36, spawn: this.spawn || INTERIOR.SPAWN });
    cam.centerOn(this.me.container.x, this.me.container.y);
    cam.startFollow(this.me.container, true, 0.12, 0.12);
    this.updateLighting = addLighting(this, r.W, r.H, r.lights, { strength: { morning: 0.5, golden: 0.7, night: 0.6 } });

    // Your walking buddies follow you; the other pets live here and wander about.
    this.homeSpot = (i) => { const [x, y] = PET_SPOTS[(i * 5) % PET_SPOTS.length]; return { x, y }; };
    this.setupCompanions((c, i, time, dt) => this.wander(c, i, dt), 'pethouse');

    const I = INTERIOR;
    this.setupDecor('pethouse', {
      bounds: { x1: I.BOUNDS.x1 + 2, x2: I.BOUNDS.x2 - 2, y1: I.BOUNDS.y1 + 2, y2: I.BOUNDS.y2 },
      keepClear: [
        { x: I.DOOR.x - 4, y: 88, w: I.DOOR.w + 8, h: 22 },    // the door mat
        { x: I.SHRINE.x - 14, y: 38, w: 28, h: 16 },           // in front of the shrine
        { x: I.ARCH.x - 12, y: 74, w: 24, h: 30 },             // the arch between rooms
        { x: 14, y: 70, w: 142, h: 8 },                        // in front of the tank glass
      ],
      baseSolids: () => this.room.solids,
    });
    this.makeShrinePrompt();
    this.setupAquarium();
    this.setupRoomsDoor('pethouse', 341, 52, true);

    this.input.on('pointerdown', (p, over) => {
      if (this.session.deco?.active) return; // decorating: the tap places things
      if (Object.values(this.shrinePrompts).some((p) => over.includes(p)) || over.includes(this.tankPrompt) || over.includes(this.roomsPrompt) || over.some((o) => o.isAnimal)) return;
      const wp = cam.getWorldPoint(p.x, p.y);
      if (this.viewing) return this.inspectFishAt(wp.x, wp.y);
      if (this.tapRoomsDoor(wp.x, wp.y)) return;
      this.path = null;
      const B = INTERIOR.BOUNDS, D = INTERIOR.DOOR;
      // Tapping the tank walks up to the glass, then looks closer.
      if (wp.x < T.x + T.w + 2 && wp.y < T.y + T.h + 4) {
        this.walkPath(this.routeTo({ x: Phaser.Math.Clamp(wp.x, 20, 150), y: 74 }));
        this.wantsTank = true;
        return;
      }
      // Tapping the door mat walks out.
      if (wp.x >= D.x && wp.x < D.x + D.w && wp.y >= D.y) {
        this.walkPath(this.routeTo({ x: D.x + D.w / 2, y: B.y2 }));
        this.wantsDoor = true;
        return;
      }
      this.walkPath(this.routeTo({ x: Phaser.Math.Clamp(wp.x, B.x1, B.x2), y: Phaser.Math.Clamp(wp.y, B.y1, B.y2) }));
      this.wantsDoor = this.wantsTank = false;
    });
    for (const key of ['SPACE', 'E']) {
      this.keys[key].on('down', () => {
        if (this.session.typing || this.session.deco?.active) return;
        if (this.viewing) this.leaveAquarium();
        else if (this.seat) trySit(this); // stand up
        else if (this.nearTank()) this.viewAquarium();
        else if (this.nearRoomsDoor()) this.useRoomsDoor();
        else if (this.nearShrine()) this.useShrine();
        else trySit(this);
      });
    }
    this.input.keyboard.addKey('ESC', false).on('down', () => { if (this.viewing) this.leaveAquarium(); });
    const panBy = (d) => () => { if (this.viewing) this.panView(d); };
    document.getElementById('aq-left').onclick = panBy(-30);
    document.getElementById('aq-right').onclick = panBy(30);
    this.events.once('shutdown', () => { document.getElementById('aquarium-panel').hidden = true; });
  }

  // ---------- egg shrine ----------
  makeShrinePrompt() {
    const x = INTERIOR.SHRINE.x, use = () => this.useShrine();
    this.shrinePrompts = {
      buy: this.makePrompt('Egg Shrine · Space to choose an egg', x, 11, use),
      pet: this.makePrompt('Egg · Space to pet it', x, 11, use),
      hatch: this.makePrompt('Egg · Space to hatch! ✨', x, 11, use),
    };
    this.eggSprite = this.add.image(x, 31, eggTexture(this, 'meadow')).setOrigin(0.5, 1).setDepth(43.5).setVisible(false);
    this.eggTimer = this.uiText('', 12, { color: '#4a3a4f', backgroundColor: '#fff6ea', padding: { x: 3 / ZOOM, y: 1 / ZOOM } })
      .setOrigin(0.5, 0).setPosition(x, 33).setDepth(9500).setVisible(false);
    this.nextEggPet = 0;
    this.lastPartnerPat = undefined;
    this.eggSquash = false;
    this.nextEggSparkle = 0;
  }

  updateShrine(time) {
    const egg = shrineEgg(this.session.store);
    const near = !this.viewing && this.nearShrine();
    const t = egg && eggTimes(egg);
    const state = !egg ? 'buy' : t.ready ? 'hatch' : 'pet';
    for (const [k, p] of Object.entries(this.shrinePrompts)) p.setVisible(near && k === state);
    const s = this.eggSprite;
    s.setVisible(!!egg);
    this.eggTimer.setVisible(!!egg && !t.ready && near);
    if (!egg) return;
    if (s.texture.key !== eggTexture(this, egg.tier)) s.setTexture(eggTexture(this, egg.tier));
    if (this.eggTimer.visible) this.eggTimer.setText(`${formatLeft(t.left)} left${t.maxed ? ' · 🔥 warm' : egg.cuddles ? ` · ♥${egg.cuddles}` : ''}`);
    // Your partner's pats show on your screen too.
    const them = partnerPat(this.session.store, egg, this.session.profile.name || 'You');
    if (this.lastPartnerPat === undefined) this.lastPartnerPat = them?.t ?? null; // what was there when you came in isn't news
    if (them && them.t !== this.lastPartnerPat) {
      const fresh = Date.now() - them.t < 5000;
      this.lastPartnerPat = them.t;
      if (fresh && !this.eggSquash) {
        this.squishEgg();
        if (!t.ready && !t.maxed && near && this.toldPartnerPat !== egg.id) { this.toldPartnerPat = egg.id; this.session.ui.toast?.(`${them.name} is petting the egg. Pet it too! 🥚`); }
      }
    }
    if ((egg.cuddleAt || 0) !== (this.lastCuddleAt ?? egg.cuddleAt ?? 0)) this.eggGlow();
    this.lastCuddleAt = egg.cuddleAt || 0;
    if (!this.eggSquash) {
      // Ready eggs wobble eagerly; warming ones bob a little, more as they get close.
      s.setAngle(t.ready ? Math.sin(time / 70) * 9 * (Math.sin(time / 600) > 0 ? 1 : 0.2) : Math.sin(time / 500) * 3 * t.progress);
      s.setScale(1, 1 + Math.sin(time / 400) * 0.03);
    }
    if ((t.ready || egg.tier !== 'meadow') && time > this.nextEggSparkle) {
      this.nextEggSparkle = time + (t.ready ? 300 : 900);
      const sp = this.add.image(s.x + (Math.random() - 0.5) * 14, s.y - 4 - Math.random() * 12, sparkleTexture(this)).setDepth(43.6).setScale(0.5);
      this.tweens.add({ targets: sp, y: sp.y - 4, alpha: 0, scale: 0.15, duration: 900, onComplete: () => sp.destroy() });
    }
  }

  nearShrine() {
    const c = this.me.container;
    return Phaser.Math.Distance.Between(c.x, c.y, INTERIOR.SHRINE.x, INTERIOR.SHRINE.y) < 18;
  }

  useShrine() {
    const { session } = this;
    const egg = shrineEgg(session.store);
    if (!egg) return session.shrine?.open();
    if (eggTimes(egg).ready) return session.atomic(() => shrineEgg(session.store) && hatchEgg(session));
    if (this.time.now < this.nextEggPet) return;
    this.nextEggPet = this.time.now + 1200;
    this.squishEgg();
    Promise.resolve(session.atomic(() => patEgg(session))).then((r) => {
      if (!r) return;
      const egg = shrineEgg(session.store), cap = `${Math.round(CUDDLE.MAX * 100)}%`;
      if (r.warmed) {
        session.sfx?.('sparkle'); // the glow comes from updateShrine, on both screens
        const secs = Math.round(r.off / 1000);
        session.ui.toast?.(r.maxed
          ? `You both petted the egg! −${formatLeft(r.off)} ✨ It's as warm as it gets now. The rest is up to time.`
          : `You both petted the egg! It warmed up: −${secs >= 60 ? formatLeft(r.off) : `${secs}s`} ✨`);
      } else if (r.maxed) {
        if (!this.toldMaxed) { this.toldMaxed = true; session.ui.toast?.(`It's toasty warm (${cap} faster already). Now it just needs time.`); }
      } else if (r.waiting) {
        if (this.toldWaiting !== egg?.id) {
          this.toldWaiting = egg?.id;
          session.ui.toast?.(`It wiggles happily! When you both pet it, it warms up faster (up to ${cap} quicker).`);
        }
      }
    });
  }

  /** A happy squish and a heart. */
  squishEgg() {
    const s = this.eggSprite;
    this.eggSquash = true;
    s.setAngle(0);
    this.tweens.add({ targets: s, scaleX: 1.15, scaleY: 0.88, yoyo: true, duration: 140, onComplete: () => { this.eggSquash = false; } });
    const h = this.add.image(s.x, s.y - 16, heartBubbleTexture(this)).setOrigin(0.5, 1).setDepth(9500);
    this.tweens.add({ targets: h, y: h.y - 6, alpha: 0, duration: 900, onComplete: () => h.destroy() });
  }

  /** A warm ring of sparkles when you've both petted it. */
  eggGlow() {
    const s = this.eggSprite;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const sp = this.add.image(s.x, s.y - 8, sparkleTexture(this)).setDepth(43.6).setScale(0.6);
      this.tweens.add({ targets: sp, x: s.x + Math.cos(a) * 14, y: s.y - 8 + Math.sin(a) * 10, alpha: 0, scale: 0.2, duration: 800, ease: 'Sine.easeOut', onComplete: () => sp.destroy() });
    }
  }

  // ---------- aquarium ----------
  setupAquarium() {
    this.fishSprites = new Map(); // entity id -> image
    const D = INTERIOR.TANK_DEPTH;
    // Glass reflections sit in front of the fish.
    const g = this.add.graphics().setDepth(D + 0.9);
    g.fillStyle(0xffffff, 0.16);
    for (const [x0, w, len] of [[T.x + 6, 3, 16], [T.x + 12, 1, 12], [T.x + 58, 2, 14], [T.x + 64, 1, 10], [T.x + 112, 3, 18], [T.x + 119, 1, 12]]) {
      for (let k = 0; k < len; k++) g.fillRect(x0 + k, T.y + 2 + k, w, 1);
    }
    this.tankPrompt = this.makePrompt('Aquarium · Space to look closer', 85, 12, () => (this.nearTank() ? this.viewAquarium() : null));
    this.nextBubble = 0;
  }

  syncFish(time) {
    const fish = aquariumFish(this.session.store, 'pond');
    const seen = new Set();
    const now = Date.now();
    const D = INTERIOR.TANK_DEPTH;
    for (const f of fish) {
      seen.add(f.id);
      let img = this.fishSprites.get(f.id);
      if (!img) {
        img = this.add.image(0, 0, fishTexture(this, f.species)).setDepth(D + 0.5);
        img.fishData = f;
        img.wiggle = Math.random() * 10;
        const fx = FX[FISH[f.species].rarity];
        if (fx) {
          img.fx = fx;
          img.glow = this.add.image(0, 0, 'light_glow').setBlendMode(Phaser.BlendModes.ADD).setTint(fx.tint)
            .setDisplaySize(fx.glow, fx.glow * 0.75).setDepth(D + 0.4);
          img.nextSparkle = time + Math.random() * fx.every;
        }
        this.fishSprites.set(f.id, img);
      }
      img.fishData = f;
      const pose = fishPose(f.id, f.species, now);
      img.setPosition(pose.x, pose.y).setFlipX(pose.faceRight);
      img.setScale(1 + Math.sin(time / 140 + img.wiggle) * 0.03, 1 - Math.sin(time / 140 + img.wiggle) * 0.03);
      if (img.glow) {
        img.glow.setPosition(pose.x, pose.y).setAlpha(0.45 + Math.sin(time / 300 + img.wiggle) * 0.2);
        if (time >= img.nextSparkle) {
          img.nextSparkle = time + img.fx.every * (0.6 + Math.random() * 0.8);
          // Legendary fish leave a trail behind the tail; epic ones twinkle around.
          const behind = img.fx === FX.Legendary ? (pose.faceRight ? -1 : 1) * (img.width / 2) : (Math.random() - 0.5) * img.width;
          this.sparkle(pose.x + behind, pose.y + (Math.random() - 0.5) * img.height);
        }
      }
    }
    for (const [id, img] of this.fishSprites) {
      if (seen.has(id)) continue;
      img.glow?.destroy();
      img.destroy();
      this.fishSprites.delete(id);
    }
    this.fishCount = fish.length;

    // bubbles rising from the sand
    if (time >= this.nextBubble) {
      this.nextBubble = time + 250 + Math.random() * 400;
      const bx = T.x + 4 + Math.random() * (T.w - 8);
      const b = this.add.image(bx, T.y + T.h - 7, bubbleTexture(this)).setDepth(D + 0.6).setAlpha(0.85);
      this.tweens.add({ targets: b, y: T.y + 2, x: bx + (Math.random() - 0.5) * 6, duration: 3500 + Math.random() * 2500, ease: 'Sine.easeIn', onComplete: () => b.destroy() });
    }
  }

  sparkle(x, y) {
    const s = this.add.image(x, y, sparkleTexture(this)).setDepth(INTERIOR.TANK_DEPTH + 0.7).setScale(0.6);
    this.tweens.add({ targets: s, y: y - 4, alpha: 0, scale: 0.2, duration: 900, ease: 'Sine.easeOut', onComplete: () => s.destroy() });
  }

  nearTank() {
    const c = this.me.container;
    return inHall(c.x) && c.y < 86;
  }

  viewAquarium() {
    if (this.viewing) return;
    this.viewing = true;
    this.frozen = true;
    this.moveTarget = null;
    const cam = this.cameras.main;
    cam.stopFollow();
    this.viewX = this.clampView(this.me.container.x);
    cam.pan(this.viewX, T.y + T.h / 2, 650, 'Sine.easeInOut');
    cam.zoomTo(VIEW_ZOOM, 650, 'Sine.easeInOut');
    for (const a of [this.me, ...this.actors.values()]) a.ui.setVisible(false);
    this.tankPrompt.setVisible(false);
    this.renderAquariumPanel();
    document.getElementById('aquarium-panel').hidden = false;
  }

  /** Slides the close-up view along the tank. */
  // Keeps its own exact x: the camera rounds its scroll, which would swallow small steps to the right.
  panView(dx) {
    const cam = this.cameras.main;
    if (cam.panEffect.isRunning || cam.zoomEffect.isRunning) return;
    this.viewX = this.clampView(this.viewX + dx);
    cam.centerOn(this.viewX, T.y + T.h / 2);
  }

  clampView(x) {
    const half = this.scale.width / VIEW_ZOOM / 2;
    return Phaser.Math.Clamp(x, T.x + half - 2, T.x + T.w - half + 2);
  }

  leaveAquarium() {
    if (!this.viewing) return;
    this.viewing = false;
    this.frozen = false;
    const cam = this.cameras.main;
    cam.zoomTo(ZOOM, 500, 'Sine.easeInOut');
    cam.pan(this.me.container.x, this.me.container.y, 500, 'Sine.easeInOut', false, (c, progress) => {
      if (progress === 1) cam.startFollow(this.me.container, true, 0.12, 0.12);
    });
    for (const a of [this.me, ...this.actors.values()]) a.ui.setVisible(true);
    document.getElementById('aquarium-panel').hidden = true;
    this.selectedFish = null;
  }

  renderAquariumPanel(info) {
    const store = this.session.store, n = this.fishCount ?? aquariumFish(store, 'pond').length;
    const kinds = fishOf('pond').length, have = kinds - missingFish(store, 'pond').length;
    document.getElementById('aq-title').textContent = `Pond tank · ${n} / ${tankCapacity(store, 'pond')} fish · ${have} / ${kinds} kinds${have === kinds ? ' ✓' : ''}`;
    const line = document.getElementById('aq-info');
    line.innerHTML = '';
    if (info) {
      const f = FISH[info.species];
      const tag = document.createElement('span');
      tag.className = 'rarity';
      tag.style.color = RARITY_COLOR[f.rarity];
      tag.textContent = f.rarity;
      line.append(`${info.name || f.name} · `, tag, ` · kept by ${info.keptBy} on ${info.day}`);
    } else {
      line.textContent = n ? 'Tap a fish to open its card.' : 'It\'s empty! Catch fish at the dock, then choose “Keep in aquarium”.';
    }
  }

  inspectFishAt(x, y) {
    let best = null, bestD = Infinity;
    for (const img of this.fishSprites.values()) {
      const d = Math.hypot(img.x - x, img.y - y);
      if (d < Math.max(6, img.width / 2 + 2) && d < bestD) { best = img; bestD = d; }
    }
    this.selectedFish = best?.fishData || null;
    this.renderAquariumPanel(this.selectedFish);
    if (!best) return;
    this.tweens.add({ targets: best, scaleX: 1.3, scaleY: 1.3, yoyo: true, duration: 160 });
    openAnimalCard(this.session, 'aquarium', best.fishData.id);
  }

  // ---------- movement ----------
  /** Waypoints for a tap-walk: through the arch between hall and room, and around the benches. */
  routeTo(target) {
    return this.findPath(target, INTERIOR.W, INTERIOR.H);
  }


  lineFree(a, b) {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 2);
    for (let i = 1; i <= n; i++) if (!this.free(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n)) return false;
    return true;
  }

  free(x, y) {
    const B = INTERIOR.BOUNDS;
    if (x < B.x1 || x > B.x2 || y < B.y1 || y > B.y2) return false;
    const fx = x - FEET.w / 2, fy = y - FEET.h;
    if (this.decorBlocked(fx, fy, FEET.w, FEET.h)) return false;
    return !this.room.solids.some((s) => fx < s.x + s.w && fx + FEET.w > s.x && fy < s.y + s.h && fy + FEET.h > s.y);
  }

  atDoor() {
    const c = this.me.container, D = INTERIOR.DOOR;
    return c.x >= D.x && c.x < D.x + D.w && c.y >= INTERIOR.BOUNDS.y2 - 0.5;
  }

  update(time, delta) {
    if (this.leaving) return;
    const dt = Math.min(delta, 100) / 1000;
    const { dy } = this.updateWalk(time, delta);
    this.updateCompanions(time, dt);
    this.updateAnimalTags();
    this.updateLighting();
    this.updateDecor();
    this.syncFish(time);
    if (this.viewing && !this.session.typing) {
      const k = this.keys, dx = (k.D.isDown || k.RIGHT.isDown ? 1 : 0) - (k.A.isDown || k.LEFT.isDown ? 1 : 0);
      if (dx) this.panView(dx * 50 * dt);
    }
    if (this.wantsTank && !this.moveTarget) { this.wantsTank = false; if (this.nearTank()) this.viewAquarium(); }
    this.updateShrine(time);
    this.updateRoomsDoor();
    this.tankPrompt.setVisible(!this.viewing && this.nearTank());
    if (this.tankPrompt.visible) this.tankPrompt.x = Phaser.Math.Clamp(this.me.container.x, T.x + 30, T.x + T.w - 30);
    if (this.viewing && this.fishCount !== this.lastPanelCount) { this.lastPanelCount = this.fishCount; this.renderAquariumPanel(this.selectedFish); }
    if (this.atDoor() && (dy > 0 || (this.wantsDoor && !this.moveTarget))) {
      this.goTo('valley', { x: 240, y: 124 });
    }
  }

  // Each pet at home picks a new spot every few seconds from the shared clock, so both
  // screens agree without sending anything. Going between hall and room, it walks through the arch.
  wander(c, i, dt) {
    const pet = c.home;
    const slot = Math.floor((Date.now() + i * 1700) / 4000);
    if (slot !== pet.slot) {
      pet.slot = slot;
      const r = Math.abs(Math.sin(slot * 12.9898 + i * 78.233) * 43758.5453) % 1;
      const [x, y] = PET_SPOTS[Math.floor(r * PET_SPOTS.length)];
      const crossing = inHall(x) !== inHall(c.sprite.x);
      pet.path = crossing ? [{ ...INTERIOR.ARCH }, { x, y }] : [{ x, y }];
      pet.target = pet.path.shift();
    }
    const s = c.sprite;
    let tx = pet.target.x - s.x, ty = pet.target.y - s.y;
    let d = Math.hypot(tx, ty);
    if (d <= 0.5 && pet.path.length) { pet.target = pet.path.shift(); tx = pet.target.x - s.x; ty = pet.target.y - s.y; d = Math.hypot(tx, ty); }
    if (d > 0.5) {
      const step = Math.min(d, 16 * dt);
      s.x += (tx / d) * step;
      s.y += (ty / d) * step;
      if (Math.abs(tx) > 0.5) s.setFlipX(tx < 0);
      s.setScale(1, 1 + Math.sin(this.time.now / 90) * 0.06);
    } else {
      s.setScale(1, 1 + Math.sin(this.time.now / 400) * 0.04);
    }
  }
}
