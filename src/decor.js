// Pixel art and placement for everything you can build: habitats and decor.
// Each piece has a fixed spot: `place` is the scene, (x, by) its bottom-centre,
// `solids` its collision boxes relative to that point. Scenes show the pieces
// you own (see WalkScene.setupDecor).

function paint(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const px = (x, y, col) => { x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= w || y >= h) return; if (!col) ctx.clearRect(x, y, 1, 1); else { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); } };
  const rect = (x, y, rw, rh, col) => { for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) px(x + i, y + j, col); };
  const inE = (x, y, cx, cy, rx, ry) => { const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry; return dx * dx + dy * dy <= 1; };
  const ell = (cx, cy, rx, ry, col) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (inE(x, y, cx, cy, rx, ry)) px(x, y, col); };
  draw({ px, rect, ell, inE });
  return c;
}

const INK = '#4a3a4f';

export const PIECES = {
  // ---------- habitats (valley pet yard, and one in the aquarium) ----------
  pond: {
    kind: 'habitat', place: 'valley', x: 252, by: 186, w: 26, h: 12, solids: [{ dx: -12, dy: -8, w: 24, h: 6 }],
    draw: ({ px, rect, ell }) => {
      ell(13, 7, 12.5, 4.8, '#8f897f'); ell(13, 6.6, 11.2, 4, '#b5afa3');
      ell(13, 7, 10.5, 3.6, '#3f8de0'); ell(13, 6.6, 9.5, 2.8, '#5aa9e6'); ell(12, 6, 6, 1.6, '#7cc8ec');
      px(9, 6, '#e8f7ff'); px(10, 6, '#e8f7ff'); px(17, 7, '#e8f7ff');
      ell(7, 7.5, 2.2, 1.1, '#57a254'); px(7, 6, '#ff9fb2'); px(6, 6, '#ffd6df');
      for (const [x, h] of [[23, 6], [24, 8], [25, 5]]) { rect(x, 9 - h, 1, h, '#57a254'); px(x, 9 - h, '#8a5432'); }
    },
  },
  spring: {
    kind: 'habitat', place: 'valley', x: 298, by: 187, w: 24, h: 15, solids: [{ dx: -11, dy: -8, w: 22, h: 6 }],
    draw: ({ px, ell }) => {
      ell(12, 10, 11.5, 4.6, '#6b5a5a'); ell(12, 9.6, 10.5, 3.9, '#9c948a');
      ell(12, 10, 9, 3.2, '#5fb7c9'); ell(12, 9.6, 7.5, 2.4, '#9fe3ea'); ell(11, 9.2, 4, 1, '#d8f7f7');
      for (const [x, y] of [[3, 8], [20, 9], [6, 12], [18, 12]]) px(x, y, '#c4beb2');
      for (const [cx, cy, r] of [[8, 4, 2.2], [13, 2.4, 2.6], [17, 4.6, 1.8]]) ell(cx, cy, r, r * 0.8, 'rgba(255,255,255,.75)');
      px(22, 7, '#ff8a5c'); px(22, 6, '#ffb38a');
    },
  },
  ice: {
    kind: 'habitat', place: 'valley', x: 305, by: 151, w: 15, h: 14, solids: [{ dx: -7, dy: -6, w: 14, h: 5 }],
    draw: ({ px, rect, ell, inE }) => {
      rect(0, 11, 15, 3, '#ffffff'); rect(0, 13, 15, 1, '#dbeef8');
      ell(7.5, 11, 6.5, 8, '#e8f6ff');
      for (let y = 0; y < 14; y++) for (let x = 0; x < 15; x++) if (inE(x, y, 7.5, 11, 6.5, 8) && (y % 3 === 0 || (x + (Math.floor(y / 3) % 2) * 2) % 4 === 0)) px(x, y, '#bfe0f2');
      ell(7.5, 11.5, 2.4, 3, '#3d4a6b'); rect(5, 12, 6, 2, '#3d4a6b');
      px(2, 10, '#9fd8ff'); px(13, 9, '#9fd8ff'); px(12, 10, '#ffffff');
    },
  },
  cloud: {
    kind: 'habitat', place: 'valley', x: 248, by: 152, w: 20, h: 18, solids: [{ dx: -2, dy: -3, w: 4, h: 3 }],
    draw: ({ px, rect, ell }) => {
      rect(9, 8, 2, 10, '#b8743c'); rect(10, 8, 1, 10, '#8a5432');
      ell(10, 7, 8.5, 3.4, '#dfe9f5'); ell(5, 6, 3.8, 3, '#ffffff'); ell(15, 6, 3.8, 3, '#ffffff'); ell(10, 5, 5, 3.6, '#ffffff');
      ell(10, 3.2, 3.6, 1.4, '#a8744a'); ell(10, 2.8, 2.6, 0.9, '#c99a5b');
      px(10, 1, '#fff6ea'); px(9, 1, '#fff6ea'); px(10, 0, '#fff6ea');
      px(3, 2, '#ffd27f'); px(17, 1, '#ffd27f'); px(16, 3, '#fff3b0');
    },
  },
  stars: {
    kind: 'habitat', place: 'valley', x: 272, by: 150, w: 18, h: 10, solids: [{ dx: -8, dy: -4, w: 16, h: 4 }],
    draw: ({ px, ell }) => {
      ell(9, 6.5, 8.5, 3.2, '#5c3a27'); ell(9, 6.2, 7.5, 2.5, '#734a31');
      const star = (x, y, c) => { px(x, y, c); px(x - 1, y, c); px(x + 1, y, c); px(x, y - 1, c); px(x, y + 1, c); };
      star(4, 5, '#ffd27f'); star(9, 3, '#fff3b0'); star(14, 5, '#b9a8e6'); star(7, 7, '#ff9fb2'); star(12, 7, '#ffd27f');
      for (const [x, y] of [[4, 7], [9, 5], [14, 7]]) px(x, y + 1, '#57a254');
      px(1, 1, '#fff3b0'); px(16, 0, '#fff3b0');
    },
  },
  grotto: {
    kind: 'habitat', place: 'pethouse', x: 46, by: 61, w: 24, h: 14, depthOverride: 66.3,
    draw: ({ px, ell }) => {
      ell(12, 10, 11.5, 5, '#6f6a62'); ell(12, 9, 10, 4.5, '#8f897f'); ell(10, 7, 6, 3, '#a39b90');
      ell(12, 11, 4.2, 3.2, '#2e3566'); ell(12, 11.4, 3, 2.2, '#3d4a8a');
      for (const [x, y, c] of [[4, 4, '#ff8fb0'], [5, 3, '#ff8fb0'], [6, 4, '#ff8fb0'], [18, 3, '#b9a8e6'], [19, 2, '#b9a8e6'], [20, 3, '#b9a8e6']]) px(x, y, c);
      px(11, 5, '#ffd27f'); px(13, 4, '#fff3b0');
    },
  },

  // ---------- decor ----------
  picnic: {
    kind: 'decor', place: 'valley', x: 190, by: 146, w: 22, h: 11, solids: [{ dx: -9, dy: -6, w: 18, h: 5 }],
    draw: ({ px, rect }) => {
      for (let y = 3; y < 11; y++) for (let x = 0; x < 20; x++) { const sx = x + Math.floor((10 - y) / 2); px(sx, y, (Math.floor(x / 3) + Math.floor(y / 3)) % 2 ? '#ff8fab' : '#fff6ea'); }
      rect(14, 1, 6, 5, '#b8743c'); rect(14, 1, 6, 1, '#d29d66'); rect(15, 0, 4, 1, '#8a5432'); px(15, 3, '#ff5a6e'); px(18, 3, '#7cc461');
      rect(4, 6, 4, 2, '#ffe9b0'); px(5, 6, '#7cc461'); rect(9, 7, 2, 2, '#fff6ea'); px(11, 7, '#fff6ea');
    },
  },
  arch: {
    kind: 'decor', place: 'valley', x: 148, by: 104, w: 24, h: 24, solids: [{ dx: -12, dy: -3, w: 4, h: 3 }, { dx: 8, dy: -3, w: 4, h: 3 }],
    draw: ({ px, rect, inE }) => {
      for (let y = 0; y < 14; y++) for (let x = 0; x < 24; x++) if (inE(x, y, 12, 12, 12, 11.5) && !inE(x, y, 12, 12.5, 9, 9.5)) px(x, y, (x * 7 + y * 3) % 5 === 0 ? '#3f7f47' : '#57a254');
      rect(0, 12, 3, 12, '#fff6ea'); rect(21, 12, 3, 12, '#fff6ea'); rect(2, 12, 1, 12, '#e3cfc6'); rect(23, 12, 1, 12, '#e3cfc6');
      for (let y = 13; y < 23; y += 3) { px(1, y, '#57a254'); px(22, y + 1, '#57a254'); }
      for (const [x, y, c] of [[2, 6, '#ff9fb2'], [5, 2, '#ffd27f'], [9, 1, '#ff9fb2'], [14, 1, '#b9a8e6'], [18, 2, '#ff9fb2'], [21, 6, '#ffd27f'], [1, 10, '#b9a8e6'], [22, 10, '#ff9fb2'], [12, 0, '#fff6ea']]) { px(x, y, c); px(x + 1, y, c); }
    },
  },
  tent: {
    kind: 'decor', place: 'pethouse', x: 318, by: 100, w: 22, h: 18, solids: [{ dx: -10, dy: -5, w: 20, h: 5 }],
    draw: ({ px, rect }) => {
      for (let y = 3; y < 17; y++) {
        const half = Math.round((y - 2) * 0.78);
        for (let x = 11 - half; x <= 10 + half; x++) {
          const edge = x === 11 - half || x === 10 + half;
          px(x, y, edge ? '#c0607e' : Math.floor((x - 11 + 40) / 3) % 2 ? '#ff9fb2' : '#fff6ea');
        }
      }
      for (let y = 8; y < 17; y++) { const half = Math.round((y - 7) * 0.45); for (let x = 11 - half; x <= 10 + half; x++) px(x, y, '#4a3a4f'); }
      rect(9, 14, 4, 3, '#b9a8e6'); rect(9, 14, 4, 1, '#e6dcff');
      rect(10, 0, 1, 4, '#8a5432'); rect(11, 0, 3, 2, '#ffd27f');
      rect(0, 17, 22, 1, '#c0607e');
    },
  },
  fountain: {
    kind: 'decor', place: 'pethouse', x: 146, by: 102, w: 20, h: 20, solids: [{ dx: -9, dy: -6, w: 18, h: 6 }],
    draw: ({ px, rect, ell }) => {
      ell(10, 15, 9.5, 4, '#8f897f'); ell(10, 14.5, 8.6, 3.4, '#b5afa3'); ell(10, 14.5, 7.2, 2.6, '#5aa9e6'); ell(9, 14, 4, 1.2, '#9fd8ff');
      rect(9, 6, 2, 9, '#d6d0c4'); rect(10, 6, 1, 9, '#b5afa3');
      ell(10, 6, 4.5, 1.6, '#8f897f'); ell(10, 5.6, 3.6, 1, '#9fd8ff');
      for (const [x, y] of [[10, 1], [10, 2], [9, 3], [11, 3], [6, 7], [14, 7], [5, 9], [15, 9], [5, 11], [15, 11]]) px(x, y, '#cfeefe');
      px(7, 13, '#ffffff'); px(13, 15, '#ffffff'); px(3, 2, '#fff3b0'); px(17, 4, '#fff3b0');
    },
  },
  records: {
    kind: 'decor', place: 'cottage', x: 60, by: 100, w: 14, h: 16, solids: [{ dx: -6, dy: -4, w: 12, h: 4 }],
    draw: ({ px, rect, ell }) => {
      rect(1, 8, 12, 3, '#8a5432'); rect(1, 8, 12, 1, '#b8743c'); rect(2, 11, 1, 5, '#6b4430'); rect(11, 11, 1, 5, '#6b4430');
      rect(2, 5, 10, 3, '#c0607e'); rect(2, 5, 10, 1, '#ff9fb2');
      ell(6, 5, 3.2, 1.2, '#2e2433'); px(6, 5, '#ff9fb2');
      rect(10, 2, 1, 3, '#c98a1a'); ell(11.5, 1.6, 2.4, 1.6, '#ffd27f'); px(12, 1, '#fff3b0');
      px(1, 1, INK); px(1, 0, INK); px(2, 0, INK); px(4, 2, INK); px(4, 1, INK);
    },
  },
  starlamp: {
    kind: 'decor', place: 'cottage', x: 118, by: 101, w: 12, h: 20, solids: [{ dx: -3, dy: -3, w: 6, h: 3 }], glow: [0, -15, 26],
    draw: ({ px, rect, ell }) => {
      ell(6, 18.5, 4, 1.3, '#5c4d61'); rect(5, 8, 2, 11, '#5c4d61');
      ell(6, 5, 5, 5, '#3d3566'); ell(5, 4, 3, 3, '#4b4290');
      for (const [x, y] of [[3, 3], [7, 2], [8, 6], [4, 7], [6, 5], [2, 5]]) px(x, y, '#fff3b0');
      px(6, 0, '#ffd27f');
    },
  },
};

/** Is this piece owned (built or bought)? */
export const ownsPiece = (store, id) => !!store.get(PIECES[id].kind === 'habitat' ? 'habitats' : 'decor', id);

/** Canvas of a piece for menus, `scale` px per pixel. */
export function pieceCanvas(id, scale = 3) {
  const p = PIECES[id], src = paint(p.w, p.h, p.draw);
  const c = document.createElement('canvas');
  c.width = p.w * scale; c.height = p.h * scale;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src, 0, 0, c.width, c.height);
  return c;
}

export function pieceTexture(scene, id) {
  const key = `piece_${id}`;
  if (!scene.textures.exists(key)) { const p = PIECES[id]; scene.textures.addCanvas(key, paint(p.w, p.h, p.draw)); }
  return key;
}

/** A piece's art at 1× (one canvas pixel per game pixel). */
export function pieceRaw(id) { const p = PIECES[id]; return paint(p.w, p.h, p.draw); }
