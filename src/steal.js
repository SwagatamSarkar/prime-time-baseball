// Stealing a base: who can go, how long the runner and the catcher's throw take, and when the computer sends someone. Pure.
// Only the lead runner with an open base goes, to second or third. The rules of the result are in rules/advance.js.
import { BASE_DIST, baseXZ } from './field.js';
import { canSteal } from './rules/index.js';

/** Metres a runner is off the base when they break. */
export const LEAD = { 1: 3.7, 2: 6 };
const EXCHANGE = 0.7, TAG = 0.15, DIRT = 0.25;   // the catcher's mitt to hand; the tag; a pitch in the dirt is slower to get out

/** The base the runner who could go now is on (2 before 1), or 0. */
export const stealFrom = (g) => (canSteal(g, 2) ? 2 : canSteal(g, 1) ? 1 : 0);

/** Seconds from the start of the delivery until the runner is on the next base. `jump` is how late they break. */
export const runTime = (speed, from, jump) => jump + (BASE_DIST - LEAD[from]) / (6.1 + 2.4 * speed);

/** Seconds from the pitch reaching the catcher until the tag at the next base. `y` is the height the pitch arrived at. */
export function throwTime(from, arm, y) {
  const [x, z] = baseXZ(from + 1);
  return EXCHANGE + (y < 0.3 ? DIRT : 0) + Math.hypot(x, z) / (26 + 12 * arm) + TAG;
}

/** How far along the base path (in metres from the base) a runner who broke `t` seconds ago is. */
export const stealAt = (run) => LEAD[run.from] + Math.min(1, run.t / run.total) * (BASE_DIST - LEAD[run.from]);

/** The chance the computer sends the runner on this pitch: fast runners, close games, and not on ball three. */
export function stealChance(g, speed, lead) {
  const from = stealFrom(g);
  if (!from || g.balls === 3 || Math.abs(lead) > 3) return 0;
  if (from === 1) return Math.max(0, speed - 0.5) * 1.05;
  return g.outs < 2 ? Math.max(0, speed - 0.62) * 0.4 : 0;
}
