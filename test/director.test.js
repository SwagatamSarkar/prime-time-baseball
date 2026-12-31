import test from 'node:test';
import assert from 'node:assert/strict';
const ctx2d = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) };
const THREE = await import('three');
const { Director, SHOTS, vfovFor, chooseShot, preShot, CONTACT_HOLD, THROW_SEEN } = await import('../src/director.js');
const { PARKS, BASES } = await import('../src/field.js');

const fake = (x = 10, y = 5, z = -40) => ({ ball: { x, y, z }, park: PARKS[0], stage: { batter: { x: -0.8, mirrored: false } } });

test('every shot gives finite numbers wherever the ball is', () => {
  for (const name of Object.keys(SHOTS)) for (const [x, y, z] of [[0, 1, 0], [60, 20, -90], [-30, 0.2, -20], [0, 40, -140]]) {
    const s = SHOTS[name](fake(x, y, z), 1.5, { phi: 20 });
    for (const v of [...s.pos, ...s.look, s.hfov]) assert.ok(Number.isFinite(v), `${name}`);
    assert.ok(s.hfov > 5 && s.hfov < 120);
  }
});

test('a cut snaps; a tracking shot then eases after the ball', () => {
  const d = new Director(); d.cut('track'); d.update(1 / 60, fake(0, 5, -20)); const a = d.look.clone();
  d.update(1 / 60, fake(80, 10, -60)); assert.ok(d.look.distanceTo(a) > 0 && d.look.x < 70, 'eased, not snapped');
  d.cut('home'); d.update(1 / 60, fake()); assert.equal(d.name, 'home'); assert.ok(d.pos.z > 10);
});

test('portrait screens get a taller field of view for the same horizontal framing', () => {
  assert.ok(vfovFor(40, 0.5) > vfovFor(40, 16 / 9) * 2);
});

test('the director follows the match phase', () => {
  const d = new Director(), st = { camera: 'broadcast' };
  chooseShot(d, { phase: 'flight', humanBats: false, humanPitches: false }, st); assert.equal(d.name, 'home');
  chooseShot(d, { phase: 'play' }, st); assert.equal(d.name, 'track');
  st.fielded = true; chooseShot(d, { phase: 'play' }, st); assert.equal(d.name, 'track', 'one shot for the whole play');
  st.cutscene = true; chooseShot(d, { phase: 'ready', humanBats: false, humanPitches: false }, st); assert.equal(d.name, 'track', 'a cutscene keeps the camera');
  st.cutscene = false; st.camera = 'gameplay'; chooseShot(d, { phase: 'ready', humanBats: true, humanPitches: false }, st); assert.equal(d.name, 'batter');
});

test('pitching, batting and watching share the broadcast camera behind the plate', () => {
  const st = { camera: 'broadcast' };
  for (const [p, b] of [[true, false], [false, true], [true, true], [false, false]]) assert.equal(preShot({ humanPitches: p, humanBats: b }, st), 'home');
  const s = SHOTS.home({ aspect: 2 });
  assert.ok(s.pos[2] > 10 && s.look[2] < 0, 'behind the plate, looking out to the field');
});

test('the TV setting waits for the pitch from centre field', () => {
  const st = { camera: 'tv' };
  assert.equal(preShot({ humanPitches: true, humanBats: false }, st), 'mound');
  assert.equal(preShot({ humanPitches: false, humanBats: true }, st), 'plate');
  assert.equal(preShot({ humanPitches: false, humanBats: false }, st), 'tv');
  assert.equal(preShot({ humanPitches: true, humanBats: true }, st), 'tv');
  for (const n of ['tv', 'plate', 'mound']) for (const aspect of [0.46, 1.78]) assert.ok(SHOTS[n]({ aspect }).pos[2] < -40, n);
});

test('the camera stays on the plate through contact, then follows the ball', () => {
  const d = new Director(), st = { camera: 'broadcast' };
  chooseShot(d, { phase: 'play', play: { t: CONTACT_HOLD / 2 } }, st); assert.equal(d.name, 'home');
  chooseShot(d, { phase: 'play', play: { t: CONTACT_HOLD } }, st); assert.equal(d.name, 'track');
});

test('a strikeout cuts to the batter at a middle distance', () => {
  const d = new Director();
  chooseShot(d, { phase: 'result', lastKind: 'strikeout' }, { camera: 'broadcast' }); assert.equal(d.name, 'midBatter');
});

test('the side replay camera is clear of the dugouts and on the batter\'s front side', () => {
  for (const mirrored of [false, true]) {
    const s = SHOTS.replaySide({ ...fake(), stage: { batter: { mirrored } } });
    assert.ok(Math.abs(s.pos[0]) < 13.8, 'the dugouts start 14 m to the side'); assert.equal(Math.sign(s.pos[0]), mirrored ? -1 : 1);
  }
});

test('an upright phone gets its own lens: narrower, with the pitcher, batter and catcher still in the picture', () => {
  for (const name of ['home', 'midBatter', 'replaySide', 'field']) {
    const c = { ...fake(), aspect: 0.46 };
    assert.ok(SHOTS[name](c, 1).hfov < SHOTS[name]({ ...c, aspect: 2 }, 1).hfov, name);
  }
  for (const aspect of [0.46, 1.78, 2.16]) {
    const d = new Director(), cam = new THREE.PerspectiveCamera();
    d.cut('home'); d.update(1 / 60, { ...fake(), aspect }); d.apply(cam, aspect); cam.updateMatrixWorld(true);
    for (const [x, y, z] of [[0, 1.8, -18.44], [-0.82, 1.6, 0], [0.82, 1.6, 0], [0, 0.6, 1.4]]) { const v = new THREE.Vector3(x, y, z).project(cam); assert.ok(Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.9, `${aspect}: ${x},${z} at ${v.x.toFixed(2)},${v.y.toFixed(2)}`); }
  }
});

test('after a hit the camera stays on the ground: the ball and home plate are in the picture for ground balls and ordinary flies', () => {
  for (const aspect of [2.16, 1.78, 0.46]) for (const [x, y, z] of [[-12, 0.2, -25], [12, 12, -22], [26, 15, -47], [-35, 8, -70], [0, 3, -80]]) {
    const d = new Director(), cam = new THREE.PerspectiveCamera();
    d.cut('track'); d.update(1 / 60, { ...fake(x, y, z), aspect }); d.apply(cam, aspect); cam.updateMatrixWorld(true);
    for (const p of [[x, y, z], [0, 0, -18.44], [0, 0, 0]]) { const v = new THREE.Vector3(...p).project(cam); assert.ok(Math.abs(v.x) < 0.97 && Math.abs(v.y) < 0.97, `aspect ${aspect}, ball ${x},${y},${z}: ${p} at ${v.x.toFixed(2)},${v.y.toFixed(2)}`); }
    assert.ok(d.look.y <= 3);
  }
});

test('where the ball will come down is in the picture from the start of a fly', () => {
  for (const aspect of [2.16, 0.46]) for (const [x, z] of [[-40, -70], [0, -100], [55, -65]]) {
    const d = new Director(), cam = new THREE.PerspectiveCamera();
    d.cut('track'); d.update(1 / 60, { ...fake(0, 2, -2), land: { x, z }, aspect }); d.apply(cam, aspect); cam.updateMatrixWorld(true);
    for (const p of [[x, 0, z], [0, 0, 0], [0, 0, -38.8]]) { const v = new THREE.Vector3(...p).project(cam); assert.ok(Math.abs(v.x) < 0.97 && Math.abs(v.y) < 0.97, `aspect ${aspect}, landing ${x},${z}: ${p} at ${v.x.toFixed(2)},${v.y.toFixed(2)}`); }
  }
});

test('a high fly stays in the picture, clear of the top, and the camera makes room before the ball gets there', () => {
  for (const aspect of [2.16, 1.78, 0.46]) for (const [x, h, z] of [[0, 23, -50], [-30, 32, -60], [10, 45, -30]]) {
    const d = new Director(), cam = new THREE.PerspectiveCamera(), apex = { x, y: h, z }, land = { x: x * 1.6, z: z * 1.6 };
    const see = (p, foot = 0.97) => { const v = new THREE.Vector3(...p).project(cam); assert.ok(Math.abs(v.x) < 0.97 && v.y < 0.66 && v.y > -foot, `aspect ${aspect}, apex ${h}: ${p} at ${v.x.toFixed(2)},${v.y.toFixed(2)}`); };
    d.cut('track'); d.update(1 / 60, { ...fake(0, 2, -2), apex, land, aspect }); d.apply(cam, aspect); cam.updateMatrixWorld(true);
    see([x, h, z]); if (h < 30) see([0, 0, 0]);   // a towering pop-up may lose the plate: the ball matters more
    d.cut('track'); d.update(1 / 60, { ...fake(x, h, z), aspect }); d.apply(cam, aspect); cam.updateMatrixWorld(true); see([x, h, z]);   // a replay has no prediction
  }
});

test('a throw over and a steal go close on the base, with the bag and a diving runner in the picture', () => {
  const st = { camera: 'broadcast' }, d = new Director();
  chooseShot(d, { phase: 'pickoff', pick: { from: 1 } }, st); assert.equal(d.name, 'bag'); assert.equal(d.opts.base, 1);
  chooseShot(d, { phase: 'steal', throwDown: { t: 0, from: 2 } }, st); assert.equal(d.name, 'track', 'the catcher is seen letting go');
  chooseShot(d, { phase: 'steal', throwDown: { t: THROW_SEEN, from: 2 } }, st); assert.equal(d.name, 'bag'); assert.equal(d.opts.base, 3);
  for (const aspect of [1.78, 2.16, 0.46]) for (const base of [1, 2, 3]) for (const back of [false, true]) {
    if (back && base === 3) continue;   // nobody is thrown over to at third
    const cam = new THREE.PerspectiveCamera(), [x, z] = BASES[base], [px, pz] = BASES[back ? (base + 1) % 4 : base - 1];
    d.cut('bag', { base, back }); d.update(1 / 60, { ...fake(), aspect }); d.apply(cam, aspect); cam.updateMatrixWorld(true);
    const l = Math.hypot(px - x, pz - z), from = back ? (base === 2 ? 6 : 3.7) : 2.6, out = [x + (px - x) / l * from, z + (pz - z) / l * from];   // where a dive or a slide starts
    for (const [a, b] of [[x, z], out]) { const v = new THREE.Vector3(a, 0.4, b).project(cam); assert.ok(Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.8, `base ${base} at ${aspect}: ${v.x.toFixed(2)},${v.y.toFixed(2)}`); }
  }
});

test('a bunt is watched close on the ball, then on the base it is thrown to, with the runner coming in', () => {
  const d = new Director(), st = { camera: 'broadcast' };
  chooseShot(d, { phase: 'play', play: { t: 1, bunt: true } }, st); assert.equal(d.name, 'bunt');
  chooseShot(d, { phase: 'play', play: { t: 2, bunt: true, thrown: { base: 1 } } }, st); assert.equal(d.name, 'bag'); assert.equal(d.opts.base, 1);
  chooseShot(d, { phase: 'play', play: { t: 3, bunt: true, thrown: null } }, st); assert.equal(d.name, 'bag', 'it stays on the call');
  d.cut('bunt'); chooseShot(d, { phase: 'play', play: { t: 3, bunt: true, R: [{ state: 'run', base: 0, s: 0.8 }] } }, st); assert.equal(d.name, 'bag', 'no throw: first, as the batter arrives');
  for (const aspect of [1.78, 2.16, 0.46]) {
    const cam = new THREE.PerspectiveCamera(), inView = (x, z) => { const v = new THREE.Vector3(x, 0.8, z).project(cam); assert.ok(Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.85, `${aspect}: ${x.toFixed(1)},${z.toFixed(1)} at ${v.x.toFixed(2)},${v.y.toFixed(2)}`); };
    for (const [bx, bz] of [[-5, -8], [0, -2], [7, -10]]) { d.cut('bunt'); d.update(1 / 60, { ...fake(bx, 0.2, bz), aspect }); d.apply(cam, aspect); cam.updateMatrixWorld(true); inView(bx, bz); }
    for (const base of [1, 2, 3]) {
      d.cut('bag', { base, run: true }); d.update(1 / 60, { ...fake(), aspect }); d.apply(cam, aspect); cam.updateMatrixWorld(true);
      const [x, z] = BASES[base], [px, pz] = BASES[base - 1], l = Math.hypot(px - x, pz - z);
      inView(x, z); inView(x + (px - x) / l * 5, z + (pz - z) / l * 5);
    }
  }
});
