import test from 'node:test';
import assert from 'node:assert/strict';
import { seedRandom } from '@prime-time/engine/core/rng.js';
import { Match } from '../src/game.js';
import { judgeBunt } from '../src/bat.js';
import { buntChance } from '../src/bunt.js';

const pitch = { tHit: 0.45, speed: 36, at: () => [0, 0.8, 0] }, batter = { contact: 0.5, hand: 'R' };
const rnd = () => 0.5;

test('under the ball pops a bunt up, on it keeps it down, far from it misses', () => {
  const judge = (ry) => judgeBunt({ pitch, rx: 0, ry, batter, rnd });
  assert.ok(judge(0.65).ball.la > 20, 'under it');
  assert.ok(judge(0.8).ball.la < 0, 'on it');
  assert.equal(judge(1.3).result, 'miss');
});

test('the computer bunts with a weak hitter to move a runner late in a close game, and never with two strikes', () => {
  const g = { bases: ['a', null, null], outs: 0, strikes: 0, inning: 9, innings: 9 }, weak = { power: 0.3, speed: 0.5 };
  assert.ok(buntChance(g, weak, 0) > 0);
  assert.equal(buntChance(g, { power: 0.7, speed: 0.5 }, 0), 0);
  assert.equal(buntChance({ ...g, strikes: 2 }, weak, 0), 0);
  assert.equal(buntChance({ ...g, outs: 1 }, weak, 0), 0);
});

/** A person bunts one pitch with a runner on first, the bat put where the ball is coming. */
function bunt(seed, { strikes = 0, off = 0 } = {}) {
  seedRandom(seed);
  const m = new Match({ away: 'coyotes', home: 'gulls', innings: 3, human: 'away' });
  const id = m.rosters.away.lineup[8].id;
  m.g = { ...m.g, bases: [id, null, null], strikes };
  assert.ok(m.toggleBunt());
  assert.ok(!m.swing([0, 0.8]), 'no swing while squared');
  let play = false;
  for (let i = 0; i < 6000 && m.phase !== 'result'; i++) {
    if (m.phase === 'flight') { const [x, y] = m.pitch.at(m.pitch.tHit); m.reticle = [x + off, y]; }
    m.step(); for (const e of m.drain()) if (e.type === 'hit') play = e.bunt;
  }
  return { m, id, play };
}

test('a good bunt with a runner on first is usually a sacrifice', () => {
  let n = 0, sacrifice = 0;
  for (let s = 1; s <= 80; s++) {
    const { m, id, play } = bunt(s);
    if (!play) continue;
    n++;
    if (/Sacrifice bunt/.test(m.banner.text)) { sacrifice++; assert.equal(m.g.bases[1], id); assert.equal(m.g.outs, 1); }
  }
  assert.ok(sacrifice > n / 2, `${sacrifice} of ${n}`);
});

test('a foul bunt with two strikes is strike three', () => {
  for (let s = 1; s <= 120; s++) {
    const { m } = bunt(s, { strikes: 2 });
    if (!/Foul bunt|Strikeout/.test(m.banner.text) || m.g.outs !== 1) continue;
    assert.equal(m.stats.strikeouts.home, 1); return;
  }
  assert.fail('no foul bunt in 120 tries');
});

test('a bat that stays squared and nowhere near the ball is a strike', () => {
  const { m, play } = bunt(3, { off: 1 });
  assert.ok(!play); assert.equal(m.g.strikes, 1);
});
