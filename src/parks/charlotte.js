// Crown Field, Charlotte: the first park built to its own plan. A roofed two-deck stand round the infield, a low open
// outfield (lawn, and a small bleacher in right), and Uptown beyond it as it looks from home plate, with the crowned
// tower as the landmark. Real places drawn as simple shapes: no names, no logos. Positive phi is toward right field.
//
// Everything that does not move is merged by material, so the whole park is a handful of draw calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { forkRng } from '@prime-time/engine/core/rng.js';
import { wallR, wallH, polar } from '../wall.js';

const TAU = Math.PI * 2, DEG = Math.PI / 180;
const hexs = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

// ------------------------------------------------------------ many shapes, one mesh
class Batch {
  constructor() { this.pos = []; this.col = []; this.uv = []; this.c = new THREE.Color(); }
  /** Add a geometry (it is used up) in one colour. `uv` scales its texture coordinates. */
  add(geo, color, uv) {
    const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position.array, t = g.attributes.uv?.array;
    this.c.setHex(color);
    for (let i = 0; i < p.length / 3; i++) {
      this.pos.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); this.col.push(this.c.r, this.c.g, this.c.b);
      this.uv.push((t ? t[i * 2] : 0) * (uv ? uv[0] : 1), (t ? t[i * 2 + 1] : 0) * (uv ? uv[1] : 1));
    }
    if (g !== geo) g.dispose(); geo.dispose();
  }
  quad(a, b, c, d, color) {
    this.c.setHex(color);
    for (const v of [a, b, c, a, c, d]) { this.pos.push(...v); this.col.push(this.c.r, this.c.g, this.c.b); this.uv.push(0, 0); }
  }
  mesh(material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeVertexNormals(); return new THREE.Mesh(g, material);
  }
}
const lambert = () => new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
const box = (w, h, d, x, y, z, yaw = 0) => new THREE.BoxGeometry(w, h, d).rotateY(yaw).translate(x, y, z);

// ------------------------------------------------------------ the seating: where it is, so the steps and the crowd agree
const STEP = 3;
/** Each block of seats: the arc it covers, how far behind the wall it starts, its depth, its front height and how steeply it climbs. */
const BLOCKS = [
  { id: 'lowerR', from: 48, to: 180, back: 2.2, depth: 10, rows: 9, y: (h) => h + 0.9, rise: 0.55, share: 0.3 },
  { id: 'lowerL', from: -180, to: -48, back: 2.2, depth: 10, rows: 9, y: (h) => h + 0.9, rise: 0.55, share: 0.3 },
  { id: 'upperR', from: 105, to: 180, back: 13.5, depth: 8, rows: 6, y: () => 9.6, rise: 0.75, share: 0.09 },
  { id: 'upperL', from: -180, to: -105, back: 13.5, depth: 8, rows: 6, y: () => 9.6, rise: 0.75, share: 0.09 },
  { id: 'right', from: 15, to: 45, back: 4, depth: 8, rows: 7, y: (h) => h - 0.4, rise: 0.55, share: 0.14 },
  { id: 'lawn', from: -48, to: 12, back: 3.5, depth: 11, rows: 1, y: () => 1.6, rise: 0.3, share: 0.08, lawn: true },
];
/** The place of a seat `u` (0..1) of the way back in a block at direction `phi`. */
function seatAt(park, b, phi, u) {
  const r = wallR(park, phi) + b.back + u * b.depth, row = b.lawn ? u : (Math.floor(u * b.rows) + 1) / b.rows;
  const [x, z] = polar(r, phi);
  return { x, z, y: b.y(wallH(park, phi)) + row * b.depth * b.rise };
}
/** A random seat in the park, for the crowd. */
export function seat(park, rnd) {
  let pick = rnd(), b = BLOCKS[0];
  for (const q of BLOCKS) { b = q; if ((pick -= q.share) < 0) break; }
  const phi = b.from + rnd() * (b.to - b.from), p = seatAt(park, b, phi, 0.05 + rnd() * 0.9);
  if (b.lawn) p.y -= 0.35;                                             // sitting on the grass
  return { ...p, phi };
}

function stands(park) {
  const L = park.look, s = new Batch(), seatA = L.stands, seatB = new THREE.Color(L.stands).offsetHSL(0, 0, -0.07).getHex(), aisle = 0xb9bcc2, brick = 0x8a4b3c, steel = 0x3a404a;
  for (const b of BLOCKS) {
    const arcs = Math.max(1, Math.round((b.to - b.from) / STEP)), da = (b.to - b.from) / arcs;
    for (let i = 0; i < arcs; i++) {
      const p0 = b.from + i * da, p1 = p0 + da;
      const at = (phi, u, y) => { const [x, z] = polar(wallR(park, phi) + b.back + u * b.depth, phi); return [x, y ?? b.y(wallH(park, phi)) + u * b.depth * b.rise, z]; };
      if (b.lawn) { s.quad(at(p0, 0), at(p1, 0), at(p1, 1), at(p0, 1), i % 2 ? L.grass : L.grass2); }
      else for (let k = 0; k < b.rows; k++) {
        const u0 = k / b.rows, u1 = (k + 1) / b.rows, y = (phi) => b.y(wallH(park, phi)) + u1 * b.depth * b.rise, low = (phi) => y(phi) - b.depth * b.rise / b.rows;
        const colour = i % 7 === 3 ? aisle : k % 2 ? seatA : seatB;
        s.quad(at(p0, u0, low(p0)), at(p1, u0, low(p1)), at(p1, u0, y(p1)), at(p0, u0, y(p0)), seatB);     // the riser
        s.quad(at(p0, u0, y(p0)), at(p1, u0, y(p1)), at(p1, u1, y(p1)), at(p0, u1, y(p0)), colour);          // the step
      }
      // the front face down to the ground (brick under the upper deck and the outfield seats) and the back wall
      const front = (phi) => b.y(wallH(park, phi)), back = (phi) => front(phi) + b.depth * b.rise;
      const base = b.id.startsWith('upper') ? () => 7.2 : () => 0;
      s.quad(at(p0, 0, base(p0)), at(p1, 0, base(p1)), at(p1, 0, front(p1)), at(p0, 0, front(p0)), b.id.startsWith('upper') ? steel : brick);
      if (!b.lawn) s.quad(at(p0, 1, 0), at(p1, 1, 0), at(p1, 1, back(p1) + 1), at(p0, 1, back(p0) + 1), brick);
      // a rail along the back of the lawn
      else s.quad(at(p0, 1, back(p0)), at(p1, 1, back(p1)), at(p1, 1, back(p1) + 1.1), at(p0, 1, back(p0) + 1.1), steel);
    }
  }
  // the roof over the upper deck, on posts, with a light lip along its front edge
  for (const side of [-1, 1]) for (let p = 114; p < 180; p += 6) {
    const a = side * p, c = side * (p + 6);
    const at = (phi, out, y) => { const [x, z] = polar(wallR(park, phi) + out, phi); return [x, y, z]; };
    s.quad(at(a, 14.5, 16.4), at(c, 14.5, 16.4), at(c, 23, 18.6), at(a, 23, 18.6), L.wall);
    s.quad(at(a, 14.5, 15.9), at(c, 14.5, 15.9), at(c, 14.5, 16.4), at(a, 14.5, 16.4), L.wallTop);
    const [x, z] = polar(wallR(park, a) + 21.6, a); s.add(box(0.35, 18.2, 0.35, x, 9.1, z), steel);
  }
  return s.mesh(lambert());
}

// ------------------------------------------------------------ the distances painted on the wall, in feet
function markers(park) {
  const spots = [-42, -23, 0, 23, 42], cv = canvas(128 * spots.length, 64), g = cv.getContext('2d');
  g.font = 'bold 46px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = hexs(park.look.wallTop);
  spots.forEach((p, i) => g.fillText(String(Math.round(wallR(park, p) / 0.3048)), 64 + i * 128, 34));
  const pos = [], uv = [], idx = [];
  spots.forEach((p, i) => {
    const h = wallH(park, p), y0 = h * 0.42, y1 = Math.min(h - 0.12, y0 + 1.5), half = 1.9 / wallR(park, p) / DEG;
    for (const [dp, y, u, v] of [[-half, y0, 0, 0], [half, y0, 1, 0], [half, y1, 1, 1], [-half, y1, 0, 1]]) { const [x, z] = polar(wallR(park, p + dp) - 0.14, p + dp); pos.push(x, y, z); uv.push((i + u) / spots.length, v); }
    const k = i * 4; idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, side: THREE.DoubleSide, depthWrite: false }));
}

// ------------------------------------------------------------ light towers
function lights(park, look) {
  const steel = new Batch(), lamps = new Batch(), on = look.lights > 0.3, at = [];
  for (const [phi, back] of [[-146, 26], [-92, 20], [-52, 18], [47, 18], [92, 20], [146, 26]]) {
    const [x, z] = polar(wallR(park, phi) + back, phi), h = 36, yaw = Math.atan2(-x, -20 - z);
    for (const s of [-1, 1]) steel.add(box(0.5, h, 0.5, x + Math.cos(yaw) * s * 1.6, h / 2, z - Math.sin(yaw) * s * 1.6), 0x59636e);
    for (let y = 4; y < h; y += 5) steel.add(box(3.4, 0.25, 0.25, x, y, z, yaw), 0x59636e);
    steel.add(box(10.4, 5.4, 0.5, x, h + 2.4, z, yaw), 0x2c323a);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) {
      const dx = (i - 2) * 1.95, lamp = box(1.4, 1.2, 0.3, dx, h + 0.8 + j * 1.6, 0.35).rotateY(yaw).translate(x, 0, z);
      lamps.add(lamp, on ? 0xfff6d8 : 0xb4bac2);
    }
    at.push(x + Math.sin(yaw), h + 2.4, z + Math.cos(yaw));
  }
  const grp = new THREE.Group();
  grp.add(steel.mesh(lambert()), lamps.mesh(new THREE.MeshBasicMaterial({ vertexColors: true })));
  if (on) {                                                            // a soft glow round each bank
    const cv = canvas(64, 64), g = cv.getContext('2d'), r = g.createRadialGradient(32, 32, 1, 32, 32, 31);
    r.addColorStop(0, 'rgba(255,248,220,0.85)'); r.addColorStop(1, 'rgba(255,248,220,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    grp.add(new THREE.Points(geo, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(cv), size: 26, transparent: true, opacity: look.lights, depthWrite: false, blending: THREE.AdditiveBlending })));
  }
  return grp;
}

// ------------------------------------------------------------ the scoreboard: a line score on steel legs in left-centre
/** A small gold crown, the park's own mark. */
function crownMark(g, x, y, w, h) {
  g.fillStyle = '#f2c94c'; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + h * 0.2); g.lineTo(x + w * 0.25, y + h * 0.6); g.lineTo(x + w * 0.5, y);
  g.lineTo(x + w * 0.75, y + h * 0.6); g.lineTo(x + w, y + h * 0.2); g.lineTo(x + w, y + h); g.closePath(); g.fill();
}
function scoreboard(park, home, away) {
  const W = 1024, H = 480, cv = canvas(W, H), tex = new THREE.CanvasTexture(cv), g = cv.getContext('2d'); tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  const PHI = -24, r = wallR(park, PHI) + 30, [x, z] = polar(r, PHI), w = 32, h = 15, y = 16;
  const group = new THREE.Group(); group.position.set(x, 0, z); group.rotation.y = Math.atan2(-x, -z);
  const frame = new Batch();
  frame.add(box(w + 1.6, h + 1.6, 1.2, 0, y, -0.7), park.look.wall);
  frame.add(box(w + 2.4, 0.6, 2, 0, y + h / 2 + 1.1, -0.7), park.look.wallTop);
  for (const s of [-1, 1]) frame.add(box(1.4, y - h / 2, 1.4, s * w * 0.32, (y - h / 2) / 2, -0.8), 0x3a404a);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, fog: false })); face.position.set(0, y, 0);
  group.add(frame.mesh(lambert()), face);
  const draw = (info = {}) => {
    g.fillStyle = '#0c1016'; g.fillRect(0, 0, W, H);
    g.fillStyle = hexs(park.look.wall); g.fillRect(0, 0, W, 92);
    crownMark(g, 30, 22, 64, 48);
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#ffffff'; g.font = 'bold 54px system-ui,sans-serif'; g.fillText(park.name.toUpperCase(), W / 2 + 30, 66);
    const n = Math.max(info.innings || 3, info.line?.away.length || 0), shown = Math.min(n, 10), first = n - shown;
    const x0 = 210, cw = (W - x0 - 250) / shown, cell = (i) => x0 + cw * (i + 0.5), tot = (i) => W - 200 + i * 75;
    g.font = 'bold 34px system-ui,sans-serif'; g.fillStyle = '#9fb0c4';
    for (let i = 0; i < shown; i++) g.fillText(String(first + i + 1), cell(i), 140);
    ['R', 'H', 'E'].forEach((t, i) => g.fillText(t, tot(i), 140));
    [[away, 'away', 228], [home, 'home', 328]].forEach(([t, k, ty]) => {
      g.fillStyle = hexs(t.colors.primary); g.fillRect(28, ty - 52, 16, 64);
      g.textAlign = 'left'; g.fillStyle = '#f4f0e0'; g.font = 'bold 60px system-ui,sans-serif'; g.fillText(t.abbr, 58, ty); g.textAlign = 'center';
      g.font = 'bold 50px system-ui,sans-serif';
      for (let i = 0; i < shown; i++) { const v = info.line?.[k][first + i]; if (v !== undefined) g.fillText(String(v), cell(i), ty); }
      g.fillStyle = '#ffd04a'; g.font = 'bold 66px system-ui,sans-serif'; g.fillText(String(info[k] ?? 0), tot(0), ty);
      g.fillStyle = '#f4f0e0'; g.font = 'bold 50px system-ui,sans-serif'; g.fillText(String(info.hits?.[k] ?? 0), tot(1), ty); g.fillText(String(info.errors?.[k] ?? 0), tot(2), ty);
    });
    g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(20, 374, W - 40, 3);
    g.fillStyle = '#ffd04a'; g.font = 'bold 44px system-ui,sans-serif'; g.fillText(info.text || 'Welcome to Charlotte', W / 2, 440);
    tex.needsUpdate = true;
  };
  draw();
  return { mesh: group, draw };
}

// ------------------------------------------------------------ Uptown
/** Every tower's height is scaled by this, so the crown stays in the picture on an upright phone. */
const TALL = 0.82;
/** Windows for the towers: `lit` is the night layer. `rows` makes bands of glass; otherwise narrow windows between stone piers. */
const WARM = ['#ffd08a', '#ffc470', '#ffe0a8', '#ffe9c4', '#ffb866'];
function facade(lit, rows) {
  const N = 128, cv = canvas(N, N), g = cv.getContext('2d'), rnd = forkRng(rows ? 21 : 22, 'facade' + (lit ? 'lit' : ''));
  g.fillStyle = lit ? '#000' : rows ? '#e6ecf2' : '#f4efe8'; g.fillRect(0, 0, N, N);
  for (let y = 0; y < N; y += 16) {
    for (let x = 0; x < N; x += 16) {
      const on = rnd() < (rows ? 0.34 : 0.42), tone = rnd();
      g.fillStyle = lit ? (on ? WARM[Math.floor(tone * WARM.length)] : '#000') : tone < 0.3 ? '#a9bdd4' : tone < 0.7 ? '#8298b4' : '#647a98';
      if (rows) g.fillRect(x + 1, y + 4, 14, 10); else g.fillRect(x + 4, y + 2, 8, 12);
    }
    if (!lit) { g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(0, y + (rows ? 14 : 14), N, 2); }   // the floor line
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

/** The air between the park and the city: haze that thickens with distance and at the street, darker bases, and on glass a
 *  little of the sky. The city's materials do their own, so the towers stay crisp instead of washing out in the scene's fog. */
function airy(material, air, sky = 0) {
  material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, air, { uSkyMix: { value: sky } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 at = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nat = instanceMatrix * at;\n#endif\nvAt = (modelMatrix * at).xyz;');
    // depth in layers, with no screen pass: the further back a tower stands, the softer its windows are read
    const soft = 'smoothstep(235.0, 480.0, length(vAt.xz)) * 2.2';
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <map_fragment>', `#ifdef USE_MAP\ndiffuseColor *= texture2D(map, vMapUv, ${soft});\n#endif`)
      .replace('#include <emissivemap_fragment>', `#ifdef USE_EMISSIVEMAP\ntotalEmissiveRadiance *= texture2D(emissiveMap, vEmissiveMapUv, ${soft}).rgb;\n#endif`)
      .replace('#include <common>', '#include <common>\nuniform vec3 uHaze;\nuniform vec3 uSky;\nuniform float uFar;\nuniform float uLow;\nuniform float uSkyMix;\nvarying vec3 vAt;')
      .replace('#include <opaque_fragment>', `outgoingLight *= 0.78 + 0.22 * smoothstep(0.0, 24.0, vAt.y);
outgoingLight = mix(outgoingLight, uSky, uSkyMix * smoothstep(25.0, 135.0, vAt.y));
float away = smoothstep(230.0, 520.0, length(vAt.xz)) * uFar;
float street = (1.0 - smoothstep(0.0, 55.0, vAt.y)) * smoothstep(200.0, 320.0, length(vAt.xz)) * uLow;
outgoingLight = mix(outgoingLight, uHaze, clamp(away + street, 0.0, 0.92));
#include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => 'uptown';
  return material;
}

/** A clump of crowns, lumpy and darker underneath: one tree, drawn many times. `detail` 1 (High) rounds it; 0 is a quarter of the triangles. */
function crownClump(detail) {
  const parts = [[0, 4.6, 0, 3.6], [2.6, 3.4, 0.6, 2.7], [-2.5, 3.6, -0.5, 2.8], [0.6, 6.6, -0.4, 2.5], [-0.8, 3, 2, 2.3]].map(([x, y, z, r], n) => {
    const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = 0.82 + 0.36 * Math.abs(Math.sin(p.getX(i) * 3.1 + p.getY(i) * 5.3 + p.getZ(i) * 4.7 + n)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.9, p.getZ(i) * k); }
    return g.translate(x, y, z);
  });
  const g = mergeGeometries(parts), p = g.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) col.fill(0.5 + 0.55 * Math.min(1, Math.max(0, (p.getY(i) - 1) / 7)), i * 3, i * 3 + 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); parts.forEach((q) => q.dispose());
  return g;
}

function uptown(park, look, tier) {
  const rnd = forkRng(17, 'uptown'), grp = new THREE.Group(), night = look.lights > 0.3;
  const glass = new Batch(), stone = new Batch(), solid = new Batch(), glow = new Batch();
  // how much air there is: a clear day least, the warm evening most
  const [far, low] = look.lights > 0.8 ? [0.34, 0.12] : look.lights > 0.3 ? [0.5, 0.28] : [0.3, 0.14];
  const air = { uHaze: { value: new THREE.Color(look.fog).lerp(new THREE.Color(look.mid), 0.3) }, uSky: { value: new THREE.Color(look.mid) }, uFar: { value: far }, uLow: { value: low } };
  const thick = !!(look.haze || look.rain);                            // fog and rain swallow the city, as they should
  const paint = (params) => airy(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: thick, ...params }), air);
  const lit = night ? glow : solid;                                    // crowns are floodlit after dark
  /** Draw in a tower's own space: x across, y up, z toward home plate. */
  const site = (phi, r) => {
    const [x, z] = polar(r, phi), yaw = Math.atan2(-x, -z);
    const put = (geo) => geo.scale(1, TALL, 1).rotateY(yaw).translate(x, 0, z);
    return {
      block: (batch, w, d, y0, y1, color, dx = 0) => {
        const windowed = batch === glass || batch === stone;
        batch.add(put(new THREE.BoxGeometry(w, y1 - y0, d).translate(dx, (y0 + y1) / 2, 0)), color, windowed ? [w / 26, (y1 - y0) / 34] : undefined);
        if (!windowed) return;
        // relief: a pale pier at each front corner and a parapet round the top, so it reads as a building and not a box
        const trim = new THREE.Color(color).lerp(new THREE.Color(0xffffff), batch === glass ? 0.45 : 0.18).getHex();
        for (const s of [-1, 1]) solid.add(put(new THREE.BoxGeometry(1.5, y1 - y0, 1.5).translate(dx + s * (w / 2 - 0.4), (y0 + y1) / 2, d / 2)), trim);
        solid.add(put(new THREE.BoxGeometry(w + 1.2, 1.4, d + 1.2).translate(dx, y1, 0)), trim);
      },
      cone: (batch, rad, h, seg, color, dx, y, dz = 0) => batch.add(put(new THREE.ConeGeometry(rad, h, seg).rotateY(Math.PI / 4).translate(dx, y + h / 2, dz)), color),
      shape: (batch, geo, color) => batch.add(put(geo), color),
    };
  };
  { // the landmark: pink granite stepping in to a crown of silver spikes
    const t = site(-5, 345), pink = 0xc99c8a, silver = night ? 0xf2f6ff : 0xd5dbe2;
    let y = 0;
    for (const [w, top] of [[36, 98], [31, 114], [25, 126], [19, 136]]) { t.block(stone, w, w, y, top, pink); t.block(solid, w + 1, w + 1, top - 1.2, top, 0xdcc0ae); y = top; }
    for (let i = -3; i <= 3; i++) for (let j = -1; j <= 1; j += 2) {
      const h = 30 - Math.abs(i) * 5;
      t.cone(lit, 1.5, h, 4, silver, i * 2.9, 134, j * 8); t.cone(lit, 1.2, h - 6, 4, silver, j * 8.6, 134, i * 2.6);
    }
    t.block(lit, 11, 11, 136, 144, silver); t.cone(lit, 7, 22, 8, silver, 0, 144);
  }
  { // the flared tower: wider as it rises
    const t = site(-22, 372), tan = 0xbfa98c, gold = night ? 0xffd27a : 0xc9a45a;
    t.block(stone, 22, 20, 0, 90, tan);
    for (const [w, y0, y1] of [[25, 90, 102], [29, 102, 112], [33, 112, 118]]) { t.block(stone, w, w - 3, y0, y1, tan); t.block(lit, w + 0.6, w - 2.4, y1 - 1, y1, gold); }
  }
  { // the church-like tower with a green copper spire, nearer than the rest
    const t = site(-38, 285);
    t.block(stone, 18, 18, 0, 58, 0xb78f7c); t.block(solid, 20, 20, 57, 60, 0xd8c2ac);
    t.cone(solid, 12, 30, 4, 0x4f9a78, 0, 60);
    for (const [dx, dz] of [[-8, 8], [8, 8], [-8, -8], [8, -8]]) t.cone(solid, 2.2, 12, 4, 0x4f9a78, dx, 60, dz);
  }
  { // the slim white apartment tower out to the left
    const t = site(-56, 330);
    t.block(glass, 17, 17, 0, 106, 0xeef2f6); t.block(solid, 19, 19, 106, 108, 0xf4f4f0); t.block(solid, 8, 8, 108, 113, 0xd8dcde);
  }
  { // the brown tower with the rounded top
    const t = site(13, 338), brown = 0x9a6a58;
    t.block(stone, 28, 20, 0, 92, brown);
    t.shape(solid, new THREE.CylinderGeometry(14, 14, 20, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).translate(0, 92, 0), 0xb8907c);
  }
  { // blue glass with a sloping top
    const t = site(25, 362), blue = 0x8fbcd8;
    t.block(glass, 26, 20, 0, 108, blue);
    const wedge = new THREE.BoxGeometry(26, 16, 20), p = wedge.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0 && p.getX(i) < 0) p.setY(i, -7.5);
    t.shape(solid, wedge.translate(0, 116, 0), 0xb4d4e8);
  }
  { // dark glass with two fins and a bar across the top, lit in the home club's plum
    const t = site(37, 345), dark = 0x6080ac, plum = night ? 0xd060c0 : 0x9fb0c8;
    t.block(glass, 28, 22, 0, 122, dark);
    for (const s of [-1, 1]) t.block(lit, 3.2, 20, 122, 142, plum, s * 12.4);
    t.block(lit, 28, 3, 135, 138, plum);
  }
  // the rest of the city, lower, in front and behind
  for (const [phi, r, w, h, color, batch] of [
    [-72, 320, 24, 46, 0xb9b0a4, stone], [-64, 280, 20, 32, 0x8a96a6, glass], [-48, 385, 26, 72, 0x93a9c0, glass], [-31, 330, 20, 76, 0x8c9aac, glass],
    [-14, 300, 24, 42, 0xc0b2a0, stone], [-12, 410, 24, 88, 0x7890ac, glass], [3, 395, 22, 74, 0xaab6c4, glass], [5, 290, 26, 34, 0x9a6250, stone],
    [20, 300, 20, 52, 0xd0c8ba, stone], [31, 295, 24, 38, 0x6a849c, glass], [33, 405, 22, 84, 0xa0b4c8, glass], [46, 300, 26, 58, 0x86a0b8, glass],
    [53, 370, 24, 80, 0xb4aca0, stone], [62, 310, 22, 36, 0x8a5448, stone],
  ]) {
    const t = site(phi + rnd() * 2 - 1, r); t.block(batch, w, w * 0.8, 0, h, color);
    t.block(solid, w * 0.5, w * 0.4, h, h + 4, 0x6c737c); t.block(solid, w * 0.18, w * 0.18, h + 4, h + 6.5, 0x8a929a, w * 0.14);
    if (rnd() < 0.35) t.block(solid, 0.7, 0.7, h + 4, h + 16, 0x59636e, -w * 0.16);
  }
  // a low town between the trees and the towers
  const brick = [0x9a5a46, 0xb07a5c, 0xc8b49a, 0xd8d0c4, 0x8a8f98, 0x7c4a40];
  for (let phi = -80; phi <= 62; phi += 5.2) {
    const t = site(phi + rnd() * 3 - 1.5, 222 + rnd() * 45), w = 12 + rnd() * 13, h = 10 + rnd() * 17, color = brick[Math.floor(rnd() * brick.length)];
    t.block(stone, w, w * 0.7, 0, h, color); t.block(solid, w * 0.35, w * 0.3, h, h + 2, 0x6c737c, (rnd() - 0.5) * w * 0.4);
  }
  // faint shapes behind, for depth
  for (let phi = -82; phi <= 80; phi += 7.4) { const t = site(phi + rnd() * 4 - 2, 480 + rnd() * 50), w = 18 + rnd() * 18; t.block(solid, w, w * 0.7, 0, 30 + rnd() * 62, 0x8392a8); }
  { // the football stadium beyond the right-field corner: a high dark bowl with its own lights
    for (let p = 68; p <= 104; p += 6) {
      const t = site(p, 250);
      t.block(solid, 28, 10, 0, 26, 0x5a6270); t.block(solid, 28, 14, 26, 29, 0x9aa2ac); t.block(lit, 28.2, 10.2, 18, 20, night ? 0x60b0e0 : 0x3a6a94);
      if (p % 12 === 8) { t.block(solid, 1.2, 1.2, 29, 44, 0x59636e); t.block(glow, 9, 1, 43, 47, night ? 0xfff6d8 : 0xb4bac2); }
    }
  }
  const towers = (batch, rows) => {
    const map = facade(false, rows), emi = facade(true, rows);
    const m = airy(new THREE.MeshLambertMaterial({ vertexColors: true, fog: thick, map, emissive: 0xffffff, emissiveMap: emi, emissiveIntensity: look.glass * (look.lights > 0.8 ? 1.05 : 0.85) }), air, rows ? 0.22 : 0.04);
    return batch.mesh(m);
  };
  grp.add(towers(glass, true), towers(stone, false), solid.mesh(paint({})));
  if (glow.pos.length) grp.add(glow.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, fog: thick })));
  // the ground, and the trees of the park across the street
  const ground = new THREE.Mesh(new THREE.CircleGeometry(700, 32), new THREE.MeshLambertMaterial({ color: 0x55624c })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.3; grp.add(ground);
  const n = tier === 'low' ? 80 : 170, trees = new THREE.InstancedMesh(crownClump(tier === 'high' ? 1 : 0), airy(new THREE.MeshLambertMaterial({ vertexColors: true, fog: thick }), air), n);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color(), greens = [0x3a6a36, 0x4a7a3c, 0x2f5c34, 0x5c7c34, 0x46783f];
  for (let i = 0; i < n; i++) {
    const phi = -80 + rnd() * 145, r = wallR(park, Math.max(-45, Math.min(45, phi))) + 42 + rnd() * 90, [x, z] = polar(r, phi), k = 0.7 + rnd() * 0.55;
    M.compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(up, rnd() * TAU), new THREE.Vector3(k, k * (0.8 + rnd() * 0.5), k)); trees.setMatrixAt(i, M);
    c.setHex(greens[Math.floor(rnd() * greens.length)]).offsetHSL(0, 0, (rnd() - 0.5) * 0.06); trees.setColorAt(i, c);
  }
  grp.add(trees);
  return grp;
}

/** What the cameras need to know: how high a landscape screen looks in the sweep (to keep the tower tops), where the crowd
 *  shot looks on each side (left field is lawn and scoreboard), and that the outfield is open. */
const camera = { skyY: 40, cheer: [-64, 30], depthOfField: true };
export const CHARLOTTE = { seat, stands, lights, scoreboard, backdrop: uptown, extras: markers, camera };
