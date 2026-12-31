// The numbers for the break between half innings: what the half just played brought, who is due up and the pitcher's line.
// Pure; it only reads the match.
import * as R from './rules/index.js';

/** Taken as a half begins, so the break after it can say what changed. */
export const halfStart = (m) => ({ side: m.batting, order: m.g.order[m.batting], runs: m.g.score[m.batting], hits: m.g.hits[m.batting], walks: m.stats.walks[m.fielding], errors: m.g.errors[m.fielding] });

const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
/** One line on the half that began at `s`, for the side that batted. */
export function halfRecap(m, s) {
  const other = R.other(s.side), batters = m.g.order[s.side] - s.order;
  const runs = m.g.score[s.side] - s.runs, hits = m.g.hits[s.side] - s.hits, walks = m.stats.walks[other] - s.walks, errors = m.g.errors[other] - s.errors;
  if (batters === 3 && !runs && !hits && !walks && !errors) return 'Three up, three down';
  const more = [walks && count(walks, 'walk'), errors && count(errors, 'error')].filter(Boolean);
  return [`${runs ? count(runs, 'run') : 'No runs'}, ${hits ? count(hits, 'hit') : 'no hits'}`, ...more].join(', ');
}

/** The next three batters for the side coming up, each with their place in the order. */
export const dueUp = (m) => [0, 1, 2].map((k) => { const i = (R.batterIndex(m.g) + k) % 9; return { place: i + 1, player: m.lineups[m.batting][i] }; });

/** Tonight's figures for the pitcher going out; `box` is the game's BoxScore. */
export function pitcherLine(m, box) {
  const work = m.work[m.fielding], tally = box.arm.get(m.pitcher.id);
  return { pitcher: m.pitcher, pitches: work.pitches, strikeouts: tally?.k ?? 0, walks: tally?.bb ?? 0, runs: work.runs };
}
