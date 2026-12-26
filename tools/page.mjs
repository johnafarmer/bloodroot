// Puts the page together: one file with its letters, its style and everything it runs, so that it opens from a disk without a network.
// Its content policy names the very styles and scripts it holds and allows nothing else, no network either. A server can send the same line as a header.
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..'), read = (path, how = 'utf8') => readFile(join(root, path), how);
let css = await read('web/page/page.css');
for (const [whole, name] of css.matchAll(/url\((bellota[^)]+)\)/g)) css = css.replace(whole, `url(data:font/woff2;base64,${await read(`web/page/${name}`, 'base64')})`);
const js = (await read('dist/page.js')).replaceAll('</script', '<\\/script');
const light = (await read('web/page/light.js')).replace(/^\s*\/\/.*\n/gm, '');
let page = (await read('web/page/index.html')).replace('/* page.css */', () => css.replace(/\n\s*/g, ' ')).replace('/* light.js */', () => light);

const sum = (text) => `'sha256-${createHash('sha256').update(text).digest('base64')}'`, inside = (tag) => [...page.matchAll(new RegExp(`<${tag}(?: type="module")?>([\\s\\S]*?)</${tag}>`, 'g'))].map(([, text]) => sum(text)).join(' ');
const styles = inside('style');
page = page.replace('/* page.js */', () => js);
// The element brings one style of its own into its shadow.
const look = (await read('web/bloodroot.js')).match(/^const LOOK = '([^'\\]+)';$/m)?.[1], charset = '<meta charset="utf-8">\n';
if (!look || page.split(charset).length !== 2) throw new Error('The policy needs LOOK in web/bloodroot.js on one line, and one charset in web/page/index.html.');
const policy = `default-src 'none'; script-src ${inside('script')} 'wasm-unsafe-eval'; style-src ${styles} ${sum(look)}; font-src data:; img-src data:; base-uri 'none'; form-action 'none'`;
page = page.replace(charset, () => `${charset}<meta http-equiv="Content-Security-Policy" content="${policy}">\n`);
// The license and the notices travel with both files. No browser runs or follows plain text.
const notices = `${(await read('LICENSE')).trim()}\n\n${(await read('THIRD-PARTY-NOTICES.md')).trim()}`, letters = (await read('web/page/OFL.txt')).trim();
await writeFile(join(root, 'dist/bloodroot.html'), page.replace('</body>', () => `<script type="text/plain" id="license">\n${notices}\n\n${letters}\n</script>\n</body>`));
await writeFile(join(root, 'dist/bloodroot.js'), `${await read('dist/bloodroot.js')}/*!\n${notices}\n*/\n`);
