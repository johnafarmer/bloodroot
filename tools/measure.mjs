// Measures what README.md says: how much is delivered, how long a picture takes, and that nothing is drawn when nothing moves. Needs `bash build.sh` first.
//   node tools/measure.mjs --card --out out/measure.json   on the graphics card, after everybody who asked for it before
//   node tools/measure.mjs --card --subject field --size 390x844@3 --slow 4,6   as large as a phone's canvas, with the processor slowed so many times. It is no phone.
//   node tools/measure.mjs --frames 2                      on the processor, to see that it works. Its times mean nothing, but for `own`.
//   node tools/measure.mjs --rot 0.5 --way dry             a plant at that moment of its death, and one that dies picture by picture, with the build that knows rot
// `own` is the time in one call that draws: Blood's work and the calls it makes. `load` is how much the whole machine had to do just then.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { loadavg } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { gzipSync } from 'node:zlib';

if (process.argv.includes('--card') && !process.env.CARD_HELD) {
  const { status } = spawnSync('flock', ['/tmp/bloodroot-card.lock', process.execPath, ...process.argv.slice(1)], { stdio: 'inherit', env: { ...process.env, CARD_HELD: '1' } });
  process.exit(status ?? 1);
}
const { values: v } = parseArgs({ options: { frames: { type: 'string', default: '90' }, out: { type: 'string', default: '' }, size: { type: 'string', default: '1280x720' }, slow: { type: 'string', default: '1' }, subject: { type: 'string', default: 'vine,stump,field' }, card: { type: 'boolean', default: false }, rot: { type: 'string', default: '' }, way: { type: 'string', default: '' } } });
const dies = v.rot !== '' || v.way !== '', names = dies ? { page: 'blood-rot.html', element: 'bloodroot-rot.js', wasm: 'rot/dist/bloodroot.wasm' } : { page: 'bloodroot.html', element: 'bloodroot.js', wasm: 'bloodroot.wasm' };
const root = join(import.meta.dirname, '..'), file = (name) => join(root, 'dist', name);
// A canvas of 390x844@3 has as many points as the element in web/bloodroot.js gives it there.
const sizes = v.size.split(',').map((name) => { const [width, height, fine = 1] = name.split(/[x@]/).map(Number), by = Math.min(fine, 2, Math.sqrt(2.6e6 / (width * height))); return { name, width: Math.round(width * by), height: Math.round(height * by) }; });
const bytes = {};
for (const [name, path] of Object.entries(names)) bytes[name] = gzipSync(await readFile(file(path)), { level: 9 }).length;
// What of the element is neither the WebAssembly nor Stage's carrier.
const alone = (entry) => gzipSync(execFileSync('bun', ['build', entry, '--target', 'browser', '--format', 'esm', '--minify', '--external', '*/stage.js', '--external', '*/dist/bloodroot.txt'], { cwd: root }), { level: 9 }).length;
bytes.elementScript = alone('web/bloodroot.js');
bytes.pageScript = alone('web/page/page.js');

/** Runs in the page: every picture is finished by the card before the next begins. */
async function pictures({ js, width, height, frames, subjects, rot, way }) {
  const { plant, decay } = await import('data:text/javascript;base64,' + js), rows = [], breath = () => new Promise(requestAnimationFrame), mark = (sorted, part) => +sorted[Math.min(Math.ceil(sorted.length * part), sorted.length) - 1].toFixed(2);
  let renderer;
  for (const subject of subjects) {
    const canvas = document.createElement('canvas'), it = await plant(canvas, subject, 1), { gl } = it.card, times = [], own = [];
    document.body.replaceChildren(canvas);
    renderer = gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
    it.size(width, height); it.wind(0.5);
    const death = rot === null ? null : decay(it);
    let clock = 0;
    for (const [medium, dying] of ['living', 'storybook', 'pixel'].flatMap((m) => (death ? [[m, false], [m, true]] : [[m, false]]))) {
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

const { chromium } = await import('playwright-core');
const browser = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }), headless: true, args: v.card ? ['--use-angle=vulkan'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: sizes[0].width, height: sizes[0].height } }), errors = [], rows = [];
  let renderer;
  page.setDefaultTimeout(600000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => console.log(m.text()));
  await page.exposeFunction('load', () => +loadavg()[0].toFixed(1));
  const js = (await readFile(file(names.element))).toString('base64'), devtools = await page.context().newCDPSession(page);
  for (const { name, width, height } of sizes) for (const slow of v.slow.split(',').map(Number)) {
    await devtools.send('Emulation.setCPUThrottlingRate', { rate: slow });
    const found = await page.evaluate(pictures, { js, width, height, frames: +v.frames, subjects: v.subject.split(','), rot: dies ? +v.rot : null, way: v.way });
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
