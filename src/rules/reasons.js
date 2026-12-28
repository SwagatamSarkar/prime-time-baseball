// A rule id and one plain-English reason for each kind of outcome.
const REASONS = {
  walk: ['walk', 'Four balls: the batter takes first base.'],
  hbp: ['hit-by-pitch', 'The pitch hit the batter, who takes first base.'],
  strikeout: ['strikeout', 'Three strikes: the batter is out.'],
  foulTip: ['foul-tip', 'The catcher held a nicked ball: a strike, even the third.'],
  buntFoul: ['bunt-foul', 'A bunt that goes foul with two strikes is strike three.'],
  droppedThird: ['dropped-third-strike', 'The catcher did not hold strike three, so the batter could run to first.'],
  ibb: ['intentional-walk', 'The other side chose to walk the batter.'],
  infieldfly: ['infield-fly', 'An easy pop-up with runners on first and second: the batter is out, so nobody can be tricked into a double play.'],
  foul: ['foul-ball', 'A foul ball is a strike, but cannot be the third.'],
  flyout: ['fly-out', 'A batted ball caught before it touches the ground: the batter is out.'],
  out: ['batter-out', 'The batter was put out.'],
  dp: ['double-play', 'Two outs on one play.'],
  fc: ['fielders-choice', 'The defence went for a runner instead of the batter.'],
  single: ['base-hit', 'The batter reached first on a hit.'],
  double: ['base-hit', 'The batter reached second on a hit.'],
  triple: ['base-hit', 'The batter reached third on a hit.'],
  homer: ['home-run', 'Out of the park in fair territory: everyone scores.'],
  error: ['error', 'A fielder’s mistake let the batter reach.'],
};
export const reason = (kind) => { const [rule, why] = REASONS[kind] || [kind, '']; return { rule, why }; };
