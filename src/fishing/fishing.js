// Fishing off the dock: cast, wait for a bite, react, then stop the marker in
// the catch zone. Rarer fish have smaller zones and faster markers. Fishing
// next to your partner makes bites come sooner, improves the odds and can
// land a double catch.

import { fishCanvas } from '../art/sprites.js';
import { gameTime } from '../core/lighting.js';
import { keepFish, missingFish } from './aquarium.js';
import { openAnimalCard } from '../pets/cards.js';
import { RODS, rodLevel, gainXp, XP } from '../core/catalog.js';

export const RARITY_COLOR = { Common: '#8a96a3', Uncommon: '#4fae6e', Rare: '#3f8de0', Epic: '#a463dd', Legendary: '#e39a26' };
const ZONE = { Common: 0.26, Uncommon: 0.21, Rare: 0.155, Epic: 0.11, Legendary: 0.078 };
const SPEED = { Common: 1.0, Uncommon: 1.22, Rare: 1.5, Epic: 1.78, Legendary: 1.95 }; // sweeps per second
const BITE_MS = 850; // how long you have to react to a bite

// Every fish lives in one water: the pond in the valley, the river and the sea
// past the town. A water opens when the tank before it holds one of every fish
// (see waters.js); each water has its own tank.
export const WATERS = {
  pond: { name: 'Pond', tank: 'Pond tank' },
  river: { name: 'River', tank: 'River tank', after: 'pond' },
  sea: { name: 'Sea', tank: 'Sea tank', after: 'river' },
  // the frozen pond in Frostfall (up past the town): open from the start, with its own tank
  ice: { name: 'Frozen Pond', tank: 'Ice tank' },
};
export const WATER_ORDER = ['pond', 'river', 'sea', 'ice'];

export const FISH = {
  minnow: { name: 'Minnow', rarity: 'Common', value: 5, weight: 40, water: 'pond' },
  carp: { name: 'Pond Carp', rarity: 'Common', value: 8, weight: 30, water: 'pond' },
  sunfish: { name: 'Sunfish', rarity: 'Uncommon', value: 15, weight: 16, day: true, water: 'pond' },
  koi: { name: 'Koi', rarity: 'Rare', value: 40, weight: 8, water: 'pond' },
  moonfish: { name: 'Moonfish', rarity: 'Epic', value: 90, weight: 6, night: true, water: 'pond' },
  goldkoi: { name: 'Golden Koi', rarity: 'Legendary', value: 200, weight: 1.2, water: 'pond' },

  darter: { name: 'Silver Darter', rarity: 'Common', value: 10, weight: 38, water: 'river' },
  trout: { name: 'Brook Trout', rarity: 'Common', value: 14, weight: 30, water: 'river' },
  loach: { name: 'Pebble Loach', rarity: 'Uncommon', value: 24, weight: 16, water: 'river' },
  crayfish: { name: 'Crayfish', rarity: 'Uncommon', value: 30, weight: 13, day: true, water: 'river' },
  salmon: { name: 'Leaping Salmon', rarity: 'Rare', value: 70, weight: 7, water: 'river' },
  mooneel: { name: 'Moon Eel', rarity: 'Epic', value: 150, weight: 5, night: true, water: 'river' },
  rainbow: { name: 'Rainbow Trout', rarity: 'Legendary', value: 350, weight: 1.1, water: 'river' },

  sardines: { name: 'Sardine School', rarity: 'Common', value: 16, weight: 38, water: 'sea' },
  clownfish: { name: 'Clownfish', rarity: 'Common', value: 22, weight: 30, water: 'sea' },
  starfish: { name: 'Starfish', rarity: 'Uncommon', value: 35, weight: 15, water: 'sea' },
  seahorse: { name: 'Seahorse', rarity: 'Uncommon', value: 45, weight: 12, day: true, water: 'sea' },
  puffer: { name: 'Pufferfish', rarity: 'Rare', value: 100, weight: 7, water: 'sea' },
  octopus: { name: 'Little Octopus', rarity: 'Epic', value: 220, weight: 4.5, water: 'sea' },
  moonjelly: { name: 'Moon Jelly', rarity: 'Epic', value: 240, weight: 4, night: true, water: 'sea' },
  pearlwhale: { name: 'Pearl Whale', rarity: 'Legendary', value: 600, weight: 1, water: 'sea' },

  snowminnow: { name: 'Snowflake Minnow', rarity: 'Common', value: 12, weight: 38, water: 'ice' },
  icefish: { name: 'Glass Icefish', rarity: 'Common', value: 16, weight: 30, water: 'ice' },
  peppermint: { name: 'Peppermint Guppy', rarity: 'Uncommon', value: 30, weight: 15, water: 'ice' },
  gingergoby: { name: 'Gingerbread Goby', rarity: 'Uncommon', value: 34, weight: 13, day: true, water: 'ice' },
  hollykoi: { name: 'Holly Koi', rarity: 'Rare', value: 80, weight: 7, water: 'ice' },
  aurora: { name: 'Aurora Trout', rarity: 'Epic', value: 200, weight: 4.5, night: true, water: 'ice' },
  narwhal: { name: 'Little Narwhal', rarity: 'Legendary', value: 500, weight: 1, water: 'ice' },
};
export const fishOf = (water) => Object.keys(FISH).filter((id) => FISH[id].water === water);
/** Hints for the Fish Log. */
export const fishHint = (id) => {
  const f = FISH[id];
  if (f.night) return 'Only bites at night.';
  if (f.day) return 'Only bites in daylight.';
  if (f.rarity === 'Legendary') return 'Very rare. Fishing together helps!';
  if (f.rarity === 'Epic' || f.rarity === 'Rare') return 'Rare. A better rod helps.';
  return 'Bites often.';
};
export const LUCKY_AFTER = 25; // catches without anything new for the tank → a guaranteed new one

export const isNight = (hour = gameTime().hour) => hour >= 19 || hour < 6;

/** Picks what bites. Returns a fish id, or 'token' for a lost token. */
export function rollCatch(rand, { together = false, hour = gameTime().hour, luck = 1, water = 'pond', lucky = null } = {}) {
  const night = isNight(hour);
  const biting = (f) => f.water === water && (!f.night || night) && (!f.day || !night);
  // Lucky streak: a fish still missing from the tank is sure to bite.
  const sure = (lucky || []).filter((id) => FISH[id] && biting(FISH[id]));
  if (sure.length) return sure[Math.floor(rand() * sure.length)];
  if (rand() < (together ? 0.06 : 0.04) * (1 + (luck - 1) / 2)) return 'token';
  const pool = Object.entries(FISH).filter(([, f]) => biting(f));
  // Fishing together tilts the odds toward rarer fish.
  // A better rod (luck) does the same.
  const w = pool.map(([, f]) => f.weight * (f.rarity !== 'Common' ? (together ? 1.6 : 1) * luck : 1));
  let r = rand() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r <= 0) return pool[i][0]; }
  return pool[0][0];
}

// ---------- DOM panel ----------
const $ = (id) => document.getElementById(id);

function showPanel(html) {
  const el = $('fish-panel');
  el.innerHTML = html;
  el.hidden = !html;
}

function showCatch(id, count, together, session) {
  const card = $('catch-card');
  const fish = FISH[id];
  card.innerHTML = '';
  const art = fishCanvas(fish ? id : null, 5);
  card.className = `catch-card rarity-${fish ? fish.rarity : 'Rare'}`;
  art.className = 'catch-art';
  const text = document.createElement('div');
  const title = document.createElement('div');
  title.className = 'catch-title';
  title.textContent = fish ? `${count > 1 ? 'Double catch! 2× ' : ''}${fish.name}` : 'A lost token!';
  const sub = document.createElement('div');
  sub.className = 'catch-sub';
  if (fish) {
    const tag = document.createElement('span');
    tag.className = 'rarity';
    tag.style.color = RARITY_COLOR[fish.rarity];
    tag.textContent = fish.rarity;
    sub.append(tag, ` · sells for ${fish.value} coins${together ? ' · fishing together!' : ''}`);
  } else {
    sub.textContent = 'Shiny… it went into your wallet.';
  }
  text.append(title, sub);
  card.append(art, text);
  if (fish) {
    const keep = document.createElement('button');
    keep.type = 'button';
    keep.className = 'catch-keep';
    keep.textContent = `Keep in the ${WATERS[fish.water].tank}`;
    keep.onclick = () => session.atomic(() => {
      const kept = keepFish(session.store, id, session.profile.name);
      card.hidden = true;
      if (kept.error) session.ui.toast(kept.error);
      else openAnimalCard(session, 'aquarium', kept.id, { naming: true });
    });
    card.append(keep);
  }
  card.hidden = false;
  clearTimeout(showCatch.t);
  showCatch.t = setTimeout(() => { card.hidden = true; }, 4500);
}

// ---------- controller ----------
export class Fishing {
  /**
   * scene: the scene you fish in. opts.water: which water's fish bite;
   * opts.cast: where the bobber lands relative to you; opts.faceLeft.
   */
  constructor(scene, opts = {}) {
    this.scene = scene;
    this.water = opts.water || 'pond';
    this.cast = opts.cast || { x: -17, y: 2 };
    this.faceLeft = opts.faceLeft ?? true;
    this.state = 'idle';
    this.g = scene.add.graphics().setDepth(199);
    $('fish-panel').onclick = () => this.press();
  }

  get active() { return this.state !== 'idle'; }

  partnerFishing() {
    for (const [, st] of this.scene.session.remotes) if (st.scene === this.scene.scene.key && st.fish) return true;
    return false;
  }

  start() {
    const me = this.scene.me;
    me.sprite.setFlipX(this.faceLeft);
    this.scene.dirty = true;
    this.bobber = { x: me.container.x + this.cast.x, y: me.container.y + this.cast.y };
    this.together = this.partnerFishing();
    this.set('casting', 450);
  }

  cancel(msg) {
    if (!this.active) return;
    this.state = 'idle';
    this.scene.dirty = true;
    showPanel('');
    if (msg) { this.scene.session.ui.toast(msg); this.scene.session.sfx?.('miss'); }
  }

  set(state, ms) {
    this.state = state;
    this.until = this.scene.time.now + ms;
    this.scene.dirty = true;
    if (state === 'casting' || state === 'bite') this.scene.session.sfx?.(state === 'casting' ? 'cast' : 'bite');
    if (state === 'waiting') showPanel('<div class="fish-hint">Waiting for a bite… tap (or <kbd>Space</kbd>) to reel in when it bites</div>');
    if (state === 'bite') showPanel('<div class="fish-hint bite">Bite! Tap now! <span class="keys-only">(or <kbd>Space</kbd>)</span></div>');
    if (state === 'reeling') {
      showPanel(`<div class="fish-hint">Stop the marker in the zone!</div>
        <div class="reel-bar"><div class="reel-zone" style="left:${this.zone.start * 100}%;width:${this.zone.size * 100}%"></div><div class="reel-mark" id="reel-mark"></div></div>`);
    }
  }

  /** Space, E or a tap while fishing. */
  press() {
    const now = this.scene.time.now;
    if (this.state === 'idle') return this.start();
    if (this.state === 'waiting' || this.state === 'casting') return this.cancel('Reeled in too early.');
    if (this.state === 'bite') {
      const together = this.together || this.partnerFishing();
      const rod = RODS[rodLevel(this.scene.session.store)];
      const store = this.scene.session.store;
      const lucky = store.balance(`streak_${this.water}`) >= LUCKY_AFTER ? missingFish(store, this.water) : null;
      this.catchId = rollCatch(Math.random, { together, luck: rod.luck, water: this.water, lucky });
      this.wasLucky = !!lucky && FISH[this.catchId] && lucky.includes(this.catchId);
      this.together = together;
      const rarity = FISH[this.catchId]?.rarity || 'Rare';
      const size = Math.min(0.6, ZONE[rarity] * rod.zone);
      this.zone = { start: 0.1 + Math.random() * (0.8 - size), size };
      this.speed = SPEED[rarity];
      this.reelStart = now;
      return this.set('reeling', 6000);
    }
    if (this.state === 'reeling') {
      const pos = this.markerPos(now);
      const hit = pos >= this.zone.start && pos <= this.zone.start + this.zone.size;
      if (!hit) return this.cancel('It got away…');
      this.land();
    }
  }

  land() {
    const { session } = this.scene;
    const id = this.catchId;
    const count = FISH[id] && this.together && Math.random() < 0.2 ? 2 : 1;
    if (id === 'token') session.store.add('tokens', 1);
    else {
      session.store.add(`fish_${id}`, count);
      // The lucky streak counts catches that bring nothing new for this water's tank.
      const key = `streak_${this.water}`;
      if (missingFish(session.store, this.water).includes(id)) session.store.spend(key, session.store.balance(key));
      else session.store.add(key, 1);
      if (this.wasLucky) session.ui.toast?.('Lucky streak! A fish you were missing bit at last ✨');
    }
    gainXp(session.store, Math.round((XP.catch + (FISH[id] ? XP.catchBonus[FISH[id].rarity] : XP.token)) * (this.together ? 1.5 : 1)));
    session.sfx?.('catch');
    showCatch(id, count, this.together, session);
    session.say(id === 'token' ? 'Found a token!' : `Caught ${count > 1 ? 'two' : 'a'} ${FISH[id].name}${count > 1 ? 's' : ''}!`);
    this.state = 'idle';
    this.scene.dirty = true;
    showPanel('');
  }

  markerPos(now) {
    const t = ((now - this.reelStart) / 1000) * this.speed;
    return 1 - Math.abs((t % 2) - 1); // 0 → 1 → 0 …
  }

  /** Extra fields published with the player's state so the partner sees the line. */
  publicState() {
    return this.active && this.bobber ? { fish: { x: Math.round(this.bobber.x), y: Math.round(this.bobber.y), bite: this.state === 'bite' || this.state === 'reeling' } } : { fish: null };
  }

  update(time) {
    const now = this.scene.time.now;
    if (this.state === 'casting' && now >= this.until) {
      const wait = (this.together || this.partnerFishing() ? 1800 : 2500) + Math.random() * 4500;
      this.set('waiting', wait);
    } else if (this.state === 'waiting' && now >= this.until) {
      this.set('bite', BITE_MS);
    } else if (this.state === 'bite' && now >= this.until) {
      this.cancel('Too slow, it swam off!');
    } else if (this.state === 'reeling') {
      if (now >= this.until) return this.cancel('It got away…');
      const mark = document.getElementById('reel-mark');
      if (mark) mark.style.left = `${this.markerPos(now) * 100}%`;
    }
    this.draw(time);
  }

  // ---------- drawing ----------
  draw(time) {
    const g = this.g.clear();
    if (this.active && this.bobber) {
      const c = this.scene.me.container;
      this.drawLine(g, c.x, c.y, this.bobber, this.state === 'casting' ? null : this.state, time);
    }
    for (const actor of this.scene.actors.values()) {
      const f = actor.fish;
      if (f) this.drawLine(g, actor.container.x, actor.container.y, f, f.bite ? 'bite' : 'waiting', time);
    }
  }

  drawLine(g, px, py, bob, state, time) {
    const hand = { x: px - 5, y: py - 8 }, tip = { x: px - 11, y: py - 15 };
    g.lineStyle(1, 0x6b4430).lineBetween(hand.x, hand.y, tip.x, tip.y);
    if (!state) return; // still casting: no line out yet
    const dip = state === 'bite' || state === 'reeling' ? 1.5 + Math.sin(time / 60) : Math.sin(time / 400) * 0.6;
    const by = bob.y + dip;
    g.lineStyle(1, 0xfff6ea, 0.8).lineBetween(tip.x, tip.y, bob.x, by - 1);
    if (state === 'bite' || state === 'reeling') g.lineStyle(1, 0xc8effd, 0.9).strokeEllipse(bob.x, bob.y + 1, 9 + Math.sin(time / 90) * 2, 3);
    g.fillStyle(0x4a3a4f).fillRect(bob.x - 2, by - 2, 4, 4);
    g.fillStyle(0xff7f7a).fillRect(bob.x - 1, by - 1, 2, 1);
    g.fillStyle(0xfff6ea).fillRect(bob.x - 1, by, 2, 1);
  }
}
