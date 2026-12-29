// What the screen tells the person while they play: the controls for this moment, when to press to swing, and how the last swing
// went. Pure (no DOM): it reads the match and never writes to it, so it cannot change a result.
import { SWING_LAG, TIMING } from './bat.js';

/** The line of controls for this moment, or '' when there is nothing to do. `touch` picks phone or keyboard wording. */
export function controlsHint(m, { touch = false, ring = true } = {}) {
  const meter = m.phase === 'meter', before = m.phase === 'ready' || m.phase === 'windup' || m.phase === 'flight';
  if (m.humanPitches && meter) return touch ? 'Tap RELEASE when the bar reaches the white mark' : 'Space when the bar reaches the white mark';
  if (m.humanPitches && m.phase === 'ready') return touch ? 'Pick a pitch · drag to aim · tap PITCH' : 'Keys 1–4: pitch · mouse or WASD: aim · Space: start · I: walk him' + (m.canPickoff?.() ? ' · T: throw over' : '') + (m.canChangePitcher?.() ? ' · N: bullpen' : '');
  if (m.humanBats && before && !m.swung) {
    if (m.bunting) return touch ? 'Bunting: drag the ring onto the ball · Pull back to let it go' : 'Bunting: keep the gold ring on the ball · B: pull back';
    const go = !touch && m.canOrderSteal?.() ? ' · G: steal' : '';
    const press = ring ? 'when the white ring closes' : 'just BEFORE the ball arrives';
    if (m.opts.assist === 'timing') return touch ? `Tap SWING ${press}` : `Space ${press}${go}`;
    return touch ? `Drag: put the gold ring on the ball · tap SWING ${press}` : `Mouse or WASD: gold ring on the ball · Space or click ${press}${go} · B: bunt`;
  }
  return '';
}

/** Seconds into the pitch's flight at which a press puts the bat there with the ball. */
export const pressTime = (pitch) => pitch.tHit - SWING_LAG;

/** The closing ring: `scale` of the aim ring (3 at release, 1 at the moment to press), and whether a press now is a good one. null when done. */
export function swingCue(tFlight, pitch, win = 1) {
  const at = pressTime(pitch), left = at - tFlight, slack = TIMING.good * win;
  if (left < -slack) return null;
  return { scale: 1 + 2 * Math.max(0, Math.min(1, left / at)), now: Math.abs(left) <= slack };
}

/** How the swing went, in words: the timing, then where the aim was against the ball. `hand` is the batter's. */
export function swingFeedback(swung, hand = 'R', { aimed = true } = {}) {
  const j = swung.j, ms = Math.round(Math.abs(j.dt) * 100) / 100;
  const when = Math.abs(j.dt) <= TIMING.perfect ? 'Timing: perfect' : j.dt < 0 ? `Early by ${ms.toFixed(2)} s` : `Late by ${ms.toFixed(2)} s`;
  if (!aimed) return when;
  const up = swung.ry - j.by, inside = (j.bx - swung.rx) * (hand === 'L' ? -1 : 1);
  let where = 'aim: on the ball';
  if (Math.hypot(up, inside) > 0.07) where = Math.abs(up) >= Math.abs(inside) ? `aim: too ${up > 0 ? 'HIGH' : 'LOW'}` : `aim: too far ${inside > 0 ? 'INSIDE' : 'OUTSIDE'}`;
  return `${when} · ${where}`;
}
