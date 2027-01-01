import test from 'node:test';
import assert from 'node:assert/strict';
import { seedRandom } from '@prime-time/engine/core/rng.js';
import { Lesson, STEPS } from '../src/modes/lesson.js';
import { METER_T, METER_SWEET } from '../src/game.js';

/** A person who does what each step asks. */
function act(m) {
  const s = m.lesson; if (!s || m.passed) return;
  const ready = m.phase === 'ready', flight = m.phase === 'flight';
  if (m.phase === 'meter') { if (m.meterT / METER_T >= METER_SWEET) m.pitchRelease(); return; }
  if (s.id === 'swing' && flight && !m.swung && m.tFlight >= m.pitch.tHit - 0.15) m.swing();
  if (s.id === 'aim' && flight && !m.swung && m.tFlight >= m.pitch.tHit - 0.15) { const [x, y] = m.pitch.at(m.pitch.tHit); m.swing([x, y]); }
  if (s.id === 'bunt' && flight) { if (!m.bunting) m.toggleBunt(); const [x, y] = m.pitch.at(m.pitch.tHit); m.reticle = [x, y]; }
  if (s.id === 'steal' && ready && !m.stealOrder) m.orderSteal();
  if (s.id === 'pinch' && ready && m.canPinchHit()) m.pinchHit(m.bench[0].id);
  if (s.id === 'walk' && ready) m.intentionalWalk();
  if (s.id === 'pickoff' && ready) m.pickoff();
  if (s.id === 'relief' && ready && m.canChangePitcher()) m.changePitcher(m.bullpens[m.fielding][0].id);
  if ((s.id === 'pitch' || s.id === 'types') && ready && m.humanPitches) {
    if (s.id === 'types') m.sel.type = m.pitcher.types.slice(1).find((t) => !m.thrown.has(t));
    m.sel.aim = [0, 0.8]; m.pitchStart();
  }
}
function run(m, seen = new Set(), secs = 900) {
  let done = false;
  for (let i = 0; i < secs * 120 && !done; i++) {
    seen.add(m.lesson?.id); act(m); m.step();
    for (const e of m.drain()) { m.watch(e); if (e.type === 'lessonDone') done = true; }
  }
  return { done, seen: [...seen].filter(Boolean) };
}

test('every lesson can be passed by doing what it asks, in order', () => {
  seedRandom(3);
  const m = new Lesson({ away: 'coyotes', home: 'gulls', innings: 3 });
  const { done, seen } = run(m);
  assert.ok(done, `stuck at ${m.lesson?.id}: ${m.said}`);
  assert.deepEqual(seen, STEPS.map((s) => s.id));
});

test('one lesson can be replayed alone, and doing nothing never passes a step that needs an action', () => {
  for (const s of STEPS) {
    seedRandom(5);
    const m = new Lesson({ away: 'coyotes', home: 'gulls', innings: 3, start: s.id, single: true });
    assert.equal(m.lesson.id, s.id);
    assert.ok(run(m).done, `${s.id}: ${m.said}`);
    if (s.id === 'take') continue;   // leaving it is the action
    seedRandom(5);
    const idle = new Lesson({ away: 'coyotes', home: 'gulls', innings: 3, start: s.id, single: true });
    for (let i = 0; i < 60 * 120; i++) { idle.step(); for (const e of idle.drain()) { idle.watch(e); assert.notEqual(e.type, 'lessonPassed', s.id); } }
  }
});

test('a step can be skipped, and the lessons end after the last', () => {
  seedRandom(1);
  const m = new Lesson({ away: 'coyotes', home: 'gulls', innings: 3 });
  for (let i = 1; i < STEPS.length; i++) { m.skip(); assert.equal(m.lesson.id, STEPS[i].id); m.drain(); }
  m.skip(); assert.equal(m.lesson, null); assert.ok(m.drain().some((e) => e.type === 'lessonDone'));
});
