// Puts the page of a dying plant together: one file with its letters, its style and everything it runs, so that it opens from a disk without a network. build.sh runs it.
// It carries the same kind of content policy as the green page: what it holds and nothing else. Before that it asks the source in dist/rot how much dies at each moment.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { WORDS } from '../web/rot/words.js';

const root = join(import.meta.dirname, '..'), read = (path, how = 'utf8') => readFile(join(root, path), how);

// The program that counts is a guest in the copy of the source, so the green packages never hear of it.
const copy = join(root, 'dist/rot');
await rm(join(copy, 'toll'), { recursive: true, force: true });
await cp(join(root, 'web/rot/toll'), join(copy, 'toll'), { recursive: true });
await writeFile(join(copy, 'workspace.blood'), (await read('workspace.blood')).replace('"view",', '"view", "toll",'));
const tolls = JSON.stringify(JSON.parse(execFileSync('blood', ['run', 'toll'], { cwd: copy, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] })));

let css = await read('web/rot/page.css');
for (const [whole, name] of css.matchAll(/url\(\.\.\/page\/(bellota[^)]+)\)/g)) css = css.replace(whole, `url(data:font/woff2;base64,${await read(`web/page/${name}`, 'base64')})`);
const js = (await read('dist/rot/dist/page.js')).replaceAll('</script', '<\\/script'), light = (await read('web/rot/light.js')).replace(/^\s*\/\/.*\n/gm, '');
let page = (await read('web/rot/index.html')).replace(/\{(\w+)\}/g, (_, name) => { if (typeof WORDS[name] !== 'string') throw new Error(`web/rot/words.js has no ${name}.`); return WORDS[name]; });
page = page.replace('/* page.css */', () => css.replace(/\n\s*/g, ' ')).replace('/* light.js */', () => light).replace('/* tolls */', () => tolls);

const sum = (text) => `'sha256-${createHash('sha256').update(text).digest('base64')}'`, look = (await read('web/bloodroot.js')).match(/^const LOOK = '([^'\\]+)';$/m)?.[1], charset = '<meta charset="utf-8">\n';
if (!look || page.split(charset).length !== 2) throw new Error('The policy needs LOOK in web/bloodroot.js on one line, and one charset in web/rot/index.html.');
const style = page.match(/<style>([\s\S]*?)<\/style>/)[1];
page = page.replace(charset, () => `${charset}<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src ${sum(light)} ${sum(js)} 'wasm-unsafe-eval'; style-src ${sum(style)} ${sum(look)}; font-src data:; img-src data:; base-uri 'none'; form-action 'none'">\n`);
// The license and the notices travel with both files. No browser runs or follows plain text.
const notices = `${(await read('LICENSE')).trim()}\n\n${(await read('THIRD-PARTY-NOTICES.md')).trim()}`, letters = (await read('web/page/OFL.txt')).trim();
await writeFile(join(root, 'dist/blood-rot.html'), page.replace('/* page.js */', () => js).replace('</body>', () => `<script type="text/plain" id="license">\n${notices}\n\n${letters}\n</script>\n</body>`));
await writeFile(join(root, 'dist/bloodroot-rot.js'), `${await read('dist/bloodroot-rot.js')}/*!\n${notices}\n*/\n`);
