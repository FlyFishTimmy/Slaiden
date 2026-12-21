// Tiny drawing helpers shared by the daily games (canvas 2D, pixel style).

export const C = {
  ink: '#4a3a4f', cream: '#fff6ea', paper: '#fbead0', pink: '#ff8fab', pinkDk: '#e0457b', blue: '#8fb8ff', blueDk: '#4f74c9',
  grass: '#88c96b', grassDk: '#5f9f50', wood: '#b8743c', woodDk: '#8a5432', stone: '#c4beb2', stoneDk: '#8f897f',
  water: '#5aa9e6', waterDk: '#3f8de0', gold: '#ffd27f', mint: '#b8e3d0', lilac: '#b9a8e6', red: '#ff6f7f',
};

export const rect = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
export function circle(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
export function text(g, s, x, y, c = C.ink, size = 8, align = 'center') {
  g.fillStyle = c; g.font = `${size}px "Pixelify Sans", sans-serif`; g.textAlign = align; g.textBaseline = 'middle';
  g.fillText(s, Math.round(x), Math.round(y));
}
/** A little round player token with a face. */
export function token(g, x, y, color, dark, r = 5) {
  circle(g, x, y + 1, r + 1, 'rgba(58,42,92,.25)');
  circle(g, x, y, r + 1, dark);
  circle(g, x, y, r, color);
  rect(g, x - 2, y - 1, 1, 1, C.ink); rect(g, x + 1, y - 1, 1, 1, C.ink);
  rect(g, x - 1, y + 1, 2, 1, C.pinkDk);
}
export const hearts = (n, max = 3) => '♥'.repeat(Math.max(0, n)) + '♡'.repeat(Math.max(0, max - n));
export const mmss = (s) => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
