// Draws frames that follow each other and says what changed between neighbors, to see flicker and ripple that no still shows. Needs `bash build.sh` first. CHROME works as in sheet.mjs.
//   node tools/steady.mjs --subject vine,field --medium storybook,pixel --case breath,wind,grow --out out/steady
// Cases: `still` nothing moves, `breath` a wind too weak to move anything, `wind` the page's own, `grow` in still air, `page` in wind as well, as the page plays it, `grown` the same with the camera held (not for the field),
// `camera` the camera alone: it draws back from a plant and goes round the field.
//   --rot 0.4 --way dry   draws a plant at that moment of its death, with the build that knows rot. The case `die` goes on from there at the pace of the element.
//   --build a.js,b.js   draws each of these builds and counts the points in which the later ones differ from the first
//   --night 1   how much of it is night, for a meadow and for clouds
//   --crop 0.4,0.3,0.2,0.2   the part of the picture on the sheets, as x, y, width and height from 0 to 1. --sheet 6 frames go on one, with what changed since the one before under each.
//   --clip             also writes every case as an MP4, which needs ffmpeg
// The numbers, in percent of the points the plant covers, and in pixel art of its squares:
//   `changed`  another color than in the frame before
//   `itself`   its color was nowhere near in the frame before, or its old one is nowhere near now, so nothing can have moved there
//   `back`     it changed, and has a color again that it lost less than a third of a second ago
import { spawnSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { loadavg } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright-core';

const text = (fallback) => ({ type: 'string', default: fallback }), root = join(import.meta.dirname, '..');
const { values: v } = parseArgs({ options: {
  build: text(''), rot: text(''), way: text(''), subject: text('vine,stump,field'), medium: text(process.argv.some((a) => a === '--rot' || a === '--way') ? 'storybook,pixel' : 'storybook,pixel,cloud'), night: text('0'), case: text('breath,wind,grow,camera'), at: text('0.6'), frames: text('24'), fps: text('30'),
  size: text('640x720'), seed: text('1'), wind: text('0.25'), crop: text('0.35,0.35,0.3,0.3'), sheet: text('6'), out: text('out/steady'), back: text('#22302b'), clip: { type: 'boolean', default: false } } });
const list = (s) => s.split(','), [width, height] = v.size.split('x').map(Number);

/** Runs in the page: draws one case and compares its frames. */
async function run({ js, before, subject, medium, how, v, width, height }) {
  const { plant, decay, moon } = await import('data:text/javascript;base64,' + js), fps = +v.fps, many = +v.frames, still = !['wind', 'breath', 'page'].includes(how);
  const canvas = document.createElement('canvas'), it = await plant(canvas, subject, +v.seed), death = decay?.(it), flat = new OffscreenCanvas(width, height), pen = flat.getContext('2d', { willReadFrequently: true });
  const at = subject === 'field' && how === 'camera' ? 1 : ['grow', 'grown', 'page', 'camera'].includes(how) ? +v.at : 1;
  if (moon) moon.night = +v.night;
  it.size(width, height); it.medium(medium); it.wind(still ? 0 : how === 'breath' ? 1e-5 : +v.wind); it.room(0, 0, 1, 1);
  const frames = [], life = (n) => (['grow', 'grown', 'page'].includes(how) ? at + n / fps / 16 : at);
  let high = 1, low = 0;
  const [, half, , , foot] = it.scene(at);
  for (let n = 0; n < many; ++n) {
    if (how === 'grown') for (let k = 0; k < 12; ++k) { const s = it.scene(life(n)); high *= s[1] / half; low += foot - s[4]; it.room(0, low, high, high); }
    if (how === 'camera') { if (subject === 'field') it.turn(n * 0.002, 0); else it.room(0, 0, 1 - n * 0.0012, 1 - n * 0.0012); }
    death?.rot(+v.rot + (how === 'die' ? n / fps / 16 : 0), v.way);
    it.draw(life(n), 2 + n / fps);
    pen.fillStyle = v.back; pen.fillRect(0, 0, width, height); pen.drawImage(canvas, 0, 0);
    frames.push(pen.getImageData(0, 0, width, height));
  }
  if (it.card.problems.length) throw new Error(JSON.stringify(it.card.problems));
  // Pixel art is compared square by square, everything else point by point.
  const side = medium === 'pixel' ? Math.max(Math.round(height / 168), 2) : 1, wide = Math.floor(width / side), tall = Math.floor(height / side), reach = side > 1 ? 1 : 3;
  const put = (d) => { const ox = Math.floor((width % side) / 2), oy = height - Math.floor((height % side) / 2) - tall * side, o = new Uint32Array(wide * tall), all = new Uint32Array(d.data.buffer); for (let y = 0; y < tall; ++y) for (let x = 0; x < wide; ++x) o[y * wide + x] = all[(oy + y * side + (side >> 1)) * width + ox + x * side + (side >> 1)]; return o; };
  const cells = frames.map(put), far = (a, b) => Math.max(Math.abs((a & 255) - (b & 255)), Math.abs((a >> 8 & 255) - (b >> 8 & 255)), Math.abs((a >> 16 & 255) - (b >> 16 & 255))) > 24;
  pen.fillStyle = v.back; pen.fillRect(0, 0, 1, 1);
  const empty = new Uint32Array(pen.getImageData(0, 0, 1, 1).data.buffer)[0], sum = { covered: 0, changed: 0, itself: 0, back: 0 }, marks = [new Uint8Array(wide * tall)];
  const near = (c, here, x, y) => { for (let j = Math.max(y - reach, 0); j <= Math.min(y + reach, tall - 1); ++j) for (let i = Math.max(x - reach, 0); i <= Math.min(x + reach, wide - 1); ++i) if (!far(c, here[j * wide + i])) return true; return false; };
  for (let n = 1; n < many; ++n) {
    const a = cells[n - 1], b = cells[n], mark = new Uint8Array(wide * tall);
    for (let y = 0; y < tall; ++y) for (let x = 0; x < wide; ++x) {
      const i = y * wide + x;
      if (a[i] !== empty || b[i] !== empty) ++sum.covered;
      if (!far(a[i], b[i])) continue;
      const alone = !near(b[i], a, x, y) || !near(a[i], b, x, y);
      mark[i] = alone ? 2 : 1; ++sum.changed; sum.itself += alone;
      for (let k = 2; k <= fps / 3 && k <= n; ++k) if (!far(cells[n - k][i], b[i])) { ++sum.back; break; }
    }
    marks.push(mark);
  }
  let differs = 0;
  if (before) frames.forEach((f, n) => { const a = new Uint32Array(f.data.buffer), b = new Uint32Array(window.first[n].data.buffer); for (let i = 0; i < a.length; ++i) differs += a[i] !== b[i]; }); else window.first = frames;
  // One sheet: the frames, and under each what changed since the one before: grey where something may have moved, red where nothing can have.
  const [cx, cy, cw, ch] = v.crop.split(',').map((s, i) => Math.round(+s * (i % 2 ? height : width))), shown = Math.min(+v.sheet, many), sheet = new OffscreenCanvas(cw * shown, ch * 2), on = sheet.getContext('2d');
  const oy = height - Math.floor((height % side) / 2) - tall * side, ox = Math.floor((width % side) / 2);
  for (let n = 0; n < shown; ++n) {
    on.putImageData(frames[n], n * cw - cx, -cy, cx, cy, cw, ch);
    pen.fillStyle = '#111'; pen.fillRect(0, 0, width, height);
    marks[n].forEach((m, i) => { if (m) { pen.fillStyle = m > 1 ? '#ff3b30' : '#8b9aa5'; pen.fillRect(ox + i % wide * side, oy + Math.floor(i / wide) * side, side, side); } });
    on.drawImage(flat, cx, cy, cw, ch, n * cw, ch, cw, ch);
  }
  const png = async (c) => { const b = new Uint8Array(await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
  const clip = [];
  if (v.clip) for (const f of frames) { pen.putImageData(f, 0, 0); clip.push(await png(flat)); }
  const part = (n) => +(100 * n / Math.max(sum.covered, 1)).toFixed(2);
  it.card.gl.getExtension('WEBGL_lose_context')?.loseContext();
  return { changed: part(sum.changed), itself: part(sum.itself), back: part(sum.back), ...(before ? { differs } : {}), sheet: await png(sheet), clip };
}

const browser = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }), headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  await mkdir(v.out, { recursive: true });
  const builds = await Promise.all(list(v.build || join(root, v.rot || v.way ? 'dist/bloodroot-rot.js' : 'dist/bloodroot.js')).map((path) => readFile(path, 'base64'))), all = [];
  for (const subject of list(v.subject)) for (const medium of list(v.medium)) for (const how of list(v.case)) {
    if (subject === 'field' && how === 'grown') continue;
    const page = await browser.newPage();
    for (const [b, js] of builds.entries()) {
      const { sheet, clip, ...found } = await page.evaluate(run, { js, before: b > 0, subject, medium, how, v, width, height }), name = `${subject}-${medium}-${how}${builds.length > 1 ? `-${b + 1}` : ''}`;
      await writeFile(join(v.out, `${name}.png`), Buffer.from(sheet, 'base64'));
      if (clip.length) {
        const { status, stderr } = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', v.fps, '-c:v', 'png', '-i', '-', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', join(v.out, `${name}.mp4`)], { input: Buffer.concat(clip.map((c) => Buffer.from(c, 'base64'))) });
        if (status) throw new Error(`ffmpeg: ${stderr}`);
      }
      all.push({ name, ...found, load: +loadavg()[0].toFixed(1) });
      console.log(JSON.stringify(all.at(-1)));
    }
    await page.close();
  }
  await writeFile(join(v.out, 'numbers.json'), JSON.stringify(all, null, 1) + '\n');
} finally { await browser.close(); }
