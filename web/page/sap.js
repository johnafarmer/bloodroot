// The sap line: a runner along the ground that wakes as the plant grows, with a leaf for every moment, as large as what the plant puts out then. The flower is the handle.
const S = 'http://www.w3.org/2000/svg', make = (name, set, into) => { const it = document.createElementNS(S, name); for (const k in set) it.setAttribute(k, set[k]); into.append(it); return it; };

export function sapLine(box, svg, input, moved) {
  const EDGE = 26;
  let wide = 0, shoots = [], awake, flower, petals, flush = () => 1, now = 0;
  const lie = (x) => 36 + 6 * Math.sin(x * 0.0135 + 0.6) + 2.5 * Math.sin(x * 0.041), place = (t) => EDGE * 0.4 + t * (wide - EDGE * 1.6);

  function lay() {
    wide = box.clientWidth;
    svg.replaceChildren();
    let d = `M0 ${lie(0)}`;
    for (let x = 6; x <= wide; x += 6) d += `L${x} ${lie(x).toFixed(1)}`;
    make('path', { class: 'runner asleep', d }, svg);
    awake = make('path', { class: 'runner awake', d }, svg);
    const many = Math.max(Math.round(wide / 17), 8), all = make('g', {}, svg);
    shoots = Array.from({ length: many }, (_, i) => {
      const t = (i + 0.5) / many, x = place(t), up = i % 2 ? 1 : -1, size = Math.min(5 + 13 * flush(i / many, (i + 1) / many) ** 0.8, 30) * (wide > 800 ? 1.2 : 1);
      const at = make('g', { transform: `translate(${x} ${lie(x)}) rotate(${up < 0 ? -52 + 14 * Math.sin(i * 2.4) : 48 + 12 * Math.sin(i * 1.7)}) scale(${size / 20})` }, all);
      return { t, it: make('path', { class: 'shoot', d: 'M0 0C3-8 12-10 21 0 12 7 4 6 0 0z' }, at) };
    });
    flower = make('g', { class: 'flower' }, svg);
    petals = Array.from({ length: 8 }, (_, i) => make('path', { class: 'petal', d: 'M0 0C-7-6-6-17 0-21 6-17 7-6 0 0z' }, flower));
    make('circle', { class: 'eye', r: 5 }, flower);
    show(now);
  }
  function show(t) {
    now = t;
    if (!flower) return;
    const x = place(t), open = 0.35 + 0.65 * Math.min(t * 2.5, 1);
    awake.style.clipPath = `inset(-20px calc(100% - ${x}px) -20px -20px)`;
    for (const s of shoots) s.it.classList.toggle('out', s.t <= t);
    flower.setAttribute('transform', `translate(${x} ${lie(x) - 3}) rotate(${(t * wide) / 2.2})`);
    petals.forEach((p, i) => p.setAttribute('transform', `rotate(${i * 45}) scale(${(i % 2 ? 0.86 : 1) * (0.5 + 0.5 * open)} ${open})`));
    input.value = t;
    input.setAttribute('aria-valuetext', `${Math.round(t * 100)} percent grown`);
  }
  const at = (e) => moved(Math.min(Math.max((e.clientX - box.getBoundingClientRect().left - EDGE * 0.4) / (wide - EDGE * 1.6), 0), 1));
  box.addEventListener('pointerdown', (e) => { box.setPointerCapture(e.pointerId); at(e); });
  box.addEventListener('pointermove', (e) => box.hasPointerCapture(e.pointerId) && at(e));
  input.addEventListener('input', () => moved(+input.value));
  new ResizeObserver(lay).observe(box);
  return { show, flushes(f) { flush = f; lay(); } };
}
