// Named situations: steals, pickoffs, wild pitches, substitutions, legal actions and suggested plays.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, apply, legalActions, canChangePitcher, scorePlay, profileFor, PROFILES } from '../src/rules/index.js';
import { suggest } from '../src/suggest.js';

const at = (over = {}) => ({ ...newGame({ innings: 3 }), ...over });
const bases = (a, b, c) => [a || null, b || null, c || null];

test('a safe steal moves the runner and leaves the count alone', () => {
  const r = apply(at({ bases: bases('a'), balls: 1 }), { type: 'steal', from: 1, safe: true });
  assert.deepEqual(r.state.bases, bases(null, 'a')); assert.equal(r.state.balls, 1); assert.equal(r.outcome.rule, 'stolen-base');
});
test('caught stealing is an out', () => assert.equal(apply(at({ bases: bases('a') }), { type: 'steal', from: 1, safe: false }).state.outs, 1));
test('stealing home scores', () => assert.equal(apply(at({ bases: bases(0, 0, 'c') }), { type: 'steal', from: 3, safe: true }).state.score.away, 1));
test('nobody may steal a base that is taken', () => assert.ok(apply(at({ bases: bases('a', 'b') }), { type: 'steal', from: 1, safe: true }).outcome.refused));
test('a pickoff can end the half', () => {
  const r = apply(at({ bases: bases('a'), outs: 2 }), { type: 'pickoff', from: 1, out: true });
  assert.equal(r.outcome.end, 'half'); assert.equal(r.state.half, 'bot');
});
for (const type of ['wildPitch', 'passedBall']) test(`${type}: every runner moves up one base`, () => {
  const r = apply(at({ bases: bases('a', 0, 'c') }), { type });
  assert.deepEqual(r.state.bases, bases(null, 'a')); assert.equal(r.outcome.runs, 1);
});

test('a new pitcher must face three batters', () => {
  let g = at();
  assert.ok(!canChangePitcher(g, 'home'));
  for (let i = 0; i < 2; i++) for (let s = 0; s < 3; s++) g = apply(g, { type: 'pitch', kind: 'strike' }).state;
  assert.ok(!canChangePitcher(g, 'home'), 'two batters are not enough');
  for (let s = 0; s < 3; s++) g = apply(g, { type: 'pitch', kind: 'strike' }).state;
  assert.equal(g.half, 'bot');
  assert.ok(canChangePitcher(g, 'home'), 'three faced');
});
test('a player taken out cannot come back', () => {
  const first = apply(at(), { type: 'pinchHit', side: 'away', inId: 'bench', outId: 'a1' });
  assert.equal(first.outcome, null);
  assert.ok(apply(first.state, { type: 'pinchHit', side: 'away', inId: 'a1', outId: 'bench' }).outcome.refused);
});
test('a pinch runner takes the base', () => {
  const r = apply(at({ bases: bases('slow') }), { type: 'pinchRun', side: 'away', inId: 'quick', outId: 'slow' });
  assert.deepEqual(r.state.bases, bases('quick'));
});

test('legal actions follow the bases', () => {
  const types = (g) => legalActions(g).map((a) => a.type);
  assert.ok(!types(at()).includes('steal'));
  assert.ok(types(at({ bases: bases('a') })).includes('steal'));
  assert.ok(!types(at()).includes('changePitcher'));
});

const lateJam = () => at({ inning: 3, outs: 2, bases: bases(null, 'b') });
test('suggestion: walk the big hitter late with first base open', () => {
  const [tip] = suggest(lateJam(), { power: 0.8 });
  assert.equal(tip.action, 'intentionalWalk'); assert.ok(tip.reason);
});
test('suggestions are offered only for what the game can do', () => {
  const g = at({ bases: bases('a') });
  assert.deepEqual(suggest(g, { speed: () => 0.9 }, ['intentionalWalk']), []);
  assert.equal(suggest(g, { speed: () => 0.9 })[0].action, 'steal');
});

test('why: a force out at second is flagged as surprising', () => {
  const man = (start, base, state) => ({ id: `r${start}`, start, base, s: base, state });
  const res = scorePlay({ end: null, outsBefore: 0, outs: [{ id: 'r1', how: 'force', force: true, t: 1 }], R: [man(0, 1, 'hold'), man(1, 1, 'out')], scored: [], la: 0, errors: 0, misplays: [], firstFielder: 'SS' });
  assert.equal(res.note.rule, 'force-out');
});

test('the home team’s level picks the rules; Triple-A matches MLB today', () => {
  assert.equal(profileFor('major').name, 'mlb');
  for (const level of ['aaa', 'aa', 'a']) assert.equal(profileFor(level).name, 'aaa');
  assert.deepEqual({ ...PROFILES.aaa, name: '' }, { ...PROFILES.mlb, name: '' });
});
