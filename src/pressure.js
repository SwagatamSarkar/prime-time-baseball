// How tense the moment is and which side has the momentum, for the score bug and the captions. Pure and screen only: it reads the
// score book and never writes to it.
import { leverage, winProbability, battingSide } from './rules/index.js';

const BASE_NAME = ['first', 'second', 'third'];

/** Who is the run that matters, or '' when there is none: the tying, go-ahead or winning run. */
function keyRun(g) {
  const bat = battingSide(g), behind = g.score[bat === 'home' ? 'away' : 'home'] - g.score[bat];
  const late = g.inning >= g.innings;
  if (behind < 0 || (behind === 0 && !late)) return '';
  // runs score from third, then second, then first, then the batter
  const order = [2, 1, 0].filter((b) => g.bases[b]);
  const need = behind === 0 ? 1 : behind, name = behind > 0 ? 'Tying' : bat === 'home' ? 'Winning' : 'Go-ahead';
  if (need <= order.length) return `${name} run on ${BASE_NAME[order[need - 1]]}`;
  return need === order.length + 1 ? `${name} run at the plate` : '';
}

/** { value 0..1, level 0..3, label, note } for the moment. `note` says why, in at most two parts. */
export function pressureOf(g) {
  const value = leverage(g), level = value >= 0.72 ? 3 : value >= 0.55 ? 2 : value >= 0.4 ? 1 : 0;
  const parts = [];
  if (g.bases.every(Boolean)) parts.push('Bases loaded');
  const run = keyRun(g); if (run) parts.push(run);
  if (g.balls === 3 && g.strikes === 2) parts.push('Full count'); else if (g.outs === 2) parts.push('Two outs');
  return { value, level, label: ['Calm', 'Building', 'Tense', 'Clutch'][level], note: parts.slice(0, 2).join(' · ') };
}

/**
 * Momentum: the recent swings in the chance of winning, the older ones fading with each batter. `value` runs from -1 (all with the
 * away side) to 1 (all with the home side).
 */
export class Momentum {
  constructor(g) { this.reset(g); }
  reset(g) { this.wp = winProbability(g); this.sum = 0; }
  /** Call after each ruling; `batterDone` fades what came before. Returns the swing just made, home side positive. */
  update(g, batterDone = false) {
    const wp = winProbability(g), swing = wp - this.wp; this.wp = wp;
    if (batterDone) this.sum *= 0.7;
    this.sum += swing;
    return swing;
  }
  get value() { return Math.max(-1, Math.min(1, this.sum * 3.5)); }
}
