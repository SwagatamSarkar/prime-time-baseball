import test from 'node:test';
import assert from 'node:assert/strict';
import { seedRandom } from '@prime-time/engine/core/rng.js';
import { Match } from '../src/game.js';
import { pickoffChance, pickoffTry } from '../src/steal.js';
import * as R from '../src/rules/index.js';

test('a runner about to go is easier to pick off; the computer throws over more to a fast one, and seldom to second', () => {
  assert.ok(pickoffChance(0.7, true) > 3 * pickoffChance(0.7, false));
  const at = (bases) => ({ bases });
  assert.ok(pickoffTry(at(['a', null, null]), 0.8) > pickoffTry(at(['a', null, null]), 0.4));
  assert.ok(pickoffTry(at([null, 'a', null]), 0.8) < pickoffTry(at(['a', null, null]), 0.8));
  assert.equal(pickoffTry(at([null, null, 'a']), 0.8), 0);
});

test('two throws over to a batter, and a new batter starts again', () => {
  let g = { ...R.newGame(), bases: ['a', null, null] };
  g = R.apply(g, { type: 'pickoff', from: 1, out: false }).state;
  g = R.apply(g, { type: 'pickoff', from: 1, out: false }).state;
  assert.equal(g.throwsOver, 2);
  assert.ok(R.apply(g, { type: 'pickoff', from: 1, out: true }).outcome.refused);
  assert.ok(!R.legalActions(g).some((a) => a.type === 'pickoff'));
  g = R.apply(g, { type: 'intentionalWalk', runnerId: 'b' }).state;
  assert.equal(g.throwsOver, 0);
});

/** A person pitches with a computer runner on first, and throws over once. */
function throwOnce(seed) {
  seedRandom(seed);
  const m = new Match({ away: 'coyotes', home: 'gulls', innings: 3, human: 'home' });
  const id = m.rosters.away.lineup[8].id;
  m.g = { ...m.g, bases: [id, null, null] };
  assert.ok(m.pickoff());
  assert.equal(m.phase, 'pickoff');
  assert.ok(!m.pitchStart(), 'no pitch while the throw is on its way');
  for (let i = 0; i < 1000 && m.phase === 'pickoff'; i++) m.step();
  return { m, id };
}

test('a throw over ends with the runner back on the bag or out, and the batter stays up', () => {
  let back = 0, out = 0;
  for (let s = 1; s <= 200; s++) {
    const { m, id } = throwOnce(s);
    assert.equal(m.g.pa, 0);
    if (m.g.bases[0] === id) { back++; assert.equal(m.phase, 'ready'); assert.equal(m.g.outs, 0); }
    else { out++; assert.equal(m.phase, 'result'); assert.equal(m.g.outs, 1); assert.equal(m.stats.pickedOff.away, 1); assert.match(m.banner.text, /Picked off/); }
  }
  assert.ok(back > out && out > 0, `${back} back, ${out} out`);
});

test('a throw over makes the runner break later', () => {
  seedRandom(7);
  const run = (throws) => {
    seedRandom(7);
    const m = new Match({ away: 'coyotes', home: 'gulls', innings: 3, human: 'away' });
    m.g = { ...m.g, bases: [m.rosters.away.lineup[8].id, null, null], throwsOver: throws };
    m.breakForBase(0); return m.running.total;
  };
  assert.ok(run(2) > run(0));
});
