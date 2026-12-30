// The guided first at-bat: hit a slow one, leave a bad one, then throw a strike. Pure.
import { Practice } from './nets.js';

export const STEPS = [
  { id: 'swing', title: '1 of 3 · Hit it', text: 'A slow pitch is coming down the middle. Swing as it reaches the plate.', feed: { type: 'FB', speed: 'slow', place: 'middle' }, human: 'away' },
  { id: 'take', title: '2 of 3 · Leave it', text: 'This one misses the strike zone. Do not swing: it counts as a ball.', feed: { type: 'FB', speed: 'slow', place: 'outside' }, human: 'away' },
  { id: 'pitch', title: '3 of 3 · Throw a strike', text: 'Your turn to pitch. Aim inside the box, press PITCH, then release when the bar reaches the mark.', feed: { type: 'FB', speed: 'slow', place: 'middle' }, human: 'home' },
];
export class Lesson extends Practice {
  constructor(opts = {}) { super({ ...opts, assist: 'timing', feed: STEPS[0].feed }); this.at = 0; this.said = ''; this.passed = false; }
  get lesson() { return STEPS[this.at] || null; }
  /** Reads an event and notes whether the step was passed. The change of step waits for the next pitch. */
  watch(e) {
    const s = this.lesson; if (!s) return;
    if (s.id === 'swing' && e.type === 'hit') { this.passed = true; this.said = 'You hit it!'; }
    else if (s.id === 'swing' && (e.type === 'whiff' || e.type === 'take')) this.said = e.type === 'take' ? 'Swing at this one.' : 'Missed. Swing a little as the ball arrives.';
    else if (s.id === 'take' && e.type === 'take' && !e.strike) { this.passed = true; this.said = 'Well left. That is a ball.'; }
    else if (s.id === 'take' && e.type === 'swing') this.said = 'Let this one go by.';
    else if (s.id === 'pitch' && e.type === 'result') {
      if (e.kind === 'ball' || e.kind === 'walk' || e.kind === 'hbp') this.said = 'That missed. Aim inside the box and try again.';
      else { this.passed = true; this.said = 'Strike! You are ready.'; }
    }
  }
  afterResult() {
    if (this.passed) { this.passed = false; this.at++; if (!this.lesson) { this.phase = 'over'; this.emit('lessonDone'); return; } }
    this.opts.human = this.lesson.human; this.feed = { ...this.lesson.feed };
    super.afterResult();
  }
}
