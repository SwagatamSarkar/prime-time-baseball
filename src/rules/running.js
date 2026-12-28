// Runners. A runner is { start, base, s, state, isBatter }: `start` is the base held at the pitch (0 for the batter),
// `base` the last base legally reached, `s` where they are on the path (in base lengths), and `state` is 'run', 'hold',
// 'back', 'out' or 'scored'. Base 4 is home.

const alive = (r) => r.state !== 'out' && r.state !== 'scored';

/**
 * Must this runner advance, so that touching the next base with the ball puts them out? The batter until first base.
 * Anyone else while every base behind was occupied at the pitch, none of those runners (or the batter) is out, and they have
 * not yet reached the next base.
 */
export function isForced(runners, r) {
  if (!alive(r)) return false;
  if (r.isBatter) return r.base === 0;
  if (r.base > r.start) return false;
  for (let k = 0; k < r.start; k++) if (!runners.some((o) => o !== r && o.start === k && o.state !== 'out')) return false;
  return true;
}

/** The runner just in front of `r` who is still on the bases, or null. */
export function runnerAhead(runners, r) {
  let best = null;
  for (const o of runners) if (o !== r && alive(o) && o.start > r.start && (!best || o.start < best.start)) best = o;
  return best;
}

/**
 * Two runners may not hold one base, and nobody passes the runner in front. True when the next base is taken: the runner in
 * front is standing on it or going back to it. The batter can always run to first.
 */
export function nextBaseTaken(runners, r) {
  const a = runnerAhead(runners, r);
  if (!a || (r.isBatter && r.base === 0)) return false;
  return a.base === r.base + 1 && a.state !== 'run';
}

/** Both ended up standing on one base: it belongs to the runner in front, so `r` has to give it back. */
export function mustGiveBack(runners, r) {
  const a = runnerAhead(runners, r);
  return !!a && alive(r) && r.base > 1 && r.s === r.base && a.state !== 'run' && a.base === r.base && a.s === a.base;
}

/** The runner behind has already arrived at the base `r` left, so `r` cannot go back to it. */
export const retreatTaken = (runners, r) => runners.some((o) => o !== r && alive(o) && o.start < r.start && o.base === r.base && o.s === o.base);

/** A fly ball was caught: everyone who has left their base must go back and touch it before advancing. */
export const mustRetouch = (r) => !r.isBatter && r.state !== 'out' && r.s > r.start + 1e-6;
