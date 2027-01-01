// The ballpark, drawn with three.js: the turf (painted onto one canvas), the wall following the park's fence, the stands with an
// instanced crowd, the light towers, the scoreboard, the sky for the hour and the weather, and the city beyond the stands.
// Everything is code; nothing is a file. Metres, y up, home plate at the origin, the field toward -z.
import * as THREE from 'three';
import { forkRng } from '@prime-time/engine/core/rng.js';
import { splitFor, sideOf } from '@prime-time/engine/stadium/crowd.js';
import { MOUND_Z, BASE_DIST, BASES, FIELD_POS } from './field.js';
import { wallR, wallH, polar } from './wall.js';
import { CHARLOTTE } from './parks/charlotte.js';
import { BAYFRONT } from './parks/bayfront.js';
import { NORTHSIDE } from './parks/northside.js';
import { RECIPE_PARKS } from './parks/recipes.js';
import { seating, seatIn, boards, markers, lambert } from './parks/kit.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { lookFor } from './look.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hexs = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
const col = (n) => new THREE.Color(n);
const TAU = Math.PI * 2;
export { wallR, wallH };
/** Parks built to their own plan, then every other park from its recipe (src/parks/recipes.js). */
const SIGNATURE = { ...RECIPE_PARKS, crownfield: CHARLOTTE, bayfront: BAYFRONT, northside: NORTHSIDE };
/** Camera settings of a park built to its own plan, or an empty object. */
export const cameraFor = (park) => SIGNATURE[park?.id]?.camera || {};

// ------------------------------------------------------------ canvas helpers
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

const S = 320, CZ = -70;                       // the turf plane: S metres square, centred on z = CZ

/** A park's colours turned up for the screen: greener turf, warmer dirt, a richer wall. The park's own numbers are left alone. */
export function vivid(park) {
  const lift = (c, s, l) => new THREE.Color(c).offsetHSL(0, s, l).getHex(), L = park.look;
  return { ...park, look: { ...L, grass: lift(L.grass, 0.14, 0.04), grass2: lift(L.grass2, 0.15, 0.07), dirt: lift(L.dirt, -0.07, 0.08), wall: lift(L.wall, 0.18, 0.05), stands: lift(L.stands, 0.08, 0.04) } };
}

/** The turf painted from above: foul ground, mown stripes, infield dirt, base paths, chalk, warning track, with the concrete beyond the wall. */
export function paintField(park, px = 6) {
  const W = Math.round(S * px), cv = canvas(W, W), g = cv.getContext('2d'), L = park.look;
  const X = (x) => (x / S + 0.5) * W, Y = (z) => ((z - CZ) / S + 0.5) * W;
  const rnd = forkRng(park.id.length * 977 + park.fence.d[2], 'turf');
  g.fillStyle = '#6d7076'; g.fillRect(0, 0, W, W);                                        // concrete concourse beyond the wall
  const poly = (fn, r) => { g.beginPath(); for (let a = -180; a <= 180; a += 2) { const [x, z] = polar(fn(a) + r, a); a === -180 ? g.moveTo(X(x), Y(z)) : g.lineTo(X(x), Y(z)); } g.closePath(); };
  poly((a) => wallR(park, a), 0); g.fillStyle = hexs(L.dirt); g.fill();                    // the warning track
  poly((a) => wallR(park, a), -4.2); g.fillStyle = hexs(L.grass); g.fill();                // grass inside it
  g.save(); poly((a) => wallR(park, a), -4.2); g.clip();                                   // mown stripes
  g.fillStyle = hexs(L.grass2);
  for (let z = 30; z > -200; z -= 12) g.fillRect(0, Y(z - 6), W, 6 * W / S);
  for (let i = 0; i < 1800 * (px / 6); i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(16,48,16,0.10)' : 'rgba(220,240,160,0.07)'; const q = 1 + rnd() * 3; g.fillRect(rnd() * W, rnd() * W, q, q * 2); }
  g.restore();
  // infield skin: a circle round the mound, a circle round the plate, then the grass inside the diamond
  const disc = (x, z, r, c) => { g.beginPath(); g.arc(X(x), Y(z), r * W / S, 0, TAU); g.fillStyle = c; g.fill(); };
  const dirt = hexs(L.dirt), dirt2 = hexs(L.dirt - 0x0a0806);
  disc(0, MOUND_Z, 28.96, dirt); disc(0, 0, 9.2, dirt);
  const cx = 0, cz = -BASE_DIST * Math.SQRT1_2 * 1, inset = (p, k) => { const dx = cx - p[0], dz = cz - p[1], d = Math.hypot(dx, dz); return [p[0] + dx / d * k, p[1] + dz / d * k]; };
  const quad = [inset(BASES[1], 2.1), inset(BASES[2], 2.1), inset(BASES[3], 2.1), [0, -9.5]];
  g.beginPath(); quad.forEach((p, i) => (i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1])))); g.closePath(); g.fillStyle = hexs(L.grass); g.fill();
  g.save(); g.clip(); g.fillStyle = hexs(L.grass2); for (let z = 0; z > -45; z -= 5) g.fillRect(0, Y(z - 2.5), W, 2.5 * W / S); g.restore();
  for (let i = 1; i <= 3; i++) disc(BASES[i][0], BASES[i][1], 3.3, dirt);                 // bases cut-outs
  disc(0, MOUND_Z, 2.9, dirt2);
  for (let i = 0; i < 6000 * (px / 6); i++) { g.fillStyle = 'rgba(120,90,50,0.10)'; const a = rnd() * TAU, r = Math.sqrt(rnd()) * 28, x = Math.sin(a) * r, z = MOUND_Z - Math.cos(a) * r; g.fillRect(X(x), Y(z), 2, 2); }
  // grain on every patch of dirt: clods, light and dark, and the drag marks a groundskeeper leaves round the plate and the mound
  const grain = (x, z, r, n) => {
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU, d = Math.sqrt(rnd()) * r, q = (0.05 + rnd() * 0.16) * W / S;
      g.fillStyle = rnd() < 0.55 ? 'rgba(70,40,18,0.20)' : 'rgba(255,226,180,0.17)';
      g.fillRect(X(x + Math.sin(a) * d), Y(z + Math.cos(a) * d), q, q);
    }
  };
  grain(0, 0, 9.2, 2600); grain(0, MOUND_Z, 2.9, 300);
  for (let i = 1; i <= 3; i++) grain(BASES[i][0], BASES[i][1], 3.3, 300);
  g.lineWidth = 0.09 * W / S;
  for (const [z, from, to] of [[0, 2.4, 9], [MOUND_Z, 3.4, 8]]) for (let r = from, i = 0; r < to; r += 0.55, i++) { g.strokeStyle = i % 2 ? 'rgba(80,48,22,0.13)' : 'rgba(255,224,176,0.11)'; g.beginPath(); g.arc(X(0), Y(z), r * W / S, 0, TAU); g.stroke(); }
  // chalk: foul lines to the poles, the batter's boxes, the plate area
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 0.13 * W / S;
  for (const s of [-1, 1]) { const e = wallR(park, s * 45); g.beginPath(); g.moveTo(X(0), Y(0)); g.lineTo(X(s * e * Math.SQRT1_2), Y(-e * Math.SQRT1_2)); g.stroke(); }
  for (const s of [-1, 1]) { g.strokeRect(X(s * 0.95 - 0.6), Y(-0.9), 1.2 * W / S, 1.8 * W / S); }
  g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 0.1 * W / S;
  g.beginPath(); g.arc(X(0), Y(0), 7.3 * W / S, 0, TAU); g.stroke();
  return cv;
}

// ------------------------------------------------------------ strips and rings
function ribbon(points) {       // [{a:[x,y,z], b:[x,y,z]}] -> a triangle strip
  const pos = [], idx = [];
  points.forEach((p, i) => { pos.push(...p.a, ...p.b); if (i) { const k = (i - 1) * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

function buildWall(park, rich) {
  const grp = new THREE.Group(), L = park.look, STEP = 3, a = [], top = [], pad = [];
  for (let p = -180; p <= 180; p += STEP) {
    const r = wallR(park, p), h = wallH(park, p), [x, z] = polar(r, p);
    a.push({ a: [x, 0, z], b: [x, h, z] }); top.push({ a: [x, h, z], b: [x, h + (rich ? 0.34 : 0.28), z] });
    const [x2, z2] = polar(r - 0.06, p); pad.push({ a: [x2, 0, z2], b: [x2, Math.min(h, 0.3), z2] });
  }
  const dbl = (c, extra = {}) => new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide, ...extra });
  grp.add(new THREE.Mesh(ribbon(a), dbl(L.wall)), new THREE.Mesh(ribbon(top), dbl(L.wallTop)));
  if (rich) grp.add(new THREE.Mesh(ribbon(pad), dbl(new THREE.Color(L.wall).offsetHSL(0, 0, -0.12).getHex())));
  // foul poles: a yellow pole at each line, taller than the wall
  for (const s of [-1, 1]) { const [x, z] = polar(wallR(park, s * 45), s * 45), h = wallH(park, s * 45); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 14, 6), new THREE.MeshLambertMaterial({ color: 0xf6d02a })); m.position.set(x, h + 6, z); grp.add(m); }
  // the distance numbers on the wall in a few places
  return grp;
}

// ------------------------------------------------------------ stands and the crowd
function tiersFor(park) { return park.cap > 0.8 ? 3 : park.cap > 0.4 ? 2 : 1; }
function standY(park, phi, tier, r) {          // height of a seat at distance r in this tier
  const h0 = wallH(park, phi), lay = [[2.2, 9, 0.62], [13, 10, 0.7], [26, 9, 0.8]][tier];
  return { y: h0 + 1.3 + tier * 3.4 + (r - (wallR(park, phi) + lay[0])) * lay[2], r0: wallR(park, phi) + lay[0], depth: lay[1] };
}
function buildStands(park) {
  const grp = new THREE.Group(), n = tiersFor(park), mat = new THREE.MeshLambertMaterial({ color: park.look.stands, side: THREE.DoubleSide });
  const dark = new THREE.MeshLambertMaterial({ color: 0x2a2e36, side: THREE.DoubleSide });
  for (let t = 0; t < n; t++) {
    const rows = [], fascia = [];
    for (let p = -180; p <= 180; p += 3) {
      // outfield stands are only built where the park has them: low-capacity parks leave the deep outfield open (a berm)
      const open = park.cap < 0.4 && Math.abs(p) < 38;
      const s0 = standY(park, p, t, 0), r0 = s0.r0, r1 = r0 + s0.depth;
      const [x0, z0] = polar(r0, p), [x1, z1] = polar(r1, p), y0 = standY(park, p, t, r0).y, y1 = open ? y0 : standY(park, p, t, r1).y;
      rows.push({ a: [x0, y0, z0], b: [x1, y1, z1] });
      const [fx, fz] = polar(r0, p); fascia.push({ a: [fx, y0 - 3.2, fz], b: [fx, y0, fz] });
    }
    grp.add(new THREE.Mesh(ribbon(rows), mat), new THREE.Mesh(ribbon(fascia), dark));
  }
  return grp;
}

/** The same tiers as blocks of steps, for Standard and High. A small park's deep outfield is a lawn. */
function blocksFor(park) {
  const n = tiersFor(park), open = park.cap < 0.4, out = [];
  [[2.2, 9, 0.62, 14], [13, 10, 0.7, 13], [26, 9, 0.8, 11]].slice(0, n).forEach(([back, depth, rise, rows], t) => {
    const b = { back, depth, rise, rows, y: (h) => h + 1.3 + t * 3.4, share: 1 / n };
    if (!open) out.push({ ...b, id: t ? 'upper' + t : 'lower', from: -180, to: 180 });
    else out.push({ ...b, id: 'lower' + t, from: 38, to: 180, share: 0.42 / n }, { ...b, id: 'lowerL' + t, from: -180, to: -38, share: 0.42 / n }, { ...b, id: 'lawn' + t, from: -38, to: 38, rows: 1, rise: 0.25, lawn: true, share: 0.16 / n });
  });
  return out;
}
/** Sponsors along the outfield wall, and on the front of the second deck where there is one. */
function buildBoards(park, own) {
  const marks = [-42, -23, 0, 23, 42], tall = (h) => Math.min(h - 0.15, 2.1), low = (h) => Math.min(h - 0.15, 1.5);
  const runs = [{ from: -44.5, to: 44.5, back: -0.12, y0: () => 0.32, y1: tall, skip: marks }, { from: 46, to: 128, back: -0.12, y0: () => 0.32, y1: low }, { from: -128, to: -46, back: -0.12, y0: () => 0.32, y1: low }];
  if (!own && tiersFor(park) > 1) runs.push({ from: -180, to: 180, back: 12.85, y0: (h) => h + 2.7, y1: (h) => h + 4.5 });
  return boards(park, own?.boards ?? runs);
}

/** A random seat in the tiers of a park drawn from its numbers. */
function anySeat(park, tiers, rnd) {
  let phi, t, tries = 0;
  do { phi = (rnd() * 2 - 1) * 180; t = Math.min(tiers - 1, Math.floor(rnd() * tiers)); tries++; } while (park.cap < 0.4 && Math.abs(phi) < 38 && tries < 8);
  const s = standY(park, phi, t, 0), r = s.r0 + 0.8 + rnd() * (s.depth - 1.4), open = park.cap < 0.4 && Math.abs(phi) < 38;
  const [x, z] = polar(r, phi);
  return { x, z, phi, y: open ? s.y : standY(park, phi, t, r).y };
}
const CROWD_COUNT = { low: 1400, standard: 4800, high: 11000 };
/** One spectator. Low is a single box. Standard adds a head on the shoulders; High adds arms too. `aSkin` marks what is skin. */
function spectator(tier) {
  const part = (g, skin) => { g.setAttribute('aSkin', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(skin), 1)); return g; };
  const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  if (tier === 'low') return part(box(0.46, 0.8, 0.36, 0, 0.4, 0), 0);
  const torso = box(0.44, 0.62, 0.3, 0, 0.36, 0), p = torso.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.3) p.setX(i, p.getX(i) * 0.72);      // shoulders wider than the waist
  const parts = [part(torso, 0), part(box(0.25, 0.27, 0.25, 0, 0.84, 0), 1)];
  if (tier === 'high') for (const s of [-1, 1]) parts.push(part(box(0.11, 0.46, 0.13, s * 0.28, 0.4, 0.02), 0));
  const g = mergeGeometries(parts); parts.forEach((q) => q.dispose()); return g;
}
function buildCrowd(park, tier, home, away, rnd, seat) {
  const n = Math.max(240, Math.round((CROWD_COUNT[tier] || 4200) * park.cap)), tiers = tiersFor(park);
  const geo = spectator(tier);
  const side = new Float32Array(n), phase = new Float32Array(n), ang = new Float32Array(n);
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const uni = { uMood: { value: new THREE.Vector3() }, uTime: { value: 0 }, uWave: { value: -9 } };
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uMood = uni.uMood; sh.uniforms.uTime = uni.uTime; sh.uniforms.uWave = uni.uWave;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSkin; attribute float aSide; attribute float aPhase; attribute float aAng; uniform vec3 uMood; uniform float uTime; uniform float uWave;')
      .replace('#include <color_vertex>', `#include <color_vertex>
        if (aSkin > 0.5) { vColor.rgb = mix(vec3(0.72, 0.45, 0.28), vec3(0.16, 0.08, 0.045), fract(aPhase * 7.31)); }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float m = aSide < 0.5 ? uMood.z : (aSide < 1.5 ? uMood.x : uMood.y);
        float up = max(m, 0.0) * abs(sin(uTime * 7.0 + aPhase)) * 0.34;
        float down = min(m, 0.0) * 0.14;
        float dw = abs(mod(aAng - uWave + 3.14159, 6.28318) - 3.14159);
        float wave = max(0.0, 1.0 - dw * 5.0) * 0.55;
        transformed.y += (position.y > 0.5 ? 1.0 : 0.35) * (up + down + wave);`);
  };
  const mesh = new THREE.InstancedMesh(geo, mat, n);
  const split = splitFor({ homeId: home.id, aId: home.id, bId: away.id });
  const tmp = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1), c = new THREE.Color();
  const neutrals = [0x8a93a0, 0xb0b6bf, 0x5f7a96, 0xa86a5a, 0xd9d2c0, 0x6a8a6a, 0x3c4452, 0xc9a45a];
  const upAxis = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) {
    const { x, y, z, phi } = seat ? seat(park, rnd) : anySeat(park, tiers, rnd);
    q.setFromAxisAngle(upAxis, Math.atan2(-x, -(z + 20)));
    pos.set(x, y + 0.05, z); tmp.compose(pos, q, sc); mesh.setMatrixAt(i, tmp);
    const sd = sideOf(rnd(), split); side[i] = sd; phase[i] = rnd() * TAU; ang[i] = phi * Math.PI / 180;
    if (sd === 1) c.setHex(rnd() < 0.55 ? home.colors.primary : home.colors.secondary); else if (sd === 2) c.setHex(rnd() < 0.55 ? away.colors.primary : away.colors.secondary); else c.setHex(neutrals[(rnd() * neutrals.length) | 0]);
    c.offsetHSL(0, 0, (rnd() - 0.5) * 0.08); mesh.setColorAt(i, c);
  }
  geo.setAttribute('aSide', new THREE.InstancedBufferAttribute(side, 1)); geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phase, 1)); geo.setAttribute('aAng', new THREE.InstancedBufferAttribute(ang, 1));
  mesh.frustumCulled = false;
  return { mesh, uni, count: n };
}

// ------------------------------------------------------------ light towers, the scoreboard, the plate and bases
function buildLights(park, look) {
  const grp = new THREE.Group(), on = look.lights, n = park.cap > 0.4 ? 6 : 4;
  const glow = new THREE.MeshBasicMaterial({ color: on > 0.3 ? 0xfff6d8 : 0x9aa0a8 });
  const steel = new THREE.MeshLambertMaterial({ color: 0x5a6068 });
  const spots = [-135, -95, -50, 50, 95, 135, -165, 165].slice(0, n);
  for (const p of spots) {
    const r = wallR(park, p) + (park.cap > 0.4 ? 34 : 18), [x, z] = polar(r, p), h = 34;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.8, h, 6), steel); pole.position.set(x, h / 2, z); grp.add(pole);
    const bank = new THREE.Mesh(new THREE.BoxGeometry(9, 5, 0.6), glow); bank.position.set(x, h + 1, z); bank.lookAt(0, h * 0.4, -20); grp.add(bank);
  }
  return grp;
}

function buildScoreboard(park, home, away) {
  const cv = canvas(512, 224), tex = new THREE.CanvasTexture(cv), g = cv.getContext('2d'); tex.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(new THREE.BoxGeometry(24, 10.5, 0.8), [0, 0, 0, 0, new THREE.MeshBasicMaterial({ map: tex }), new THREE.MeshLambertMaterial({ color: 0x22262c })].map((m) => m || new THREE.MeshLambertMaterial({ color: 0x22262c })));
  const R = wallR(park, 0) + 7, hh = wallH(park, 0);
  board.position.set(0, hh + 11.5, -R); board.rotation.y = 0; board.lookAt(0, hh + 11.5, 0);   // over the heads of the front rows board.rotateY(0);
  const draw = (info = {}) => {
    g.fillStyle = '#0b0f14'; g.fillRect(0, 0, 512, 224);
    g.fillStyle = '#' + (park.look.wallTop >>> 0).toString(16).padStart(6, '0'); g.fillRect(0, 0, 512, 26);
    g.fillStyle = '#10151c'; g.font = 'bold 20px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText(`${park.name} · ${park.city}`.toUpperCase(), 256, 20);
    g.textAlign = 'left'; g.font = 'bold 40px system-ui,sans-serif';
    const row = (y, t, r, c) => { g.fillStyle = '#' + (c >>> 0).toString(16).padStart(6, '0'); g.fillRect(20, y - 34, 12, 40); g.fillStyle = '#f4f0e0'; g.fillText(t.abbr, 44, y); g.textAlign = 'right'; g.fillStyle = '#ffd04a'; g.fillText(String(r ?? 0), 480, y); g.textAlign = 'left'; };
    row(88, away, info.away, away.colors.primary); row(140, home, info.home, home.colors.primary);
    g.fillStyle = '#9fb0c4'; g.font = '24px system-ui,sans-serif'; g.fillText(info.text || 'Welcome to the ballpark', 20, 196);
    tex.needsUpdate = true;
  };
  draw();
  return { mesh: board, draw };
}

function buildDiamond(park) {
  const grp = new THREE.Group(), white = new THREE.MeshLambertMaterial({ color: 0xffffff });
  for (let i = 1; i <= 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.38), white); b.position.set(BASES[i][0], 0.05, BASES[i][1]); b.rotation.y = Math.PI / 4; grp.add(b); }
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.06, 5), white); plate.position.set(0, 0.03, 0); plate.rotation.y = Math.PI / 5; grp.add(plate);
  const rubber = new THREE.Mesh(new THREE.BoxGeometry(0.61, 0.05, 0.15), white); rubber.position.set(0, 0.28, MOUND_Z); grp.add(rubber);
  const mound = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.2, 0.26, 20), new THREE.MeshLambertMaterial({ color: park.look.dirt - 0x0a0806 })); mound.position.set(0, 0.12, MOUND_Z); grp.add(mound);
  // dugouts and the backstop
  const conc = new THREE.MeshLambertMaterial({ color: 0x59606a });
  for (const s of [-1, 1]) { const d = new THREE.Mesh(new THREE.BoxGeometry(12, 1.5, 2.6), conc); d.position.set(s * 20, 0.55, 8); grp.add(d); const roof = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.2, 3), new THREE.MeshLambertMaterial({ color: park.look.wall })); roof.position.set(s * 20, 2.0, 8); grp.add(roof); }
  const net = new THREE.Mesh(new THREE.PlaneGeometry(26, 9), new THREE.MeshBasicMaterial({ color: 0x0a0a0a, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })); net.position.set(0, 4.5, 23); grp.add(net);
  return grp;
}

// ------------------------------------------------------------ the sky: gradient, sun or moon, stars, clouds
export function buildSky(look) {
  const grp = new THREE.Group();
  const cv = canvas(8, 256), g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, hexs(look.top)); gr.addColorStop(0.55, hexs(look.mid)); gr.addColorStop(0.92, hexs(look.horizon)); gr.addColorStop(1, hexs(look.skyLow));
  g.fillStyle = gr; g.fillRect(0, 0, 8, 256);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 16), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false })); dome.rotation.y = 0;
  dome.scale.y = 0.8; grp.add(dome);
  if (look.bodyR > 0) {
    // the sun or moon: a bright heart that melts into its own glow, so its edge is never a hard circle
    const bc = canvas(128, 128), bg = bc.getContext('2d'), bgr = bg.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [at, a] of [[0, 1], [0.2, 1], [0.27, 0.62], [0.36, 0.28], [0.6, 0.09], [1, 0]]) bgr.addColorStop(at, `rgba(255,255,255,${a})`);
    bg.fillStyle = bgr; bg.fillRect(0, 0, 128, 128);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(look.bodyR * 11, look.bodyR * 11), new THREE.MeshBasicMaterial({ color: look.body, map: new THREE.CanvasTexture(bc), transparent: true, fog: false, depthWrite: false }));
    m.position.set(...look.bodyAt); m.lookAt(0, 0, 0); grp.add(m);
  }
  if (look.stars > 0.05) {
    const rnd = forkRng(7, 'stars'), n = 380, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const a = rnd() * TAU, e = 0.12 + rnd() * 1.2, r = 850; pos[i * 3] = Math.cos(a) * Math.cos(e) * r; pos[i * 3 + 1] = Math.sin(e) * r; pos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    grp.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 2.4, sizeAttenuation: false, transparent: true, opacity: look.stars, fog: false, depthWrite: false })));
  }
  // clouds: soft white planes
  const rnd = forkRng(11, 'cloud'), cc = canvas(128, 64), cg = cc.getContext('2d'), rg = cg.createRadialGradient(64, 32, 2, 64, 32, 60);
  rg.addColorStop(0, 'rgba(255,255,255,0.9)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); cg.fillStyle = rg; cg.fillRect(0, 0, 128, 64);
  const ct = new THREE.CanvasTexture(cc), clouds = [], n = Math.round(6 + look.cloud * 18);
  const tint = look.cloud > 0.8 ? 0x8d949c : look.lights > 0.6 ? 0x3a4660 : look.lights > 0.1 ? 0xf0b8a0 : 0xffffff;
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(260 + rnd() * 280, 80 + rnd() * 60), new THREE.MeshBasicMaterial({ map: ct, color: tint, transparent: true, opacity: 0.35 + 0.5 * look.cloud, fog: false, depthWrite: false }));
    const a = rnd() * TAU, r = 700; m.position.set(Math.cos(a) * r, 150 + rnd() * 260, Math.sin(a) * r); m.lookAt(0, 0, 0); m.userData.a = a; m.userData.sp = 0.0006 + rnd() * 0.0008; m.userData.y = m.position.y; clouds.push(m); grp.add(m);
  }
  return { group: grp, update(now) { for (const c of clouds) { const a = c.userData.a + now * 0.001 * c.userData.sp * 9; c.position.set(Math.cos(a) * 700, c.userData.y, Math.sin(a) * 700); c.lookAt(0, 0, 0); } } };
}

// ------------------------------------------------------------ rain
export function buildRain(tier) {
  const n = tier === 'low' ? 500 : 1300, pos = new Float32Array(n * 6), seed = new Float32Array(n * 3), rnd = forkRng(5, 'rain');
  for (let i = 0; i < n; i++) { seed[i * 3] = (rnd() - 0.5) * 70; seed[i * 3 + 1] = rnd() * 36; seed[i * 3 + 2] = (rnd() - 0.5) * 70; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xc8d4e4, transparent: true, opacity: 0.45, depthWrite: false, fog: false }));
  lines.frustumCulled = false;
  return {
    group: lines,
    /** Keep the shower round the camera; `t` is seconds. */
    update(t, cam) {
      for (let i = 0; i < n; i++) {
        const y = (seed[i * 3 + 1] - t * 24 + 3600) % 36, x = seed[i * 3] + cam.x, z = seed[i * 3 + 2] + cam.z, o = i * 6;
        pos[o] = x; pos[o + 1] = y + cam.y - 10; pos[o + 2] = z; pos[o + 3] = x - 0.12; pos[o + 4] = y + cam.y - 10 + 0.9; pos[o + 5] = z;
      }
      g.attributes.position.needsUpdate = true;
    },
  };
}

// ------------------------------------------------------------ the city beyond the stands
function windowTex(lit) {
  const cv = canvas(32, 64), g = cv.getContext('2d'); g.fillStyle = lit ? '#000' : '#7f93aa'; g.fillRect(0, 0, 32, 64);
  const rnd = forkRng(lit ? 3 : 4, 'win');
  for (let y = 3; y < 62; y += 6) for (let x = 3; x < 30; x += 6) { g.fillStyle = lit ? (rnd() < 0.55 ? '#ffe9a8' : '#000') : (rnd() < 0.5 ? '#a8bccf' : '#5e7088'); g.fillRect(x, y, 3, 4); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
export function buildSkyline(style, look, rnd) {
  const grp = new THREE.Group(), map = windowTex(false), emi = windowTex(true);
  const lamb = (c) => new THREE.MeshLambertMaterial({ color: c });
  const glass = (c) => { const m = new THREE.MeshLambertMaterial({ color: c, map: map.clone(), emissive: 0xffffff, emissiveMap: emi.clone(), emissiveIntensity: look.glass * 0.9 }); return m; };
  const add = (m, x, y, z) => { m.position.set(x, y, z); grp.add(m); return m; };
  const R = (a, b) => a + rnd() * (b - a);
  const ground = (c, r = 900) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 32), lamb(c)); m.rotation.x = -Math.PI / 2; m.position.y = -0.3; grp.add(m); return m; };
  const tower = (w, h, d, ang, r, c, tex = true) => {
    const mat = tex ? glass(c) : lamb(c); const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    if (tex) { const rep = [Math.max(1, Math.round(w / 6)), Math.max(1, Math.round(h / 12))]; mat.map.repeat.set(...rep); mat.emissiveMap.repeat.set(...rep); }
    m.position.set(Math.sin(ang) * r, h / 2, -Math.cos(ang) * r); m.rotation.y = -ang; grp.add(m); return m;
  };
  const city = (n, lo, hi, a0, a1, r0, r1, pal) => { for (let i = 0; i < n; i++) { const a = R(a0, a1) * Math.PI / 180; tower(R(14, 34), R(lo, hi), R(14, 30), a, R(r0, r1), pal[(rnd() * pal.length) | 0]); } };
  const cone = (r, h, ang, rad, c, seg = 6) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), lamb(c)); m.position.set(Math.sin(ang) * rad, h / 2, -Math.cos(ang) * rad); grp.add(m); return m; };
  const trees = (n, a0, a1, r0, r1, sz = 1) => {
    const im = new THREE.InstancedMesh(new THREE.ConeGeometry(4 * sz, 14 * sz, 6).translate(0, 7 * sz, 0), lamb(0xffffff), n), M = new THREE.Matrix4(), c = new THREE.Color();
    for (let i = 0; i < n; i++) { const a = R(a0, a1) * Math.PI / 180, r = R(r0, r1); M.makeTranslation(Math.sin(a) * r, 0, -Math.cos(a) * r); M.scale(new THREE.Vector3(1, 0.7 + rnd() * 0.8, 1)); im.setMatrixAt(i, M); c.setHex(rnd() < 0.5 ? 0x2a5a30 : 0x366a38).offsetHSL(0, 0, (rnd() - 0.5) * 0.08); im.setColorAt(i, c); }
    grp.add(im);
  };
  const water = (c, a0, a1, r0, r1) => { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 40, 1, (a0 - 90) * Math.PI / 180, (a1 - a0) * Math.PI / 180), new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.y = -0.1; grp.add(m); };
  const steel = 0x8a96a4, pale = 0xcfd6dc, dark = 0x3a4452, brick = 0x8a4a3a, tan = 0xb8a890;
  const hill = (a, r, w, h, c) => { const m = cone(w, h, a * Math.PI / 180, r, c, 10); m.scale.set(1.6, 1, 1); m.rotation.y = -a * Math.PI / 180; return m; };
  const mountains = (n, snow) => { for (let i = 0; i < n; i++) { const a = R(-80, 80) * Math.PI / 180, h = R(90, 190), w = h * R(0.9, 1.4), r = R(520, 640); const m = cone(w, h, a, r, 0x5a6478, 7); if (snow) { const cap = new THREE.Mesh(new THREE.ConeGeometry(w * 0.34, h * 0.34, 7), lamb(0xf4f6fa)); cap.position.set(m.position.x, h * 0.84, m.position.z); grp.add(cap); } } };
  switch (style) {
    case 'metropolis': ground(0x2c3036, 600); city(52, 60, 190, -85, 85, 230, 330, [steel, dark, pale, 0x607890]);
      { const sp = tower(26, 150, 26, 0.08, 270, 0xb8c0c8); add(new THREE.Mesh(new THREE.ConeGeometry(7, 60, 6), lamb(0xc4ccd4)), sp.position.x, 150 + 30, sp.position.z); add(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 40, 4), lamb(0xdddddd)), sp.position.x, 150 + 80, sp.position.z); }
      water(0x2c4a6a, -100, -60, 420, 520); break;
    case 'lakefront': ground(0x3a3e44, 600); city(40, 70, 210, -70, 70, 230, 320, [dark, steel, 0x20262e, 0x5a6a7c]); tower(34, 260, 34, -0.35, 300, 0x20262e); add(new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 50, 4), lamb(0xdddddd)), Math.sin(-0.35) * 300, 285, -Math.cos(-0.35) * 300);
      water(0x4a7aa8, -180, 180, 560, 900); break;
    case 'arch': ground(0x3a4a34, 700); city(26, 30, 90, -80, 80, 250, 330, [tan, brick, steel]);
      { const curve = new THREE.CatmullRomCurve3(Array.from({ length: 21 }, (_, i) => { const u = i / 20, x = (u - 0.5) * 120, y = 190 * (1 - Math.pow(Math.abs(u - 0.5) * 2, 1.7)); return new THREE.Vector3(x, y, 0); })); const arch = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 3.4, 6), new THREE.MeshLambertMaterial({ color: 0xd8dee4, emissive: 0x303844, emissiveIntensity: 0.4 })); arch.position.set(0, 0, -300); grp.add(arch); }
      water(0x4a5a46, -60, 60, 440, 520); break;
    case 'bay': ground(0x3d4a3a, 800); water(0x2a4e72, -180, 180, 330, 900);
      hill(-60, 520, 140, 90, 0x6a6a44); hill(10, 580, 160, 110, 0x5a6a44); hill(75, 540, 150, 80, 0x6a6048);
      for (const k of [-1, 1]) add(new THREE.Mesh(new THREE.BoxGeometry(6, 140, 6), lamb(0xc4401e)), 60 * k + 120, 70, -400);
      { const cb = new THREE.CatmullRomCurve3([new THREE.Vector3(-260, 6, -400), new THREE.Vector3(-70, 120, -400), new THREE.Vector3(180, 6, -400)]); grp.add(new THREE.Mesh(new THREE.TubeGeometry(cb, 30, 1.2, 4), lamb(0xc4401e))); add(new THREE.Mesh(new THREE.BoxGeometry(520, 3, 10), lamb(0x9a3418)), 0, 4, -400); }
      city(14, 50, 120, -85, -40, 260, 320, [pale, steel, 0x6a7a8a]); break;
    case 'peaks': ground(0x4a5a40, 800); mountains(9, true); city(12, 30, 100, -60, 60, 260, 340, [steel, pale, 0x607890]); trees(80, -90, 90, 240, 420); break;
    case 'mesa': ground(0xb89868, 800);
      for (let i = 0; i < 7; i++) { const a = R(-85, 85) * Math.PI / 180, h = R(40, 90), w = R(60, 120), m = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.7, w, h, 8), lamb(i % 2 ? 0xa0583a : 0xb26844)); m.position.set(Math.sin(a) * R(480, 620), h / 2, -Math.cos(a) * R(480, 620)); grp.add(m); }
      city(10, 40, 110, -50, 50, 280, 360, [pale, steel, 0xb88a6a]); break;
    case 'sunbelt': ground(0x4a5a40, 700); city(26, 50, 170, -80, 80, 240, 330, [pale, 0x6a8aa8, steel, 0x3a5a7a]); trees(90, -90, 90, 200, 340, 0.7);
      { const t = new THREE.Mesh(new THREE.CylinderGeometry(7, 4, 30, 8), lamb(0xdddddd)); add(t, 120, 40, -300); add(new THREE.Mesh(new THREE.SphereGeometry(10, 8, 6), lamb(0xdddddd)), 120, 62, -300); } break;
    case 'smalltown': ground(0x4a6a40, 700); city(10, 18, 60, -50, 50, 230, 300, [brick, tan, pale]); trees(110, -90, 90, 170, 380); { add(new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 22, 10), lamb(0xdcdcdc)), -110, 35, -280); add(new THREE.Mesh(new THREE.CylinderGeometry(1.6, 4, 24, 6), lamb(0x888888)), -110, 12, -280); } hill(-30, 480, 150, 60, 0x4c6a44); hill(55, 500, 160, 70, 0x4a6040); break;
    case 'grain': ground(0x8a9a58, 900);
      for (let i = 0; i < 9; i++) { const a = (R(-70, 70) + 0) * Math.PI / 180, r = R(260, 340), h = R(34, 60); const m = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, h, 10), lamb(0xd8d4c8)); m.position.set(Math.sin(a) * r, h / 2, -Math.cos(a) * r); grp.add(m); }
      for (let i = 0; i < 8; i++) { const a = R(-90, 90) * Math.PI / 180, r = R(300, 560); const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.2, 60, 6), lamb(0xeeeeee)); mast.position.set(Math.sin(a) * r, 30, -Math.cos(a) * r); grp.add(mast); for (let k = 0; k < 3; k++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(1, 26, 0.4), lamb(0xf4f4f4)); bl.position.set(mast.position.x, 62, mast.position.z); bl.rotation.z = k * 2.1; grp.add(bl); } }
      city(7, 20, 60, -40, 40, 300, 380, [brick, tan, pale]); break;
    case 'riverbridge': ground(0x42603c, 800); water(0x3a6078, -80, 80, 300, 380); hill(-50, 520, 150, 100, 0x3c5a38); hill(30, 560, 170, 120, 0x35563a); hill(80, 520, 130, 90, 0x3c5a38); trees(120, -90, 90, 200, 420);
      { const b = new THREE.Mesh(new THREE.BoxGeometry(160, 6, 8), lamb(0x5a6a7a)); add(b, 0, 14, -340); for (let i = -3; i <= 3; i++) add(new THREE.Mesh(new THREE.BoxGeometry(1.2, 22, 1.2), lamb(0x3a4a5a)), i * 24, 16, -336); }
      city(14, 25, 80, -45, 30, 280, 340, [brick, tan, steel]); break;
    case 'pines': ground(0x2f4a2e, 800); trees(420, -100, 100, 110, 420, 1.4); hill(-35, 540, 170, 80, 0x2c4a30); hill(40, 560, 170, 95, 0x28442c); break;
    case 'steeple': ground(0x4c6a40, 700); city(8, 14, 36, -50, 50, 230, 300, [brick, tan, 0x9a8a78]); trees(90, -90, 90, 180, 380);
      { add(new THREE.Mesh(new THREE.BoxGeometry(14, 30, 14), lamb(0xd8d0c0)), 70, 15, -260); add(new THREE.Mesh(new THREE.ConeGeometry(8, 34, 4), lamb(0x5a5a64)), 70, 47, -260); add(new THREE.Mesh(new THREE.CylinderGeometry(3, 4, 70, 8), lamb(brick)), -90, 35, -300); } break;
    default: ground(0x4a5a40, 700); city(12, 30, 90, -60, 60, 260, 340, [steel, pale]);
  }
  return grp;
}

// ------------------------------------------------------------ everything together
/**
 * Build a whole ballpark. `opts`: { tier, time, weather, home, away, seed }. Returns { group, look, crowd, board, step(now, dt, mood), rain, dispose }.
 */
/** Which parts of a group throw shadows and which catch them. */
export function shade(obj, cast = true, receive = true) {
  obj.traverse((o) => { if (o.isMesh && !o.material.transparent) { o.castShadow = cast; o.receiveShadow = receive; } });
  return obj;
}
export function buildPark(base, { tier = 'standard', time = 'day', weather = 'clear', home, away, seed = 1 } = {}) {
  const park = vivid(base), rich = tier !== 'low';
  const look = lookFor(time, weather), grp = new THREE.Group(), rnd = forkRng(seed, 'park-view:' + park.id);
  const tex = new THREE.CanvasTexture(paintField(park, tier === 'low' ? 3.5 : tier === 'high' ? 8 : 5.5)); tex.anisotropy = rich ? 16 : 4; tex.colorSpace = THREE.SRGBColorSpace;
  const turf = new THREE.Mesh(new THREE.PlaneGeometry(S, S), new THREE.MeshLambertMaterial({ map: tex })); turf.rotation.x = -Math.PI / 2; turf.position.set(0, 0, CZ); turf.receiveShadow = true; grp.add(turf);
  const own = SIGNATURE[park.id];
  const blocks = !own && rich ? blocksFor(park) : null;
  const stands = own ? own.stands(park) : blocks ? seating(park, blocks).mesh(lambert()) : buildStands(park);
  grp.add(shade(buildWall(park, rich)), shade(stands), shade(buildDiamond(park)), shade(own ? own.lights(park, look) : buildLights(park, look), true, false));
  grp.add(buildBoards(park, own));
  if (!own) grp.add(markers(park));
  const crowd = buildCrowd(park, tier, home, away, rnd, own ? own.seat : blocks && seatIn(blocks)); crowd.mesh.receiveShadow = true; grp.add(crowd.mesh);
  const board = (own ? own.scoreboard : buildScoreboard)(park, home, away); grp.add(shade(board.mesh, true, false));
  const city = own ? own.backdrop(park, look, tier) : buildSkyline(park.skyline, look, rnd); grp.add(city);
  const facing = new THREE.Vector3();
  if (own?.extras) grp.add(own.extras(park));
  const rain = look.rain ? buildRain(tier) : null; if (rain) grp.add(rain.group);
  return {
    group: grp, look, crowd, board, rain,
    step(now, mood, wave, camera) {
      // a camera far out looking back at the plate has the city behind it: do not draw it
      if (camera) { camera.getWorldDirection(facing); city.visible = !(own && facing.z > 0.85 && camera.position.z < -40); }
      crowd.uni.uTime.value = now / 1000; crowd.uni.uMood.value.set(mood.a, mood.b, mood.neutral); crowd.uni.uWave.value = wave ?? -9; },
    dispose() { grp.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (m.map) m.map.dispose(); if (m.emissiveMap) m.emissiveMap.dispose(); m.dispose(); }); }); },
  };
}
export { S as TURF_SIZE };
export { FIELD_POS, clamp };
