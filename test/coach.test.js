import { test } from 'node:test';
import assert from 'node:assert/strict';
import { controlsHint, pressTime, swingCue, swingFeedback } from '../src/coach.js';
import { judgeSwing, SWING_LAG } from '../src/bat.js';
import { makePitch } from '../src/pitch.js';
import { DIFFICULTY } from '../src/teams.js';

const pitch = makePitch({ type: 'FB', aim: [0, 0.8] });
const batter = { contact: 0.6, power: 0.5, hand: 'R' };
const swing = (tPress, rx = 0, ry = 0.8) => ({ tPress, rx, ry, j: judgeSwing({ pitch, tPress, rx, ry, batter, diff: DIFFICULTY.pro, rnd: () => 0.5 }) });

test('pressing when the ring closes meets the ball; pressing as it arrives misses', () => {
  const [bx, by] = pitch.at(pitch.tHit);
  assert.equal(swing(pressTime(pitch), bx, by).j.result, 'hit');
  assert.equal(swing(pitch.tHit, bx, by).j.result, 'miss');
  assert.equal(pressTime(pitch), pitch.tHit - SWING_LAG);
});

test('the ring closes to the aim ring at the press time and then goes', () => {
  assert.equal(swingCue(0, pitch).scale, 3);
  assert.deepEqual(swingCue(pressTime(pitch), pitch), { scale: 1, now: true });
  assert.equal(swingCue(pressTime(pitch) + 0.2, pitch), null);
});

test('feedback names the timing and the aim', () => {
  const [bx, by] = pitch.at(pitch.tHit);
  assert.equal(swingFeedback(swing(pressTime(pitch), bx, by)), 'Timing: perfect · aim: on the ball');
  assert.match(swingFeedback(swing(pressTime(pitch) + 0.09, bx, by + 0.15)), /^Late by 0\.09 s · aim: too HIGH$/);
  assert.match(swingFeedback(swing(pressTime(pitch) - 0.09, bx - 0.15, by)), /^Early by 0\.09 s · aim: too far INSIDE$/);
  assert.match(swingFeedback(swing(pressTime(pitch), bx - 0.15, by), 'L'), /OUTSIDE$/);
});

test('the controls line follows the moment and the device', () => {
  const m = { phase: 'ready', humanBats: false, humanPitches: true, opts: { assist: 'full' } };
  assert.match(controlsHint(m, { touch: true }), /tap PITCH/);
  assert.match(controlsHint({ ...m, phase: 'meter' }), /Space when the bar/);
  const bat = { ...m, humanBats: true, humanPitches: false };
  assert.match(controlsHint(bat, { touch: true }), /tap SWING when the white ring closes/);
  assert.match(controlsHint(bat, { ring: false }), /just BEFORE/);
  assert.equal(controlsHint({ ...bat, phase: 'play' }), '');
  assert.equal(controlsHint({ ...bat, swung: {} }), '');
});
