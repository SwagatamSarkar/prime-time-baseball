// The match: who pitches, who bats, what happens next. A state machine stepped at a fixed rate; the screen only reads it.
//
//   ready   -> waiting for the pitcher (a person presses a key; the AI starts by itself)
//   meter   -> a person's release meter is running
//   pickoff -> the pitcher throws to a base, and the runner gets back or is out (steal.js)
//   windup  -> the pitcher's delivery, up to the release
//   flight  -> the ball is on its way; the batter may swing (a person) or has decided already (the AI)
//   steal   -> a runner went on the pitch and the catcher is throwing (steal.js)
//   play    -> the ball is in play: fielders, throws and runners (play.js)
//   result  -> the call or the result is on the screen
//   between -> a half-inning ends
//   over    -> the game is decided
//
// Everything random goes through `rand` (engine core/rng.js), so the same seed and the same inputs give the same game.
import { rand } from '@prime-time/engine/core/rng.js';
import { STEP, launch } from './physics.js';
import { PITCH_TYPES, makePitch, isStrike, chooseAiPitch, errorRadius, scatter, zoneDistance } from './pitch.js';
import { judgeSwing, judgeBunt, aiSwing, gauss, SWING_LAG, assistedAim } from './bat.js';
import { buntChance } from './bunt.js';
import { pinchChoice, pinchFrom } from './pinch.js';
import { reliefChoice, staminaFor, tiredness, worn } from './bullpen.js';
import { startPlay, stepPlay } from './play.js';
import { parkById, BASE_DIST } from './field.js';
import { stealFrom, runTime, throwTime, stealAt, stealChance, LEAD, pickoffChance, pickoffTry, PICK, HELD } from './steal.js';
import { teamById, rosterOf, benchOf, bullpenOf, fieldersOf, DIFFICULTY, normalizeDifficulty } from './teams.js';
import * as R from './rules/index.js';

export const PINCH_WAIT = 3;    // seconds a late-inning batter waits before the computer's first pitch
export const BUNT_LAST = 0.12;   // seconds before the ball arrives that the bat can still move
export const METER_T = 1.05, METER_SWEET = 0.8, WINDUP = 0.85, RELEASE_AFTER_PRESS = 0.28;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Match {
  /**
   * opts: { away, home (team ids), innings, difficulty, human: 'away' | 'home' | 'both' | 'none', assist: 'full' | 'timing', park }
   */
  constructor(opts = {}) {
    this.opts = { innings: 3, difficulty: 'pro', human: 'home', assist: 'full', ...opts };
    this.diff = DIFFICULTY[normalizeDifficulty(this.opts.difficulty)];
    this.teams = { away: teamById(this.opts.away || 'coyotes'), home: teamById(this.opts.home || 'gulls') };
    this.rosters = { away: rosterOf(this.teams.away), home: rosterOf(this.teams.home) };
    this.park = parkById(this.opts.park || this.teams.home.park);
    // the nine and the bench as they stand in this game: a pinch hitter changes these, never the club's roster
    this.lineups = { away: [...this.rosters.away.lineup], home: [...this.rosters.home.lineup] };
    this.benches = { away: [...benchOf(this.teams.away)], home: [...benchOf(this.teams.home)] };
    // who is on the mound and who is left in the bullpen, and what the one pitching has done so far
    this.mound = { away: bullpenOf(this.teams.away).starter, home: bullpenOf(this.teams.home).starter };
    this.bullpens = { away: [...bullpenOf(this.teams.away).relievers], home: [...bullpenOf(this.teams.home).relievers] };
    this.work = { away: { pitches: 0, runs: 0 }, home: { pitches: 0, runs: 0 } };
    this.players = {};
    for (const s of R.SIDES) for (const p of [...this.lineups[s], this.mound[s], ...this.benches[s], ...this.bullpens[s]]) this.players[p.id] = p;
    this.g = R.newGame({ innings: this.opts.innings, profile: R.profileFor(this.teams.home.level) });
    this.t = 0; this.events = []; this.phase = 'ready'; this.timer = 0.9; this.pitch = null; this.play = null; this.swung = null; this.aiPlan = null;
    this.banner = null; this.pitchCount = 0; this.stats = { pitches: { away: 0, home: 0 }, strikeouts: { away: 0, home: 0 }, walks: { away: 0, home: 0 }, steals: { away: 0, home: 0 }, caught: { away: 0, home: 0 }, pickedOff: { away: 0, home: 0 }, changes: { away: 0, home: 0 }, pinchHits: { away: 0, home: 0 }, bunts: { away: 0, home: 0 }, sacrifices: { away: 0, home: 0 }, buntHits: { away: 0, home: 0 } };
    this.stealOrder = false; this.running = null; this.throwDown = null; this.held = null; this.pick = null; this.bunting = false; this.bunted = null;
    this.sel = { type: 'FB', aim: [0, 0.8] };            // what a person has chosen to throw
    this.reticle = [0, 0.8];                              // where a person is aiming the bat
    this.meterT = 0; this.release = 0.3; this.lastBatter = null; this.lastPitchInfo = null; this.history = [];
    this.begin();
  }

  // ------------------------------------------------------------------ who is who
  get batting() { return R.battingSide(this.g); }
  get fielding() { return R.fieldingSide(this.g); }
  get batter() { return this.lineups[this.batting][R.batterIndex(this.g)]; }
  get bench() { return this.benches[this.batting]; }
  /** Who is in the field for a side now. A pinch hitter takes over the position of the player they batted for. */
  fieldersFor(side) { return { ...fieldersOf(this.teams[side], this.lineups[side]), P: this.mound[side] }; }
  get pitcher() { return this.mound[this.fielding]; }
  /** Pitches the pitcher on the mound can throw before tiring, and how tired they are now (0..1). */
  get stamina() { return staminaFor(this.pitcher, this.g.innings); }
  get tired() { return tiredness(this.work[this.fielding].pitches, this.stamina); }
  /** The pitcher as they are throwing now: the same person, worn down. */
  get throwing() { return worn(this.pitcher, this.tired); }
  get humanBats() { return this.opts.human === 'both' || this.opts.human === this.batting; }
  get humanPitches() { return this.opts.human === 'both' || this.opts.human === this.fielding; }
  emit(type, data = {}) { this.events.push({ type, t: this.t, ...data }); }
  drain() { const e = this.events; this.events = []; return e; }

  /** Hands an event to the rules engine, keeps the new score book and returns its ruling. */
  rule(event) { const { state, outcome } = R.apply(this.g, event); this.g = state; return outcome; }
  begin() {
    this.rule({ type: 'halfStart', lastBatterId: null });
    this.emit('half', { text: R.halfLabel(this.g), first: true });
    this.newBatter();
  }
  newBatter() {
    const relief = (!this.humanPitches || this.autoSteals) && this.managerChoice();
    if (relief) this.bringIn(relief);
    this.sel.type = this.pitcher.types[0];
    this.swung = null; this.aiPlan = null; this.pitch = null;
    this.running = null; this.throwDown = null; this.pick = null; this.bunting = false; this.bunted = null; this.lastResult = null;
    this.phase = 'ready'; this.timer = this.humanPitches ? 0.2 : 0.9;
    const off = (!this.humanBats || this.autoSteals) && pinchChoice(this.g, this.batter, this.bench);
    if (off) this.sendUp(off);
    // late on, the computer pitcher gives a person time to look down the bench
    else if (!this.humanPitches && !this.autoSteals && this.canPinchHit()) this.timer = PINCH_WAIT;
    this.emit('batter', { batter: this.batter, side: this.batting });
  }

  // ------------------------------------------------------------------ the bullpen
  /** The reliever the computer would bring in now for the side in the field, or null. */
  managerChoice() {
    const side = this.fielding;
    return reliefChoice(this.g, { role: this.pitcher.role, ...this.work[side], stamina: this.stamina }, this.bullpens[side]);
  }
  /** May the person pitching change pitcher now? */
  canChangePitcher() {
    return this.humanPitches && !this.g.over && this.phase === 'ready' && this.bullpens[this.fielding].length > 0 && R.canChangePitcher(this.g, this.fielding);
  }
  /** A person picks a reliever by id. */
  changePitcher(id) {
    const player = this.bullpens[this.fielding].find((p) => p.id === id);
    if (!player || !this.canChangePitcher() || !this.bringIn(player)) return false;
    if (!this.humanBats) this.timer = 0.2;
    return true;
  }
  /** Puts a reliever on the mound. The one taken out cannot come back. */
  bringIn(player) {
    const side = this.fielding, out = this.mound[side];
    const o = this.rule({ type: 'changePitcher', side, inId: player.id, outId: out.id });
    if (o && o.refused) return false;
    this.mound[side] = player; this.work[side] = { pitches: 0, runs: 0 };
    this.bullpens[side] = this.bullpens[side].filter((p) => p.id !== player.id);
    this.stats.changes[side]++;
    this.sel.type = player.types[0];
    this.emit('pitchingChange', { side, pitcher: player, out });
    return true;
  }

  // ------------------------------------------------------------------ the bench
  /** May the person batting send someone up? Late in the game, before the batter's first pitch. */
  canPinchHit() {
    const g = this.g;
    return this.humanBats && !g.over && this.phase === 'ready' && g.inning >= pinchFrom(g.innings) && !g.balls && !g.strikes && this.bench.length > 0;
  }
  /** A person picks a bench player by id. */
  pinchHit(id) {
    const player = this.bench.find((p) => p.id === id);
    if (!player || !this.canPinchHit() || !this.sendUp(player)) return false;
    if (!this.humanPitches) this.timer = 0.9;
    this.emit('batter', { batter: this.batter, side: this.batting });
    return true;
  }
  /** Puts a bench player in for the batter. The one taken out cannot come back. */
  sendUp(player) {
    const side = this.batting, i = R.batterIndex(this.g), out = this.lineups[side][i];
    const o = this.rule({ type: 'pinchHit', side, inId: player.id, outId: out.id });
    if (o && o.refused) return false;
    this.lineups[side][i] = { ...player, pos: out.pos };
    this.players[player.id] = this.lineups[side][i];
    this.benches[side] = this.benches[side].filter((p) => p.id !== player.id);
    this.stats.pinchHits[side]++;
    this.emit('pinchHit', { side, batter: this.batter, out });
    return true;
  }

  // ------------------------------------------------------------------ the runners
  /** May the person batting send (or hold) a runner now? */
  canOrderSteal() {
    if (!this.humanBats || this.g.over || !stealFrom(this.g)) return false;
    return ['ready', 'meter'].includes(this.phase) || (this.phase === 'result' && !this.endKind && !this.throwDown);
  }
  /** Turns the steal on or off for the coming pitch. It is too late once the delivery has begun. */
  orderSteal() {
    if (!this.canOrderSteal()) return false;
    this.stealOrder = !this.stealOrder;
    return true;
  }
  /** The runner breaks. `early` is how much shorter this delivery is than the computer's, so both give the same race. */
  breakForBase(early) {
    const from = stealFrom(this.g);
    if (!from) { this.stealOrder = false; return; }
    const id = this.g.bases[from - 1], speed = (this.players[id] || { speed: 0.5 }).speed;
    this.running = { id, from, t: 0, total: runTime(speed, from, Math.max(0.2, 0.43 + gauss(rand) * 0.08) + HELD * this.g.throwsOver) - early };
    this.emit('runnerGoes', { from });
  }
  /** The computer decides for its own side, once a pitch. */
  aiWantsSteal() {
    const from = stealFrom(this.g);
    if (!from) return false;
    const speed = (this.players[this.g.bases[from - 1]] || { speed: 0.5 }).speed;
    const p = stealChance(this.g, speed, this.g.score[this.batting] - this.g.score[this.fielding]);
    return p > 0 && rand() < p;
  }

  // ------------------------------------------------------------------ throwing over
  /** May the pitcher throw to the runner's base now? */
  canPickoff() { return this.phase === 'ready' && !this.g.over && !!stealFrom(this.g) && this.g.throwsOver < R.MAX_THROWS_OVER; }
  /** A person throws over. */
  pickoff() {
    if (!this.humanPitches || !this.canPickoff()) return false;
    this.throwOver(); return true;
  }
  /** The computer decides for its own side, before a pitch. */
  aiWantsPickoff() {
    if (!this.canPickoff()) return false;
    return rand() < pickoffTry(this.g, this.runnerSpeed(stealFrom(this.g)));
  }
  runnerSpeed(from) { return (this.players[this.g.bases[from - 1]] || { speed: 0.5 }).speed; }
  /** The throw is on its way. A runner is leaning if they are going on this pitch: ordered by a person, or the computer's intention. */
  throwOver() {
    const from = stealFrom(this.g), speed = this.runnerSpeed(from);
    const leaning = this.stealOrder || ((!this.humanBats || this.autoSteals) && rand() < stealChance(this.g, speed, this.g.score[this.batting] - this.g.score[this.fielding]));
    this.pick = { from, id: this.g.bases[from - 1], t: 0, out: rand() < pickoffChance(speed, leaning) };
    this.phase = 'pickoff'; this.emit('pickoffThrow', { from });
  }
  settlePickoff() {
    const { from, out } = this.pick, side = this.batting;
    const o = this.rule({ type: 'pickoff', from, out });
    if (!out) {
      this.phase = 'ready'; this.timer = this.humanPitches ? 0.2 : 0.9;
      this.emit('pickoffSafe', { from });
      return;
    }
    this.stealOrder = false; this.stats.pickedOff[side]++;
    this.result(o.end ? 'Picked off' : `Picked off · ${R.countText(this.g)}`, o.kind, { ...o, runner: true }, null);
  }

  /** The computer decides for its own side, once a pitch. */
  aiWantsBunt() {
    const p = buntChance(this.g, this.batter, this.g.score[this.batting] - this.g.score[this.fielding]);
    return p > 0 && rand() < p;
  }

  // ------------------------------------------------------------------ the pitcher
  /** A person starts the delivery (Space): the meter begins. */
  pitchStart() {
    if (this.phase !== 'ready' || !this.humanPitches) return false;
    this.phase = 'meter'; this.meterT = 0; this.emit('windup', { human: true }); return true;
  }
  /** A person releases at the current meter value. */
  pitchRelease() {
    if (this.phase !== 'meter') return false;
    const err = Math.abs(this.meterT / METER_T - METER_SWEET);
    this.release = this.meterT / METER_T > 1 ? 1 : clamp((err - 0.025) / 0.3, 0, 1);
    this.lastRelease = { value: this.meterT / METER_T, quality: 1 - this.release };
    this.launchPitch(this.sel.type, this.sel.aim, this.release, RELEASE_AFTER_PRESS);
    return true;
  }
  aiStartPitch() {
    const p = this.throwing, bats = this.batter.hand;
    const c = chooseAiPitch(rand, { pitcher: p, balls: this.g.balls, strikes: this.g.strikes, bats });
    const rel = clamp(Math.abs(gauss(rand)) * 0.22 * (1.25 - p.control * 0.6) / this.diff.aiControl, 0, 1);
    this.launchPitch(c.type, c.aim, rel, WINDUP);
  }
  launchPitch(type, aim, release, delay) {
    const p = this.throwing;
    const rad = errorRadius(p.control, release, this.humanPitches ? 1 : this.diff.aiControl);
    const target = scatter(rand, aim, rad);
    this.pendingPitch = { type, aim, target, release };
    this.phase = 'windup'; this.timer = delay; this.emit('windup', { human: this.humanPitches, release });
    if (!this.humanBats || this.autoSteals) this.stealOrder = this.aiWantsSteal();
    if (this.stealOrder) this.breakForBase(Math.max(0, WINDUP - delay));
    if (!this.humanBats || this.autoSteals) this.bunting = this.aiWantsBunt();
  }
  releaseNow() {
    const { type, target, release } = this.pendingPitch, p = this.throwing;
    this.pitch = makePitch({ type, pitcher: p, aim: target, difficulty: this.diff });
    this.pitch.aim = this.pendingPitch.aim; this.pitch.release = release;
    this.tFlight = 0; this.swung = null; this.aiPlan = null; this.phase = 'flight'; this.pitchCount++; this.stats.pitches[this.fielding]++; this.work[this.fielding].pitches++;
    this.lastPitchInfo = { type, mph: this.pitch.mph, name: PITCH_TYPES[type].name };
    this.emit('release', { ptype: type, mph: this.pitch.mph, pitch: this.pitch });
    if (this.bunting && (!this.humanBats || this.autoSteals)) {
      const [x, y] = this.pitch.at(this.pitch.tHit), good = zoneDistance(x, y) <= 1.25;
      this.aiPlan = { swing: false, bunt: good, rx: x + gauss(rand) * 0.075, ry: y + gauss(rand) * 0.085 };
      if (!good) this.bunting = false;   // pulls the bat back
    } else if (!this.humanBats || this.opts.assist === 'auto') {
      const plan = aiSwing(rand, { pitch: this.pitch, batter: this.batter, balls: this.g.balls, strikes: this.g.strikes, diff: this.diff });
      this.aiPlan = plan.swing ? { ...plan, tPress: Math.max(0.1, plan.tPress) } : { swing: false };
    }
  }

  // ------------------------------------------------------------------ the batter
  /** A person swings. `aim` is [x, y] on the plate plane (ignored when the assist follows the ball). */
  swing(aim) {
    if (this.phase !== 'flight' || this.swung || this.bunting || !this.humanBats || this.tFlight < 0.04) return false;
    let rx, ry;
    if (this.opts.assist === 'timing') ({ rx, ry } = assistedAim(rand, this.pitch, this.batter));
    else [rx, ry] = aim || this.reticle;
    this.doSwing(rx, ry);
    return true;
  }
  doSwing(rx, ry) {
    const person = this.humanBats && !this.aiPlan;
    const j = judgeSwing({ pitch: this.pitch, tPress: this.tFlight, rx, ry, batter: this.batter, diff: this.diff, rnd: rand, win: person ? this.diff.win : 1.1, reach: person ? this.diff.reach : 1 });
    this.swung = { tPress: this.tFlight, rx, ry, j, tc: this.tFlight + SWING_LAG };
    this.emit('swing', { early: j.dt < -0.03, late: j.dt > 0.03, dt: j.dt, human: this.humanBats });
  }

  // ------------------------------------------------------------------ the bunt
  /** May the person batting square to bunt, or pull the bat back? Not once the ball is nearly there. */
  canBunt() {
    if (!this.humanBats || this.g.over || this.swung || this.bunted) return false;
    if (this.phase === 'flight') return this.tFlight < this.pitch.tHit - BUNT_LAST;
    return ['ready', 'meter', 'windup'].includes(this.phase);
  }
  /** Squares, or pulls back. */
  toggleBunt() {
    if (!this.canBunt()) return false;
    this.bunting = !this.bunting;
    this.emit('square', { on: this.bunting });
    return true;
  }
  /** The ball reaches a squared bat. */
  buntAt(rx, ry) {
    const person = this.humanBats && !this.aiPlan;
    const j = judgeBunt({ pitch: this.pitch, rx, ry, batter: this.batter, rnd: rand, reach: person ? this.diff.reach : 1 });
    this.bunted = j; this.stats.bunts[this.batting]++;
    this.lastLoc = [j.bx, j.by];
    this.emit('bunt', { result: j.result, human: person });
    if (j.result === 'miss') { this.pitchEnded(this.strike(j.by), 'Missed the bunt', 'strike'); return; }
    if (j.result === 'tip') { this.pitchEnded(this.rule({ type: 'pitch', kind: 'buntFoul' }), 'Foul bunt', 'strike'); return; }
    this.putInPlay(j, this.pitch.tHit, true);
  }

  // ------------------------------------------------------------------ one step
  step() {
    const dt = STEP; this.t += dt;
    if (this.running && (this.phase === 'windup' || this.phase === 'flight' || this.phase === 'steal')) this.running.t += dt;
    switch (this.phase) {
      case 'ready': this.timer -= dt; if (this.timer <= 0 && !this.humanPitches) { if (this.aiWantsWalk()) this.walkOnPurpose(); else if (this.aiWantsPickoff()) this.throwOver(); else this.aiStartPitch(); } break;
      case 'pickoff': this.pick.t += dt; if (this.pick.t >= PICK.call) this.settlePickoff(); break;
      case 'meter': this.meterT += dt; if (this.meterT / METER_T > 1.04) this.pitchRelease(); break;
      case 'windup': this.timer -= dt; if (this.timer <= 0) this.releaseNow(); break;
      case 'flight': this.stepFlight(dt); break;
      case 'play': this.stepPlayPhase(); break;
      case 'steal': this.throwDown.t += dt; if (this.throwDown.t >= this.throwDown.dur) this.settleSteal(); break;
      case 'result': case 'between': this.timer -= dt; if (this.timer <= 0) this.afterResult(); break;
      default: break;
    }
  }

  stepFlight(dt) {
    this.tFlight += dt;
    if (this.aiPlan && this.aiPlan.swing && !this.swung && this.tFlight >= this.aiPlan.tPress) this.doSwing(this.aiPlan.rx, this.aiPlan.ry);
    if (this.swung && this.tFlight >= this.swung.tc) { this.resolveContact(); return; }
    if (this.bunting && this.tFlight >= this.pitch.tHit) {
      // a computer batter lets a bad pitch go by
      if (this.aiPlan && this.aiPlan.bunt) this.buntAt(this.aiPlan.rx, this.aiPlan.ry);
      else if (!this.aiPlan) this.buntAt(...this.reticle);
      if (this.phase !== 'flight') return;
    }
    if (!this.swung && this.tFlight >= this.pitch.flight + 0.06) this.takePitch();
  }

  /** A strike, called or swung at. On strike three the catcher may not hold it, more often with a pitch in the dirt. */
  strike(y) {
    const batter = this.batter;
    let dropped = false, safe = false;
    if (this.g.strikes === 2 && R.canRunOnDroppedThird(this.g)) {
      const catcher = this.fieldersFor(this.fielding).C;
      dropped = rand() < (y < 0.3 ? 0.35 : 0.012 + 0.05 * (1 - catcher.hands));
      safe = dropped && rand() < 0.2 + 0.4 * batter.speed;
    }
    return this.rule({ type: 'pitch', kind: 'strike', dropped, safe, runnerId: batter.id });
  }

  /** Send the batter to first without pitching. */
  intentionalWalk() {
    if (this.phase !== 'ready' || !this.humanPitches) return false;
    this.walkOnPurpose(); return true;
  }
  walkOnPurpose() { this.swung = null; this.stealOrder = false; this.pitchEnded(this.rule({ type: 'intentionalWalk', runnerId: this.batter.id }), 'Intentional walk', 'walk'); }
  /** The computer walks a big hitter late in a close game with first base open and a runner in scoring position. */
  aiWantsWalk() {
    const g = this.g, lead = g.score[this.fielding] - g.score[this.batting];
    return g.inning >= g.innings && g.outs === 2 && g.balls === 0 && g.strikes === 0 && !g.bases[0] && !!(g.bases[1] || g.bases[2]) && lead >= 0 && lead <= 1 && this.batter.power > 0.68;
  }

  takePitch() {
    const [x, y] = this.pitch.at(this.pitch.flight);
    this.lastLoc = [x, y];
    const bx = this.batter.hand === 'L' ? 0.55 : -0.55;
    if (Math.abs(x - bx) < 0.13 && y > 0.4 && y < 1.5 && rand() < 0.5) { this.pitchEnded(this.rule({ type: 'hbp', runnerId: this.batter.id }), 'Hit by pitch', 'hbp'); return; }
    const strike = isStrike(x, y);
    this.emit('take', { strike, x, y });
    this.pitchEnded(strike ? this.strike(y) : this.rule({ type: 'pitch', kind: 'ball', runnerId: this.batter.id }), strike ? 'Called strike' : 'Ball', strike ? 'strike' : 'ball');
  }

  resolveContact() {
    const s = this.swung, j = s.j;
    this.lastLoc = [j.bx, j.by];
    if (j.result === 'miss') { this.emit('whiff', { dt: j.dt }); this.pitchEnded(this.strike(j.by), 'Swing and miss', 'strike'); return; }
    if (j.result === 'tip') { this.emit('tip', {}); this.pitchEnded(this.rule({ type: 'pitch', kind: 'tip' }), 'Foul tip', 'strike'); return; }
    this.putInPlay(j, s.tc, false);
  }

  /** The ball is hit, `tc` seconds into its flight: the play begins. A runner on a bunt breaks a little sooner. */
  putInPlay(j, tc, bunt) {
    // launch from where the ball is when the bat arrives
    const p = this.pitch.at(tc), from = [clamp(p[0], -0.7, 0.7), clamp(p[1], 0.25, 1.5), clamp(p[2], -1.1, -0.15)];
    const b = j.ball, ball = launch(b.ev, b.la, b.phi, b.backspin, from);
    const fielders = this.fieldersFor(this.fielding);
    // a runner who went on the pitch starts the play part of the way there
    const run = this.running, gone = (id) => (run && run.id === id ? stealAt(run) / BASE_DIST : 0);
    const runners = this.g.bases.map((id, i) => id && { id, base: i + 1, speed: (this.players[id] || { speed: 0.5 }).speed, lead: gone(id) || (bunt && b.la < 8 && i < 2 ? LEAD[i + 1] / BASE_DIST : 0) }).filter(Boolean);
    this.running = null; this.stealOrder = false;
    this.play = startPlay({ ball, park: this.park, fielders, runners, batter: { id: this.batter.id, speed: this.batter.speed }, outsBefore: this.g.outs, rnd: rand, diff: this.diff, bunt });
    this.play.la = b.la; this.play.ev = b.ev; this.play.q = j.q;
    this.phase = 'play'; this.lastPlay = { ev: b.ev, la: b.la, phi: b.phi, q: j.q };
    this.emit('hit', { ev: b.ev, la: b.la, phi: b.phi, q: j.q, dt: j.dt, bunt });
  }

  stepPlayPhase() {
    const play = this.play;
    stepPlay(play);
    for (const e of play.events) this.events.push({ ...e, type: 'play:' + e.type, t: this.t });
    play.events.length = 0;
    if (play.over) this.finishPlay();
  }

  finishPlay() {
    const res = this.play.result, side = this.batting;
    this.lastResult = res;
    if (res.kind === 'foul') {
      const bunt = this.play.bunt;   // a foul bunt with two strikes is strike three
      this.lastLoc = this.lastLoc || [0, 0.8]; this.pitchEnded(this.rule({ type: 'pitch', kind: bunt ? 'buntFoul' : 'foul' }), bunt ? 'Foul bunt' : 'Foul ball', 'foul'); return;
    }
    const batterId = this.batter.id;
    const r = this.rule({ type: 'play', result: res }), g = this.g;
    this.g.last = { text: r.label };
    if (res.label === 'Sacrifice bunt') this.stats.sacrifices[side]++;
    else if (res.label === 'Bunt single') this.stats.buntHits[side]++;
    const text = r.label + (r.runs ? ` · ${r.runs} run${r.runs > 1 ? 's' : ''}` : '');
    this.history.push({ inning: g.inning, half: g.half, batter: batterId, text: r.label, runs: r.runs });
    this.result(text, r.playKind, r, res);
    if (r.runs) this.scored(r.runs, side);
  }

  scored(runs, side) { const g = this.g; this.work[R.other(side)].runs += runs; this.emit('runs', { runs, side, score: { ...g.score }, tied: g.score.home === g.score.away }); }

  /** The pitch ended without a ball in play (or the at-bat ended on it). `r` is rules' answer: null, or { kind, label, end, ... }. */
  pitchEnded(r, text, kind) {
    // a third out has already turned the game over to the other side
    const g = this.g, turned = r && (r.end === 'half' || r.end === 'inning');
    const fielding = turned ? this.batting : this.fielding, batting = R.other(fielding);
    if (r && (r.kind === 'strikeout' || r.kind === 'droppedThird')) this.stats.strikeouts[fielding]++;
    if (r && (r.kind === 'walk' || r.kind === 'ibb')) this.stats.walks[fielding]++;
    const run = this.running; this.stealOrder = false;
    const onBase = run && !(r && (r.end || ['walk', 'hbp', 'ibb', 'droppedThird'].includes(r.kind))) && g.bases[run.from - 1] === run.id && R.canSteal(g, run.from);
    if (onBase) { this.throwToBase({ r }); return; }
    this.running = null;
    if (r) this.result(r.label === 'Strikeout' ? (this.swung ? 'Strikeout swinging' : 'Strikeout looking') : r.label, r.kind, r, null);
    else this.result(`${text} · ${R.countText(g)}`, kind, null, null);
    if (r && r.runs) this.scored(r.runs, batting);
  }

  /** A pitch with a runner going: the catcher throws down, and the call waits for the tag. */
  throwToBase(held) {
    const { from } = this.running, catcher = this.fieldersFor(this.fielding).C;
    this.held = held; this.phase = 'steal';
    this.throwDown = { from, t: 0, dur: throwTime(from, catcher.arm ?? 0.5, this.lastLoc ? this.lastLoc[1] : 0.8) };
    this.emit('throwDown', { from });
  }
  settleSteal() {
    const run = this.running, side = this.batting, { r } = this.held;
    const safe = run.t - run.total + gauss(rand) * 0.12 >= 0;
    const o = this.rule({ type: 'steal', from: run.from, safe });
    this.stats[safe ? 'steals' : 'caught'][side]++;
    this.held = null;
    const what = safe ? 'Stolen base' : 'Caught stealing';   // short enough for one line on a phone
    const text = r ? `Strikeout, ${what.toLowerCase()}` : o.end ? what : `${what} · ${R.countText(this.g)}`;
    // the batter's turn goes on unless the pitch itself ended it
    this.result(text, r ? r.kind : o.kind, { ...o, runner: !r }, null);
  }

  /** The plain-English reason for a ruling, and whether a newcomer is likely to be surprised by it. */
  explain(r) {
    if (!r) return null;
    const odd = r.note || (['dropped-third-strike', 'infield-fly', 'foul-tip'].includes(r.rule) ? r : null);
    const why = odd ? odd.why : r.why;
    return why ? { why, surprising: !!odd } : null;
  }

  result(text, kind, r, res) {
    this.banner = { text, kind, end: r && r.end ? r.end : null, atBat: !!(r && !r.runner && (r.kind || r.end)) };
    this.lastKind = kind;
    this.phase = 'result';
    const pa = !!(r && !r.runner && (r.outs || r.hit || r.kind === 'walk' || r.kind === 'ibb' || r.kind === 'droppedThird' || r.kind === 'hbp' || r.kind === 'strikeout' || r.kind === 'error' || r.kind === 'fc' || r.kind === 'dp' || r.end));
    this.timer = r && r.end ? 2.0 : pa ? 1.9 : 1.0;
    if (res && res.runs) this.timer += 0.6;
    this.endKind = r ? r.end : null;
    this.lastWhy = this.explain(r);                 // for the screen only; not part of the match record
    this.emit('result', { text, kind, end: this.endKind, pa });
  }

  afterResult() {
    let g = this.g;
    if (g.over) { this.phase = 'over'; this.emit('over', { winner: g.winner }); return; }
    if (this.endKind === 'half' || this.endKind === 'inning') {
      this.phase = 'between'; this.timer = 0; this.endKind = null;
      const lastId = this.lastBatterBeforeHalf();
      this.rule({ type: 'halfStart', lastBatterId: lastId }); g = this.g;
      this.emit('half', { text: R.halfLabel(g), ghost: g.ghost });
      this.newBatter();
      return;
    }
    this.newBatter();
  }
  lastBatterBeforeHalf() {
    const side = this.batting, lu = this.lineups[side];
    return lu[(this.g.order[side] + 8) % 9].id;
  }

  get done() { return this.phase === 'over'; }
}

/** What a computer player does for the person's side (tests and demos): throws and swings like the AI. */
export function autoInput(m) {
  m.autoSteals = true;
  if (m.phase === 'ready' && m.humanPitches && m.aiWantsPickoff()) m.pickoff();
  else if (m.phase === 'ready' && m.humanPitches) {
    const c = chooseAiPitch(rand, { pitcher: m.pitcher, balls: m.g.balls, strikes: m.g.strikes, bats: m.batter.hand });
    m.sel.type = c.type; m.sel.aim = c.aim; m.pitchStart();
  } else if (m.phase === 'meter' && m.meterT / METER_T >= METER_SWEET - 0.02 + (rand() - 0.5) * 0.06) m.pitchRelease();
  else if (m.phase === 'flight' && m.humanBats && !m.swung && !m.bunting) {
    if (!m.botPlan || m.botPlan.pitch !== m.pitch) {
      const plan = aiSwing(rand, { pitch: m.pitch, batter: m.batter, balls: m.g.balls, strikes: m.g.strikes, diff: m.diff });
      m.botPlan = { pitch: m.pitch, ...plan, tPress: Math.max(0.1, plan.tPress || 0) };
    }
    const p = m.botPlan;
    if (p.swing && m.tFlight >= p.tPress) m.doSwing(p.rx, p.ry);
  }
}

/** Play a whole match with computers on both sides (human: 'none' ignores inputs; 'both' uses autoInput). Returns the match. */
export function simulate(opts, { maxSteps = 4_000_000 } = {}) {
  const m = new Match(opts);
  let n = 0;
  while (!m.done && n++ < maxSteps) { if (opts.human && opts.human !== 'none') autoInput(m); m.step(); m.events.length = 0; }
  m.steps = n;
  return m;
}
