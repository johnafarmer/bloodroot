# The shape every part builds on

Seven packages, each needing only the ones above it.

| Package | Holds |
| --- | --- |
| `shade` | Programs for the graphics card, put together from named pieces of text. |
| `stage` | What Blood can ask of the graphics card. `web/stage.js` carries it out in WebGL2. |
| `growth` | Plants as plain data. It knows no graphics, so a film or a tool can use it alone. |
| `rot` | How a grown plant dies, as plain data too: one file for each way, and what they share. Only the builds that know rot use it. |
| `body` | Vertex programs that turn that data and one moment into surfaces, and the forces that move them. |
| `medium` | What a surface is painted with, and the pass that finishes the picture. |
| `view` | One plant on one canvas: camera, changes of medium, touch, and the doors a page calls. |

`web/` connects the doors to a canvas and to a page, and `tools/` draws, photographs and measures them.

## A grown plant

`growth.grow(subject, seed)` answers a `Plant`, computed once and never stepped.

- **Axes** are stems, tendrils, roots and trunks: runs of samples at even steps along the sap line. A parent comes before its children. A child's first sample sits at `joint` on its parent, with the parent's place, flex and sap distance there; on a trunk it stands on the bark at that height.
- **Samples** carry place, birth, a side vector, full radius, flex, swell (how long thickening takes), openness to the sky, and `lean`, the way its tip leaned while it searched.
- **How an axis moves while it is young** is said by three numbers of the axis. `search` is how far its tip strays before the wood sets. `coil` is how wide a tendril's coils get once its end has touched something. `curl` makes it a frond, which is there rolled up from the birth of its first sample and unrolls as the births of the others pass.
- **Organs** are leaves, petals, buds, moss and the like. Each hangs from an axis at a sap distance and has its own birth, span, size and directions. A `STALK` is painted as a stem, a `LEAFLET` as a leaf, dry `LITTER` as the ground and the `GRASS` at the edge of the soil as a blade, so no medium ever meets those four kinds.
- **The hull** is the skin of the ground a plant stands in, and of the stump if it has one: a net of places that belongs to the first axis of its plant, too rough for a tube. Each place also knows when moss reaches it, how deep the moss gets and how open it lies. Where moss has come, the hull says `MOSS` for its kind, and `GROUND` on bare soil. Its soil crumbles away at the edge, and `Plant.verge` stands grass along it, so a plant has a neat foot on any page.
- **Time** is the plant's life from 0 to 1. A birth of `ALWAYS` was there before the story. Birth never falls along an axis.
- **Sap distance** is the length along the plant from the root, in units of the world. One unit is about half the height of the vine. Up is +y. Inside an organ it goes on from the foot by the organ's own length.

The field has no plant in memory: a blade is built from its number. Blades, soil, crumbs, runners, seeds and flowers are all drawn by the one field program.

What of it is drawn, and how finely, follows from the picture:

- **`body/patch.blood`** works out once, when a field is made, which numbers have something standing there, and sorts them into small patches and by length. `body/luck.blood` says in Blood what `blade` and `chances` say to the card. Where one of them changes, the other has to follow, or blades go missing.
- **`body/meadow.blood`** leaves out the patches nobody sees and picks a net for the rest by how many points long and wide a thing is on the canvas. Shade is drawn only where it falls into the picture. Neighbouring or not, all that need the same net go in one draw, so a grown field takes tens of draws.
- **Blades and soil have paint of their own** (`medium/coat.blood`), because they cover nearly all of the picture and a chip pays for the whole paint at every point, whatever stands there. It is the same text for one medium alone, living, storybook or the grass under clouds, without what other kinds and other mediums need, and halves what a meadow takes. It is asked for with the first picture that could use it and drawn with once the card has it. Until then, during a change and in pixel art, the paint for all of a field does it, and nobody sees which of the two it was. `coats` in `body/meadow.blood` says what belongs to it. It is one program because each new one is a wait: two made a page stand still for half a second when a field was seen for the first time.
- **Nothing jumps.** The card works out for every blade, seed and petal how many rows it needs, and that is no whole number. The last row slides into the tip and is gone just when the next rougher net will do, and a fold flattens before its middle line is left out. So a net only has to be fine enough, and which one it is cannot be seen.
- **Where a blade would be thinner than a point,** fewer blades of each tuft stand, each as much wider. One that is left out has thinned to nothing first.

Every picture is a pure function of the life time, the clock, the wind, the touch and the list of changes. Nothing may remember the frame before.

What does not move holds still. No chance is drawn anew from one frame to the next, and nothing hand-made is tied to the screen but the paper and the squares. The pen's pressure lies on the skin of a leaf and travels with it. The squares of pixel art lie still on the screen, so wind and touch move a place there by whole squares (`squared` in `body/forces.blood`), and the life, the death and the camera go on in 128 held drawings (`App.held`). `tools/steady.mjs` shows whether it is so.

### How long a picture lasts

Nothing is drawn because a screen refreshes. `bloodroot_draw` and `bloodroot_sky_draw` answer for how many seconds the picture will do, and `web/bloodroot.js` asks for the next one after that.

- **The plant** (`App.lasts` in `view/app.blood`): no time at all while anything swings, runs or changes, a thirtieth of a second in a breeze, and until the next drawing where a medium holds its drawings, 12 a second in a storybook and 8 in pixel art. For good where nothing moves.
- **The air** (`Sky.draw` in `view/sky.blood`): a fifteenth where grass bends, a quarter where only a wash dries. `follow` in `web/plant.js` draws it at once, in the same moment as the plant, when any number of the scene or the night has changed. So nothing slides against anything else.
- **The element** never draws sooner than after about a sixtieth of a second, whatever the screen does, and always on a refresh. Its clock is the real one, so a slower pace is never slower wind. Whatever a hand or a script does asks for a picture at once and does not wait for the breeze.

This decides only when a picture is drawn. What it shows still follows from its clock alone.

## A dying plant

`rot.die(way, plant, why)` answers a `Rot`: a whole death, worked out once and never stepped. `why` says at which moment of life it begins, with which seed, and where somebody touched the plant, if anybody did. That is a place on the plant and never a point of the screen, so the element can keep it when its canvas is lost or it moves in the page. Its moments run from 0 to 1 on a clock of their own, so `growth` and `rot` do not depend on each other. What was not born when it began never is, so another `growth` is another death.

- **A `Decay`** is what rot does to a place, wherever that is: when it is `taken`, how `wet` it gets, how fast its flesh is `eaten`, and when the new life has `held` it. Every sample, organ and place of the hull has one.
- **A `Limb`**, one for each sample, says when it `yields` to its own weight and how long that `takes`, where it lies in the end (`fallen`), what share of its thickness is `left` by the moment it is `spent`, more than 1 for one that swells, and how far a current `sways` it. A stem that is `eaten` has no veins to keep and splits: its rings open at their seam, on the side it leans to, and one sees into the dark between two lips. Bark tears.
- **A `Fall`**, one for each organ, says when it `lets_go`, how long it falls, where its foot `lands` and how it lies there, and before that how far it `wilts` and `curls`. `runs` is how long rot takes from its tip to its foot. What lands on a stump goes down with it (`bed`), and what the new life takes for its own is gone from there (`given`).
- **A `Turn`**, part of a `Fall`, is what an organ becomes: a `BELL` or an `ARM`, when, how long it is then, and which bell it beats with. All parts of one bell share the middle they rise to. `body/turning.blood` forms them out of the shape they had, and lets a few flowers of a wet field do the same.
- **A `Cave`**, one for each place of the hull, says where that sinks to and when.
- **`blight`** is all there is for a field, whose blades live in no memory: up to four places where rot starts, how long it takes to the end of the field, how ragged its edge is, and how long after it a blade lies down. `dies` in `body/rotting.blood` works out the rest for any place on the ground, as `comes` does for birth.
- **`current`** is how strongly a slow current, which is not the wind, moves whatever rot has made wet and slack, and the new life. It comes and goes with the wind, so with none all holds still. In it a stem goes softly, and what lets go sinks and rocks. `slacks` and `current` in `body/forces.blood` say it to the card, on the clock of each medium.
- **`after`** is the new life: a second `growth.Plant`, whose births are moments of the death. In a field its places count up from the ground.
- **`stirs`** says how the new life moves, with one `Limb` for each of its samples: it swings from where it grew to where it hangs in the end, as a dying stem does, and may stretch on the way. Left empty, it stays where it grew.
- **`withers`** says how long a thing takes to hang its head and roll up. What shall hang still after that has less than 1. Its skin keeps its measure while it rolls up and shrinks, so that no hole and no vein wanders over it.
- **`clear`** says how clear thin things get once they are dead: leaves, petals and green stems, never bark or soil.
- **`dyes`** are four colors: what flesh turns to first, what it ends as, what is left of it, and the new life. **`edge`** is the color of the line where life ends, and how strongly it shows.

`Rot.pose` puts the plant where it is at one moment, always from rest. Each piece of a stem swings from the way it stood to the way it lies, on from where its parent has got to, so no stem gets longer or shorter. The body lays that on the card in place of the plant at rest, and a finger looks at the very same plant. Tufts of moss, of which a stump has thousands, only go down with the place they stand on: the card is told once where to and by when, and works that out alone (`Rot.movers` has all others). The card is told only when the moment has changed. The new life is drawn by the programs of the plant with the death in `time.x`, and `time.w` is 1 for it.

What flies or rises rides on the tip of a stem that is too thin to be seen, so its way is worked out once like everything else. Four fallen leaves lie down as the wings of a moth and are `given` to it, and it goes up such a stem to where leaves hung. Only once it sits does it move by the clock, as far as the wind lets it.

### Two builds from one source

`rot.ON` in `rot/on.blood` is false, so the compiler leaves everything out that asks for it. `build.sh` turns it over in a copy of the source under `dist/rot/` and builds that as well. Where rot adds to a program of the card, its text has a mark, `/*~name*/`, and `body.taught` puts the words there. In the green files a mark is a comment. `web/bloodroot-rot.js` is the element of `web/bloodroot.js` with two more attributes.

## From a body to a medium

`body/surface.blood` is the one seam between them.

| Name | Holds |
| --- | --- |
| `s_at`, `s_normal`, `s_along` | Place, outward normal and the direction of growth, in the world. |
| `s_skin` | Coordinates that stay on the skin. Axes: sap distance, turn 0 to 1, radius, and 0 on bark up to 1 on bare sawn or torn wood, where the radius is the distance from the middle of its rings. Organs and blades: distance from the foot, across -1 to 1, along 0 to 1, half width here. Soil: two coordinates on the ground, height of the crumb 0 to 1, then 1 on the skirt of a single plant and 0 in the field. |
| `s_life` | Time since birth (grass ripens faster, so it counts faster there), how unfolded 0 to 1, openness to the sky 0 to 1, how much light passes through 0 to 1. On soil the second is how far the undergrowth covers it. |
| `s_passed` | How far each of the three fronts has gone past this place. Below 0 it has not come yet. |
| `s_who` | The kind (`THREAD` is the crown of threads in a flower, `STAR` a small white petal, `CAP` a mushroom with its foot at 0 to 0.45 along and its gills at 0.45 to 0.6), numbered in `growth/plant.blood`, and a number from 0 to 1 of its own, or the axis. |
| `s_rot` | Only where rot is known. How long ago rot reached this place, on the clock of the death: below 0 it has not come yet. Then 0 dry to 1 wet, how much of the flesh between the veins is gone, and how much the new life has taken hold here. At `rot` 0, and in the new life itself, the first is -1. In the new life the last is 1. |

`medium_at(s_passed, seam)` answers the medium of a place and how near it lies to the front. Every medium reads the same names. A body never asks which medium paints it, except in `moved`, because each medium answers wind in its own way, and where [clouds](#clouds) take the place of leaves.

How each medium paints rot is in a file of its own: `medium/decay_living.blood`, `decay_storybook.blood` and `decay_pixel.blood`. Each has `<medium>_bare`, whether nothing is left of a point, and `<medium>_rot`, what has become of its colors before the light falls on them. `medium/decay.blood` holds what they share. `<medium>_left` says how much of a point is there where it has gone clear. They read `s_rot` and the dyes and never ask which way is running. What is wet has a hand of its own in each: pale skins and clear bells in tissue, washes that run to the tip and ink that creeps on paper, and `pixel_wet` in squares. The bells above a meadow of squares are drawn by `medium/tufts.blood`. Pixel art takes the nearest color of its ramps for the dead, in `grave_colors`, so a dye never brings a color of its own there.

What is clear lets through what stands behind it, whatever order the two are drawn in. So `medium.paint` first draws the new life, the stems and the ground alone, with all that is clear left out, while `wind.w` is 1. `medium/surface.blood` reads that picture behind each clear point. In living tissue a second look adds up the light that every skin holds, so where skin lies over skin it is brightest. Everywhere else two clear skins behind each other look like one. A way in which nothing gets clear pays nothing for it. The edge of what is eaten down to lace is as soft as a point: it takes only a part of a point's samples, so what stands behind it shows. No way should have both on one leaf: where a clear skin is laced as well, those samples show in it as a pattern of dots.

`medium/moon.blood` is the light of the dark side, the same for every way. In the first half of a death a plant's day goes over to a cool moon: light in living tissue, blue paper in the storybook, and in pixel art one other color for each color of the ramps. By night a meadow lies in a green moon already. As it dies that one goes grey and cool instead, and what is drawn by hand no longer turns toward blue. The dyes are what an eye would see by day.

## Clouds

`cloud` is the fourth medium, and no paint on a surface. Stems, wood, tendrils, roots and soil are painted as living tissue in it. Leaves shut themselves into buds again (`clouded_shapes` in `body/cloud.blood`), and clouds hang where they were. The petals of a flower go up in a ring of cloud with a little of their color, round its real heart.

- **A `Puff`** (`growth/puffs.blood`) is one soft ball that hangs from an axis as an organ does, with a birth and a span of its own. `Plant.puffs` works all of them out from the leaves and petals. A large leaf gets a cloud, built from a broad foot up to its towers, each a little later than the one below. Leaves close to one swell it, and small ones and those that find no room keep a wisp that lies along its stem. The young oaks of the stump go up bare and share one crown (`growth/crown.blood`): a level foot that all of them reach, and a tower over the tallest. Mist lies in shreds along each frond and unrolls with it, and a small ring of cloud stands behind each white flower. Nothing hangs before the heart of a flower, nor would strong wind carry it there (`hides`). Each puff comes out of its bud on a thread of mist that curls, and a full cloud draws that thread in; the towers come out of the body below them. `whole` says how much of a cloud a puff ever becomes, and `loose` how far it trails in the wind.
- **The volume** (`body/cloud.blood`) is a block of steps in the world that holds the whole plant, lying slice by slice on one picture. With every frame all puffs are added up in it, so neighbors melt into one body. It also holds how far wind, touch and growth have carried each place, and how large its puffs are, so any place knows how deep it lies in a cloud (`deep_in`). Lumps stand on lumps there, four kinds, each about half as large and half as high as the one before. No lump stands out farther than its puff reaches (`OUT`), or the puff would end in a straight cut. They ride on the cloud, and rise and roll through it slowly by the clock.
- **The light** is a second volume with half as many steps: how much cloud lies between a place and its light, the sky and the ground. `lamp` in `body/cloud.blood` says where that light is: the sun by day, and by night a moon behind the plant, so that only crowns catch it and the bellies stay dark. Stems and soil read it too, so they stand in the shade of the clouds.
- **The way to the eye** (`medium/mist.blood`) is walked at half the size of the picture. For each of its points two clouds are kept, the one before the nearest thing there and the one before the farthest. `joining` picks between them for every point of the real picture, so a stem that crosses a cloud keeps a clean edge.
- **`night`** turns them to a storm: charcoal with a silver edge where the moon catches it, rain that falls to the soil, and lightning deep inside a cloud, against which its lumps stand dark. `strike` in `view/storm.blood` works out from the clock alone where and when, at most twice in a second and never without wind.

- **A change** to cloud and back takes its time behind the front (`airs` in `body/cloud.blood`, `airing` in `medium/seam.blood`). Leaf to cloud: cold light runs ahead in the veins, the leaf pales and shuts itself into its bud, and before it is shut a wisp leaves it and builds. Cloud to leaf: the cloud is drawn in first, and the leaf unrolls pale out of the last of it. A front is over only when the last leaf has done that (`AIRING`).

`medium/cloud.blood` says in which order this is drawn. As long as no cloud is in a frame, the other mediums are drawn by their own programs. What only clouds need is made once, when somebody asks for it: `bloodroot_ready` and `bloodroot_sky_ready` in `view/doors.blood` hand the programs to the card, which makes them side by side while the plant goes on, and answer 1 once a change could begin without a wait. Where nobody asks, all of it is made with the first frame that has a cloud. The build that knows rot has no cloud: `rot.ON` leaves it out, and `web/plant.js` does not offer its name there.

### The clouds of a field

A field has nothing in memory, and its clouds are worked out from numbers too. They belong to the grass. The blades of the first plant let out the first wisps, shreds with a tail along the wind, and tufts spread on the tips of the stalks as the meadow does and dissolve again. Then clouds gather in drifts drawn out along the wind, with open grass between: thin mist among the tips, and where it is thickest heaps with a level foot down in the grass, a few of them towers. Blades and flowers stand in them and look out.

- **Where they gather** is said by `banks` in `body/drift.blood`, and once more in Blood by `gathers` in `body/luck.blood`, so that lightning strikes where clouds are.
- **The map** (`body/drift.blood`) lies on the ground and stands in for the volume, because a field is wide and its clouds are low. For each place it holds how high the cloud stands above its foot, how much there is and where the foot lies, and in a second picture how far wind and a finger have carried it and how grown it is. A cloud is heaped from domes. Their heights are added up as powers (`HEAPED`), so the highest one counts and there is a fold where two meet. The map is evenly fine round the first plant and rougher the farther out, where all things in a field are larger, and it opens with the meadow. It never moves with the camera, so nothing in it crawls. It knows one foot for a place, so no cloud may hang over another. A card adds up three numbers of a picture and never the fourth.
- **The way to the eye** (`roving` in `medium/drift.blood`) goes over that map through the low layer the clouds hang in, with steps that get longer with the distance. Clear air is passed in long steps, by a smaller copy of the map, and inside a cloud the steps are short. The lumps on a cloud and the light in it are those of a plant's clouds (`heaping` and `shining` in `medium/mist.blood`). `lamp` in `body/drift.blood` says where the light is: the sun by day, more from the side than it falls on a blade, and a moon behind the meadow by night.
- **Blades in a cloud** are often thinner than a point. `joining_drift` gives each point of the real picture the cloud before what is near in it and the cloud before what is far, by how much of each there is.
- **The shade** on the grass is worked out once a picture, for each place on the ground (`falling`), and every blade looks it up.
- **Far off** clouds thin out by the same measure as the living grass (`clear_`), so both go over into the air behind.
- **Night** comes over a meadow in the finish. Under clouds it is a storm and dark already, so such a point carries a trace in the last number of `about` (`AIRY`), and the finish leaves it alone. Rain falls out of the dark above, and `strike_low` in `view/storm.blood` says where a flash lights the clouds from inside.

What only a field needs is made when cloud first comes over one.

## Changes of medium

A front runs from where it was started along the sap line. For each axis, `growth.Plant.ways` says where the front comes in (`enter`) and how far it has come by then (`cost`), so a place is `cost + |sap - enter|` away, plus its distance inside an organ. Up to three run at once, and the newest that has passed wins. In the field a front runs over the ground, faster the farther out it is, and the hold of a new medium's wind comes in across the front.

## One moment on the card

`body/frame.blood` lists the numbers of a frame in one block, and `body.places()` says where Blood puts them. `time` is life and clock, then the death and 1 for the new life; `wind` is direction x and z, then strength, then 0, or 1 while only what stands behind the clear is drawn, or 2 while only the light in the clear is; `touch` is place and pressure; `front` is how far each front has gone, then the seam's width; `mediums` is the first medium, then what each front brings; `screen_` is width and height, then how many points a square of pixel art takes, and how much of a meadow is night.

A vertex program runs through the eye's lens or the sun's, by `push[0].x`. Body numbers its things on the card from 1, medium from 100, view from 200.

`medium.paint` gets the same numbers as `Body.moment`, so that it can leave out what no medium in the frame needs. Where all of a field is pixel art, tufts stand in for the blades, so it asks `Body.draw` for a bare one, soil and first plant alone, and for no shade. What lies on medium's pictures between painting and finishing is medium's own affair. The finished color is multiplied by how solid it is, and nothing is drawn where nothing grows, so any page shows through. The far end of a living meadow is less solid the farther off it is: its haze is whatever lies behind it, an air or a page.

## The air behind a plant

The canvas of a plant is empty wherever nothing grows. A page that wants a backdrop draws `view/sky.blood` on a canvas of its own. `bloodroot_scene` in `view/doors.blood` hands it what it must know of the plant's camera, and it is told of each change of medium at the same moment as the plant.

An air is a place. `view/world.blood` follows the line of sight of the plant's own camera to the ground, to walls of trunks and to the endless distance, and every noise, wash and tuft is asked for there. So the ground turns and draws back with the plant, and nothing that stands still slides against anything else. The storybook's ground is seven long rolls, each an upright card at its own distance from the plant. A card always faces the viewer and passes sideways as fast as that place would, so its wash has a crisp edge from every side. Pixel art moves what is far off by whole squares.

| File | Holds |
| --- | --- |
| `clearing.blood`, `washes.blood`, `tiles.blood` | The airs of living, storybook and pixel, each with its ground: soil of the plant's own color round its foot, its shade, then moss and grass. |
| `open_air.blood` | The air of clouds, in programs of its own: a high pasture that ends at a brow, with five ranges behind it that go down into the mist. By day light falls through broken cloud, shadows wander over the land, and the sky is deep, so that a white plant stands out. By night a storm front hangs over the same land, with one cold gap for the moon. `far_strike` is lightning far behind the horizon: once in eleven seconds at most, softly, and never without wind. |
| `undergrowth.blood` | What stands on that ground: blades (under clouds too, in the light there), strokes of a pen, tufts of squares, and fireflies at night. It has a depth of its own, so this canvas asks for one. |

Each air is there by day and by night. `night` goes from 0 to 1 with every picture, so dusk can fall while somebody looks. The light comes from where the plant's own light comes from. The vine and the stump are never told what time it is, but for their clouds: at night they stand where the moon falls through the leaves. Only a meadow, which fills the picture, is dimmed: `medium/night.blood` does it point by point, each in the way of its own medium, so two that share it are as dark as each is alone. `moon` in `web/plant.js` says how much of it is night. The air behind a living meadow lies in the same `dusk`, which `medium/night.blood` gives to both.

## To add a plant, a medium or a way to rot

The name of a plant or a medium is a number: its place in the lists of `web/plant.js`. The same number stands in Blood, so a new one goes at the end of each list. A way to rot has its name in `rot/ways.blood` alone. Nothing stops at a place that was missed, so build it and look at it on the page, alone, during a change, by day and by night.

A plant:

1. `growth/<name>.blood`: one function that takes a seed and answers a `Plant`. `growth/vine.blood` is one to copy. It uses the kinds of axis and organ in `growth/plant.blood`, and ends with `p.settle()`.
2. `growth/seed.blood`: its number, and its line in `grow`.
3. `web/plant.js`: its name in `SUBJECTS`.
4. `web/page/index.html`: its choice in `#subjects`.
5. `web/page/page.css`: room for one more word in `#subjects`, beside the wind on a narrow phone.
6. `growth/growth_tests.blood`, `growth/plants_tests.blood` and `view/camera_tests.blood`: its number in each list of subjects, and a test like "a vine holds together across seeds".
7. `tools/steady.mjs` and `tools/measure.mjs`: its name in what they draw when nobody says.

Camera, shade, touch, wind, all mediums and the airs then work by themselves, because they only read the `Plant`. A new kind of organ is more: `growth/plant.blood`, `body/organ.blood`, `medium/place.blood` and every medium have to know it.

The field is a special case and no plant to copy. It has nothing in memory, and `growth.FIELD` stands for a way of its own in `body/body.blood`, `body/field.blood`, `body/meadow.blood`, `view/app.blood`, `view/doors.blood` and `view/field_camera.blood`.

A medium:

1. `body/frame.blood`: its number, in `frame`.
2. `body/forces.blood`: how it answers the wind, in `answer`. Without a branch it moves as living does.
3. `medium/<name>.blood`: one piece with one function, `vec3 <name>(Place p, float fresh)`, that answers a color. `medium/place.blood` says what a `Place` holds, and `fresh` is 1 on a front and 0 where it is over.
4. `medium/surface.blood`: its piece in the list of `surface`, its line in `painted`, and what `about` says of it: ink lines, squares, or neither. How its soil crumbles, and what it does close to a front, are here too.
5. `medium/easel.blood`: its number, and a word in `tufted`, or a meadow that is all in it has no blades.
6. `medium/seam.blood`: only if it changes in whole squares, as pixel art does. Every other one takes the soft front.
7. `medium/finish.blood` and `medium/night.blood`: only if it needs a pass of its own or another night. By `about`, a meadow with ink is dimmed as a storybook, one in squares as pixel art, and any other as living.
8. `view/app.blood`: only if it holds its drawings, in `held_moment` and `breezes`. `Sky.draw` says how long its air lasts.
9. `view/<air>.blood` and `view/sky.blood`: the air behind it, its piece in the list of `backdrop` and its line in `scene`. Without a line it gets the air of pixel art.
10. `view/world.blood`: how the front of that air looks, in `covers`. Without a branch it is soft, as for living.
11. `view/undergrowth.blood` and `Sky.draw`: what stands on its ground, and its fireflies. Without them the ground is bare.
12. `web/plant.js`: its name in `MEDIUMS`. One that rot does not know is left out there, as `cloud` is. `web/bloodroot.js` takes every name from there.
13. `web/page/index.html`: its choice in `#mediums`, with a picture of its own.
14. `web/page/page.js`: its name in `NAMES`, for the hint.
15. `web/page/page.css`: room for one more leaf in `#mediums` on a narrow phone, and beside `#life` on a wide page.
16. `tools/steady.mjs` and `tools/measure.mjs`: its name in what they draw when nobody says.

A medium that is more than paint, as cloud is, needs programs and pictures of its own. `App.ready` in `view/storm.blood` and `Sky.ready` in `view/open_air.blood` make those ahead of a change, `App.cloud_over` when they are first drawn with, and a mark in a shared program, `/*~name*/`, is where `body.taught` puts what only it needs.

A way to rot:

1. `rot/<name>.blood`: one function that takes a grown plant and a `Cause` and answers a `Rot`. `rot/dry.blood` is the one to copy.
2. `rot/ways.blood`: its line in `choose`. The attribute `way`, the tools and the tests take its name from there.
3. `web/rot/words.js`: its title and its line on the page. Without them the page shows the bare name.

All plants, all mediums, the camera, touch and the moon then work by themselves. `Rot.of(plant)` is a death in which nothing happens, and every line after it says one thing that does, in the order of `rot/dry.blood`: the dyes and the edge, the ground, when rot comes to each stem, what the stems do, what lets go and when, the field, and the new life. Keep every moment between 0.03 and 1, and let a few things happen at a time with rests between (`flushes`). It is built of these:

- `inward` and `upward` give every sample its turn, from the tips to the root or from the root up, and both from where the plant was touched if it was.
- `cave` lets a stump fall in. It comes first, since the rest lies down on it.
- `slump` lays a stem down, parents before their children, as long as it was. `keeps` is the share of it that stays as it stood. A stem that climbs and the seedling that carries it stay (1), and on a stump a stem needs 0.2 to get clear of the rim, and 0.4 so that its end does not lie in the wood.
- `queue` puts what hangs in the order it lets go in, and `drop` lets it go and finds it a place on the real ground. What is soft goes before what is woody: petals, then leaves and buds, then stems, on the average. A way that runs `upward` comes to the flowers last, so its leaves have to wait for them, as in `rot/foxfire.blood`.
- `remains` finds a place on what is left, and `sprout` puts a stem of the new life there. `r.after.hang` hangs one thing on it, and `r.after.whorl` a ring of them, such as the petals of a flower.

`eaten` is a speed: 4 takes all the flesh in a quarter of a death, and 1 in all of it. `held` lays a crust of the last dye on a place, in patches that grow together. `wet` above 0.5 is soaked, and then that crust is coral.

New life can be formed like everything a plant is made of, and has one color, the last dye. Only a `LEAF` or a `LEAFLET` is painted as a wing there, a blade of grass as an empty sheath, and the kinds in `rot/rot.blood` each in their own way. In a field it has to be sized by `why.grown`, and there have to be fewer of it, because the camera stands close to a young one. Pixel art gives it the nearest of a few colors: pale ones, or coral for a dye that is much more red than blue. A new kind of organ is more: its number in `rot/rot.blood`, its form in `body/organ.blood`, and its paint in the three `medium/decay_<medium>.blood`. The moths are one to copy: `rot/moth.blood` and `body/moth.blood`. `rot/foxfire.blood` does without any, `rot/drowned.blood` turns flowers into bells, and in `rot/husk.blood` a body leaves the stem it was in.

`blood test` holds every way to the same rules. To look at it: `bash build.sh rot`, then `node tools/sheet.mjs --subject vine --way <name>`, and a young field as well, with `--subject field --at 0.1,0.5`.
