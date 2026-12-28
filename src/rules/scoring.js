// What a finished ball in play is worth: who scored, where everyone ends up and what it is called. `play` is the record kept
// by ../play.js of what physically happened.

export function scorePlay(play) {
  const end = play.end;
  const batter = play.R[0];
  const outsAll = play.outsBefore + play.outs.length;
  const res = { end, outs: play.outs.length, runs: 0, scorers: [], runners: [], batterBase: 0, kind: 'out', label: '', fielded: null, errors: play.errors };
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
    res.runners.push({ id: r.id, to, scores: counts });
    if (counts) { res.runs++; res.scorers.push(r.id); }
  }
  const bres = res.runners[0];
  res.batterBase = bres.to;
  const la = play.la;
  if (play.foulCatch) { res.kind = 'foulout'; res.label = 'Foul out'; }
  else if (end === 'groundrule') { res.kind = 'double'; res.label = 'Ground-rule double'; }
  else if (batter.state === 'out') {
    res.kind = 'out';
    const how = play.outs.find((o) => o.id === batter.id);
    const type = la === null ? 'groundout' : la > 50 ? 'popout' : la > 22 ? 'flyout' : la > 8 ? 'lineout' : 'groundout';
    const dp = play.outs.length >= 2 && how && how.how !== 'flyout';
    res.label = dp ? 'Double play' : how && how.how === 'flyout' ? ({ popout: 'Pop out', flyout: 'Fly out', lineout: 'Line out', groundout: 'Fly out' }[type]) : 'Ground out';
    res.double = !!dp;
    if (dp) res.kind = 'dp';
  } else if (play.outs.length) { res.kind = 'fc'; res.label = play.outs.length >= 2 ? 'Double play' : "Fielder's choice"; res.double = play.outs.length >= 2; if (res.double) res.kind = 'dp'; }
  else if (bres.to >= 1) {
    res.kind = ['', 'single', 'double', 'triple'][Math.min(3, bres.to)];
    res.label = ['', 'Single', 'Double', 'Triple'][Math.min(3, bres.to)];
    if (play.errors && bres.to === 1 && play.R.length === 1 && play.firstTouchT !== null && la !== null && la < 22) { res.kind = 'error'; res.label = 'Reached on an error'; }
  }
  return res;
}
