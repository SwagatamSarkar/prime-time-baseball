// Plays many matches with computers on both sides (or human:'none' for the AI-only mode) and prints the numbers that show whether
// the game plays like baseball. Usage: node tools/balance.mjs [games=30] [innings=9] [human=both|none]
import { seedRandom } from '@prime-time/engine/core/rng.js';
import { Match, autoInput } from '../src/game.js';
import { TEAMS } from '../src/teams.js';

const N = Number(process.argv[2]) || 30, INN = Number(process.argv[3]) || 9, HUMAN = process.argv[4] || 'both';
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
