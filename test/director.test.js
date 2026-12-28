import test from 'node:test';
import assert from 'node:assert/strict';
const ctx2d = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) };
const { Director, SHOTS, vfovFor, chooseShot, preShot, CONTACT_HOLD } = await import('../src/director.js');
const { PARKS } = await import('../src/field.js');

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
  d.cut('tv'); d.update(1 / 60, fake()); assert.equal(d.name, 'tv'); assert.ok(d.pos.z < -30);
});

test('portrait screens get a taller field of view for the same horizontal framing', () => {
  assert.ok(vfovFor(40, 0.5) > vfovFor(40, 16 / 9) * 2);
});

test('the director follows the match phase', () => {
  const d = new Director(), st = { camera: 'broadcast' };
  chooseShot(d, { phase: 'flight', humanBats: false, humanPitches: false }, st); assert.equal(d.name, 'tv');
  chooseShot(d, { phase: 'play' }, st); assert.equal(d.name, 'track');
  st.fielded = true; chooseShot(d, { phase: 'play' }, st); assert.equal(d.name, 'field');
  st.cutscene = true; chooseShot(d, { phase: 'ready', humanBats: false, humanPitches: false }, st); assert.equal(d.name, 'field', 'a cutscene keeps the camera');
  st.cutscene = false; st.camera = 'gameplay'; chooseShot(d, { phase: 'ready', humanBats: true, humanPitches: false }, st); assert.equal(d.name, 'batter');
});

test('pitching gets the raised, wider view; batting and watching keep the TV shot', () => {
  const st = { camera: 'broadcast' };
  assert.equal(preShot({ humanPitches: true, humanBats: false }, st), 'mound');
  for (const [p, b] of [[false, true], [false, false], [true, true]]) assert.equal(preShot({ humanPitches: p, humanBats: b }, st), 'tv');
  assert.ok(SHOTS.mound({ aspect: 2 }).hfov > 2 * SHOTS.tv().hfov);
  assert.ok(SHOTS.mound({ aspect: 0.5 }).hfov < SHOTS.mound({ aspect: 2 }).hfov, 'widened less on a tall screen');
});

test('the camera stays on the plate through contact, then follows the ball', () => {
  const d = new Director(), st = { camera: 'broadcast' };
  chooseShot(d, { phase: 'play', play: { t: CONTACT_HOLD / 2 } }, st); assert.equal(d.name, 'tv');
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
