// Every word on the page of rot, and nowhere else. `tools/rot-page.mjs` puts them into index.html where it says {name}, and the page takes the rest from here.
export const WORDS = {
  name: 'Blood Rot', title: 'Blood Rot: What comes after the flower',
  about: 'The dark side of Bloodroot. Touch a vine, stump or meadow to begin one of four deaths, until something else lives on what is left. Written in Blood.',
  other: 'Bloodroot', source: 'Source', sourced: 'Source of Bloodroot on GitHub, opens in a new tab',
  subjects: 'What dies', vine: 'Vine', stump: 'Stump', field: 'Field',
  ways: 'How it goes',
  mediums: 'What it is made of', living: 'Living', storybook: 'Storybook', pixel: 'Pixel',
  daylight: 'Daylight', line: 'How far it has gone',
  touch: 'Touch it where it should begin.',
  play: 'Let it go on', again: 'Let it die again', pause: 'Hold it there',
  plant: (name) => `A dying ${name}`,
  grown: (much) => `${much} percent grown`, gone: (much) => `${much} percent gone`,
};
/** The ways to rot by the names the element has for them, in the order they are shown. One that is missing here is shown by that name, with no line. */
export const WAYS = {
  dry: { name: 'In leaf again', line: 'Everything it dropped comes back to it.' },
  drowned: { name: 'Slack water', line: 'No sea ever came this far. It drowned all the same.' },
  husk: { name: 'The husk', line: 'Nothing falls. Something leaves.' },
  foxfire: { name: 'Foxfire', line: 'It was in the soil the whole time.' },
};
