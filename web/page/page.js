// The page round one plant. The plant and the air behind it are drawn in Blood, and this hands them what a person does.
import '../bloodroot.js';
import { moon, sky } from '../plant.js';
import { sapLine } from './sap.js';

const $ = (id) => document.getElementById(id), plant = $('plant'), air = $('sky'), hint = $('hint'), NAMES = { living: 'Living', storybook: 'Storybook', pixel: 'Pixel', cloud: 'Cloud' };
const chosen = () => document.querySelector('[name=medium]:checked').value, choose = (name) => { document.querySelector(`[value=${name}]`).checked = true; };

// The air. It draws only when the plant does, and in a breeze less often, or while night falls or day breaks.
let behind = null, moment = null, dark = window.daylight.on ? 0 : 1;
let opened = 0;
async function open() {
  behind = null;
  const mine = ++opened, it = await sky(air, plant.medium), gone = () => mine !== opened || it?.card.gl.isContextLost();
  while (!gone() && it?.card.hands.card_making()) await new Promise((next) => setTimeout(next, 30));
  // Lost while it was being made: it opens anew once the browser gives the canvas back.
  if (gone()) return;
  behind = it;
  paint();
}
function paint(how = 'draw') { if (behind && moment) { behind[how](moment.clock, moment.scene, dark); air.style.cssText = 'opacity:1'; } }
function fit() { const fine = Math.min(devicePixelRatio, 1.5, Math.sqrt(1.6e6 / (innerWidth * innerHeight))); air.width = innerWidth * fine; air.height = innerHeight * fine; paint(); }
// A browser shows a canvas it has lost as a pale box, so it goes at once. Until it is drawn anew, the page itself is as dark or as light as the air was.
air.addEventListener('webglcontextlost', (e) => { e.preventDefault(); behind = null; air.style.cssText = 'opacity:0;visibility:hidden'; });
air.addEventListener('webglcontextrestored', open);
addEventListener('resize', fit);
plant.addEventListener('moment', (e) => { moment = e.detail; paint('follow'); });

// Day and night. The flower of the switch opens in the sun and folds up under the moon, as a bloodroot does.
const light = $('light'), petals = light.querySelector('.petals'), LONG = 900;
for (let i = 0; i < 8; i++) petals.insertAdjacentHTML('beforeend', `<path d="M0-6C-5.500-10-5-18 0-22 5-18 5.500-10 0-6z" transform="rotate(${i * 45}) scale(${i % 2 ? 0.86 : 1})"/>`);
let turning = 0;
/** The plant is asked for a picture of its own, since nothing else may move in it, and the air follows it. */
function darken(much) { dark = moon.night = much; plant.turn(...plant.turned); }
function shine(at_once) {
  const to = window.daylight.on ? 0 : 1, from = dark, still = at_once || matchMedia('(prefers-reduced-motion: reduce)').matches;
  light.ariaChecked = String(window.daylight.on);
  cancelAnimationFrame(turning);
  if (still || from === to) { darken(to); return; }
  let begun = 0;
  const step = (now) => {
    begun ||= now;
    const t = Math.min((now - begun) / LONG, 1);
    darken(from + (to - from) * t * t * (3 - 2 * t));
    if (t < 1) turning = requestAnimationFrame(step);
  };
  turning = requestAnimationFrame(step);
}
light.addEventListener('click', () => { window.daylight.on = !window.daylight.on; shine(); });
shine(true);

// Its life.
const line = sapLine($('sap'), $('sap').firstElementChild, $('sap').lastElementChild, (t) => { plant.pause(); plant.growth = t; state(); });
const state = () => { document.body.classList.toggle('playing', plant.playing); $('play').ariaLabel = plant.playing ? 'Pause' : plant.growth >= 1 ? 'Grow it again' : 'Grow it'; };
plant.addEventListener('growth', (e) => { line.show(e.detail); state(); });
plant.addEventListener('sown', () => line.flushes((from, to) => plant.flush(from, to)));
$('play').addEventListener('click', () => { if (plant.playing) plant.pause(); else plant.play(); state(); });

// What grows.
$('subjects').addEventListener('change', (e) => { plant.subject = e.target.value; plant.ariaLabel = `A growing ${e.target.value}`; plant.growth = 0; plant.play(); state(); say(); });

// A medium is touched on. When all of the plant is in the chosen one already, the next one takes its turn, so a tap always does something.
// The plant and its air set out together, once both are ready for that medium. Clouds are the only one that has to be made first.
// Whoever asks for another one while clouds are still made gets that one at once, and the clouds are forgotten.
let learned = 0, last = plant.medium, waits = null, slow;
const after = (name) => { const all = [...document.querySelectorAll('[name=medium]')].map((it) => it.value); return all[(all.indexOf(name) + 1) % all.length]; };
// The air first and then the plant, since both ask the same card.
const prepare = async (to) => { while (behind && !behind.ready(to)) await new Promise((next) => setTimeout(next, 33)); await plant.prepare(to); };
function begin(at) {
  // A second tap for clouds that are not there yet is the same wish, at another place.
  if (chosen() === last && !waits) choose(after(last));
  const to = last = chosen(), mine = waits = {};
  learned = Math.max(learned, 1);
  say();
  clearTimeout(slow);
  slow = setTimeout(() => { clearTimeout(quiet); hint.textContent = 'The clouds are gathering.'; hint.classList.remove('done'); }, 400);
  prepare(to).then(() => { if (mine !== waits) return; waits = null; clearTimeout(slow); if (hint.textContent.includes('gathering')) say(); turn(to, at); });
}
// The words at the top stand in the sky, so they take on its colors when the front comes by there, about so many milliseconds after it has set out.
const SKYWARD = 2600;
let worded;
function turn(to, at) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, box = plant.getBoundingClientRect();
  const [x, y] = at ? [at.clientX / box.width * 2 - 1, 1 - at.clientY / box.height * 2] : moment?.scene.slice(3, 5) ?? [0, 0];
  document.body.dataset.medium = 'turning';
  clearTimeout(worded);
  worded = setTimeout(() => { document.body.dataset.air = to; }, still ? 0 : SKYWARD);
  plant.change(to, at);
  if (still) behind?.medium(to); else behind?.change(to, x, y);
  paint();
}
// Somebody wants no motion from now on. The plant has heard it first, and what the page itself has under way is over with it.
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => {
  if (!e.matches) return;
  clearTimeout(worded);
  document.body.dataset.air = plant.medium;
  behind?.medium(plant.medium);
  shine(true);
});
// The page says which medium all of the plant is in, or that it is turning.
for (const over of ['medium', 'sown']) plant.addEventListener(over, () => { document.body.dataset.medium = plant.medium; if (after(plant.medium) === 'cloud') prepare('cloud'); });
plant.addEventListener('click', begin);
plant.addEventListener('pointerup', () => { if (plant.turned[0] && learned === 1) { learned = 2; say(); } });
plant.addEventListener('keydown', (e) => {
  const [yaw, pitch] = plant.turned, step = { ArrowLeft: [0.25, 0], ArrowRight: [-0.25, 0], ArrowUp: [0, 0.12], ArrowDown: [0, -0.12] }[e.key];
  if (step) plant.turn(yaw + step[0], pitch + step[1]); else if (e.key === 'Enter' || e.key === ' ') begin(); else return;
  e.preventDefault();
});
// Whoever points at a choice may take it.
for (const how of ['pointerover', 'focusin', 'change']) $('mediums').addEventListener(how, (e) => { const it = e.target.closest('label')?.querySelector('input'); if (it) prepare(it.value); });
$('mediums').addEventListener('change', () => { learned = Math.min(learned, 1); say(true); });
$('mediums').addEventListener('keydown', (e) => { if (e.key === 'Enter') begin(); });
let quiet;
function say(picked) {
  const it = plant.subject, words = picked || !learned ? `Tap the ${it} where ${NAMES[chosen()]} should begin.` : learned === 1 ? 'Press and drag to bend it. Drag the open air to turn it.' : '';
  clearTimeout(quiet);
  hint.classList.toggle('done', !words);
  if (words) hint.textContent = words;
  // What has been read twice over has been read.
  if (words && learned) quiet = setTimeout(() => hint.classList.add('done'), 7000);
}

// The wind leans on five blades.
const wind = $('wind').querySelector('input'), blades = [...$('wind').querySelectorAll('path')];
function blow() {
  const w = +wind.value;
  blades.forEach((b, i) => {
    const x = 8 + i * 9, high = [25, 36, 43, 33, 22][i], lean = w * (30 + i * 3) + (i - 2) * 3, tip = `${x + lean} ${46 - high * (1 - 0.45 * w * w)}`, y = 46 - high * 0.65, bow = x + lean * 0.15;
    b.setAttribute('d', `M${x - 3} 46Q${bow - 3} ${y} ${tip}Q${bow + 4} ${y} ${x + 3} 46z`);
  });
  wind.setAttribute('aria-valuetext', w === 0 ? 'still' : w < 0.35 ? 'a breeze' : w < 0.7 ? 'windy' : 'a gale');
  plant.wind = w;
}
wind.addEventListener('input', blow);

// The other side lies beside this page: at /rot on a site, and as the file next to it where the pages are opened by their file names.
if (/(?<!\/index)\.html$/.test(location.pathname)) $('other').href = 'blood-rot.html';

blow(); fit(); say(); open();
plant.play(); state();
