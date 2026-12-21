// The TV director: which camera, where, how wide, when to cut. Real broadcasts cut between fixed positions, so each shot here is a
// named position with its own lens; a cut snaps to the new shot, and inside a shot the camera only eases after the ball.
// Shots are described by a position, a look-at point and a *horizontal* field of view (the vertical one follows the screen shape).
import * as THREE from 'three';
import { MOUND_Z } from './field.js';
import { wallR, wallH } from './view.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const polar = (r, phiDeg) => { const p = phiDeg * Math.PI / 180; return [Math.sin(p) * r, -Math.cos(p) * r]; };
export const vfovFor = (hfovDeg, aspect) => 2 * Math.atan(Math.tan(hfovDeg * Math.PI / 360) / Math.max(0.3, aspect)) * 180 / Math.PI;
const ease = (u) => { const k = clamp(u, 0, 1); return k * k * (3 - 2 * k); };
const ballDist = (c) => Math.hypot(c.ball.x, c.ball.z);

/** The shots. Each gets (ctx, t, opts) and returns { pos, look, hfov, ease? } where `ease` is the follow rate (per second) for position, look and lens; none means locked. */
export const SHOTS = {
  // the centre-field camera over the pitcher's shoulder: the classic pitch shot
  tv: () => ({ pos: [7.5, 6.2, -62], look: [0, 1.05, 0.4], hfov: 10.5 }),
  // gameplay cameras (closer, easier to judge the ball)
  batter: () => ({ pos: [0.3, 2.35, 6.2], look: [0, 1.0, -9], hfov: 52 }),
  pitcher: () => ({ pos: [0.8, 3.1, MOUND_Z - 6.5], look: [0, 1.0, 0], hfov: 38 }),
  // the high-home tracking shot that follows a batted ball
  track: (c, t) => {
    const b = c.ball, d = ballDist(c), wide = clamp(d / 110, 0, 1);
    return { pos: [b.x * 0.28, 17 + 14 * wide, 30 + 10 * wide], look: [b.x * 0.85, clamp(b.y * 0.5, 0, 14), b.z * 0.9 + (t < 0.3 ? 8 : 0)], hfov: 64 + 16 * wide, ease: [2.4, 6, 1.5] };
  },
  // the wide shot over the infield for the throws and the runners
  field: (c) => ({ pos: [0, 24, 33], look: [c.ball.x * 0.3, 0, -24 + c.ball.z * 0.2], hfov: 66, ease: [1, 2, 1] }),
  // the camera in the seats behind the wall where a home run lands
  bleachers: (c) => {
    const phi = Math.atan2(c.ball.x, -c.ball.z) * 180 / Math.PI, R = wallR(c.park, phi), [x, z] = polar(R + 24, phi), h = wallH(c.park, phi);
    return { pos: [x, h + 9, z], look: [c.ball.x, Math.max(2, c.ball.y), c.ball.z], hfov: 42, ease: [0, 6, 0] };
  },
  // the crowd cheering: a low shot into one section
  crowd: (c, t, o) => {
    const phi = o.phi ?? 30, R = wallR(c.park, phi), [x, z] = polar(R - 18, phi), [lx, lz] = polar(R + 14, phi);
    return { pos: [x, 3.2 + t * 0.15, z], look: [lx, wallH(c.park, phi) + 6, lz], hfov: 30 };
  },
  // a close-up of the batter or the pitcher
  isoBatter: (c) => { const b = c.stage.batter, s = b.mirrored ? -1 : 1; return { pos: [b.x + s * 3.8, 1.75, 4.4], look: [b.x, 1.5, 0], hfov: 26 }; },
  isoPitcher: () => ({ pos: [2.6, 1.8, MOUND_Z - 4.4], look: [0, 1.55, MOUND_Z], hfov: 26 }),
  // an establishing sweep from behind the plate, out over centre field to the city beyond the stands
  orbit: (c, t) => { const a = -0.9 + t * 0.14; return { pos: [Math.sin(a) * 22, 30 + 4 * Math.cos(a), 12], look: [-Math.sin(a) * 40, 22, -150], hfov: 62 }; },
  // the opening fly-over: from outside the park, down over the stands to the plate
  flyover: (c, t) => {
    const u = ease(t / 7), x = 110 * (1 - u), y = 78 - 54 * u, z = -230 + 262 * u;
    return { pos: [x, y, z], look: [0, 6 * (1 - u) + 2, -20 + 18 * u], hfov: 70 - 20 * u };
  },
  // replay angles
  replaySide: (c) => ({ pos: [22, 2.4, 9.5], look: [-1, 1.3, -3.5], hfov: 30 }),
  replayHigh: (c) => SHOTS.track(c, 1),
  // the final scene
  final: (c, t) => { const a = t * 0.1; return { pos: [Math.sin(a) * 60, 34, 30 - 30 * Math.cos(a) * 0.4], look: [0, 3, -26], hfov: 60 }; },
};

export class Director {
  constructor() { this.name = 'tv'; this.t = 0; this.opts = {}; this.fresh = true; this.pos = new THREE.Vector3(0, 3.9, -38); this.look = new THREE.Vector3(0, 1, 0); this.hfov = 15; this.cuts = 0; }
  cut(name, opts = {}) { if (!SHOTS[name]) throw new Error('no shot ' + name); this.name = name; this.t = 0; this.opts = opts; this.fresh = true; this.cuts++; }
  /** Advance the camera. `ctx` = { ball: {x,y,z}, park, stage }. */
  update(dt, ctx) {
    this.t += dt;
    const s = SHOTS[this.name](ctx, this.t, this.opts), p = new THREE.Vector3(...s.pos), l = new THREE.Vector3(...s.look);
    if (this.fresh || !s.ease) { this.pos.copy(p); this.look.copy(l); this.hfov = s.hfov; this.fresh = false; return this; }
    const k = (r) => 1 - Math.exp(-r * dt);
    this.pos.lerp(p, k(s.ease[0])); this.look.lerp(l, k(s.ease[1])); this.hfov += (s.hfov - this.hfov) * k(s.ease[2]);
    return this;
  }
  /** Put the result on a three.js camera (shake is added by the caller). */
  apply(camera, aspect) { camera.position.copy(this.pos); camera.lookAt(this.look); camera.fov = vfovFor(this.hfov, aspect); camera.aspect = aspect; camera.updateProjectionMatrix(); }
}

/** Which shot the director should be on for the match's phase. Called once a frame; cuts only when the choice changes. */
export function chooseShot(d, m, st) {
  const gameplay = st.camera === 'gameplay', humanBats = m.humanBats, humanPitches = m.humanPitches;
  const pre = gameplay ? (humanBats && !humanPitches ? 'batter' : humanPitches && !humanBats ? 'pitcher' : 'tv') : 'tv';
  const want = (name, opts) => { if (d.name !== name) d.cut(name, opts); };
  if (st.cutscene || st.lock) return;                                  // a cutscene owns the camera
  switch (m.phase) {
    case 'ready': case 'meter': case 'windup': case 'flight': want(pre); break;
    case 'play': {
      if (st.homer) break;
      if (st.fielded && d.name === 'track') want('field'); else if (!st.fielded) want('track');
      break;
    }
    case 'result':
      if (st.homer) break;
      if (!st.hadPlay && (m.lastKind === 'strikeout' || m.lastKind === 'walk') && d.name !== 'isoBatter' && d.t < 0.01) want('isoBatter');
      else if (!st.hadPlay && m.lastKind !== 'strikeout' && m.lastKind !== 'walk') want(pre);
      break;
    default: break;
  }
}
