<p align="center">
  <a href="https://bloodroot.johnf.work/"><img src="docs/images/cover.webp" width="100%" alt="The word BLOODROOT, grown from old wood, climbing leaves and purple flowers on a mossy bank at night. From left to right it turns from living plants into a storybook drawing and then into pixel art."></a>
</p>

<h2 align="center"><a href="https://bloodroot.johnf.work/">Grow one in your browser</a></h2>

<h3 align="center">Plants that grow live and change where you tap.</h3>

<p align="center">Written in the Blood programming language, Bloodroot grows a vine, a stump and a meadow live in your browser, in three mediums: living, storybook and pixel art.</p>

<p align="center">It is shared under MIT so you can take it apart, make your own Blood visuals, and put something new out there.</p>

## One vine, three mediums

![The same climbing vine three times on dark green: with wet leaves and soft light, in ink and watercolor, and in large square pixels. Every leaf and flower stands in the same place.](docs/images/mediums.webp)

Tap a plant to change its medium where you touch it. The change runs along the sap through stem, branches and leaves. Grow a vine, a stump that comes back to life or one blade of grass that becomes a meadow, and step through any moment of its life, forwards or backwards.

To try it, open [the page](https://bloodroot.johnf.work/) in a browser with WebGL2. It opens at night, and the small moon at the top right turns on daylight.

To keep it, open [its file](dist/bloodroot.html), press **Download raw file** and open the saved file. The whole page is one file, 166 KB with gzip, and needs no network.

## Put one on a page

Download [`dist/bloodroot.js`](dist/bloodroot.js), a file of 132 KB with gzip that needs WebGL2 and no network, and put it beside your page to add a growing plant:

```html
<script type="module" src="bloodroot.js"></script>
<blood-root subject="vine" medium="living" autoplay></blood-root>
```

The plant is as large as its box, and your page shows through wherever nothing grows. Several can stand on one page. The CSS padding of the element is room the plant keeps out of, though a leaf may hang into it.

| Attribute | Says |
| --- | --- |
| `subject` | `vine`, `stump` or `field`, which is the meadow |
| `seed` | A whole number. The same number is the same plant everywhere. |
| `medium` | `living`, `storybook` or `pixel`. Setting it later turns the whole plant at once. |
| `growth` | The moment of its life, 0 to 1 |
| `autoplay`, `seconds` | It grows by itself once it is seen, and how long that takes: 16 if nothing is said |
| `wind` | 0 for still air to 1 for a gale |

Every attribute has a property of the same name, and a script can ask for more:

| Script | Does |
| --- | --- |
| `play()`, `pause()`, `playing` | Grows it from where it is, or anew when it is grown |
| `change('pixel', event)` | Runs a change of medium through the plant from a pointer event, or any `{ clientX, clientY }` |
| `change('pixel')` | Runs it from the root |
| `turn(yaw, pitch)`, `turned` | Turns it, in radians |
| `flush(from, to)` | How much comes to life between two moments, 1 for the average |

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

## Build it

You need Linux on x86-64, [Blood](https://github.com/anomalyco/blood) 0.0.22, Clang and `wasm-ld` 19 or newer, [Bun](https://bun.sh) and Node 24 or newer. This gets exactly that Blood, with its own installer:

```sh
curl -fsSL https://raw.githubusercontent.com/anomalyco/blood/v0.0.22/tools/install/install.sh | sh -s -- --version 0.0.22 && export PATH="$HOME/.blood/bin:$PATH"
```

Then, in a copy of this repository:

```sh
bash build.sh
```

That writes `dist/bloodroot.js`, `dist/bloodroot.html` and `dist/bloodroot.wasm`. The ones here were built the same way.

| To | Do |
| --- | --- |
| Check and test the Blood | `blood check` and `blood test` |
| Get what the pictures need | `pnpm install` |
| Draw a plant at several moments | `node tools/sheet.mjs --subject vine --medium living,pixel --at 0.1,0.4,1 --out out/vine.png` |
| Photograph the page in use | `node tools/look.mjs --size 390x844 --do 'grow 0.7; tap 0.5 0.4; wait 2' --out out/phone.png` |

The pictures use Chrome. `CHROME` names another browser of its family.

## How it works

- **A plant is grown once.** Every part remembers when it was born and how far along the sap it is from the root. Any moment is drawn straight from that, so going back is as easy as going on.
- **Bodies know no medium.** Vertex programs turn the plant into surfaces, and each medium paints the same surfaces its own way. A change of medium is a distance along the sap.
- **Blood decides, and the page carries out.** Plants, camera, wind, touch and the programs for the graphics card are written in Blood and run as WebAssembly. The JavaScript hands over what a person does.

[SHAPE.md](SHAPE.md) is the contract between the parts.

## Make your own

Bloodroot is open source so anyone can see how it works, adapt it to their own ideas, and share custom Blood visuals. Hopefully it helps somebody put one more thing into the world.

Start in `growth/` for another plant, or in `medium/` to paint surfaces from `body/surface.blood` in another medium. For something else entirely, keep `view/doors.blood` and `web/` for the canvas and write new Blood behind them. Point an agent at this repository and [SHAPE.md](SHAPE.md) to build yours.

## What is early

- Three plants and three mediums are here so far, and no phone has been measured yet.
- Attribute, script and event names may still change.
- The Blood programming language is young.

## License

MIT License, Copyright (c) 2026 John Farmer. The text is in [LICENSE](LICENSE). What comes from others keeps its own license, in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md). The built files carry all of it at their end.

## Same blood

<p align="center">
  <a href="https://github.com/johnafarmer/blood-vessel"><img src="https://raw.githubusercontent.com/johnafarmer/blood-vessel/main/docs/images/cover.webp" width="36%" alt="BLOOD VESSEL in gold letters over a dark red sea, seen from behind the bone wheel of a ship under veined, skin-like sails. Opens its page."></a>
  <a href="https://github.com/johnafarmer/blood-alert"><img src="https://raw.githubusercontent.com/johnafarmer/blood-alert/main/docs/images/banner.jpg" width="61%" alt="BLOOD ALERT in bone letters splashed with red blood, which falls in drops to a still, dark pool that mirrors them. Opens its page."></a>
</p>
