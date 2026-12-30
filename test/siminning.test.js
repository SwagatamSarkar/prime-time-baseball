import test from 'node:test';
import assert from 'node:assert/strict';
import { seedRandom } from '@prime-time/engine/core/rng.js';
import { Match } from '../src/game.js';
import { canSim, startSim, stepSim, simSummary } from '../src/modes/siminning.js';

const fresh = (seed = 7, opts = {}) => { seedRandom(seed); return new Match({ away: 'coyotes', home: 'gulls', innings: 3, human: 'home', ...opts }); };
const run = (m, sim) => { for (let i = 0; i < 5000; i++) if (stepSim(m, sim, 240)) return; assert.fail('the sim did not stop'); };

test('a sim plays to the end of the half and hands the side back', () => {
  const m = fresh();
  assert.ok(canSim(m));
  const sim = startSim(m);
  run(m, sim);
  assert.equal(m.opts.human, 'home');
  assert.equal(m.phase, 'result');
  assert.equal(m.g.half, 'bot');
  assert.ok(m.pitchCount >= 3);
  assert.match(simSummary(m, sim), /^Simulated: \d+ runs?, \d+ hits?$/);
  assert.equal(canSim(m), false);   // the half has ended: it goes on to the next by itself
  for (let i = 0; i < 1000 && m.phase !== 'ready'; i++) m.step();
  assert.equal(m.batting, 'home');
  assert.ok(m.humanBats);
});

test('asked to stop, it stops after the pitch in progress', () => {
  const m = fresh();
  const sim = startSim(m);
  stepSim(m, sim, 60);
  sim.stop = true;
  run(m, sim);
  assert.equal(m.pitchCount, 1);
  assert.equal(m.opts.human, 'home');
});

test('simming every half finishes the game, and the game still ends the usual way', () => {
  const m = fresh(3);
  const events = [];
  for (let guard = 0; guard < 40 && !m.done; guard++) {
    if (canSim(m)) { const sim = startSim(m); run(m, sim); }
    for (let i = 0; i < 2000 && !m.done && !canSim(m); i++) { m.step(); events.push(...m.drain()); }
  }
  assert.ok(m.done);
  assert.ok(events.some((e) => e.type === 'over'));
  assert.equal(m.opts.human, 'home');
});

test('the same seed sims the same half', () => {
  const play = () => { const m = fresh(11); run(m, startSim(m)); return [m.g.score, m.g.hits, m.pitchCount]; };
  assert.deepEqual(play(), play());
});
