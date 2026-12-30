import test from 'node:test';
import assert from 'node:assert/strict';
import { seedRandom } from '@prime-time/engine/core/rng.js';
import { Practice, newTally, tally } from '../src/modes/nets.js';
import { ChartLog, spraySvg, pitchSvg } from '../src/charts.js';
import { SHOTS } from '../src/director.js';
import { PARKS } from '../src/field.js';

function session(seconds, feed) {
  seedRandom(5);
  const m = new Practice({ away: 'coyotes', home: 'gulls', assist: 'timing', feed }), t = newTally(), c = new ChartLog();
  for (let i = 0; i < seconds * 120; i++) {
    m.step();
    if (m.phase === 'flight' && !m.swung && m.tFlight >= m.pitch.tHit - 0.15) m.swing();
    for (const e of m.drain()) { tally(t, e, m); c.onEvent(e, m); assert.notEqual(e.type, 'over'); if (e.type === 'half') assert.ok(e.first); }
    assert.equal(m.g.outs < 3, true);
  }
  return { m, t, c };
}

test('practice goes on for as long as you like, and counts what you did', () => {
  const { m, t, c } = session(240, { type: 'mix' });
  assert.ok(t.pitches > 15, String(t.pitches));
  assert.ok(t.contact > 5 && t.fair > 0 && t.longest > 0, JSON.stringify(t));
  assert.equal(m.g.score.away, 0);
  assert.equal(c.pitches.length >= t.pitches - 1, true);
  assert.ok(c.batted().length >= t.fair);
});

test('the charts draw with and without data', () => {
  const { c } = session(60);
  for (const svg of [spraySvg(PARKS[0], c.batted()), pitchSvg(c.pitches), spraySvg(PARKS[1], []), pitchSvg([])]) { assert.match(svg, /^<svg/); assert.doesNotMatch(svg, /NaN|undefined/); }
});

test('the fly-over ends on the play camera and never turns back toward the plate from far out', () => {
  for (const park of PARKS) for (const aspect of [16 / 9, 0.46]) {
    const ctx = { park, aspect }, end = SHOTS.flyover(ctx, 7, {}), home = SHOTS.home(ctx);
    end.pos.forEach((v, i) => assert.ok(Math.abs(v - home.pos[i]) < 0.01));
    for (let t = 0; t <= 7; t += 0.25) { const s = SHOTS.flyover(ctx, t, {}); assert.ok(s.look[2] < s.pos[2], `${park.id} at ${t}`); assert.ok(s.pos[1] >= 5.9); }
  }
});
