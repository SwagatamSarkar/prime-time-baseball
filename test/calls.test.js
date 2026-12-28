// Named situations for the situational calls.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, apply, isInfieldFly } from '../src/rules/index.js';

const at = (over = {}) => ({ ...newGame({ innings: 3 }), strikes: 2, ...over });
const strike3 = (g, extra = {}) => apply(g, { type: 'pitch', kind: 'strike', runnerId: 'b', ...extra });

test('a foul with two strikes leaves the count alone; a foul tip is strike three', () => {
  assert.equal(apply(at(), { type: 'pitch', kind: 'foul' }).state.strikes, 2);
  const r = apply(at(), { type: 'pitch', kind: 'tip' });
  assert.equal(r.outcome.kind, 'strikeout'); assert.equal(r.outcome.rule, 'foul-tip'); assert.equal(r.state.outs, 1);
});
test('a bunt foul with two strikes is strike three', () => assert.equal(apply(at(), { type: 'pitch', kind: 'buntFoul' }).outcome.rule, 'bunt-foul'));

test('dropped third strike: first base empty, the batter can reach', () => {
  const r = strike3(at(), { dropped: true, safe: true });
  assert.equal(r.outcome.kind, 'droppedThird'); assert.equal(r.state.bases[0], 'b'); assert.equal(r.state.outs, 0);
});
test('dropped third strike: thrown out at first', () => assert.equal(strike3(at(), { dropped: true, safe: false }).state.outs, 1));
test('dropped third strike: not allowed with first base taken and fewer than two out', () => {
  const r = strike3(at({ bases: ['a', null, null], outs: 1 }), { dropped: true, safe: true });
  assert.equal(r.outcome.kind, 'strikeout'); assert.equal(r.state.outs, 2);
});
test('dropped third strike: two out and bases loaded, a run is forced in', () => {
  const r = strike3(at({ bases: ['a', 'c', 'd'], outs: 2 }), { dropped: true, safe: true });
  assert.equal(r.outcome.runs, 1); assert.equal(r.state.score.away, 1);
});

test('intentional walk: the batter takes first whatever the count', () => {
  const r = apply(at(), { type: 'intentionalWalk', runnerId: 'b' });
  assert.equal(r.outcome.rule, 'intentional-walk'); assert.equal(r.state.bases[0], 'b'); assert.equal(r.state.strikes, 0);
});

const fly = { outs: 0, first: true, second: true, fair: true, launch: 55, fielder: 'SS', easy: true };
for (const [name, over, want] of [
  ['first and second, nobody out, easy pop-up', {}, true],
  ['one out', { outs: 1 }, true],
  ['two out', { outs: 2 }, false],
  ['only a runner on first', { second: false }, false],
  ['a line drive', { launch: 15 }, false],
  ['an outfielder’s ball', { fielder: 'CF' }, false],
  ['a hard chance', { easy: false }, false],
  ['foul', { fair: false }, false],
]) test(`infield fly: ${name}`, () => assert.equal(isInfieldFly({ ...fly, ...over }), want));
