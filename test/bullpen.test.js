import test from 'node:test';
import assert from 'node:assert/strict';
import { seedRandom } from '@prime-time/engine/core/rng.js';
import { Match } from '../src/game.js';
import { reliefChoice, staminaFor, tiredness, worn, MIN_STAMINA } from '../src/bullpen.js';
import { TEAMS, rosterOf, benchOf, bullpenOf } from '../src/teams.js';
import * as R from '../src/rules/index.js';

test('every club has a starter and three relievers with their own names and numbers, and its roster is unchanged', () => {
  for (const t of TEAMS) {
    const { starter, relievers } = bullpenOf(t), all = [...rosterOf(t).hitters, starter, ...benchOf(t), ...relievers];
    assert.equal(starter.id, rosterOf(t).pitcher.id);
    assert.equal(rosterOf(t).pitcher.stamina, undefined);
    assert.deepEqual(relievers.map((p) => p.role), ['long', 'setup', 'closer']);
    assert.equal(new Set(all.map((p) => p.name)).size, all.length, t.id);
    assert.equal(new Set(all.map((p) => p.num)).size, all.length, t.id);
  }
});

test('a pitcher tires past their stamina, which is shorter in a short game', () => {
  const p = { stamina: 80, velocity: 0.6, control: 0.6, movement: 0.6 };
  assert.equal(staminaFor(p, 9), 80);
  assert.equal(staminaFor(p, 3), 34);
  assert.equal(staminaFor({ stamina: 24 }, 3), MIN_STAMINA);
  assert.equal(tiredness(80, 80), 0);
  assert.ok(tiredness(90, 80) > 0 && tiredness(90, 80) < 1);
  assert.equal(tiredness(200, 80), 1);
  assert.equal(worn(p, 0), p);
  assert.ok(worn(p, 1).velocity < p.velocity && worn(p, 1).control < p.control && worn(p, 1).movement < p.movement);
});

const arms = [{ role: 'long' }, { role: 'setup' }, { role: 'closer' }];
const game = (over = {}) => { const g = { ...R.newGame({ innings: 9 }), inning: 6, ...over }; g.pitching = { away: { faced: 20, facedThisHalf: 0, finishedHalf: true }, home: { faced: 20, facedThisHalf: 0, finishedHalf: true } }; return g; };
const fresh = { role: 'starter', pitches: 50, runs: 1, stamina: 80 }, spent = { ...fresh, pitches: 100 };

test('the manager leaves a fresh pitcher in, takes out a tired or a battered one, and saves the closer', () => {
  assert.equal(reliefChoice(game(), fresh, arms), null);
  assert.equal(reliefChoice(game(), spent, arms).role, 'long');
  assert.equal(reliefChoice(game(), { ...fresh, runs: 5 }, arms).role, 'long');
  assert.equal(reliefChoice(game({ inning: 8 }), spent, arms).role, 'setup');
  assert.equal(reliefChoice(game({ inning: 9, score: { away: 2, home: 3 } }), fresh, arms).role, 'closer');
  assert.equal(reliefChoice(game({ inning: 9, score: { away: 0, home: 9 } }), fresh, arms), null);
  assert.equal(reliefChoice(game({ balls: 1 }), spent, arms), null, 'mid-count');
  assert.equal(reliefChoice(game(), spent, []), null);
  assert.equal(reliefChoice(game(), { ...fresh, pitches: 89 }, [{ role: 'closer' }]), null, 'not spent enough to use the closer early');
});

const human = () => { seedRandom(7); return new Match({ away: TEAMS[0].id, home: TEAMS[1].id, innings: 3, human: 'home' }); };
const faced = (m, n) => { m.g = { ...m.g, pitching: { ...m.g.pitching, [m.fielding]: { faced: n, facedThisHalf: n, finishedHalf: false } } }; };

test('a person changes pitcher after three batters, and the one taken out cannot come back', () => {
  const m = human(), starter = m.pitcher, pick = m.bullpens.home[1];
  assert.ok(!m.canChangePitcher(), 'nobody faced yet');
  assert.ok(!m.changePitcher(pick.id));
  faced(m, 3);
  m.work.home.pitches = 40;
  assert.ok(m.tired > 0);
  assert.ok(m.changePitcher(pick.id));
  assert.equal(m.pitcher.id, pick.id);
  assert.equal(m.fieldersFor('home').P.id, pick.id);
  assert.equal(m.work.home.pitches, 0);
  assert.equal(m.tired, 0);
  assert.ok(m.g.removed.includes(starter.id));
  assert.equal(m.bullpens.home.length, 2);
  assert.ok(pick.types.includes(m.sel.type));
  assert.equal(m.stats.changes.home, 1);
  faced(m, 3);
  assert.ok(!m.changePitcher(pick.id), 'already in');
});

test('the computer changes its own pitcher, and nobody changes the person’s', () => {
  const m = human();
  faced(m, 9); m.work.home.pitches = 80; m.newBatter();
  assert.equal(m.pitcher.role, 'starter', 'the person decides');
  seedRandom(7);
  const c = new Match({ away: TEAMS[0].id, home: TEAMS[1].id, innings: 3, human: 'away' });
  faced(c, 9); c.work.home.pitches = 80; c.drain(); c.newBatter();
  assert.notEqual(c.pitcher.role, 'starter');
  assert.ok(c.drain().some((e) => e.type === 'pitchingChange'));
});
