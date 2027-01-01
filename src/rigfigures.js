// The figures on the engine's shared rig: the pitcher, the batter, the catcher, the other fielders and the runners. View only: it reads the
// match and never writes to it. A pose is a set of numbers (hips, torso, hand and foot targets, the bat), a move is a few key poses in order,
// and the engine carries momentum across a change of move and keeps standing feet planted.
//
// Frame of a pose: +z the way the figure faces, +x its left, +y up, for a right-hander. A left-hander is the same figure mirrored.
//   Pitcher: +z is toward the plate. `hipYaw` -1.5 is side-on (left shoulder to the plate), 0 is square.
//   Batter: +z is toward the plate, +x toward the pitcher.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createFigure, setBackLight } from '@prime-time/engine/figure/rig.js';
import { makeCarry } from '@prime-time/engine/figure/motion.js';
import { makeGait, stepGait } from '@prime-time/engine/figure/gait.js';
import { buildBat, buildHelmet, buildGlove, buildMitt, wearOnHand } from '@prime-time/engine/figure/props.js';
import { MOUND_Z, HIT_Z, ZONE } from './field.js';
import { SWING_LAG } from './bat.js';
import { METER_T, METER_SWEET } from './game.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (u) => { const k = clamp(u, 0, 1); return k * k * (3 - 2 * k); };
const SKIN = [0xf0c4a0, 0xd9a273, 0xb67b4e, 0x8a5a3a, 0x5e3b27];
const SWEET = 0.68;            // metres from the knob to the part of the bat that meets the ball
const MOUND_Y = 0.25;          // the top of the mound, which the rig's feet stand on

const LOD = { low: 1, standard: 1, high: 0 };   // the rig's level of detail for fielders and runners, by graphics level
const OUTFIELD_LOW = 2;   // on Low the outfielders, who are small in every picture, stay at the barest level: a phone's frame rate pays for the infield

/** The warm light behind the players, by the hour (as in Prime Time Tennis). It lights rig figures only. */
export const lightFigures = (time) => setBackLight({ day: { color: 0xffdfae, strength: 0.55 }, dusk: { color: 0xffb066, strength: 1.05 }, night: { color: 0xffd9a0, strength: 0.75 } }[time] || { strength: 0.5 });

// ------------------------------------------------------------------ pose numbers
const BASE = {
  hipsX: 0, hipsY: 0.88, hipsZ: 0, pitch: 0.08, yaw: 0, roll: 0, hipYaw: 0,
  rx: -0.3, ry: 0.85, rz: 0.1, lx: 0.3, ly: 0.85, lz: 0.1,
  frx: -0.16, fry: 0, frz: 0, flx: 0.16, fly: 0, flz: 0,
  erx: -0.7, ery: -0.7, erz: -0.2, elx: 0.7, ely: -0.7, elz: -0.2,
  krx: -0.15, kry: 0.1, krz: 1, klx: 0.15, kly: 0.1, klz: 1,
  shrp: 0, shry: 0, shlp: 0, shly: 0,
  gx: 0, gy: 1.1, gz: 0.3, dx: 0, dy: 1, dz: 0, grip: 0.1,   // how far apart the hands are on the bat
};
const KEYS = Object.keys(BASE);
const pose_ = (o = {}, base = BASE) => ({ ...base, ...o });
/** A move: [[t, overrides], ...], every key starting from `base` so it lists only what differs. */
const track = (keys, base = BASE) => keys.map(([t, o]) => ({ t, v: pose_(o, base) }));
/** A smooth (cubic Hermite) sample through the keys, so a move flows through its key poses without stopping at each. */
function sample(keys, p) {
  const n = keys.length, out = {};
  if (p <= keys[0].t) return { ...keys[0].v };
  if (p >= keys[n - 1].t) return { ...keys[n - 1].v };
  let i = 0; while (keys[i + 1].t < p) i++;
  const k0 = keys[i], k1 = keys[i + 1], h = k1.t - k0.t, s = (p - k0.t) / h, s2 = s * s, s3 = s2 * s;
  const km = keys[Math.max(0, i - 1)], kp = keys[Math.min(n - 1, i + 2)];
  const h00 = 2 * s3 - 3 * s2 + 1, h10 = s3 - 2 * s2 + s, h01 = -2 * s3 + 3 * s2, h11 = s3 - s2;
  for (const c of KEYS) {
    // a value that holds, or turns back, has no speed at the key: a planted foot stays put instead of drifting past and returning
    const here = k1.v[c] - k0.v[c], m0 = (k0.v[c] - km.v[c]) * here > 0 ? (k1.v[c] - km.v[c]) / (k1.t - km.t) : 0, m1 = (kp.v[c] - k1.v[c]) * here > 0 ? (kp.v[c] - k0.v[c]) / (kp.t - k0.t) : 0;
    out[c] = h00 * k0.v[c] + h10 * h * m0 + h01 * k1.v[c] + h11 * h * m1;
  }
  return out;
}

// ------------------------------------------------------------------ the pitcher
// k: 0 set, 0.32 leg lift, 0.6 stride, 0.8 front foot down and arm cocked, 1 release (the sim's own moment), 1.35 follow-through, 1.8 ready to field
const SIDE_KNEES = { krx: -1, kry: 0, krz: 0.1, klx: -1, kly: 0, klz: 0.1 };
const SET = pose_({ ...SIDE_KNEES, hipsY: 0.89, hipYaw: -1.35, pitch: 0.1, rx: -0.27, ry: 1.24, rz: 0, lx: -0.29, ly: 1.24, lz: 0.07, frx: 0.02, frz: -0.17, flx: 0.02, flz: 0.19 });
const DELIVERY = track([
  [0, {}],
  [0.32, { hipsY: 0.92, hipsZ: -0.07, hipYaw: -1.55, yaw: -0.25, pitch: 0.04, rx: -0.24, ry: 1.36, rz: -0.02, lx: -0.26, ly: 1.36, lz: 0.05, flx: -0.2, fly: 0.56, flz: 0.06, klx: -1, kly: 0.75, klz: 0.1 }],
  [0.6, { hipsY: 0.8, hipsZ: 0.36, hipYaw: -1.3, yaw: -0.3, pitch: 0.06, rx: -0.2, ry: 1.0, rz: -0.3, erx: -0.8, ery: -0.3, erz: -0.5, lx: -0.12, ly: 1.34, lz: 0.85, flx: -0.06, fly: 0.2, flz: 0.98, klx: -0.8, kly: 0.3, klz: 0.6 }],
  [0.8, { hipsY: 0.75, hipsZ: 0.62, hipYaw: -0.75, yaw: -0.7, pitch: 0.06, rx: -0.55, ry: 1.72, rz: 0.22, erx: -1, ery: 0.05, erz: -0.25, lx: 0.08, ly: 1.3, lz: 1.18, flx: 0.08, flz: 1.24, klx: -0.2, kly: 0, klz: 1, krx: -0.9, krz: 0.4, shrp: 0.35 }],
  [1.0, { hipsY: 0.76, hipsZ: 0.88, hipYaw: -0.05, yaw: 0.35, pitch: 0.46, rx: -0.44, ry: 1.76, rz: 1.5, erx: -1, ery: 0.3, erz: 0, lx: 0.3, ly: 1.08, lz: 0.98, flx: 0.1, flz: 1.24, klx: 0.05, klz: 1, frx: -0.02, fry: 0.1, frz: -0.02, krx: -0.3, krz: 1, shrp: 0.95 }],
  [1.35, { hipsY: 0.74, hipsZ: 1.0, hipYaw: 0.15, yaw: 0.55, pitch: 0.82, rx: 0.3, ry: 0.66, rz: 1.45, erx: -0.8, ery: 0.1, erz: 0.3, lx: 0.4, ly: 0.95, lz: 0.85, flx: 0.1, flz: 1.24, klx: 0.05, klz: 1, frx: -0.34, fry: 0.38, frz: 0.55, krx: -0.6, kry: 0.2, krz: 0.6, shrp: 0.7 }],
  // the back foot lands before the body settles, then both stay where they are
  [1.6, { hipsY: 0.8, hipsZ: 1.04, hipYaw: 0.05, yaw: 0.15, pitch: 0.45, rx: 0.02, ry: 0.85, rz: 1.45, lx: 0.3, ly: 0.98, lz: 1.3, flx: 0.1, flz: 1.24, frx: -0.34, frz: 1.0, shrp: 0 }],
  [1.8, { hipsY: 0.82, hipsZ: 1.05, hipYaw: 0, yaw: 0, pitch: 0.3, rx: -0.2, ry: 0.98, rz: 1.45, lx: 0.2, ly: 1.02, lz: 1.48, frx: -0.34, frz: 1.0, flx: 0.1, flz: 1.24, krx: -0.15, krz: 1, klx: 0.15, klz: 1, shrp: 0 }],
], SET);
const THROW = track([
  [0, { hipYaw: -0.8, yaw: -0.3, rx: -0.3, ry: 1.2, rz: 0, lx: 0.1, ly: 1.2, lz: 0.4, frz: -0.2, flz: 0.25 }],
  [0.4, { hipYaw: -0.9, yaw: -0.6, hipsY: 0.82, rx: -0.55, ry: 1.7, rz: -0.25, erx: -1, ery: 0.05, erz: -0.25, lx: 0.1, ly: 1.35, lz: 0.6, frz: -0.2, flz: 0.45 }],
  [0.65, { hipYaw: 0, yaw: 0.3, hipsZ: 0.15, pitch: 0.35, rx: -0.4, ry: 1.75, rz: 0.65, erx: -1, ery: 0.3, erz: 0, lx: 0.3, ly: 1.1, lz: 0.3, frz: -0.1, fry: 0.06, flz: 0.45 }],
  [1, { hipYaw: 0.1, yaw: 0.5, hipsZ: 0.2, pitch: 0.65, rx: 0.25, ry: 0.75, rz: 0.6, lx: 0.4, ly: 0.95, lz: 0.15, frz: 0.1, fry: 0.12, flz: 0.45 }],
]);

// ------------------------------------------------------------------ the batter
// Load: b 0 stance, 0.5 weight back and front foot up, 1 front foot down, ready to swing.
const STANCE = pose_({ hipsY: 0.85, pitch: 0.2, yaw: -0.15, frx: -0.34, flx: 0.34, krx: -0.3, klx: 0.3, gx: -0.3, gy: 1.27, gz: 0.2, dx: -0.3, dy: 0.92, dz: -0.24, erx: -0.8, ery: -0.5, erz: -0.4, elx: 0.2, ely: -1, elz: 0.3 });
const LOAD = track([
  [0, {}],
  [0.5, { hipsX: -0.1, hipsY: 0.85, yaw: -0.4, hipYaw: -0.1, gx: -0.4, gy: 1.31, gz: 0.12, dx: -0.15, dy: 0.9, dz: -0.4, flx: 0.24, fly: 0.13 }],
  [1, { hipsX: -0.02, hipsY: 0.82, yaw: -0.5, hipYaw: 0.08, gx: -0.43, gy: 1.29, gz: 0.14, dx: -0.3, dy: 0.84, dz: -0.45, flx: 0.5 }],
], STANCE);
const PLANTED = LOAD[2].v;
// The swing: p 0 the press, 1 the sim's contact time, 2.6 wrapped round. The grip at contact is set from where the ball is.
const swingKeys = (grip, d) => track([
  [0, {}],
  [0.5, { hipsX: 0.02, hipYaw: 0.6, yaw: -0.45, gx: -0.2, gy: (1.29 + grip.y) / 2, gz: 0.32, dx: -0.95, dy: 0.12, dz: -0.05, shrp: 0.35, shry: 0.45 }],
  [1, { hipsX: 0.06, hipsY: 0.83, hipYaw: 0.95, yaw: -0.12, pitch: 0.18, gx: grip.x, gy: grip.y, gz: grip.z, dx: d.x, dy: d.y, dz: d.z, erx: -0.5, ery: -0.8, erz: 0.1, krx: 0.55, kry: 0, krz: 0.8, shrp: 0.8, shry: 0.95, frx: -0.3 }],
  [1.5, { hipsX: 0.1, hipsY: 0.85, hipYaw: 1.15, yaw: 0.2, pitch: 0.12, gx: 0.28, gy: 1.14, gz: 0.48, dx: 0.93, dy: 0.12, dz: 0.34, krx: 0.6, krz: 0.7, shrp: 0.9, shry: 1.1, frx: -0.28 }],
  [2.6, { hipsX: 0.12, hipsY: 0.87, hipYaw: 1.3, yaw: 0.6, pitch: 0.06, gx: 0.1, gy: 1.46, gz: 0.08, dx: -0.75, dy: 0.3, dz: -0.58, erx: -0.4, ery: -0.9, erz: 0.3, elx: 0.9, ely: -0.3, elz: -0.3, krx: 0.6, krz: 0.7, shrp: 0.9, shry: 1.2, frx: -0.28 }],
], PLANTED);

// Squared to bunt: turned to the pitcher, knees bent, the bat level over the plate with the top hand slid up it.
const BUNT = pose_({ hipsY: 0.76, pitch: 0.34, yaw: 0.1, hipYaw: 1.05, frx: -0.2, frz: -0.16, flx: 0.22, flz: 0.14, krx: 0.4, kry: 0, krz: 0.9, klx: 0.8, klz: 0.6, shrp: 0, shry: 0.8, shly: 1.0, gx: 0.36, gy: 1.05, gz: 0.16, dx: -0.12, dy: 0.06, dz: 0.99, grip: 0.42, erx: -0.6, ery: -0.8, erz: 0, elx: 0.8, ely: -0.6, elz: 0.1 });

// ------------------------------------------------------------------ the catcher
// A deep squat facing the mound, the mitt held out as the target and the bare hand tucked away behind the right leg.
const CROUCH = pose_({ hipsY: 0.45, hipsZ: -0.14, pitch: 0.3, rx: -0.34, ry: 0.42, rz: -0.12, lx: 0.1, ly: 0.8, lz: 0.42, frx: -0.34, flx: 0.34, frz: 0.02, flz: 0.02, erx: -0.8, ery: -0.5, erz: -0.4, elx: 0.8, ely: -0.6, elz: 0.1, krx: -0.75, kry: 0.1, krz: 0.65, klx: 0.75, kly: 0.1, klz: 0.65 });
const CATCH_Z = 1.05;          // where the stage stops a pitch, and so where the mitt has to be

// ------------------------------------------------------------------ building one
const V = () => new THREE.Vector3();
const _a = V(), _b = V(), _d = V(), _f = V(), _q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);

// The catcher's gear. Geometry is shared; the colour is the team's. The protector sits on the torso, the mask on the head, and the
// shin guards are placed on the solved legs each frame. Pieces that never move apart are joined, to keep the draw calls down.
const joined = (list) => mergeGeometries(list.map((g) => g.toNonIndexed()));
const gear = {
  // the chest protector and its two shoulder flaps
  chest: joined([
    new THREE.LatheGeometry([[0.168, -0.25], [0.19, -0.2], [0.212, -0.05], [0.235, 0.1], [0.236, 0.18], [0.2, 0.24]].map(([r, y]) => new THREE.Vector2(r, y)), 22, -1.2, 2.4).scale(1, 1, 0.72).translate(0, 0.37, 0.004),
    ...[-0.17, 0.17].map((x) => new THREE.BoxGeometry(0.11, 0.035, 0.16).translate(x, 0.65, 0.04)),
  ]),
  // the padded bands across it
  ribs: joined([[0.21, 0.197], [0.31, 0.216], [0.41, 0.232]].map(([y, r]) => new THREE.TorusGeometry(1, 0.035, 5, 24, 2.3).rotateX(Math.PI / 2).rotateY(-(Math.PI - 2.3) / 2).scale(r, 0.16, r * 0.72).translate(0, y, 0.004))),
  // the mask: three bars across the face and two posts
  mask: joined([
    ...[-0.07, -0.02, 0.035].map((y) => new THREE.TorusGeometry(0.135, 0.009, 6, 18, Math.PI * 0.78).rotateX(Math.PI / 2).rotateY(-Math.PI * 0.39).translate(0, y, 0.035)),
    ...[-0.045, 0.045].map((x) => new THREE.CylinderGeometry(0.008, 0.008, 0.2, 6).translate(x, -0.02, 0.168)),
  ]),
  shin: new THREE.CylinderGeometry(0.098, 0.078, 1, 14, 1, true, -1.35, 2.7),
  knee: new THREE.SphereGeometry(0.095, 14, 10),
  instep: new THREE.BoxGeometry(0.11, 0.05, 0.1),
};
const steel = new THREE.MeshLambertMaterial({ color: 0x3a3f46 });
function buildCatcherGear(f, rig) {
  const paint = new THREE.MeshLambertMaterial({ color: 0x16356f, side: THREE.DoubleSide }), add = (parent, geo, mat = paint) => { const m = new THREE.Mesh(geo, mat); parent.add(m); return m; };
  f.paint = paint; f.pad = new THREE.MeshLambertMaterial({ color: 0x2c4f8f });
  add(rig.torso, gear.chest); add(rig.torso, gear.ribs, f.pad); add(rig.head, gear.mask, steel);
  f.shins = ['legR', 'legL'].map((leg) => { const g = new THREE.Group(); rig.body.add(g); return { leg, g, plate: add(g, gear.shin), knee: add(g, gear.knee), instep: add(g, gear.instep) }; });
}
const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _m = new THREE.Matrix4();
/** Lay each shin guard from the knee to the ankle, its face the way the knee points. */
function wearShins(f) {
  for (const s of f.shins) {
    const j = f.rig.joints[s.leg];
    _y.subVectors(j.b, j.c); const len = _y.length(); _y.normalize();
    _z.subVectors(j.b, _a.copy(j.a).lerp(j.c, 0.5)); _z.addScaledVector(_y, -_z.dot(_y));       // the knee's bend: forward
    if (_z.lengthSq() < 1e-5) _z.set(0, 0, 1).transformDirection(f.root.matrixWorld).addScaledVector(_y, -_y.z);
    _z.normalize(); _x.crossVectors(_y, _z);
    s.g.position.copy(j.c); s.g.quaternion.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
    s.plate.position.set(0, len * 0.5, 0.012); s.plate.scale.set(1, len * 0.92, 1);
    s.knee.position.set(0, len, 0.01); s.instep.position.set(0, 0.01, 0.085);
  }
}

/**
 * One rig figure into `group`. `role` is 'pitcher' (glove, cap, a ball for the hand), 'batter' (helmet, bat), 'catcher' (helmet, mask,
 * mitt and pads), 'fielder' (glove, cap) or 'runner' (helmet). Fielders and runners are seen from far off, so how finely they are drawn
 * follows the graphics level `detail`: 'high' in full with a sculpted face, 'standard' and 'low' with fewer sides and a plain face
 * (on 'low' the `outfield` has no face either).
 * `build` is 'smooth' (one
 * skinned body, sculpted face, loose fit) or 'classic' (the rig's stacked parts), to compare. The fields the stage reads on every figure
 * (root, x, z, heading, mirrored, vs, px, throwT) are here too.
 */
export function buildRigFigure(group, { role, build = 'smooth', skin = 0, scale = 1.02, detail = 'standard', outfield = false }) {
  const rig = createFigure(group, { skin: SKIN[skin % SKIN.length], shirt: 0xffffff, pants: 0xe8e8ec, shoes: 0x1c1c20, hair: 0x2a1b12, trim: 0xffffff });
  const lite = role === 'fielder' || role === 'runner', capped = role === 'pitcher' || role === 'fielder';
  rig.setKit({ build, figure: 'man', fit: role === 'catcher' ? 'regular' : 'loose', face: lite && detail !== 'high' ? 'classic' : 'sculpted', legwear: 'long', sleeves: 'short', shirtTrim: 'plain', hands: 'fist', height: scale, headwear: capped ? 'cap' : 'none', hairStyle: 'crop' });
  if (lite) rig.setLod(outfield && detail === 'low' ? OUTFIELD_LOW : LOD[detail] ?? 1);
  const f = {
    isRig: true, rig, role, root: rig.root, phase: 0, throwT: -1, x: 0, z: 0, heading: 0, vs: 0, kind: 'idle', mirrored: false, baseScale: scale,
    carry: makeCarry(), gait: makeGait(), mode: '', prevAt: null, vel: [0, 0],
    k: 0, after: 9, b: 0, swingT: null,
    show(on) { rig.setVisible(on); },
    shadow: rig.root.children.find((c) => c.userData.contact),
  };
  if (role === 'fielder') { f.glove = buildGlove(); rig.body.add(f.glove); }
  else if (role === 'pitcher') {
    f.glove = buildGlove(); rig.body.add(f.glove);
    f.ball = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x555555 })); f.ball.visible = false; rig.body.add(f.ball);
  } else {
    f.helmet = buildHelmet(); rig.head.add(f.helmet);
    if (role === 'batter') { f.bat = buildBat(); rig.body.add(f.bat); }
    else if (role === 'catcher') { f.glove = buildMitt(); rig.body.add(f.glove); buildCatcherGear(f, rig); }
  }
  return f;
}

// The catcher crouches in front of the strike zone. Only what of him covers the zone is seen through; the rest of him stays solid.
// `zoneRect` is that window in screen pixels (left, bottom, right, top, from the bottom left), empty when nothing is to be faded.
const EMPTY = [1e9, 1e9, -1e9, -1e9];
export const zoneRect = { value: new THREE.Vector4(...EMPTY) };
const THROUGH = 0.25, SOFT = 20;   // how much of him is left inside the window, and over how many pixels it comes back
/** Let a material's alpha fall away inside the window. The material must be the catcher's alone: others draw without blending. */
function windowed(mat) {
  if (mat.userData.windowed) return;
  mat.userData.windowed = true;
  const compile = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  mat.onBeforeCompile = (shader, renderer) => {
    compile.call(mat, shader, renderer);
    shader.uniforms.uZoneRect = zoneRect;
    shader.fragmentShader = 'uniform vec4 uZoneRect;\n' + shader.fragmentShader.replace(/}\s*$/, `  vec2 zoneOut = max(max(uZoneRect.xy - gl_FragCoord.xy, gl_FragCoord.xy - uZoneRect.zw), 0.0);
  gl_FragColor.a *= mix(${THROUGH.toFixed(2)}, 1.0, smoothstep(0.0, ${SOFT.toFixed(1)}, length(zoneOut)));
}`);
  };
  mat.customProgramCacheKey = () => key + '|window';
  mat.needsUpdate = true;
}
// He is drawn after the solid figures and blended over them, and only then: the blending is switched at the draw.
const fadeIn = (r, s, c, g, mat) => { mat.blending = THREE.CustomBlending; mat.blendSrc = THREE.SrcAlphaFactor; mat.blendDst = THREE.OneMinusSrcAlphaFactor; mat.blendSrcAlpha = THREE.OneFactor; mat.blendDstAlpha = THREE.OneMinusSrcAlphaFactor; };
const fadeOut = (r, s, c, g, mat) => { mat.blending = THREE.NormalBlending; };
const asIs = () => {};
/** `rect` is [left, bottom, right, top] in screen pixels, or null to draw him solid. */
export function ghostRig(f, rect) {
  zoneRect.value.set(...(rect || EMPTY));
  const on = !!rect;
  if (!!f.ghost === on) return;
  f.ghost = on;
  for (const top of [f.rig.root, f.rig.body]) top.traverse((o) => {
    if (!o.isMesh || o.userData.contact) return;
    if (on) for (const mat of [].concat(o.material)) windowed(mat);
    o.renderOrder = on ? 2 : 0; o.onBeforeRender = on ? fadeIn : asIs; o.onAfterRender = on ? fadeOut : asIs;
  });
}

/** A pooled figure taking on a new player: nothing of the last one's movement carries over. */
export function reuseRig(f, { skin } = {}) {
  f.carry.reset(); f.mode = ''; f.prevAt = null; f.vs = 0; f.px = null; f.go = 0; f.lay = 0; f.diveT = 0; f.thrown = 0; f.low = 0; f.hopT = undefined;
  if (skin !== undefined) f.rig.setKit({ skin: SKIN[skin % SKIN.length] });
}

/** A team's kit, the same colours as the classic figures: home whites, road greys with the team colour on the shirt. */
export function dressRig(f, team, { away = false } = {}) {
  const c = team.colors;
  f.rig.setKit({ shirt: away ? c.primary : 0xf2f2f2, trim: away ? c.secondary : c.primary, pants: 0xe8e8ec });
  f.rig.setKit({ capColor: c.primary });
  // the catcher's helmet is a material of his own: his is drawn see-through over the zone, and the other helmets must not be
  if (f.helmet) for (const m of f.helmet.children) m.material = f.role === 'catcher' ? (f.helmetPaint ||= new THREE.MeshLambertMaterial({ side: THREE.DoubleSide })) : helmetMat(c.primary);
  f.helmetPaint?.color.set(c.primary);
  if (f.paint) { f.paint.color.set(c.primary); f.pad.color.set(c.primary).offsetHSL(0, 0, 0.07); }
}
const helmets = new Map();
const helmetMat = (color) => { if (!helmets.has(color)) helmets.set(color, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide })); return helmets.get(color); };
/** Turn a pose (numbers) into the rig's update and place what the figure holds. */
function apply(f, p, dt, { lookAt = null, holdBat = false } = {}) {
  const rig = f.rig, root = f.root;
  rig.hips.rotation.y = p.hipYaw;
  root.updateMatrixWorld(true);
  const v = (x, y, z) => new THREE.Vector3(x, y, z);
  let handR, handL, dir = null;
  if (holdBat) {
    dir = v(p.dx, p.dy, p.dz).normalize();
    const g = v(p.gx, p.gy, p.gz);
    handL = g.clone().addScaledVector(dir, 0.07); handR = g.clone().addScaledVector(dir, 0.07 + p.grip);   // the bottom hand leads
  } else { handR = v(p.rx, p.ry, p.rz); handL = v(p.lx, p.ly, p.lz); }
  rig.update({
    dt, hipsX: p.hipsX, hipsY: p.hipsY, hipsZ: p.hipsZ, pitch: p.pitch, yaw: p.yaw, roll: p.roll, handR, handL,
    footR: v(p.frx, p.fry, p.frz), footL: v(p.flx, p.fly, p.flz), elbowR: v(p.erx, p.ery, p.erz), elbowL: v(p.elx, p.ely, p.elz),
    kneeR: v(p.krx, p.kry, p.krz), kneeL: v(p.klx, p.kly, p.klz), shoeR: { pitch: p.shrp, yaw: p.shry }, shoeL: { pitch: p.shlp, yaw: p.shly }, lookAt,
  });
  // the soft shadow stays under the body, which a stride carries well away from where the figure was placed
  if (f.shadow) f.shadow.position.set((p.hipsX + (p.frx + p.flx) / 2) / 2, f.shadow.position.y, (p.hipsZ + (p.frz + p.flz) / 2) / 2);
  if (f.bat) {
    f.bat.visible = holdBat;
    if (holdBat) {
      // the bat sits where the hands actually got to (a target out of arm's length is clamped), along the direction the pose asks for
      _d.copy(dir).transformDirection(root.matrixWorld);
      _a.copy(rig.joints.armL.c).add(rig.joints.armR.c).multiplyScalar(0.5).addScaledVector(_d, -0.07 - p.grip / 2);
      f.bat.position.copy(_a); f.bat.quaternion.setFromUnitVectors(UP, _d);
    }
  }
  if (f.glove) {
    _f.set(0, 0, 1).transformDirection(root.matrixWorld);
    _f.applyQuaternion(_q.setFromAxisAngle(UP, (p.hipYaw + p.yaw) * (f.mirrored ? -1 : 1)));
    wearOnHand(f.glove, rig.joints.armL, _f);
    f.glove.scale.x = f.mirrored ? -1 : 1;
  }
  if (f.shins) wearShins(f);
}

/** Where the feet are now, in the world, handed to the gait so a standing pose steps from there instead of sliding. */
function seedGait(f, p) {
  [['frx', 'frz'], ['flx', 'flz']].forEach(([x, z], i) => {
    f.root.localToWorld(_a.set(p[x], 0, p[z]));
    const s = f.gait.feet[i]; s.x = _a.x; s.z = _a.z; s.air = false; s.lift = 0; s.yaw = f.root.rotation.y;
  });
  f.gait.at = [f.root.position.x, f.root.position.z]; f.gait.moving = false;
}
/** Standing and running: the feet stay planted, and step or stride when the body leaves them. */
function plant(f, p, dt) {
  f.root.updateMatrixWorld(true);
  const want = [['frx', 'frz'], ['flx', 'flz']].map(([x, z]) => { f.root.localToWorld(_a.set(p[x], 0, p[z])); return { x: _a.x, z: _a.z }; });
  const feet = stepGait(f.gait, { dt, body: [f.root.position.x, f.root.position.z], vel: f.vel, want, yaw: f.root.rotation.y });
  const h = Math.abs(f.root.scale.y) || 1;
  [['frx', 'fry', 'frz', 'shrp'], ['flx', 'fly', 'flz', 'shlp']].forEach(([x, y, z, sh], i) => {
    const s = feet[i];
    f.root.worldToLocal(_b.set(s.x, f.root.position.y, s.z));
    p[x] = _b.x; p[z] = _b.z; p[y] += s.lift / h; p[sh] += s.pitch;
  });
}

/** Put the pose on the figure, carrying momentum over a change of move. `stand` lets the gait own the feet. */
function draw(f, mode, p, dt, { stand = false, rate = 12, lookAt = null, holdBat = false } = {}) {
  const at = f.root.position;
  f.vel = f.prevAt && dt > 0 ? [(at.x - f.prevAt[0]) / dt, (at.z - f.prevAt[1]) / dt] : [0, 0];
  if (Math.hypot(...f.vel) > 12) f.vel = [0, 0];                            // placed, not run
  f.prevAt = [at.x, at.z];
  const cut = f.mode !== mode; f.mode = mode; f.kind = mode;
  const vals = f.carry.step(KEYS.map((k) => p[k]), dt, { cut, rate });
  const out = Object.fromEntries(KEYS.map((k, i) => [k, vals[i]]));
  f.out = out;
  f.hipsZ = out.hipsZ;
  if (stand) plant(f, out, dt); else seedGait(f, out);
  apply(f, out, dt, { lookAt, holdBat });
}

/** A running pose: the arms swing against the legs (the gait moves the legs). */
function running(f, v) {
  const s = clamp(v / 8, 0, 1), ph = f.gait.phase * Math.PI * 2 + Math.PI / 2, sn = Math.sin(ph);
  return pose_({ hipsY: 0.85 + 0.025 * Math.sin(ph * 2), pitch: 0.12 + 0.22 * s, yaw: -0.14 * sn, rx: -0.28, ry: 1.02, rz: 0.12 + 0.36 * sn, lx: 0.28, ly: 1.02, lz: 0.12 - 0.36 * sn, frx: -0.13, flx: 0.13 });
}

// ------------------------------------------------------------------ driving them from the match
/**
 * The pitcher for this frame. `play` is this fielder's state while a ball is in play (null otherwise), `wu` the stage's windup clock,
 * `ball` where to look. The root is already placed and turned.
 */
export function drivePitcher(f, m, { play, wu, mode, dt, t, ball }) {
  // down the slope of the mound, not off a step at its edge
  f.root.position.y = MOUND_Y * clamp((3.2 - Math.hypot(f.root.position.x, f.root.position.z - MOUND_Z)) / 1.2, 0, 1);
  let delivering = false, holding = false;
  if (!play && m.phase === 'meter') { f.k = 0.42 * Math.min(1, m.meterT / (METER_T * METER_SWEET)); delivering = holding = true; f.k0 = f.k; f.after = 0; }
  else if (!play && wu && (m.phase === 'windup' || wu.warm)) { const k0 = m.humanPitches && !wu.warm ? f.k0 ?? 0 : 0; f.k = k0 + (1 - k0) * clamp(wu.t / wu.dur, 0, 1); delivering = holding = true; f.after = 0; }
  else if (m.phase === 'flight' || (f.k >= 1 && f.after < 1.6 && !(play && Math.hypot(...f.vel) > 0.9))) {
    f.after += dt; f.k = 1 + 0.8 * clamp(f.after / 0.75, 0, 1); delivering = f.k0 !== undefined || f.after > 0;
  }
  if (f.ball) f.ball.visible = holding && f.k > 0.02;
  const look = ball;
  // a planted foot does not swing round after the ball, and every turn takes time: slower while the stride has carried the body
  // away from the spot it turns about, so the hips are not flung round
  const want = delivering ? 0 : f.root.rotation.y, from = f.yaw ?? want, turn = (delivering ? 9 : Math.min(4.5, 0.9 / Math.max(0.2, Math.abs(f.hipsZ || 0)))) * dt;   // (quick into the windup, so he is square long before the release)
  f.root.rotation.y = f.yaw = from + clamp(Math.atan2(Math.sin(want - from), Math.cos(want - from)), -turn, turn);
  if (delivering) f.heading = 0;
  if (delivering) draw(f, 'deliver', sample(DELIVERY, f.k), dt, { rate: 16, lookAt: look });
  else {
    f.k = 0; f.k0 = undefined;
    const v = f.vs;
    if (diving(f, mode, dt)) draw(f, 'dive', DIVE, dt, { lookAt: look });
    else if (f.lay > 0) draw(f, 'getup', GETUP, dt, { lookAt: look });
    else if (mode === 'throw') draw(f, 'throw', sample(THROW, clamp(f.throwT / 0.4, 0, 1)), dt, { rate: 24, lookAt: look });
    else if (v > 0.9) draw(f, 'run', running(f, v), dt, { stand: true, lookAt: look });
    else if (play) draw(f, 'ready', pose_({ hipsY: 0.78, pitch: 0.42, rx: -0.22, ry: 0.8, rz: 0.45, lx: 0.22, ly: 0.8, lz: 0.45, frx: -0.3, flx: 0.3 }), dt, { stand: true, lookAt: look });
    else draw(f, 'set', pose_({ pitch: 0.1 + Math.sin(t * 1.7) * 0.015 }, SET), dt, { stand: true, rate: 9, lookAt: look });
  }
  f.root.rotation.x = 0;
  if (delivering) f.lay = f.diveT = 0;
  layDown(f);
  if (f.ball && f.ball.visible) f.ball.position.copy(f.rig.joints.armR.c);
}

// ------------------------------------------------------------------ fielders and runners
const DIVE = pose_({ hipsY: 0.86, pitch: 0.1, rx: -0.2, ry: 2.05, rz: 0.15, lx: 0.2, ly: 2.1, lz: 0.15 });
const READY = pose_({ hipsY: 0.78, pitch: 0.42, rx: -0.22, ry: 0.8, rz: 0.45, lx: 0.22, ly: 0.8, lz: 0.45, frx: -0.3, flx: 0.3 });
const LEAD = pose_({ hipsY: 0.8, pitch: 0.3, rx: -0.34, ry: 0.82, rz: 0.3, lx: 0.34, ly: 0.82, lz: 0.3, frx: -0.34, flx: 0.34 });

// Pushing up off the grass: down on the haunches, hands to the ground.
const GETUP = pose_({ hipsY: 0.6, pitch: 0.75, rx: -0.3, ry: 0.35, rz: 0.55, lx: 0.3, ly: 0.35, lz: 0.55, frx: -0.28, flx: 0.28, frz: -0.12, flz: 0.18 });
const DIVE_HOLD = 0.45, DIVE_DOWN = 0.2, DIVE_UP = 0.6;   // seconds: flat out, going down, getting up

/** Whether the figure is still flat out, and how far laid over it is (`f.lay`, 0 to 1): down fast, up again slowly. */
function diving(f, mode, dt) {
  f.diveT = mode === 'dive' ? DIVE_HOLD : Math.max(0, (f.diveT || 0) - dt);
  f.lay = f.diveT > 0 ? Math.min(1, (f.lay || 0) + dt / DIVE_DOWN) : Math.max(0, (f.lay || 0) - dt / DIVE_UP);
  return f.diveT > 0;
}
/** Tip the body over by `f.lay`. The limbs are solved in the world, so the pose goes on again once the body is down. */
function layDown(f) {
  if (!(f.lay > 0)) return;
  const k = smooth(f.lay);
  f.root.rotation.x = 1.35 * k; f.root.position.y += 0.3 * k; apply(f, f.out, 0);
}

// How each position waits: hips, lean, how wide and how staggered the feet, how high the hands, and how much of a hop it takes.
const STANCES = {
  '1B': { hipsY: 0.76, pitch: 0.46, wide: 0.33, step: 0.1, hands: 0.74, hop: 1 },
  '2B': { hipsY: 0.79, pitch: 0.4, wide: 0.29, step: -0.07, hands: 0.82, hop: 1 },
  'SS': { hipsY: 0.74, pitch: 0.48, wide: 0.34, step: 0.06, hands: 0.76, hop: 1.1 },
  '3B': { hipsY: 0.72, pitch: 0.54, wide: 0.37, step: -0.04, hands: 0.72, hop: 0.9 },
  LF: { hipsY: 0.83, pitch: 0.3, wide: 0.27, step: 0.12, hands: 0.86, hop: 0.6 },
  CF: { hipsY: 0.86, pitch: 0.2, wide: 0.23, step: -0.1, hands: 0.94, hop: 0.7 },
  RF: { hipsY: 0.81, pitch: 0.36, wide: 0.3, step: 0.03, hands: 0.79, hop: 0.5 },
  C: { hipsY: 0.78, pitch: 0.42, wide: 0.3, step: 0, hands: 0.8, hop: 0 },
};
const PHASE = { '1B': 0.3, '2B': 2.1, SS: 3.9, '3B': 5.2, LF: 1.2, CF: 4.5, RF: 2.9, C: 0 };

/**
 * A fielder waiting, each in their own way: a slow shift of weight, a glance about between pitches, and a small hop into the ready as the
 * pitch is thrown. All from the clock and the position, never from the match's random stream.
 */
function waiting(f, m, { t, dt, ball }) {
  const s = STANCES[f.pos] || STANCES.C, ph = PHASE[f.pos] ?? 0;
  const pitching = m.phase === 'windup' || m.phase === 'flight';
  // the hop: sink as the windup ends, up and down again as the ball leaves the hand, each a beat apart
  const late = ph * 0.012;
  const want = m.phase === 'flight' ? 1 : m.phase === 'windup' ? smooth((0.35 - late - m.timer) / 0.25) : 0;
  f.low = (f.low || 0) + (want - (f.low || 0)) * Math.min(1, dt * 9);
  // the hop runs on its own clock, so a pitch that is over at once does not cut it off
  if (m.phase === 'flight' && !f.pitched) f.hopT = -late;
  f.pitched = m.phase === 'flight';
  if (f.hopT !== undefined && (f.hopT += dt) > 0.24) f.hopT = undefined;
  const air = f.hopT > 0 ? Math.sin(Math.PI * f.hopT / 0.24) ** 2 : 0;
  const low = f.low;
  const y = s.hipsY - 0.035 * low * s.hop + 0.04 * air * s.hop + Math.sin(t * 1.9 + ph) * 0.006;
  const p = pose_({
    hipsY: y, hipsX: Math.sin(t * 0.6 + ph) * 0.035 * (1 - low), pitch: s.pitch + 0.05 * low + Math.sin(t * 2 + ph) * 0.02,
    rx: -0.22, ry: s.hands, rz: 0.45, lx: 0.22, ly: s.hands, lz: 0.45,
    frx: -s.wide, flx: s.wide, frz: s.step, flz: -s.step, fry: 0.07 * air * s.hop, fly: 0.07 * air * s.hop,
  });
  // between pitches the head wanders now and then; once the windup starts every eye is on the ball
  const every = 5.5 + (ph % 3), at = (t + ph * 1.7) % every;
  let look = ball;
  if (!pitching && at < 0.9) { f.root.updateMatrixWorld(true); look = f.root.localToWorld(new THREE.Vector3(ph % 2 < 1 ? 2.4 : -2.4, 1.4, 4)); }
  draw(f, 'wait', p, dt, { stand: true, lookAt: look });
}

/**
 * A fielder for this frame (the catcher too, once he is out of the crouch): runs, throws, dives, waits, and in a play takes the glove to a
 * ball that is near: up for a fly, down for a grounder.
 */
export function driveFielder(f, m, { play, mode, dt, t, ball }) {
  f.root.position.y = 0; f.root.rotation.x = 0;
  if (diving(f, mode, dt)) { draw(f, 'dive', DIVE, dt, { rate: 14, lookAt: ball }); layDown(f); return; }
  if (f.lay > 0) { draw(f, 'getup', GETUP, dt, { rate: 10, lookAt: ball }); layDown(f); return; }
  if (mode === 'tag') { draw(f, 'tag', TAG, dt, { stand: true, rate: 20, lookAt: ball }); return; }
  const v = f.vs;
  // the arm eases into the throw, and holds the follow-through a moment before it comes back
  if (mode === 'throw') { f.thrown = 0.3; draw(f, 'throw', sample(THROW, clamp(f.throwT / 0.4, 0, 1)), dt, { rate: 14 + 10 * smooth(f.throwT / 0.15), lookAt: ball }); return; }
  if (f.thrown > 0 && v <= 0.9) { f.thrown -= dt; draw(f, 'throw', sample(THROW, 1), dt, { rate: 9, lookAt: ball }); return; }
  f.thrown = 0;
  if (play && f.glove) {
    f.root.updateMatrixWorld(true);
    const c = f.root.worldToLocal(_d.copy(ball)), near = Math.hypot(c.x, c.z);
    const high = c.y > 1.55 && c.y < 6 && near < 3.5, low = c.y < 0.6 && near < 2.2 && near > 0.35 && c.z > 0;
    if (high) { draw(f, 'catch', pose_({ pitch: -0.05, lx: clamp(c.x, -0.1, 0.5), ly: clamp(c.y, 1.6, 2.15), lz: clamp(c.z, 0.05, 0.4), rx: -0.28, ry: 1.3, rz: 0.2 }), dt, { stand: true, rate: 16, lookAt: ball }); return; }
    if (low) { draw(f, 'field', pose_({ hipsY: 0.6, pitch: 0.85, lx: clamp(c.x, -0.2, 0.45), ly: clamp(c.y, 0.15, 0.6), lz: clamp(c.z, 0.35, 0.75), rx: -0.15, ry: 0.35, rz: 0.5, frx: -0.3, flx: 0.3 }), dt, { stand: true, rate: 16, lookAt: ball }); return; }
  }
  if (v > 0.9) draw(f, 'run', running(f, v), dt, { stand: true, lookAt: ball });
  else if (play) draw(f, 'ready', READY, dt, { stand: true, lookAt: ball });
  else waiting(f, m, { t, dt, ball });
}

// Into a base. Feet first on a steal: the body lies back, one leg out and one tucked under. Head first back on a throw over.
const SLIDE = pose_({ hipsY: 0.86, pitch: 0.34, yaw: 0.2, rx: -0.5, ry: 1.45, rz: -0.25, lx: 0.46, ly: 0.9, lz: -0.3, frx: -0.14, fry: 0.02, frz: 0.12, flx: 0.2, fly: 0.34, flz: -0.06, klx: 0.9, kly: 0.1, klz: 0.6 });
const HEADFIRST = pose_({ hipsY: 0.87, pitch: 0.04, rx: -0.2, ry: 1.98, rz: 0.2, lx: 0.2, ly: 2.04, lz: 0.2, frx: -0.18, frz: -0.08, flx: 0.18 });
const TAG = pose_({ hipsY: 0.55, pitch: 0.8, lx: 0.1, ly: 0.28, lz: 0.62, rx: -0.3, ry: 0.7, rz: 0.25, frx: -0.34, flx: 0.34 });
/** How far the body is tipped over at the end of each, and how high its feet end up. */
const LAID = { slide: { tip: -1.32, lift: 0.2 }, diveback: { tip: 1.4, lift: 0.24 } };

function intoBase(f, mode, p, dt, ball) {
  const to = mode === 'slide' ? SLIDE : HEADFIRST, k = smooth(p * 1.6), { tip, lift } = LAID[mode];
  f.root.rotation.x = 0;
  draw(f, mode, to, dt, { rate: 18, lookAt: mode === 'slide' ? ball : null });
  f.root.rotation.x = tip * k; f.root.position.y = lift * k; apply(f, to, 0);   // the limbs are solved in the world: pose again once down
}

/** A runner: running, sliding or diving into a base (`p` 0 to 1), or off the base and watching the ball. */
export function driveRunner(f, m, { mode, p = 0, dt, ball }) {
  f.root.rotation.order = 'YXZ';   // tip about the runner's own side-to-side axis, whichever way they face
  f.root.position.y = 0;
  if (mode === 'slide' || mode === 'diveback') { intoBase(f, mode, p, dt, ball); return; }
  f.root.rotation.x = 0;
  if (f.vs > 0.9) draw(f, 'run', running(f, f.vs), dt, { stand: true, lookAt: ball });
  else draw(f, 'lead', LEAD, dt, { stand: true, lookAt: ball });
}

/**
 * The catcher for this frame: in the crouch he gives the pitcher a target, then takes the mitt to where the pitch arrives. In a play he
 * is drawn like any fielder.
 */
export function driveCatcher(f, m, state) {
  const { mode, dt, t, ball } = state;
  if (mode !== 'crouch' || f.vs > 0.9) { driveFielder(f, m, state); return; }
  f.root.position.y = 0; f.root.rotation.x = 0;
  // the mitt: a target in the middle of the zone, then the spot the pitch will come to
  let x = 0, y = ZONE.cy, rate = 9;
  if (m.pitch && (m.phase === 'flight' || m.phase === 'result')) { [x, y] = m.pitch.at(m.pitch.tAtZ(CATCH_Z)); rate = 26; }
  f.root.updateMatrixWorld(true);
  const c = f.root.worldToLocal(_d.set(x, y, CATCH_Z));
  // across the body or down low, he shifts and bends toward it, as the arm alone does not reach
  const across = clamp(0.1 - c.x, 0, 0.6), low = clamp(0.6 - c.y, 0, 0.4);
  // the body shifts over to a new target, it does not jump there
  const ease = Math.min(1, dt * 12), hx = clamp(c.x - 0.05, -0.28, 0.14), hy = 0.45 - 0.2 * low;
  if (f.mode !== 'crouch') { f.hx = hx; f.hy = hy; }
  f.hx += (hx - f.hx) * ease; f.hy += (hy - f.hy) * ease;
  draw(f, 'crouch', pose_({ lx: clamp(c.x, -0.45, 0.6), ly: clamp(c.y, 0.2, 1.25), lz: clamp(c.z, 0.25, 0.55), hipsX: f.hx, hipsY: f.hy, yaw: -0.5 * across, pitch: 0.3 + 0.35 * low + Math.sin(t * 1.3) * 0.01 }, CROUCH), dt, { stand: true, rate, lookAt: ball });
}

/**
 * The batter for this frame: stance, a load and stride with the pitch, then either a swing timed so the bat is on the ball at the sim's own
 * contact time, or a take that settles back.
 */
export function driveBatter(f, m, { wu, dt, t, ball }) {
  if (m.bunting && m.phase !== 'result') {
    // the bat goes where the ball is coming, once it is on the way; the knees do the low ones
    f.swingT = null; f.b = 0;
    let [x, y] = [0, ZONE.cy];
    if (m.phase === 'flight' && m.pitch) [x, y] = m.aiPlan && m.aiPlan.bunt ? [m.aiPlan.rx, m.aiPlan.ry] : m.reticle;
    f.root.updateMatrixWorld(true);
    const c = f.root.worldToLocal(_d.set(x, y, HIT_Z)), gy = clamp(c.y, 0.55, 1.3);
    draw(f, 'bunt', pose_({ gy, gx: clamp(c.x, 0.2, 0.46), hipsY: 0.76 - 0.3 * clamp(1.0 - gy, 0, 0.45) }, BUNT), dt, { rate: 14, holdBat: true, lookAt: ball });
    return;
  }
  const swung = m.swung, inPitch = m.phase === 'flight' || m.phase === 'result' || m.phase === 'play';
  if (swung && inPitch) {
    if (f.swingT === null) f.swingT = 0;
    f.swingT = m.phase === 'flight' ? Math.max(f.swingT, m.tFlight - swung.tPress) : f.swingT + dt;
  } else f.swingT = null;
  if (f.swingT !== null) {
    const p = f.swingT / SWING_LAG;
    draw(f, 'swing', sample(swingFor(f, m), p), dt, { rate: 30, holdBat: true, lookAt: p < 1.3 ? ball : null });
    return;
  }
  let want = 0;
  if (m.phase === 'meter') want = 0.3 * smooth(m.meterT / (METER_T * METER_SWEET));
  else if (m.phase === 'windup' && wu) want = 0.5 * smooth((wu.t / wu.dur - 0.35) / 0.65);
  else if (m.phase === 'flight') want = 0.5 + 0.5 * smooth(m.tFlight / 0.2);
  f.b += (want - f.b) * Math.min(1, dt * (want > f.b ? 30 : 5));
  const p = sample(LOAD, f.b), idle = 1 - smooth(f.b * 3);
  p.dz += Math.sin(t * 4.2) * 0.05 * idle; p.gy += Math.sin(t * 2.1) * 0.012 * idle;   // the bat is never quite still
  draw(f, 'load', p, dt, { rate: 9, holdBat: true, lookAt: ball });
}

/** The swing for this pitch: the grip at contact puts the sweet spot where the ball is (or, on a miss, where the batter aimed). */
function swingFor(f, m) {
  if (f.swingFor === m.swung) return f.swing;
  f.swingFor = m.swung;
  const hit = m.swung.j && m.swung.j.result !== 'miss';
  const [bx, by] = hit && m.pitch ? m.pitch.at(m.pitch.tHit) : [m.swung.rx, m.swung.ry];
  f.root.updateMatrixWorld(true);
  const c = f.root.worldToLocal(new THREE.Vector3(bx, by, HIT_Z));
  const d = new THREE.Vector3(0.1, clamp((c.y - 1.15) * 0.8, -0.5, 0.2), 0.95).normalize();
  const grip = c.clone().addScaledVector(d, -SWEET);
  grip.set(clamp(grip.x, -0.1, 0.5), clamp(grip.y, 0.6, 1.35), clamp(grip.z, 0.05, 0.6));
  f.swing = swingKeys(grip, d);
  return f.swing;
}

/** How far the bat's axis passes from each solved hand, in metres (for tests and the motion report). */
export function handsOffBat(f) {
  f.bat.updateMatrixWorld(true);
  const o = new THREE.Vector3().setFromMatrixPosition(f.bat.matrixWorld), d = new THREE.Vector3(0, 1, 0).applyQuaternion(f.bat.quaternion);
  return ['armL', 'armR'].map((k) => { const h = f.rig.joints[k].c.clone().sub(o); return h.addScaledVector(d, -h.dot(d)).length(); });
}
