// The people on the field, drawn from boxes and cylinders (no files). A figure is a small tree of nodes (hips, legs, torso, arms,
// head, cap, bat) so a pose is just a handful of rotations, and the engine's replay can record and replay it node by node.
// A figure faces +z in its own space; `root.rotation.y` turns it. Arms and legs hang down at rest; a negative rotation.x on an
// arm raises it forward, a negative rotation.x on a leg swings it forward.
import * as THREE from 'three';

const SKIN = [0xf0c4a0, 0xd9a273, 0xb67b4e, 0x8a5a3a, 0x5e3b27];
const PANTS = 0xe8e8ec, SHOE = 0x1c1c20, LEATHER = 0x7a4a26, BAT = 0xc9a26a;

const G = {};
function geometries() {
  if (G.leg) return G;
  const cyl = (rt, rb, h, seg = 8) => new THREE.CylinderGeometry(rt, rb, h, seg);
  G.leg = cyl(0.095, 0.075, 0.86).translate(0, -0.43, 0);
  G.shoe = new THREE.BoxGeometry(0.15, 0.09, 0.28).translate(0, -0.86, 0.06);
  G.torso = new THREE.BoxGeometry(0.46, 0.6, 0.26).translate(0, 0.3, 0);
  G.hips = new THREE.BoxGeometry(0.4, 0.18, 0.24).translate(0, 0.02, 0);
  G.arm = cyl(0.07, 0.06, 0.6).translate(0, -0.3, 0);
  G.head = new THREE.SphereGeometry(0.125, 10, 8).translate(0, 0.78, 0);
  G.cap = new THREE.SphereGeometry(0.135, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.52).translate(0, 0.8, 0);
  G.brim = new THREE.BoxGeometry(0.2, 0.025, 0.15).translate(0, 0.79, 0.15);
  G.bat = cyl(0.045, 0.02, 0.95).translate(0, 0.45, 0);
  G.glove = new THREE.SphereGeometry(0.1, 8, 6).translate(0, -0.6, 0.04);
  G.helmet = new THREE.SphereGeometry(0.14, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62).translate(0, 0.8, 0);
  return G;
}

const matCache = new Map();
const lambert = (color) => { const k = color; if (!matCache.has(k)) matCache.set(k, new THREE.MeshLambertMaterial({ color })); return matCache.get(k); };

/** Build one figure. `skin` picks the skin tone, `scale` its height (a pitcher is a little taller than a shortstop). */
export function buildFigure({ skin = 0, scale = 1 } = {}) {
  const g = geometries();
  const root = new THREE.Group(), hip = new THREE.Group(), torso = new THREE.Group();
  hip.position.y = 0.88; root.add(hip);
  const mk = (geo, mat, parent) => { const m = new THREE.Mesh(geo, mat); parent.add(m); return m; };
  const pants = lambert(PANTS), shoe = lambert(SHOE), skinM = lambert(SKIN[skin % SKIN.length]);
  mk(g.hips, pants, hip);
  const legL = new THREE.Group(), legR = new THREE.Group();
  legL.position.x = 0.12; legR.position.x = -0.12; hip.add(legL, legR);
  for (const l of [legL, legR]) { mk(g.leg, pants, l); mk(g.shoe, shoe, l); }
  torso.position.y = 0.02; hip.add(torso);
  const jersey = mk(g.torso, lambert(0xffffff), torso);
  const armL = new THREE.Group(), armR = new THREE.Group();
  armL.position.set(0.29, 0.54, 0); armR.position.set(-0.29, 0.54, 0); torso.add(armL, armR);
  const sleeveL = mk(g.arm, lambert(0xffffff), armL), sleeveR = mk(g.arm, lambert(0xffffff), armR);
  const head = mk(g.head, skinM, torso);
  const cap = mk(g.cap, lambert(0x222222), torso), brim = mk(g.brim, lambert(0x222222), torso);
  const helmet = mk(g.helmet, lambert(0x222222), torso); helmet.visible = false;
  const glove = mk(g.glove, lambert(LEATHER), armL);
  const bat = new THREE.Group(); bat.position.set(0, 0.95, 0.3); torso.add(bat);
  const batMesh = mk(g.bat, lambert(BAT), bat); bat.visible = false;
  root.scale.setScalar(scale);
  const fig = {
    root, hip, torso, legL, legR, armL, armR, bat, cap, brim, helmet, jersey, sleeves: [sleeveL, sleeveR], glove, head, batMesh,
    phase: Math.random() * 6, throwT: -1, x: 0, z: 0, heading: 0, speed: 0, kind: 'idle', mirrored: false,
  };
  return fig;
}

/** Dress a figure in a team's colours: home whites with the team colour on sleeves and cap, road greys with the team colour on the shirt. `batting` puts the helmet on. */
export function dress(fig, team, { batting = false, away = false } = {}) {
  const c = team.colors, mat = (v) => lambert(v);
  const jersey = away ? c.primary : 0xf2f2f2, sleeve = away ? c.secondary : c.primary;
  fig.jersey.material = mat(jersey); for (const s of fig.sleeves) s.material = mat(sleeve);
  fig.cap.material = mat(c.primary); fig.brim.material = mat(c.primary); fig.helmet.material = mat(c.primary);
  fig.cap.visible = !batting; fig.helmet.visible = batting;
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

function reset(f) {
  f.root.position.y = 0; f.root.rotation.x = 0; f.root.rotation.z = 0; f.hip.rotation.set(0, 0, 0);
  f.torso.rotation.set(0, 0, 0); f.legL.rotation.set(0, 0, 0); f.legR.rotation.set(0, 0, 0);
  f.armL.rotation.set(0, 0, 0); f.armR.rotation.set(0, 0, 0); f.bat.visible = false; f.glove.visible = true;
}

/** The right arm winding up and throwing: p 0..1 (cock back, then whip through). */
function throwArm(f, p) {
  const k = clamp(p, 0, 1);
  if (k < 0.45) { const u = k / 0.45; f.armR.rotation.x = lerp(0.2, 2.7, u); f.armR.rotation.z = lerp(0, -0.5, u); f.torso.rotation.y = lerp(0, -0.55, u); f.armL.rotation.x = lerp(-0.3, -1.2, u); }
  else { const u = (k - 0.45) / 0.55; f.armR.rotation.x = lerp(2.7, -1.5, Math.min(1, u * 1.6)); f.armR.rotation.z = lerp(-0.5, 0, u); f.torso.rotation.y = lerp(-0.55, 0.5, Math.min(1, u * 1.4)); f.armL.rotation.x = lerp(-1.2, 0.3, u); f.torso.rotation.x = 0.2 * u; }
}

/** Run cycle: `ph` is the stride phase, `s` 0..1 how fast. */
function runPose(f, ph, s) {
  const sw = Math.sin(ph) * (0.35 + 0.75 * s);
  f.legL.rotation.x = -sw; f.legR.rotation.x = sw;
  f.armL.rotation.x = sw * 0.9 - 0.2; f.armR.rotation.x = -sw * 0.9 - 0.2;
  f.armL.rotation.z = 0.12; f.armR.rotation.z = -0.12;
  f.torso.rotation.x = 0.08 + 0.3 * s; f.root.position.y = Math.abs(Math.cos(ph)) * 0.07 * (0.4 + s);
}

/**
 * Pose a figure for `mode`:
 *  idle (standing, breathing)      ready (fielder's crouch)       run (v in m/s)           crouch (catcher)
 *  stance (batter waiting)         swing (p 0..1.2)               windup (p 0..1)          set (pitcher before the delivery)
 *  throw (p 0..1)                  dive                           catch (arms up)          cheer
 */
export function pose(f, mode, { p = 0, v = 0, dt = 1 / 60, t = 0 } = {}) {
  reset(f);
  f.kind = mode;
  if (mode === 'run' || (mode === 'idle' && v > 0.6)) { f.phase += dt * (6 + v * 1.3); runPose(f, f.phase, clamp(v / 8.5, 0, 1)); return; }
  if (mode === 'idle') { f.armL.rotation.z = 0.1; f.armR.rotation.z = -0.1; f.torso.rotation.x = Math.sin(t * 1.7 + f.phase) * 0.02; return; }
  if (mode === 'ready') {
    f.root.position.y = -0.1; f.legL.rotation.x = -0.35; f.legR.rotation.x = -0.15; f.legL.rotation.z = 0.12; f.legR.rotation.z = -0.12;
    f.torso.rotation.x = 0.4 + Math.sin(t * 2 + f.phase) * 0.03; f.armL.rotation.x = -0.9; f.armR.rotation.x = -0.6; f.armL.rotation.z = 0.15; f.armR.rotation.z = -0.15; return;
  }
  if (mode === 'crouch') {
    f.root.position.y = -0.55; f.legL.rotation.x = -1.3; f.legR.rotation.x = -1.3; f.legL.rotation.z = 0.35; f.legR.rotation.z = -0.35;
    f.torso.rotation.x = 0.3; f.armL.rotation.x = -1.45; f.armR.rotation.x = -0.6; f.armL.rotation.z = 0.1; return;
  }
  if (mode === 'stance') {
    f.legL.rotation.z = 0.16; f.legR.rotation.z = -0.16; f.root.position.y = -0.06; f.legL.rotation.x = -0.2; f.legR.rotation.x = -0.2;
    f.torso.rotation.set(0.12, -0.45, 0); f.armL.rotation.x = -1.15; f.armR.rotation.x = -1.35; f.armL.rotation.z = -0.25; f.armR.rotation.z = -0.1;
    f.bat.visible = true; f.bat.rotation.set(-0.15, 0, 0.5 + Math.sin(t * 5 + f.phase) * 0.04); f.glove.visible = false; return;
  }
  if (mode === 'swing') {
    const k = clamp(p, 0, 1.2), u = clamp(k, 0, 1), e = u * u * (3 - 2 * u);
    f.legL.rotation.z = 0.2; f.legR.rotation.z = -0.2; f.legL.rotation.x = lerp(-0.2, -0.5, e); f.root.position.y = -0.06;
    f.torso.rotation.set(0.12, lerp(-0.45, 1.25, e), 0); f.armL.rotation.x = -1.2; f.armR.rotation.x = -1.3; f.armL.rotation.z = -0.25; f.armR.rotation.z = -0.1;
    f.bat.visible = true; f.bat.rotation.set(-0.15, 0, lerp(0.5, -1.55, e)); f.glove.visible = false; return;
  }
  if (mode === 'set') {
    f.legL.rotation.z = 0.08; f.legR.rotation.z = -0.08; f.torso.rotation.x = 0.15; f.armL.rotation.x = -1.0; f.armR.rotation.x = -1.0; f.armL.rotation.z = -0.3; f.armR.rotation.z = 0.3; return;
  }
  if (mode === 'windup') {
    const k = clamp(p, 0, 1.25), lift = Math.sin(Math.PI * clamp(k / 0.75, 0, 1));
    f.legL.rotation.x = -1.35 * lift; f.root.position.y = 0.04 * lift; f.torso.rotation.x = lerp(-0.1, 0.3, clamp((k - 0.6) / 0.4, 0, 1));
    if (k < 0.5) { f.armL.rotation.x = -1.0; f.armR.rotation.x = -1.0 + 0.6 * k; f.armL.rotation.z = -0.3; f.armR.rotation.z = 0.3; }
    else throwArm(f, (k - 0.5) / 0.55);
    return;
  }
  if (mode === 'throw') { f.legL.rotation.x = -0.5 * Math.sin(Math.PI * clamp(p, 0, 1)); f.torso.rotation.x = 0.1; throwArm(f, p); return; }
  if (mode === 'dive') { f.root.rotation.x = 1.35; f.root.position.y = 0.3; f.armL.rotation.x = -2.8; f.armR.rotation.x = -2.8; f.armL.rotation.z = 0.2; f.armR.rotation.z = -0.2; return; }
  if (mode === 'catch') { f.armL.rotation.x = -2.9; f.armR.rotation.x = -2.9; f.armL.rotation.z = 0.15; f.armR.rotation.z = -0.15; f.torso.rotation.x = -0.1; return; }
  if (mode === 'cheer') { const w = Math.sin(t * 9 + f.phase) * 0.3; f.armL.rotation.x = -2.9 + w; f.armR.rotation.x = -2.9 - w; f.root.position.y = Math.abs(Math.sin(t * 7 + f.phase)) * 0.12; return; }
}

/** The ball (drawn a little oversized so it can be followed from the stands), its shadow and a short trail. `seen` is a faint copy drawn
 * only where something is in front of the ball: behind the plate, the catcher is in front of a low pitch. */
export function buildBall() {
  const group = new THREE.Group();
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x555555 }));
  const stitch = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.008, 4, 14), new THREE.MeshBasicMaterial({ color: 0xc23a2e })); stitch.rotation.y = 1.2; ball.add(stitch);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.22, 12), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  const N = 18, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); tg.setAttribute('color', new THREE.BufferAttribute(col, 3)); tg.setDrawRange(0, 0);
  const trail = new THREE.Line(tg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false }));
  trail.frustumCulled = false;
  const seen = new THREE.Mesh(ball.geometry, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, depthWrite: false, depthFunc: THREE.GreaterDepth }));
  seen.visible = false;
  group.add(ball, shadow, trail, seen);
  const hist = [];
  return {
    group, ball, shadow, trail, seen, N,
    set(x, y, z, shadowY = 0.03) { ball.position.set(x, y, z); seen.position.set(x, y, z); shadow.position.set(x, shadowY, z); shadow.scale.setScalar(clamp(1.3 - y * 0.03, 0.4, 1.2)); shadow.material.opacity = clamp(0.4 - y * 0.012, 0.1, 0.4); },
    pushTrail(x, y, z) {
      hist.push(x, y, z); if (hist.length > N * 3) hist.splice(0, 3);
      const n = hist.length / 3; for (let i = 0; i < n; i++) { pos[i * 3] = hist[i * 3]; pos[i * 3 + 1] = hist[i * 3 + 1]; pos[i * 3 + 2] = hist[i * 3 + 2]; const k = (i + 1) / n; col[i * 3] = k; col[i * 3 + 1] = k; col[i * 3 + 2] = k * 0.9; }
      tg.attributes.position.needsUpdate = true; tg.attributes.color.needsUpdate = true; tg.setDrawRange(0, n);
    },
    clearTrail() { hist.length = 0; tg.setDrawRange(0, 0); },
  };
}
