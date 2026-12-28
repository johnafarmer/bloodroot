// Photographs the finished page without a window, to judge it by looking. Needs `bash build.sh` first. CHROME works as in sheet.mjs.
//   node tools/look.mjs --size 390x844 --out out/phone.png --do 'grow 0.6; tap 0.5 0.4; wait 2'
// It is night unless --light is given, as for somebody who chose daylight before.
// Time stands still but for `wait`, and only what is photographed is drawn, so a slow machine takes the same picture as a fast one.
// With --rot 0.4 or --way dry it is the page of a dying plant, dist/blood-rot.html. There `rot 0.6`, `way dry`, `die` and `tap x y`, which lets rot start there, work as well.
// What it can do: `subject stump`, `medium pixel`, `grow 0.6`, `daylight` to flip its switch, `tap x y`, `press x y`, `drag x y x y`, `wind 0.8`, `turn yaw pitch`, `bare padding` for a picture without the controls, `wait seconds`, `shot name`, with x and y from 0 to 1. The last picture is taken at the end.
import { mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright-core';

const { values: v } = parseArgs({ options: { size: { type: 'string', default: '1280x800' }, out: { type: 'string', default: 'out/page.png' }, do: { type: 'string', default: 'wait 3' }, calm: { type: 'boolean', default: false }, light: { type: 'boolean', default: false }, rot: { type: 'string', default: '' }, way: { type: 'string', default: '' } } });
const dies = v.rot !== '' || v.way !== '';
const [width, height] = v.size.split('x').map(Number);
const browser = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }), headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const kind = v.out.endsWith('.jpg') ? { quality: 88 } : {};
try {
  const page = await browser.newPage({ bypassCSP: true, viewport: { width, height }, reducedMotion: v.calm ? 'reduce' : 'no-preference' }), errors = [];
  page.setDefaultTimeout(900000);
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  if (v.light) await page.addInitScript(() => { localStorage.setItem('bloodroot-daylight', 'on'); });
  await page.addInitScript(() => {
    const queue = new Map(), real = requestAnimationFrame, breath = () => new Promise((next) => real(next)), draws = ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced'], gl = WebGL2RenderingContext.prototype;
    let number = 0, now = 0, blind = true;
    window.requestAnimationFrame = (f) => { queue.set(++number, f); return number; };
    // The plant sleeps between two pictures by the real clock. Here each of them is always late, so it never does.
    performance.now = () => now + 1000;
    window.cancelAnimationFrame = (n) => queue.delete(n);
    for (const name of draws) { const draw = gl[name]; gl[name] = function (...all) { if (!blind) draw.apply(this, all); }; }
    const next = (long) => { now += long; const all = [...queue.values()]; queue.clear(); for (const f of all) f(now); };
    // What is made once, before a medium can come, has to be drawn after all.
    window.make = async (medium) => { blind = false; await document.getElementById('plant').prepare(medium); blind = true; };
    window.pass = (seconds) => { for (let left = Math.round(seconds * 30); left-- > 0;) next(1000 / 30); };
    // The browser first hands out whatever has changed its size, so nothing empties the canvas between the drawing and the photograph.
    window.show = async () => { await breath(); await breath(); const it = document.getElementById('plant'); blind = false; it.turn(...it.turned); next(1000 / 60); blind = true; };
  });
  await mkdir(dirname(v.out), { recursive: true });
  await page.goto(pathToFileURL(join(import.meta.dirname, dies ? '../dist/blood-rot.html' : '../dist/bloodroot.html')).href);
  await page.waitForFunction(() => document.getElementById('plant').flush(0, 1) > 0, null, { polling: 100 });
  // Nothing fades here: what is photographed is there at once.
  await page.addStyleTag({ content: '*,::before,::after{transition:none!important}' });
  await page.evaluate(() => { document.getElementById('plant').shadowRoot.querySelector('canvas').style.transition = 'none'; });
  const plant = (what, value) => page.evaluate(([what, value]) => { const it = document.getElementById('plant'); if (what === 'growth') it.pause(); it[what] = value; }, [what, value]);
  if (v.way) await plant('way', v.way);
  if (v.rot) await plant('rot', +v.rot);
  for (const [what, ...rest] of v.do.split(';').map((s) => s.trim().split(/\s+/))) {
    const [a, b, c, d] = rest.map(Number);
    if (dies && (what === 'subject' || what === 'medium')) await plant(what, rest[0]);
    else if (what === 'rot') await plant('rot', a);
    else if (what === 'way') await plant('way', rest[0]);
    else if (what === 'die') await page.evaluate(() => document.getElementById('plant').decay());
    else if (what === 'subject' || what === 'medium') await page.evaluate(async ([name, value]) => {
      const it = document.querySelector(`[name=${name}][value=${value}]`); it.checked = true; it.dispatchEvent(new Event('change', { bubbles: true })); if (name === 'medium') await window.make(value); }, [what, rest[0]]);
    else if (what === 'daylight') await page.evaluate(() => document.getElementById('light').click());
    else if (what === 'grow') await plant('growth', a);
    else if (what === 'wind') await page.evaluate((v) => { const it = document.querySelector('#wind input'); it.value = v; it.dispatchEvent(new Event('input')); }, rest[0]);
    else if (what === 'tap') {
      const plants = !dies && await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.id === 'plant', [a * width, b * height]);
      await page.mouse.click(a * width, b * height);
      // A medium may have to be made first, and time stands still meanwhile.
      if (plants) await page.waitForFunction(() => document.getElementById('plant').medium === document.querySelector('[name=medium]:checked').value, null, { polling: 50 });
    }
    else if (what === 'press') { await page.mouse.move(a * width, b * height); await page.mouse.down(); }
    else if (what === 'drag') { await page.mouse.move(a * width, b * height); await page.mouse.down(); await page.mouse.move(c * width, d * height, { steps: 6 }); await page.mouse.up(); }
    else if (what === 'turn') await page.evaluate(([a, b]) => { const it = document.getElementById('plant'); it.turn(a, b); }, [a, b || 0]);
    else if (what === 'bare') await page.addStyleTag({ content: `body::after,fieldset,#wind,#light,#life,#hint{display:none!important}#plant{padding:${rest[0] ?? '3%'}!important}` });
    else if (what === 'wait') await page.evaluate((s) => window.pass(s), a);
    else if (what === 'shot') await page.evaluate(() => window.show()), await page.screenshot({ path: v.out.replace(/(\.\w+)$/, `-${rest[0]}$1`), ...kind, timeout: 0 });
    else throw new Error(`Cannot ${what}.`);
  }
  await page.evaluate(() => window.show());
  await page.screenshot({ path: v.out, ...kind, timeout: 0 });
  if (errors.length) throw new Error(errors.join('\n'));
  console.log(v.out);
} finally { await browser.close(); }
