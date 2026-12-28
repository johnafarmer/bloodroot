// <blood-root> once more, with a death: two more attributes, `rot` and `way`. Everything else is the element of bloodroot.js.
import { BloodRoot, plant } from './bloodroot.js';
export { plant };

const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** The names of all ways to rot, as rot/ways.blood lists them. */
function ways({ bloodroot_way: letter }) {
  const all = [];
  for (let name = '?'; name; ) { name = ''; for (let c; (c = letter(all.length, name.length));) name += String.fromCharCode(c); if (name) all.push(name); }
  return all;
}

/** The rot of a plant that `plant` has opened. */
export function decay({ api, it }) {
  const names = ways(api);
  return {
    names,
    /** The moment of its death, 0 to 1, for the next picture. */
    rot: (moment, way) => api.bloodroot_rot(it, moment, Math.max(names.indexOf(way), 0)),
    from: (x, y, grown) => api.bloodroot_rot_from(it, x, y, grown),
    /** The place of the plant it starts from, or null where the way chooses. `at` takes it back. */
    place: () => (api.bloodroot_rot_place(it, 0) ? [1, 2, 3, 4, 5].map((what) => api.bloodroot_rot_place(it, what)) : null),
    at: (place) => api.bloodroot_rot_at(it, ...place),
    /** Where the way itself lets it start. */
    fromNowhere: (grown) => api.bloodroot_rot_from(it, 2, 0, grown),
  };
}

class Mortal extends BloodRoot {
  static observedAttributes = [...BloodRoot.observedAttributes, 'rot', 'way'];
  #death = null; #rotten = 0; #dying = false; #before = 0;
  /** Where on the plant somebody started its death. A point of the window would be another place once the element has another size or the plant has been turned. */
  #from = null;

  constructor() {
    super();
    // It goes on with every picture, by the same clock as the wind.
    this.addEventListener('moment', ({ detail: { clock } }) => {
      const passed = Math.max(clock - this.#before, 0);
      this.#before = clock;
      if (this.#dying) this.#go(this.#rotten + passed / this.seconds);
    });
  }

  get way() { return this.getAttribute('way') ?? this.ways[0] ?? ''; }
  set way(v) { this.setAttribute('way', v); }
  /** Every way there is, once the plant is there. */
  get ways() { return this.#death?.names ?? []; }
  get rot() { return this.#rotten; }
  set rot(v) { this.#dying = false; this.#go(v); }
  /** Whether it is dying by itself. */
  get rotting() { return this.#dying; }

  /** Lets it die by itself from where it is, or from the start. With a point of the window, as any pointer event has one, rot starts there. */
  decay(at) {
    if (at) { this.#death?.from(...this.#point(at), this.growth); this.#from = this.#death?.place() ?? null; this.#rotten = 0; }
    this.pause();
    if (calm.matches) { this.#go(1); return; }
    if (this.#rotten >= 1) this.#rotten = 0;
    this.#dying = true;
    this.#go(this.#rotten);
  }
  still() { super.still(); if (this.#dying) this.#go(1); }
  /** Stops it where it is. */
  rest() { this.#dying = false; }
  /** Lets a death that was started at a point start where its way wants it. */
  forget() { this.#from = null; this.#death?.fromNowhere(this.growth); this.#go(this.#rotten); }

  attributeChangedCallback(name, before, value) {
    if (name === 'rot') this.rot = value;
    else if (name === 'way') this.#go(this.#rotten);
    else {
      super.attributeChangedCallback(name, before, value);
      // The place somebody touched was on another plant.
      if (name === 'subject' || name === 'seed') this.#from = null;
    }
  }

  async opens(canvas, subject, seed) {
    const it = await super.opens(canvas, subject, seed);
    this.#death = it && decay(it);
    if (this.#death) { if (this.#from) this.#death.at(this.#from); this.#death.rot(this.#rotten, this.way); }
    return it;
  }

  #go(v) {
    v = Math.min(Math.max(+v || 0, 0), 1);
    if (v >= 1) this.#dying = false;
    const moved = v !== this.#rotten;
    this.#rotten = v;
    this.#death?.rot(v, this.way);
    // The plant is asked for a picture.
    this.turn(...this.turned);
    if (moved) this.dispatchEvent(new CustomEvent('rot', { detail: v }));
  }
  #point({ clientX, clientY }) { const { left, top, width, height } = this.getBoundingClientRect(); return [(clientX - left) / width * 2 - 1, 1 - (clientY - top) / height * 2]; }
}
customElements.get('blood-root') ?? customElements.define('blood-root', Mortal);
