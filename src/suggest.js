// Suggested plays: reads the situation and says what a manager might try, with one line of why. It only suggests. Pure.
// Each idea is offered only if the rules allow it and the game can already do it (`can`, a list of action types).
import { legalActions, battingSide, fieldingSide } from './rules/index.js';

/** What the game can perform today. Pitching changes join this list later in the depth step. */
export const GAME_CAN = ['intentionalWalk', 'steal', 'bunt', 'pinchHit'];

/**
 * `ctx`: speed(id) 0..1 for a runner, power 0..1 of the batter, pitches thrown by the pitcher,
 * bench the power of the best bat left on it (0 when it is empty).
 * Returns [{ action, side, reason }], best first.
 */
export function suggest(g, { speed = () => 0.5, power = 0.5, pitches = 0, bench = 1 } = {}, can = GAME_CAN) {
  const legal = legalActions(g), ok = (type, from) => can.includes(type) && legal.some((a) => a.type === type && (from === undefined || a.from === from));
  const bat = battingSide(g), field = fieldingSide(g), diff = g.score[bat] - g.score[field], late = g.inning >= g.innings, out = [];
  const add = (action, side, reason) => out.push({ action, side, reason });
  const [first, second, third] = g.bases;
  if (ok('intentionalWalk') && late && !first && (second || third) && g.outs === 2 && diff <= 0 && diff >= -1 && power > 0.68)
    add('intentionalWalk', field, 'A big hitter is up with first base empty: walk them and pitch to the next one.');
  if (ok('changePitcher') && pitches >= (g.innings === 9 ? 90 : 45))
    add('changePitcher', field, 'The pitcher has thrown a lot and is likely tiring.');
  if (ok('steal', 1) && g.outs < 2 && diff >= -1 && diff <= 1 && speed(first) > 0.65)
    add('steal', bat, 'A fast runner on first in a close game: second base is worth a try.');
  if (ok('bunt') && g.outs === 0 && (first || second) && !third && late && diff >= -1 && diff <= 0 && power < 0.45)
    add('bunt', bat, 'A weak hitter with nobody out: a bunt moves the runner into scoring position.');
  if (ok('pinchHit') && bench > power && late && diff < 0 && (second || third) && power < 0.4)
    add('pinchHit', bat, 'The tying or winning run is on base: a stronger hitter could bring it in.');
  return out;
}
