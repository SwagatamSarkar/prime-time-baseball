// The score book's shape: innings, outs, the count, the runners, the score, and the simple questions about it. Pure.
// Bases hold the id of the runner standing on first, second and third (index 0..2), or null.
import { PROFILES } from './profiles.js';
export const SIDES = ['away', 'home'];
export const other = (s) => (s === 'away' ? 'home' : 'away');

export function newGame({ innings = 3, profile = PROFILES.mlb } = {}) {
  return {
    rules: profile, innings, inning: 1, half: 'top', outs: 0, balls: 0, strikes: 0, bases: [null, null, null],
    score: { away: 0, home: 0 }, line: { away: [], home: [] }, hits: { away: 0, home: 0 }, errors: { away: 0, home: 0 },
    order: { away: 0, home: 0 }, removed: [], throwsOver: 0,
    pitching: { away: { faced: 0, facedThisHalf: 0, finishedHalf: false }, home: { faced: 0, facedThisHalf: 0, finishedHalf: false } }, over: false, winner: null, ghost: null, last: null, pa: 0, hrs: { away: 0, home: 0 },
  };
}
/** Throws to a base allowed during one batter's turn. (MLB allows a third if it gets the out; here it is never offered.) */
export const MAX_THROWS_OVER = 2;
export const battingSide = (g) => (g.half === 'top' ? 'away' : 'home');
export const fieldingSide = (g) => (g.half === 'top' ? 'home' : 'away');
export const halfLabel = (g) => `${g.half === 'top' ? 'Top' : 'Bottom'} ${ordinal(g.inning)}`;
export const ordinal = (n) => { const v = n % 100, t = ['th', 'st', 'nd', 'rd']; return n + (t[(v - 20) % 10] || t[v] || t[0]); };
export const countText = (g) => `${g.balls}-${g.strikes}`;
/** Who is up: the index in the batting order. */
export const batterIndex = (g) => g.order[battingSide(g)] % 9;
export const runnersMask = (g) => (g.bases[0] ? 1 : 0) | (g.bases[1] ? 2 : 0) | (g.bases[2] ? 4 : 0);
export const lineTotals = (g, side) => ({ r: g.score[side], h: g.hits[side], e: g.errors[side] });
