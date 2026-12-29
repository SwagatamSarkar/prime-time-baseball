// Plays many matches, the computer against itself, and prints the numbers that show whether the game plays like baseball.
// human=both puts a stand-in person on both sides instead (a person's timing window and aim circle), which is not what the
// targets in the flagship plan describe. Usage: node tools/balance.mjs [games=30] [innings=9] [human=none|both]
//   --check    compare 30 nine-inning games with tools/balance.baseline.json (exit 1 outside the drift band below, or on any bad match)
//   --update   rewrite that baseline (only when a change to play is meant; say why in the commit)
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { seedRandom } from '@prime-time/engine/core/rng.js';
import { Match, autoInput } from '../src/game.js';
import { TEAMS } from '../src/teams.js';

const MODE = process.argv.includes('--update') ? 'update' : process.argv.includes('--check') ? 'check' : null;
const ARGS = MODE ? [] : process.argv.slice(2);   // the baseline is always the same 30 games
const N = Number(ARGS[0]) || 30, INN = Number(ARGS[1]) || 9, HUMAN = ARGS[2] || 'none';
const c = { pa: 0, pitches: 0, k: 0, bb: 0, hbp: 0, hr: 0, h: 0, single: 0, double: 0, triple: 0, out: 0, ground: 0, fly: 0, dp: 0, fc: 0, err: 0, foul: 0, whiff: 0, take: 0, strike: 0, ball: 0, runs: 0, innings: 0, games: 0, plays: 0, playT: 0, maxPlayT: 0, hits: 0, ev: 0, evN: 0, sf: 0 };
const kinds = {};
let bad = 0;
for (let i = 0; i < N; i++) {
  seedRandom(1000 + i);
  const a = TEAMS[i % 8], h = TEAMS[(i * 3 + 1) % 8 === i % 8 ? (i + 1) % 8 : (i * 3 + 1) % 8];
  const m = new Match({ away: a.id, home: h.id, innings: INN, human: HUMAN });
  let n = 0, lastPlay = null;
  while (!m.done && n++ < 2_000_000) {
    if (HUMAN !== 'none') autoInput(m);
    m.step();
    for (const e of m.drain()) {
      if (e.type === 'result') { kinds[e.kind] = (kinds[e.kind] || 0) + 1; if (e.pa) c.pa++; }
      if (e.type === 'hit') { c.ev += e.ev; c.evN++; c.hits++; }
      if (e.type === 'whiff') c.whiff++;
      if (e.type === 'release') c.pitches++;
    }
    if (m.play && m.play.over && m.play !== lastPlay) { lastPlay = m.play; c.plays++; c.playT += m.play.t; c.maxPlayT = Math.max(c.maxPlayT, m.play.t); if (m.play.end === 'cap') { bad++; console.log('CAP', i, 'ev', m.play.ev.toFixed(1), 'la', m.play.la.toFixed(0), 'ball', m.play.ball.state, m.play.ball.x.toFixed(0), m.play.ball.z.toFixed(0), 'holder', m.play.holder, 'plan', !!m.play.plan, m.play.R.map((r) => r.id.slice(-3) + ':' + r.state + ':' + r.s.toFixed(2)).join(' '), m.play.F.map((f) => f.pos + (f.has ? '*' : '') + (f.fumble > 0 ? 'f' : '')).join(',')); } }
    const g = m.g;
    if (g.outs > 3 || g.balls > 3 || g.strikes > 2 || !Number.isFinite(g.score.home)) { bad++; console.log('invariant!', g); break; }
  }
  if (!m.done) { bad++; console.log('did not finish', i); }
  c.runs += m.g.score.home + m.g.score.away; c.games++;
  c.innings += (m.g.line.home.length + m.g.line.away.length) / 2;
}
const K = kinds, pa = c.pa;
const pct = (x) => (100 * x / pa).toFixed(1) + '%';
console.log(`games ${c.games}  innings/game ${(c.innings / c.games).toFixed(1)}  runs/team/9 ${(c.runs / c.games / 2 / (c.innings / c.games) * 9).toFixed(2)}  pitches/PA ${(c.pitches / pa).toFixed(2)}  PA/game ${(pa / c.games).toFixed(0)}`);
console.log(`K ${pct(K.strikeout || 0)}  BB ${pct(K.walk || 0)}  HBP ${pct(K.hbp || 0)}  1B ${pct(K.single || 0)}  2B ${pct((K.double || 0))}  3B ${pct(K.triple || 0)}  HR ${pct(K.homer || 0)}  out-in-play ${pct(K.out || 0)}  FC ${pct(K.fc || 0)}  DP ${pct(K.dp || 0)}  E ${pct(K.error || 0)}`);
console.log('all kinds', JSON.stringify(K));
console.log(`balls in play/pitch ${(c.hits / c.pitches * 100).toFixed(1)}%  whiffs/pitch ${(c.whiff / c.pitches * 100).toFixed(1)}%  avg EV ${(c.ev / c.evN).toFixed(1)} m/s  play length avg ${(c.playT / c.plays).toFixed(1)} s max ${c.maxPlayT.toFixed(1)} s  bad ${bad}`);

// ---- the baseline and the gate
const BASE = fileURLToPath(new URL('./balance.baseline.json', import.meta.url));
const BAND = { runs: 0.3, k: 1, bb: 1, hr: 0.5, pitches: 0.15 };   // runs per team per 9; percent of plate appearances; pitches per plate appearance
const num = (x) => Number(x.toFixed(2));
const now = { runs: num(c.runs / c.games / 2 / (c.innings / c.games) * 9), k: num(100 * (K.strikeout || 0) / pa), bb: num(100 * (K.walk || 0) / pa), hr: num(100 * (K.homer || 0) / pa), pitches: num(c.pitches / pa) };
if (MODE === 'update') { writeFileSync(BASE, JSON.stringify(now, null, 1) + '\n'); console.log('Wrote the balance baseline.', JSON.stringify(now)); }
let out = 0;
if (MODE === 'check') {
  const base = JSON.parse(readFileSync(BASE, 'utf8'));
  for (const k of Object.keys(BAND)) if (!(Math.abs(now[k] - base[k]) <= BAND[k])) { out++; console.log(`  OUT OF BAND ${k}: ${now[k]} (baseline ${base[k]}, band ${BAND[k]})`); }
  console.log(out || bad ? `BALANCE MOVED: ${out} outside the band, ${bad} bad matches or plays.` : 'Balance is inside the band.');
}
if (MODE && (out || bad)) process.exit(1);
