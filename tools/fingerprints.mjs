// Sim fingerprints: short hashes of fixed data and fixed matches, kept in tools/fingerprints.baseline.json, so a change to the
// physics, the rules, the AI, the parks, the rosters or the daily game cannot slip in unseen. Pure node, no browser.
//   node tools/fingerprints.mjs            compare with the baseline; exit 1 and name every difference
//   node tools/fingerprints.mjs --update   rewrite the baseline (only when a change to play is meant; say so in the commit)
// A visual change must not move any of these.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { playMatch } from './lib/trace.mjs';
import { TEAMS, DIFFICULTIES, rosterOf } from '../src/teams.js';
import { PARKS } from '../src/field.js';
import { launch, predict } from '../src/physics.js';
import * as R from '../src/rules/index.js';
import { dailyGame, linkFor, gameFromLink } from '../src/shareplay.js';

const FILE = fileURLToPath(new URL('./fingerprints.baseline.json', import.meta.url));
const hash = (v) => createHash('sha1').update(JSON.stringify(v, (k, x) => (typeof x === 'number' ? Number(x.toFixed(4)) : x))).digest('hex').slice(0, 12);
const prints = {};

for (const p of PARKS) prints[`park/${p.id}`] = hash(p);
for (const t of TEAMS) prints[`roster/${t.id}`] = hash(rosterOf(t));
for (const p of PARKS) prints[`flight/${p.id}`] = hash([[44, 28, 0], [38, 8, -30], [46, 35, 40]].map(([ev, la, phi]) => predict(launch(ev, la, phi, 1800), p)));
{
  const rows = [];
  for (const half of ['top', 'bot']) for (let inning = 1; inning <= 4; inning++) for (let diff = -3; diff <= 3; diff++) {
    const g = { ...R.newGame({ innings: 3 }), inning, half, outs: inning % 3, bases: diff % 2 ? ['a', null, 'c'] : [null, null, null] };
    g.score = { home: Math.max(0, diff), away: Math.max(0, -diff) };
    rows.push([R.winProbability(g), R.leverage(g)]);
  }
  prints['rules/win'] = hash(rows);
}
// opponents come from the first fourteen clubs, so a new club adds fingerprints without moving the old ones
const BASE = TEAMS.slice(0, 14);
TEAMS.forEach((home, i) => {
  const away = BASE[(i + 5) % BASE.length];
  for (const difficulty of DIFFICULTIES) prints[`match/${home.id}/${difficulty}`] = hash([11, 222, 3333].map((seed) => playMatch(seed + i, { away: away.id, home: home.id, difficulty, innings: 3, human: seed === 11 ? 'both' : 'none' }).trace));
  prints[`match9/${home.id}`] = hash(playMatch(900 + i, { away: away.id, home: home.id, difficulty: 'pro', innings: 9, human: 'none' }).trace);
});
prints.daily = hash(['2026-12-28', '2027-03-01', '2027-07-04', '2027-10-31'].map((d) => dailyGame(d, '0.5.0')));
prints.link = hash(gameFromLink(linkFor({ seed: 12345, build: '0.5.0', away: 'coyotes', home: 'gulls', innings: 9, park: 'home', time: 'night', weather: 'rain' })));

if (process.argv.includes('--update')) {
  writeFileSync(FILE, JSON.stringify(prints, null, 1) + '\n');
  console.log(`Wrote ${Object.keys(prints).length} fingerprints.`); process.exit(0);
}
if (!existsSync(FILE)) { console.error('No baseline yet: run  node tools/fingerprints.mjs --update'); process.exit(2); }
const base = JSON.parse(readFileSync(FILE, 'utf8'));
const moved = [...new Set([...Object.keys(base), ...Object.keys(prints)])].filter((k) => base[k] !== prints[k]);
for (const k of moved) console.log(' ', !(k in base) ? 'NEW' : !(k in prints) ? 'MISSING' : 'CHANGED', k);
console.log(moved.length ? `FINGERPRINTS MOVED: ${moved.length}. If play was meant to change, run with --update and say so in the commit.` : `Fingerprints match: ${Object.keys(prints).length}.`);
process.exit(moved.length ? 1 : 0);
