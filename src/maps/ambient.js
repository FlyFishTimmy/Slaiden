// Little things that move outdoors so the world feels alive: butterflies by
// day, fireflies at night, sparkles on water, slow cloud shadows, a bird now
// and then, and petals or leaves drifting down from trees.

import { gameTime, phaseWeights } from '../core/lighting.js';

function tex(scene, key, rows, pal) {
  if (scene.textures.exists(key)) return key;
  const c = document.createElement('canvas');
  c.width = rows[0].length; c.height = rows.length;
  const ctx = c.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) { ctx.fillStyle = pal[ch]; ctx.fillRect(x, y, 1, 1); } }));
  scene.textures.addCanvas(key, c);
  return key;
}

/**
 * opts.area: { x, y, w, h } where butterflies and fireflies roam.
 * opts.water: [{ x, y, rx, ry }] ellipses that sparkle.
 * opts.trees(): [{ x, y, kind }] trees to drop petals or leaves from.
 * opts.skyTop: y above which birds fly.
 * Returns update(time, dt).
 */
export function addAmbient(scene, opts) {
  const A = opts.area;
  const rand = (a, b) => a + Math.random() * (b - a);
  const BUTTERFLY = ['b.b', '.o.'];
  const colors = [['#ff9fb2', '#ffe0e6'], ['#ffd27f', '#fff3b0'], ['#b9a8e6', '#e6dcff'], ['#8fd0f0', '#e8f7ff']];
  const flies = colors.map(([c], i) => {
    const key = tex(scene, `bfly_${i}`, BUTTERFLY, { b: c, o: '#4a3a4f' });
    const img = scene.add.image(rand(A.x, A.x + A.w), rand(A.y, A.y + A.h), key).setDepth(9200);
    return { img, home: { x: img.x, y: img.y }, t: rand(0, 100), speed: rand(0.4, 0.8), r: rand(10, 26) };
  });
  const fireKey = tex(scene, 'firefly', ['.y.', 'yYy', '.y.'], { y: 'rgba(255,240,140,.55)', Y: '#fff6b0' });
  const fireflies = Array.from({ length: 14 }, () => ({ img: scene.add.image(rand(A.x, A.x + A.w), rand(A.y, A.y + A.h), fireKey).setDepth(9050).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0), t: rand(0, 100), vx: rand(-3, 3), vy: rand(-2, 2) }));
  const sparkKey = tex(scene, 'water_spark', ['.w.', 'wWw', '.w.'], { w: 'rgba(255,255,255,.6)', W: '#ffffff' });
  const leafKeys = {
    cherry: tex(scene, 'petal', ['pp', '.p'], { p: '#ffcfdc' }),
    amber: tex(scene, 'leaf_amber', ['aa', 'a.'], { a: '#eea040' }),
    green: tex(scene, 'leaf_green', ['g.', 'gg'], { g: '#7cc461' }),
  };
  const birdKey = tex(scene, 'bird', ['o...o', '.o.o.', '..o..'], { o: '#4a3a4f' });
  const birdKey2 = tex(scene, 'bird2', ['.....', 'ooooo', '..o..'], { o: '#4a3a4f' });
  // cloud shadows: soft dark blobs drifting across
  const cloudKey = (() => {
    const k = 'cloud_shadow';
    if (!scene.textures.exists(k)) {
      const c = document.createElement('canvas'); c.width = 64; c.height = 32;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(32, 16, 2, 32, 16, 30);
      g.addColorStop(0, 'rgba(58,42,92,.5)'); g.addColorStop(1, 'rgba(58,42,92,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 32);
      scene.textures.addCanvas(k, c);
    }
    return k;
  })();
  const W = scene.cameras.main.getBounds().width || A.x + A.w;
  const clouds = [0, 1].map((i) => scene.add.image(rand(0, W), rand(A.y, A.y + A.h), cloudKey).setDisplaySize(rand(70, 110), rand(30, 45)).setDepth(8990).setAlpha(0.12));
  let nextSpark = 0, nextLeaf = 0, nextBird = scene.time.now + rand(4000, 12000);

  return function update(time, dt) {
    const p = phaseWeights(gameTime().hour), day = 1 - p.night;
    // butterflies: flutter in loops around a home spot that slowly wanders
    for (const f of flies) {
      f.t += dt * f.speed;
      f.home.x = Phaser.Math.Clamp(f.home.x + Math.sin(f.t * 0.13) * 0.15, A.x, A.x + A.w);
      f.home.y = Phaser.Math.Clamp(f.home.y + Math.cos(f.t * 0.11) * 0.1, A.y, A.y + A.h);
      f.img.setPosition(f.home.x + Math.sin(f.t) * f.r, f.home.y + Math.sin(f.t * 1.7) * f.r * 0.4 - Math.abs(Math.sin(f.t * 3)) * 3);
      f.img.setScale(1, Math.abs(Math.sin(time / 90 + f.t)) > 0.4 ? 1 : 0.35); // flapping
      f.img.setFlipX(Math.cos(f.t) < 0);
      f.img.setAlpha(day);
    }
    // fireflies: drift and blink at night
    for (const ff of fireflies) {
      ff.t += dt;
      ff.img.x += (ff.vx + Math.sin(ff.t * 1.3) * 3) * dt;
      ff.img.y += (ff.vy + Math.cos(ff.t * 1.1) * 2) * dt;
      if (ff.img.x < A.x || ff.img.x > A.x + A.w) ff.vx *= -1;
      if (ff.img.y < A.y || ff.img.y > A.y + A.h) ff.vy *= -1;
      ff.img.setAlpha(p.night * (0.35 + 0.65 * Math.max(0, Math.sin(ff.t * 2.2))));
    }
    // clouds drift right and wrap around
    for (const c of clouds) { c.x += 3 * dt; if (c.x > W + 60) { c.x = -60; c.y = rand(A.y, A.y + A.h); } c.setAlpha(0.12 * day); }
    // water sparkles
    if (time > nextSpark && opts.water?.length) {
      nextSpark = time + rand(150, 400);
      const w = opts.water[Math.floor(Math.random() * opts.water.length)];
      const a = rand(0, Math.PI * 2), r = Math.sqrt(Math.random()) * 0.85;
      const s = scene.add.image(w.x + Math.cos(a) * w.rx * r, w.y + Math.sin(a) * w.ry * r, sparkKey).setDepth(-980).setAlpha(0).setScale(0.6);
      scene.tweens.add({ targets: s, alpha: 0.9, scale: 1, duration: 300, yoyo: true, onComplete: () => s.destroy() });
    }
    // petals and leaves from trees
    if (time > nextLeaf && opts.trees) {
      nextLeaf = time + rand(500, 1300);
      const trees = opts.trees();
      if (trees.length) {
        const t = trees[Math.floor(Math.random() * trees.length)];
        const key = leafKeys[t.kind] || leafKeys.green;
        const leaf = scene.add.image(t.x + rand(-12, 12), t.y - rand(18, 34), key).setDepth(t.y + 30);
        const fall = rand(16, 30);
        scene.tweens.add({ targets: leaf, y: leaf.y + fall, duration: fall * 160, ease: 'Sine.easeIn', onComplete: () => scene.tweens.add({ targets: leaf, alpha: 0, duration: 1200, onComplete: () => leaf.destroy() }) });
        scene.tweens.add({ targets: leaf, x: leaf.x + rand(4, 10), duration: 900, yoyo: true, repeat: 3, ease: 'Sine.easeInOut' });
      }
    }
    // a bird flies across now and then (daytime)
    if (time > nextBird) {
      nextBird = time + rand(9000, 20000);
      if (day > 0.5) {
        const y = rand(4, opts.skyTop ?? 30), dir = Math.random() < 0.5 ? 1 : -1;
        const b = scene.add.image(dir > 0 ? -10 : W + 10, y, birdKey).setDepth(9300).setFlipX(dir < 0);
        scene.tweens.add({ targets: b, x: dir > 0 ? W + 10 : -10, y: y + rand(-8, 8), duration: rand(7000, 10000), onComplete: () => b.destroy() });
        const flap = scene.time.addEvent({ delay: 180, loop: true, callback: () => { if (!b.active) return flap.remove(); b.setTexture(b.texture.key === birdKey ? birdKey2 : birdKey); } });
      }
    }
  };
}
