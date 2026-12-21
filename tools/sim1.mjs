import { seedRandom } from '@prime-time/engine/core/rng.js';
import { simulate } from '../src/game.js';
for (const seed of [1,2,3]) {
  seedRandom(seed);
  const t0=Date.now();
  const m = simulate({ away:'coyotes', home:'gulls', innings:9, human:'none' });
  console.log(seed, 'done', m.done, 'steps', m.steps, 'score', m.g.score, 'inn', m.g.inning, 'line', JSON.stringify(m.g.line), 'hits', m.g.hits, 'pa', m.g.pa, 'ms', Date.now()-t0);
}
