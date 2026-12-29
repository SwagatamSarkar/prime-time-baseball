// Substitutions (rules 5.10). Pure. These are checked and recorded here. The game makes pinch hitters; pinch runners and
// pitching changes are not playable yet.
const isOut = (g, id) => g.removed.includes(id);

/**
 * May the pitcher for `side` be changed now? They must have faced three batters (5.10(g)), unless they have finished a
 * half-inning and none of the current one's batters has started on them.
 */
export function canChangePitcher(g, side) {
  const p = g.pitching[side];
  return p.faced >= g.rules.minBattersFaced || (p.finishedHalf && p.facedThisHalf === 0 && g.balls === 0 && g.strikes === 0);
}

/** Why a substitution is not allowed, or null. */
export function subProblem(g, { type, side, inId, outId }) {
  if (isOut(g, inId)) return 'A player who has been taken out cannot come back.';
  if (g.bases.includes(inId)) return 'A player already on base cannot run for someone else.';
  if (type === 'changePitcher' && !canChangePitcher(g, side)) return 'A pitcher must face at least three batters.';
  if (type === 'pinchRun' && !g.bases.includes(outId)) return 'There is no such runner to replace.';
  return null;
}
