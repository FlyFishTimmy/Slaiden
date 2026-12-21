// The hatching show, played for both of you. Like a walk-out: the screen goes
// dark, the egg's glow climbs the rarity ladder (grey, green, blue, purple,
// gold) with a rising chime per step and a heartbeat underneath, and stops at
// what's inside. The rarer it is, the more happens: a clue (Rare+), a
// silhouette (Epic+), a sparkle beat for shinies, and a bigger burst at the
// end (light rays, confetti, a screen shake for Legendaries).
//
// Whoever hatches it records a 'hatches' entry in the shared save; the other
// screen sees it and plays the same show (or plays it next visit, "while you
// were away"). Each browser remembers which shows it has played.

import { PETS, PET_RARITIES, petCanvas } from '../art/sprites.js';
import { RARITY_COLOR } from '../fishing/fishing.js';
import { habitatOf } from '../core/catalog.js';
import { openAnimalCard } from './cards.js';

const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const seenKey = (code) => `slaiden.hatchseen.${code}`;
const LADDER_LINES = ['', 'Oh? It\u2019s glowing…', 'It\u2019s getting brighter…!', 'This one is special…', 'No way…!!'];

export const rankOf = (rarity) => Math.max(0, PET_RARITIES.indexOf(rarity));
/** How long the build-up lasts before the reveal, in ms (rarer = longer). */
export const buildUpMs = (rank, shiny) => 1600 + rank * 1000 + (rank >= 2 ? 1700 : 0) + (rank >= 3 ? 1700 : 0) + (shiny ? 1500 : 0);

function silhouette(species, scale) {
  const c = petCanvas(species, scale);
  const ctx = c.getContext('2d');
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = '#1f1824';
  ctx.fillRect(0, 0, c.width, c.height);
  return c;
}

export function setupHatchShow(session, eggCanvas) {
  const { store, code } = session;
  const root = $('hatch-show');
  const seen = new Set(JSON.parse(localStorage.getItem(seenKey(code)) || '[]'));
  const markSeen = (id) => { seen.add(id); localStorage.setItem(seenKey(code), JSON.stringify([...seen].slice(-200))); };
  // shows that are already in the save when you arrive are older ones; play only the last few days'
  const queue = [];
  let playing = false;

  function play(h, mode) {
    const pet = mode === 'preview' ? h.pet : store.get('pets', h.petId);
    if (!pet || !PETS[pet.species]) return Promise.resolve();
    if (mode !== 'preview') markSeen(h.id);
    playing = true;
    return new Promise((resolve) => {
      const sfx = (n, a) => session.sfx?.(n, a);
      const rank = rankOf(pet.rarity), info = PETS[pet.species], shiny = !!pet.shiny;
      root.hidden = false;
      root.className = 'hatch-show';
      document.body.classList.add('cinema-hatch');
      root.innerHTML = '';
      const skip = el('button', 'hs-skip', 'Skip ›');
      skip.type = 'button';
      const stage = el('div', 'hs-stage');
      const glow = el('div', 'hs-glow'), rays = el('div', 'hs-rays');
      const eggWrap = el('div', 'hs-egg wobble-0');
      let egg = eggCanvas(h.tier, 14, false);
      eggWrap.append(egg);
      stage.append(rays, glow, eggWrap);
      const top = el('div', 'hs-top', mode === 'away' ? `While you were away, ${h.by} hatched an egg!` : mode === 'partner' ? `${h.by} is hatching an egg!` : 'Here it comes…');
      const caption = el('div', 'hs-caption', 'Something is moving…');
      const clue = el('div', 'hs-clue');
      root.append(skip, top, stage, caption, clue);
      requestAnimationFrame(() => root.classList.add('on'));

      const timers = [];
      const at = (ms, fn) => timers.push(setTimeout(fn, ms));
      let beat = null, revealed = false;
      const setGlow = (i) => {
        const c = RARITY_COLOR[PET_RARITIES[i]];
        glow.style.setProperty('--glow', c);
        glow.className = `hs-glow on lvl-${i}`;
        eggWrap.className = `hs-egg wobble-${Math.min(3, i + 1)}`;
      };
      const crack = (n) => {
        const c = eggCanvas(h.tier, 14, true);
        c.style.filter = `brightness(${1 + n * 0.12})`;
        egg.replaceWith(c); egg = c;
        sfx('crack');
      };

      // heartbeat under the whole build-up
      sfx('thump');
      beat = setInterval(() => sfx('thump'), rank >= 3 ? 620 : 800);

      // the ladder: one step per rarity, stopping at this pet's
      let t = 1100;
      for (let i = 0; i <= rank; i++) {
        const step = i;
        at(t, () => {
          setGlow(step);
          sfx('pulse', step);
          caption.textContent = LADDER_LINES[step] || caption.textContent;
          if (step === 1 || step === 3) crack(step);
        });
        t += 1000;
      }
      // clue (Rare and up)
      if (rank >= 2) {
        const hab = habitatOf(pet.species);
        at(t, () => {
          clue.textContent = `Clue: it ${hab ? hab[1].hint : `seems ${pet.traits?.[0]?.toLowerCase() || 'friendly'}`}`;
          clue.classList.add('on');
          sfx('ding');
        });
        t += 1700;
      }
      // silhouette (Epic and up)
      if (rank >= 3) {
        at(t, () => {
          const sil = silhouette(pet.species, 12);
          sil.className = 'hs-sil';
          stage.append(sil);
          eggWrap.classList.add('ghost');
          caption.textContent = 'Who could it be…?';
          sfx('rumble');
          if (rank >= 4) root.classList.add('shake-soft');
        });
        t += 1700;
      }
      // a sparkle beat for shinies
      if (shiny) {
        at(t, () => {
          caption.textContent = '✨ Wait… it\u2019s sparkling!';
          glow.classList.add('rainbow');
          sfx('sparkle');
        });
        t += 1500;
      }
      at(t - 350, () => { caption.textContent = 'CRACK!'; caption.classList.add('big'); crack(4); sfx('crack'); });
      at(t, () => reveal());

      function reveal() {
        if (revealed) return;
        revealed = true;
        timers.forEach(clearTimeout);
        clearInterval(beat);
        setGlow(rank);
        if (shiny) glow.classList.add('rainbow');
        root.classList.remove('shake-soft');
        root.classList.add('revealed', `rank-${rank}`);
        if (rank >= 4) root.classList.add('shake');
        sfx('boom');
        setTimeout(() => sfx('fanfare', rank), 250);
        if (shiny) setTimeout(() => sfx('sparkle'), 900);
        stage.querySelector('.hs-sil')?.remove();
        eggWrap.remove();
        const flash = el('div', 'hs-flash');
        stage.append(flash);
        setTimeout(() => flash.remove(), 950);
        const born = petCanvas(pet.species, 12, shiny, pet.look);
        born.className = 'hs-pet';
        stage.append(born);
        if (rank >= 2) rays.classList.add('on');
        const bits = [0, 10, 18, 34, 60][rank] + (shiny ? 16 : 0);
        const colors = shiny ? ['#ff8fab', '#ffd27f', '#b8e3d0', '#8fb8ff', '#c9b8ff'] : [RARITY_COLOR[pet.rarity], '#fff6ea', '#ffd27f', '#ff8fab'];
        for (let i = 0; i < bits; i++) {
          const b = el('i', 'hs-bit');
          const a = (i / bits) * Math.PI * 2 + Math.random() * 0.4, d = 120 + Math.random() * 260;
          b.style.setProperty('--x', `${Math.cos(a) * d}px`);
          b.style.setProperty('--y', `${Math.sin(a) * d * 0.8 - 40}px`);
          b.style.setProperty('--r', `${Math.random() * 720 - 360}deg`);
          b.style.background = colors[i % colors.length];
          b.style.animationDelay = `${Math.random() * 0.15}s`;
          stage.append(b);
        }
        clue.classList.remove('on');
        caption.classList.remove('big');
        caption.textContent = '';
        top.textContent = '';
        const banner = el('div', 'hs-banner', `${shiny ? '✨ Shiny · ' : ''}${pet.rarity}`);
        banner.style.background = RARITY_COLOR[pet.rarity];
        const named = pet.name && mode !== 'mine';
        const title = el('h2', 'hs-title', named ? `Meet ${pet.name}!` : `It's ${shiny ? 'a shiny' : /^[aeiou]/i.test(info.name) ? 'an' : 'a'} ${info.name}!`);
        const sub = el('div', 'hs-sub', named ? `A ${shiny ? 'shiny ' : ''}${info.name} · ${(pet.traits || []).join(' · ')}` : (pet.traits || []).join(' · '));
        const row = el('div', 'hs-btns');
        const done = () => { document.body.classList.remove('cinema-hatch'); root.hidden = true; root.innerHTML = ''; playing = false; resolve(); };
        if (mode === 'preview') {
          if (h.next) {
            const b = el('button', 'btn primary', `Next: ${h.next} ›`);
            b.type = 'button';
            b.onclick = () => { done(); h.onNext?.(); };
            row.append(b);
          }
          const stop = el('button', 'btn', h.next ? 'Stop' : 'Done');
          stop.type = 'button';
          stop.onclick = done;
          row.append(stop);
        } else if (mode === 'mine') {
          const b = el('button', 'btn primary', 'Give them a name');
          b.type = 'button';
          b.onclick = () => { done(); openAnimalCard(session, 'pets', h.petId, { naming: true }); };
          row.append(b);
        } else {
          if (!named) row.append(el('div', 'hs-wait', `${h.by} gets to pick a name 💕`));
          const b = el('button', 'btn primary', named ? 'Say hi!' : 'Yay! 💕');
          b.type = 'button';
          b.onclick = () => { done(); if (named) openAnimalCard(session, 'pets', h.petId); };
          row.append(b);
        }
        root.append(banner, title, sub, row);
        skip.remove();
        setTimeout(() => row.querySelector('button')?.focus(), 400);
      }
      skip.onclick = () => reveal();
    });
  }

  async function pump() {
    if (playing || !queue.length) return;
    if (!document.querySelector('#intro[hidden]') && $('intro')) return; // let the intro finish first
    if ([...document.querySelectorAll('.modal')].some((m) => !m.hidden)) return;
    const next = queue.shift();
    await play(next.h, next.mode);
  }
  const consider = () => {
    const now = Date.now();
    for (const h of store.list('hatches')) {
      if (seen.has(h.id) || queue.some((q) => q.h.id === h.id)) continue;
      if (!h.at || now - h.at > 7 * 864e5) { markSeen(h.id); continue; }
      queue.push({ h, mode: now - h.at < 5 * 60e3 && session.remotes.size ? 'partner' : 'away' });
    }
  };
  store.onChange(consider);
  setInterval(pump, 800);

  /** Test mode: every reveal in a row, Common to Legendary and then a shiny one. Nothing is hatched or saved. */
  function preview(from = 0) {
    const tiers = ['meadow', 'meadow', 'starlight', 'starlight', 'moonbeam', 'moonbeam'];
    const picks = PET_RARITIES.map((r) => Object.keys(PETS).find((k) => PETS[k].rarity === r)).filter(Boolean);
    const shows = picks.map((species, i) => ({ species, rarity: PETS[species].rarity, shiny: false, tier: tiers[i] }));
    const leg = Object.keys(PETS).filter((k) => PETS[k].rarity === 'Legendary');
    shows.push({ species: leg[leg.length - 1] || picks[picks.length - 1], rarity: 'Legendary', shiny: true, tier: 'moonbeam' });
    const s = shows[from];
    if (!s || playing) return;
    const next = shows[from + 1];
    play({
      id: `preview-${from}`, tier: s.tier, by: session.profile.name || 'You', at: Date.now(),
      pet: { species: s.species, rarity: s.rarity, shiny: s.shiny, traits: ['Cuddly', 'Brave'] },
      next: next && (next.shiny ? 'Shiny Legendary' : next.rarity),
      onNext: () => setTimeout(() => preview(from + 1), 300),
    }, 'preview');
  }

  session.hatchShow = {
    preview,
    /** Called by whoever hatched: records the show for the partner and plays it here. */
    mine(egg, petId) {
      const h = { id: egg.id, petId, tier: egg.tier, by: session.profile.name || 'Someone', at: Date.now() };
      markSeen(h.id);
      store.put('hatches', h.id, h);
      return play(h, 'mine');
    },
  };
}
