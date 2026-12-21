// Shared "compose" step for the scene builders (world.js, cottage.js,
// interior.js). Builders queue objects with add(); each becomes its own sprite
// so it can be y-sorted with the players. Objects tagged as an `item` are
// furniture or decoration you can buy and place yourself: in a bare build they
// are left out of the scene and returned as item art instead (pixels, shadow
// and collision box relative to the item's anchor).

/**
 * objs: [{ y, sh, draw, solid, item: { key, x, by, flat } }]
 * getG/setG read and replace the builder's pixel grid; shade darkens a colour.
 */
export function composeObjects({ W, H, S, objs, getG, setG, shade, bare = true }) {
  const isItem = (o) => bare && o.item;
  const items = {};

  // Item shadows, each on its own.
  const savedS = S.slice();
  for (const o of objs) {
    if (!isItem(o)) continue;
    S.fill(0);
    if (o.sh) o.sh();
    const shadow = [];
    for (let i = 0; i < W * H; i++) if (S[i]) shadow.push([(i % W) - o.item.x, ((i / W) | 0) - o.item.by]);
    const it = (items[o.item.key] ||= { shadow: [] });
    if (shadow.length > it.shadow.length) it.shadow = shadow;
  }
  S.set(savedS);

  // Shadows of everything that stays land on the ground.
  for (const o of objs) if (o.sh && !isItem(o)) o.sh();
  const ground = getG();
  for (let i = 0; i < W * H; i++) if (S[i]) ground[i] = shade(ground[i]);

  const sprites = [];
  objs.slice().sort((a, b) => a.y - b.y).forEach((o) => {
    setG(new Array(W * H).fill(null));
    o.draw();
    const G = getG();
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let i = 0; i < W * H; i++) {
      if (!G[i]) continue;
      const x = i % W, y = (i / W) | 0;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    if (x1 < 0) return;
    const w = x1 - x0 + 1, h = y1 - y0 + 1, pixels = new Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) pixels[y * w + x] = G[(y0 + y) * W + x0 + x];
    if (isItem(o)) {
      // Several copies of an item may exist; keep the fullest (one at the map
      // edge can be cut off).
      const it = o.item, s = o.solid, filled = pixels.filter(Boolean).length;
      if (items[it.key].filled >= filled) return;
      Object.assign(items[it.key], {
        filled,
        key: it.key, w, h, pixels, flat: !!it.flat,
        ox: x0 - it.x, oy: y0 - it.by, // where the art sits relative to the anchor
        solid: s ? { dx: s.x - it.x, dy: s.y - it.by, w: s.w, h: s.h } : null,
      });
    } else sprites.push({ x: x0, y: y0, w, h, depth: o.y, pixels });
  });
  setG(ground);
  return { ground, sprites, items };
}
