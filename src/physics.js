// Ball flight for a batted or thrown ball: drag, backspin lift, bounces, rolling and the outfield wall. Pure and deterministic.
import { fenceAt, phiOf } from './field.js';

export const STEP = 1 / 120;
export const G = 9.81;
export const R_BALL = 0.0366;
const KD = 0.0066;       // drag: a = -KD * |v| * v
const KL = 0.0019;       // backspin lift: a_up = KL * backspin * |v|^2 (scaled by how level the ball is moving)
const E_GRASS = 0.46;    // bounce: vertical speed kept
const H_GRASS = 0.82;    // bounce: horizontal speed kept
const ROLL_A = 3.4, ROLL_V = 0.1; // rolling decel: a = ROLL_A + ROLL_V * speed

export function newBall(x = 0, y = 1, z = 0, vx = 0, vy = 0, vz = 0, bs = 0) {
  return { x, y, z, vx, vy, vz, bs, state: 'air', bounces: 0, wallHits: 0, firstGround: null, t: 0, maxY: y };
}
export const cloneBall = (b) => ({ ...b, firstGround: b.firstGround ? { ...b.firstGround } : null });
export const speedOf = (b) => Math.hypot(b.vx, b.vy, b.vz);

/**
 * One step. Returns an event string or null: 'bounce', 'wall' (hit the fence below the top), 'homer' (over the fence in the air),
 * 'groundrule' (bounced, then went over), 'stop' (came to rest).
 */
export function stepBall(b, park, dt = STEP) {
  if (b.state === 'stop' || b.state === 'homer' || b.state === 'dead') return null;
  b.t += dt;
  let ev = null;
  if (b.state === 'air') {
    const sp = Math.hypot(b.vx, b.vy, b.vz), hs = Math.hypot(b.vx, b.vz) || 1;
    b.vx -= KD * sp * b.vx * dt;
    b.vz -= KD * sp * b.vz * dt;
    b.vy -= (G + KD * sp * b.vy) * dt;
    b.vy += KL * b.bs * sp * sp * (hs / (sp || 1)) * dt;
    b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    if (b.y > b.maxY) b.maxY = b.y;
    if (b.y <= R_BALL && b.vy < 0) {
      b.y = R_BALL;
      if (!b.firstGround) b.firstGround = { x: b.x, z: b.z, t: b.t };
      b.bounces++; ev = 'bounce';
      b.vy = -b.vy * E_GRASS; b.vx *= H_GRASS; b.vz *= H_GRASS; b.bs *= 0.3;
      if (b.vy < 1.1) { b.vy = 0; b.state = 'roll'; }
    }
  } else if (b.state === 'roll') {
    const sp = Math.hypot(b.vx, b.vz), na = sp - (ROLL_A + ROLL_V * sp) * dt;
    if (na <= 0.12) { b.vx = b.vz = 0; b.state = 'stop'; ev = 'stop'; }
    else { const k = na / sp; b.vx *= k; b.vz *= k; b.x += b.vx * dt; b.z += b.vz * dt; b.y = R_BALL; }
  }
  if (park && !b.over && b.z < 0 && b.state !== 'stop') {
    const r = Math.hypot(b.x, b.z), phi = phiOf(b.x, b.z);
    if (Math.abs(phi) <= 45) {
      const f = fenceAt(park, phi);
      if (r >= f.d) {
        if (b.y > f.h + R_BALL) { b.over = true; return b.bounces > 0 ? 'groundrule' : 'homer'; }
        const nx = b.x / r, nz = b.z / r, vr = b.vx * nx + b.vz * nz;
        if (vr > 0) {
          const tx = b.vx - vr * nx, tz = b.vz - vr * nz;
          b.vx = tx * 0.85 - 0.38 * vr * nx; b.vz = tz * 0.85 - 0.38 * vr * nz; b.vy *= 0.8;
          b.x = nx * (f.d - 0.1); b.z = nz * (f.d - 0.1); b.wallHits++; ev = 'wall';
          if (b.state === 'roll') b.state = 'air';
        }
      }
    }
  }
  return ev;
}

/** Fly a copy of the ball forward and record where it goes: samples every `every` ticks until it stops, is dead, or `maxT`. */
export function predict(ball, park, { maxT = 12, every = 6 } = {}) {
  const b = cloneBall(ball), pts = [{ t: 0, x: b.x, y: b.y, z: b.z, s: b.state, sp: speedOf(b) }];
  let n = 0, end = null, landed = null;
  while (b.t - ball.t < maxT) {
    const ev = stepBall(b, park);
    if (ev === 'bounce' && !landed) landed = { x: b.x, z: b.z, t: b.t - ball.t };
    if (ev === 'homer' || ev === 'groundrule') { end = ev; pts.push({ t: b.t - ball.t, x: b.x, y: b.y, z: b.z, s: b.state, ev }); break; }
    n++;
    if (n % every === 0 || ev) pts.push({ t: b.t - ball.t, x: b.x, y: b.y, z: b.z, s: b.state, ev, sp: speedOf(b) });
    if (b.state === 'stop' || b.state === 'homer' || b.state === 'dead') break;
  }
  return { pts, end, landed, last: pts[pts.length - 1] };
}

/** Launch a batted ball. `phi` degrees (0 = centre field), `la` degrees above level, `ev` exit speed in m/s. */
export function launch(ev, la, phi, backspin, from = [0, 0.9, -0.35]) {
  const a = la * Math.PI / 180, p = phi * Math.PI / 180, h = Math.cos(a) * ev;
  return newBall(from[0], from[1], from[2], Math.sin(p) * h, Math.sin(a) * ev, -Math.cos(p) * h, backspin);
}
