// What just happened, for someone new to baseball. One or two short sentences. Pure.
const BASE = { single: 'first', double: 'second', triple: 'third' };
export function plainCall(kind, g) {
  const outs = g.outs === 0 ? 'That was the third out, so the sides swap.' : `${g.outs} out. Three outs end the turn at bat.`;
  switch (kind) {
    case 'strike': return `Strike ${g.strikes}. Three strikes and the batter is out.`;
    case 'ball': return `Ball ${g.balls}: the pitch missed the zone. Four balls and the batter walks to first.`;
    case 'foul': return 'Foul: it went outside the lines. That is a strike, but never the third one.';
    case 'single': case 'double': case 'triple': return `A ${kind}: the batter is safe at ${BASE[kind]} base.`;
    case 'homer': return 'Home run: over the fence. The batter and everyone on base score.';
    case 'walk': case 'ibb': return 'A walk: the batter goes to first base without hitting.';
    case 'hbp': return 'The pitch hit the batter, who goes to first base.';
    case 'strikeout': return `Strikeout: three strikes, so the batter is out. ${outs}`;
    case 'out': case 'foulout': return `Out. ${outs}`;
    case 'dp': return `Double play: two outs from one hit. ${outs}`;
    case 'fc': return 'The fielders got a different runner out, and the batter is safe.';
    case 'error': return 'A fielding mistake let the batter reach base.';
    case 'stolenBase': return 'Stolen base: the runner ran while the pitcher threw, and made it.';
    case 'caughtStealing': return 'Caught stealing: the runner was thrown out trying to take a base.';
    default: return '';
  }
}
