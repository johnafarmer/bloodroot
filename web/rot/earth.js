// The ground cut open. The line of a life goes down into it, so it is a place and not a bar: crumbs at its edge, stones, and roots of whatever stood here before.
// Each medium has its own earth. It is drawn once for a size, a medium and a light.
import { dice, mix, noise, step } from './chance.js';

const NIGHT = { living: [[47, 42, 46], [17, 16, 22]], storybook: [[66, 63, 74], [30, 30, 39]], pixel: [[52, 45, 60], [22, 20, 31]] };
const DAY = { living: [[104, 92, 88], [52, 46, 50]], storybook: [[122, 116, 122], [76, 71, 82]], pixel: [[112, 102, 118], [62, 55, 72]] };

/** `edge` is how far under the upper side of the canvas the ground begins, in points of the page. */
export function earth(canvas, medium, day, edge) {
  const wide = canvas.clientWidth, high = canvas.clientHeight, square = medium === 'pixel' ? Math.max(Math.round(innerHeight / 336), 2) : 1, fine = medium === 'pixel' ? 1 / square : Math.min(devicePixelRatio, 1.5), w = Math.ceil(wide * fine), h = Math.ceil(high * fine);
  canvas.width = w; canvas.height = h; canvas.style.imageRendering = medium === 'pixel' ? 'pixelated' : 'auto';
  const pen = canvas.getContext('2d'), picture = pen.createImageData(w, h), { data } = picture, [top, deep] = (day ? DAY : NIGHT)[medium], drawn = medium === 'storybook', squares = medium === 'pixel';
  const stones = Array.from({ length: Math.ceil(wide / 58) }, (_, i) => { const r = 3 + 11 * dice(i, 1) ** 3; return { x: (i + dice(i, 2)) * 58, y: edge + 16 + r + (high - edge - 30) * dice(i, 3), r, flat: 0.55 + 0.3 * dice(i, 4), lean: dice(i, 5) - 0.5 }; });
  const crest = new Float32Array(w);
  for (let x = 0; x < w; x++) { const X = x / fine; crest[x] = edge + 13 * (noise(X / 130, 2, 2) - 0.5) + 11 * (noise(X / 23, 7, 3) - 0.5) + 4 * (noise(X / 4, 9, 2) - 0.5); }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = x / fine, Y = y / fine, under = Y - crest[x], p = (y * w + x) * 4;
    if (under < -14) continue;
    // Loose crumbs lie on the edge, and a little dark lies over it on what stands behind.
    if (under < 0) { data[p] = data[p + 1] = 8; data[p + 2] = 12; data[p + 3] = squares ? 0 : (drawn ? 26 : 90) * (1 + under / 14) ** 2; continue; }
    const t = step(0, high - edge, under), rough = noise(X / 9, Y / 7, 3) - 0.5, broad = noise(X / 90, Y / 40, 2) - 0.5;
    let light = 1 + (drawn ? 0.10 : 0.55) * rough + 0.35 * broad;
    if (drawn) light *= 1 - 0.32 * Math.exp(-under / 2.2) + 0.05 * (dice(x, y) - 0.5);
    else light += 0.45 * Math.exp(-under / 3.5);
    for (const s of stones) {
      const a = X - s.x, b = Y - s.y;
      if (Math.abs(a) > s.r * 1.3 || Math.abs(b) > s.r) continue;
      const r = Math.hypot(a, (b - a * s.lean * 0.4) / s.flat) / s.r + 0.25 * (noise(X / 5 + s.x, Y / 5, 2) - 0.5);
      if (r < 1) light = drawn ? (r > 0.86 ? 0.72 : 1.22) : 1.30 - 0.55 * (b / s.r) * 0.8 - 0.35 * r; else if (r < 1.2) light *= 0.85;
    }
    if (squares) light = Math.round((light - 1) * 4 + (((x + y) & 1) - 0.5) * 0.5) / 4 * 0.8 + 1;
    const dark = squares ? Math.round(t * 5 + (((x + y) & 1) - 0.5) * 0.4) / 5 : t;
    for (let k = 0; k < 3; k++) data[p + k] = mix(top[k], deep[k], dark) * light;
    data[p + 3] = squares ? 255 : 255 * step(0, 1.2, under);
  }
  pen.putImageData(picture, 0, 0);
  straw(pen, crest, { wide, fine, square, day, squares, drawn });
}

/** Dead grass stands along the edge, so the cut is not a rim. */
function straw(pen, crest, { wide, fine, square, day, squares, drawn }) {
  const colors = day ? ['#6d665f', '#8b8274', '#5a5356'] : ['#34333a', '#4d4a4a', '#25252d'];
  pen.lineCap = squares ? 'butt' : 'round';
  for (let i = 0; i < wide / 5; i++) {
    const x = (i + dice(i, 21)) * 5;
    if (noise(x / 60, 40, 2) < 0.46) continue;
    const base = crest[Math.min(Math.floor(x * fine), crest.length - 1)] + 2, high = 4 + 15 * dice(i, 22) ** 2, lean = (dice(i, 23) - 0.42) * high * 1.6;
    if (squares) {
      pen.fillStyle = colors[i % 3];
      for (let k = 0; k * square < high; k++) pen.fillRect(Math.floor((x + lean * (k * square / high) ** 2) / square), Math.floor(base / square) - k, 1, 1);
      continue;
    }
    pen.strokeStyle = colors[i % 3]; pen.lineWidth = (drawn ? 0.9 : 1.3) * fine; pen.beginPath(); pen.moveTo(x * fine, base * fine); pen.quadraticCurveTo((x + lean * 0.2) * fine, (base - high * 0.8) * fine, (x + lean) * fine, (base - high) * fine); pen.stroke();
  }
}
