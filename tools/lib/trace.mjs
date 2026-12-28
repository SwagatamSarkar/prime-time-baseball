// Plays one seeded match with no screen and records what happened, for the determinism and fingerprint checks.
import { seedRandom, drawCount } from '@prime-time/engine/core/rng.js';
import { Match, autoInput } from '../../src/game.js';

const round = (k, v) => (typeof v === 'number' ? Number(v.toFixed(4)) : v);

/** `opts` are Match options. Returns { m, trace }: one line for every event the match emits, then the final score. */
export function playMatch(seed, opts) {
  seedRandom(seed);
  const m = new Match(opts), trace = [];
  const note = () => { for (const e of m.drain()) trace.push(JSON.stringify([e, m.g.score, m.g.outs, m.g.balls, m.g.strikes, m.g.bases], round)); };
  note();
  for (let n = 0; !m.done && n < 4_000_000; n++) {
    if (m.opts.human !== 'none') autoInput(m);
    m.step(); note();
  }
  trace.push(JSON.stringify([m.g.line, m.g.score, m.stats, drawCount()], round));
  return { m, trace };
}
