// The page round one dying plant. The plant and the air behind it are drawn in Blood, and this hands them what a person does.
import '../bloodroot-rot.js';
import { moon, sky, SUBJECTS } from '../plant.js';
import { earth } from './earth.js';
import { Letters } from './letters.js';
import { lifeLine } from './line.js';
import { WAYS, WORDS } from './words.js';

const $ = (id) => document.getElementById(id), plant = $('plant'), air = $('sky'), calm = matchMedia('(prefers-reduced-motion: reduce)');
const tolls = JSON.parse($('tolls').textContent);
/** So many seconds the plant stands in flower before it begins, and where the ground begins in the box of the line. */
const FLOWERS = 2.4, SURFACE = 40;

// The air. It draws only when the plant does, and in a breeze less often, or while night falls or day breaks.
let behind = null, moment = null, dark = window.daylight.on ? 0 : 1, medium = plant.medium;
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
/** After the numbers of the scene the air is told the moment of the death. */
function paint(how = 'draw') { if (behind && moment) { behind[how](moment.clock, [...moment.scene, plant.rot], dark); air.style.cssText = 'opacity:1'; } }
// A browser shows a canvas it has lost as a pale box, so it goes at once. Until it is drawn anew, the page itself is as dark or as light as the air was.
air.addEventListener('webglcontextlost', (e) => { e.preventDefault(); behind = null; air.style.cssText = 'opacity:0;visibility:hidden'; });
air.addEventListener('webglcontextrestored', open);
plant.addEventListener('moment', (e) => {
  moment = e.detail;
  if (begins && moment.clock >= (begins.at ??= moment.clock + begins.after)) { begins = null; plant.decay(); state(); }
  // Whoever writes the attribute by hand gets the air that goes with it.
  if (plant.medium !== medium) { medium = plant.medium; behind?.medium(medium); choose(); ground(); }
  paint('follow');
});

// Letters and ground.
const words = [];
function write() { for (const w of words) { w.write(); w.show(plant.rot, !window.daylight.on); } }
const letter = (all) => { for (const span of all) words.push(new Letters(span)); };
function ground() { earth($('earth'), medium, window.daylight.on, SURFACE); }
function fit() {
  const fine = Math.min(devicePixelRatio, 1.5, Math.sqrt(1.6e6 / (innerWidth * innerHeight)));
  air.width = innerWidth * fine; air.height = innerHeight * fine;
  ground(); write(); paint();
}
addEventListener('resize', fit);

// Day and night. The flower of the switch opens in the sun and folds up under the moon.
const light = $('light'), petals = light.querySelector('.petals'), LONG = 900;
for (let i = 0; i < 8; i++) petals.insertAdjacentHTML('beforeend', `<path d="M0-6C-5.500-10-5-18 0-22 5-18 5.500-10 0-6z" transform="rotate(${i * 45}) scale(${i % 2 ? 0.86 : 1})"/>`);
let turning = 0;
/** The plant is asked for a picture of its own, since nothing else may move in it, and the air follows it. */
function darken(much) { dark = moon.night = much; plant.turn(...plant.turned); }
function shine(at_once) {
  const to = window.daylight.on ? 0 : 1, from = dark;
  light.ariaChecked = String(window.daylight.on);
  cancelAnimationFrame(turning);
  if (at_once || calm.matches || from === to) { darken(to); return; }
  let begun = 0;
  const step = (now) => {
    begun ||= now;
    const t = Math.min((now - begun) / LONG, 1);
    darken(from + (to - from) * t * t * (3 - 2 * t));
    if (t < 1) turning = requestAnimationFrame(step);
  };
  turning = requestAnimationFrame(step);
}
light.addEventListener('click', () => { window.daylight.on = !window.daylight.on; shine(); ground(); for (const w of words) w.show(plant.rot, !window.daylight.on); });
shine(true);

// Its life and its death on one line. A hand on the line holds everything where it is.
const line = lifeLine($('line'), $('line').firstElementChild, $('line').lastElementChild, SURFACE, (t) => (t < 0 ? WORDS.grown(Math.round((t + 1) * 100)) : WORDS.gone(Math.round(t * 100))), (t) => {
  grows = false; begins = null; plant.pause();
  if (t < 0) { plant.rot = 0; plant.growth = t + 1; } else { if (plant.rot === 0) plant.growth = 1; plant.rot = t; }
  state();
});
/** When it begins by itself. It is counted by the clock of the pictures, so nobody misses it. */
let begins = null, learned = false;
let grows = false;
function bloom(after = FLOWERS) { grows = false; plant.pause(); plant.forget(); plant.growth = 1; plant.rot = 0; if (calm.matches) { plant.rot = 0.42; begins = null; } else begins = { after }; state(); }
function state() {
  const goes = plant.rotting || plant.playing || !!begins;
  document.body.classList.toggle('playing', goes);
  $('play').ariaLabel = goes ? WORDS.pause : plant.rot >= 1 ? WORDS.again : WORDS.play;
}
function follow() {
  if (plant.rot > 0) begins = null;
  $('hint').classList.toggle('done', learned || plant.rot > 0.12);
  line.show(plant.rot > 0 ? plant.rot : plant.growth - 1);
  for (const w of words) w.show(plant.rot, !window.daylight.on);
  // The wind dies down with it. What lives in the end still needs a breath.
  plant.wind = Math.round((0.32 - 0.16 * plant.rot) * 50) / 50;
  if (!plant.rotting) state();
}
plant.addEventListener('rot', follow);
// In the life it grows first, and once it is in flower it begins.
plant.addEventListener('growth', (e) => { if (grows && e.detail >= 1) { grows = false; begins = { after: 1 }; } follow(); });
function go() { if (plant.rot === 0 && plant.growth < 1 && !calm.matches) { grows = true; plant.play(); } else { if (plant.rot >= 1) plant.rot = 0; plant.decay(); } state(); }
$('play').addEventListener('click', () => {
  if (plant.rotting || plant.playing || begins) { grows = false; begins = null; plant.pause(); plant.rest(); state(); } else go();
});

// The ways to rot, as the element has them, with the words that are there for them.
const told = (way) => WAYS[way] ?? { name: way, line: '' };
function ways() {
  if ($('ways').children.length > 1) return;
  const known = Object.keys(WAYS), all = [...plant.ways].sort((a, b) => (known.indexOf(a) + 99) % 99 - (known.indexOf(b) + 99) % 99);
  for (const way of all) {
    const label = document.createElement('label'), input = Object.assign(document.createElement('input'), { type: 'radio', name: 'way', value: way }), span = Object.assign(document.createElement('span'), { textContent: told(way).name });
    span.dataset.letters = '';
    label.append(input, span); $('ways').append(label);
  }
  $('ways').classList.toggle('one', all.length === 1);
  letter($('ways').querySelectorAll('span'));
  if (!plant.hasAttribute('way')) plant.way = all[0];
}
/** Everything that says what is chosen, after whoever has chosen it. */
function choose() {
  for (const [name, value] of [['subject', plant.subject], ['medium', plant.medium], ['way', plant.way]]) { const it = document.querySelector(`[name=${name}][value="${value}"]`); if (it) it.checked = true; }
  $('told').textContent = told(plant.way).line;
  plant.ariaLabel = WORDS.plant(plant.subject);
  const all = tolls.find((t) => t.way === plant.way && SUBJECTS[t.subject] === plant.subject);
  if (all) line.grow(all);
  write();
}
plant.addEventListener('sown', () => { ways(); choose(); follow(); });
new MutationObserver(choose).observe(plant, { attributeFilter: ['way'] });
$('ways').addEventListener('change', (e) => { const stays = !plant.rotting && !begins && plant.rot > 0 && plant.rot < 1; plant.way = e.target.value; if (!stays) bloom(0.8); });
$('subjects').addEventListener('change', (e) => { plant.subject = e.target.value; bloom(1.2); });

// A medium runs up from the root of the plant as soon as it is chosen.
$('mediums').addEventListener('change', (e) => {
  const [x, y] = moment?.scene.slice(3, 5) ?? [0, 0];
  medium = e.target.value;
  plant.change(medium);
  if (calm.matches) behind?.medium(medium); else behind?.change(medium, x, y);
  ground(); paint();
});

// Somebody wants no motion from now on. The plant has heard it first, and what the page itself has under way is over with it.
matchMedia(calm.media).addEventListener('change', (e) => {
  if (!e.matches) return;
  grows = false; begins = null;
  behind?.medium(plant.medium);
  shine(true); state();
});

// A touch is where it begins. Who has found that out need not be told again.
function touched(at) { grows = false; begins = null; learned = true; if (at) plant.decay(at); else { plant.forget(); plant.rot = 0; go(); } state(); }
plant.addEventListener('click', touched);
plant.addEventListener('keydown', (e) => {
  const [yaw, pitch] = plant.turned, step = { ArrowLeft: [0.25, 0], ArrowRight: [-0.25, 0], ArrowUp: [0, 0.12], ArrowDown: [0, -0.12] }[e.key];
  if (step) plant.turn(yaw + step[0], pitch + step[1]); else if (e.key === 'Enter' || e.key === ' ') touched(); else return;
  e.preventDefault();
});

// The green side lies beside this page: one step up on a site, and as the file next to it where the pages are opened by their file names.
if (/(?<!\/index)\.html$/.test(location.pathname)) $('other').href = 'bloodroot.html';

letter(document.querySelectorAll('[data-letters]'));
fit(); open(); bloom();
document.fonts.load('700 1rem Bellota').then(() => document.fonts.load('400 1rem Bellota')).then(write);
