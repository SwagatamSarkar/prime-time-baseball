import test from 'node:test';
import assert from 'node:assert/strict';
import { seedRandom } from '@prime-time/engine/core/rng.js';
import { fresh, normalize, award, badgeFor, playedDaily } from '../src/progress.js';
import { CHALLENGES, setUp } from '../src/modes/challenges.js';
import { Lesson } from '../src/modes/lesson.js';
import { Match, autoInput } from '../src/game.js';
import { plainCall } from '../src/plain.js';

test('badges are given once, to the person for what they did', () => {
  const p = fresh();
  assert.equal(award(p, 'hit'), 'First hit'); assert.equal(award(p, 'hit'), ''); assert.equal(award(p, 'nope'), '');
  assert.equal(badgeFor('homer', 'home', 'home'), 'homer'); assert.equal(badgeFor('homer', 'home', 'away'), null);
  assert.equal(badgeFor('strikeout', 'home', 'away'), 'strikeout'); assert.equal(badgeFor('single', 'both', 'away'), null);
  assert.deepEqual(normalize('junk'), fresh()); assert.equal(normalize({ wins: -3 }).wins, 0);
});

test('the daily streak counts days in a row, across a month end', () => {
  const p = fresh();
  for (const d of ['2026-12-30', '2026-12-30', '2026-12-31', '2027-01-01']) playedDaily(p, d);
  assert.equal(p.streak.n, 3);
  playedDaily(p, '2027-01-05');
  assert.equal(p.streak.n, 1); assert.equal(p.streak.best, 3);
});

test('every challenge starts in its spot and can be played to an end', () => {
  for (const c of CHALLENGES) {
    seedRandom(11);
    const m = setUp(new Match({ away: 'coyotes', home: 'gulls', innings: 3, human: c.human }), c);
    assert.equal(m.g.half, c.half); assert.equal(m.g.outs, c.outs); assert.equal(m.g.bases.filter(Boolean).length, c.on.length);
    assert.ok(!m.g.bases.includes(m.batter.id), c.id);
    for (let i = 0; i < 600000 && !m.done; i++) { autoInput(m); m.step(); m.drain(); }
    assert.ok(m.done, c.id);
  }
});

test('the guided at-bat moves through hitting, leaving and pitching, then ends', () => {
  seedRandom(3);
  const m = new Lesson({ away: 'coyotes', home: 'gulls' }), seen = new Set();
  let done = false;
  for (let i = 0; i < 400000 && !done; i++) {
    const id = m.lesson?.id; seen.add(id);
    if (id === 'swing' && m.phase === 'flight' && !m.swung && m.tFlight >= m.pitch.tHit - 0.15) m.swing();
    if (id === 'pitch') { if (m.phase === 'ready' && m.humanPitches) { m.sel.aim = [0, 0.8]; m.pitchStart(); } else if (m.phase === 'meter' && m.meterT / 1.05 >= 0.8) m.pitchRelease(); }
    m.step();
    for (const e of m.drain()) { m.watch(e); if (e.type === 'lessonDone') done = true; }
  }
  assert.ok(done, `stuck at ${m.lesson?.id}: ${m.said}`);
  assert.deepEqual([...seen].filter(Boolean), ['swing', 'take', 'pitch']);
});

test('plain words for a call', () => {
  assert.match(plainCall('strike', { strikes: 2 }), /Strike 2/);
  assert.match(plainCall('out', { outs: 0 }), /sides swap/);
  assert.equal(plainCall('unknown', { outs: 1 }), '');
});
