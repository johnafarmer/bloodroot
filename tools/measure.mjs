// Measures what README.md says: how much is delivered, how long a picture takes, and that nothing is drawn when nothing moves. Needs `bash build.sh` first.
//   node tools/measure.mjs --card --out out/measure.json   on the graphics card, after everybody who asked for it before
//   node tools/measure.mjs --card --subject field --size 390x844@3 --slow 4,6   as large as a phone's canvas, with the processor slowed so many times. It is no phone.
//   node tools/measure.mjs --frames 2                      on the processor, to see that it works. Its times mean nothing, but for `own`.
//   node tools/measure.mjs --medium cloud --night 1        only these mediums, and how much of it is night
//   node tools/measure.mjs --rot 0.5 --way dry             a plant at that moment of its death, and one that dies picture by picture, with the build that knows rot
//   node tools/measure.mjs --card --open 8 --size 1512x982@2 --night 1   how busy the card is while somebody only has the page open: a grown plant in the page's own breeze, for 8 seconds each, on a screen
//                                                          of 60 and one of 120. `--growing` measures the plant while it grows. This is what heats a laptop, and no time of one picture says it.
// `own` is the time in one call that draws: Blood's work and the calls it makes. `load` is how much the whole machine had to do just then.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { loadavg } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { gzipSync } from 'node:zlib';

if (process.argv.includes('--card') && !process.env.CARD_HELD) {
  const { status } = spawnSync('flock', ['/tmp/bloodroot-card.lock', process.execPath, ...process.argv.slice(1)], { stdio: 'inherit', env: { ...process.env, CARD_HELD: '1' } });
  process.exit(status ?? 1);
}
const { values: v } = parseArgs({ options: { frames: { type: 'string', default: '90' }, out: { type: 'string', default: '' }, size: { type: 'string', default: '1280x720' }, slow: { type: 'string', default: '1' }, subject: { type: 'string', default: 'vine,stump,field' }, medium: { type: 'string', default: '' }, night: { type: 'string', default: '0' }, card: { type: 'boolean', default: false }, rot: { type: 'string', default: '' }, way: { type: 'string', default: '' }, open: { type: 'string', default: '' }, screen: { type: 'string', default: '60,120' }, growing: { type: 'boolean', default: false } } });
const dies = v.rot !== '' || v.way !== '', names = dies ? { page: 'blood-rot.html', element: 'bloodroot-rot.js', wasm: 'rot/dist/bloodroot.wasm' } : { page: 'bloodroot.html', element: 'bloodroot.js', wasm: 'bloodroot.wasm' };
const root = join(import.meta.dirname, '..'), file = (name) => join(root, 'dist', name);
// A canvas of 390x844@3 has as many points as the element in web/bloodroot.js gives it there.
const sizes = v.size.split(',').map((name) => { const [width, height, fine = 1] = name.split(/[x@]/).map(Number), by = Math.min(fine, 2, Math.sqrt(2.6e6 / (width * height))); return { name, width: Math.round(width * by), height: Math.round(height * by) }; });
const bytes = {};
if (!v.open) for (const [name, path] of Object.entries(names)) bytes[name] = gzipSync(await readFile(file(path)), { level: 9 }).length;
// What of the element is neither the WebAssembly nor Stage's carrier.
const alone = (entry) => gzipSync(execFileSync('bun', ['build', entry, '--target', 'browser', '--format', 'esm', '--minify', '--external', '*/stage.js', '--external', '*/dist/bloodroot.txt'], { cwd: root }), { level: 9 }).length;
if (!v.open) bytes.elementScript = alone('web/bloodroot.js');
if (!v.open) bytes.pageScript = alone('web/page/page.js');

/** Runs in the page: every picture is finished by the card before the next begins. */
async function pictures({ js, width, height, frames, subjects, mediums, night, rot, way }) {
  const { plant, decay, moon } = await import('data:text/javascript;base64,' + js), rows = [], breath = () => new Promise(requestAnimationFrame), mark = (sorted, part) => +sorted[Math.min(Math.ceil(sorted.length * part), sorted.length) - 1].toFixed(2);
  let renderer;
  if (moon) moon.night = night;
  for (const subject of subjects) {
    const canvas = document.createElement('canvas'), it = await plant(canvas, subject, 1), { gl } = it.card, times = [], own = [];
    document.body.replaceChildren(canvas);
    renderer = gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
    it.size(width, height); it.wind(0.5);
    const death = rot === null ? null : decay(it);
    let clock = 0;
    for (const [medium, dying] of mediums.flatMap((m) => (death ? [[m, false], [m, true]] : [[m, false]]))) {
      it.medium(medium); times.length = own.length = 0;
      for (let i = -Math.min(12, frames); i < frames; i++) {
        await breath();
        const start = performance.now(), before = it.card.state.drawn, corners = it.card.state.corners;
        death?.rot(dying ? 0.4 + 0.4 * (i + 12) / (frames + 12) : rot, way);
        it.draw(1, clock += 1 / 60);
        const drawn = performance.now() - start;
        const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        // A fence is only known anew once control has gone back to the browser.
        while (await scheduler.postTask(() => gl.clientWaitSync(fence, 0, 0), { priority: 'background' }) === gl.TIMEOUT_EXPIRED) if (performance.now() - start > 20000) throw new Error(`${subject} in ${medium}: the card has not finished a picture in 20 seconds.`);
        gl.deleteSync(fence);
        if (i >= 0) { times.push(performance.now() - start); own.push(drawn); }
        rows.now = { draws: it.card.state.drawn - before, triangles: Math.round((it.card.state.corners - corners) / 3) };
      }
      if (gl.getError() || gl.isContextLost() || it.card.problems.length) throw new Error(`${subject} in ${medium} cannot be drawn: ${JSON.stringify(it.card.problems)}`);
      const sorted = times.toSorted((a, b) => a - b);
      rows.push({ subject, medium: dying ? `${medium}, dying` : medium, median: mark(sorted, 0.5), p95: mark(sorted, 0.95), own: mark(own.toSorted((a, b) => a - b), 0.5), ...rows.now, load: await load() });
      console.log(subject, medium);
    }
    gl.getExtension('WEBGL_lose_context').loseContext();
  }
  return { renderer, rows: [...rows] };
}

/** Runs before the page does: gives it a screen of so many refreshes a second, counts the pictures on each canvas and lets the card time them. */
function watched(refresh) {
  const gl = WebGL2RenderingContext.prototype, long = 1000 / refresh, open = [], drawn = new Set(), begun = performance.now();
  let asked = new Map(), number = 0, last = 0, inside = false;
  window.busy = { sky: 0, plant: 0, skyTime: 0, plantTime: 0, asked: 0 };
  window.requestAnimationFrame = (f) => { asked.set(++number, f); return number; };
  window.cancelAnimationFrame = (n) => asked.delete(n);
  for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'blitFramebuffer', 'clearBufferfv']) {
    const real = gl[name];
    gl[name] = function (...all) {
      if (inside && !drawn.has(this)) {
        drawn.add(this);
        this.which = this.canvas.id === 'sky' ? 'sky' : 'plant'; busy[this.which]++;
        this.timer ??= this.getExtension('EXT_disjoint_timer_query_webgl2');
        if (this.timer) { const query = this.createQuery(); this.beginQuery(this.timer.TIME_ELAPSED_EXT, query); open.push([this, query]); }
      }
      real.apply(this, all);
    };
  }
  const refreshes = () => {
    const now = Math.floor((performance.now() - begun) / long);
    if (now > last) {
      last = now;
      const all = asked; asked = new Map(); inside = true; busy.asked += all.size > 0;
      for (const f of all.values()) f(begun + now * long);
      inside = false;
      for (const it of drawn) { if (it.timer) it.endQuery(it.timer.TIME_ELAPSED_EXT); it.flush(); }
      drawn.clear();
      while (open.length && open[0][0].getQueryParameter(open[0][1], open[0][0].QUERY_RESULT_AVAILABLE)) { const [it, query] = open.shift(); busy[`${it.which}Time`] += it.getQueryParameter(query, it.QUERY_RESULT) / 1e6; it.deleteQuery(query); }
    }
    setTimeout(refreshes, Math.max(begun + (last + 1) * long - performance.now(), 0));
  };
  refreshes();
}
/** How busy the card is with a page that is only open. */
async function standing(browser, { name, subject, medium, refresh }) {
  const [width, height, fine = 1] = name.split(/[x@]/).map(Number), page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: fine }), at = file(`open-${names.page}`);
  // The page starts in this medium, so that no change has to run through it first.
  await writeFile(at, (await readFile(file(names.page), 'utf8')).replace('id="plant" subject="vine" medium="living"', `id="plant" subject="${subject}" medium="${medium}"`));
  await page.addInitScript(watched, refresh);
  if (+v.night < 1) await page.addInitScript(() => localStorage.setItem('bloodroot-daylight', 'on'));
  await page.goto(pathToFileURL(at).href);
  await page.waitForFunction(() => window.busy.sky > 2 && document.getElementById('plant').flush(0, 1) > 0, null, { polling: 100 });
  await page.evaluate(([dies, way, rot, growing]) => { const it = document.getElementById('plant'); it.pause(); it.growth = growing ? 0.4 : 1; if (growing) it.play(); if (dies) { if (way) it.way = way; it.rot = rot; } }, [dies, v.way, +v.rot, v.growing]);
  // While it opens a page asks for more pictures than a slow card can draw, and it works on what is left of them for a dozen seconds.
  await page.waitForTimeout(v.growing ? 500 : 25000);
  const read = () => page.evaluate(() => ({ ...window.busy, now: performance.now() })), before = await read();
  await page.waitForTimeout(+v.open * 1000);
  const after = await read(), renderer = await page.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl2'); return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL); });
  await page.close();
  await rm(at);
  const has = (what) => after[what] - before[what], seconds = has('now') / 1000, round = (n) => +n.toFixed(2);
  return { renderer, row: { size: name, subject, medium, refresh, plants: round(has('plant') / seconds), airs: round(has('sky') / seconds), plant: round(has('plantTime') / has('plant')), air: round(has('skyTime') / has('sky')), busy: round((has('plantTime') + has('skyTime')) / seconds / 10), load: +loadavg()[0].toFixed(1) } };
}

const { chromium } = await import('playwright-core');
const browser = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }), headless: true, args: v.card ? ['--use-angle=vulkan'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
if (v.open) try {
  const rows = [];
  let renderer;
  for (const { name } of sizes) for (const refresh of v.screen.split(',').map(Number)) for (const subject of v.subject.split(',')) for (const medium of (v.medium || (dies ? 'living,storybook,pixel' : 'living,storybook,pixel,cloud')).split(',')) {
    const found = await standing(browser, { name, subject, medium, refresh });
    renderer = found.renderer; rows.push(found.row); console.log(JSON.stringify(found.row));
  }
  // `plants` and `airs` are pictures a second, `plant` and `air` milliseconds the card takes for one, `busy` percent of every second.
  if (v.out) { await mkdir(dirname(v.out), { recursive: true }); await writeFile(v.out, JSON.stringify({ renderer, chrome: browser.version(), seconds: +v.open, growing: v.growing, night: +v.night, rows }, null, 1) + '\n'); }
  console.log(renderer); console.table(rows);
} finally { await browser.close(); } else try {
  const page = await browser.newPage({ viewport: { width: sizes[0].width, height: sizes[0].height } }), errors = [], rows = [];
  let renderer;
  page.setDefaultTimeout(600000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => console.log(m.text()));
  await page.exposeFunction('load', () => +loadavg()[0].toFixed(1));
  const js = (await readFile(file(names.element))).toString('base64'), devtools = await page.context().newCDPSession(page);
  for (const { name, width, height } of sizes) for (const slow of v.slow.split(',').map(Number)) {
    await devtools.send('Emulation.setCPUThrottlingRate', { rate: slow });
    const found = await page.evaluate(pictures, { js, width, height, frames: +v.frames, subjects: v.subject.split(','), mediums: (v.medium || (dies ? 'living,storybook,pixel' : 'living,storybook,pixel,cloud')).split(','), night: +v.night, rot: dies ? +v.rot : null, way: v.way });
    renderer = found.renderer;
    rows.push(...found.rows.map((row) => ({ size: name, slow, ...row })));
  }
  await devtools.send('Emulation.setCPUThrottlingRate', { rate: 1 });

  console.log('Resting');
  // The whole page with a grown plant and no wind, left alone.
  await page.addInitScript(() => {
    window.count = { frames: 0, draws: 0, open: 0 };
    const ask = requestAnimationFrame, gl = WebGL2RenderingContext.prototype;
    window.requestAnimationFrame = (f) => { count.frames++; count.open++; return ask((now) => { count.open--; f(now); }); };
    for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) { const real = gl[name]; gl[name] = function (...all) { count.draws++; real.apply(this, all); }; }
  });
  await page.goto(pathToFileURL(file(names.page)).href);
  if (dies) {
    await page.waitForFunction(() => document.getElementById('plant').ways.length);
    // The page gives every moment of a death a wind of its own, so that is stilled last. Before its first moment a death would begin by itself.
    await page.evaluate(([rot, way]) => { const it = document.getElementById('plant'); it.growth = 1; if (way) it.way = way; it.rot = rot || 1; it.wind = 0; }, [+v.rot, v.way]);
  } else {
    await page.locator('#wind input').fill('0');
    await page.evaluate(() => { const it = document.getElementById('plant'); it.pause(); it.growth = 1; });
  }
  // It rests once nobody has a frame on order.
  await page.waitForFunction(() => window.count.draws > 0 && window.count.open === 0, null, { polling: 250 });
  const resting = await page.evaluate(async () => { const before = { ...count }; await new Promise((done) => setTimeout(done, 2000)); return { frames: count.frames - before.frames, draws: count.draws - before.draws }; });
  if (errors.length) throw new Error(errors.join('\n'));
  const all = { size: v.size, renderer, chrome: browser.version(), frames: +v.frames, bytes, resting, rows };
  if (v.out) { await mkdir(dirname(v.out), { recursive: true }); await writeFile(v.out, JSON.stringify(all, null, 1) + '\n'); }
  console.log(JSON.stringify({ ...all, rows: undefined }, null, 1));
  console.table(rows);
  if (resting.frames || resting.draws) throw new Error('Something is drawn while nothing moves.');
} finally { await browser.close(); }
