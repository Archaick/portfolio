import { PHASES } from '../demos/campaignData'

// The walk, stop by stop. `at` is the place on the street the camera looks at (metres, as in
// street3d.js) and `far` how far away it stands;
// `side` turns it along the street (0 is straight on). The words are the demo's own.
const said = (phase, i) => { const { title, text } = PHASES.find((p) => p.id === phase).points[i]; return { title, text } }
const WIDE = { at: [1, 1.6, 0], far: 30 }

export const CHAPTERS = [
  { id: 'before', name: 'Before' },
  { id: 'moment', name: 'The moment' },
  { id: 'weeks', name: 'Weeks after' },
  { id: 'years', name: 'Years after' },
]

export const STOPS = [
  { scene: 'before', ...WIDE, title: 'One street', text: 'Three homes, a clinic and a school, on an ordinary morning. Scroll to see what a single bomb does to them.' },
  { scene: 'before', at: [-12, 1.5, 3], far: 15, title: 'People live here', text: 'The washing is out. The scooter is by the door.' },
  { scene: 'before', at: [13.4, 1.8, 3], far: 21, title: 'Everything is close', text: 'The clinic and the school are a short walk from every home.' },
  { scene: 'moment', ...WIDE, title: 'The moment', text: 'The bomb lands behind the houses. No one on the street was its target.' },
  { scene: 'moment', at: [-7.5, 2, 2], far: 16, ...said('moment', 1) },
  { scene: 'moment', at: [12.6, 2, 4], far: 17, ...said('moment', 2) },
  { scene: 'weeks', ...WIDE, title: 'Weeks after', text: 'The smoke has gone, and so has the news. The harm has not.' },
  { scene: 'weeks', at: [13, 1.2, 4.6], far: 12, side: -0.12, ...said('weeks', 0) },
  { scene: 'weeks', at: [8.9, 1.7, 3], far: 14, side: 0.2, ...said('weeks', 2) },
  { scene: 'weeks', at: [-4.8, 1, 5.2], far: 12, ...said('weeks', 1) },
  { scene: 'years', ...WIDE, title: 'Years after', text: 'From far away the street looks well again. Come closer.' },
  { scene: 'years', at: [4.4, 1, 4.6], far: 12, side: 0.5, ...said('years', 0) },
  { scene: 'years', at: [0, 2, 1.5], far: 17, ...said('years', 1) },
  { scene: 'years', at: [18.2, 1.7, 3], far: 16, ...said('years', 2) },
]
