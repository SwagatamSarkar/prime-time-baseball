// Batting practice: the same pitcher, batter and fielders as a game, but the book is wiped after every pitch and the person
// picks what is thrown. Pure.
import { rand } from '@prime-time/engine/core/rng.js';
import { Match, WINDUP } from '../game.js';
import { PITCH_TYPES, PITCH_ORDER } from '../pitch.js';
import { ZONE } from '../field.js';
import * as R from '../rules/index.js';

export const SPEEDS = { slow: { label: 'Slow', k: 0.75 }, medium: { label: 'Medium', k: 0.88 }, game: { label: 'Game speed', k: null } };
export const PLACES = { middle: { label: 'Down the middle', w: 0.08, h: 0.1 }, zone: { label: 'In the zone', w: 0.22, h: 0.3 }, any: { label: 'Anywhere', w: 0.42, h: 0.55 } };
const OUTSIDE = { w: 0.03, h: 0.05, x: 0.55 };   // the lesson's pitch to leave alone
export const SETUP = { type: 'FB', speed: 'slow', place: 'middle' };

export class Practice extends Match {
  constructor(opts = {}) {
    super({ ...opts, human: 'away', innings: 3 });
    this.feed = { ...SETUP, ...opts.feed };
    this.gameSpeed = this.diff;
  }
  newBatter() { super.newBatter(); this.timer = 1.6; }
  managerChoice() { return null; }
  aiWantsWalk() { return false; }
  aiWantsPickoff() { return false; }
  aiWantsSteal() { return false; }
  aiWantsBunt() { return false; }
  aiStartPitch() {
    const f = this.feed, k = SPEEDS[f.speed].k, at = f.place === 'outside' ? OUTSIDE : PLACES[f.place];
    this.diff = k ? { ...this.gameSpeed, pitchSpeed: k } : this.gameSpeed;
    const type = f.type === 'mix' ? PITCH_ORDER[(rand() * PITCH_ORDER.length) | 0] : f.type;
    const aim = [(at.x || 0) + (rand() * 2 - 1) * at.w, ZONE.cy + (rand() * 2 - 1) * at.h];
    // thrown where it is aimed: practice is for the swing, not for reading a wild one
    this.pendingPitch = { type: PITCH_TYPES[type] ? type : 'FB', aim, target: aim, release: 0 };
    this.phase = 'windup'; this.timer = WINDUP; this.emit('windup', { human: false, release: 0 });
  }
  afterResult() {
    this.g = R.newGame({ innings: this.g.innings, profile: R.profileFor(this.teams.home.level) });
    this.rule({ type: 'halfStart', lastBatterId: null });
    for (const s of R.SIDES) this.work[s] = { pitches: 0, runs: 0 };
    this.newBatter();
  }
}

/** The running tally of one session. */
export const newTally = () => ({ pitches: 0, swings: 0, contact: 0, fair: 0, homers: 0, perfect: 0, longest: 0 });
export function tally(t, e, m) {
  if (e.type === 'release') t.pitches++;
  else if (e.type === 'swing') { t.swings++; if (Math.abs(e.dt) <= 0.03) t.perfect++; }
  else if (e.type === 'tip') t.contact++;
  else if (e.type === 'hit') t.contact++;
  else if (e.type === 'result' && e.kind !== 'foul' && m.play?.over && m.play.pred && m.lastPlay && m.lastKind === e.kind && !['strike', 'ball'].includes(e.kind)) {
    t.fair++; if (e.kind === 'homer') t.homers++;
    const at = m.play.pred.landed || m.play.pred.last;
    t.longest = Math.max(t.longest, Math.round(Math.hypot(at.x, at.z) * 3.281));
    m.play = null;
  }
  return t;
}
