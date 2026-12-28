// The judgement calls that depend on the situation. Pure.

/** A batter may run on a third strike the catcher does not hold if first base is empty, or there are two out (5.05(a)(2)). */
export const canRunOnDroppedThird = (g) => !g.bases[0] || g.outs === 2;

const INFIELD = ['P', 'C', '1B', '2B', 'SS', '3B'];
/**
 * Infield fly: a fair fly (not a line drive) that an infielder can catch with ordinary effort, with runners on first and
 * second (third or not) and fewer than two out. The batter is out whether or not it is caught.
 */
export const isInfieldFly = ({ outs, first, second, fair, launch, fielder, easy }) =>
  outs < 2 && !!first && !!second && fair === true && launch >= 30 && !!easy && INFIELD.includes(fielder);
