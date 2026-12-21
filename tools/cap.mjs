import { seedRandom } from '@prime-time/engine/core/rng.js';
import { Match, autoInput } from '../src/game.js';
import { TEAMS } from '../src/teams.js';
const i = Number(process.argv[2]) || 25;
seedRandom(1000 + i);
const a = TEAMS[i % 8], h = TEAMS[(i * 3 + 1) % 8 === i % 8 ? (i + 1) % 8 : (i * 3 + 1) % 8];
const m = new Match({ away: a.id, home: h.id, innings: 9, human: 'both' });
let n = 0, last = 0;
while (!m.done && n++ < 2_000_000) {
  autoInput(m); m.step(); m.drain();
  const p = m.play;
  if (p && !p.over && p.t > 6 && p.t - last > 4) { last = p.t; console.log('t', p.t.toFixed(1), 'ball', p.ball.state, p.ball.x.toFixed(1), p.ball.z.toFixed(1), 'plan', p.plan && [p.plan.f.pos, p.plan.tx.toFixed(1), p.plan.tz.toFixed(1), p.plan.comp.toFixed(1), p.plan.f.x.toFixed(1), p.plan.f.z.toFixed(1), 'fum', p.plan.f.fumble.toFixed(2), 'wait', p.plan.f.wait.toFixed(2), 'v', p.plan.f.v.toFixed(1)], 'replan', p.replan, 'holder', p.holder, 'end', p.end, 'endT', p.endT); }
  if (p && p.over && p.end === 'cap') break;
}
