// The line of a life goes on. It comes in from the green side with its leaves out and gets as far as the flower. Then it goes into the ground, as deep as much dies at that
// moment, with what died hanging from it. Where something is born of it, it comes up again and is something else. The flower is the handle: it loses its petals on the
// way, they lie where they fell, and its heart goes on as a seed.
import { dice, mix, step } from './chance.js';

const S = 'http://www.w3.org/2000/svg', make = (name, set, into) => { const it = document.createElementNS(S, name); for (const k in set) it.setAttribute(k, set[k]); into.append(it); return it; };
const PETALS = 8, EDGE = 24, between = (v, a, b) => Math.min(Math.max(v, a), b);

/** Numbers for even steps of a death, spread out until they make one smooth curve from 0 to 1. */
function curve(all) {
  const far = 3, out = all.map((_, i) => { let s = 0, w = 0; for (let k = -far * 2; k <= far * 2; k++) { const g = Math.exp(-k * k / (2 * 1.7 * 1.7)); s += g * (all[i + k] ?? 0); w += g; } return s / w; }), most = Math.max(...out, 1e-6);
  return (t) => { const x = between(t, 0, 1) * out.length - 0.5, i = Math.floor(x), f = x - i; return mix(out[between(i, 0, out.length - 1)], out[between(i + 1, 0, out.length - 1)], f) / most; };
}

/** `moved` is told where the handle was drawn to: below 0 in the life, 0 at the flower and up to 1 in the death. */
export function lifeLine(box, svg, input, surface, spoken, moved) {
  let wide = 0, low = 60, flower = 0, now = 0, dies = () => 0, born = () => 0, risen = () => 0, toll = null, parts = [], petals = [], fallen = [], threads = [], awake, handle, heart;
  const place = (t) => (t < 0 ? mix(EDGE * 0.4, flower, t + 1) : mix(flower, wide - EDGE, t));
  const lie = (t) => {
    if (t <= 0) return surface - 7 + 3.5 * Math.sin(t * 9) * Math.min(-t * 5, 1);
    const up = risen(t);
    return surface - 7 + step(0, 0.085, t) * (17 + low * dies(t)) * (1 - up) - 17 * up + 2 * Math.sin(t * 40) * step(0, 0.1, t);
  };
  function grow(all) {
    toll = all;
    dies = curve(all.dies); born = curve(all.born);
    const sum = all.born.reduce((a, b) => a + b, 0) || 1, so = all.born.map(((s) => (b) => (s += b) / sum)(0));
    risen = (t) => { const x = between(t, 0, 1) * so.length, i = Math.floor(x); return step(0, 1, mix(so[i - 1] ?? 0, so[Math.min(i, so.length - 1)], x - i)); };
    lay();
  }
  function lay() {
    wide = box.clientWidth;
    if (!wide || !toll) return;
    low = box.clientHeight - surface - 46; flower = EDGE + between(wide * 0.15, 64, 190);
    svg.replaceChildren();
    const shade = make('linearGradient', { id: 'turns', gradientUnits: 'userSpaceOnUse', x1: 0, x2: wide }, make('defs', {}, svg));
    for (const [t, name] of [[-1, 'sap'], [0, 'sap'], [0.10, 'turn'], [0.35, 'dead'], [0.72, 'dead'], [1, 'new']]) make('stop', { offset: place(t) / wide, class: name }, shade);
    let d = '';
    for (let x = 0; x <= wide - EDGE; x += 4) { const t = x < flower ? (x - EDGE * 0.4) / (flower - EDGE * 0.4) - 1 : (x - flower) / (wide - EDGE - flower); d += `${d ? 'L' : 'M'}${x} ${lie(t).toFixed(1)}`; }
    make('path', { class: 'way asleep', d }, svg);
    parts = [];
    const all = make('g', {}, svg), add = (t, name, d, size, turn) => { const at = make('g', { transform: `translate(${place(t).toFixed(1)} ${lie(t).toFixed(1)}) rotate(${turn}) scale(${size.toFixed(3)})` }, all); parts.push({ t, it: make('path', { class: name, d }, at) }); };
    for (let i = 0, many = Math.round(flower / 13); i < many; i++) { const up = i % 2, t = (i + 0.4) / many - 1; add(t, 'leaf', 'M0 0C3-8 12-10 21 0 12 7 4 6 0 0z', (6 + 7 * (t + 1)) / 20, up ? 46 + 12 * Math.sin(i * 1.7) : -50 + 14 * Math.sin(i * 2.4)); }
    for (let i = 0, many = Math.round((wide - flower) / 9); i < many; i++) {
      const t = (i + 0.2 + 0.6 * dice(i, 1)) / many, less = dies(t), more = born(t), bow = (dice(i, 2) - 0.5) * 14, fork = 0.35 + 0.4 * dice(i, 3), side = dice(i, 4) < 0.5 ? -1 : 1;
      // What dies hangs down, as long as there is much of it. What is born stands up.
      if (less > 0.04) add(t, 'root', `M0 0Q${bow} 9 ${bow * 0.6} 20M${bow * 0.55 * fork * 1.3} ${20 * fork}q${side * 3} 2 ${side * 5} ${8}`, (3 + 25 * less * (0.45 + 0.55 * dice(i, 5))) / 20, 0);
      if (more > 0.08 && i % 2) add(t, 'sprout', `M0 0Q${-bow * 0.6} -10 ${bow * 0.3} -20M${bow * 0.3 - 2.6} -21a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0`, (4 + 17 * more * (0.4 + 0.6 * dice(i, 6))) / 20, 0);
    }
    awake = make('path', { class: 'way awake', d, stroke: 'url(#turns)' }, svg);
    fallen = Array.from({ length: PETALS }, (_, i) => ({ from: 0.025 + 0.036 * i + 0.012 * dice(i, 8), it: make('path', { class: 'petal', d: 'M0 0C-7-6-6-17 0-21 6-17 7-6 0 0z' }, svg) }));
    handle = make('g', { class: 'handle' }, svg);
    threads = Array.from({ length: 13 }, (_, i) => make('path', { class: 'thread', d: `M0 0Q${3 - 6 * dice(i, 11)} -9 0 -18M-1.500 -19a1.500 1.500 0 1 0 3 0a1.500 1.500 0 1 0 -3 0`, transform: `rotate(${i * 360 / 13 + 14 * dice(i, 12)})` }, handle));
    heart = make('ellipse', { class: 'heart', rx: 5, ry: 5 }, handle);
    show(now);
  }
  function show(t) {
    now = t;
    input.value = t; input.setAttribute('aria-valuetext', spoken(t));
    if (!handle) return;
    const x = place(t), y = lie(t), open = t < 0 ? 0.35 + 0.65 * Math.min((t + 1) * 2.5, 1) : 1, roll = t < 0 ? t * flower / 2.2 : t * 120, up = risen(Math.max(t, 0));
    awake.style.clipPath = `inset(-40px calc(100% - ${x}px) -40px -40px)`;
    for (const p of parts) p.it.classList.toggle('out', p.t <= t);
    handle.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
    fallen.forEach(({ from, it }, i) => {
      const fall = step(0, 0.05, t - from), a = i * 3 % PETALS * 45 + roll, size = (i % 2 ? 0.86 : 1) * (0.5 + 0.5 * open), land = place(from) + (i % 2 ? 11 : -7) + 9 * dice(i, 9), rest = 96 + 150 * dice(i, 10);
      const hangs = 26 * step(-0.05, 0.02, t - from);
      it.setAttribute('transform', `translate(${mix(x, land, fall).toFixed(2)} ${(mix(y, surface - 1, fall) - 26 * Math.sin(fall * Math.PI)).toFixed(2)}) rotate(${mix(a + hangs, rest, fall).toFixed(1)}) scale(${mix(size, 0.52, fall).toFixed(3)} ${mix(open, 0.62, fall).toFixed(3)})`);
      it.style.setProperty('--old', `${Math.round(100 * step(0.02, 0.35, t - from))}%`);
    });
    heart.style.setProperty('--old', `${Math.round(100 * step(0.08, 0.36, t))}%`);
    heart.setAttribute('rx', mix(5, 5.6, step(0.1, 0.4, t))); heart.setAttribute('ry', mix(5, 7.6, step(0.1, 0.4, t)) * (1 - 0.25 * up));
    for (const [i, it] of threads.entries()) { const far = step(0.04 * i / 13, 0.35 + 0.6 * i / 13, up); it.style.opacity = Math.min(far * 4, 1); it.setAttribute('transform', `rotate(${i * 360 / 13 + 14 * dice(i, 12)}) scale(${(0.2 + 0.8 * far).toFixed(3)})`); }
  }
  const at = (e) => { const x = e.clientX - box.getBoundingClientRect().left; moved(x < flower - 7 ? between((x - EDGE * 0.4) / (flower - EDGE * 0.4) - 1, -1, 0) : between((x - flower) / (wide - EDGE - flower), 0, 1)); };
  box.addEventListener('pointerdown', (e) => { box.setPointerCapture(e.pointerId); at(e); });
  box.addEventListener('pointermove', (e) => box.hasPointerCapture(e.pointerId) && at(e));
  input.addEventListener('input', () => moved(+input.value));
  new ResizeObserver(lay).observe(box);
  return { show, grow };
}
