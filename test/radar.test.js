import test from 'node:test';
import assert from 'node:assert/strict';
import { radarMap } from '../src/radar.js';
import { PARKS, BASES, FIELD_POS, fenceAt } from '../src/field.js';

test('every park fits the radar, with home at the bottom and every fielder apart from the next', () => {
  for (const park of PARKS) {
    const at = radarMap(park, 260, 240);
    for (let phi = -45; phi <= 45; phi += 5) { const d = fenceAt(park, phi).d, r = phi * Math.PI / 180, [x, y] = at(Math.sin(r) * d, -Math.cos(r) * d); assert.ok(x > 3 && x < 257 && y > 3, park.id); }
    assert.ok(at(0, 0)[1] > at(...BASES[2])[1]); assert.ok(at(...BASES[1])[0] > 130 && at(...BASES[3])[0] < 130);
    const spots = Object.values(FIELD_POS).map((p) => at(...p));
    spots.forEach((a, i) => spots.slice(i + 1).forEach((b) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 6, park.id)));
  }
});
