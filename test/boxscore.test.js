import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BoxScore } from '../src/boxscore.js';

test('the box score credits the batter and pitcher who were there at the release', () => {
  const box = new BoxScore(), m = { batter: { id: 'b1', name: 'A Bat' }, pitcher: { id: 'p1', name: 'An Arm' } };
  box.onEvent({ type: 'release' }, m);
  box.onEvent({ type: 'result', kind: 'homer' }, { batter: { id: 'b2', name: 'Next' }, pitcher: m.pitcher });
  box.onEvent({ type: 'release' }, m); box.onEvent({ type: 'result', kind: 'strikeout' }, m);
  assert.deepEqual(box.leaders().map((l) => [l.name, l.line]), [['A Bat', '1 hit, 1 HR'], ['An Arm', '1 K']]);
  box.reset(); assert.deepEqual(box.leaders(), []);
});
