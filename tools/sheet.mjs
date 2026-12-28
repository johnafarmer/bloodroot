// Draws contact sheets without a window, to judge a plant by looking at it. Needs `bash build.sh` first.
// CHROME names another browser than the installed one. It draws on the processor, so it never waits. --card draws on the graphics card instead, after everybody who asked for it before.
//   node tools/sheet.mjs --subject vine --medium living,storybook,pixel --at 0.1,0.3,0.6,1 --out out/vine.png
//   --change pixel --from 0.1,0.2   starts a change of medium at that point (-1 to 1, up positive), or at the root without --from
//   --clock 1.5   seconds of wind, and of the change, before the picture. Several make a row each.
//   --rot 0,0.2,0.4,1   goes on into its death at growth 1, or at each --at. --way dry names the way, --touch 0.1,0.2 the point it starts from. Needs the build that knows rot.
//   --night 1   how much of it is night, for a meadow and for clouds
//   --yaw 0.4 --pitch 0.1 --wind 0.3 --size 640x640 --seed 1 --back '#e9efe2'
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { parseArgs } from 'node:util';

if (process.argv.includes('--card') && !process.env.CARD_HELD) {
  const { status } = spawnSync('flock', ['/tmp/bloodroot-card.lock', process.execPath, ...process.argv.slice(1)], { stdio: 'inherit', env: { ...process.env, CARD_HELD: '1' } });
  process.exit(status ?? 1);
}
const text = (fallback) => ({ type: 'string', default: fallback });
const { values: v } = parseArgs({ options: {
  subject: text('vine'), medium: text('living'), at: text(''), rot: text(''), way: text(''), touch: text(''), out: text('out/sheet.png'), change: text(''), from: text(''), clock: text('0'),
  yaw: text('0'), pitch: text('0'), wind: text('0.25'), night: text('0'), size: text('480x480'), seed: text('1'), back: text('#e9efe2'), card: { type: 'boolean', default: false } } });
const root = join(import.meta.dirname, '..'), [width, height] = v.size.split('x').map(Number), numbers = (s) => s.split(',').map(Number);
const dies = v.rot !== '' || v.way !== '', lives = numbers(v.at || (dies ? '1' : '0.05,0.2,0.4,0.6,0.8,1')), deaths = v.rot ? numbers(v.rot) : dies ? [0, 0.2, 0.4, 0.6, 0.8, 1] : [0];
const { chromium } = await import('playwright-core');
const browser = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }), headless: true, args: v.card ? ['--use-angle=vulkan'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const js = await readFile(join(root, dies ? 'dist/bloodroot-rot.js' : 'dist/bloodroot.js'));
  const cells = v.medium.split(',').flatMap((medium) => numbers(v.clock).map((clock) => lives.flatMap((at) => deaths.map((rot) => ({ medium, clock, at, rot })))));
  const png = await page.evaluate(async ({ js, cells, v, width, height, from, touch }) => {
    const { plant, decay, moon } = await import('data:text/javascript;base64,' + js);
    const canvas = document.createElement('canvas'), sheet = document.createElement('canvas'), it = await plant(canvas, v.subject, +v.seed);
    if (!it) throw new Error('No WebGL2 with floating-point color here.');
    const death = decay?.(it);
    if (moon) moon.night = +v.night;
    if (v.way && !death.names.includes(v.way)) throw new Error(`There is no way called ${v.way}, only ${death.names.join(', ')}.`);
    it.size(width, height); it.wind(+v.wind); it.turn(+v.yaw, +v.pitch);
    sheet.width = width * cells[0].length; sheet.height = height * cells.length;
    const pen = sheet.getContext('2d');
    pen.fillStyle = v.back; pen.fillRect(0, 0, sheet.width, sheet.height);
    cells.forEach((row, y) => row.forEach(({ medium, clock, at, rot }, x) => {
      if (death) { if (touch) { death.rot(0, v.way); it.draw(at, 0); death.from(...touch, at); } death.rot(rot, v.way); }
      it.medium(medium); it.draw(at, 0);
      if (v.change) { if (from) it.change(v.change, ...from, at); else it.changeFromRoot(v.change); }
      it.draw(at, clock);
      pen.drawImage(canvas, x * width, y * height);
    }));
    if (it.card.problems.length) throw new Error(JSON.stringify(it.card.problems));
    const gl = canvas.getContext('webgl2'), error = gl.getError();
    if (error) throw new Error(`WebGL error ${error}`);
    return sheet.toDataURL(v.out.endsWith('.jpg') ? 'image/jpeg' : 'image/png', 0.86).split(',')[1];
  }, { js: js.toString('base64'), cells, v, width, height, from: v.from ? numbers(v.from) : null, touch: v.touch ? numbers(v.touch) : null });
  if (errors.length) throw new Error(errors.join('\n'));
  await mkdir(dirname(v.out), { recursive: true });
  await writeFile(v.out, Buffer.from(png, 'base64'));
  console.log(v.out);
} finally { await browser.close(); }
