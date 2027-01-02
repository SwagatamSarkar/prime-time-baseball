// The TV director: which camera, where, how wide, when to cut. Real broadcasts cut between fixed positions, so each shot here is a
// named position with its own lens; a cut snaps to the new shot, and inside a shot the camera only eases after the ball.
// Shots are described by a position, a look-at point and a *horizontal* field of view (the vertical one follows the screen shape).
import * as THREE from 'three';
import { MOUND_Z, BASES } from './field.js';
import { wallR, wallH, cameraFor } from './view.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const polar = (r, phiDeg) => { const p = phiDeg * Math.PI / 180; return [Math.sin(p) * r, -Math.cos(p) * r]; };
export const vfovFor = (hfovDeg, aspect) => 2 * Math.atan(Math.tan(hfovDeg * Math.PI / 360) / Math.max(0.3, aspect)) * 180 / Math.PI;
const ease = (u) => { const k = clamp(u, 0, 1); return k * k * (3 - 2 * k); };
const ballDist = (c) => Math.hypot(c.ball.x, c.ball.z);

const frontSide = (c) => (c.stage.batter.mirrored ? -1 : 1);
/** Seconds of play the pitch camera stays on after contact, so the swing and follow-through are seen. */
export const CONTACT_HOLD = 0.35;
/** How far up and down the picture, from the middle (1 is the edge), a high ball and home plate may be after a hit. The top is
 * lower than the edge because the score bar and the buttons are there. */
const BALL_TOP = 0.64, PLATE_FOOT = 0.9, WIDEST = 92;
const NEARLY_FIRST = 0.75;   // of the way down the line: where the camera goes to first on a bunt nobody has thrown
/** Seconds after the pitch is caught on a steal that the camera stays wide: the catcher's arm has come through by then. */
export const THROW_SEEN = 0.75;
/** A phone held upright: most shots are narrowed a little there; batting is a little wider than pitching's zoom. */
const tall = (c) => !!c && c.aspect < 1;

/** The shot to wait for a pitch on: the camera setting, and whether you are the one pitching or batting. */
export function preShot(m, st) {
  const pitching = m.humanPitches && !m.humanBats, batting = m.humanBats && !m.humanPitches;
  if (st.camera === 'gameplay') return batting ? 'batter' : pitching ? 'pitcher' : 'home';
  if (st.camera === 'tv') return pitching ? 'mound' : batting ? 'plate' : 'tv';
  return 'home';
}

/** The shots. Each gets (ctx, t, opts) and returns { pos, look, hfov, ease? } where `ease` is the follow rate (per second) for position, look and lens; none means locked. */
export const SHOTS = {
  // a bunt: close on the ball and whoever is getting it, from the plate side. The throw then cuts to the base (`bag`).
  bunt: (c) => ({ pos: [c.ball.x * 0.5, 7, c.ball.z + 13], look: [c.ball.x * 0.8, 0.8, c.ball.z - 2], hfov: tall(c) ? 30 : 42, ease: [3, 4, 2] }),
  // close on a base, for a steal or a throw over: from inside the diamond, so the bag, the runner and the tag fill the picture.
  // `o.base` is 1, 2 or 3. It aims a little over their heads, so the call across the middle of the screen does not cover them.
  // `o.back` is a throw over: at second base the runner then comes from the third base side, and leads further.
  // `o.run` is a throw on a bunt: wider, to show the runner still coming.
  bag: (c, t, o) => {
    const base = o.base || 2, [x, z] = BASES[base];
    if (o.run) {
      // from across the diamond, side on to the base line, so the runner coming in and the fielder are both seen
      const [px, pz] = BASES[base - 1], along = 0.09, mx = x + (px - x) * along, mz = z + (pz - z) * along;
      const nx = -(z - pz), nz = x - px, k = (nx * -mx + nz * (-19 - mz) > 0 ? 1 : -1) * 17 / Math.hypot(nx, nz);
      return { pos: [mx + nx * k, 6.5, mz + nz * k], look: [mx, 1.2, mz], hfov: tall(c) ? 27 : 34 };
    }
    if (base === 2) return { pos: [4, 6.5, z + 14.8], look: [o.back ? -2 : 0.6, 1.2, z + 0.8], hfov: tall(c) ? (o.back ? 38 : 24) : o.back ? 38 : 34 };
    const side = Math.sign(x);
    return { pos: [side * 6, 5.5, -9], look: [x - side * 1.2, 1.5, z], hfov: tall(c) ? 24 : 34 };
  },
  // a new pitcher coming in: close on him as he jogs to the mound, from the plate side
  newArm: (c) => {
    const p = c.stage.fielders?.P.root.position || { x: 0, z: MOUND_Z };
    return { pos: [p.x * 0.4 + 1.6, 2.5, MOUND_Z + 9], look: [p.x, 1.15, p.z], hfov: tall(c) ? 16 : 32 };
  },
  // the broadcast camera, high behind the plate: the batter and catcher in front, the pitcher, and the park and its city beyond
  // (a wide screen keeps the same height of picture whatever its width; a tall one looks down more, to lift the plate above the buttons)
  // (pitching on an upright phone it is a longer lens from a little lower, so the strike zone is big enough to aim in)
  // (high enough that the catcher's head stays under the strike zone)
  home: (c) => (tall(c) && c.pitching ? { pos: [0, 5.9, 14], look: [0, -5.9, -22], hfov: 17 }
    : { pos: [0, 6.8, 14], look: [0, tall(c) ? -7.3 : -2.6, -22], hfov: tall(c) ? 28 : clamp(2 * Math.atan(Math.tan(19 * Math.PI / 180) * (c.aspect || 16 / 9)) * 180 / Math.PI, 50, 76) }),
  // the centre-field TV camera over the pitcher's shoulder (the 'tv' setting): watching, batting (wider) and pitching (raised,
  // to show the mound, the batter and more ground; a tall screen already shows plenty up and down, so it widens less)
  tv: (c) => ({ pos: [7.5, 6.2, -62], look: [0, 1.05, 0.4], hfov: tall(c) ? 9 : 10.5 }),
  plate: (c) => ({ pos: [7.5, 6.2, -62], look: [0, 1.05, -2], hfov: tall(c) ? 11 : 15 }),
  mound: (c) => ({ pos: [4, 14, -52], look: [0, 0, tall(c) ? -4.8 : -6.5], hfov: tall(c) ? 7 : 28 }),
  // gameplay cameras (closer, easier to judge the ball)
  batter: () => ({ pos: [0.3, 2.35, 6.2], look: [0, 1.0, -9], hfov: 52 }),
  pitcher: (c) => (tall(c) ? { pos: [0.8, 4, MOUND_Z - 9.6], look: [0, 0.8, 0], hfov: 13 }
    : { pos: [0.8, 3.1, MOUND_Z - 6.5], look: [0, 1.0, 0], hfov: 38 }),
  // the high-home shot for a whole play. It frames the diamond, the ball over the ground and, while the ball is up, where it will
  // come down (`c.land`), so it is set early and then hardly moves. An upright screen is looked at from higher up, to use its height.
  // A high ball gets room too, from the start when its highest point (`c.apex`) is known: the camera tilts up, and widens only
  // if home plate would otherwise leave the foot of the picture.
  track: (c) => {
    const b = c.ball, up = tall(c), aspect = c.aspect || 16 / 9, pos = up ? [b.x * 0.08, 52, 30] : [b.x * 0.08, 30, 38];
    const pts = [...BASES.map(([x, z]) => [x, 0, z]), [b.x, 0, b.z], [b.x, clamp(b.y, 0, 12), b.z]];
    if (c.land) pts.push([c.land.x, 0, c.land.z]);
    let y0 = Infinity, y1 = -Infinity, p0 = Infinity, p1 = -Infinity;
    for (const [x, y, z] of pts) {
      const dx = x - pos[0], dz = z - pos[2], yaw = Math.atan2(dx, -dz), pitch = Math.atan2(y - pos[1], Math.hypot(dx, dz));
      y0 = Math.min(y0, yaw); y1 = Math.max(y1, yaw); p0 = Math.min(p0, pitch); p1 = Math.max(p1, pitch);
    }
    const yaw = (y0 + y1) / 2;
    let pitch = Math.min(-0.15, (p0 + p1) / 2);
    const far = pos[1] / -Math.sin(pitch);
    // leave a margin for the graphics round the edges
    const tan = Math.max(Math.tan((y1 - y0) / 2) / 0.84, Math.tan((p1 - p0) / 2) * aspect / (up ? 0.6 : 0.7));
    let hfov = clamp(2 * Math.atan(tan) * 180 / Math.PI, 36, WIDEST);
    // the angle above level of a point, measured the way the picture does it: against how far ahead of the camera it is
    const elev = (x, y, z) => Math.atan2(y - pos[1], (x - pos[0]) * Math.sin(yaw) - (z - pos[2]) * Math.cos(yaw));
    const half = (share) => Math.atan(Math.tan(hfov * Math.PI / 360) / aspect * share);
    const high = c.apex && c.apex.y > b.y ? c.apex : b, top = elev(high.x, high.y, high.z);
    if (top - pitch > half(BALL_TOP)) {
      const span = top - elev(0, 0, 0);
      while (hfov < WIDEST && half(BALL_TOP) + half(PLATE_FOOT) < span) hfov = Math.min(WIDEST, hfov + 0.5);
      pitch = top - half(BALL_TOP);
    }
    const flat = far * Math.cos(pitch);
    return { pos, look: [pos[0] + Math.sin(yaw) * flat, pos[1] + far * Math.sin(pitch), pos[2] - Math.cos(yaw) * flat], hfov, ease: [2, 2.2, 1.6] };
  },
  // the wide shot over the infield for the throws and the runners
  // (narrowed on a tall screen, where it leans further toward the ball to keep it in the picture)
  field: (c) => ({ pos: [0, 24, 33], look: [c.ball.x * (tall(c) ? 0.75 : 0.3), 0, -19 + c.ball.z * (tall(c) ? 0.4 : 0.2)], hfov: tall(c) ? 48 : 56, ease: [1, 2, 1] }),
  // the camera in the seats behind the wall where a home run lands
  bleachers: (c) => {
    const phi = Math.atan2(c.ball.x, -c.ball.z) * 180 / Math.PI, R = wallR(c.park, phi), h = wallH(c.park, phi), far = Math.hypot(c.ball.x, c.ball.z);
    // a park with stands or a board close behind the wall (`fromField`) is watched from the field side instead, high and to
    // one side: nothing can stand in the way, and the ball drops into the seats with the city behind
    if (cameraFor(c.park).fromField) {
      const [x, z] = polar(R - 24, phi + (phi > 0 ? -15 : 15)), k = Math.min(1, (R + 12) / Math.max(1, far));
      return { pos: [x, h + 9, z], look: [c.ball.x * k, Math.max(3, c.ball.y), c.ball.z * k], hfov: 44, ease: [0, 6, 0] };
    }
    // behind an open outfield there is only paving past the lawn, so the camera stops following there
    const [x, z] = polar(R + 24, phi), k = cameraFor(c.park).cheer ? Math.min(1, (R + 6) / Math.max(1, far)) : 1;
    return { pos: [x, h + 9, z], look: [c.ball.x * k, Math.max(2, c.ball.y), c.ball.z * k], hfov: 42, ease: [0, 6, 0] };
  },
  // the crowd cheering: a low shot into one section
  crowd: (c, t, o) => {
    const want = o.phi ?? 30, cheer = cameraFor(c.park).cheer, phi = cheer ? cheer[want < 0 ? 0 : 1] : want, R = wallR(c.park, phi), [x, z] = polar(R - 18, phi), [lx, lz] = polar(R + 14, phi);
    return { pos: [x, 3.2 + t * 0.15, z], look: [lx, wallH(c.park, phi) + 6, lz], hfov: 30 };
  },
  // a strikeout or a walk: the batter and catcher from the front side, at a middle distance
  // (from the side, so the catcher is beside him, and aimed a little high so the call sits above his head)
  midBatter: (c) => ({ pos: [frontSide(c) * 10, 2.6, 2.8], look: [0, 1.6, 0.4], hfov: tall(c) ? 36 : 40 }),
  // the pitcher warming up in the break, from the infield: the graphic has the left of a wide screen and the foot of a tall one
  warmup: (c, t) => {
    const wide = c.aspect > 1, pos = [7 - t * 0.12, 2.3, MOUND_Z + 8.5], len = Math.hypot(pos[0], 8.5), aside = wide ? 2.6 : 0;
    return { pos, look: [-8.5 / len * aside, wide ? 1.1 : -0.3, MOUND_Z + pos[0] / len * aside], hfov: tall(c) ? 30 : 40 };
  },
  // an establishing sweep from behind the plate, out over centre field to the city beyond the stands
  orbit: (c, t) => { const a = -0.9 + t * 0.14; return { pos: [Math.sin(a) * 22, 30 + 4 * Math.cos(a), 12], look: [-Math.sin(a) * 40, c.aspect > 1 ? cameraFor(c.park).skyY ?? 22 : 22, -150], hfov: 62 }; },
  // the opening fly-over: look out at the city first, sweep over the field toward it, then drop back into the play camera.
  // It never looks back at the plate from far out, so the park's skyline is in the picture all the way.
  flyover: (c, t, o) => {
    const u = clamp(t / (o.dur || 7), 0, 1), end = SHOTS.home(c), sky = cameraFor(c.park).skyY ?? 22;
    const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), a = ease(u / 0.45), b = ease((u - 0.45) / 0.5);
    const pos = mix(mix([-46, 26, -34], [30, 40, -6], a), end.pos, b), look = mix(mix([-60, sky, -190], [30, 10, -130], a), end.look, b);
    return { pos, look, hfov: (66 - 6 * a) * (1 - b) + end.hfov * b };
  },
  // replay angles
  // inside the dugouts' inner ends (they start 14 m out), on the side the batter faces
  replaySide: (c) => ({ pos: [frontSide(c) * 12.5, 2.3, 3.5], look: [0, 1.2, -2.5], hfov: tall(c) ? 37 : 40 }),
  replayHigh: (c) => SHOTS.track(c, 1),
  // the final scene
  final: (c, t) => { const a = t * 0.1; return { pos: [Math.sin(a) * 60, 34, 30 - 30 * Math.cos(a) * 0.4], look: [0, 3, -26], hfov: 60 }; },
};

export class Director {
  constructor() { this.name = 'home'; this.t = 0; this.opts = {}; this.fresh = true; this.pos = new THREE.Vector3(0, 3.9, -38); this.look = new THREE.Vector3(0, 1, 0); this.hfov = 15; this.cuts = 0; }
  cut(name, opts = {}) { if (!SHOTS[name]) throw new Error('no shot ' + name); this.name = name; this.t = 0; this.opts = opts; this.fresh = true; this.cuts++; }
  /** Advance the camera. `ctx` = { ball: {x,y,z}, park, stage, aspect (width / height of the screen), pitching (the person pitches and does not bat) }. */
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
  const pre = preShot(m, st);
  const want = (name, opts) => { if (d.name !== name) d.cut(name, opts); };
  if (st.cutscene || st.lock) return;                                  // a cutscene owns the camera
  switch (m.phase) {
    case 'ready': case 'meter': case 'windup': case 'flight': want(pre); break;
    // the catcher throws to a base: the high shot, which holds the whole diamond
    // the high shot sees the catcher let go, then it is close on the base for the slide and the tag
    case 'steal': if (m.throwDown.t < THROW_SEEN) want('track'); else want('bag', { base: m.throwDown.from + 1 }); break;
    case 'pickoff': want('bag', { base: m.pick.from, back: true }); break;
    case 'play': {
      if (st.homer || (m.play && m.play.t < CONTACT_HOLD && !st.fielded)) break;
      if (!m.play || !m.play.bunt) { want('track'); break; }
      // close on the bunt until it is thrown to a base (or, with no throw, until the batter is nearly at first); then stay there
      const to = m.play.thrown && m.play.thrown.base < 4 ? m.play.thrown.base : null, batter = m.play.R?.[0];
      if (to) { if (d.name !== 'bag' || d.opts.base !== to) d.cut('bag', { base: to, run: true }); }
      else if (d.name !== 'bag') { if (batter && batter.state === 'run' && batter.base === 0 && batter.s > NEARLY_FIRST) d.cut('bag', { base: 1, run: true }); else want('bunt'); }
      break;
    }
    case 'result':
      if (st.homer || m.throwDown || m.pick) break;
      if (!st.hadPlay && (m.lastKind === 'strikeout' || m.lastKind === 'walk')) want('midBatter');
      else if (!st.hadPlay && m.lastKind !== 'strikeout' && m.lastKind !== 'walk') want(pre);
      break;
    default: break;
  }
}
