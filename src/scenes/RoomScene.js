// One of the extra rooms (home/rooms.js): a little room you walk around and
// decorate, with a doorway at the bottom back to its house. One scene for
// every room; which one comes in as data.roomId.

import { WalkScene } from './WalkScene.js';
import { ROOM, buildRoomMap } from '../maps/room.js';
import { ROOMS, roomBuilt } from '../home/rooms.js';
import { gridToCanvas } from '../art/sprites.js';
import { addLighting } from '../core/lighting.js';
import { trySit } from '../home/together.js';
import { homePlay } from '../pets/play.js';
import { placedOf } from '../home/furniture.js';

const ZOOM = 7;
const FEET = { w: 10, h: 3 };
// Where you come out in each house, by its doorway to the rooms.
export const ROOMS_DOOR = {
  cottage: { x: 17, y: 69 },
  pethouse: { x: 331, y: 69 },
};

const maps = {};

export class RoomScene extends WalkScene {
  constructor() { super('room'); }

  create() {
    const id = this.roomId, def = ROOMS[id];
    this.def = def;
    if (!def || !roomBuilt(this.session.store, id)) { // not built (yet): back to the house
      this.scene.start(def?.house || 'cottage', { session: this.session, spawn: ROOMS_DOOR[def?.house || 'cottage'] });
      return;
    }
    const m = (maps[id] ||= buildRoomMap(def.style));
    const tex = `room_${id}`;
    if (!this.textures.exists(tex)) this.textures.addCanvas(tex, gridToCanvas(m.ground, m.W, m.H));
    this.add.image(0, 0, tex).setOrigin(0).setDepth(-1000);

    const cam = this.cameras.main;
    cam.setBounds(0, 0, m.W, m.H).setZoom(ZOOM).setRoundPixels(true).setBackgroundColor('#4a3a4f');
    cam.centerOn(m.W / 2, m.H / 2);
    cam.fadeIn(350, 74, 58, 79);

    this.setupWalk({ zoom: ZOOM, speed: 36, spawn: this.spawn || ROOM.SPAWN });
    this.updateLighting = addLighting(this, m.W, m.H, m.lights, { strength: def.style.dark ? { morning: 0.75, golden: 0.85, night: 0.85 } : { morning: 0.45, golden: 0.7, night: 0.7 } });
    // Pet rooms are theirs too: the pets at home come and play here.
    if (def.house === 'pethouse') {
      this.homeSpot = (i) => this.spotFor(i, 0);
      this.homeSpots = () => [0, 1, 2, 3, 4, 5, 6, 7].map((k) => this.spotFor(k, 3));
      this.setupCompanions((c, i, time, dt) => homePlay(this, c, i, dt), this.roomId);
    } else this.setupCompanions(null);

    const B = ROOM.BOUNDS, D = ROOM.DOOR;
    this.setupDecor(id, {
      bounds: { x1: B.x1 + 2, x2: B.x2 - 2, y1: B.y1 + 2, y2: B.y2 },
      keepClear: [{ x: D.x - 4, y: B.y2 - 10, w: D.w + 8, h: 20 }],
      baseSolids: () => [],
    });
    this.exitPrompt = this.makePrompt(`Back to the ${def.house === 'cottage' ? 'cottage' : 'Pet House'} ↓`, D.x + D.w / 2, B.y2 - 8, () => { this.walkPath(this.findPath({ x: D.x + D.w / 2, y: B.y2 }, ROOM.W, ROOM.H)); this.wantsDoor = true; });
    this.exitPrompt.setVisible(false);
    // a Cozy Stove placed in the kitchen is where you cook (farm/farm.js)
    this.stovePrompt = this.makeDynamicPrompt(0, 0, () => this.useStove());
    this.stovePrompt.set('Cozy Stove · Space to cook');
    this.stovePrompt.chip.setVisible(false);

    this.input.on('pointerdown', (p, over) => {
      if (this.session.deco?.active) return;
      if (over.includes(this.exitPrompt) || over.includes(this.stovePrompt.chip) || over.includes(this.seatPrompt?.chip) || over.some((o) => o.isAnimal)) return;
      const wp = cam.getWorldPoint(p.x, p.y);
      this.path = null;
      if (wp.x >= D.x && wp.x < D.x + D.w && wp.y >= B.y2 - 2) {
        this.walkPath(this.findPath({ x: D.x + D.w / 2, y: B.y2 }, ROOM.W, ROOM.H));
        this.wantsDoor = true;
        return;
      }
      const st = this.stoves().find((p) => Math.abs(wp.x - p.x) < 10 && wp.y > p.y - 22 && wp.y < p.y + 3);
      if (st) { this.walkPath(this.findPath({ x: st.x, y: Math.min(B.y2, st.y + 6) }, ROOM.W, ROOM.H)); this.wantsDoor = false; this.wantsStove = true; return; }
      this.wantsStove = false;
      this.walkPath(this.findPath({ x: Phaser.Math.Clamp(wp.x, B.x1, B.x2), y: Phaser.Math.Clamp(wp.y, B.y1, B.y2) }, ROOM.W, ROOM.H));
      this.wantsDoor = false;
    });
    for (const key of ['SPACE', 'E']) {
      this.keys[key].on('down', () => {
        if (this.session.typing || this.session.deco?.active) return;
        if (this.nearStove()) return this.useStove();
        trySit(this);
      });
    }
  }

  spotFor(i, slot) {
    const r = Math.abs(Math.sin(slot * 12.9898 + i * 78.233) * 43758.5453) % 1, r2 = Math.abs(Math.sin(slot * 4.1414 + i * 19.19) * 9631.77) % 1;
    const B = ROOM.BOUNDS;
    return { x: B.x1 + 8 + r * (B.x2 - B.x1 - 16), y: B.y1 + 6 + r2 * (B.y2 - B.y1 - 18) };
  }


  free(x, y) {
    const B = ROOM.BOUNDS, D = ROOM.DOOR;
    const inDoor = x >= D.x + 2 && x < D.x + D.w - 2 && y <= B.y2 + 4;
    if (x < B.x1 || x > B.x2 || y < B.y1 || (y > B.y2 && !inDoor)) return false;
    const fx = x - FEET.w / 2, fy = y - FEET.h;
    return !this.decorBlocked(fx, fy, FEET.w, FEET.h);
  }

  stoves() { return this.roomId === 'kitchen' ? placedOf(this.session.store, 'kitchen').filter((p) => p.item === 'stove') : []; }
  nearStove() { const c = this.me.container; return this.stoves().find((p) => Math.abs(c.x - p.x) < 14 && c.y > p.y - 4 && c.y < p.y + 14) || null; }
  useStove() { if (this.nearStove()) this.session.farm?.open('cook', true); }

  atDoor() {
    const c = this.me.container, D = ROOM.DOOR;
    return c.x >= D.x && c.x < D.x + D.w && c.y >= ROOM.BOUNDS.y2 - 2;
  }

  update(time, delta) {
    if (this.leaving || !this.me) return;
    const dt = Math.min(delta, 100) / 1000;
    const { dy } = this.updateWalk(time, delta);
    this.updateCompanions(time, dt);
    this.updateAnimalTags();
    this.updateLighting();
    this.updateDecor();
    const c = this.me.container, D = ROOM.DOOR;
    this.exitPrompt.setVisible(!this.session.deco?.active && Math.abs(c.x - (D.x + D.w / 2)) < 16 && c.y > ROOM.BOUNDS.y2 - 16);
    const st = !this.session.deco?.active && this.nearStove();
    if (st) this.stovePrompt.chip.setPosition(st.x, st.y - 24);
    this.stovePrompt.chip.setVisible(!!st);
    if (this.wantsStove && !this.moveTarget) { this.wantsStove = false; this.useStove(); }
    if (this.atDoor() && ((dy > 0 && !this.moveTarget) || (this.wantsDoor && !this.moveTarget))) {
      this.goTo(this.def.house, ROOMS_DOOR[this.def.house]);
    }
  }
}
