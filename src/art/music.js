// Cute background music, made live with Web Audio (no sound files to host).
// Four little original tunes: a bouncy one for the valley by day, a music-box
// lullaby for night, a cozy one indoors, and a jingly one with sleigh bells for
// Frostfall. They all share one tempo, so walking through a door never makes the
// music drag; they crossfade as you move around.
// Also a short jingle for happy moments (level-ups, hatching).

const SETTINGS_KEY = 'slaiden.music';

// ---------- the tunes ----------
// One token per eighth note: a note (C5, A#4…), '-' to hold, '.' for a rest.
// `chords` is one chord per bar; the accompaniment is built from it.
const CHORDS = {
  C: ['C', 'E', 'G'], Am: ['A', 'C', 'E'], F: ['F', 'A', 'C'], G: ['G', 'B', 'D'],
  Dm: ['D', 'F', 'A'], Bb: ['A#', 'D', 'F'], Em: ['E', 'G', 'B'], D7: ['D', 'F#', 'C'],
};

export const TUNES = {
  valley: {
    name: 'Meadow Morning', bpm: 104, lead: 'square', leadGain: 0.05,
    chords: ['C', 'Am', 'F', 'G', 'C', 'Am', 'F', 'G', 'F', 'G', 'Em', 'Am', 'F', 'G', 'C', 'C'],
    melody: `
      E5 - G5 - C6 - B5 A5 | A5 - E5 - C5 - D5 E5 | F5 - A5 - G5 F5 E5 D5 | D5 - - - B4 - G4 .
      E5 - G5 - C6 - D6 E6 | C6 - A5 - E5 - G5 A5 | F5 - A5 C6 B5 - A5 G5 | F5 - D5 - G5 - . .
      A5 - G5 F5 E5 - F5 G5 | G5 - - - D5 - . . | E5 F5 G5 - B5 - G5 - | A5 - E5 - C5 - . .
      F5 - A5 - C6 - A5 - | B5 - G5 - D5 - B4 - | C5 - E5 - G5 - E5 D5 | C5 - - - . . . .`,
    hats: true,
  },
  night: {
    name: 'Firefly Lullaby', bpm: 104, lead: 'triangle', leadGain: 0.11,
    chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'C', 'Am'],
    melody: `
      A4 - C5 E5 - - D5 C5 | C5 - A4 - - - . . | G4 - C5 E5 - - G5 E5 | D5 - - - B4 - . .
      A4 - C5 E5 - - A5 G5 | F5 - E5 C5 - - A4 . | G4 - E5 - D5 - C5 B4 | A4 - - - - - . .`,
    hats: false,
  },
  home: {
    name: 'Cocoa by the Fire', bpm: 104, lead: 'triangle', leadGain: 0.1,
    chords: ['F', 'Dm', 'Bb', 'C', 'F', 'Dm', 'Bb', 'F'],
    melody: `
      C5 - F5 - A5 - G5 F5 | D5 - F5 - A5 - - . | F5 - D5 - A#4 - C5 D5 | C5 - - - E5 - G5 .
      A5 - G5 F5 C5 - F5 G5 | A5 - - - F5 - D5 . | D5 - F5 - E5 - D5 E5 | F5 - - - - - . .`,
    hats: false,
  },
  frost: {
    name: 'Sleigh Bells over Frostfall', bpm: 104, lead: 'bell', leadGain: 0.07, bells: true,
    chords: ['C', 'Am', 'F', 'G', 'C', 'Am', 'Dm', 'G', 'F', 'C', 'D7', 'G', 'C', 'F', 'G', 'C'],
    melody: `
      G5 - E5 - G5 - C6 - | A5 - G5 E5 C5 - . . | F5 - A5 - C6 - A5 G5 | G5 - - - D5 - . .
      E5 E5 G5 - E5 E5 G5 - | A5 - C6 - B5 A5 G5 E5 | F5 - D5 - F5 - A5 - | G5 - - - . . G5 G5
      A5 - A5 - A5 - C6 A5 | G5 - E5 - C5 - E5 G5 | F#5 - A5 - D6 - C6 A5 | B5 - - - G5 - . .
      C6 - G5 - E5 - G5 - | A5 - F5 - A5 C6 D6 - | D6 - B5 - G5 - B5 D6 | C6 - - - - - . .`,
    hats: false,
  },
};

const NOTE = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
export function freq(name) {
  const m = /^([A-G]#?)(\d)$/.exec(name);
  if (!m) return 0;
  const midi = 12 * (Number(m[2]) + 1) + NOTE[m[1]];
  return 440 * 2 ** ((midi - 69) / 12);
}

/** Melody as [{ step, len, f }] in eighth notes, plus the total length. */
export function parseMelody(text) {
  const tokens = text.replace(/\|/g, ' ').trim().split(/\s+/);
  const notes = [];
  tokens.forEach((t, i) => {
    if (t === '-') { if (notes.length && notes[notes.length - 1].end === i) { notes[notes.length - 1].len++; notes[notes.length - 1].end++; } return; }
    if (t === '.') return;
    notes.push({ step: i, len: 1, end: i + 1, f: freq(t) });
  });
  return { notes, steps: tokens.length };
}

// ---------- the player ----------
export function createMusic() {
  const saved = (() => { try { return JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null'); } catch { return null; } })();
  const state = { on: saved?.on ?? true, volume: saved?.volume ?? 0.6, fx: saved?.fx ?? true };
  let ctx = null, master = null, bus = null, fxOut = null, current = null, wanted = null, timer = null;
  const parsed = Object.fromEntries(Object.entries(TUNES).map(([k, t]) => [k, { ...t, ...parseMelody(t.melody) }]));

  const persist = () => { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(state)); } catch { /* ignore */ } };

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = state.on ? state.volume : 0;
    // Soft and warm: a gentle low-pass, plus a little echo for a dreamy room.
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 3200;
    const delay = ctx.createDelay(1);
    delay.delayTime.value = 0.28;
    const fb = ctx.createGain(); fb.gain.value = 0.28;
    const wet = ctx.createGain(); wet.gain.value = 0.22;
    bus = ctx.createGain();
    bus.connect(lp);
    lp.connect(master);
    lp.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(master);
    master.connect(ctx.destination);
    // sound effects have their own volume (on even with the music off)
    fxOut = ctx.createGain();
    fxOut.gain.value = state.fx ? state.volume : 0;
    fxOut.connect(ctx.destination);
    return ctx;
  }

  function tone(out, f, t, dur, { type = 'triangle', gain = 0.1, attack = 0.01, release = 0.12 } = {}) {
    if (!f) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.setValueAtTime(gain, t + Math.max(attack, dur - release));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + release);
    o.connect(g); g.connect(out);
    o.start(t); o.stop(t + dur + release + 0.05);
  }

  // A music-box "plink": sine plus a bright overtone, quick decay.
  function plink(out, f, t, gain) {
    tone(out, f, t, 0.02, { type: 'sine', gain, attack: 0.003, release: 0.6 });
    tone(out, f * 4, t, 0.01, { type: 'sine', gain: gain * 0.15, attack: 0.002, release: 0.15 });
  }

  function hat(out, t) {
    const len = 0.04, buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * len), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const s = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = buf; hp.type = 'highpass'; hp.frequency.value = 7000; g.gain.value = 0.025;
    s.connect(hp); hp.connect(g); g.connect(out);
    s.start(t);
  }

  // Sleigh bells: a bright, shimmery jingle (filtered noise that wobbles).
  function sleigh(out, t, accent) {
    const len = 0.12, buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * len), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) { const k = i / d.length; d[i] = (Math.random() * 2 - 1) * (1 - k) * (0.6 + 0.4 * Math.sin(i / 40)); }
    const s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = buf; bp.type = 'bandpass'; bp.frequency.value = 8500; bp.Q.value = 2.5; g.gain.value = accent ? 0.09 : 0.05;
    s.connect(bp); bp.connect(g); g.connect(out);
    s.start(t);
  }

  // A glockenspiel note: a music-box plink with a longer ring.
  function bell(out, f, t, dur, gain) {
    tone(out, f, t, 0.02, { type: 'sine', gain, attack: 0.003, release: Math.min(1.2, 0.4 + dur) });
    tone(out, f * 2, t, 0.01, { type: 'sine', gain: gain * 0.35, attack: 0.002, release: 0.35 });
    tone(out, f * 3, t, 0.01, { type: 'sine', gain: gain * 0.12, attack: 0.002, release: 0.15 });
  }

  // Each playing tune has its own gain, so tunes can crossfade.
  function startTune(key) {
    const tune = parsed[key];
    const out = ctx.createGain();
    out.gain.setValueAtTime(0, ctx.currentTime);
    out.gain.linearRampToValueAtTime(1, ctx.currentTime + 2.5);
    out.connect(bus);
    return { key, tune, out, step: 0, next: ctx.currentTime + 0.1, eighth: 60 / tune.bpm / 2 };
  }

  function stopTune(p) {
    if (!p) return;
    const t = ctx.currentTime;
    p.out.gain.cancelScheduledValues(t);
    p.out.gain.setValueAtTime(p.out.gain.value, t);
    p.out.gain.linearRampToValueAtTime(0, t + 2);
    setTimeout(() => p.out.disconnect(), 2600);
    p.stopped = true;
  }

  function schedule(p, until) {
    const { tune } = p;
    while (p.next < until) {
      const s = p.step % tune.steps, t = p.next;
      const bar = Math.floor(s / 8), beat = s % 8;
      const chord = CHORDS[tune.chords[bar % tune.chords.length]];
      for (const n of tune.notes) if (n.step === s) { if (tune.lead === 'bell') bell(p.out, n.f, t, n.len * p.eighth, tune.leadGain * 1.6); else tone(p.out, n.f, t, n.len * p.eighth * 0.92, { type: tune.lead, gain: tune.leadGain, release: 0.1 }); }
      // Bass on beats 1 and 3.
      if (beat === 0 || beat === 4) tone(p.out, freq(`${chord[beat === 0 ? 0 : 2]}2`) * 2, t, p.eighth * 3, { type: 'triangle', gain: 0.12, release: 0.15 });
      // Music-box arpeggio up and down the chord.
      const arp = [0, 1, 2, 1, 0, 1, 2, 1][beat], oct = arp === 2 && beat === 2 ? 5 : 4;
      plink(p.out, freq(`${chord[arp]}${oct}`), t, beat % 2 ? 0.025 : 0.04);
      if (tune.hats && beat % 2 === 1) hat(p.out, t);
      if (tune.bells) sleigh(p.out, t, beat === 0 || beat === 4);
      p.step++;
      p.next += p.eighth;
    }
  }

  function tick() {
    if (!ctx || ctx.state !== 'running') return;
    if (wanted && (!current || current.key !== wanted)) { stopTune(current); current = startTune(wanted); }
    if (current) schedule(current, ctx.currentTime + 0.2);
  }

  function resume() {
    if (!state.on && !state.fx) return;
    if (!ensure()) return;
    if (ctx.state === 'suspended') ctx.resume();
    if (!timer) timer = setInterval(tick, 50);
  }

  // Browsers only allow sound after the first click or key press.
  const unlock = () => { resume(); if (ctx && ctx.state === 'running') { removeEventListener('pointerdown', unlock); removeEventListener('keydown', unlock); } };
  addEventListener('pointerdown', unlock);
  addEventListener('keydown', unlock);
  // Pause when the tab is hidden, so it doesn't play in the background.
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (state.on || state.fx) ctx.resume(); });

  // ---------- sound effects: tiny synth sounds ----------
  const lastFx = {};
  const note = (n, t, dur, opts) => tone(fxOut, typeof n === 'number' ? n : freq(n), t, dur, opts);
  function noise(t, dur, { gain = 0.08, from = 1200, to = 1200, q = 1, type = 'bandpass' } = {}) {
    const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = buf; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(fxOut);
    src.start(t); src.stop(t + dur + 0.02);
  }
  function slide(t, dur, a, b, { type = 'sine', gain = 0.08 } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(fxOut);
    o.start(t); o.stop(t + dur + 0.02);
  }
  const SFX = {
    tick: (t) => slide(t, 0.05, 1400, 1100, { gain: 0.025 }),
    coin: (t) => { note('B5', t, 0.06, { type: 'square', gain: 0.035 }); note('E6', t + 0.06, 0.16, { type: 'square', gain: 0.035, release: 0.15 }); },
    buy: (t) => { ['G5', 'C6', 'E6'].forEach((n, i) => note(n, t + i * 0.05, 0.1, { gain: 0.07 })); noise(t, 0.12, { gain: 0.03, from: 5000, to: 3000 }); },
    cast: (t) => { noise(t, 0.28, { gain: 0.05, from: 600, to: 2600 }); slide(t + 0.3, 0.12, 500, 200, { gain: 0.06 }); },
    bite: (t) => { note('A6', t, 0.05, { type: 'square', gain: 0.04 }); note('A6', t + 0.09, 0.05, { type: 'square', gain: 0.04 }); },
    catch: (t) => { noise(t, 0.35, { gain: 0.07, from: 2000, to: 400 }); ['C6', 'E6', 'G6'].forEach((n, i) => note(n, t + 0.12 + i * 0.07, 0.14, { gain: 0.07 })); },
    miss: (t) => { note('E5', t, 0.14, { gain: 0.07 }); note('C5', t + 0.15, 0.24, { gain: 0.07, release: 0.2 }); },
    pop: (t) => slide(t, 0.12, 300, 900, { gain: 0.09 }),
    boop: (t) => slide(t, 0.1, 620, 900, { gain: 0.06, type: 'triangle' }),
    ding: (t) => { note('E6', t, 0.25, { gain: 0.06, release: 0.25 }); note('B6', t + 0.08, 0.3, { gain: 0.04, release: 0.3 }); },
    hello: (t) => ['C5', 'E5', 'G5', 'C6'].forEach((n, i) => note(n, t + i * 0.1, 0.22, { gain: 0.07, release: 0.2 })),
    door: (t) => { noise(t, 0.25, { gain: 0.05, from: 300, to: 900, type: 'lowpass' }); slide(t + 0.18, 0.12, 160, 70, { gain: 0.12 }); },
    place: (t) => { slide(t, 0.1, 180, 80, { gain: 0.14 }); note('G6', t + 0.05, 0.08, { gain: 0.03 }); },
    pet: (t) => { note('G5', t, 0.12, { gain: 0.05 }); note('B5', t + 0.1, 0.18, { gain: 0.05, release: 0.15 }); },
    munch: (t) => [0, 0.11, 0.22].forEach((d) => noise(t + d, 0.06, { gain: 0.07, from: 900, to: 500, q: 2 })),
    mail: (t) => { noise(t, 0.18, { gain: 0.04, from: 3000, to: 6000, type: 'highpass' }); note('C6', t + 0.15, 0.3, { gain: 0.06, release: 0.3 }); note('G6', t + 0.27, 0.4, { gain: 0.05, release: 0.4 }); },
    // the hatching show
    thump: (t) => { slide(t, 0.16, 110, 50, { gain: 0.22 }); slide(t + 0.2, 0.14, 100, 50, { gain: 0.14 }); },
    pulse: (t, level = 0) => { const base = ['C5', 'E5', 'G5', 'C6', 'E6'][Math.min(4, level)]; note(base, t, 0.35, { gain: 0.07, release: 0.3 }); note(freq(base) * 1.5, t + 0.06, 0.35, { gain: 0.04, release: 0.3 }); noise(t, 0.4, { gain: 0.02 + level * 0.008, from: 2000, to: 8000, type: 'highpass' }); },
    crack: (t) => { noise(t, 0.07, { gain: 0.12, from: 3000, to: 1500, q: 3 }); noise(t + 0.09, 0.05, { gain: 0.08, from: 2500, to: 1200, q: 3 }); },
    rumble: (t) => { noise(t, 1.2, { gain: 0.09, from: 120, to: 60, type: 'lowpass' }); slide(t, 1.2, 60, 40, { gain: 0.08 }); },
    sparkle: (t) => ['E6', 'G6', 'B6', 'E7', 'B6', 'G7'].forEach((n, i) => note(n, t + i * 0.06, 0.12, { gain: 0.035, type: 'sine' })),
    boom: (t) => { slide(t, 0.5, 160, 40, { gain: 0.25 }); noise(t, 0.6, { gain: 0.12, from: 4000, to: 200, type: 'lowpass' }); },
    fanfare: (t, level = 0) => {
      const runs = [['C5', 'E5', 'G5', 'C6'], ['C5', 'E5', 'G5', 'C6', 'E6'], ['G4', 'C5', 'E5', 'G5', 'C6', 'E6'], ['C5', 'E5', 'G5', 'C6', 'E6', 'G6', 'C7'], ['C5', 'E5', 'G5', 'C6', 'E6', 'G6', 'C7', 'E7']][Math.min(4, level)];
      runs.forEach((n, i) => { note(n, t + i * 0.08, 0.14, { type: 'square', gain: 0.035 }); note(n, t + i * 0.08, 0.2, { gain: 0.05 }); });
      const end = t + runs.length * 0.08;
      for (const n of level >= 3 ? ['C6', 'E6', 'G6', 'C7'] : ['C6', 'E6', 'G6']) note(n, end, 0.9 + level * 0.2, { gain: 0.045, release: 0.6 });
      if (level >= 3) ['G6', 'C7', 'E7'].forEach((n, i) => note(n, end + 0.5 + i * 0.12, 0.3, { gain: 0.03, type: 'sine', release: 0.3 }));
    },
    send: (t) => { noise(t, 0.3, { gain: 0.04, from: 800, to: 5000 }); note('E6', t + 0.25, 0.2, { gain: 0.05, release: 0.2 }); },
  };

  const api = {
    get on() { return state.on; },
    get volume() { return state.volume; },
    get tune() { return wanted; },
    setTune(key) { if (TUNES[key]) wanted = key; },
    setOn(on) {
      state.on = !!on; persist();
      if (state.on) resume();
      if (master) master.gain.setTargetAtTime(state.on ? state.volume : 0, ctx.currentTime, 0.2);
    },
    setVolume(v) {
      state.volume = Math.max(0, Math.min(1, v)); persist();
      if (master && state.on) master.gain.setTargetAtTime(state.volume, ctx.currentTime, 0.1);
      if (fxOut && state.fx) fxOut.gain.setTargetAtTime(state.volume, ctx.currentTime, 0.1);
    },
    get fx() { return state.fx; },
    setFx(on) {
      state.fx = !!on; persist();
      if (state.fx) resume();
      if (fxOut) fxOut.gain.setTargetAtTime(state.fx ? state.volume : 0, ctx.currentTime, 0.05);
    },
    /** A short sound effect by name (see SFX). Never more than one of the same every 60 ms. */
    sfx(name, arg) {
      if (!state.fx || !SFX[name] || !ensure() || ctx.state !== 'running') return;
      const now = performance.now();
      if (now - (lastFx[name] || 0) < 60) return;
      lastFx[name] = now;
      SFX[name](ctx.currentTime + 0.01, arg);
    },
    /** A happy little "ta-da!" for level-ups and hatching. */
    jingle() {
      if (!state.on || !ensure() || ctx.state !== 'running') return;
      const t = ctx.currentTime + 0.05;
      ['C5', 'E5', 'G5', 'C6', 'E6'].forEach((n, i) => { tone(bus, freq(n), t + i * 0.09, 0.12, { type: 'square', gain: 0.05 }); plink(bus, freq(n), t + i * 0.09, 0.05); });
      tone(bus, freq('G5'), t + 0.5, 0.5, { type: 'triangle', gain: 0.1, release: 0.4 });
      tone(bus, freq('C6'), t + 0.5, 0.5, { type: 'triangle', gain: 0.08, release: 0.4 });
    },
  };
  return api;
}
