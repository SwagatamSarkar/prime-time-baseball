// When the computer bunts. Pure: how a bunt comes off the bat is in bat.js, and what happens then is in play.js.

/**
 * The chance the computer squares to bunt on this pitch. `batter` has power and speed; `lead` is its side's lead. A weak hitter
 * gives themself up to move a runner late in a close game; a fast one now and then bunts for a hit. Never with two strikes.
 */
export function buntChance(g, batter, lead) {
  if (g.strikes >= 2) return 0;
  const [first, second, third] = g.bases;
  const late = g.inning >= g.innings - 2;
  if (g.outs === 0 && (first || second) && !third && lead >= -1 && lead <= 1) return batter.power < 0.45 ? (late ? 0.35 : 0.08) : 0;
  if (!first && !second && !third && batter.speed > 0.7 && batter.power < 0.5) return 0.03;
  return 0;
}
