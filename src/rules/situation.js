// Not rules: how much a moment matters and who is winning, for the graphics and the crowd.
import { battingSide, runnersMask } from './state.js';

// ---- the situation: how much a moment matters, and who is winning ----
// Expected runs for the rest of the half-inning by outs and runners (bases 1, 2, 3 as a 3-bit number).
const RE = [
  [0.48, 0.86, 1.10, 1.44, 1.35, 1.78, 1.96, 2.29],
  [0.25, 0.51, 0.66, 0.88, 0.95, 1.13, 1.38, 1.54],
  [0.10, 0.22, 0.32, 0.43, 0.35, 0.48, 0.58, 0.75],
];
export const expectedRuns = (g) => RE[Math.min(2, g.outs)][runnersMask(g)];
const erf = (x) => { const s = Math.sign(x), a = Math.abs(x), t = 1 / (1 + 0.3275911 * a); return s * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a)); };
const phi = (z) => 0.5 * (1 + erf(z / Math.SQRT2));

/** Chance the home side wins, 0..1. A simple model: the lead plus what the batting side is expected to add, against what is left. */
export function winProbability(g) {
  if (g.over) return g.winner === 'home' ? 1 : 0;
  const bat = battingSide(g), re = expectedRuns(g);
  const halvesLeft = (g.innings - g.inning) * 2 + (g.half === 'top' ? 2 : 1) - 1;       // whole half-innings after this one (within the scheduled game)
  let lead = g.score.home - g.score.away + (bat === 'home' ? re : -re);
  const sd = Math.sqrt(Math.max(0, halvesLeft) * 0.95 + 0.9 + (g.inning > g.innings ? 1.2 : 0));
  // a tied game that is still level in extra innings has a bonus for the side that bats last
  if (g.inning >= g.innings && g.half === 'bot' && bat === 'home') lead += 0.25;
  return Math.max(0.01, Math.min(0.99, phi(lead / sd)));
}

/** 0..1: how tense the moment is (late, close, runners on, two outs). Feeds the crowd. */
export function leverage(g) {
  if (g.over) return 0.3;
  const late = Math.min(1, g.inning / g.innings), diff = Math.abs(g.score.home - g.score.away);
  const close = 1 - Math.min(1, diff / 5), runners = [g.bases[0], g.bases[1], g.bases[2]].filter(Boolean).length;
  return Math.max(0, Math.min(1, 0.18 + 0.4 * late * close + 0.07 * runners + (g.outs === 2 ? 0.1 : 0) + (g.balls === 3 || g.strikes === 2 ? 0.08 : 0)));
}
