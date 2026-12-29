// Swinging: how timing and aim decide what happens to the ball, and how the AI batter decides to swing. Pure.
//
// The bat meets the pitch on one plane (z = HIT_Z). `tPress + SWING_LAG` is when the bat is there; the ball is there at `pitch.tHit`.
//   timing  dt = bat time - ball time (negative = early)  -> how hard, and which way (early pulls, late goes the other way)
//   aim     the reticle against the ball at that plane     -> lift: aim under the ball to lift it, over it to chop it
import { HIT_Z, ZONE } from './field.js';
import { zoneDistance } from './pitch.js';

export const SWING_LAG = 0.15;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const gauss = (rnd) => { let u = 0; while (u < 1e-9) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd()); };

export const TIMING = { perfect: 0.022, good: 0.048, ok: 0.085 };   // seconds, before the difficulty and the batter's contact
export const AIM_RADIUS = 0.21;                                       // metres on the plate plane

/** The label a swing earns, from its quality 0..1 (what the HUD calls it). */
export const contactLabel = (q) => (q > 0.9 ? 'Perfect' : q > 0.72 ? 'Solid' : q > 0.45 ? 'Good' : 'Weak');

/**
 * Judge a swing. `batter` has contact, power and hand; `diff` has `win`. Returns
 *   { result: 'miss' | 'tip' | 'hit', dt, bx, by, tq, lq, q, ball? }  with ball = { ev, la, phi, backspin } for a hit.
 */
export function judgeSwing({ pitch, tPress, rx, ry, batter, diff, rnd, win: winIn, reach = 1 }) {
  const tHit = pitch.tHit, [bx, by] = pitch.at(tHit);
  const win = (winIn || diff.win || 1) * (0.9 + 0.2 * batter.contact);
  const dt = tPress + SWING_LAG - tHit, radius = AIM_RADIUS * reach;   // how far off the aim may be: wider on the easier levels, for a person
  const adt = Math.abs(dt), d = Math.hypot(bx - rx, by - ry);
  const tq = clamp(1 - Math.pow(adt / (TIMING.ok * 1.05 * win), 1.6), 0, 1);
  const lq = clamp(1 - Math.pow(d / radius, 1.3), 0, 1);
  const base = { dt, bx, by, tq, lq, d };
  if (adt > TIMING.ok * 1.3 * win || d > radius * 1.25) return { ...base, result: 'miss', q: 0 };
  if (adt > TIMING.ok * 1.05 * win || d > radius) return { ...base, result: 'tip', q: 0.05 };
  const q = Math.pow(tq, 0.55) * Math.pow(lq, 0.45);
  const power = 0.8 + 0.55 * batter.power;
  const ev = clamp(12 + 38 * Math.pow(q, 1.05) * power + 0.25 * (pitch.speed - 24) + (rnd() - 0.5) * 2, 8, 53);
  const la = clamp(8 + ((by - ry) / radius) * 38 + (rnd() - 0.5) * 6 + (rnd() - 0.5) * 30 * Math.pow(1 - q, 1.2), -40, 75);
  const side = batter.hand === 'L' ? -1 : 1;
  const ts = clamp(dt / (0.040 * win), -1.5, 1.5);
  const phi = side * (ts - 0.28) * 38 + clamp((bx - rx) / radius, -1, 1) * 10 + (rnd() - 0.5) * 8 * (1 - q);
  const backspin = 0.25 + 0.75 * clamp(la / 30, 0, 1);
  return { ...base, result: 'hit', q, ball: { ev, la, phi, backspin, from: [bx, by, HIT_Z] } };
}

// ---- the bunt: the bat is held out, so there is no timing to get right, only where it is against the ball
export const BUNT_RADIUS = 0.2;   // metres the bat may be from the ball and still put it in play (times `reach` for a person)

/**
 * Judge a bunt with the bat at (rx, ry). Returns { result: 'miss' | 'tip' | 'hit', bx, by, q, ball? }. A bat under the ball pops
 * it up, over it chops it into the ground; a well placed one dies on the grass, and the further off, the more likely foul.
 */
export function judgeBunt({ pitch, rx, ry, batter, rnd, reach = 1 }) {
  const [bx, by] = pitch.at(pitch.tHit), radius = BUNT_RADIUS * reach * (0.9 + 0.2 * batter.contact);
  const d = Math.hypot(bx - rx, by - ry), base = { bx, by, d, dt: 0 };
  if (d > radius * 1.45) return { ...base, result: 'miss', q: 0 };
  if (d > radius * 1.15) return { ...base, result: 'tip', q: 0.05 };
  const q = clamp(1 - Math.pow(d / (radius * 1.15), 1.5), 0, 1), side = batter.hand === 'L' ? -1 : 1;
  const under = (by - ry) / radius;
  const la = under > 0.55 ? 28 + 30 * (under - 0.55) + (rnd() - 0.5) * 14 : clamp(-22 + under * 14 + (rnd() - 0.5) * 16, -40, 8);
  const ev = clamp(9.5 + 5 * (1 - q) + 0.08 * (pitch.speed - 24) + (rnd() - 0.5) * 3, 6, 18);
  // toward third for a right-hander, first for a left-hander, or the other way when the ball is away from them
  const to = rnd() < 0.65 ? -side : side;
  const phi = to * (16 + rnd() * 24) + (rnd() - 0.5) * (40 + 80 * (1 - q));
  return { ...base, result: 'hit', q, ball: { ev, la, phi, backspin: 0.1, from: [bx, by, HIT_Z] } };
}

/** The AI batter. Decides whether to swing, and when and where. Returns { swing, tPress, rx, ry }. */
export function aiSwing(rnd, { pitch, batter, balls, strikes, diff }) {
  const [bx, by] = pitch.at(pitch.tHit);
  const zd = zoneDistance(bx, by), skill = diff.aiSkill || 1;
  let p;
  if (zd <= 1) p = strikes === 2 ? 0.96 : 0.55 + 0.1 * strikes + (balls === 3 ? -0.3 : 0) + 0.12 * (batter.contact - 0.5);
  else p = (1.08 - batter.eye) * 0.62 * clamp(1.9 - zd, 0, 1) * (strikes === 2 ? 1.5 : 1) * (pitch.T.hard > 0.9 ? 1.2 : 1) / skill;
  if (rnd() >= p) return { swing: false };
  const hard = 0.8 + pitch.T.hard * 0.5;
  // most swings are decent; some are late, early or under the ball (more against good pitches, fewer for good contact hitters)
  const bad = rnd() < clamp(0.75 * hard * (1.3 - batter.contact) / skill, 0.1, 0.8);
  const st = 0.0825 * (1.15 - 0.4 * batter.contact) / skill * (bad ? 2.9 : 0.85);
  const sl = 0.051 * (1.2 - 0.5 * batter.contact) / skill * (bad ? 2.0 : 0.9);
  const lift = 0.012 + 0.04 * batter.power + (rnd() < 0.14 + 0.28 * batter.power ? 0.06 : 0);
  return { swing: true, tPress: pitch.tHit - SWING_LAG + gauss(rnd) * st, rx: bx + gauss(rnd) * sl, ry: by - lift + gauss(rnd) * sl * 0.8 };
}

/** For the assist setting where the reticle follows the ball: where it sits (a little off, worse against breaking pitches). */
export function assistedAim(rnd, pitch, batter) {
  const [bx, by] = pitch.at(pitch.tHit), e = 0.035 + 0.05 * pitch.T.hard * (1.1 - batter.contact * 0.6);
  return { rx: bx + gauss(rnd) * e, ry: by + gauss(rnd) * e * 0.8 };
}
export { ZONE };
