import { seedRandom } from '@prime-time/engine/core/rng.js';
import { Match, autoInput } from '../src/game.js';
seedRandom(5);
const m = new Match({ away: 'coyotes', home: 'gulls', innings: 2, human: 'both' });
let n = 0, lines = 0;
while (!m.done && n++ < 400000 && lines < 60) {
  autoInput(m); m.step();
  for (const e of m.drain()) {
    if (['result', 'hit', 'whiff', 'take', 'release', 'swing'].includes(e.type)) { lines++; console.log(e.t.toFixed(1), e.type, e.text || e.kind || e.ptype || '', e.type==='hit'?`ev ${e.ev.toFixed(1)} la ${e.la.toFixed(0)} phi ${e.phi.toFixed(0)} q ${e.q.toFixed(2)}`:'', e.type==='swing'?`dt ${e.dt.toFixed(3)}`:'', m.g.balls + '-' + m.g.strikes, 'outs', m.g.outs); }
  }
}
