// Words that die with the plant. They are the leafy letters of the green side as long as it lives. Then every point of them has its own moment, worked out once: it turns,
// and the flesh between the veins of a letter goes, until lace is left with its edge round it. A word with roots puts out threads in the end.
import { dice, mix, noise, step } from './chance.js';

const PAD = 0.75, LAST = 40;
const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));

export class Letters {
  #span; #canvas = document.createElement('canvas'); #pen = this.#canvas.getContext('2d', { willReadFrequently: true }); #points = null; #shown = ''; #roots = []; #fine = 1; #em = 16;
  constructor(span) { this.#span = span; this.#canvas.ariaHidden = 'true'; }

  /** Writes the word anew, after its size, weight or text has changed. The span under it keeps the room and is what is read out. */
  write() {
    const span = this.#span, look = getComputedStyle(span), wide = span.offsetWidth, high = span.offsetHeight, em = this.#em = parseFloat(look.fontSize), text = span.textContent;
    if (!wide) return;
    const fine = this.#fine = Math.min(Math.max(devicePixelRatio, 1), 2), pad = em * PAD, c = this.#canvas, pen = this.#pen;
    c.width = Math.ceil((wide + 2 * pad) * fine); c.height = Math.ceil((high + 2 * pad) * fine);
    c.style.cssText = `left:${-pad}px;top:${-pad}px;width:${c.width / fine}px;height:${c.height / fine}px`;
    if (!c.isConnected) { span.append(c); span.classList.add('lettered'); }
    pen.setTransform(fine, 0, 0, fine, 0, 0);
    pen.font = `${look.fontWeight} ${em}px ${look.fontFamily}`; pen.textBaseline = 'alphabetic'; pen.lineJoin = 'round'; pen.lineWidth = em * (look.fontWeight > 500 ? 0.05 : 0.012);
    const m = pen.measureText(text), base = pad + (high + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
    pen.clearRect(0, 0, c.width, c.height);
    pen.fillText(text, pad, base); pen.strokeText(text, pad, base);
    this.#know(pen.getImageData(0, 0, c.width, c.height), c.width, c.height, pad, wide, base);
    this.#shown = '';
  }

  /** What each point of the word will go through. */
  #know(picture, w, h, pad, wide, base) {
    const { data } = picture, fine = this.#fine, em = this.#em, cell = Math.max(em * 0.13, 3.4), rim = Math.max(1.1, em * 0.026) * fine, small = em < 34, at = [], solid = [], seen = [], taken = [], lasts = [], up = [];
    const in_ = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : data[(y * w + x) * 4 + 3]);
    this.#roots = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const a = in_(x, y);
      if (!a) continue;
      const X = x / fine - pad, Y = y / fine;
      let edge = 9;
      for (let r = 1; r <= Math.ceil(rim) && edge > 8; r++) if (Math.min(in_(x - r, y), in_(x + r, y), in_(x, y - r), in_(x, y + r)) < 128) edge = r;
      // The middle of a cell goes first, and the walls between cells are the veins.
      let one = 9, two = 9, own = 0;
      const cx = X / cell, cy = Y / cell, i = Math.floor(cx), j = Math.floor(cy);
      for (let v = j - 1; v <= j + 1; v++) for (let u = i - 1; u <= i + 1; u++) {
        const d = Math.hypot(u + 0.15 + 0.7 * dice(u, v) - cx, v + 0.15 + 0.7 * dice(u + 40, v) - cy);
        if (d < one) { two = one; one = d; own = dice(u + 80, v); } else if (d < two) two = d;
      }
      at.push(y * w + x); solid.push(a / 255); up.push((base - Y) / em);
      const comes = 0.03 + 0.34 * (0.45 * (1 - X / wide) + 0.55 * noise(X / em * 1.6, Y / em * 1.6, 3));
      taken.push(comes);
      // Small letters are only nibbled at, or nobody could read them. In large ones a cell in five keeps its flesh.
      lasts.push(edge <= rim || own > (small ? 0.22 : 0.8) ? 9 : comes + 0.10 + 0.30 * own + 0.55 * Math.max(1 - (two - one) * 2.1, 0));
      if (Math.abs(Y - base) < 1 / fine && in_(x, y + Math.ceil(fine)) < 60 && a > 180) seen.push(X + pad);
    }
    this.#points = { w, h, at, solid, taken, lasts, up };
    if (this.#span.dataset.letters !== 'roots') return;
    for (let x = 0, n = 0; n < seen.length; n += Math.max(Math.round(em * 0.07 * fine), 2)) {
      if (dice(n, 5) < 0.35) continue;
      let y = base + em * 0.02, turn = 0; x = seen[n];
      const long = em * (0.12 + 0.5 * dice(n, 7) ** 2), path = [[x, y]];
      for (let s = 0; s < 14; s++) { turn = turn * 0.7 + (dice(n, s + 20) - 0.5) * 0.9; x += Math.sin(turn) * long / 14; y += Math.cos(turn) * long / 14; path.push([x, y]); }
      this.#roots.push({ path, from: 0.52 + 0.3 * dice(n, 9) });
    }
  }

  /** The word at a moment of the death, 0 to 1, by night or by day. */
  show(rot, night) {
    const it = this.#points, moment = Math.round(rot * 128) / 128, key = `${moment} ${night}`;
    if (!it || key === this.#shown) return;
    this.#shown = key;
    const high = night ? hex('#f1f9c8') : hex('#1c5a34'), low = night ? hex('#a3d67c') : hex('#0d3520'), first = night ? hex('#d8ab54') : hex('#7d5312'), last = night ? hex('#d6cdb4') : hex('#3b3540');
    const picture = this.#pen.createImageData(it.w, it.h), { data } = picture;
    for (let n = 0; n < it.at.length; n++) {
      const age = moment - it.taken[n], gone = step(0, 0.03, moment - it.lasts[n]);
      if (gone >= 1) continue;
      const one = step(0, 0.10, age), two = step(0.10, 0.34, age), p = it.at[n] * 4, t = Math.min(Math.max(it.up[n] * 1.3, 0), 1);
      for (let k = 0; k < 3; k++) data[p + k] = mix(mix(mix(low[k], high[k], t), first[k], one), last[k], two);
      data[p + 3] = 255 * it.solid[n] * (1 - gone);
    }
    this.#pen.putImageData(picture, 0, 0);
    this.#pen.strokeStyle = night ? '#a9c9b8' : '#4f6b62'; this.#pen.lineCap = 'round';
    for (const { path, from } of this.#roots) {
      const far = Math.min(Math.max((moment - from) / 0.18, 0), 1) * (path.length - 1);
      for (let i = 0; i < far; i++) {
        const [x, y] = path[i], [u, v] = path[i + 1], part = Math.min(far - i, 1);
        this.#pen.lineWidth = 1.3 - i / LAST * 2; this.#pen.beginPath(); this.#pen.moveTo(x, y); this.#pen.lineTo(mix(x, u, part), mix(y, v, part)); this.#pen.stroke();
      }
    }
  }
}
