// What a finished ball in play is worth: who scored, where everyone ends up and what it is called. `play` is the record kept
// by ../play.js of what physically happened.

export function scorePlay(play) {
  const end = play.end;
  const batter = play.R[0];
  const outsAll = play.outsBefore + play.outs.length;
  const res = { end, outs: play.outs.length, runs: 0, scorers: [], runners: [], starts: [], batterBase: 0, kind: 'out', label: '', fielded: null, errors: play.errors };
  if (end === 'foul') {                                   // dead ball: runners go back
    res.kind = 'foul'; res.label = 'Foul ball'; res.foulReset = true;
    for (const r of play.R) res.runners.push({ id: r.id, to: r.isBatter ? 0 : r.start });
    return res;
  }
  if (end === 'homer') {
    res.kind = 'homer'; res.batterBase = 4;
    for (const r of play.R) { res.runners.push({ id: r.id, to: 4 }); res.scorers.push(r.id); }
    res.runs = play.R.length; res.label = res.runs === 4 ? 'GRAND SLAM!' : res.runs === 1 ? 'Home run!' : `${res.runs}-run homer!`;
    return res;
  }
  // runs: counted unless the third out is a force or the batter-runner before first, in which case none on the play
  const third = outsAll >= 3 ? play.outs[2 - play.outsBefore] : null;
  const voidAll = third && (third.force || third.beforeFirst);
  for (const r of play.R) {
    let to;
    if (r.state === 'out') to = 0;
    else if (r.state === 'scored') to = 4;
    else to = Math.round(r.s * 1e6) / 1e6 === Math.round(r.s) ? Math.round(r.s) : r.base;
    if (end === 'groundrule') to = r.isBatter ? 2 : Math.min(4, r.start + 2);
    const outOnPlay = r.state === 'out';
    let counts = to === 4 && !voidAll;
    if (counts && third && !outOnPlay) { const sc = play.scored.find((s) => s.id === r.id); if (end !== 'groundrule' && sc && sc.t > third.t + 1e-9) counts = false; }
    res.runners.push({ id: r.id, to, scores: counts }); res.starts.push(r.start ?? 0);
    if (counts) { res.runs++; res.scorers.push(r.id); }
  }
  scoreBatter(play, res);
  res.note = surprise(play, res, voidAll);
  return res;
}

const OUTFIELD = ['LF', 'CF', 'RF'];
/**
 * The scorer's judgement: should a fielder have handled this with ordinary effort? `reach` is how far the ball was from the
 * glove (metres) and `speed` how hard it was coming (metres a second). A hard or stretching chance is a hit, not an error.
 */
export const ordinaryEffort = (air, reach, speed) => (air ? reach <= 0.25 && speed < 25 : reach <= 0.6 && speed < 20);
const BASE_NAME = ['', 'Single', 'Double', 'Triple', 'Home run'];
const PLACE = ['', 'first', 'second', 'third', 'home'];
const KIND = ['', 'single', 'double', 'triple', 'homer'];
export const hitKind = (bases) => ({ kind: KIND[bases], label: bases === 4 ? 'Inside-the-park home run!' : BASE_NAME[bases] });

/** What a newcomer might not expect about this play, or null. Used by the "why" line. */
function surprise(play, res, voidAll) {
  const has = (how) => play.outs.some((o) => o.how === how);
  if (voidAll && play.R.some((r) => r.state === 'scored')) return { rule: 'run-not-counted', why: 'No run: the third out was a force, a catch or the batter before first, so nobody can score on this play.' };
  if (has('infieldfly')) return { rule: 'infield-fly', why: 'Infield fly: an easy pop-up with runners on first and second, so the batter is out even before it is caught.' };
  if (has('doubled')) return { rule: 'tag-up', why: 'Tag-up: after a catch a runner must touch their base again before moving on, and was thrown out first.' };
  if (play.outs.some((o) => o.how === 'force' && o.id !== play.R[0].id)) return { rule: 'force-out', why: 'Force out: the runner had to move up, so touching the base ahead with the ball was enough.' };
  if (res.label === 'Sacrifice bunt') return { rule: 'sacrifice-bunt', why: 'Sacrifice bunt: the batter gives up being safe so that a runner can move up.' };
  if (res.label === 'Sacrifice fly') return { rule: 'sacrifice-fly', why: 'The runner waited for the catch, then ran home: the run counts.' };
  return null;
}

/** The batter's line: a hit and how long, an error, a fielder's choice or an out; and how many errors to charge. */
function scoreBatter(play, res) {
  const batter = play.R[0], mine = res.runners[0], misplays = play.misplays || [];
  res.batterBase = mine.to;
  // an error: the misplay saved an out; or a bad throw gave a runner, or a fumble gave the batter, a base they were not heading for
  const past = (m, r, i) => r.state !== 'out' && res.runners[i].to > (m.heading[r.id] ?? 4);
  const extra = (m) => (m.thrown ? play.R.some((r, i) => past(m, r, i)) : m.ordinary && past(m, batter, 0));
  const charged = misplays.filter((m) => m.savedBatter || m.savedRunner || extra(m));
  res.errorCount = charged.length;
  const outs = play.outs.length, third = outs >= 3 ? 'Triple play' : 'Double play';
  const mineOut = play.outs.find((o) => o.id === batter.id);

  if (res.end === 'groundrule') { res.kind = 'double'; res.label = 'Ground-rule double'; return; }
  if (mineOut && (mineOut.how === 'flyout' || mineOut.how === 'infieldfly' || mineOut.beforeFirst || batter.base < 1)) {          // out before reaching
    const la = play.la, air = la === null || la === undefined ? 'Fly out' : la > 50 ? 'Pop out' : la > 22 ? 'Fly out' : la > 8 ? 'Line out' : 'Fly out';
    res.kind = outs >= 2 ? 'dp' : 'out';
    res.label = outs >= 2 ? third : play.foulCatch ? 'Foul out' : mineOut.how === 'infieldfly' ? 'Infield fly' : mineOut.how === 'flyout' ? air : 'Ground out';
    if (outs === 1 && mineOut.how === 'flyout' && res.runs > 0) res.label = 'Sacrifice fly';
    // a bunt that puts only the batter out and moves a runner up, with fewer than two out, is a sacrifice
    if (play.bunt && outs === 1 && play.outsBefore < 2 && mineOut.how !== 'flyout' && play.R.some((r, i) => !r.isBatter && r.state !== 'out' && res.runners[i].to > r.start)) res.label = 'Sacrifice bunt';
    else if (play.bunt && mineOut.how === 'flyout' && !play.foulCatch) res.label = outs >= 2 ? third : 'Bunt popped up';
    res.double = outs >= 2;
    if (play.foulCatch && outs < 2) res.kind = 'foulout';
    return;
  }
  if (misplays.some((m) => m.savedBatter)) { res.kind = 'error'; res.label = 'Reached on an error'; return; }
  // the defence went for another runner: a force, or an infielder cutting down the man advancing
  const forced = play.outs.some((o) => o.id !== batter.id && o.force);
  const cutDown = !OUTFIELD.includes(play.firstFielder) && play.outs.some((o) => o.id !== batter.id);
  if (forced || cutDown) {
    res.kind = outs >= 2 ? 'dp' : 'fc'; res.label = outs >= 2 ? third : "Fielder's choice"; res.double = outs >= 2;
    return;
  }
  // a hit, as far as he got on his own: not the bases a misplay gave him, and the last one he held if thrown out after it
  let bases = mineOut ? batter.base : mine.to;
  for (const m of charged) bases = Math.min(bases, Math.max(1, m.heading[batter.id]));
  bases = Math.max(1, Math.min(4, bases));
  Object.assign(res, hitKind(bases));
  if (play.bunt && bases === 1) res.label = 'Bunt single';
  if (mineOut) res.label += `, out at ${PLACE[Math.min(4, batter.base + 1)]}`;
}
