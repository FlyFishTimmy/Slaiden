// Shared day/night clock and the lighting pass from the overworld handoff.
// Game time comes from the real clock, so both players always see the same hour.

export const DAY_MS = 24 * 60 * 1000; // one in-game day = 24 real minutes
const WEEKDAYS = ['Mon.', 'Tue.', 'Wed.', 'Thu.', 'Fri.', 'Sat.', 'Sun.'];
const SEASONS = ['Spring', 'Summer', 'Fall', 'Winter'];

export function gameTime(now = Date.now()) {
  const d = now / DAY_MS;
  const day = Math.floor(d);
  return { day, hour: (d - day) * 24 };
}

/** 'Spring' | 'Summer' | 'Fall' | 'Winter', on the shared clock (each lasts 28 game days, ~11 real hours). */
export const seasonName = (now = Date.now()) => SEASONS[Math.floor(gameTime(now).day / 28) % 4];

export function clockLabel(now = Date.now()) {
  const { day, hour } = gameTime(now);
  const h = Math.floor(hour), m = Math.floor((hour - h) * 6) * 10;
  const h12 = ((h + 11) % 12) + 1;
  return {
    date: `${WEEKDAYS[day % 7]} ${(day % 28) + 1} · ${SEASONS[Math.floor(day / 28) % 4]}`,
    time: `${h12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`,
    isNight: h >= 19 || h < 6,
  };
}

// 0 before a, ramps up to 1 at b, stays 1 until c, back to 0 at d.
const trap = (h, a, b, c, d) => (h <= a || h >= d ? 0 : h < b ? (h - a) / (b - a) : h <= c ? 1 : (d - h) / (d - c));

export function phaseWeights(hour) {
  const morning = trap(hour, 5, 6.5, 8.5, 10.5);
  const golden = trap(hour, 15.5, 17, 18.5, 20);
  const night = Math.max(trap(hour, 18.5, 20.5, 24.01, 24.02), trap(hour, -0.01, 0, 5, 6.5));
  return { morning, golden, night, glow: Math.max(golden * 0.75, night) };
}

function gradientTexture(scene, key, w, h, build) {
  if (scene.textures.exists(key)) return key;
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  build(ctx, w, h);
  scene.textures.addCanvas(key, canvas);
  return key;
}

/**
 * Adds the lighting layers over a w×h world: tint overlays (multiply), light
 * glows (additive) and a vignette. `lights` are [x, y, radius, minAlpha?] in
 * world px. `strength` scales each tint (indoors is lit, so night is gentler).
 * Returns an update() to call every frame.
 */
export function addLighting(scene, w, h, lights, { depth = 9000, strength = {} } = {}) {
  const k = { morning: 1, golden: 1, night: 1, ...strength };
  const linear = (stops, angleDeg) => (ctx, cw, ch) => {
    const a = (angleDeg - 90) * Math.PI / 180, r = Math.hypot(cw, ch) / 2;
    const g = ctx.createLinearGradient(cw / 2 - Math.cos(a) * r, ch / 2 - Math.sin(a) * r, cw / 2 + Math.cos(a) * r, ch / 2 + Math.sin(a) * r);
    stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
    ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
  };
  const keyFor = (name) => `light_${name}_${w}x${h}`;
  const morningKey = gradientTexture(scene, keyFor('morning'), w, h, linear(['#fff1d6', '#fffaf0'], 180));
  const goldenKey = gradientTexture(scene, keyFor('golden'), w, h, linear(['#ffcf9e', '#ffb3c4', '#c6b4ee'], 165));
  const nightKey = gradientTexture(scene, keyFor('night'), w, h, linear(['#4e52a0', '#383278'], 180));
  const vignetteKey = gradientTexture(scene, keyFor('vignette'), w, h, (ctx, cw, ch) => {
    const g = ctx.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.35, cw / 2, ch / 2, Math.hypot(cw, ch) / 2);
    g.addColorStop(0, 'rgba(60,30,70,0)');
    g.addColorStop(1, 'rgba(60,30,70,.32)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
  });
  const glowKey = gradientTexture(scene, 'light_glow', 64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,214,130,.85)');
    g.addColorStop(1, 'rgba(255,214,130,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  });

  const full = (key, blend, d) => scene.add.image(0, 0, key).setOrigin(0).setDisplaySize(w, h).setBlendMode(blend).setDepth(d);
  const morning = full(morningKey, Phaser.BlendModes.MULTIPLY, depth);
  const golden = full(goldenKey, Phaser.BlendModes.MULTIPLY, depth + 1);
  const night = full(nightKey, Phaser.BlendModes.MULTIPLY, depth + 2);
  const glows = lights.map(([x, y, r, min = 0]) => Object.assign(scene.add.image(x, y, glowKey).setDisplaySize(r * 2, r * 2).setBlendMode(Phaser.BlendModes.ADD).setDepth(depth + 3), { minAlpha: min }));
  full(vignetteKey, Phaser.BlendModes.NORMAL, depth + 4);

  const update = function update() {
    const p = phaseWeights(gameTime().hour);
    morning.setAlpha(p.morning * 0.55 * k.morning);
    golden.setAlpha(p.golden * k.golden);
    night.setAlpha(p.night * k.night);
    const flicker = 0.94 + Math.sin(scene.time.now / 260) * 0.03 + Math.sin(scene.time.now / 97) * 0.03;
    for (const g of glows) g.setAlpha(Math.max(g.minAlpha, p.glow) * flicker);
  };
  // Lamps you place add their own glow.
  update.addGlow = (x, y, r, min = 0) => { const g = Object.assign(scene.add.image(x, y, glowKey).setDisplaySize(r * 2, r * 2).setBlendMode(Phaser.BlendModes.ADD).setDepth(depth + 3), { minAlpha: min }); glows.push(g); return g; };
  update.removeGlow = (g) => { const i = glows.indexOf(g); if (i >= 0) glows.splice(i, 1); g.destroy(); };
  return update;
}
