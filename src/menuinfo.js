// The words and pictures of the menu that need no page: where each city is, what a park is like, the little city scene on its
// card, the picker's filters and what each option does. Pure.
import { sceneSvg } from '@prime-time/engine/menu/venuecard.js';

export const CITY_GEO = {
  'San Francisco': [37.77, -122.42], Phoenix: [33.45, -112.07], Chicago: [41.88, -87.63], 'New York': [40.71, -74.01], Atlanta: [33.75, -84.39],
  Denver: [39.74, -104.99], 'St. Louis': [38.63, -90.2], Houston: [29.76, -95.37], Raleigh: [35.78, -78.64], Omaha: [41.26, -95.93],
  'Salt Lake City': [40.76, -111.89], Chattanooga: [35.05, -85.31], Eugene: [44.05, -123.09], Dayton: [39.76, -84.19], Charlotte: [35.23, -80.84],
  Boston: [42.36, -71.06], Seattle: [47.61, -122.33], 'Los Angeles': [34.05, -118.24], Miami: [25.76, -80.19], Detroit: [42.33, -83.05],
  Toronto: [43.65, -79.38], Minneapolis: [44.98, -93.27], 'San Diego': [32.72, -117.16], Nashville: [36.16, -86.78], Austin: [30.27, -97.74],
  Sacramento: [38.58, -121.49], Louisville: [38.25, -85.76], Buffalo: [42.89, -78.88], Portland: [45.52, -122.68], Boise: [43.62, -116.2],
};
export const countryOf = (park) => (park.st === 'ON' ? 'Canada' : 'United States');
/** Rough outlines, [lon, lat], for the engine's map, which has neither country. Drawn for looks. */
export const OUTLINES = {
  'United States': [[[-124.7, 48.4], [-123, 49], [-95, 49], [-89.5, 48], [-84.5, 46.5], [-82.5, 45.3], [-82.4, 42.9], [-83.1, 42.1], [-79, 43.3], [-76.5, 44.1], [-74.7, 45], [-71.5, 45], [-69.2, 47.4], [-67.8, 47.1], [-67, 44.8], [-70.7, 43.1], [-70.8, 42.65], [-70.6, 42.6], [-71.05, 42.36], [-70.75, 42.25], [-70.5, 41.8], [-70.05, 41.75], [-69.95, 41.68], [-70.65, 41.55], [-71.4, 41.45], [-72.9, 41.25], [-74, 40.5], [-75.5, 38], [-75.6, 35.3], [-81, 31.5], [-80, 26.8], [-80.4, 25.2], [-81.8, 26], [-84, 30], [-89.5, 29], [-94, 29.6], [-97.4, 26], [-99.5, 27.5], [-103, 29], [-106.5, 31.8], [-111, 31.3], [-114.8, 32.5], [-117.1, 32.5], [-120.6, 34.6], [-122.5, 37.8], [-124.4, 40.4], [-124, 46.2]]],
  Canada: [[[-141, 69.6], [-141, 60], [-134, 58], [-130, 54.5], [-128, 51], [-123, 49], [-95, 49], [-89.5, 48], [-84.5, 46.5], [-82.5, 45.3], [-82.4, 42.9], [-83.1, 42.1], [-79, 43.3], [-76.5, 44.1], [-74.7, 45], [-71.5, 45], [-69.2, 47.4], [-67.8, 47.1], [-67, 45], [-64, 44], [-60, 46], [-65, 49], [-57, 51], [-56, 53], [-64, 60], [-78, 62], [-78, 55], [-82, 52], [-82, 55], [-92, 57], [-94, 60], [-86, 68], [-95, 71], [-115, 69], [-128, 70]]],
};
/** A park as the engine's map and card want it. */
export const mapVenue = (p) => ({ id: p.id, name: p.name, city: p.city, country: countryOf(p), geo: CITY_GEO[p.city] });

const SKYLINE = {
  bay: [['sea-strip', 'rolling-hills'], null], lakefront: [['lake-strip'], ['highrise', 12]], arch: [[], ['highrise', 8]], metropolis: [[], ['highrise', 18]],
  sunbelt: [[], ['highrise', 9]], peaks: [['snow-range'], null], mesa: [['desert-ridge'], null], smalltown: [['rolling-hills'], ['lowrise', 10]],
  grain: [['patchwork-fields'], ['lowrise', 6]], riverbridge: [['rolling-hills', 'sea-strip'], ['lowrise', 8]], pines: [['pine-hills'], null], steeple: [['rolling-hills'], ['lowrise', 9]],
};
/** The card's picture: the engine's city scene, with a diamond on the grass instead of a cricket pitch. */
export function parkScene(park, time = park.time) {
  const [landmarks, towers] = SKYLINE[park.skyline] || [[], null];
  const svg = sceneSvg({ id: park.id, city: park.city, skyline: { landmarks, towers: towers && { kind: towers[0], count: towers[1] } } }, time);
  const night = time === 'night';
  return svg.replace('</svg>', `<path d="M80 90 40 76 80 66 120 76Z" fill="${night ? '#6b4e34' : '#b9854f'}"/><path d="M80 85 62 76.5 80 71 98 76.5Z" fill="${night ? '#1a4527' : '#4a9a46'}"/></svg>`);
}

const feet = (m) => Math.round(m * 3.281);
export function parkTags(p) {
  const { d, h } = p.fence, tags = [];
  if (Math.min(d[0], d[4]) <= 96) tags.push('Short porch');
  if (d[2] >= 124) tags.push('Deep centre');
  if (Math.max(...h) >= 6) tags.push('High wall');
  return tags.length ? tags : ['Even fences'];
}
export const parkFacts = (p) => `${feet(p.fence.d[0])} · ${feet(p.fence.d[2])} · ${feet(p.fence.d[4])} ft`;
export function filterParks(parks, { q = '', level = 'any', time = 'any' } = {}) {
  const words = String(q).toLowerCase().split(/\s+/).filter(Boolean);
  return parks.filter((p) => (level === 'any' || (level === 'minor' ? p.level !== 'major' : p.level === level)) && (time === 'any' || p.time === time)
    && words.every((w) => `${p.name} ${p.city} ${p.st} ${countryOf(p)}`.toLowerCase().includes(w)));
}

export const OPTION_HELP = {
  innings: { 1: 'One inning each, about three minutes.', 3: 'A quick game, about ten minutes.', 9: 'A full game. Pitchers tire and the bullpen matters.' },
  difficulty: { rookie: 'Wide swing timing, slower pitches, suggested plays.', pro: 'The standard game.', allstar: 'Tighter timing and a sharper computer.', legend: 'Fast pitches and very little room for error.' },
  human: { home: 'You pitch first and bat last.', away: 'You bat first.', both: 'Two people on one screen.' },
};
/** The three hitters to watch and the starter, from a roster. */
export function keyPlayers(roster) {
  const bats = [...roster.lineup].sort((a, b) => (b.contact + b.power) - (a.contact + a.power)).slice(0, 3);
  return { bats: bats.map((p) => ({ name: p.name, pos: p.pos })), arm: roster.pitcher.name };
}
