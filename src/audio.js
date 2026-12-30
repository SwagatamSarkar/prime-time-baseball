// The baseball sounds on top of the engine's synth: the bat, the glove, the umpire's shouts, the stadium organ and the
// voices in the crowd. Everything is synthesised: there are no audio files. Volume and mute come from the engine's SoundFX.
import { SoundFX as BaseSoundFX } from '@prime-time/engine/audio/audio.js';


// ------------------------------------------------------------ the umpire's shouts
// A shout is a buzzing voice pushed through three resonances (the shape of the mouth), with noise for the consonants.
// `v` lists the mouth shapes [seconds in, F1, F2, F3]; `p` the pitch [seconds in, Hz]; `n` the noises [seconds in, length, filter, Hz, loudness].
const A = [750, 1200, 2500], EE = [310, 2250, 3000], EH = [520, 1850, 2550], OO = [350, 800, 2300], AW = [600, 900, 2500], L = [400, 950, 2650], R = [420, 1300, 1650];
export const SHOUTS = {
  strike: { dur: 0.5, v: [[0.11, ...R], [0.18, ...A], [0.34, ...A], [0.44, ...EE]], p: [[0.11, 170], [0.2, 255], [0.48, 185]], n: [[0, 0.1, 'highpass', 4600, 0.16], [0.09, 0.025, 'bandpass', 3800, 0.3], [0.47, 0.03, 'bandpass', 1900, 0.28]], on: [0.11, 0.46] },
  ball: { dur: 0.38, v: [[0, ...OO], [0.05, ...AW], [0.24, ...AW], [0.36, ...L]], p: [[0, 160], [0.08, 205], [0.36, 150]], n: [[0, 0.025, 'lowpass', 700, 0.3]], on: [0.02, 0.37] },
  out: { dur: 0.46, v: [[0, ...A], [0.18, ...A], [0.34, ...OO]], p: [[0, 190], [0.08, 280], [0.36, 165]], n: [[0.4, 0.035, 'bandpass', 3600, 0.3]], on: [0, 0.36] },
  safe: { dur: 0.6, v: [[0.11, ...EH], [0.32, ...EH], [0.45, ...EE]], p: [[0.11, 185], [0.2, 265], [0.46, 190]], n: [[0, 0.13, 'highpass', 4800, 0.16], [0.47, 0.13, 'highpass', 2600, 0.07]], on: [0.11, 0.47] },
  foul: { dur: 0.5, v: [[0.07, ...A], [0.22, ...A], [0.34, ...OO], [0.46, ...L]], p: [[0.07, 175], [0.14, 250], [0.46, 160]], n: [[0, 0.09, 'highpass', 2200, 0.1]], on: [0.07, 0.48] },
  three: { dur: 0.5, v: [[0.06, ...R], [0.15, ...EE], [0.45, ...EE]], p: [[0.06, 190], [0.18, 285], [0.45, 175]], n: [[0, 0.08, 'highpass', 3200, 0.09]], on: [0.06, 0.47] },
};
const ORGAN_PARTIALS = [0, 1, 0.6, 0.4, 0.3, 0.05, 0.18, 0, 0.14];

/** A murmur of many people talking: hundreds of short syllables at different pitches, rendered once and looped. */
function babble(ctx, secs = 9) {
  const sr = ctx.sampleRate, len = Math.floor(sr * secs), buf = ctx.createBuffer(1, len, sr), d = buf.getChannelData(0);
  for (let n = 0; n < 900; n++) {
    const start = Math.floor(Math.random() * len), size = Math.floor(sr * (0.09 + Math.random() * 0.2)), f0 = 95 + Math.random() * 170;
    const f1 = 280 + Math.random() * 520, amp = 0.012 + Math.random() * Math.random() * 0.05;
    const h = Math.max(1, Math.round(f1 / f0)), w = 2 * Math.PI * f0 / sr;
    for (let i = 0; i < size; i++) {
      const env = Math.sin(Math.PI * i / size) ** 2;
      d[(start + i) % len] += amp * env * (Math.sin(w * i * h) + 0.5 * Math.sin(w * i * (h + 1)) + 0.35 * Math.sin(w * i));      // wraps, so the loop has no seam
    }
  }
  return buf;
}
const HIT = 1.8;                        // the ball's own sounds sit above the crowd and the organ
const vary = (k = 0.07) => 1 + (Math.random() * 2 - 1) * k;

export class SoundFX extends BaseSoundFX {
  /** The bat meeting the ball: q 0..1 is how well (a sharp ringing crack for a good one, a dull tock for a weak one). */
  crack(q = 0.7) {
    if (!this.ctx) return;
    const t = this._t(), k = Math.max(0.1, Math.min(1, q)), v = vary();
    this._noise(t, 0.012, { type: 'highpass', f: 3000, q: 0.7, gain: (0.2 + 0.5 * k) * HIT, attack: 0.001 });                 // the click of contact
    this._tone(t, 0.07 + 0.06 * k, { f: 1150 * v, f2: 1080 * v, gain: (0.1 + 0.2 * k) * HIT, attack: 0.001 });                 // the wood ringing
    this._tone(t, 0.04 + 0.04 * k, { f: 2380 * v, f2: 2300 * v, gain: (0.04 + 0.12 * k) * HIT, attack: 0.001 });
    this._tone(t, 0.08, { f: 420 * v, f2: 190, type: 'triangle', gain: (0.14 + 0.2 * k) * HIT, attack: 0.001 });
    this._noise(t + 0.008, 0.1 + 0.14 * k, { type: 'bandpass', f: 1700, f2: 700, q: 0.8, gain: (0.05 + 0.09 * k) * HIT });      // off the stands
  }
  /** A pitch landing in the catcher's mitt: a leather snap over a low thud. */
  pop(vol = 1) {
    if (!this.ctx) return;
    const t = this._t(), v = vary(0.1);
    this._noise(t, 0.014, { type: 'highpass', f: 2200, q: 0.8, gain: (0.3 * vol) * HIT, attack: 0.001 });
    this._noise(t, 0.07, { type: 'bandpass', f: 950 * v, f2: 420, q: 1.6, gain: (0.45 * vol) * HIT, attack: 0.001 });
    this._tone(t, 0.09, { f: 165 * v, f2: 70, gain: (0.3 * vol) * HIT, attack: 0.001 });
  }
  /** A ball into a fielder's glove (softer and duller than the mitt). */
  glove(vol = 0.7) {
    if (!this.ctx) return;
    const t = this._t(), v = vary(0.1);
    this._noise(t, 0.01, { type: 'highpass', f: 1600, q: 0.8, gain: (0.14 * vol) * HIT, attack: 0.001 });
    this._noise(t, 0.06, { type: 'bandpass', f: 700 * v, f2: 350, q: 1.3, gain: (0.3 * vol) * HIT, attack: 0.001 });
    this._tone(t, 0.07, { f: 130 * v, f2: 65, gain: (0.2 * vol) * HIT, attack: 0.001 });
  }
  /** The ball off the wall or the ground. */
  thump(vol = 0.6) {
    if (!this.ctx) return;
    const t = this._t();
    this._tone(t, 0.1, { f: 110, f2: 55, gain: 0.2 * vol });
    this._noise(t, 0.05, { type: 'lowpass', f: 420, q: 0.8, gain: 0.1 * vol });
  }
  /** The umpire's shout: 'strike', 'ball', 'out', 'safe', 'foul' or 'strikethree'. A newer call cuts off the one before. */
  call(kind = 'strike') {
    if (!this.ctx) return;
    this._cut?.();
    const words = kind === 'strikethree' ? ['strike', 'three'] : [kind];
    const bus = this.ctx.createGain(); bus.connect(this.master);
    this._cut = () => bus.gain.setTargetAtTime(0, this.ctx.currentTime, 0.015);
    let t = this._t(0.09);                                                // just after the ball is in the glove
    for (const w of words) { this._shout(t, SHOUTS[w], bus, w === 'ball' ? 0.65 : 1); t += SHOUTS[w].dur + 0.05; }
  }
  _shout(t0, s, bus, loud) {
    const ctx = this.ctx, voice = ctx.createOscillator(), breath = ctx.createBufferSource(), air = ctx.createGain(), env = ctx.createGain(), tune = vary(0.03);
    voice.type = 'sawtooth'; breath.buffer = this.noise; breath.loop = true; air.gain.value = 0.22;
    for (const [at, hz] of s.p) voice.frequency[at === s.p[0][0] ? 'setValueAtTime' : 'linearRampToValueAtTime'](hz * tune, t0 + at);
    const [start, end] = s.on;
    env.gain.setValueAtTime(0.0001, t0 + start); env.gain.exponentialRampToValueAtTime(loud, t0 + start + 0.025);
    env.gain.setValueAtTime(loud, t0 + Math.max(start + 0.03, end - 0.07)); env.gain.exponentialRampToValueAtTime(0.0001, t0 + end);
    breath.connect(air);
    [[1, 8, 0.5], [2, 10, 0.32], [3, 12, 0.14]].forEach(([i, q, g]) => {
      const f = ctx.createBiquadFilter(), out = ctx.createGain(); f.type = 'bandpass'; f.Q.value = q; out.gain.value = g;
      s.v.forEach((shape, n) => f.frequency[n ? 'linearRampToValueAtTime' : 'setValueAtTime'](shape[i], t0 + shape[0]));
      voice.connect(f); air.connect(f); f.connect(out); out.connect(env);
    });
    env.connect(bus);
    for (const [at, len, type, hz, gain] of s.n) {
      const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = this.noise; src.loop = true; f.type = type; f.frequency.value = hz; f.Q.value = 1.2;
      g.gain.setValueAtTime(0.0001, t0 + at); g.gain.exponentialRampToValueAtTime(gain * loud, t0 + at + Math.min(0.012, len / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + len);
      src.connect(f); f.connect(g); g.connect(bus); src.start(t0 + at, Math.random()); src.stop(t0 + at + len + 0.02);
    }
    voice.start(t0 + start); voice.stop(t0 + end + 0.05); breath.start(t0 + start, Math.random()); breath.stop(t0 + end + 0.05);
  }

  // ------------------------------------------------------------ the organ
  /** One organ note: drawbar-like partials, a slightly detuned twin and a gentle tremble. */
  _key(t0, dur, f, gain = 0.036) {
    const ctx = this.ctx;
    this._wave ||= ctx.createPeriodicWave(new Float32Array(ORGAN_PARTIALS.length), new Float32Array(ORGAN_PARTIALS));
    const g = ctx.createGain(), lfo = ctx.createOscillator(), depth = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(gain, t0 + 0.02); g.gain.setValueAtTime(gain, t0 + Math.max(0.03, dur - 0.05)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.05);
    lfo.frequency.value = 6.2; depth.gain.value = f * 0.006; lfo.connect(depth);
    for (const d of [1, 1.004]) { const o = ctx.createOscillator(); o.setPeriodicWave(this._wave); o.frequency.value = f * d; depth.connect(o.frequency); o.connect(g); o.start(t0); o.stop(t0 + dur + 0.1); }
    g.connect(this.master); lfo.start(t0); lfo.stop(t0 + dur + 0.1);
  }
  /** Notes as [beats in, beats long, Hz]. A tune that starts while another is playing is dropped, so they never pile up. */
  _play(notes, beat = 0.14) {
    if (!this.ctx) return;
    const t = this._t(0.02);
    if (t < (this._tuneEnd || 0)) return;
    for (const [at, len, f] of notes) { this._key(t + at * beat, len * beat, f); this._key(t + at * beat, len * beat, f / 2, 0.022); }
    this._tuneEnd = t + Math.max(...notes.map(([at, len]) => at + len)) * beat;
  }
  /** A home run: a rising run that lands on a held chord. */
  organ() { this._play([[0, 1, 392], [1, 1, 494], [2, 1, 587], [3, 2, 784], [5, 1, 587], [6, 6, 784], [6, 6, 988]]); }
  /** A short original tune: 'stretch', 'walkup' (a run scores), 'strikeout', 'double' (a double play) or 'hit' (extra bases). */
  organTune(kind = 'stretch') {
    const even = (list) => list.map((f, i) => [i * 1.4, 1.3, f]);
    this._play({
      stretch: even([392, 392, 523, 523, 659, 523, 440, 392, 330, 392, 440, 392]),
      walkup: even([330, 392, 494, 392, 494, 587]),
      strikeout: [[0, 1, 659], [1, 1, 523], [2, 1, 440], [3, 3, 349]],
      double: [[0, 1, 440], [1, 1, 440], [2, 1, 587], [3, 1, 440], [4, 3, 659]],
      hit: [[0, 1, 523], [1, 1, 659], [2, 3, 784]],
    }[kind] || []);
  }

  // ------------------------------------------------------------ the crowd: the engine's bed and roar, with voices in them
  _startCrowd() {
    super._startCrowd();
    const ctx = this.ctx, src = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = babble(ctx); src.loop = true; lp.type = 'lowpass'; lp.frequency.value = 1500; g.gain.value = 2.4;
    src.connect(lp); lp.connect(g); g.connect(this.crowdGain); src.start();
  }
  /** Many people on one vowel: `from` and `to` are the pitch of the middle of the crowd. */
  _voices(n, dur, { from, to, vowel = A, gain = 0.02, attack = 0.25, spread = 0.3 }) {
    const ctx = this.ctx, mouth = ctx.createBiquadFilter(), second = ctx.createBiquadFilter(), bus = ctx.createGain();
    mouth.type = second.type = 'bandpass'; mouth.frequency.value = vowel[0]; second.frequency.value = vowel[1]; mouth.Q.value = 2.5; second.Q.value = 4; bus.gain.value = 1;
    mouth.connect(bus); second.connect(bus); bus.connect(this.master);
    for (let i = 0; i < n; i++) {
      const o = ctx.createOscillator(), g = ctx.createGain(), at = this._t(Math.random() * 0.22), len = dur * (0.65 + Math.random() * 0.35), k = vary(spread);
      o.type = 'sawtooth'; o.frequency.setValueAtTime(from * k, at); o.frequency.linearRampToValueAtTime(to * k * vary(0.06), at + len * 0.7);
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(gain, at + Math.min(attack, len * 0.5)); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
      o.connect(g); g.connect(mouth); g.connect(second); o.start(at); o.stop(at + len + 0.05);
    }
  }
  cheer(level = 0.5) {
    super.cheer(level);
    const a = this.ctx ? level * this._amb() : 0;
    if (a > 0) this._voices(Math.round(8 + 14 * a), 1.2 + a * 1.8, { from: 230, to: 330, gain: 0.012 + 0.022 * a });
  }
  ooh(level = 0.5) {
    super.ooh(level);
    if (this.ctx && this._amb() > 0) this._voices(12, 0.9 + level * 0.5, { from: 200, to: 260, vowel: OO, gain: (0.012 + 0.016 * level) * this._amb() });
  }
  groan() {
    super.groan();
    if (this.ctx && this._amb() > 0) this._voices(12, 1.2, { from: 230, to: 140, vowel: AW, gain: 0.022 * this._amb() });
  }
  gasp() {
    super.gasp();
    if (this.ctx && this._amb() > 0) this._voices(9, 0.5, { from: 250, to: 370, vowel: EH, gain: 0.014 * this._amb(), attack: 0.12 });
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
