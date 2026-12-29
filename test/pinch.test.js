import test from 'node:test';
import assert from 'node:assert/strict';
import { seedRandom } from '@prime-time/engine/core/rng.js';
import { Match, PINCH_WAIT } from '../src/game.js';
import { pinchChoice, bestBat } from '../src/pinch.js';
import { TEAMS, rosterOf, benchOf } from '../src/teams.js';
import * as R from '../src/rules/index.js';

const late = (over = {}) => ({ ...R.newGame({ innings: 3 }), inning: 3, bases: ['r', null, null], ...over });
const weak = { contact: 0.3, eye: 0.3, power: 0.3 }, strong = { contact: 0.8, eye: 0.6, power: 0.8 };

test('every club has three bench bats with their own names and numbers', () => {
  for (const t of TEAMS) {
    const all = [...rosterOf(t).hitters, rosterOf(t).pitcher, ...benchOf(t)];
    assert.equal(benchOf(t).length, 3);
    assert.equal(new Set(all.map((p) => p.name)).size, all.length, t.id);
    assert.equal(new Set(all.map((p) => p.num)).size, all.length, t.id);
  }
});

test('the computer sends up a bat only late, close and for a clearly weaker hitter', () => {
  assert.equal(pinchChoice(late(), weak, [weak, strong]), strong);
  assert.equal(pinchChoice(late(), strong, [strong]), null, 'no better');
  assert.equal(pinchChoice(late({ inning: 1, innings: 9 }), weak, [strong]), null, 'too early');
  assert.equal(pinchChoice(late({ score: { away: 3, home: 0 } }), weak, [strong]), null, 'ahead');
  assert.equal(pinchChoice(late({ score: { away: 0, home: 6 } }), weak, [strong]), null, 'too far behind');
  assert.equal(pinchChoice(late({ strikes: 1 }), weak, [strong]), null, 'mid-count');
  assert.equal(pinchChoice(late(), weak, []), null);
});

const human = (inning = 1) => {
  seedRandom(7);
  const m = new Match({ away: TEAMS[0].id, home: TEAMS[1].id, innings: 3, human: 'away' });
  if (inning > 1) { m.g = { ...m.g, inning }; m.newBatter(); }
  return m;
};

test('a pinch hitter takes the place in the order and in the field, and the roster is untouched', () => {
  const m = human(3), out = m.batter, pick = bestBat(m.bench), before = rosterOf(m.teams.away).lineup.map((p) => p.id);
  assert.ok(m.pinchHit(pick.id));
  assert.equal(m.batter.id, pick.id);
  assert.equal(m.batter.pos, out.pos);
  if (out.pos !== 'DH') assert.equal(m.fieldersFor('away')[out.pos].id, pick.id);
  assert.ok(m.g.removed.includes(out.id));
  assert.equal(m.bench.length, 2);
  assert.equal(m.stats.pinchHits.away, 1);
  assert.ok(!m.pinchHit(pick.id), 'already in');
  assert.deepEqual(rosterOf(m.teams.away).lineup.map((p) => p.id), before);
});

test('a person gets the bench late, before the first pitch, with time to choose', () => {
  assert.ok(!human().canPinchHit(), 'too early');
  assert.ok(human().timer < PINCH_WAIT);
  const mid = human(3); mid.g = { ...mid.g, strikes: 1 };
  assert.ok(!mid.canPinchHit(), 'mid-count');
  const m = human(3);
  assert.equal(m.timer, PINCH_WAIT);
  m.phase = 'windup';
  assert.ok(!m.pinchHit(m.bench[0].id));
});
