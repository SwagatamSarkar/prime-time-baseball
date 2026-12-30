// Thirty fictional clubs with generated rosters. The same team id always gives the same roster, and nothing here touches the
// match's random stream (rosters come from `forkRng`), so a replay or a shared seed never depends on how a roster was built.
import { forkRng } from '@prime-time/engine/core/rng.js';
import { NATIONS } from './nations.js';
export { NATIONS };

export const TEAMS = [
  { id: 'gulls', level: 'major',     city: 'San Francisco', nick: 'Gulls', abbr: 'SFO', park: 'bayfront', strength: 0.02,  colors: { primary: 0x14305a, secondary: 0xf2c230, trim: 0xffffff } },
  { id: 'coyotes', level: 'major',   city: 'Phoenix', nick: 'Dust Devils', abbr: 'PHX', park: 'sonoran',    strength: 0.00,  colors: { primary: 0x9a4a2a, secondary: 0xf0d8a8, trim: 0x2a1a12 } },
  { id: 'lynx', level: 'major',      city: 'Chicago', nick: 'Gales', abbr: 'CHI', park: 'northside',  strength: 0.03,  colors: { primary: 0x0d6a5a, secondary: 0xc8d4dc, trim: 0xffffff } },
  { id: 'sentinels', level: 'major', city: 'New York', nick: 'Sentinels', abbr: 'NYC', park: 'midtown',    strength: 0.01,  colors: { primary: 0xb01c2e, secondary: 0x1c3a8a, trim: 0xffffff } },
  { id: 'ironmen', level: 'major',   city: 'Atlanta', nick: 'Ironmen', abbr: 'ATL', park: 'peachtree', strength: -0.01, colors: { primary: 0x3a3f48, secondary: 0xf08a24, trim: 0xffffff } },
  { id: 'scorpions', level: 'major', city: 'Denver', nick: 'Scorpions', abbr: 'DEN', park: 'summit',     strength: -0.02, colors: { primary: 0x1a1a1a, secondary: 0xe8b81c, trim: 0xffffff } },
  { id: 'foxes', level: 'major',     city: 'St. Louis', nick: 'Foxes', abbr: 'STL', park: 'gateway',    strength: 0.00,  colors: { primary: 0x1f5a34, secondary: 0xf2e6c4, trim: 0xd8641a } },
  { id: 'rattlers', level: 'major',  city: 'Houston', nick: 'Rattlers', abbr: 'HOU', park: 'bayou',      strength: -0.03, colors: { primary: 0x6a1a3a, secondary: 0xe0b060, trim: 0xffffff } },
  { id: 'millers',   level: 'aaa', city: 'Raleigh', nick: 'Millers', abbr: 'RAL', park: 'capitol-mill', strength: -0.04, colors: { primary: 0x5a1c1c, secondary: 0xf0e0c0, trim: 0xffffff } },
  { id: 'drovers',   level: 'aaa', city: 'Omaha', nick: 'Drovers', abbr: 'OMA', park: 'prairie', strength: -0.04, colors: { primary: 0x2a4a2a, secondary: 0xe8d068, trim: 0xffffff } },
  { id: 'alpines',   level: 'aaa', city: 'Salt Lake City', nick: 'Alpines', abbr: 'SLC', park: 'wasatch', strength: -0.05, colors: { primary: 0x1a3a6a, secondary: 0xe8eef4, trim: 0xd8402a } },
  { id: 'riverhawks',level: 'aa', city: 'Chattanooga', nick: 'Riverhawks', abbr: 'CHA', park: 'riverbend', strength: -0.07, colors: { primary: 0x2c4a3a, secondary: 0xf2f2f2, trim: 0xe8a020 } },
  { id: 'firs',      level: 'a', city: 'Eugene', nick: 'Firs', abbr: 'EUG', park: 'pinegrove', strength: -0.1, colors: { primary: 0x1c3a2a, secondary: 0xe0c060, trim: 0xffffff } },
  { id: 'gems',      level: 'a', city: 'Dayton', nick: 'Gems', abbr: 'DAY', park: 'gemcity', strength: -0.1, colors: { primary: 0x3a2a60, secondary: 0xf0e0a0, trim: 0xffffff } },
  { id: 'lynxes',    level: 'aaa', city: 'Charlotte', nick: 'Lynxes', abbr: 'CLT', park: 'crownfield', strength: -0.04, colors: { primary: 0x7a1f5c, secondary: 0xd9dde3, trim: 0x1a1a1a } },
  { id: 'beacons', level: 'major', city: 'Boston', nick: 'Beacons', abbr: 'BOS', park: 'harborwall', strength: 0.01, colors: { primary: 0x1b2f5c, secondary: 0xd8434e, trim: 0xffffff } },
  { id: 'evergreens', level: 'major', city: 'Seattle', nick: 'Evergreens', abbr: 'SEA', park: 'soundside', strength: 0.00, colors: { primary: 0x0f4a44, secondary: 0x9fd3c7, trim: 0xffffff } },
  { id: 'comets', level: 'major', city: 'Los Angeles', nick: 'Comets', abbr: 'LAX', park: 'arroyo', strength: 0.03, colors: { primary: 0x1f4fb5, secondary: 0xf4f6fa, trim: 0xff9a2e } },
  { id: 'breakers', level: 'major', city: 'Miami', nick: 'Breakers', abbr: 'MIA', park: 'palmshore', strength: -0.02, colors: { primary: 0x00798c, secondary: 0xff7a59, trim: 0xffffff } },
  { id: 'foundry', level: 'major', city: 'Detroit', nick: 'Foundry', abbr: 'DET', park: 'forgeyard', strength: -0.01, colors: { primary: 0x22303f, secondary: 0xe2761b, trim: 0xffffff } },
  { id: 'northwinds', level: 'major', city: 'Toronto', nick: 'Northwinds', abbr: 'TOR', park: 'lakeshore', strength: 0.00, colors: { primary: 0x1d3d8f, secondary: 0xbfe1ff, trim: 0xffffff } },
  { id: 'lumberjacks', level: 'major', city: 'Minneapolis', nick: 'Lumberjacks', abbr: 'MIN', park: 'millrace', strength: -0.01, colors: { primary: 0x7a1420, secondary: 0xe8d8b0, trim: 0x14301e } },
  { id: 'surf', level: 'major', city: 'San Diego', nick: 'Surf', abbr: 'SDG', park: 'embarcadero', strength: 0.01, colors: { primary: 0x12365a, secondary: 0x39c0c8, trim: 0xf6d9a0 } },
  { id: 'fiddlers', level: 'aaa', city: 'Nashville', nick: 'Fiddlers', abbr: 'NSH', park: 'songbird', strength: -0.04, colors: { primary: 0x3b1f5e, secondary: 0xf2b632, trim: 0xffffff } },
  { id: 'armadillos', level: 'aaa', city: 'Austin', nick: 'Armadillos', abbr: 'AUS', park: 'limestone', strength: -0.05, colors: { primary: 0xb5541c, secondary: 0xf7ead0, trim: 0x23343f } },
  { id: 'prospectors', level: 'aaa', city: 'Sacramento', nick: 'Prospectors', abbr: 'SAC', park: 'goldbank', strength: -0.04, colors: { primary: 0x23452f, secondary: 0xd9a520, trim: 0xf4efdc } },
  { id: 'paddlers', level: 'aaa', city: 'Louisville', nick: 'Paddlers', abbr: 'LOU', park: 'wharfside', strength: -0.05, colors: { primary: 0x0e5f76, secondary: 0xf4f4f4, trim: 0xc8102e } },
  { id: 'snowplows', level: 'aa', city: 'Buffalo', nick: 'Snowplows', abbr: 'BUF', park: 'grainside', strength: -0.07, colors: { primary: 0x1c3c78, secondary: 0xf28c28, trim: 0xe8eef4 } },
  { id: 'cedars', level: 'aa', city: 'Portland', nick: 'Cedars', abbr: 'POR', park: 'rosewood', strength: -0.07, colors: { primary: 0x5c2038, secondary: 0x9ec48a, trim: 0xffffff } },
  { id: 'ridgebacks', level: 'a', city: 'Boise', nick: 'Ridgebacks', abbr: 'BOI', park: 'foothill', strength: -0.1, colors: { primary: 0x3d3a36, secondary: 0x7fb4e0, trim: 0xe0c060 } },
];
export const teamById = (id) => TEAMS.find((t) => t.id === id) || NATIONS.find((t) => t.id === id) || TEAMS[0];
export const teamName = (t) => (t.city ? `${t.city} ${t.nick}` : t.nick);

const FIRST = ['Alex', 'Marcus', 'Diego', 'Tyrell', 'Kenji', 'Owen', 'Luis', 'Jamal', 'Ryan', 'Mateo', 'Hiro', 'Colt', 'Devon', 'Nico', 'Eli', 'Bram', 'Santi', 'Jonah', 'Rafe', 'Theo', 'Cade', 'Ivan', 'Moses', 'Pablo', 'Quinn', 'Reggie', 'Silas', 'Tomas', 'Wes', 'Zane'];
const LAST = ['Alvarado', 'Brennan', 'Castellano', 'Dunmore', 'Easton', 'Ferreira', 'Gallagher', 'Hartwell', 'Ibarra', 'Jennings', 'Kowalski', 'Lindqvist', 'Marlowe', 'Nakamura', 'Okafor', 'Prescott', 'Quintero', 'Rourke', 'Sandoval', 'Tanaka', 'Underhill', 'Vasquez', 'Whitlock', 'Yamada', 'Zielinski', 'Abernathy', 'Bellamy', 'Cordero', 'Delgado', 'Fitzgerald', 'Okonkwo', 'Salazar', 'Thornton', 'Valdez', 'Weston'];
// a national team brings its own names
const firstOf = (t) => t.names?.first ?? FIRST, lastOf = (t) => t.names?.last ?? LAST;
const FIELD_POS = ['C', '1B', '2B', 'SS', '3B', 'LF', 'CF', 'RF'];
const clamp = (v, a = 0.25, b = 0.97) => Math.max(a, Math.min(b, v));

function makeTeamPlayers(team) {
  const rnd = forkRng(team.id, 'roster'), pick = (a) => a[Math.floor(rnd() * a.length)], used = new Set(), nums = new Set();
  const name = () => { let n; do { n = `${pick(firstOf(team))} ${pick(lastOf(team))}`; } while (used.has(n)); used.add(n); return n; };
  const num = () => { let n; do { n = 1 + Math.floor(rnd() * 98); } while (nums.has(n)); nums.add(n); return n; };
  const s = team.strength, hitters = [];
  [...FIELD_POS, 'DH'].forEach((pos, i) => {
    const slugger = pos === '1B' || pos === 'LF' || pos === 'DH' || pos === 'RF', glove = pos === 'SS' || pos === 'CF' || pos === '2B' || pos === 'C';
    hitters.push({
      id: `${team.id}-${i}`, name: name(), num: num(), pos, hand: rnd() < 0.3 ? 'L' : 'R',
      contact: clamp(0.58 + s + (rnd() - 0.5) * 0.36 - (slugger ? 0.02 : 0)),
      power: clamp(0.5 + s + (rnd() - 0.5) * 0.4 + (slugger ? 0.12 : -0.04)),
      eye: clamp(0.55 + s + (rnd() - 0.5) * 0.36),
      speed: clamp(0.5 + (rnd() - 0.5) * 0.5 + (pos === 'CF' || pos === 'SS' || pos === '2B' ? 0.08 : 0) - (pos === '1B' || pos === 'DH' || pos === 'C' ? 0.08 : 0)),
      range: clamp(0.5 + s + (rnd() - 0.5) * 0.3 + (glove ? 0.12 : 0)),
      arm: clamp(0.5 + (rnd() - 0.5) * 0.4 + (pos === 'RF' || pos === '3B' || pos === 'SS' || pos === 'C' ? 0.1 : 0)),
      hands: clamp(0.84 + s + (rnd() - 0.5) * 0.12, 0.7, 0.99),
    });
  });
  const order = hitters.slice().sort((a, b) => (b.contact + b.eye * 0.6 + b.power * 0.5) - (a.contact + a.eye * 0.6 + a.power * 0.5));
  // leadoff: best on-base and speed; clean-up: most power
  const lineup = [order[0], order[2], order[1], order.slice().sort((a, b) => b.power - a.power)[0], ...order.slice(3)].filter((p, i, a) => a.indexOf(p) === i);
  const types = rnd() < 0.5 ? ['FB', 'SL', 'CB', 'CH'] : ['FB', 'SL', 'CH'];
  const pitcher = { id: `${team.id}-P`, name: name(), num: num(), pos: 'P', hand: rnd() < 0.28 ? 'L' : 'R', velocity: clamp(0.62 + s + (rnd() - 0.5) * 0.3), control: clamp(0.6 + s + (rnd() - 0.5) * 0.3), movement: clamp(0.58 + s + (rnd() - 0.5) * 0.3), range: 0.5, arm: 0.7, hands: 0.9, speed: 0.4, types };
  return { lineup: lineup.slice(0, 9), pitcher, hitters };
}

const cache = new Map();
/** The roster for a team: { lineup: nine hitters in batting order, pitcher }. Built once and reused. */
export function rosterOf(team) {
  const t = typeof team === 'string' ? teamById(team) : team;
  if (!cache.has(t.id)) cache.set(t.id, makeTeamPlayers(t));
  return cache.get(t.id);
}
// The bench has its own random stream, so adding it leaves every roster as it was. Each bat has one strength.
const BENCH = [['power', 0.2, -0.02], ['contact', -0.04, 0.2], ['eye', 0.04, 0.08]];
function makeBench(team) {
  const rnd = forkRng(team.id, 'bench'), pick = (a) => a[Math.floor(rnd() * a.length)], r = rosterOf(team);
  const names = new Set([...r.hitters, r.pitcher].map((p) => p.name)), nums = new Set([...r.hitters, r.pitcher].map((p) => p.num));
  const s = team.strength;
  return BENCH.map(([kind, power, contact], i) => {
    let name, num;
    do { name = `${pick(firstOf(team))} ${pick(lastOf(team))}`; } while (names.has(name)); names.add(name);
    do { num = 1 + Math.floor(rnd() * 98); } while (nums.has(num)); nums.add(num);
    // good at the plate in one way, weaker than a regular in the field
    return {
      id: `${team.id}-B${i}`, name, num, pos: 'PH', hand: rnd() < 0.45 ? 'L' : 'R',
      contact: clamp(0.56 + s + contact + (rnd() - 0.5) * 0.2), power: clamp(0.5 + s + power + (rnd() - 0.5) * 0.2),
      eye: clamp(0.55 + s + (kind === 'eye' ? 0.2 : 0) + (rnd() - 0.5) * 0.2), speed: clamp(0.45 + (rnd() - 0.5) * 0.4),
      range: clamp(0.4 + s + (rnd() - 0.5) * 0.2), arm: clamp(0.4 + (rnd() - 0.5) * 0.3), hands: clamp(0.8 + s + (rnd() - 0.5) * 0.1, 0.7, 0.99),
    };
  });
}
const benches = new Map();
/** The three bats a team can send up. Built once and reused. */
export function benchOf(team) {
  const t = typeof team === 'string' ? teamById(team) : team;
  if (!benches.has(t.id)) benches.set(t.id, makeBench(t));
  return benches.get(t.id);
}
// The bullpen has its own random stream too. Each reliever has a job: the long one can go a while, the setup one and the closer
// throw harder for an inning. `stamina` is in pitches of a 9-inning game (bullpen.js scales it for a shorter one).
const BULLPEN = [
  { role: 'long', stamina: 45, velocity: -0.02, control: 0.02, movement: -0.02, types: ['FB', 'SL', 'CB', 'CH'] },
  { role: 'setup', stamina: 28, velocity: 0.07, control: -0.01, movement: 0.04, types: ['FB', 'SL', 'CH'] },
  { role: 'closer', stamina: 24, velocity: 0.12, control: 0.01, movement: 0.07, types: ['FB', 'SL', 'CB'] },
];
function makeBullpen(team) {
  const rnd = forkRng(team.id, 'bullpen'), pick = (a) => a[Math.floor(rnd() * a.length)], r = rosterOf(team);
  const others = [...r.hitters, r.pitcher, ...benchOf(team)];
  const names = new Set(others.map((p) => p.name)), nums = new Set(others.map((p) => p.num));
  const s = team.strength;
  const starter = { ...r.pitcher, role: 'starter', stamina: Math.round(76 + rnd() * 18) };
  const relievers = BULLPEN.map((b, i) => {
    let name, num;
    do { name = `${pick(firstOf(team))} ${pick(lastOf(team))}`; } while (names.has(name)); names.add(name);
    do { num = 1 + Math.floor(rnd() * 98); } while (nums.has(num)); nums.add(num);
    return {
      id: `${team.id}-R${i}`, name, num, pos: 'P', role: b.role, stamina: b.stamina, hand: rnd() < 0.3 ? 'L' : 'R',
      velocity: clamp(0.62 + s + b.velocity + (rnd() - 0.5) * 0.2), control: clamp(0.6 + s + b.control + (rnd() - 0.5) * 0.2), movement: clamp(0.58 + s + b.movement + (rnd() - 0.5) * 0.2),
      range: 0.5, arm: 0.7, hands: 0.9, speed: 0.4, types: b.types,
    };
  });
  return { starter, relievers };
}
const bullpens = new Map();
/** A team's pitchers: { starter (the roster's pitcher, with stamina), relievers }. Built once and reused. */
export function bullpenOf(team) {
  const t = typeof team === 'string' ? teamById(team) : team;
  if (!bullpens.has(t.id)) bullpens.set(t.id, makeBullpen(t));
  return bullpens.get(t.id);
}
/** Who plays each position in the field for a team: { P, C, '1B', ... }. `lineup` is the one in the game now. */
export function fieldersOf(team, lineup) {
  const r = rosterOf(team), out = { P: r.pitcher };
  for (const p of lineup || r.lineup) if (p.pos !== 'DH') out[p.pos] = p;
  return out;
}

export const DIFFICULTY = {
  rookie:   { label: 'Rookie',   win: 1.70, reach: 1.60, aiSkill: 1.00, pitchSpeed: 0.90, aiControl: 0.80, error: 0.7 },
  pro:      { label: 'Pro',      win: 1.25, reach: 1.25, aiSkill: 1.10, pitchSpeed: 0.96, aiControl: 0.95, error: 1.0 },
  allstar:  { label: 'All-Star', win: 1.00, reach: 1.00, aiSkill: 1.18, pitchSpeed: 1.00, aiControl: 1.05, error: 1.1 },
  legend:   { label: 'Legend',   win: 0.82, reach: 1.00, aiSkill: 1.28, pitchSpeed: 1.06, aiControl: 1.15, error: 1.2 },
};
export const DIFFICULTIES = Object.keys(DIFFICULTY);
export const normalizeDifficulty = (v) => (DIFFICULTIES.includes(v) ? v : 'pro');
