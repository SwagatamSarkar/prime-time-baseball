import { seedRandom, rand } from '@prime-time/engine/core/rng.js';
import { judgeSwing, aiSwing } from '../src/bat.js';
import { makePitch, chooseAiPitch } from '../src/pitch.js';
import { rosterOf, DIFFICULTY } from '../src/teams.js';
seedRandom(3);
const r = rosterOf('gulls'), r2 = rosterOf('coyotes');
const diff = DIFFICULTY.pro, qs = [], las = [], evs = [], res = { hit: 0, tip: 0, miss: 0 }, fouls = { n: 0, f: 0 };
for (let i = 0; i < 20000; i++) {
  const b = r.lineup[i % 9], p = r2.pitcher;
  const c = chooseAiPitch(rand, { pitcher: p, balls: 1, strikes: 1, bats: b.hand });
  const pitch = makePitch({ type: c.type, pitcher: p, aim: [c.aim[0] + (rand() - 0.5) * 0.3, c.aim[1] + (rand() - 0.5) * 0.3], difficulty: diff });
  const sw = aiSwing(rand, { pitch, batter: b, balls: 1, strikes: 1, diff });
  if (!sw.swing) continue;
  const j = judgeSwing({ pitch, tPress: Math.max(0.1, sw.tPress), rx: sw.rx, ry: sw.ry, batter: b, diff, rnd: rand, win: 1.1 });
  res[j.result]++;
  if (j.result === 'hit') { qs.push(j.q); las.push(j.ball.la); evs.push(j.ball.ev); fouls.n++; if (Math.abs(j.ball.phi) > 45) fouls.f++; }
}
const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length, pc = (a, p) => a.slice().sort((x, y) => x - y)[Math.floor(a.length * p)];
const tot = res.hit + res.tip + res.miss;
console.log('swings', tot, 'hit', (res.hit / tot).toFixed(2), 'tip', (res.tip / tot).toFixed(2), 'miss', (res.miss / tot).toFixed(2), 'foul-by-angle of hits', (fouls.f / fouls.n).toFixed(2));
console.log('q avg', avg(qs).toFixed(2), 'p25', pc(qs, 0.25).toFixed(2), 'p75', pc(qs, 0.75).toFixed(2), 'p95', pc(qs, 0.95).toFixed(2));
console.log('ev avg', avg(evs).toFixed(1), 'p75', pc(evs, 0.75).toFixed(1), 'p95', pc(evs, 0.95).toFixed(1), 'la avg', avg(las).toFixed(1), 'p25', pc(las, 0.25).toFixed(0), 'p75', pc(las, 0.75).toFixed(0));
