// The score book: innings, outs, the count, the runners, the score. Pure. The match feeds it what happened and it keeps the books.
// Bases hold the id of the runner standing on first, second and third (index 0..2), or null.

export const SIDES = ['away', 'home'];
export const other = (s) => (s === 'away' ? 'home' : 'away');

export function newGame({ innings = 3 } = {}) {
  return {
    innings, inning: 1, half: 'top', outs: 0, balls: 0, strikes: 0, bases: [null, null, null],
    score: { away: 0, home: 0 }, line: { away: [], home: [] }, hits: { away: 0, home: 0 }, errors: { away: 0, home: 0 },
    order: { away: 0, home: 0 }, over: false, winner: null, ghost: null, last: null, pa: 0, hrs: { away: 0, home: 0 },
  };
}
export const battingSide = (g) => (g.half === 'top' ? 'away' : 'home');
export const fieldingSide = (g) => (g.half === 'top' ? 'home' : 'away');
export const halfLabel = (g) => `${g.half === 'top' ? 'Top' : 'Bottom'} ${ordinal(g.inning)}`;
export const ordinal = (n) => { const v = n % 100, t = ['th', 'st', 'nd', 'rd']; return n + (t[(v - 20) % 10] || t[v] || t[0]); };
export const countText = (g) => `${g.balls}-${g.strikes}`;

/** Who is up: the index in the batting order. */
export const batterIndex = (g) => g.order[battingSide(g)] % 9;

function push(g, side, runs) {
  const arr = g.line[side], i = g.inning - 1;
  while (arr.length < i) arr.push(0);
  arr[i] = (arr[i] || 0) + runs;
  g.score[side] += runs;
}
function ensureLine(g) { for (const s of SIDES) { const a = g.line[s], i = g.inning - 1; while (a.length < i + (s === battingSide(g) ? 1 : 0)) a.push(0); } }

/** End of a half-inning: moves on, or ends the game. Returns 'half' | 'inning' | 'over'. */
function endHalf(g) {
  ensureLine(g);
  g.outs = 0; g.balls = 0; g.strikes = 0; g.bases = [null, null, null];
  let kind;
  if (g.half === 'top') {
    if (g.inning >= g.innings && g.score.home > g.score.away) { g.over = true; g.winner = 'home'; g.skipBottom = true; return 'over'; }
    g.half = 'bot'; kind = 'half';
  } else {
    if (g.inning >= g.innings && g.score.home !== g.score.away) { g.over = true; g.winner = g.score.home > g.score.away ? 'home' : 'away'; return 'over'; }
    g.inning++; g.half = 'top'; kind = 'inning';
  }
  g.line[battingSide(g)][g.inning - 1] = g.line[battingSide(g)][g.inning - 1] || 0;
  if (g.inning > g.innings) g.ghostPending = true;         // extra innings: the last batter starts on second
  return kind;
}

/** Called when a new half-inning is about to start: places the extra-inning runner. `lastBatterId` is who made the last out in order. */
export function startHalf(g, lastBatterId) {
  if (g.ghostPending) { g.bases[1] = lastBatterId; g.ghost = lastBatterId; g.ghostPending = false; }
  else g.ghost = null;
}

/** A pitch that did not end the at-bat or put the ball in play: 'ball' | 'strike' | 'foul'. Returns what it ended, or null. */
export function recordPitch(g, kind) {
  if (kind === 'ball') { g.balls++; if (g.balls >= 4) return walk(g, 'Walk'); return null; }
  if (kind === 'foul') { if (g.strikes < 2) g.strikes++; return null; }
  g.strikes++;
  if (g.strikes >= 3) return out(g, 'strikeout');
  return null;
}
function walk(g, label) {
  const b = g.bases, id = '__batter__';
  let runs = 0;
  if (b[0]) { if (b[1]) { if (b[2]) runs = 1; b[2] = b[1]; } b[1] = b[0]; }
  b[0] = id;
  g.pa++; g.order[battingSide(g)]++; g.balls = 0; g.strikes = 0;
  if (runs) push(g, battingSide(g), runs);
  let end = null;
  if (g.half === 'bot' && g.inning >= g.innings && g.score.home > g.score.away) { g.over = true; g.winner = 'home'; end = 'over'; }
  return { kind: label === 'Walk' ? 'walk' : 'hbp', label, runs, end, needsBatterId: true };
}
/** Put the batter's real id on first after a walk or a hit by pitch. */
export function fixBatterId(g, id) { const i = g.bases.indexOf('__batter__'); if (i >= 0) g.bases[i] = id; }
export const hitByPitch = (g) => walk(g, 'Hit by pitch');

function out(g, how) {
  g.outs++; g.pa++; g.order[battingSide(g)]++; g.balls = 0; g.strikes = 0;
  const r = { kind: how, label: how === 'strikeout' ? 'Strikeout' : 'Out', outs: 1, runs: 0, end: null };
  if (g.outs >= 3) r.end = endHalf(g);
  return r;
}

/** A ball in play ended: `res` is the play's result. `batterId` is who hit it. Returns { label, runs, outs, end }. */
export function applyPlay(g, res, batterId) {
  const side = battingSide(g);
  if (res.kind === 'foul') return recordPitch(g, 'foul') || { kind: 'foul', label: 'Foul ball', runs: 0, outs: 0, end: null };
  if (res.kind === 'foulout') { g.outs++; g.pa++; g.order[side]++; g.balls = 0; g.strikes = 0; const r = { kind: 'out', label: 'Foul out', runs: 0, outs: 1, end: null }; if (g.outs >= 3) r.end = endHalf(g); return r; }
  const outsNow = Math.min(3, g.outs + res.outs), base = [null, null, null];
  for (const r of res.runners) {
    if (r.to >= 1 && r.to <= 3) base[r.to - 1] = r.id;
  }
  g.pa++; g.order[side]++; g.balls = 0; g.strikes = 0;
  const hit = ['single', 'double', 'triple', 'homer'].includes(res.kind) || res.kind === 'groundrule';
  if (hit) g.hits[side]++;
  if (res.kind === 'homer') g.hrs[side]++;
  if (res.kind === 'error') g.errors[fieldingSide(g)]++;
  g.outs = outsNow;
  const out = { kind: res.kind, label: res.label, runs: res.runs, outs: res.outs, end: null, scorers: res.scorers, hit };
  if (res.runs) push(g, side, res.runs);
  if (g.outs >= 3) { out.end = endHalf(g); return out; }
  g.bases = base;
  if (g.half === 'bot' && g.inning >= g.innings && g.score.home > g.score.away) { g.over = true; g.winner = 'home'; out.end = 'over'; }
  return out;
}

// ---- the situation: how much a moment matters, and who is winning ----
// Expected runs for the rest of the half-inning by outs and runners (bases 1, 2, 3 as a 3-bit number).
const RE = [
  [0.48, 0.86, 1.10, 1.44, 1.35, 1.78, 1.96, 2.29],
  [0.25, 0.51, 0.66, 0.88, 0.95, 1.13, 1.38, 1.54],
  [0.10, 0.22, 0.32, 0.43, 0.35, 0.48, 0.58, 0.75],
];
export const runnersMask = (g) => (g.bases[0] ? 1 : 0) | (g.bases[1] ? 2 : 0) | (g.bases[2] ? 4 : 0);
export const expectedRuns = (g) => RE[Math.min(2, g.outs)][runnersMask(g)];
const erf = (x) => { const s = Math.sign(x), a = Math.abs(x), t = 1 / (1 + 0.3275911 * a); return s * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a)); };
const phi = (z) => 0.5 * (1 + erf(z / Math.SQRT2));

/** Chance the home side wins, 0..1. A simple model: the lead plus what the batting side is expected to add, against what is left. */
export function winProbability(g) {
  if (g.over) return g.winner === 'home' ? 1 : 0;
  const bat = battingSide(g), re = expectedRuns(g);
  const halvesLeft = (g.innings - g.inning) * 2 + (g.half === 'top' ? 2 : 1) - 1;       // whole half-innings after this one (within the scheduled game)
  let lead = g.score.home - g.score.away + (bat === 'home' ? re : -re);
  const sd = Math.sqrt(Math.max(0, halvesLeft) * 0.95 + 0.9 + (g.inning > g.innings ? 1.2 : 0));
  // a tied game that is still level in extra innings has a bonus for the side that bats last
  if (g.inning >= g.innings && g.half === 'bot' && bat === 'home') lead += 0.25;
  return Math.max(0.01, Math.min(0.99, phi(lead / sd)));
}

/** 0..1: how tense the moment is (late, close, runners on, two outs). Feeds the crowd. */
export function leverage(g) {
  if (g.over) return 0.3;
  const late = Math.min(1, g.inning / g.innings), diff = Math.abs(g.score.home - g.score.away);
  const close = 1 - Math.min(1, diff / 5), runners = [g.bases[0], g.bases[1], g.bases[2]].filter(Boolean).length;
  return Math.max(0, Math.min(1, 0.18 + 0.4 * late * close + 0.07 * runners + (g.outs === 2 ? 0.1 : 0) + (g.balls === 3 || g.strikes === 2 ? 0.08 : 0)));
}

export const lineTotals = (g, side) => ({ r: g.score[side], h: g.hits[side], e: g.errors[side] });
