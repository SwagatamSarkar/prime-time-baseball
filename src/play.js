// A live play: from the ball leaving the bat until it is dead. Nine fielders chase, catch, field and throw; the batter and the
// runners decide whether to go; outs and runs happen when the ball and the runner meet. Pure and deterministic given the
// random source. Stepped at a fixed rate (STEP) so a replay of the same seed is identical.
import { BASE_DIST, baseXZ, pathXZ, FIELD_POS, POSITIONS, isFair, fenceAt } from './field.js';
import { stepBall, predict, STEP, R_BALL } from './physics.js';
import { isInfieldFly } from './rules/calls.js';
import { isForced, runnerAhead, nextBaseTaken, retreatTaken, mustGiveBack, mustRetouch } from './rules/running.js';
import { scorePlay, ordinaryEffort } from './rules/scoring.js';

const dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const COVER = { 1: ['1B', 'P', '2B'], 2: ['SS', '2B', 'P'], 3: ['3B', 'SS'], 4: ['C', 'P'] };
const REACH_H = 1.0, REACH_Y = 3.3;           // how far and how high a fielder can reach
const FOUL_BOUNDS = { zMax: 14, zMin: -118, xMax: 52 };
const BUNT_DELAY = 0.45;                      // the bunter gets out of the box a little later than a hitter
const BUNT_PICKUP = [0.35, 0.75];              // a slow ball has to be gathered and the feet set: at least this, plus up to this
const BUNT_SURE = 0.35;
// the batter only stretches a hit if he would beat the throw by this much more, by the base he is going for (2, 3, home):
// without it he takes about twice the real share of triples
const BATTER_SPARE = { 2: 0.3, 3: 0.6, 4: 0.8 };
const OUTFIELD_DEPTH = 20;                      // metres from the nearest base beyond which the ball is still to be got in
const PLAY_CAP = 40;                           // seconds; a play that has not finished by then is closed out (it should never happen)

export const inFoulBounds = (x, z) => z <= FOUL_BOUNDS.zMax && z >= FOUL_BOUNDS.zMin && Math.abs(x) <= FOUL_BOUNDS.xMax + Math.max(0, -z) * 0.6;

function makeFielder(pos, p, diff) {
  const home = FIELD_POS[pos];
  return {
    pos, p, x: home[0], z: home[1], home, speed: 6.0 + 2.5 * (p.range ?? 0.5), arm: 26 + 12 * (p.arm ?? 0.5), hands: p.hands ?? 0.9,
    mode: 'ready', tx: home[0], tz: home[1], v: 0, wait: 0.27 - 0.13 * (p.range ?? 0.5), prevD: 99, has: false, cover: 0, dive: 0, fumble: 0, throwing: 0, heading: 0,
  };
}

/**
 * Start a play.
 *   ball     a launched ball (physics.newBall)           park     the ball park
 *   fielders { P, C, '1B', ... } the players in the field  diff    the difficulty entry
 *   runners  [{ id, base, speed, lead }] the runners on base (`lead`: how far one who went on the pitch has got, in base
 *            lengths); the batter is added at base 0
 *   batter   { id, speed }                                  outsBefore  outs when the ball was hit
 *   rnd      the match's random source
 */
export function startPlay({ ball, park, fielders, runners = [], batter, outsBefore = 0, rnd, diff = { error: 1 }, bunt = false }) {
  const F = POSITIONS.map((pos) => makeFielder(pos, fielders[pos] || { range: 0.5, arm: 0.5, hands: 0.9 }, diff));
  const R = [{ id: batter.id, base: 0, s: 0, speed: (6.1 + 2.4 * batter.speed) / BASE_DIST, state: 'run', isBatter: true, delay: bunt ? BUNT_DELAY : 0.3, start: 0, target: 1 }];
  for (const r of runners) R.push({ id: r.id, base: r.base, s: r.base + (r.lead || 0), speed: (6.1 + 2.4 * r.speed) / BASE_DIST, state: r.lead ? 'run' : 'hold', start: r.base, delay: 0, target: r.base + 1 });
  const play = {
    t: 0, ball, park, F, R, rnd, diff, outsBefore, outs: [], scored: [], events: [], over: false, endT: null, end: null,
    fair: null, misplays: [], firstFielder: null, caught: false, expectCatch: false, plan: null, replan: true, holder: -1, thrown: null, errors: 0, firstTouchT: null,
    startBases: runners.map((r) => ({ id: r.id, base: r.base })), decideT: 0, quietT: 0, lastThrowT: -9, la: null, bunt,
  };
  const pred = predict(ball, park, { maxT: 14 });
  play.pred = pred;
  if (pred.end === 'homer') { play.fair = true; play.willHomer = true; }
  else if (pred.landed) play.fair = isFair(pred.landed.x, pred.landed.z);
  else play.fair = isFair(pred.last.x, pred.last.z);
  play.foulDead = play.fair === false && pred.landed && !inFoulBounds(pred.landed.x, pred.landed.z);
  planChase(play);
  const chaser = play.plan && play.plan.f, launch = Math.atan2(ball.vy, Math.hypot(ball.vx, ball.vz)) * 180 / Math.PI;
  const on = (base) => runners.some((r) => r.base === base);
  if (chaser && !bunt && isInfieldFly({ outs: outsBefore, first: on(1), second: on(2), fair: play.fair, launch, fielder: chaser.pos, easy: play.expectCatch && play.plan.air })) {
    play.events.push({ t: 0, type: 'infieldfly' });
    recordOut(play, play.R[0], 'infieldfly', false, chaser);
  }
  decideRunners(play);
  return play;
}

// ------------------------------------------------------------------------------------------------ fielding plan
const standTime = (f, d) => f.wait + Math.max(0, d - REACH_H) / f.speed + 0.1;

/** Choose who goes for the ball and where, from the predicted path of the ball (or the ball as it lies if it is loose). */
function planChase(play) {
  const { ball, park } = play;
  const pred = predict(ball, park, { maxT: 12 });
  play.pred = pred;
  const pts = pred.pts, best = { f: null, ts: Infinity, comp: Infinity, p: null, slack: -9 };
  for (const f of play.F) {
    if (f.fumble > 0 || f.throwing > 0 || f.has) continue;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], air = p.s === 'air' && p.y > 0.6;
      if (air && p.y > REACH_Y + 0.4) continue;
      if (play.fair === false && !inFoulBounds(p.x, p.z)) continue;
      const need = standTime(f, dist(f.x, f.z, p.x, p.z)), slack = p.t - need;      // positive: gets there early
      const allow = -Math.min(0.12, 0.4 / Math.max(3, p.sp || 10));       // a late man can only stretch about a metre
      if (slack >= allow || i === pts.length - 1) {
        const comp = Math.max(p.t, need);
        if (comp < best.comp - 1e-6 || (Math.abs(comp - best.comp) < 1e-6 && slack > best.slack)) { best.f = f; best.ts = p.t; best.comp = comp; best.p = p; best.slack = slack; }
        break;
      }
    }
  }
  const prev = play.plan && play.plan.f;
  if (prev && prev !== best.f && !prev.has && play.plan.keep && best.f && Math.abs(best.comp - (play.plan.comp - play.t)) < 0.25) return;  // stay with the current man unless another is clearly better
  if (best.f) {
    play.plan = { f: best.f, tx: best.p.x, tz: best.p.z, comp: play.t + best.comp, ts: play.t + best.ts, air: best.p.s === 'air', keep: true, slack: best.slack, at: play.t };
    if (play.t === 0) play.expectCatch = best.p.s === 'air' && best.slack >= -0.03;
  }
  play.replan = false;
}

function assignCovers(play) {
  const chaser = play.plan && play.plan.f, taken = new Set();
  for (const f of play.F) f.cover = 0;
  for (const base of [4, 3, 2, 1]) {
    for (const pos of COVER[base]) {
      const f = play.F.find((x) => x.pos === pos);
      if (f === chaser || f.has || taken.has(f) || f.fumble > 0 || f.throwing > 0) continue;
      // second base: the nearer of the two middle men covers
      if (base === 2 && pos === 'SS') { const o = play.F.find((x) => x.pos === '2B'); if (o !== chaser && !taken.has(o) && dist(o.x, o.z, ...baseXZ(2)) + 1.5 < dist(f.x, f.z, ...baseXZ(2))) continue; }
      f.cover = base; taken.add(f); break;
    }
  }
}

function moveFielders(play, dt) {
  const chaser = play.plan && play.plan.f;
  for (const f of play.F) {
    let tx = f.home[0], tz = f.home[1], sp = f.speed * 0.5, go = false;
    if (f.fumble > 0) { f.fumble -= dt; sp = 0; }
    else if (f.throwing > 0) { f.throwing -= dt; sp = 0; }
    else if (f.has) { sp = 0; }
    else if (f === chaser && !play.over && play.ball.state !== 'thrown') {
      tx = play.plan.tx; tz = play.plan.tz; sp = f.speed; go = true;
      const b = play.ball;
      if (b.state === 'stop' || (b.state === 'roll' && Math.hypot(b.vx, b.vz) < 3)) { tx = b.x; tz = b.z; }
    }
    else if (f.cover) {
      const b = baseXZ(f.cover), off = f.cover === 4 ? [0, 0.9] : [0, 0];
      tx = b[0] + off[0]; tz = b[1] + off[1]; sp = f.speed; go = true;
    }
    if (go && f.wait > 0) { f.wait -= dt; sp = 0; }
    f.tx = tx; f.tz = tz;
    const d = dist(f.x, f.z, tx, tz);
    if (sp > 0 && d > 0.05) {
      f.v = Math.min(sp, f.v + 20 * dt);
      const step = Math.min(d, f.v * dt);
      f.heading = Math.atan2(tx - f.x, tz - f.z);
      f.x += (tx - f.x) / d * step; f.z += (tz - f.z) / d * step;
    } else f.v = Math.max(0, f.v - 30 * dt);
    if (f.dive > 0) f.dive -= dt;
  }
}

// ------------------------------------------------------------------------------------------------ misplays
/** Record a fumble or bad throw for the scorer: did it keep the batter from being out, and where was everyone heading? */
function noteMisplay(play, savedBatter, savedRunner = false, thrown = false, ordinary = true) {
  const batterFree = play.R[0].base === 0 && play.R[0].state === 'run';
  play.misplays.push({
    savedBatter: savedBatter && batterFree, savedRunner, thrown, ordinary,
    heading: Object.fromEntries(play.R.map((r) => [r.id, r.state === 'run' ? Math.min(4, r.base + 1) : r.base])),
  });
}

// ------------------------------------------------------------------------------------------------ catching and fielding
const ballSpeed = (b) => Math.hypot(b.vx, b.vy, b.vz);

function tryField(play) {
  const { ball } = play;
  if (ball.state === 'thrown' || play.holder >= 0 || ball.state === 'homer' || ball.state === 'dead') return;
  let near = null, nd = Infinity;
  for (const f of play.F) {
    const dh = dist(f.x, f.z, ball.x, ball.z), prev = f.prevD ?? 99;
    f.prevD = dh;
    if (f.fumble > 0 || f.has || f.throwing > 0 || ball.y > REACH_Y) continue;
    // the attempt happens at the closest approach: when the ball is at the glove, or has just started to move away
    const close = Math.min(dh, prev);
    const slow = ball.state === 'stop' || (ball.state === 'roll' && Math.hypot(ball.vx, ball.vz) < 3);
    if (!(dh <= 0.4 || (slow && dh <= 1.1) || (prev <= REACH_H + 0.45 && dh > prev))) continue;
    if (close < nd) { nd = close; near = f; }
  }
  if (!near) return;
  const f = near, air = ball.state === 'air' && ball.y > 0.25 && ball.bounces === 0, dh = nd, e = play.diff.error || 1;
  const sp = ballSpeed(ball);
  let p;
  if (air) p = 0.995 - (1 - f.hands) * 0.10 * e - Math.max(0, dh - 0.5) * 0.55 * e - (ball.y > 2.5 ? 0.06 : 0) - clamp((sp - 38) / 120, 0, 0.06) * e;
  else p = 1 - (1 - f.hands) * 0.19 * e - clamp((sp - 26) / 120, 0, 0.05) * e - Math.max(0, dh - 0.6) * 0.15 * e;
  if (play.firstTouchT === null) { play.firstTouchT = play.t; play.firstFielder = f.pos; }
  if (play.rnd() < clamp(p, 0.3, 0.995)) {
    f.dive = dh > 0.8 && !(play.bunt && !air) ? 0.7 : 0; ball.state = 'held';   // a bunt is picked up, not dived on ball.vx = ball.vy = ball.vz = 0;
    play.holder = play.F.indexOf(f); f.has = true; f.v = 0; f.throwing = 0; f.release = play.t + (f.pos === 'LF' || f.pos === 'CF' || f.pos === 'RF' ? 0.75 : 0.45) + (1 - f.hands) * 0.4 + (dh > 0.8 ? 0.25 : 0) + (play.bunt && !air ? BUNT_PICKUP[0] + play.rnd() * BUNT_PICKUP[1] : 0);
    play.events.push({ t: play.t, type: air ? 'catch' : 'field', pos: f.pos, dive: f.dive > 0 });
    if (air) onCatch(play, f);
    play.replan = false; play.plan = null; play.quietT = 0;
  } else {
    // dropped or bobbled: the ball squirts away and the man needs a moment
    f.fumble = 0.55; f.dive = dh > 0.8 ? 0.6 : 0; play.errors++;
    // a dropped fly that took no special effort, or a bobble that let the batter beat the throw to first
    const b0 = play.R[0], toFirst = b0.delay + (1 - b0.s) / b0.speed, throwT = 0.45 + dist(f.x, f.z, ...baseXZ(1)) / f.arm;
    const easy = ordinaryEffort(air, dh, sp);
    noteMisplay(play, easy && (air || (b0.base === 0 && b0.state === 'run' && throwT < toFirst)), false, false, easy);
    const a = Math.atan2(ball.vx, ball.vz) + (play.rnd() - 0.5) * 2.4, s = Math.max(2.5, sp * 0.35);
    ball.vx = Math.sin(a) * s; ball.vz = Math.cos(a) * s; ball.vy = air ? -1 : 0.8; ball.state = 'air';
    play.events.push({ t: play.t, type: air ? 'drop' : 'bobble', pos: f.pos });
    play.replan = true; play.caught = false;
  }
}

function onCatch(play, f) {
  const { ball } = play;
  if (ball.bounces > 0) return;
  play.caught = true;
  const batter = play.R[0];
  if (play.fair === false || !isFair(ball.x, ball.z)) {
    play.fair = false; play.foulCatch = true; play.events.push({ t: play.t, type: 'foulout' });
    recordOut(play, batter, 'flyout', false, f);
  } else recordOut(play, batter, 'flyout', false, f);
  // a foul fly that is caught is live too: runners may tag up and advance
  for (const r of play.R) {
    if (!mustRetouch(r)) continue;
    if (r.state === 'scored') { r.state = 'hold'; play.scored = play.scored.filter((s) => s.id !== r.id); }
    r.base = r.start; r.back = true;
  }
}

// ------------------------------------------------------------------------------------------------ outs and runs
function recordOut(play, r, how, force, by) {
  if (r.state === 'out' || r.state === 'scored' || play.outsBefore + play.outs.length >= 3) return;
  r.state = 'out'; r.outT = play.t;
  play.outs.push({ id: r.id, how, force: !!force, t: play.t, base: Math.round(r.s), by: by && by.pos, batter: !!r.isBatter, beforeFirst: !!r.isBatter && (how === 'flyout' || how === 'infieldfly' || r.s < 1) });
  play.events.push({ t: play.t, type: 'out', how, id: r.id });
  if (play.outsBefore + play.outs.length >= 3 && play.endT === null) play.endT = play.t + 0.9;
}

function armOf(play, idx) { return play.F[idx] ? play.F[idx].arm : 36; }

/** Seconds until the ball could be at base X (1..4), from the ball as it is now. Includes the catch and the tag. */
function ballThreat(play, X) {
  const bx = baseXZ(X), tag = X === 4 ? 0.7 : 0.35, { ball } = play;
  if (ball.state === 'thrown' && play.thrown) {
    const th = play.thrown, rem = Math.max(0, th.t0 + th.dur - play.t);
    if (th.base === X) return rem + tag;
    const [tx, tz] = baseXZ(th.base);
    return rem + 0.3 + dist(tx, tz, bx[0], bx[1]) / 36 + tag;
  }
  if (play.holder >= 0) {
    const f = play.F[play.holder];
    return Math.max(0, (f.release || 0) - play.t) + dist(f.x, f.z, bx[0], bx[1]) / f.arm + tag;
  }
  const pl = play.plan, ch = pl && pl.f;
  if (ch) return Math.max(0.1, pl.comp - play.t) + 0.3 + dist(pl.tx, pl.tz, bx[0], bx[1]) / ch.arm + tag + 0.1;
  return 2.5;
}

// ------------------------------------------------------------------------------------------------ runners
function decideRunners(play) {
  const live = play.R.filter((r) => r.state !== 'out' && r.state !== 'scored').sort((a, b) => b.base - a.base || b.s - a.s);
  const fly = !play.caught && play.ball.state === 'air' && play.ball.bounces === 0 && (play.expectCatch || play.fair === false);
  for (const r of live) {
    if (r.back) { r.state = 'back'; continue; }
    const atBase = r.s - r.base < 1e-6, X = r.base + 1, forced = isForced(play.R, r);
    const tRun = (X - r.s) / r.speed, threat = ballThreat(play, X);
    const blocked = nextBaseTaken(play.R, r);
    let go;
    if (r.isBatter && r.base === 0 && !play.over) go = true;
    else if (fly) go = false;
    else if (forced) go = !blocked;
    else if (play.bunt && !play.caught && !r.isBatter && r.base === r.start && r.start < 3) go = !blocked;   // the runners go up one on a bunt
    else go = !blocked && tRun + (play.caught ? 0.15 : 0.25) + (r.isBatter ? BATTER_SPARE[X] || 0 : 0) < threat;
    if (atBase) { r.state = go ? 'run' : 'hold'; }
    else if (r.state === 'run' || r.state === 'back') {
      if (go || r.s - r.base > 0.5 || retreatTaken(play.R, r)) r.state = 'run';
      else r.state = 'back';
    }
  }
}

function moveRunners(play, dt) {
  for (const r of [...play.R].sort((a, b) => b.start - a.start)) {
    if (r.state === 'out' || r.state === 'scored') continue;
    if (r.delay > 0) { r.delay -= dt; continue; }
    // nobody shares a base or passes the runner in front: wait, or go back
    const ahead = runnerAhead(play.R, r);
    if (mustGiveBack(play.R, r)) { r.base -= 1; r.state = 'back'; }
    if (r.state === 'run' && nextBaseTaken(play.R, r) && !isForced(play.R, r)) r.state = r.s > r.base ? 'back' : 'hold';
    if (r.state === 'run') {
      r.s = Math.min(r.base + 1, r.s + r.speed * dt);
      if (ahead) r.s = Math.max(r.base, Math.min(r.s, ahead.s - 0.04));
      if (r.s >= r.base + 1 - 1e-9) {
        r.s = r.base + 1; r.base += 1; r.state = 'hold';
        if (r.base >= 4) { r.state = 'scored'; r.scoreT = play.t; play.scored.push({ id: r.id, t: play.t }); play.events.push({ t: play.t, type: 'score', id: r.id }); }
        else r.touched = true;
      }
    } else if (r.state === 'back') {
      r.s = Math.max(r.base, r.s - r.speed * dt);
      if (r.s <= r.base + 1e-9) { r.s = r.base; r.state = 'hold'; r.back = false; }
    }
  }
}

// ------------------------------------------------------------------------------------------------ throwing
function chooseThrow(play, f) {
  let best = null;
  const pos = (X) => baseXZ(X);
  for (let X = 4; X >= 1; X--) {
    let arrive = Infinity, anyForce = false, who = null;
    for (const r of play.R) {
      if (r.state === 'out' || r.state === 'scored') continue;
      if (r.back && r.start === X && r.s > X + 1e-6) {                       // throw back to the base they left
        const tr = (r.s - X) / r.speed;
        if (tr < arrive) { arrive = tr; who = r; }
        continue;
      }
      const moving = r.state === 'run' || (r.state === 'back' && r.base + 1 === X) || (r.isBatter && r.base === 0);
      if (!(r.base + 1 === X && (moving || isForced(play.R, r)) && r.s < X - 1e-6)) continue;
      if (r.state === 'back') continue;
      const tr = (X - r.s) / r.speed + Math.max(0, r.delay);
      if (tr < arrive) { arrive = tr; who = r; }
      if (isForced(play.R, r)) anyForce = true;
    }
    if (!who) continue;
    const bp = pos(X), tBall = Math.max(0, (f.release || play.t) - play.t) + dist(f.x, f.z, bp[0], bp[1]) / f.arm + 0.1;
    // on a bunt the defence takes the sure out unless the man further on is clearly beaten
    const margin = arrive - tBall - (anyForce ? 0 : 0.18) - (play.bunt && X > 1 ? BUNT_SURE : 0);
    const score = margin + 0.25 * (X - 1);
    if (margin > -0.06 && (!best || score > best.score)) best = { X, margin, score };
  }
  return best;
}

/**
 * With nobody to get out, a fielder far from the infield still gets the ball in, to second base. Holding it would let the
 * runners circle the bases. 0 when nobody is running or the ball is already in.
 */
function returnThrow(play, f) {
  if ([1, 2, 3, 4].some((X) => dist(f.x, f.z, ...baseXZ(X)) < OUTFIELD_DEPTH)) return 0;
  return play.R.some((r) => r.state === 'run') ? 2 : 0;
}

function receiverFor(play, X, thrower) {
  const bp = baseXZ(X);
  let best = null, bd = Infinity;
  for (const pos of COVER[X]) {
    const f = play.F.find((x) => x.pos === pos);
    if (f === thrower || f.has || f.fumble > 0) continue;
    const d = dist(f.x, f.z, bp[0], bp[1]);
    if (d < bd) { bd = d; best = f; }
  }
  return best || play.F.find((x) => x !== thrower);
}

function throwBall(play, f, X) {
  const rcv = receiverFor(play, X, f), bp = baseXZ(X), e = play.diff.error || 1;
  const d = dist(f.x, f.z, bp[0], bp[1]), dur = Math.max(0.25, d / f.arm);
  const chanceErr = clamp((0.008 + 0.035 * (1 - (f.p.arm ?? 0.5)) + d / 160 * 0.03) * e, 0, 0.2);
  const wild = play.rnd() < chanceErr;
  const off = wild ? [(play.rnd() - 0.5) * 9, (play.rnd() - 0.5) * 9] : [0, 0];
  const ball = play.ball;
  // would a good throw have had the man going to this base?
  const target = play.R.find((r) => r.state === 'run' && r.base + 1 === X);
  const beats = !!target && d / f.arm < target.delay + (X - target.s) / target.speed;
  play.thrown = { beats, t0: play.t, dur, from: [f.x, 1.7, f.z], to: [bp[0] + off[0], bp[1] + off[1]], base: X, rcv: play.F.indexOf(rcv), wild, arc: clamp(d * 0.05, 0.1, 5) };
  ball.state = 'thrown'; f.has = false; f.throwing = 0.35; play.holder = -1;
  for (const x of play.F) x.prevD = 99;          // how near anyone was to the ball before it was thrown says nothing about it now
  play.events.push({ t: play.t, type: 'throw', from: f.pos, base: X, wild });
  rcv.cover = X;
  play.lastThrowT = play.t;
}

function stepThrown(play) {
  const th = play.thrown, ball = play.ball, u = clamp((play.t - th.t0) / th.dur, 0, 1);
  ball.x = th.from[0] + (th.to[0] - th.from[0]) * u; ball.z = th.from[2] + (th.to[1] - th.from[2]) * u;
  ball.y = th.from[1] + (1.1 - th.from[1]) * u + 4 * th.arc * u * (1 - u);
  if (u < 1) return;
  const rcv = play.F[th.rcv], bp = baseXZ(th.base);
  if (th.wild) {
    // sails past: the ball skips away along the line of the throw and somebody has to run it down
    const dx = th.to[0] - th.from[0], dz = th.to[1] - th.from[2], d = Math.hypot(dx, dz) || 1;
    ball.state = 'air'; ball.vx = dx / d * 12; ball.vz = dz / d * 12; ball.vy = -2; ball.bounces = 1; play.thrown = null; play.errors++;
    noteMisplay(play, th.beats && th.base === 1, th.beats, true);
    play.events.push({ t: play.t, type: 'wildthrow' }); play.replan = true; play.plan = null; return;
  }
  const arrived = dist(rcv.x, rcv.z, bp[0], bp[1]) < 1.6;
  if (arrived && play.rnd() < 0.985) {
    ball.state = 'held'; ball.x = rcv.x; ball.z = rcv.z; ball.y = 1.1; play.holder = th.rcv; rcv.has = true; rcv.release = play.t + 0.35 + (1 - rcv.hands) * 0.3; play.thrown = null; play.plan = null;
    play.events.push({ t: play.t, type: 'receive', pos: rcv.pos, base: th.base });
  } else {
    ball.state = 'air'; ball.vx = 0; ball.vz = 0; ball.vy = -1; ball.bounces = 1; ball.x = bp[0]; ball.z = bp[1]; play.thrown = null;
    if (arrived) { play.errors++; noteMisplay(play, th.beats && th.base === 1, th.beats, true); }   // dropped; a throw to an empty base is nobody's error
    play.events.push({ t: play.t, type: 'missedthrow' }); play.replan = true; play.plan = null;
  }
}

function stepHolder(play) {
  const f = play.F[play.holder], { ball } = play;
  ball.x = f.x; ball.z = f.z; ball.y = 1.3; ball.vx = ball.vy = ball.vz = 0;
  // outs by contact: a force at a base the holder stands on, or a tag on a runner who is not on a base
  for (const r of play.R) {
    if (r.state === 'out' || r.state === 'scored') continue;
    // a runner caught off base by a fly is out if the ball reaches the base they left before they do
    if (r.back && r.s > r.start + 1e-6 && dist(f.x, f.z, ...baseXZ(r.start)) < 1.1) { recordOut(play, r, 'doubled', false, f); continue; }
    const [rx, rz] = pathXZ(r.s), onBase = Math.abs(r.s - Math.round(r.s)) < 1e-6;
    for (let X = 1; X <= 4; X++) {
      const bp = baseXZ(X);
      if (r.base + 1 === X && r.s < X - 1e-6 && isForced(play.R, r) && dist(f.x, f.z, bp[0], bp[1]) < 1.1) { recordOut(play, r, 'force', true, f); break; }
    }
    if (r.state !== 'out' && !onBase && dist(f.x, f.z, rx, rz) < 1.1) recordOut(play, r, 'tag', false, f);
  }
  if (play.t >= (f.release || 0) && f.throwing <= 0 && !play.over) {
    const c = chooseThrow(play, f), X = c ? c.X : returnThrow(play, f);
    if (X) throwBall(play, f, X);
  }
}

// ------------------------------------------------------------------------------------------------ the step
/** Advance by one fixed step. Returns true while the play is still live. */
export function stepPlay(play) {
  if (play.over) return false;
  const dt = STEP;
  play.t += dt;
  const { ball } = play;
  // ball
  if (ball.state === 'thrown') stepThrown(play);
  else if (play.holder >= 0) stepHolder(play);
  else {
    const was = ball.bounces, ev = stepBall(ball, play.park, dt);
    if (ev === 'bounce' && was === 0 && !play.caught) {
      play.events.push({ t: play.t, type: 'landed' });
      if (play.fair === null) play.fair = isFair(ball.x, ball.z);
    }
    if (ev === 'homer' || ev === 'groundrule') { play.end = ev === 'homer' ? 'homer' : 'groundrule'; play.endT = play.t + (ev === 'homer' ? 1.6 : 0.8); play.events.push({ t: play.t, type: ev }); }
    if (ev === 'wall') play.events.push({ t: play.t, type: 'wall' });
    if (ev === 'bounce' && play.fair === false && !isFair(ball.x, ball.z) && !play.caught && play.end === null) {
      if (!inFoulBounds(ball.x, ball.z) || ball.bounces > 0) { play.end = 'foul'; play.endT = play.t + 0.7; play.events.push({ t: play.t, type: 'foul' }); }
    }
    if (play.end === null && play.fair === false && ball.state !== 'air' && ball.bounces > 0 && !play.caught) { play.end = 'foul'; play.endT = play.t + 0.5; play.events.push({ t: play.t, type: 'foul' }); }
  }
  if (play.end === null || play.end === 'foulout') {
    if (play.replan && play.holder < 0 && play.ball.state !== 'thrown') planChase(play);
    if (play.t - play.decideT >= 0.08) { play.decideT = play.t; assignCovers(play); decideRunners(play); }
    moveFielders(play, dt);
    if (play.holder < 0 && ball.state !== 'thrown') tryField(play);
    moveRunners(play, dt);
    // a throw that reaches a fielder standing on the base is handled in stepThrown; the holder checks contact outs each step
    if (play.holder >= 0) stepHolder(play);
    if (play.plan && play.holder < 0 && ball.state !== 'thrown' && !play.replan && play.t > play.plan.ts + 0.3 && play.t - play.plan.at > 0.4) play.replan = true;
  }
  // finishing
  if (play.endT === null && play.holder >= 0) {
    const resting = play.R.every((r) => r.state === 'out' || r.state === 'scored' || (r.state === 'hold' && r.delay <= 0));
    play.quietT = resting && play.F[play.holder].throwing <= 0 ? play.quietT + dt : 0;
    if (play.quietT > 0.7) play.endT = play.t;
  }
  if (play.endT !== null && play.t >= play.endT) finish(play);
  if (play.t >= PLAY_CAP && !play.over) { play.end = play.end || 'cap'; finish(play); }
  return !play.over;
}

function finish(play) {
  play.over = true;
  play.result = scorePlay(play);
}

/** Everything the view needs to draw a frame: the ball, the fielders and the runners as plain numbers. */
export function snapshot(play) {
  return {
    t: play.t, ball: { x: play.ball.x, y: play.ball.y, z: play.ball.z, state: play.ball.state },
    F: play.F.map((f) => ({ pos: f.pos, x: f.x, z: f.z, v: f.v, h: f.heading, has: f.has, dive: f.dive > 0, throwing: f.throwing > 0, fumble: f.fumble > 0 })),
    R: play.R.map((r) => { const [x, z] = pathXZ(r.s); return { id: r.id, x, z, s: r.s, state: r.state, v: r.state === 'run' || r.state === 'back' ? r.speed * BASE_DIST : 0, isBatter: !!r.isBatter, delay: r.delay }; }),
  };
}
