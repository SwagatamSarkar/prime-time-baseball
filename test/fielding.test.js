// Getting the ball back in: a ball that has been thrown cannot jump to a man across the park, and an outfielder with nobody to
// get out still throws to second instead of holding it while the runners circle.
import test from 'node:test';
import assert from 'node:assert/strict';
import { launch } from '../src/physics.js';
import { startPlay, stepPlay } from '../src/play.js';
import { fieldersOf, teamById } from '../src/teams.js';
import { PARKS } from '../src/field.js';

function seeded(n) { let s = n; return () => (s = (s * 48271) % 2147483647) / 2147483647; }
function eachPlay(fn) {
  const rnd = seeded(11), fielders = fieldersOf(teamById('gulls'));
  for (let i = 0; i < 1500; i++) {
    const ev = 30 + rnd() * 20, la = -5 + rnd() * 40, phi = -42 + rnd() * 84;
    const ball = launch(ev, la, phi, 0.25 + 0.75 * Math.min(1, Math.max(0, la / 30)), [0, 0.9, -0.35]);
    fn(startPlay({ ball, park: PARKS[i % PARKS.length], fielders, batter: { id: 'b', speed: 0.5 }, rnd, diff: { error: 1 } }));
  }
}

test('the ball never jumps across the field', () => {
  eachPlay((play) => {
    let px = play.ball.x, pz = play.ball.z, n = 0;
    while (stepPlay(play) && n++ < 30000) {
      const d = Math.hypot(play.ball.x - px, play.ball.z - pz);
      assert.ok(d < 4, `the ball moved ${d.toFixed(0)} m in one step`);
      px = play.ball.x; pz = play.ball.z;
    }
  });
});

test('a ball in the deep outfield is thrown back in, and inside-the-park home runs are rare', () => {
  let returns = 0, inside = 0;
  eachPlay((play) => {
    let n = 0; while (stepPlay(play) && n++ < 30000);
    if (play.events.some((e) => e.type === 'throw' && e.base === 2 && ['LF', 'CF', 'RF'].includes(e.from))) returns++;
    if (play.result.kind === 'homer' && play.end !== 'homer') inside++;
  });
  assert.ok(returns > 20, `${returns} throws back to second`);
  assert.ok(inside <= 5, `${inside} inside-the-park home runs in 1500 balls`);
});
