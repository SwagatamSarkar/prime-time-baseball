// Pinch hitters: who on the bench would be worth sending up, and when the computer does it. Pure.
import { battingSide, fieldingSide } from './rules/index.js';

/** A hitter's worth at the plate, the same sum the batting order is built from. */
export const batValue = (p) => p.contact + p.eye * 0.6 + p.power * 0.5;
export const BETTER_BY = 0.18;   // how much better the bench bat has to be
export const pinchFrom = (innings) => Math.ceil(innings * 0.75);   // the computer looks at its bench from here: the 7th of 9, the 3rd of 3

/** The best hitter on the bench, or null when it is empty. */
export const bestBat = (bench) => bench.reduce((a, b) => (!a || batValue(b) > batValue(a) ? b : a), null);

/**
 * The bench player the computer sends up for `batter`, or null. Only late and close, for a clearly weaker hitter, with a
 * runner on or when behind in the last inning. It draws no random numbers.
 */
export function pinchChoice(g, batter, bench) {
  if (g.over || g.balls || g.strikes || g.inning < pinchFrom(g.innings)) return null;
  const diff = g.score[battingSide(g)] - g.score[fieldingSide(g)];
  if (diff > 0 || diff < -3 || !(g.bases.some(Boolean) || (diff < 0 && g.inning >= g.innings))) return null;
  const best = bestBat(bench);
  return best && batValue(best) - batValue(batter) >= BETTER_BY ? best : null;
}
