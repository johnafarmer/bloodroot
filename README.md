<p align="center">
  <a href="https://bloodroot.johnf.work/"><img src="docs/images/cover.webp" width="100%" alt="The word BLOODROOT, grown from old wood, climbing leaves and purple flowers on a mossy bank at night. From left to right it turns from living plants into a storybook drawing and then into pixel art."></a>
</p>

<h2 align="center"><a href="https://bloodroot.johnf.work/">Grow one in your browser</a></h2>

<h3 align="center">Plants that grow live and change where you tap.</h3>

<p align="center">Written in the Blood programming language, Bloodroot grows a vine, a stump and a meadow live in your browser, in four mediums: living, storybook, pixel art and cloud. Any plant can also go on past the flower into <a href="https://bloodroot.johnf.work/rot">Blood Rot</a>, where four deaths leave something else alive.</p>

<p align="center">It is shared under MIT so you can take it apart, make your own Blood visuals, and put something new out there.</p>

## Two films

<p align="center">
  <a href="https://videos.johnf.work/bloodroot/bloodroot.mp4"><picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/film-bloodroot-still.webp">
    <img src="docs/images/film-bloodroot.webp" width="44%" alt="Moments from the film Bloodroot, without sound. Blood splashes on bare soil and shoots up as a vine. A flower of blood opens, and the vine and then a tree stump turn from blood into green leaves and flowers. A tap turns one flower into pixels. At last the name BLOODROOT grows out of blood, its lower half into wood, leaves and violet flowers.">
  </picture></a>
  <a href="https://videos.johnf.work/bloodroot/blood-rot.mp4"><picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/film-bloodrot-still.webp">
    <img src="docs/images/film-bloodrot.webp" width="44%" alt="Moments from the film Blood Rot, without sound. One O of the name BLOODROOT turns to blood and falls. Moths of blood sit on a bare vine and go pale, red bells rise before the moon and turn violet, a hanging flower opens out of a dry skin, and mushrooms light up green. At last the name BLOOD ROT stands there in blood and pale wood, with moths, bells and glowing mushrooms on it.">
  </picture></a>
</p>

Watch them whole, with sound: **[Bloodroot](https://videos.johnf.work/bloodroot/bloodroot.mp4)** (39 seconds, 52 MB) and **[Blood Rot](https://videos.johnf.work/bloodroot/blood-rot.mp4)** (39 seconds, 50 MB). The plants and their deaths are Bloodroot's own. The blood, and some of what is seen up close, was made for the films.

## One vine, four mediums

![The same climbing vine four times on dark green: with wet leaves and soft light, in ink and watercolor, in large square pixels, and with clouds in place of its leaves. Every stem stands in the same place.](docs/images/mediums.webp)

Tap a plant to change its medium where you touch it. The change runs along the sap through stem, branches and leaves. Grow a vine, a stump that comes back to life or one blade of grass that becomes a meadow, and step through any moment of its life, forwards or backwards.

In cloud, stems and wood stay real. Each leaf pales and shuts into its bud, and a wisp comes out and builds into a cloud. By day the clouds are white and sunlit. By night they are a storm, dark and silver at the crowns, with light rain and now and then a soft light from inside.

To try it, open [the page](https://bloodroot.johnf.work/) in a browser with WebGL2. It opens at night, and the small moon at the top right turns on daylight. In cloud, it turns the storm into a sunny day.

To keep it, open [its file](dist/bloodroot.html), press **Download raw file** and open the saved file. The whole page is one file, 219 KB with gzip, and needs no network.

## Blood Rot

After the flower, any plant can go on into its death, forwards or backwards, beginning where it is touched. At the end, something else lives on what is left.

- **In leaf again.** Leaves dry to lace and fall; moths rise with their veins for wings.
- **Slack water.** It drowns without water, turns to coral, and its flowers rise as bells.
- **The husk.** It dries to a clear skin, and one pale body climbs out.
- **Foxfire.** Taken from the root up, it ends in glowing mushrooms.

[![The same vine four times on dark slate, at the end of its four deaths: pale lace moths where its leaves were, pink coral with violet bells hanging over it, a clear brown skin with one pale body on its stem, and a bare stem with glowing mushrooms.](docs/images/rot.webp)](https://bloodroot.johnf.work/rot)

## Put one on a page

Download [`dist/bloodroot.js`](dist/bloodroot.js), a file of 183 KB with gzip that needs WebGL2 and no network, and put it beside your page to add a growing plant:

```html
<script type="module" src="bloodroot.js"></script>
<blood-root subject="vine" medium="living" autoplay></blood-root>
```

Open your page through a server, such as `python3 -m http.server`: from a file on the disk a browser does not load the script.

The plant is as large as its box, and your page shows through wherever nothing grows. Several can stand on one page. The CSS padding of the element is room the plant keeps out of, though a leaf may hang into it.

| Attribute | Says |
| --- | --- |
| `subject` | `vine`, `stump` or `field`, which is the meadow |
| `seed` | A whole number. The same number is the same plant everywhere. |
| `medium` | `living`, `storybook`, `pixel` or `cloud`. Setting it later turns the whole plant at once. |
| `growth` | The moment of its life, 0 to 1 |
| `autoplay`, `seconds` | It grows by itself once it is seen, and how long that takes: 16 if nothing is said |
| `wind` | 0 for still air to 1 for a gale |

Every attribute has a property of the same name, and a script can ask for more:

| Script | Does |
| --- | --- |
| `play()`, `pause()`, `playing` | Grows it from where it is, or anew when it is grown |
| `change('pixel', event)` | Runs a change of medium through the plant from a pointer event, or any `{ clientX, clientY }` |
| `change('pixel')` | Runs it from the root |
| `prepare('cloud')` | Gets clouds ready ahead of the first change to cloud, and answers a promise. Without it, that change starts about a second late. |
| `turn(yaw, pitch)`, `turned` | Turns it, in radians |
| `flush(from, to)` | How much comes to life between two moments, 1 for the average |

Clouds have a day and a night. Import `moon` from `bloodroot.js` and set `moon.night` from 0 (a sunny day) to 1 (a storm) for all plants on the page.

| Event | When |
| --- | --- |
| `growth` | The moment of its life has changed. `detail` is that moment. |
| `medium` | A change has gone through all of the plant. `detail` is the medium it is in now. |
| `sown` | A plant is there: at first, and after another subject or seed |
| `moment` | A picture has been drawn |

On your own page a tap changes nothing until you say what it should do. Put this below the plant:

```html
<script>
  const plant = document.querySelector('blood-root');
  plant.addEventListener('click', (e) => plant.change('storybook', e));
</script>
```

A press bends the plant, and a drag beside it turns it. A phone still scrolls over it. It draws nothing while nobody sees it or nothing moves.

With reduced motion the plant stands grown and still, and changes at once. There, an element without `autoplay` stays at growth 0 until `play()`, which then shows it grown and still.

A page with a strict content policy has to allow two things beside the file itself: `'wasm-unsafe-eval'` in `script-src`, and the element's one inline style in `style-src`, by its hash:

```text
'sha256-JZB6IIFatTK2M2PPcG+gv62QX/dt4t1eXHeSFAJ1WP0='
```

### Let one die

A page takes [`dist/bloodroot-rot.js`](dist/bloodroot-rot.js) in place of `bloodroot.js`, never both, and `way` is `dry`, `drowned`, `husk` or `foxfire`:

```html
<script type="module" src="bloodroot-rot.js"></script>
<blood-root subject="vine" growth="1" rot="0.4" way="dry"></blood-root>
```

That plant is held at 0.4 of its death. Put this below it, and it goes on dying by itself, and begins anew where it is touched:

```html
<script type="module">
  const plant = document.querySelector('blood-root');
  plant.decay();
  plant.addEventListener('click', (e) => plant.decay(e));
</script>
```

The file is 214 KB with gzip and holds everything above as well, except clouds. Whoever wants only the green side needs none of it. At `rot` 0 a plant is what it is without them.

| Attribute | Says |
| --- | --- |
| `rot` | The moment of its death, 0 to 1. It can begin at any `growth`. |
| `way` | How it dies. Without one it is `dry`. |

| Script | Does |
| --- | --- |
| `decay(event)` | Lets it die by itself in as many `seconds` as it grows, from a pointer event, or any `{ clientX, clientY }` |
| `decay()` | The same from wherever the way begins, or on from where it is |
| `rest()`, `rotting` | Stops it where it is, and whether it is dying by itself |
| `forget()` | Lets the death start where the way wants it again |
| `ways` | The names of all ways, once the plant is there |

The event `rot` says that the moment of its death has changed, and `detail` is that moment. With reduced motion `decay()` shows the end at once.

## Build it

You need Linux on x86-64, [Blood](https://github.com/anomalyco/blood) 0.0.22, Clang and `wasm-ld` 19 or newer, [Bun](https://bun.sh) and Node 24 or newer. This gets exactly that Blood, with its own installer:

```sh
curl -fsSL https://raw.githubusercontent.com/anomalyco/blood/v0.0.22/tools/install/install.sh | sh -s -- --version 0.0.22 && export PATH="$HOME/.blood/bin:$PATH"
```

Then, in a copy of this repository:

```sh
bash build.sh
```

That writes `dist/bloodroot.js`, `dist/bloodroot.html` and `dist/bloodroot.wasm`, and with rot `dist/bloodroot-rot.js` and `dist/blood-rot.html`. The ones here were built the same way.

| To | Do |
| --- | --- |
| Check and test the Blood | `blood check` and `blood test` |
| Get what the pictures need | `pnpm install` |
| Draw a plant at several moments | `node tools/sheet.mjs --subject vine --medium living,pixel --at 0.1,0.4,1 --out out/vine.png` |
| Draw a death at several moments | `node tools/sheet.mjs --subject vine --way dry --rot 0.2,0.5,1 --out out/rot.png` |
| Photograph the page in use | `node tools/look.mjs --size 390x844 --do 'grow 0.7; tap 0.5 0.4; wait 2' --out out/phone.png` |

The pictures use Chrome. `CHROME` names another browser of its family.

## How it works

- **A plant is grown once.** Every part remembers when it was born and how far along the sap it is from the root. Any moment is drawn straight from that, so going back is as easy as going on.
- **Bodies know no medium.** Vertex programs turn the plant into surfaces, and each medium paints the same surfaces its own way. A change of medium is a distance along the sap.
- **A cloud fills a space.** Light is followed through it, while the other three mediums paint the skin of the plant.
- **Blood decides, and the page carries out.** Plants, camera, wind, touch and the programs for the graphics card are written in Blood and run as WebAssembly. The JavaScript hands over what a person does.

[SHAPE.md](SHAPE.md) is the contract between the parts.

## Make your own

Bloodroot is open source so anyone can see how it works, adapt it to their own ideas, and share custom Blood visuals. Hopefully it helps somebody put one more thing into the world.

Start in `growth/` for another plant, or in `medium/` to paint surfaces from `body/surface.blood` in another medium. For something else entirely, keep `view/doors.blood` and `web/` for the canvas and write new Blood behind them. Point an agent at this repository and [SHAPE.md](SHAPE.md) to build yours.

One small file and one line make a way to rot of your own. [SHAPE.md](SHAPE.md#to-add-a-plant-a-medium-or-a-way-to-rot) shows how.

## What is early

- Three plants, four mediums and four deaths are here so far, and no phone has been measured yet.
- Attribute, script and event names may still change.
- The Blood programming language is young.

## License

MIT License, Copyright (c) 2026 John Farmer. The text is in [LICENSE](LICENSE). What comes from others keeps its own license, in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md). The built files carry all of it at their end.
