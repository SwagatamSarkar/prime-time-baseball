import test from 'node:test';
import assert from 'node:assert/strict';
import { seedRandom } from '@prime-time/engine/core/rng.js';
import { Match } from '../src/game.js';
import { stealFrom, stealChance, runTime, throwTime } from '../src/steal.js';

const at = (bases, extra = {}) => ({ bases, outs: 0, balls: 0, strikes: 0, ...extra });

test('the lead runner with an open base goes, never home', () => {
  assert.equal(stealFrom(at(['a', null, null])), 1);
  assert.equal(stealFrom(at(['a', 'b', null])), 2);
  assert.equal(stealFrom(at([null, 'b', 'c'])), 0);
  assert.equal(stealFrom(at(['a', 'b', 'c'])), 0);
});

test('the computer sends fast runners, not slow ones, and not on ball three', () => {
  assert.ok(stealChance(at(['a', null, null]), 0.75, 0) > 0);
  assert.equal(stealChance(at(['a', null, null]), 0.4, 0), 0);
  assert.equal(stealChance(at(['a', null, null], { balls: 3 }), 0.75, 0), 0);
});

test('a faster runner arrives sooner; a pitch in the dirt and a weak arm give him longer', () => {
  assert.ok(runTime(0.8, 1, 0.4) < runTime(0.3, 1, 0.4));
  assert.ok(throwTime(1, 0.5, 0.1) > throwTime(1, 0.5, 0.9));
  assert.ok(throwTime(1, 0.2, 0.9) > throwTime(1, 0.8, 0.9));
});

/** A person bats with a runner on first and takes one pitch with the runner going. */
function send(seed, { speed, rig } = {}) {
  seedRandom(seed);
  const m = new Match({ away: 'coyotes', home: 'gulls', innings: 3, human: 'away' });
  const id = m.rosters.away.lineup[8].id;
  m.g = { ...m.g, bases: [id, null, null] };
  if (speed !== undefined) m.players[id] = { ...m.players[id], speed };
  assert.ok(m.orderSteal());
  if (rig) rig(m);
  const types = [];
  for (let i = 0; i < 2000 && m.phase !== 'result'; i++) { m.step(); for (const e of m.drain()) types.push(e.type); }
  return { m, id, types };
}

test('a steal ends with the runner on second or an out, and the batter stays up', () => {
  let safe = 0, out = 0;
  for (let s = 1; s <= 60; s++) {
    const { m, id, types } = send(s, { speed: 0.6 });
    if (!types.includes('throwDown')) continue;          // hit by the pitch, or walked
    if (m.g.bases[1] === id) { safe++; assert.equal(m.g.outs, 0); } else { out++; assert.equal(m.g.outs, 1); assert.equal(m.g.bases[0], null); }
    assert.equal(m.g.pa, 0);
    assert.equal(m.stats.steals.away + m.stats.caught.away, 1);
  }
  assert.ok(safe > 0 && out > 0, `${safe} safe, ${out} out`);
});

test('strike three and caught stealing is a double play', () => {
  for (let s = 1; s <= 40; s++) {
    const { m, types } = send(s, { speed: 0, rig: (m) => { m.g = { ...m.g, strikes: 2 }; } });
    if (!types.includes('throwDown') || m.g.outs !== 2) continue;
    assert.equal(m.g.pa, 1); assert.match(m.banner.text, /Strikeout, caught stealing/); return;
  }
  assert.fail('no strikeout with the runner thrown out in forty tries');
});
