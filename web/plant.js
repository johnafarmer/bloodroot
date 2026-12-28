// Opens the WebAssembly on a canvas. Everything that is decided is decided in Blood.
import { carrier } from './stage.js';
import packed from '../dist/bloodroot.txt' with { type: 'text' };

/** So many numbers does an air have to know of the plant's camera. */
const SCENE = 17;
export const SUBJECTS = ['vine', 'stump', 'field'], MEDIUMS = ['living', 'storybook', 'pixel', ...(typeof ROTS === 'undefined' ? ['cloud'] : [])];

/** How much of it is night on this page, 0 to 1. A page that dims its meadow, or wants a storm in its clouds, says so here. */
export const moon = { night: 0 };

let module;
/** The WebAssembly this file carries, unpacked once for everybody. */
const unpacked = () => module ??= new Response(new Blob([Uint8Array.from(atob(packed), (c) => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer().then((bytes) => WebAssembly.compile(bytes));

/** A copy of the WebAssembly for this canvas alone. Answers null where the browser cannot draw it. */
async function open(canvas, smooth = false) {
  // The first to ask decides that the page shows through, and whether the canvas has a depth and smooth edges of its own. The carrier gets the same context after that.
  canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: smooth, depth: smooth, stencil: false, powerPreference: 'high-performance' });
  let api;
  const card = carrier(canvas, () => api.memory.buffer);
  if (!card) return null;
  api = (await WebAssembly.instantiate(await unpacked(), { env: card.hands })).exports;
  api.__wasm_call_ctors?.();
  return { card, api };
}
const medium = (name) => Math.max(MEDIUMS.indexOf(name), 0), kind = (name) => Math.max(SUBJECTS.indexOf(name), 0);

export async function plant(canvas, subject = 'vine', seed = 1) {
  const { card, api } = await open(canvas) ?? {};
  if (!card) return null;
  const it = api.bloodroot_start(kind(subject), seed);
  return {
    card, api, it,
    sow: (subject, seed) => api.bloodroot_sow(it, kind(subject), seed),
    size(width, height) { canvas.width = width; canvas.height = height; api.bloodroot_size(it, width, height); },
    room: (x, y, wide, high) => api.bloodroot_room(it, x, y, wide, high),
    /** Answers for how many seconds the picture will do. */
    draw(grown, clock) { api.bloodroot_night(it, moon.night); return api.bloodroot_draw(it, grown, clock); },
    change: (to, x, y, grown) => api.bloodroot_change(it, medium(to), x, y, grown),
    changeFromRoot: (to) => api.bloodroot_change_root(it, medium(to)),
    changes: () => api.bloodroot_changes(it),
    /** Whether a change to it could begin at once. Until it could, each question gets more of it made. */
    ready: (to) => api.bloodroot_ready(it, medium(to)) === 1,
    medium: (to) => api.bloodroot_medium(it, medium(to)),
    touch: (x, y, press, grown) => api.bloodroot_touch(it, x, y, press, grown),
    beside: (x, y, grown) => api.bloodroot_beside(it, x, y, grown),
    wind: (strength) => api.bloodroot_wind(it, strength),
    still: () => api.bloodroot_still(it),
    turn: (yaw, pitch) => api.bloodroot_turn(it, yaw, pitch),
    flush: (from, to) => api.bloodroot_flush(it, from, to),
    scene: (grown) => Array.from({ length: SCENE }, (_, what) => api.bloodroot_scene(it, what, grown)),
  };
}

/** The air behind a plant, on a canvas of its own. */
export async function sky(canvas, name) {
  const { card, api } = await open(canvas, true) ?? {};
  if (!card) return null;
  const it = api.bloodroot_sky_start(medium(name));
  let told = [], until = 0;
  return {
    card,
    medium(to) { until = 0; api.bloodroot_sky_medium(it, medium(to)); },
    change(to, x, y) { until = 0; api.bloodroot_sky_change(it, medium(to), x, y); },
    ready: (to) => api.bloodroot_sky_ready(it, medium(to)) === 1,
    /** `night` is how much of it is night, 0 to 1. */
    draw(clock, scene, night) {
      scene.forEach((number, what) => api.bloodroot_sky_scene(it, what, number));
      told = [...scene, night];
      until = clock + api.bloodroot_sky_draw(it, canvas.width, canvas.height, clock, night);
    },
    /** The same for a page whose plant goes on: it draws where the plant has moved in the picture, and otherwise only once the last picture has done its time. */
    follow(clock, scene, night) { if (clock >= until || [...scene, night].some((number, what) => number !== told[what])) this.draw(clock, scene, night); },
  };
}
