// <blood-root>: one growing plant in any page. README.md says how to use it.
import { plant } from './plant.js';
export { BloodRoot, plant };

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const LOOK = ':host{display:block;position:relative;aspect-ratio:4/5;touch-action:pan-y;-webkit-tap-highlight-color:transparent}:host([hidden]){display:none}canvas{position:absolute;inset:0;width:100%;height:100%;transition:opacity .4s}p{position:absolute;inset:auto 1em 1em;margin:0;text-align:center}';
/** A tap neither wanders this many points nor lasts this many milliseconds. */
const WANDER = 8, TAP = 400;
const between = (v, low, high) => Math.min(Math.max(v, low), high);

class BloodRoot extends HTMLElement {
  static observedAttributes = ['subject', 'seed', 'medium', 'wind', 'growth'];
  #root = this.attachShadow({ mode: 'open' });
  #canvas; #it = null; #opening = false; #seen = false; #frame = 0; #last = 0; #clock = 0;
  #grown = 0; #playing = false; #medium = 'living'; #under = 0; #yaw = 0; #pitch = 0; #hand = null; #watch = [];

  constructor() {
    super();
    // A drag is no click. This listens before anybody outside can.
    this.addEventListener('click', (e) => { if (e.detail && this.#hand?.dragged) e.stopImmediatePropagation(); }, true);
    this.addEventListener('pointerdown', (e) => this.#down(e));
    this.addEventListener('pointermove', (e) => this.#move(e));
    for (const end of ['pointerup', 'pointercancel', 'pointerleave']) this.addEventListener(end, (e) => this.#up(e));
  }

  // How it is asked for. Every attribute has a property of the same name.
  get subject() { return this.getAttribute('subject') ?? 'vine'; }
  set subject(v) { this.setAttribute('subject', v); }
  get seed() { return +(this.getAttribute('seed') ?? 1); }
  set seed(v) { this.setAttribute('seed', v); }
  get wind() { return between(+(this.getAttribute('wind') ?? 0.25) || 0, 0, 1); }
  set wind(v) { this.setAttribute('wind', v); }
  get autoplay() { return this.hasAttribute('autoplay'); }
  set autoplay(v) { this.toggleAttribute('autoplay', v); }
  /** How many seconds a whole life takes when it plays. */
  get seconds() { const v = +this.getAttribute('seconds'); return v > 0 && v < Infinity ? v : 16; }
  set seconds(v) { this.setAttribute('seconds', v); }
  /** The medium it is in, or is turning into. Setting it turns all of it at once. */
  get medium() { return this.#medium; }
  set medium(v) { this.#medium = v; this.#under = 0; this.#it?.medium(v); this.#ask(); }
  get growth() { return this.#grown; }
  set growth(v) {
    v = between(+v || 0, 0, 1);
    if (v === this.#grown) return;
    this.#grown = v;
    this.#ask();
    this.#tell('growth', v);
  }
  get playing() { return this.#playing; }

  play() {
    if (calm.matches) { this.growth = 1; return; }
    if (this.#grown >= 1) this.growth = 0;
    this.#playing = true;
    this.#ask();
  }
  pause() { this.#playing = false; }

  /** Starts a change of medium at a point of the window, `{ clientX, clientY }` as any pointer event has them, or at the root. */
  change(medium, at) {
    if (!this.#it || calm.matches) { this.medium = medium; this.#tell('medium', medium); return; }
    this.#medium = medium;
    if (at) this.#it.change(medium, ...this.#point(at), this.#grown); else this.#it.changeFromRoot(medium);
    this.#under = this.#it.changes();
    this.#ask();
  }

  /** How much comes to life between two moments, 1 for the average of its whole life. */
  flush(from, to) { return this.#it?.flush(from, to) ?? 0; }
  /** Turns it, in radians. */
  turn(yaw, pitch = this.#pitch) { if (!Number.isFinite(yaw + pitch)) return; this.#yaw = yaw; this.#pitch = between(pitch, -0.05, 1); this.#it?.turn(this.#yaw, this.#pitch); this.#ask(); }
  get turned() { return [this.#yaw, this.#pitch]; }

  attributeChangedCallback(name, _, value) {
    if (name === 'growth') this.growth = value;
    else if (name === 'medium') this.medium = value ?? 'living';
    else if (name === 'wind') this.#breeze();
    else if (this.#it) { this.#it.sow(this.subject, this.seed); this.#under = 0; this.#ask(); this.#tell('sown'); }
  }

  connectedCallback() {
    if (this.#watch.length) return;
    this.role ??= 'img';
    this.ariaLabel ??= `A growing ${this.subject}`;
    if (this.autoplay) this.play();
    const seen = new IntersectionObserver(([...all]) => { this.#seen = all.at(-1).isIntersecting; this.#ask(); }, { rootMargin: '10%' }), sized = new ResizeObserver(() => this.#fit());
    const again = () => this.#ask(), still = () => { if (calm.matches && this.#playing) { this.#playing = false; this.growth = 1; } this.#breeze(); };
    seen.observe(this); sized.observe(this); document.addEventListener('visibilitychange', again); calm.addEventListener('change', still);
    this.#watch = [() => seen.disconnect(), () => sized.disconnect(), () => document.removeEventListener('visibilitychange', again), () => calm.removeEventListener('change', still)];
  }
  disconnectedCallback() {
    // Moving it to another place in the page takes it out and puts it in again at once.
    queueMicrotask(() => { if (!this.isConnected) { this.#watch.forEach((stop) => stop()); this.#watch = []; this.#seen = false; this.#close(); } });
  }

  /** Opens the plant on its canvas. The element that knows rot does more here. */
  opens(canvas, subject, seed) { return plant(canvas, subject, seed); }
  async #open() {
    this.#opening = true;
    const canvas = this.#canvas = document.createElement('canvas'), mine = () => this.#canvas === canvas, { subject, seed } = this;
    canvas.style.opacity = 0;
    this.#root.innerHTML = `<style>${LOOK}</style>`;
    this.#root.append(canvas);
    // The browser gives it back when it can. Where too many pictures share one page it does not, and the plant opens anew when it is next seen.
    // Until then a lost canvas would be a pale box on the page, so it is not shown.
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); canvas.style.visibility = 'hidden'; if (mine()) this.#it = null; });
    canvas.addEventListener('webglcontextrestored', () => { if (mine()) { this.#close(); this.#ask(); } });
    const it = await this.opens(canvas, subject, seed).catch((e) => { console.error(e); return null; });
    while (it && mine() && it.card.hands.card_making() && !it.card.gl.isContextLost()) await new Promise((next) => setTimeout(next, 30));
    this.#opening = false;
    if (!mine()) { it?.card.gl.getExtension('WEBGL_lose_context')?.loseContext(); this.#ask(); return; }
    // Lost while it was being made: it opens anew once the browser gives the canvas back.
    if (canvas.getContext('webgl2')?.isContextLost()) return;
    if (!it) { canvas.remove(); this.#root.append(Object.assign(document.createElement('p'), { innerHTML: '<slot>This plant needs WebGL2, and this browser has it switched off or does not know it.</slot>' })); return; }
    this.#it = it;
    if (subject !== this.subject || seed !== this.seed) it.sow(this.subject, this.seed);
    it.medium(this.#medium); it.turn(this.#yaw, this.#pitch); this.#breeze();
    this.#under = 0;
    this.#fit();
    canvas.style.opacity = 1;
    this.#tell('sown');
  }
  #close() {
    cancelAnimationFrame(this.#frame);
    this.#frame = 0;
    this.#it?.card.gl.getExtension('WEBGL_lose_context')?.loseContext();
    this.#canvas?.remove();
    this.#it = this.#canvas = null;
  }

  /** The canvas fills the box. The padding is room the plant keeps out of, though a leaf may hang into it. */
  #fit() {
    const { width, height } = this.getBoundingClientRect(), it = this.#it;
    if (!it || !width || !height) return;
    const fine = Math.min(devicePixelRatio, 2, Math.sqrt(2.6e6 / (width * height))), s = getComputedStyle(this), [t, r, b, l] = ['Top', 'Right', 'Bottom', 'Left'].map((side) => parseFloat(s[`padding${side}`]));
    it.size(Math.round(width * fine), Math.round(height * fine));
    it.room((l - r) / width, (b - t) / height, (width - l - r) / width, (height - t - b) / height);
    if (this.#seen) this.#draw(0);
  }

  /** Asks for one picture. Whether another follows is for the plant to say. */
  #ask() {
    if (this.#frame || !this.#seen || document.hidden) return;
    if (!this.#it) { if (!this.#opening && (!this.#canvas || this.#canvas.getContext('webgl2')?.isContextLost())) { this.#close(); this.#open(); } return; }
    this.#frame = requestAnimationFrame((now) => {
      this.#frame = 0;
      const passed = this.#last ? Math.min((now - this.#last) / 1000, 0.05) : 1 / 60;
      if (this.#playing) { const to = this.#grown + passed / this.seconds; this.#playing = to < 1; this.growth = to; }
      // Where a picture has asked for the next one, as a death does, the clock runs on as well.
      this.#last = this.#draw(passed) || this.#playing || this.#frame ? now : 0;
      if (this.#last) this.#ask();
    });
  }
  #draw(passed) {
    const it = this.#it;
    if (!it) return false;
    this.#clock += passed;
    const moves = it.draw(this.#grown, this.#clock), left = it.changes();
    if (left < this.#under) { this.#under = left; if (!left) this.#tell('medium', this.#medium); }
    this.#tell('moment', { clock: this.#clock, scene: it.scene(this.#grown) });
    return moves;
  }
  #tell(type, detail) { this.dispatchEvent(new CustomEvent(type, { detail })); }
  #breeze() { this.#it?.wind(calm.matches ? 0 : this.wind); this.#ask(); }

  #point({ clientX, clientY }) {
    const { left, top, width, height } = this.getBoundingClientRect();
    return [(clientX - left) / width * 2 - 1, 1 - (clientY - top) / height * 2];
  }
  #touch(e, press) { if (!calm.matches) { this.#it.touch(...this.#point(e), press, this.#grown); this.#ask(); } }
  #down(e) {
    if (!this.#it || !e.isPrimary || e.button) return;
    const bends = this.#it.beside(...this.#point(e), this.#grown) < 0.09;
    this.#hand = { id: e.pointerId, x: e.clientX, y: e.clientY, since: e.timeStamp, turned: this.turned, bends, dragged: false, held: true };
    this.setPointerCapture(e.pointerId);
    if (bends) this.#touch(e, 1);
  }
  #move(e) {
    if (!this.#it || !e.isPrimary) return;
    const h = this.#hand;
    if (!h?.held) {
      // A mouse that only passes by brushes the leaves.
      if (e.pointerType === 'mouse') this.#touch(e, this.#it.beside(...this.#point(e), this.#grown) < 0.2 ? 0.35 : 0);
      return;
    }
    const x = e.clientX - h.x, y = e.clientY - h.y;
    h.dragged ||= Math.hypot(x, y) > WANDER;
    if (h.bends) this.#touch(e, 1);
    else if (h.dragged) this.turn(h.turned[0] - x / Math.min(this.clientWidth, 900) * 3.4, h.turned[1] + y / this.clientHeight * 1.4);
  }
  #up(e) {
    if (!this.#it || !e.isPrimary) return;
    const h = this.#hand;
    if (h?.held && e.type !== 'pointerleave') { h.held = false; h.dragged ||= e.timeStamp - h.since > TAP; }
    if (!h?.held) this.#touch(e, 0);
  }
}
// bloodroot-rot.js brings an element of its own under the same name, and its build says so in ROTS.
if (typeof ROTS === 'undefined') customElements.get('blood-root') ?? customElements.define('blood-root', BloodRoot);
