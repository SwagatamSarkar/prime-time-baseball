// The tutorial: hands-on steps, one skill each, judged from the match's own events. Pure (no DOM, no storage): the screen shows
// `lesson`, hands every event to `watch`, and keeps the ids of finished steps. It is a Practice session, so nothing of it reaches a
// real game: the book is wiped after every pitch, and a real game seeds the random stream afresh.
import { Practice } from './nets.js';
import { METER_T, METER_SWEET } from '../game.js';
import { ZONE } from '../field.js';
import { STEP } from '../physics.js';

const SLOW = { type: 'FB', speed: 'slow', place: 'middle' };
const timing = (m) => { const dt = m.swung?.j?.dt; return dt === undefined ? '' : Math.abs(dt) <= 0.04 ? 'Good timing, wrong spot.' : dt < 0 ? 'Early: wait a little longer.' : 'Late: press a little sooner.'; };
const wide = (x, y) => (y > ZONE.y1 ? 'high' : y < ZONE.y0 ? 'low' : x > ZONE.x1 || x < ZONE.x0 ? 'wide' : 'outside the zone');
const release = (m) => { const v = m.meterT / METER_T - METER_SWEET; return Math.abs(v) < 0.04 ? '' : v < 0 ? ' You released early.' : ' You released late.'; };
const yes = (msg) => ({ ok: true, msg }), no = (msg) => ({ ok: false, msg });

/** A pitch of yours: a strike however the batter met it, or a ball and where it went. */
const strike = (e, m) => (e.type === 'take' ? (e.strike ? yes('Strike!') : no(`Ball, ${wide(e.x, e.y)}. Aim inside the box.${release(m)}`))
  : e.type === 'whiff' ? yes('Swing and a miss. Strike!') : e.type === 'tip' || e.type === 'hit' ? yes('They got a bat on it: that counts as a strike.') : null);

/**
 * One idea each. `human` is the side you play ('away' bats, 'home' pitches), `need` how many successes, `point` the control to light
 * up, `spot` the situation set before each pitch, `wait` how long the pitcher holds the ball, `settle` for a success that no pitch follows.
 */
export const STEPS = [
  { id: 'swing', name: 'Hit it', human: 'away', need: 2, point: 'act', feed: SLOW,
    touch: 'A slow pitch down the middle. Tap SWING as the white ring closes.', keys: 'A slow pitch down the middle. Press Space as the white ring closes.',
    tip: 'The ring turns green at the moment to press.',
    judge: (e, m) => (e.type === 'hit' ? yes('You hit it!') : e.type === 'tip' ? no('A foul tip. Nearly: press a touch earlier or later.') : e.type === 'whiff' ? no(timing(m)) : e.type === 'take' ? no('Swing at this one.') : null) },
  { id: 'take', name: 'Leave a ball', human: 'away', need: 1, point: '', feed: { ...SLOW, place: 'outside' },
    touch: 'This one misses the strike zone. Do not swing.', keys: 'This one misses the strike zone. Do not swing.', tip: 'Keep your finger off SWING: watching it go by is the skill.',
    judge: (e) => (e.type === 'take' && !e.strike ? yes('Well left. That is a ball.') : e.type === 'swing' ? no('Let this one go by.') : null) },
  { id: 'aim', name: 'Aim the bat', human: 'away', need: 2, point: 'aim', assist: 'full', feed: { ...SLOW, place: 'zone' },
    touch: 'Now aim too. Drag to put the gold ring where the ball is coming, then tap SWING.', keys: 'Now aim too. Move the gold ring (mouse or WASD) to the ball, then press Space.',
    tip: 'Watch the ball early and move the ring first; swing second. A little under the ball lifts it.',
    judge: (e, m) => {
      if (e.type === 'hit' || e.type === 'tip') return yes('Contact!');
      if (e.type === 'take') return no('Swing at this one.');
      if (e.type !== 'whiff') return null;
      const up = m.swung.ry - m.swung.j.by, across = m.swung.rx - m.swung.j.bx;
      return no(Math.hypot(up, across) <= 0.07 ? timing(m) : Math.abs(up) >= Math.abs(across) ? `Aimed too ${up > 0 ? 'high' : 'low'}.` : 'Aimed wide of it.');
    } },
  { id: 'bunt', name: 'Bunt', human: 'away', need: 1, point: 'bunt', assist: 'full', feed: SLOW,
    touch: 'Tap BUNT before the pitch arrives, then drag the ring onto the ball. No swing needed.', keys: 'Press B before the pitch arrives, then keep the gold ring on the ball. No swing needed.',
    tip: 'Square early, then make small moves with the ring.',
    judge: (e) => (e.type === 'bunt' ? (e.result === 'miss' ? no('Missed it. Keep the ring on the ball.') : yes('Bunted!')) : e.type === 'swing' ? no('Do not swing: hold the bat out with BUNT.') : e.type === 'take' ? no('Square up with BUNT before the ball arrives.') : null) },
  { id: 'steal', name: 'Steal a base', human: 'away', need: 1, point: 'steal', spot: 'runner', wait: 4, feed: SLOW,
    touch: 'You have a runner on first. Tap STEAL before the pitch.', keys: 'You have a runner on first. Press G before the pitch.', tip: 'Send them while the pitcher is still waiting.',
    judge: (e) => (e.type === 'runnerGoes' ? yes('The runner is off!') : e.type === 'take' || e.type === 'hit' || e.type === 'whiff' ? no('The pitch went first. Send the runner before it.') : null) },
  { id: 'pinch', name: 'Pinch hitter', human: 'away', need: 1, point: 'pinch', spot: 'late', wait: 600, settle: 1.8, feed: SLOW,
    touch: 'Late in a game you may change the batter. Tap PINCH HIT and pick one.', keys: 'Late in a game you may change the batter. Press H and pick one.', tip: 'Any player on the list will do here. The one taken out cannot come back.',
    judge: (e) => (e.type === 'pinchHit' ? yes('A fresh bat comes up.') : null) },
  { id: 'pitch', name: 'Throw a strike', human: 'home', need: 2, point: 'act', feed: SLOW,
    touch: 'Your turn to pitch. Drag to aim in the box, tap PITCH, then RELEASE as the bar reaches the mark.', keys: 'Your turn to pitch. Aim in the box, press Space, then Space again as the bar reaches the mark.',
    tip: 'A release on the white mark goes closest to your aim. Aim at the middle while you learn.', judge: strike },
  { id: 'types', name: 'Change the pitch', human: 'home', need: 2, point: 'picker', feed: SLOW,
    touch: 'Tap a different pitch at the bottom, then throw it. Do it with two kinds.', keys: 'Pick a different pitch with keys 2 to 4, then throw it. Do it with two kinds.', tip: 'Pick the pitch first: every batter starts you back on the fastball.',
    judge: (e, m) => (e.type !== 'release' ? null : e.ptype === m.pitcher.types[0] ? no('That was the fastball. Pick another one first.') : m.thrown.has(e.ptype) ? no('You have thrown that one. Try another.') : (m.thrown.add(e.ptype), yes('A different look.'))) },
  { id: 'walk', name: 'Walk a batter', human: 'home', need: 1, point: 'walk', feed: SLOW,
    touch: 'You can put a dangerous batter on base on purpose. Tap Walk.', keys: 'You can put a dangerous batter on base on purpose. Press I.', tip: 'Use Walk, not PITCH.',
    judge: (e) => (e.type === 'result' && /walk|ibb/.test(e.kind) && e.text?.startsWith('Intentional') ? yes('Sent to first on purpose.') : e.type === 'release' ? no('That was a pitch. Use Walk.') : null) },
  { id: 'pickoff', name: 'Throw over', human: 'home', need: 1, point: 'pick', spot: 'runner', settle: 1.8, feed: SLOW,
    touch: 'A runner is on first. Tap Pick 1st to throw over and hold them close.', keys: 'A runner is on first. Press T to throw over and hold them close.', tip: 'Throw over before you start the delivery.',
    judge: (e) => (e.type === 'pickoffThrow' ? yes('Throw to first: they have to get back.') : e.type === 'release' ? no('You pitched. Throw over first.') : null) },
  { id: 'relief', name: 'Change pitcher', human: 'home', need: 1, point: 'pen', spot: 'tired', settle: 1.8, feed: SLOW,
    touch: 'Your pitcher is tiring. Tap BULLPEN and bring in a reliever.', keys: 'Your pitcher is tiring. Press N and bring in a reliever.', tip: 'Pick anyone from the list. The pitcher taken out cannot come back.',
    judge: (e) => (e.type === 'pitchingChange' ? yes('A fresh arm is in.') : null) },
];

export class Lesson extends Practice {
  /** `start` is the id of the step to begin at; `single` plays that one step only (from the lesson list). */
  constructor({ start, single = false, ...opts } = {}) {
    super({ ...opts, feed: STEPS[0].feed });
    this.single = single; this.thrown = new Set();
    this.goTo(start || STEPS[0].id, { single });
  }
  get lesson() { const s = STEPS[this.at]; return s ? { ...s, n: this.at + 1, of: STEPS.length, count: this.count, misses: this.misses } : null; }
  /** Go to a step and start it at once. */
  goTo(id, { single = this.single } = {}) {
    this.at = Math.max(0, STEPS.findIndex((s) => s.id === id)); this.single = single;
    this.begin_(); this.emit('lessonStep'); super.afterResult();
  }
  begin_() {
    const s = STEPS[this.at];
    this.count = 0; this.misses = 0; this.said = ''; this.passed = false; this.after = null; this.thrown.clear();
    this.opts.human = s.human; this.opts.assist = s.assist || 'timing'; this.feed = { ...s.feed };
  }
  /** Each pitch starts from the step's own spot: a runner on, late in the game, or a pitcher who may be changed. */
  newBatter() {
    const s = this.at === undefined ? null : STEPS[this.at];
    if (s?.spot === 'late') this.g = { ...this.g, inning: this.g.innings };
    if (s?.spot === 'runner') this.g = { ...this.g, bases: [this.lineups[this.batting][8].id, null, null] };
    if (s?.spot === 'tired') {
      const side = this.fielding;
      this.g = { ...this.g, pitching: { ...this.g.pitching, [side]: { ...this.g.pitching[side], faced: 3 } } };
      this.work[side] = { pitches: 60, runs: 0 };
    }
    super.newBatter();
    if (s?.wait) this.timer = s.wait;
  }
  /** The practice feed throws without a runner in mind, so a runner you sent breaks here. */
  aiStartPitch() {
    super.aiStartPitch();
    if (this.stealOrder) this.breakForBase(0);
  }
  /** Reads an event and counts a success or a miss. The change of step waits until the play is over. */
  watch(e) {
    const s = STEPS[this.at]; if (!s || this.passed) return;
    const r = s.judge(e, this); if (!r) return;
    if (!r.ok) { this.misses++; this.said = r.msg; return; }
    this.count++; this.misses = 0; this.said = r.msg;
    if (this.count >= s.need) { this.passed = true; if (s.settle) this.after = s.settle; this.emit('lessonPassed', { id: s.id }); }
  }
  /** Leave this step without passing it. */
  skip() { this.next(); }
  next() {
    if (this.single || this.at + 1 >= STEPS.length) { this.at = STEPS.length; this.phase = 'over'; this.emit('lessonDone'); return; }
    this.at++; this.begin_(); this.emit('lessonStep'); super.afterResult();
  }
  step() {
    if (this.phase === 'over') return;
    // a success no pitch follows (a throw over, a change of player) moves on by itself, once the ball is back
    if (this.after !== null && (this.after -= STEP) <= 0 && this.phase === 'ready') { this.after = null; this.next(); return; }
    super.step();
  }
  afterResult() {
    if (this.passed) { this.passed = false; this.after = null; this.next(); return; }
    super.afterResult();
  }
}
