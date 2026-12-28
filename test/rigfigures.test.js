// The rig pitcher and batter (?rig=new), played headless through whole half-innings: every number stays finite, the bat stays in the hands
// and is on the ball at the sim's contact time, and planted feet stay planted.
import test from 'node:test';
import assert from 'node:assert/strict';
import { measure } from '../tools/motion.mjs';

const THREE = await import('three');
const { buildRigFigure, driveBatter } = await import('../src/rigfigures.js');
const { makePitch } = await import('../src/pitch.js');
const { HIT_Z } = await import('../src/field.js');
const { SWING_LAG } = await import('../src/bat.js');

test('planted feet stay put and the bat stays in the hands over computer play', () => {
  const r = measure({ secs: 120, seeds: [7] });
  assert.ok(r['planted foot sliding over 0.5 m/s (% of frames)'] < 3, `feet slide ${r['planted foot sliding over 0.5 m/s (% of frames)']}%`);
  assert.ok(r['hands off the bat, worst (m)'] < 0.08);
  assert.ok(r['hip jolts a minute (over 1.5 m/s)'] < 45);
});

for (const hand of ['R', 'L']) {
  test(`the sweet spot meets the ball at contact, ${hand}-handed`, () => {
    const scene = new THREE.Scene(), f = buildRigFigure(scene, { role: 'batter' }), left = hand === 'L';
    f.mirrored = left; f.rig.setMirror(left); f.root.position.set(left ? 0.82 : -0.82, 0, 0.05); f.root.rotation.y = left ? -Math.PI / 2 : Math.PI / 2;
    for (const aim of [[0, 0.8], [-0.2, 1.05], [0.2, 0.55]]) {
      const pitch = makePitch({ type: 'FB', aim }), tPress = pitch.tHit - SWING_LAG;
      const m = { phase: 'flight', tFlight: 0, pitch, swung: null };
      const step = () => { driveBatter(f, m, { dt: 1 / 120, t: m.tFlight, ball: new THREE.Vector3(...pitch.at(m.tFlight)) }); scene.updateMatrixWorld(true); };
      f.swingT = null; f.mode = ''; f.carry.reset();
      for (; m.tFlight < tPress; m.tFlight += 1 / 120) step();
      m.swung = { tPress: m.tFlight, rx: aim[0], ry: aim[1], j: { result: 'hit' } };
      for (let i = 0; i <= Math.round(SWING_LAG * 120); i++, m.tFlight += 1 / 120) step();
      const sweet = f.bat.localToWorld(new THREE.Vector3(0, 0.68, 0)), ball = new THREE.Vector3(...pitch.at(pitch.tHit));
      assert.ok(Math.abs(ball.z - HIT_Z) < 0.05);
      assert.ok(sweet.distanceTo(ball) < 0.2, `aim ${aim}: ${sweet.distanceTo(ball).toFixed(2)} m off`);
    }
  });
}
