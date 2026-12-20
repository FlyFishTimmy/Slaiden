// Pixel art lives here as text: one character per pixel, looked up in a palette.
// '.' is transparent. Shared letters: o outline, e eyes, w white, c cheeks,
// k skin, m mouth, h hair, t outfit, p pants, b body, s shade.

export const ART = {
  player: [
    '...oooooo...',
    '..ohhhhhho..',
    '.ohhhhhhhho.',
    '.ohhhhhhhho.',
    '.ohkkkkkkho.',
    '.okekkkkeko.',
    '.ockkkkkkco.',
    '..okkmmkko..',
    '..oooooooo..',
    '.otttttttto.',
    'okttttttttko',
    '.otttttttto.',
    '..oppooppo..',
    '..oo....oo..',
  ],
  blob: [
    '............',
    '....oooo....',
    '..oobbbboo..',
    '.obbbbbbbbo.',
    '.obbbbbbbbo.',
    'obbebbbbebbo',
    'obbebbbbebbo',
    'obcbbeebbcbo',
    'obbbbbbbbbbo',
    'obsbbbbbbsbo',
    '.osssssssso.',
    '..oooooooo..',
  ],
  cat: [
    '.o........o.',
    'oco......oco',
    'obboooooobbo',
    'obbbbbbbbbbo',
    'obbebbbbebbo',
    'obbebbbbebbo',
    'ocbbbeebbbco',
    '.obbbbbbbbo.',
    '.obwwwwwwbo.',
    '.obwwwwwwbo.',
    '.obbbbbbbbo.',
    '..ooo..ooo..',
  ],
  bunny: [
    '...oo..oo...',
    '..oco..oco..',
    '..oco..oco..',
    '..oco..oco..',
    '.oobbbbbboo.',
    'obbbbbbbbbbo',
    'obbebbbbebbo',
    'ocbbbeebbbco',
    'obbbbbbbbbbo',
    '.obbwwwwbbo.',
    '.obbbbbbbbo.',
    '..oooooooo..',
  ],
  fox: [
    'o..........o',
    'oo........oo',
    'obo......obo',
    'obboooooobbo',
    'obbbbbbbbbbo',
    'obebbbbbbebo',
    'obwwbbbbwwbo',
    '.owwwweewwo.',
    '..owwwwwwo..',
    '..obbbbbbo..',
    '..obboobbo..',
    '..oo....oo..',
  ],
  dragon: [
    '..o......o..',
    '.oso....oso.',
    '.obboooobbo.',
    'obbbbbbbbbbo',
    'obebbbbbbebo',
    'obebbbbbbebo',
    'obbbbeebbbbo',
    'oobbbbbbbboo',
    'osobwwwwboso',
    '.oobwwwwboo.',
    '..obbbbbbo..',
    '..oo....oo..',
  ],
};

// Second walking frame: feet step inward.
const PLAYER_STEP = [...ART.player.slice(0, -1), '...oo..oo...'];

export const BASE = {
  o: '#4a3a4f', e: '#3b2d40', w: '#fffaf3', c: '#ff9fb2',
  k: '#ffe0c7', m: '#d9607e', p: '#4a3a4f',
};

export const HAIR = ['#7a5240', '#ff9fb2', '#2e2433', '#f2c46d', '#b9a8e6', '#e57f48'];
export const SHIRT = ['#8fb8ff', '#ffd27f', '#b8e3d0', '#ff8fab', '#b9a8e6', '#fffaf3'];

export const PETS = {
  mochi: { art: 'blob', b: '#c9f0e0', s: '#9fd9c2' },
  pip: { art: 'cat', b: '#ffd6a5', s: '#f2b77e' },
  bun: { art: 'bunny', b: '#f2e9ff', s: '#cdbdf2' },
  ember: { art: 'fox', b: '#ff9f68', s: '#e57f48' },
};

const FISH_ART = [
  '..oooo....',
  '.obbbbo.oo',
  'obebbbbobo',
  'obbbsssobo',
  '.osssso.oo',
  '..oooo....',
];

const TOKEN_ART = [
  '...oo...',
  '..obbo..',
  '.obllbo.',
  'obllbbbo',
  'obbbbbbo',
  '.obbbbo.',
  '..obbo..',
  '...oo...',
];

/** Phaser texture of a fish (faces left). */
export function fishTexture(scene, id, fish) {
  return ensure(scene, `fish_${id}`, FISH_ART, { o: BASE.o, e: BASE.e, b: fish.b, s: fish.s });
}

/** Canvas of a fish (or the token) for HTML panels, `scale` px per pixel. */
export function fishCanvas(fish, scale = 4) {
  if (!fish) return drawToCanvas(TOKEN_ART, { o: BASE.o, b: '#b9a8e6', l: '#e6dcff' }, scale);
  return drawToCanvas(FISH_ART, { o: BASE.o, e: BASE.e, b: fish.b, s: fish.s }, scale);
}

const HEART_BUBBLE = [
  'ooooooooo',
  'owwwwwwwo',
  'owwhwhwwo',
  'owwhhhwwo',
  'owwwhwwwo',
  'owwwwwwwo',
  'ooooooooo',
  '...oo....',
  '....o....',
];

export function heartBubbleTexture(scene) {
  return ensure(scene, 'heart_bubble', HEART_BUBBLE, { o: BASE.o, w: '#fff6ea', h: '#ff7f9f' });
}

/** Turns a flat array of hex colours (null = clear) into a canvas, 1 px per entry. */
export function gridToCanvas(pixels, w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    const c = pixels[i];
    if (!c) continue;
    const n = parseInt(c.slice(1, 7), 16);
    img.data[i * 4] = n >> 16;
    img.data[i * 4 + 1] = (n >> 8) & 255;
    img.data[i * 4 + 2] = n & 255;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

export function playerPalette(look) {
  return { ...BASE, h: look.hair, t: look.shirt };
}

export function drawToCanvas(rows, pal, scale = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = rows[0].length * scale;
  canvas.height = rows.length * scale;
  const ctx = canvas.getContext('2d');
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const color = pal[row[x]];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  });
  return canvas;
}

function ensure(scene, key, rows, pal) {
  if (!scene.textures.exists(key)) scene.textures.addCanvas(key, drawToCanvas(rows, pal));
  return key;
}

/** Returns [standKey, stepKey] textures for a player look. */
export function playerTextures(scene, look) {
  const id = `player_${look.hair}_${look.shirt}`.replace(/#/g, '');
  const pal = playerPalette(look);
  return [ensure(scene, id, ART.player, pal), ensure(scene, id + '_step', PLAYER_STEP, pal)];
}

export function petTexture(scene, petId) {
  const pet = PETS[petId];
  return ensure(scene, `pet_${petId}`, ART[pet.art], { ...BASE, b: pet.b, s: pet.s });
}
