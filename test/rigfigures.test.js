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

test('the catcher squats, and his mitt is on the pitch when it arrives', async () => {
  const { driveCatcher, CATCH_Z } = await import('../src/rigfigures.js');
  for (const aim of [[0, 0.8], [-0.25, 1.1], [0.3, 0.45]]) {
    const scene = new THREE.Scene(), f = buildRigFigure(scene, { role: 'catcher' });
    f.root.position.set(0, 0, 1.4); f.root.rotation.y = Math.PI; f.vs = 0;
    const pitch = makePitch({ type: 'FB', aim }), at = pitch.at(pitch.tAtZ(CATCH_Z)), ball = new THREE.Vector3(...at);
    const m = { phase: 'flight', pitch };
    for (let i = 0; i < 120; i++) { driveCatcher(f, m, { mode: 'crouch', dt: 1 / 120, t: i / 120, ball }); scene.updateMatrixWorld(true); }
    assert.ok(f.rig.joints.armL.c.distanceTo(ball) < 0.2, `aim ${aim}: mitt ${f.rig.joints.armL.c.distanceTo(ball).toFixed(2)} m from the ball`);
    assert.ok(f.rig.joints.legL.a.y < 0.65, 'squatting');
    assert.ok(new THREE.Vector3().setFromMatrixPosition(f.rig.hips.matrixWorld).y < 0.4, 'low enough to sit under the zone');
    for (const s of f.shins) assert.ok(Number.isFinite(s.g.position.x + s.g.quaternion.w) && s.g.position.y < 0.4, 'shin guard on the leg');
  }
});

test('the whole field is on the rig and stays finite through computer play; dives, catches and runners all happen', async () => {
  const { Stage } = await import('../src/stage.js'), { Match } = await import('../src/game.js'), { snapshot } = await import('../src/play.js');
  const { seedRandom } = await import('@prime-time/engine/core/rng.js');
  seedRandom(7);
  const m = new Match({ away: 'coyotes', home: 'gulls', innings: 9, human: 'none' }), scene = new THREE.Scene(), stage = new Stage(scene, { rig: 'smooth' });
  const all = [...Object.values(stage.fielders), stage.batter, ...stage.runnerPool], seen = new Set();
  assert.ok(all.every((f) => f.isRig), 'no old figures left');
  const events = () => { for (const e of m.drain()) stage.onEvent(e, m); };
  stage.dressAll(m); events();
  for (let i = 0; i < 60 * 480 && !m.done; i++) {
    m.step(); m.step(); events();
    stage.update(m, m.play && stage.activePlay ? snapshot(m.play) : null, 1 / 60);
    if (i % 6) continue;
    scene.updateMatrixWorld(true);
    for (const f of all) {
      if (!f.root.visible) continue;
      seen.add(`${f.role}:${f.mode}`);
      for (const limb of Object.values(f.rig.joints)) assert.ok(Number.isFinite(limb.c.x + limb.c.y + limb.c.z), `${f.role} ${f.mode}`);
    }
  }
  for (const want of ['fielder:run', 'fielder:ready', 'fielder:throw', 'fielder:catch', 'fielder:field', 'runner:run', 'runner:lead']) assert.ok(seen.has(want), `never saw ${want}: ${[...seen]}`);
});

for (const hand of ['R', 'L']) {
  test(`the pitcher throws with the ${hand === 'L' ? 'left' : 'right'} hand, from the side the pitch starts on`, async () => {
    const { drivePitcher } = await import('../src/rigfigures.js');
    const { MOUND_Z } = await import('../src/field.js');
    const scene = new THREE.Scene(), f = buildRigFigure(scene, { role: 'pitcher' }), left = hand === 'L';
    f.mirrored = left; f.rig.setMirror(left); f.root.position.set(0, 0, MOUND_Z);
    const release = makePitch({ type: 'FB', aim: [0, 0.8], pitcher: { velocity: 0.6, movement: 0.6, hand } }).release;
    const wu = { t: 0, dur: 1 }, m = { phase: 'windup', humanPitches: false };
    for (; wu.t <= wu.dur; wu.t += 1 / 120) { drivePitcher(f, m, { wu, mode: 'windup', dt: 1 / 120, t: wu.t, ball: new THREE.Vector3(0, 1, 0) }); scene.updateMatrixWorld(true); }
    const at = f.ball.getWorldPosition(new THREE.Vector3());
    assert.equal(Math.sign(at.x), Math.sign(release[0]), `ball at x ${at.x.toFixed(2)}, pitch starts at ${release[0].toFixed(2)}`);
    assert.ok(Math.abs(at.x - release[0]) < 0.35, `${Math.abs(at.x - release[0]).toFixed(2)} m from the pitch's start`);
  });
}
