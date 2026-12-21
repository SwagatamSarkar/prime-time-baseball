import { seedRandom } from '@prime-time/engine/core/rng.js';
import { Match, autoInput } from '../src/game.js';
seedRandom(11);
const m = new Match({ away: 'coyotes', home: 'gulls', innings: 9, human: 'both' });
let n = 0, shown = 0, tot = {};
while (!m.done && n++ < 3000000 && shown < 14) {
  autoInput(m); m.step();
  for (const e of m.drain()) {
    if (e.type === 'result') tot[e.kind] = (tot[e.kind] || 0) + 1;
    if (e.type === 'result' && e.kind === 'foulout' && m.play) { shown++; const p = m.play; console.log('foulout: ev', p.ev.toFixed(1), 'la', p.la.toFixed(0), 'fair?', p.fair, 'ball', p.ball.x.toFixed(1), p.ball.z.toFixed(1), 'y', p.ball.y.toFixed(1), 'pred landed', p.pred.landed && [p.pred.landed.x.toFixed(1), p.pred.landed.z.toFixed(1)], 'phi', m.lastPlay.phi.toFixed(0), 't', p.t.toFixed(1)); }
  }
}
console.log(tot);
