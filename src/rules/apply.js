// The one place that changes the score book. `apply(state, event)` returns { state, outcome } and leaves the old state alone.
//
// Events (what physically happened):
//   { type: 'halfStart', lastBatterId }      a half-inning is about to start
//   { type: 'pitch', kind, runnerId }        kind 'ball' | 'strike' | 'foul': a pitch with no ball in play
//   { type: 'hbp', runnerId }                the pitch hit the batter
//   { type: 'play', result }                 a ball in play is dead; `result` comes from scoring.js
// `runnerId` is who takes first base if the pitch puts someone there.
//
// `outcome` is null when only the count moved; otherwise { kind, label, runs, outs, end, rule, why }.
import { SIDES, battingSide, fieldingSide } from './state.js';
import { reason } from './reasons.js';
import { hitKind } from './scoring.js';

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

/** The home side has gone ahead in its last half: the game is over. */
function walkOff(g) {
  if (g.half === 'bot' && g.inning >= g.innings && g.score.home > g.score.away) { g.over = true; g.winner = 'home'; return 'over'; }
  return null;
}

/** The batter's turn is finished: next man up, a clean count. */
function nextBatter(g) { g.pa++; g.order[battingSide(g)]++; g.balls = 0; g.strikes = 0; }

/** Ball four or hit by pitch: the batter takes first, and only forced runners move up. */
function award(g, kind, runnerId) {
  const b = g.bases;
  let runs = 0;
  if (b[0]) { if (b[1]) { if (b[2]) runs = 1; b[2] = b[1]; } b[1] = b[0]; }
  b[0] = runnerId;
  nextBatter(g);
  if (runs) push(g, battingSide(g), runs);
  return { kind, label: kind === 'walk' ? 'Walk' : 'Hit by pitch', runs, end: walkOff(g), ...reason(kind) };
}

function strikeOut(g) {
  g.outs++; nextBatter(g);
  const r = { kind: 'strikeout', label: 'Strikeout', outs: 1, runs: 0, end: null, ...reason('strikeout') };
  if (g.outs >= 3) r.end = endHalf(g);
  return r;
}

function pitch(g, kind, runnerId) {
  if (kind === 'ball') { g.balls++; return g.balls >= 4 ? award(g, 'walk', runnerId) : null; }
  if (kind === 'foul') { if (g.strikes < 2) g.strikes++; return null; }
  g.strikes++;
  return g.strikes >= 3 ? strikeOut(g) : null;
}

/**
 * A game-ending hit that is not a home run over the fence: only the runs needed to win count, and the hit is only as long
 * as the bases the winning runner covered (rules 7.01(g) and 9.06(f)).
 */
function trimWalkOff(g, res) {
  const need = g.score.away - g.score.home + 1;
  const last = g.half === 'bot' && g.inning >= g.innings;
  if (!last || need < 1 || res.runs < need || res.end === 'homer') return res;
  const lead = res.runners.map((r, i) => ({ id: r.id, i, start: res.starts[i], scores: r.scores })).filter((r) => r.scores).sort((a, b) => b.start - a.start).slice(0, need);
  const out = { ...res, runs: need, scorers: lead.map((r) => r.id) };
  const bases = ['single', 'double', 'triple', 'homer'].indexOf(res.kind) + 1;
  if (bases) Object.assign(out, hitKind(Math.max(1, Math.min(bases, 4 - lead[need - 1].start))));
  return out;
}

function play(g, raw) {
  const res = raw.kind === 'foul' ? raw : trimWalkOff(g, raw);
  const side = battingSide(g);
  if (res.kind === 'foul') { pitch(g, 'foul'); return { kind: 'foul', label: 'Foul ball', runs: 0, outs: 0, end: null, ...reason('foul') }; }
  const outsNow = Math.min(3, g.outs + res.outs), base = [null, null, null];
  for (const r of res.runners) if (r.to >= 1 && r.to <= 3) base[r.to - 1] = r.id;
  nextBatter(g);
  const hit = ['single', 'double', 'triple', 'homer'].includes(res.kind);
  if (hit) g.hits[side]++;
  if (res.kind === 'homer') g.hrs[side]++;
  g.errors[fieldingSide(g)] += res.errorCount || 0;
  g.outs = outsNow;
  const out = { playKind: res.kind, kind: res.kind === 'foulout' ? 'out' : res.kind, label: res.label, runs: res.runs, outs: res.outs, end: null, scorers: res.scorers, hit, ...reason(res.kind === 'foulout' ? 'flyout' : res.kind) };
  if (res.runs) push(g, side, res.runs);
  if (g.outs >= 3) { out.end = endHalf(g); return out; }
  g.bases = base;
  out.end = walkOff(g);
  return out;
}

export function apply(state, event) {
  const g = structuredClone(state);
  let outcome = null;
  switch (event.type) {
    case 'halfStart':                                        // places the extra-inning runner
      if (g.ghostPending) { g.bases[1] = event.lastBatterId; g.ghost = event.lastBatterId; g.ghostPending = false; }
      else g.ghost = null;
      break;
    case 'pitch': outcome = pitch(g, event.kind, event.runnerId); break;
    case 'hbp': outcome = award(g, 'hbp', event.runnerId); break;
    case 'play': outcome = play(g, event.result); break;
    default: throw new Error(`rules: unknown event "${event.type}"`);
  }
  return { state: g, outcome };
}
