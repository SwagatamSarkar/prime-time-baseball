// Determinism check: the same seed and inputs must give the same match, every time, in any order. Pure node, no browser.
// For every home park x difficulty x seed (computers on both sides, and scripted inputs for both), plus some 9-inning games, it
// plays the match twice and compares every event, then plays them all again in reverse order to catch state leaking between matches.
// Usage: node tools/determinism.mjs   (env SEEDS=2: seeds per case). Exit code 1 on any difference.
import { playMatch } from './lib/trace.mjs';
import { TEAMS, DIFFICULTIES } from '../src/teams.js';

const SEEDS = Number(process.env.SEEDS || 2);
const jobs = [];
TEAMS.forEach((home, i) => {
  const away = TEAMS[(i + 3) % TEAMS.length];
  DIFFICULTIES.forEach((difficulty, d) => { for (let s = 0; s < SEEDS; s++) jobs.push({ seed: 1000 + i * 101 + d * 11 + s * 7919, away: away.id, home: home.id, difficulty, innings: 3, human: s % 2 ? 'both' : 'none' }); });
  if (i % 3 === 0) jobs.push({ seed: 5000 + i, away: away.id, home: home.id, difficulty: 'pro', innings: 9, human: 'both' });
});
const key = (j) => `${j.away}@${j.home}/${j.difficulty}/${j.innings}/${j.human}/${j.seed}`;
const first = new Map(), problems = [];
let events = 0;
for (const j of jobs) {
  const a = playMatch(j.seed, j), b = playMatch(j.seed, j);
  events += a.trace.length; first.set(key(j), a.trace.join('\n'));
  if (!a.m.done) problems.push(`${key(j)}: did not finish`);
  if (first.get(key(j)) !== b.trace.join('\n')) problems.push(`${key(j)}: differs when played twice`);
}
for (const j of [...jobs].reverse()) if (playMatch(j.seed, j).trace.join('\n') !== first.get(key(j))) problems.push(`${key(j)}: differs when played in another order`);
for (const p of problems.slice(0, 25)) console.log('  DIFFERENT', p);
console.log(problems.length ? `NOT DETERMINISTIC: ${problems.length} problems` : `Deterministic: ${jobs.length} matches, ${events} events, three plays each.`);
process.exit(problems.length ? 1 : 0);
