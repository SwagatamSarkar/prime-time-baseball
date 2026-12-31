import test from 'node:test';
import assert from 'node:assert/strict';
import { Match, autoInput } from '../src/game.js';
import { BoxScore } from '../src/boxscore.js';
import { halfStart, halfRecap, dueUp, pitcherLine } from '../src/halftime.js';

const game = () => { const m = new Match({ away: 'coyotes', home: 'gulls', innings: 9, human: 'none' }); m.begin(); return m; };

test('a half with three batters and nothing to show is three up, three down', () => {
  const m = game(), s = halfStart(m);
  m.g.order[s.side] += 3;
  assert.equal(halfRecap(m, s), 'Three up, three down');
  m.g.hits[s.side] += 1; m.g.order[s.side] += 1;
  assert.equal(halfRecap(m, s), 'No runs, 1 hit');
  m.g.score[s.side] += 2; m.stats.walks.home += 2; m.g.errors.home += 1;
  assert.equal(halfRecap(m, s), '2 runs, 1 hit, 2 walks, 1 error');
});

test('three are due up in order, round the end of the lineup', () => {
  const m = game(); m.g.order.away = 7;
  assert.deepEqual(dueUp(m).map((d) => d.place), [8, 9, 1]);
  assert.equal(dueUp(m)[2].player, m.lineups.away[0]);
});

test('the pitcher line follows the game', () => {
  const m = game(), box = new BoxScore(), seen = () => { for (const e of m.drain()) box.onEvent(e, m); };
  for (let i = 0; i < 400000 && m.g.half === 'top'; i++) { autoInput(m); m.step(); seen(); }
  m.g.half = 'top';   // look at the pitcher of the half just played
  const line = pitcherLine(m, box);
  assert.ok(line.pitches >= 3);
  assert.equal(line.strikeouts, m.stats.strikeouts.home);
  assert.equal(line.walks, m.stats.walks.home);
});
