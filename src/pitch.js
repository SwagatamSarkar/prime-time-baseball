// Pitches: the four types, the path of a pitch, the strike zone and the AI pitcher's choices. Pure.
import { G, } from './physics.js';
import { ZONE, PLATE_Z, HIT_Z, MOUND_Z } from './field.js';

// speed in m/s is the arcade speed (flight takes about 0.6 s so a person can react); `mph` is only the number shown.
// brk is the extra movement at the plate for a right-handed pitcher: x toward his glove side (+x seen from behind the plate), y up.
export const PITCH_TYPES = {
  FB: { id: 'FB', name: 'Fastball',  speed: 28.0, mph: 94, brk: [0.00, 0.06],  hard: 0.55, color: '#ffdd55' },
  SL: { id: 'SL', name: 'Slider',    speed: 24.8, mph: 85, brk: [0.30, -0.12],  hard: 0.85, color: '#7bd1ff' },
  CB: { id: 'CB', name: 'Curveball', speed: 21.8, mph: 76, brk: [0.12, -0.58],  hard: 1.00, color: '#ff8fd0' },
  CH: { id: 'CH', name: 'Changeup',  speed: 22.8, mph: 80, brk: [-0.14, -0.22], hard: 0.80, color: '#9cf59c' },
};
export const PITCH_ORDER = ['FB', 'SL', 'CB', 'CH'];
export const RELEASE_Z = MOUND_Z + 1.85;

/**
 * Build a pitch: where it is released, where it crosses the front of the plate, how fast. `aim` is [x, y] at the plate.
 * Returns an object with pos(t) -> [x, y, z] valid for any t >= 0 (after the plate it flies on to the catcher).
 */
export function makePitch({ type, pitcher, aim, difficulty = { pitchSpeed: 1 } }) {
  const T = PITCH_TYPES[type] || PITCH_TYPES.FB;
  const vel = pitcher ? pitcher.velocity : 0.6, mov = pitcher ? pitcher.movement : 0.6, hand = pitcher && pitcher.hand === 'L' ? -1 : 1;
  const speed = T.speed * (0.94 + 0.12 * vel) * (difficulty.pitchSpeed || 1);
  const x0 = -0.42 * hand, y0 = 1.85, z0 = RELEASE_Z;
  const bx = T.brk[0] * hand * (0.75 + 0.5 * mov), by = T.brk[1] * (0.75 + 0.5 * mov);
  const tx = aim[0], ty = aim[1], dz = PLATE_Z - z0, dist = Math.hypot(tx - x0, ty - y0, dz);
  const flight = dist / speed;
  const sag = 0.5 * G * flight * flight;
  const at = (t) => {
    const u = t / flight;
    if (u <= 1) return [x0 + (tx - x0) * u + bx * (u * u * u - u), y0 + (ty - y0) * u + sag * (u - u * u) + by * (u * u * u - u), z0 + dz * u];
    const e = 1e-3, [px, py, pz] = at(flight - e), [qx, qy, qz] = at(flight), k = (t - flight) / e;
    const d = t - flight;
    return [qx + (qx - px) * k, Math.max(0.05, qy + (qy - py) * k - 0.5 * G * d * d), qz + (qz - pz) * k];
  };
  // time the ball is at plane z
  const tAtZ = (z) => flight * (z - z0) / dz;
  return { type, T, speed, flight, release: [x0, y0, z0], target: [tx, ty], at, tAtZ, tHit: tAtZ(HIT_Z), mph: Math.round(T.mph * (0.94 + 0.12 * vel) * (difficulty.pitchSpeed || 1)), hand };
}

export const isStrike = (x, y) => x >= ZONE.x0 && x <= ZONE.x1 && y >= ZONE.y0 && y <= ZONE.y1;
/** 0 in the middle of the zone, 1 at the edge, more than 1 outside. */
export const zoneDistance = (x, y) => Math.max(Math.abs(x) / ZONE.x1, Math.abs(y - ZONE.cy) / ((ZONE.y1 - ZONE.y0) / 2));

/** Where a pitcher aims, as named spots (what the AI chooses from). */
export const SPOTS = {
  middle: [0, 0.8], up: [0, 1.05], down: [0, 0.55], in: [-0.2, 0.8], away: [0.2, 0.8],
  upIn: [-0.2, 1.05], upAway: [0.2, 1.05], lowIn: [-0.2, 0.55], lowAway: [0.2, 0.55],
  waste: [0.45, 0.35], chase: [0.35, 0.40], high: [0, 1.4], dirt: [0, 0.2],
};

/** AI: choose what to throw. Returns { type, aim:[x,y] } before accuracy error. `rnd` is the match's random source. */
export function chooseAiPitch(rnd, { pitcher, balls, strikes, bats = 'R', ptsLeft = 0 }) {
  const types = pitcher.types;
  const behind = balls >= 2 && strikes < 2 || balls === 3, ahead = strikes === 2 && balls < 3 || (strikes > balls && strikes >= 1 && balls <= 1);
  const w = { FB: behind ? 3 : 1.6, SL: ahead ? 2 : 1, CB: ahead ? 2 : 0.7, CH: ahead ? 1.4 : 0.9 };
  let tot = 0; for (const t of types) tot += w[t];
  let r = rnd() * tot, type = types[0];
  for (const t of types) { r -= w[t]; if (r <= 0) { type = t; break; } }
  let spot;
  const k = rnd();
  const flip = bats === 'L' ? -1 : 1; // inside is toward the batter: -x for a right-handed batter
  const edges = [[-0.24, 1.05], [0.24, 1.05], [-0.24, 0.55], [0.24, 0.55], [-0.25, 0.8], [0.25, 0.8], [0, 0.5], [0, 1.1]];
  const edge = () => edges[Math.floor(rnd() * edges.length)];
  const near = () => { const o = [[0.32, 0.8], [-0.32, 0.8], [0, 1.2], [0, 0.4], [0.3, 1.15], [-0.3, 0.45], [0.3, 0.42], [-0.3, 1.15]]; return o[Math.floor(rnd() * o.length)]; };
  if (behind) spot = k < 0.43 ? SPOTS.middle : k < 0.9 ? edge() : near();
  else if (ahead) spot = k < 0.3 ? SPOTS.chase : k < 0.45 ? SPOTS.dirt : k < 0.75 ? near() : edge();
  else spot = k < 0.12 ? SPOTS.middle : k < 0.58 ? edge() : near();
  return { type, aim: [spot[0] * flip, spot[1]] };
}

/** Accuracy error as a radius in metres: a better pitcher and a better release (0 = perfect, 1 = bad) throw closer to the aim. */
export function errorRadius(control, release = 0.3, difficultyControl = 1) {
  return (0.07 + (1 - control) * 0.22) * (0.5 + release * 1.5) / difficultyControl;
}
/** Offset the aim by a random error. Uses the supplied random source (the match's). */
export function scatter(rnd, aim, radius) {
  const a = rnd() * Math.PI * 2, r = radius * Math.sqrt(rnd());
  return [aim[0] + Math.cos(a) * r, Math.max(0.12, aim[1] + Math.sin(a) * r * 0.9)];
}
