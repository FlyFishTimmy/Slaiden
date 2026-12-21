// Cute background music, made live with Web Audio (no sound files to host).
// Three little original tunes: a bouncy one for the valley by day, a music-box
// lullaby for night, and a cozy one indoors. They crossfade as you move around.
// Also a short jingle for happy moments (level-ups, hatching).

const SETTINGS_KEY = 'slaiden.music';

// ---------- the tunes ----------
// One token per eighth note: a note (C5, A#4…), '-' to hold, '.' for a rest.
// `chords` is one chord per bar; the accompaniment is built from it.
const CHORDS = {
  C: ['C', 'E', 'G'], Am: ['A', 'C', 'E'], F: ['F', 'A', 'C'], G: ['G', 'B', 'D'],
  Dm: ['D', 'F', 'A'], Bb: ['A#', 'D', 'F'], Em: ['E', 'G', 'B'],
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
    name: 'Firefly Lullaby', bpm: 72, lead: 'triangle', leadGain: 0.11,
    chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'C', 'Am'],
    melody: `
      A4 - C5 E5 - - D5 C5 | C5 - A4 - - - . . | G4 - C5 E5 - - G5 E5 | D5 - - - B4 - . .
      A4 - C5 E5 - - A5 G5 | F5 - E5 C5 - - A4 . | G4 - E5 - D5 - C5 B4 | A4 - - - - - . .`,
    hats: false,
  },
  home: {
    name: 'Cocoa by the Fire', bpm: 88, lead: 'triangle', leadGain: 0.1,
    chords: ['F', 'Dm', 'Bb', 'C', 'F', 'Dm', 'Bb', 'F'],
    melody: `
      C5 - F5 - A5 - G5 F5 | D5 - F5 - A5 - - . | F5 - D5 - A#4 - C5 D5 | C5 - - - E5 - G5 .
      A5 - G5 F5 C5 - F5 G5 | A5 - - - F5 - D5 . | D5 - F5 - E5 - D5 E5 | F5 - - - - - . .`,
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
  const state = { on: saved?.on ?? true, volume: saved?.volume ?? 0.6 };
  let ctx = null, master = null, bus = null, current = null, wanted = null, timer = null;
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
      for (const n of tune.notes) if (n.step === s) tone(p.out, n.f, t, n.len * p.eighth * 0.92, { type: tune.lead, gain: tune.leadGain, release: 0.1 });
      // Bass on beats 1 and 3.
      if (beat === 0 || beat === 4) tone(p.out, freq(`${chord[beat === 0 ? 0 : 2]}2`) * 2, t, p.eighth * 3, { type: 'triangle', gain: 0.12, release: 0.15 });
      // Music-box arpeggio up and down the chord.
      const arp = [0, 1, 2, 1, 0, 1, 2, 1][beat], oct = arp === 2 && beat === 2 ? 5 : 4;
      plink(p.out, freq(`${chord[arp]}${oct}`), t, beat % 2 ? 0.025 : 0.04);
      if (tune.hats && beat % 2 === 1) hat(p.out, t);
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
    if (!state.on) return;
    if (!ensure()) return;
    if (ctx.state === 'suspended') ctx.resume();
    if (!timer) timer = setInterval(tick, 50);
  }

  // Browsers only allow sound after the first click or key press.
  const unlock = () => { resume(); if (ctx && ctx.state === 'running') { removeEventListener('pointerdown', unlock); removeEventListener('keydown', unlock); } };
  addEventListener('pointerdown', unlock);
  addEventListener('keydown', unlock);
  // Pause when the tab is hidden, so it doesn't play in the background.
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (state.on) ctx.resume(); });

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
