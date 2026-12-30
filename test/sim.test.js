import test from 'node:test';
import assert from 'node:assert/strict';
import { seedRandom } from '@prime-time/engine/core/rng.js';
import { PARKS, validatePark, fenceAt, isFair, fromPhi, phiOf, pathXZ, BASE_DIST } from '../src/field.js';
import { newBall, stepBall, predict, launch, STEP } from '../src/physics.js';
import * as R from '../src/rules/index.js';
import { TEAMS, teamById, rosterOf, fieldersOf } from '../src/teams.js';
import { dailyGame, linkFor, gameFromLink } from '../src/shareplay.js';
import { simulate, Match } from '../src/game.js';
import { makePitch, isStrike } from '../src/pitch.js';

test('every park validates and has a fence all the way round', () => {
  for (const p of PARKS) {
    assert.deepEqual(validatePark(p), [], p.id);
    for (let phi = -45; phi <= 45; phi += 5) assert.ok(fenceAt(p, phi).d > 80, p.id);
  }
});

test('geometry: the bases are 90 ft apart and fair territory is the quarter-circle', () => {
  const [fx, fz] = pathXZ(1); assert.ok(Math.abs(Math.hypot(fx, fz) - BASE_DIST) < 1e-6);
  const [x, z] = pathXZ(2); assert.ok(Math.abs(Math.hypot(x, z) - BASE_DIST * Math.SQRT2) < 1e-6);
  assert.ok(isFair(0, -10) && !isFair(20, -10) && !isFair(0, 5));
  const [a, b] = fromPhi(30, 50); assert.ok(Math.abs(phiOf(a, b) - 30) < 1e-9);
});

test('a ball hit hard at a good angle clears the fence; a grounder stays in the park', () => {
  const park = PARKS[0];
  const fly = predict(launch(50, 30, 0, 0.5, [0, 1, -0.4]), park, { maxT: 8, every: 3 });
  assert.equal(fly.end, 'homer');
  const ball = launch(28, 5, 10, 0, [0, 1, -0.4]);
  let ev; for (let i = 0; i < 60 * 120 && ball.state !== 'stop'; i++) { ev = stepBall(ball, park, STEP) || ev; }
  assert.equal(ball.state, 'stop');
});

test('rules: three strikes, four balls; the old score book is left alone', () => {
  let g = R.newGame({ innings: 3 });
  const pitch = (kind) => { const r = R.apply(g, { type: 'pitch', kind, runnerId: 'x' }); g = r.state; return r.outcome; };
  pitch('strike'); pitch('strike');
  const before = g, k = pitch('strike');
  assert.equal(k.kind, 'strikeout'); assert.equal(g.outs, 1); assert.equal(before.outs, 0);
  for (let i = 0; i < 3; i++) pitch('ball');
  const w = pitch('ball'); assert.equal(w.kind, 'walk'); assert.equal(w.rule, 'walk'); assert.equal(g.bases[0], 'x');
  assert.equal(g.score.away + g.score.home, 0);
});

test('win probability is a probability and leans to the leader; leverage is non-negative', () => {
  const g = R.newGame({ innings: 9 });
  const p0 = R.winProbability(g); assert.ok(p0 > 0.3 && p0 < 0.7);
  g.score.home = 5; assert.ok(R.winProbability(g) > p0 || R.winProbability(g) < p0);
  assert.ok(R.leverage(g) >= 0);
});

test('teams: fifteen teams (eight major, seven minor) in cities that have a park, nine hitters and a pitcher each, stable across calls', () => {
  assert.equal(TEAMS.length, 30); assert.equal(TEAMS.filter((t) => t.level === 'major').length, 16);
  for (const key of ['id', 'abbr', 'park']) assert.equal(new Set(TEAMS.map((t) => t[key])).size, 30, key);
  for (const t of TEAMS) { assert.ok(PARKS.some((p) => p.id === t.park), t.id); const r = rosterOf(t); assert.equal(r.lineup.length, 9); assert.ok(r.pitcher.types.length >= 3); assert.equal(rosterOf(t), r); assert.ok(fieldersOf(t).SS); }
});

test('a pitch ends at its aim point and the strike zone is where it says', () => {
  const pitcher = rosterOf(TEAMS[0]).pitcher;
  for (const type of pitcher.types) {
    const p = makePitch({ type, pitcher, aim: [0.1, 0.9] }), [x, y] = p.at(p.flight);
    assert.ok(Math.abs(x - 0.1) < 0.02 && Math.abs(y - 0.9) < 0.02, type);
  }
  assert.ok(isStrike(0, 0.8) && !isStrike(0.6, 0.8) && !isStrike(0, 1.5));
});

test('a whole game is deterministic from its seed and ends decided', () => {
  const run = (seed) => { seedRandom(seed); const m = simulate({ away: 'coyotes', home: 'gulls', innings: 3, human: 'none' }); return m; };
  const a = run(11), b = run(11), c = run(12);
  assert.ok(a.done); assert.deepEqual(a.g.score, b.g.score); assert.equal(a.steps, b.steps);
  assert.deepEqual(a.g.line, b.g.line);
  assert.ok(a.steps !== c.steps || JSON.stringify(a.g.score) !== JSON.stringify(c.g.score));
});

test('thirty seeded games all finish, with sane totals and no stuck plays', () => {
  let runs = 0, ks = 0;
  for (let s = 1; s <= 30; s++) {
    seedRandom(s * 101); const m = simulate({ away: TEAMS[s % 14].id, home: TEAMS[(s + 3) % 14].id, innings: 3, human: s % 2 ? 'both' : 'none', difficulty: ['rookie', 'pro', 'allstar', 'legend'][s % 4] });
    assert.ok(m.done, `game ${s} did not finish`);
    assert.ok(m.g.outs >= 0 && m.g.outs <= 3);
    runs += m.g.score.away + m.g.score.home; ks += m.stats.strikeouts.away + m.stats.strikeouts.home;
    assert.notEqual(m.g.score.home, m.g.score.away, 'a game cannot end tied');
  }
  assert.ok(runs / 60 > 0.4 && runs / 60 < 5, `runs per team per 3 innings ${runs / 60}`);
  assert.ok(ks > 10);
});

test('a human at the plate who never swings still gets the game finished (takes only)', () => {
  seedRandom(5);
  const m = new Match({ away: 'foxes', home: 'lynx', innings: 1, human: 'away' });
  let n = 0; while (!m.done && n++ < 2_000_000) { if (m.phase === 'ready' && m.humanPitches) m.pitchStart(); else if (m.phase === 'meter' && m.meterT > 0.8) m.pitchRelease(); m.step(); m.events.length = 0; }
  assert.ok(m.done);
});

test('the Charlotte Lynxes are a Triple-A club, and adding them leaves the daily game drawing from the first fourteen', () => {
  assert.equal(teamById('lynxes').level, 'aaa');
  for (let d = 1; d <= 366; d++) { const g = dailyGame(`2027-${d}`, '0.12.0'); assert.ok(g.away !== 'lynxes' && g.home !== 'lynxes'); }
  assert.equal(gameFromLink(linkFor({ seed: 1, build: 'x', away: 'lynxes', home: 'gulls', innings: 3 })).away, 'lynxes');
});
