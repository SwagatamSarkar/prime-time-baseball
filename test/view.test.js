// The view needs a browser to draw, but building it must not throw: this stubs the canvas with a recorder.
import test from 'node:test';
import assert from 'node:assert/strict';

const calls = [];
const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'createImageData' ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : (...a) => { calls.push(String(k)); }), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
const V = await import('../src/view.js');
const P = await import('../src/players.js');
const { PARKS, TIMES, WEATHERS, weatherFor } = await import('../src/field.js');
const { TEAMS } = await import('../src/teams.js');
const { lookFor } = await import('../src/look.js');

test('every park builds in every hour and weather without throwing, with a crowd, a wall and a skyline', () => {
  for (const park of PARKS) for (const time of TIMES) for (const weather of WEATHERS) {
    if (time !== park.time && weather !== 'rain') continue;               // all hours in the rain, the park's own hour in the rest (keeps the test quick)
    const v = V.buildPark(park, { tier: 'low', time, weather, home: TEAMS[0], away: TEAMS[1], seed: 3 });
    assert.ok(v.group.children.length >= 8, park.id);
    assert.ok(v.crowd.count >= 240);
    assert.equal(!!v.rain, weather === 'rain');
    v.step(1000, { a: 0.5, b: -0.2, neutral: 0.1 }, 1);
    v.board.draw({ home: 3, away: 2, text: 'T7' });
    v.dispose();
  }
  assert.ok(calls.includes('fill') && calls.includes('stroke'));
});

test('bigger parks seat more people than smaller ones', () => {
  const big = V.buildPark(PARKS.find((p) => p.level === 'major'), { tier: 'standard', home: TEAMS[0], away: TEAMS[1] }), small = V.buildPark(PARKS.find((p) => p.level === 'a'), { tier: 'standard', home: TEAMS[0], away: TEAMS[1] });
  assert.ok(big.crowd.count > small.crowd.count * 2);
});

test('the wall is closed all the way round and follows the fence in fair territory', () => {
  for (const park of PARKS) {
    for (let p = -180; p <= 180; p += 5) assert.ok(V.wallR(park, p) > 20 && V.wallH(park, p) >= 1.2);
    assert.ok(Math.abs(V.wallR(park, 0) - park.fence.d[2]) < 1e-6);
    assert.ok(Math.abs(V.wallR(park, 45) - park.fence.d[4]) < 1e-6);
  }
});

test('the weather darkens the sky but never the view; night is darker than day', () => {
  for (const w of WEATHERS) assert.ok(!('fogFar' in lookFor('day', w)), `${w} has no fog`);
  assert.ok(!WEATHERS.includes('fog'));
  for (const park of PARKS) for (let i = 0; i < 50; i++) assert.ok(WEATHERS.includes(weatherFor(park, () => i / 50)), park.id);
  assert.ok(lookFor('day', 'overcast').sun < lookFor('day', 'clear').sun);
  assert.equal(lookFor('night', 'clear').stars, 1); assert.equal(lookFor('day', 'rain').rain, 1); assert.equal(lookFor('night', 'clear').lights, 1);
});

test('figures pose in every mode and the ball rig takes a trail', () => {
  const f = P.buildFigure({ skin: 2 });
  P.dress(f, TEAMS[0], { batting: true }); P.dress(f, TEAMS[1], { away: true });
  for (const m of ['idle', 'ready', 'run', 'crouch', 'stance', 'swing', 'set', 'windup', 'throw', 'dive', 'catch', 'cheer']) { P.pose(f, m, { p: 0.5, v: 6, dt: 1 / 60, t: 1 }); assert.ok(Number.isFinite(f.armR.rotation.x), m); }
  const b = P.buildBall(); b.set(1, 2, -3); for (let i = 0; i < 30; i++) b.pushTrail(i, 1, -i); assert.equal(b.trail.geometry.drawRange.count, b.N);
});

test('Crown Field has its own plan: seats behind the wall all round, and no city behind a camera that faces the plate', async () => {
  const park = PARKS.find((p) => p.id === 'crownfield'), { CHARLOTTE } = await import('../src/parks/charlotte.js'), { forkRng } = await import('@prime-time/engine/core/rng.js');
  const rnd = forkRng(1, 'seats');
  for (let i = 0; i < 500; i++) { const s = CHARLOTTE.seat(park, rnd); assert.ok(Math.hypot(s.x, s.z) > V.wallR(park, s.phi), `seat inside the wall at ${s.phi}`); assert.ok(s.y > 0 && s.y < 20); }
  const THREE = await import('three'), v = V.buildPark(park, { tier: 'low', home: TEAMS[0], away: TEAMS[1] }), camera = new THREE.PerspectiveCamera();
  const hidden = () => v.group.children.filter((o) => !o.visible).length;
  camera.position.set(7.5, 6.2, -62); camera.lookAt(0, 1, 0); camera.updateMatrixWorld(); v.step(0, { a: 0, b: 0, neutral: 0 }, -9, camera); assert.equal(hidden(), 1);
  camera.position.set(0, 24, 33); camera.lookAt(0, 0, -19); camera.updateMatrixWorld(); v.step(0, { a: 0, b: 0, neutral: 0 }, -9, camera); assert.equal(hidden(), 0);
  v.dispose();
});

test('Bayfront and Northside: seats behind the wall, and the centre of the view left low enough to see out', async () => {
  const { BAYFRONT } = await import('../src/parks/bayfront.js'), { NORTHSIDE } = await import('../src/parks/northside.js'), { forkRng } = await import('@prime-time/engine/core/rng.js');
  for (const [id, own] of [['bayfront', BAYFRONT], ['northside', NORTHSIDE]]) {
    const park = PARKS.find((p) => p.id === id), rnd = forkRng(1, 'seats');
    for (let i = 0; i < 800; i++) {
      const s = own.seat(park, rnd);
      assert.ok(Math.hypot(s.x, s.z) > V.wallR(park, s.phi), `${id}: seat inside the wall at ${s.phi}`); assert.ok(s.y > 0 && s.y < 22);
      if (Math.abs(s.phi) < 12) assert.ok(s.y < 10, `${id}: a high seat in centre at ${s.phi}`);
    }
    const v = V.buildPark(park, { tier: 'low', home: TEAMS[0], away: TEAMS[1] }); v.board.draw({ home: 1, away: 0 }); v.dispose();
  }
});

test('no park has a vertex that is not a number (seat arcs that end just past 180 degrees)', () => {
  for (const park of PARKS) {
    const v = V.buildPark(park, { tier: 'standard', home: TEAMS[0], away: TEAMS[1] });
    v.group.traverse((o) => { const a = o.geometry?.attributes?.position?.array; if (a) assert.ok(!a.some(Number.isNaN), park.id); });
    v.dispose();
  }
});

test('every park has its own plan or a recipe, with seats behind the wall', async () => {
  const { RECIPES, RECIPE_PARKS } = await import('../src/parks/recipes.js'), { forkRng } = await import('@prime-time/engine/core/rng.js');
  const planned = new Set([...Object.keys(RECIPES), 'bayfront', 'northside', 'crownfield']);
  assert.deepEqual(PARKS.filter((p) => !planned.has(p.id)), []);
  assert.equal(planned.size, PARKS.length);
  const { HEROES } = await import('../src/parks/landmarks.js');
  assert.deepEqual(Object.keys(HEROES).sort(), Object.keys(RECIPES).sort(), 'every recipe park has landmarks of its own');
  for (const park of PARKS.filter((p) => RECIPES[p.id])) {
    const rnd = forkRng(1, 'seats');
    for (let i = 0; i < 200; i++) { const s = RECIPE_PARKS[park.id].seat(park, rnd); assert.ok(Math.hypot(s.x, s.z) > V.wallR(park, s.phi), `${park.id}: seat inside the wall`); }
  }
});
