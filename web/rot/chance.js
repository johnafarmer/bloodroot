// Chance that is the same every time, and what is made of it.
export const mix = (a, b, t) => a + (b - a) * t;
export const step = (from, to, x) => { const t = Math.min(Math.max((x - from) / (to - from), 0), 1); return t * t * (3 - 2 * t); };
/** A number from 0 to 1 that belongs to a place. */
export function dice(x, y = 0) { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
export function soft(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = step(0, 1, x - i), v = step(0, 1, y - j);
  return mix(mix(dice(i, j), dice(i + 1, j), u), mix(dice(i, j + 1), dice(i + 1, j + 1), u), v);
}
export function noise(x, y, times = 4) { let s = 0, a = 0.5, all = 0; for (let i = 0; i < times; i++) { s += a * soft(x + i * 17, y + i * 31); all += a; a *= 0.5; x *= 2.1; y *= 2.1; } return s / all; }
