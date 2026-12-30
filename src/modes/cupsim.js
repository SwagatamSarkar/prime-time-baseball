// A game nobody watches, for the results the person is not in: the real sim, from the fixture's own seed.
import { seedRandom } from '@prime-time/engine/core/rng.js';
import { simulate } from '../game.js';

export function simFixture(f, seed, innings) {
  seedRandom(seed);
  const m = simulate({ away: f.away, home: f.home, innings, human: 'none' });
  return { home: m.g.score.home, away: m.g.score.away };
}
