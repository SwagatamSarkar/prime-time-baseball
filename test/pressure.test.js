import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pressureOf, Momentum } from '../src/pressure.js';
import * as R from '../src/rules/index.js';

const game = (over = {}) => ({ ...R.newGame({ innings: 9 }), ...over });

test('a quiet first inning is calm', () => {
  const p = pressureOf(game());
  assert.equal(p.level, 0); assert.equal(p.label, 'Calm'); assert.equal(p.note, '');
});

test('late, close, loaded and two out is clutch, and says why', () => {
  const p = pressureOf(game({ inning: 9, half: 'bot', outs: 2, bases: ['a', 'b', 'c'], score: { away: 4, home: 3 } }));
  assert.equal(p.label, 'Clutch'); assert.equal(p.note, 'Bases loaded · Tying run on third');
});

test('the run that matters is named', () => {
  assert.equal(pressureOf(game({ inning: 9, half: 'bot', score: { away: 2, home: 2 }, bases: [null, 'b', null] })).note, 'Winning run on second');
  assert.equal(pressureOf(game({ inning: 5, half: 'top', score: { away: 1, home: 3 }, bases: ['a', null, null] })).note, 'Tying run at the plate');
  assert.equal(pressureOf(game({ inning: 2, half: 'top', score: { away: 0, home: 0 } })).note, '');
});

test('momentum goes to the side that scored and fades with the batters after', () => {
  const m = new Momentum(game());
  assert.equal(m.value, 0);
  assert.ok(m.update(game({ score: { away: 3, home: 0 } }), true) < 0);
  const hot = m.value; assert.ok(hot < -0.3);
  for (let i = 0; i < 4; i++) m.update(game({ score: { away: 3, home: 0 } }), true);
  assert.ok(m.value > hot * 0.3 && m.value < 0);
});
