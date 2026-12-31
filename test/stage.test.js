// The stage between pitches: whoever fielded the last ball is back on their spot before the next delivery.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Stage, UPRIGHT_PLAY } from '../src/stage.js';
import { FIELD_POS, POSITIONS } from '../src/field.js';

// a canvas that accepts every drawing call, for the names on the players' backs
const ctx2d = new Proxy({}, { get: (t, k) => t[k] ?? (() => ({ width: 0, addColorStop() {} })), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) };

for (const rig of ['smooth', null]) {
  test(`a new batter finds every fielder on their spot (${rig || 'old'} figures)`, () => {
    const stage = new Stage(new THREE.Scene(), { rig });
    for (const pos of POSITIONS) { const f = stage.fielders[pos]; f.x += 9; f.z += 5; f.root.position.set(f.x, 0.3, f.z); }
    stage.newBatter({ g: { bases: [null, null, null] }, batter: { hand: 'R' } });
    for (const pos of POSITIONS) {
      const f = stage.fielders[pos];
      assert.deepEqual([f.x, f.z], FIELD_POS[pos], pos);
      assert.deepEqual([f.root.position.x, f.root.position.y, f.root.position.z], [FIELD_POS[pos][0], 0, FIELD_POS[pos][1]], pos);
    }
  });
}

test('after a hit on an upright phone far players grow more, and go back when the shot is over', () => {
  const stage = new Stage(new THREE.Scene(), { rig: 'smooth' }), f = stage.fielders.CF, eye = new THREE.Vector3(0, 52, 30), sizes = [];
  const kit = f.rig.setKit.bind(f.rig); f.rig.setKit = (k) => { sizes.push(k.height / f.baseScale); kit(k); };
  stage.fit(eye); stage.fit(eye, UPRIGHT_PLAY); stage.fit(eye);
  assert.ok(sizes[1] > sizes[0] * 1.35 && sizes[1] < 2.3, `${sizes}`); assert.equal(sizes[2], sizes[0]);
});
