// The baseball sounds on top of the engine's synth: the bat, the glove, the umpire's call and the stadium organ sting.
// Volume, mute, cheers, groans and the crowd bed come from the engine's SoundFX.
import { SoundFX as BaseSoundFX } from '@prime-time/engine/audio/audio.js';

export class SoundFX extends BaseSoundFX {
  /** The bat meeting the ball: q 0..1 is how well (a sharp crack for a good one, a dull tock for a weak one). */
  crack(q = 0.7) {
    if (!this.ctx) return;
    const t = this._t(), k = Math.max(0.1, Math.min(1, q));
    this._noise(t, 0.05, { type: 'bandpass', f: 2600 + 1800 * k, f2: 1500, q: 1.6, gain: 0.25 + 0.4 * k });
    this._tone(t, 0.09, { f: 420 + 380 * k, f2: 180, type: 'triangle', gain: 0.16 + 0.28 * k });
    this._noise(t + 0.01, 0.16, { type: 'lowpass', f: 900, q: 0.7, gain: 0.08 + 0.1 * k });
  }
  /** A pitch landing in the catcher's mitt. */
  pop(vol = 1) {
    if (!this.ctx) return;
    const t = this._t();
    this._noise(t, 0.045, { type: 'bandpass', f: 1500, f2: 700, q: 1.1, gain: 0.3 * vol });
    this._tone(t, 0.07, { f: 190, f2: 90, gain: 0.2 * vol });
  }
  /** A ball into a fielder's glove (softer, a little lower). */
  glove(vol = 0.7) {
    if (!this.ctx) return;
    const t = this._t();
    this._noise(t, 0.05, { type: 'bandpass', f: 1100, f2: 600, q: 1, gain: 0.2 * vol });
    this._tone(t, 0.06, { f: 150, f2: 80, gain: 0.14 * vol });
  }
  /** The ball off the wall or the ground. */
  thump(vol = 0.6) {
    if (!this.ctx) return;
    const t = this._t();
    this._tone(t, 0.1, { f: 110, f2: 55, gain: 0.2 * vol });
    this._noise(t, 0.05, { type: 'lowpass', f: 420, q: 0.8, gain: 0.1 * vol });
  }
  /** Strike, ball or out: the umpire's short shout. */
  call(strike = true) {
    if (!this.ctx) return;
    const t = this._t();
    this._tone(t, 0.16, { f: strike ? 330 : 250, f2: strike ? 260 : 230, type: 'sawtooth', gain: 0.05 });
    if (strike) this._tone(t + 0.14, 0.12, { f: 300, f2: 230, type: 'sawtooth', gain: 0.045 });
  }
  /** A home run: a rising organ riff over the cheer. */
  organ() {
    if (!this.ctx) return;
    const t = this._t(), notes = [392, 494, 587, 784];
    notes.forEach((f, i) => this._tone(t + 0.12 * i, 0.3, { f, f2: f, type: 'square', gain: 0.045, attack: 0.02 }));
    this._tone(t + 0.5, 0.7, { f: 784, f2: 784, type: 'square', gain: 0.05, attack: 0.03 });
  }

  /** The sound of rain on the stands: a looping hiss, louder for a heavier shower. Call again with 0 to stop it. */
  rain(amount = 0) {
    if (!this.ctx) { this._rainWant = amount; return; }
    const ctx = this.ctx;
    if (!this._rain) {
      const src = ctx.createBufferSource(); src.buffer = this.noise; src.loop = true;
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1400;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7500;
      const g = ctx.createGain(); g.gain.value = 0; src.connect(hp); hp.connect(lp); lp.connect(g); g.connect(this.master); src.start();
      this._rain = g;
    }
    this._rain.gain.setTargetAtTime(0.11 * amount, ctx.currentTime, 0.4);
  }
  /** The ballpark PA chime before an announcement: three soft notes. */
  chime() {
    if (!this.ctx) return;
    const t = this._t();
    [523, 659, 784].forEach((f, i) => this._tone(t + 0.16 * i, 0.5, { f, f2: f, type: 'sine', gain: 0.07, attack: 0.01 }));
  }
  /** The broadcast sting that opens and closes a segment (a short rising whoosh with a bell). */
  sting(kind = 'open') {
    if (!this.ctx) return;
    const t = this._t();
    this._noise(t, 0.5, { type: 'bandpass', f: 300, f2: 3600, q: 1.1, gain: 0.13, attack: 0.25 });
    [392, 523, 659, 784].forEach((f, i) => this._tone(t + 0.3 + 0.07 * i, 0.9, { f, f2: f, type: 'triangle', gain: kind === 'open' ? 0.08 : 0.06, attack: 0.01 }));
    this._tone(t + 0.3, 0.9, { f: 98, f2: 98, type: 'sine', gain: 0.12 });
  }
  /** A short original organ tune for the stretch and the walk-up (not any known song). */
  organTune(kind = 'stretch') {
    if (!this.ctx) return;
    const t = this._t(), tune = kind === 'stretch' ? [392, 392, 523, 523, 659, 523, 440, 392, 330, 392, 440, 392] : [330, 392, 494, 392, 494, 587];
    tune.forEach((f, i) => { this._tone(t + 0.2 * i, 0.22, { f, f2: f, type: 'square', gain: 0.045, attack: 0.015 }); this._tone(t + 0.2 * i, 0.22, { f: f / 2, f2: f / 2, type: 'triangle', gain: 0.05, attack: 0.015 }); });
  }
  /** The home-run horn and the crowd that follows it. */
  horn() {
    if (!this.ctx) return;
    const t = this._t();
    this._tone(t, 1.1, { f: 180, f2: 175, type: 'sawtooth', gain: 0.06, attack: 0.04 });
    this._tone(t, 1.1, { f: 227, f2: 222, type: 'sawtooth', gain: 0.05, attack: 0.04 });
  }
  /** A single loud clap of thunder for a stormy night. */
  thunder() {
    if (!this.ctx) return;
    const t = this._t();
    this._noise(t, 1.8, { type: 'lowpass', f: 420, f2: 90, q: 0.7, gain: 0.35, attack: 0.05 });
  }
}
