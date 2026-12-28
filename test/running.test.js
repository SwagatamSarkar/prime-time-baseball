// Named running situations. Bases are 1, 2, 3 and 4 (home). `man(start)` is a runner who held that base at the pitch;
// start 0 is the batter.
import test from 'node:test';
import assert from 'node:assert/strict';
import { seedRandom } from '@prime-time/engine/core/rng.js';
import { isForced, nextBaseTaken, retreatTaken, mustRetouch } from '../src/rules/index.js';
import { Match } from '../src/game.js';
import { TEAMS, fieldersOf } from '../src/teams.js';
import { PARKS } from '../src/field.js';
import { launch } from '../src/physics.js';
import { startPlay, stepPlay } from '../src/play.js';

const man = (start, over = {}) => ({ start, base: start, s: start, state: start ? 'hold' : 'run', isBatter: start === 0, ...over });

const FORCE = [
  ['the batter is forced to first', [man(0)], 0, true],
  ['a runner on first is forced by the batter', [man(0), man(1)], 1, true],
  ['still forced after the batter has passed first', [man(0, { base: 1, s: 1.4 }), man(1, { s: 1.6 })], 1, true],
  ['no longer forced once second is reached', [man(0), man(1, { base: 2, s: 2 })], 1, false],
  ['no longer forced when the batter is out', [man(0, { state: 'out' }), man(1)], 1, false],
  ['a runner on second with first empty is not forced', [man(0), man(2)], 1, false],
  ['bases loaded: the man on third is forced home', [man(0), man(1), man(2), man(3)], 3, true],
  ['bases loaded, the man from first put out: third is no longer forced', [man(0), man(1, { state: 'out' }), man(2), man(3)], 3, false],
  ['the batter past first is not forced on', [man(0, { base: 1, s: 1 })], 0, false],
];
for (const [name, runners, i, want] of FORCE) test(`force: ${name}`, () => assert.equal(isForced(runners, runners[i]), want));

test('two runners may not hold one base', () => {
  const lead = man(2), back = man(1);
  assert.ok(nextBaseTaken([back, lead], back));
  assert.ok(!nextBaseTaken([back, { ...lead, state: 'run' }], back), 'the man ahead is leaving');
  const batter = man(0);
  assert.ok(!nextBaseTaken([batter, man(1)], batter), 'the batter may always run to first');
});

test('a runner cannot go back to a base the man behind has reached', () => {
  const lead = man(2, { s: 2.3, state: 'back' }), behind = man(1, { base: 2, s: 2 });
  assert.ok(retreatTaken([behind, lead], lead));
  assert.ok(!retreatTaken([man(1), lead], lead));
});

test('tag-up: after a catch, anyone off their base must go back', () => {
  assert.ok(mustRetouch(man(2, { s: 2.5 })));
  assert.ok(mustRetouch(man(2, { base: 4, s: 4, state: 'scored' })));
  assert.ok(!mustRetouch(man(2)));
  assert.ok(!mustRetouch(man(0, { s: 0.9 })), 'the batter is already out');
});

test('seeded games: no two runners on a base, never more than three outs, the score never drops, every game ends', () => {
  for (let seed = 1; seed <= 250; seed++) {
    seedRandom(seed * 7919);
    const m = new Match({ away: TEAMS[seed % 14].id, home: TEAMS[(seed + 3) % 14].id, innings: 3, human: 'none' });
    let n = 0, last = 0;
    while (!m.done && n++ < 3e6) {
      m.step(); m.events.length = 0;
      const g = m.g, on = g.bases.filter(Boolean), runs = g.score.home + g.score.away;
      assert.ok(g.outs <= 3 && new Set(on).size === on.length && runs >= last, `seed ${seed}: ${JSON.stringify(g)}`);
      last = runs;
      const p = m.play;
      if (p && p.over && !p.checked && !['foul', 'homer'].includes(p.result.kind)) {
        p.checked = true;
        if (p.outsBefore + p.outs.length < 3) {
          const to = p.result.runners.filter((r) => r.to >= 1 && r.to <= 3).map((r) => r.to);
          assert.equal(new Set(to).size, to.length, `seed ${seed}: two on one base ${JSON.stringify(p.result.runners)}`);
        }
      }
    }
    assert.ok(m.done, `seed ${seed} did not finish`);
  }
});

test('a runner caught off base by a fly is put out by a throw back to the base they left', () => {
  const ball = launch(38, 30, 20, 0.5);                     // a routine fly to right
  const rosters = fieldersOf(TEAMS[0]);
  const play = startPlay({ ball, park: PARKS[0], fielders: rosters, runners: [{ id: 'r', base: 1, speed: 0.5 }], batter: { id: 'b', speed: 0.5 }, rnd: () => 0.5 });
  Object.assign(play.R[1], { s: 1.95, state: 'run' });      // the runner has gone too far to get back
  while (stepPlay(play)) { /* to the end */ }
  assert.deepEqual(play.outs.map((o) => o.how), ['flyout', 'doubled']);
  assert.equal(play.result.outs, 2);
});
