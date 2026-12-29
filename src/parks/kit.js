// What parks built to their own plan share: the seating, the distances on the wall, light towers, a line-score board, and the
// pieces of a skyline (hazed materials, windows, trees). A park's own file chooses the numbers and draws its landmarks.
// Positive phi is toward right field. Everything that does not move is merged by material, so a park is a handful of draw calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { forkRng } from '@prime-time/engine/core/rng.js';
import { wallR, wallH, polar } from '../wall.js';

export const TAU = Math.PI * 2, DEG = Math.PI / 180;
export const hexs = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
export function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

// ------------------------------------------------------------ many shapes, one mesh
export class Batch {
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
export const lambert = () => new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
export const box = (w, h, d, x, y, z, yaw = 0) => new THREE.BoxGeometry(w, h, d).rotateY(yaw).translate(x, y, z);

// ------------------------------------------------------------ the seating: where it is, so the steps and the crowd agree
const STEP = 3;
/** The place of a seat `u` (0..1) of the way back in a block at direction `phi`. */
function seatAt(park, b, phi, u) {
  const r = wallR(park, phi) + b.back + u * b.depth, row = b.lawn ? u : (Math.floor(u * b.rows) + 1) / b.rows;
  const [x, z] = polar(r, phi);
  return { x, z, y: b.y(wallH(park, phi)) + row * b.depth * b.rise };
}
/** A random seat in the park, for the crowd. */
export const seatIn = (blocks) => (park, rnd) => {
  let pick = rnd(), b = blocks[0];
  for (const q of blocks) { b = q; if ((pick -= q.share) < 0) break; }
  const phi = b.from + rnd() * (b.to - b.from), p = seatAt(park, b, phi, 0.05 + rnd() * 0.9);
  if (b.lawn) p.y -= 0.35;                                             // sitting on the grass
  return { ...p, phi };
};

/** The blocks of a park as one batch: steps, fronts, backs and the lawn. Add a roof or a facade to it, then take its mesh. */
export function seating(park, blocks) {
  const L = park.look, s = new Batch(), seatA = L.stands, seatB = new THREE.Color(L.stands).offsetHSL(0, 0, -0.07).getHex(), aisle = 0xb9bcc2, brick = 0x8a4b3c, steel = 0x3a404a;
  for (const b of blocks) {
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
  return s;
}

/** A roof on posts over the back of both sides, from `from` degrees round to behind the plate, with a light lip on its front edge. */
export function roof(s, park, { from = 114, inner = 14.5, outer = 23, y = 16.4, rise = 2.2, post = 18.2 } = {}) {
  const L = park.look;
  for (const side of [-1, 1]) for (let p = from; p < 180; p += 6) {
    const a = side * p, c = side * (p + 6);
    const at = (phi, out, y) => { const [x, z] = polar(wallR(park, phi) + out, phi); return [x, y, z]; };
    s.quad(at(a, inner, y), at(c, inner, y), at(c, outer, y + rise), at(a, outer, y + rise), L.wall);
    s.quad(at(a, inner, y - 0.5), at(c, inner, y - 0.5), at(c, inner, y), at(a, inner, y), L.wallTop);
    const [x, z] = polar(wallR(park, a) + outer - 1.4, a); s.add(box(0.35, post, 0.35, x, post / 2, z), 0x3a404a);
  }
}

// ------------------------------------------------------------ the distances painted on the wall, in feet
export function markers(park, spots = [-42, -23, 0, 23, 42]) {
  const cv = canvas(128 * spots.length, 64), g = cv.getContext('2d');
  g.font = 'bold 46px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = hexs(park.look.wallTop);
  spots.forEach((p, i) => g.fillText(String(Math.round(wallR(park, p) / 0.3048)), 64 + i * 128, 34));
  const pos = [], uv = [], idx = [];
  spots.forEach((p, i) => {
    const h = wallH(park, p), y0 = h * 0.42, y1 = Math.min(h - 0.12, y0 + 1.5), half = 1.9 / wallR(park, p) / DEG;
    for (const [dp, y, u, v] of [[-half, y0, 0, 0], [half, y0, 1, 0], [half, y1, 1, 1], [-half, y1, 0, 1]]) { const [x, z] = polar(wallR(park, p + dp) - 0.14, p + dp); pos.push(x, y, z); uv.push((i + u) / spots.length, v); }
    const k = i * 4; idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
}

// ------------------------------------------------------------ ad boards, with sponsors that do not exist
const SPONSORS = [
  ['ZIPPLE SODA', '#d8262f', '#fff'], ['QUORVA MOBILE', '#1347c9', '#fff'], ['BRAMBLE & OAK BANK', '#0f6b45', '#f6e7a8'], ['VELLUMA AIR', '#f4f6fa', '#14306e'],
  ['TINKERBIN TOOLS', '#f2b51d', '#1c1c20'], ['PIPWHISTLE COFFEE', '#4a2a1c', '#ffd9a0'], ['SNAPDOG FRANKS', '#ff6a1f', '#fff'], ['LARKSPUR DAIRY', '#7a3fc0', '#fff'],
];
function sponsorAtlas() {
  const W = 512, H = 96, cv = canvas(W, H * SPONSORS.length), g = cv.getContext('2d');
  SPONSORS.forEach(([name, bg, fg], i) => {
    const y = i * H;
    g.fillStyle = bg; g.fillRect(0, y, W, H); g.fillStyle = fg; g.fillRect(14, y + 10, W - 28, 4); g.fillRect(14, y + H - 14, W - 28, 4);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `italic 900 ${name.length > 14 ? 38 : 48}px system-ui,sans-serif`; g.fillText(name, W / 2, y + H / 2 + 2);
  });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/** A point `back` metres behind the wall as it is drawn: flat pieces between the points every `STEP` degrees. */
function onWall(park, phi, back) {
  const p0 = Math.floor(phi / STEP) * STEP, [ax, az] = polar(wallR(park, p0) + back, p0), [bx, bz] = polar(wallR(park, p0 + STEP) + back, p0 + STEP);
  const [dx, dz] = polar(1, phi), t = (ax * dz - az * dx) / ((bz - az) * dx - (bx - ax) * dz);
  return [ax + (bx - ax) * t, az + (bz - az) * t];
}
/**
 * Runs of boards along arcs, as one mesh. A run is { from, to, back, y0(h), y1(h), skip }: `back` is metres behind the wall
 * (negative is on the field's side), `y0` and `y1` take the wall's height there, and `skip` lists directions to leave bare.
 */
export function boards(park, runs, { width = 7.5 } = {}) {
  const pos = [], uv = [], idx = [], n = SPONSORS.length;
  let next = park.id.length, k = 0;
  for (const run of runs) {
    let p = run.from;
    while (p < run.to - 0.5) {
      const r = wallR(park, p) + run.back, dp = Math.min(run.to - p, width / r / DEG), q = p + dp;
      if (!(run.skip || []).some((s) => s > p - 2.2 && s < q + 2.2)) {
        const row = next++ % n, v1 = 1 - row / n, v0 = 1 - (row + 1) / n, gap = dp * 0.02, from = p + gap, to = q - gap;
        // cut where the wall's own flat pieces meet, so a board lies on the wall round a bend instead of sinking into it
        const cuts = [from];
        for (let c = Math.ceil(from / STEP) * STEP; c < to; c += STEP) if (c > from) cuts.push(c);
        cuts.push(to);
        for (let i = 0; i + 1 < cuts.length; i++) {
          for (const [phi, top] of [[cuts[i], 0], [cuts[i + 1], 0], [cuts[i + 1], 1], [cuts[i], 1]]) {
            const h = wallH(park, phi), [x, z] = onWall(park, phi, run.back);
            pos.push(x, (top ? run.y1 : run.y0)(h), z); uv.push((phi - from) / (to - from), top ? v1 : v0);
          }
          idx.push(k, k + 1, k + 2, k, k + 2, k + 3); k += 4;
        }
      }
      p = q;
    }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: sponsorAtlas(), color: 0xe0e0e0, side: THREE.DoubleSide }));
}

// ------------------------------------------------------------ light towers
/** Lattice towers with a bank of lamps each. `towers` lists [direction, metres behind the wall]. */
export function lights(park, look, towers, { h = 36 } = {}) {
  const steel = new Batch(), lamps = new Batch(), on = look.lights > 0.3, at = [];
  for (const [phi, back] of towers) {
    const [x, z] = polar(wallR(park, phi) + back, phi), yaw = Math.atan2(-x, -20 - z);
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
/** A line score on steel legs. `phi` and `back` place it behind the wall; `mark(g, x, y, w, h)` draws the park's own badge. */
export function scoreboard(park, home, away, { phi, back = 30, w = 32, h = 15, y = 16, welcome, mark, bg = '#0c1016' }) {
  const W = 1024, H = 480, cv = canvas(W, H), tex = new THREE.CanvasTexture(cv), g = cv.getContext('2d'); tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  const r = wallR(park, phi) + back, [x, z] = polar(r, phi);
  const group = new THREE.Group(); group.position.set(x, 0, z); group.rotation.y = Math.atan2(-x, -z);
  const frame = new Batch();
  frame.add(box(w + 1.6, h + 1.6, 1.2, 0, y, -0.7), park.look.wall);
  frame.add(box(w + 2.4, 0.6, 2, 0, y + h / 2 + 1.1, -0.7), park.look.wallTop);
  for (const s of [-1, 1]) frame.add(box(1.4, y - h / 2, 1.4, s * w * 0.32, (y - h / 2) / 2, -0.8), 0x3a404a);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, fog: false })); face.position.set(0, y, 0);
  group.add(frame.mesh(lambert()), face);
  const draw = (info = {}) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.fillStyle = hexs(park.look.wall); g.fillRect(0, 0, W, 92);
    mark?.(g, 30, 22, 64, 48);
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
    g.fillStyle = '#ffd04a'; g.font = 'bold 44px system-ui,sans-serif'; g.fillText(info.text || welcome, W / 2, 440);
    tex.needsUpdate = true;
  };
  draw();
  return { mesh: group, draw };
}

// ------------------------------------------------------------ flags and painted stretches of wall
/** A flag on a pole, standing at x, y, z, flying toward +x. */
export function flag(batch, x, y, z, color, size = 1) {
  batch.add(box(0.18 * size, 4 * size, 0.18 * size, x, y + 2 * size, z), 0xd8dcde);
  batch.quad([x, y + 4 * size, z], [x + 2.6 * size, y + 3.6 * size, z], [x + 2.6 * size, y + 2.7 * size, z], [x, y + 2.4 * size, z], color);
}
/** A painted stretch lying just in front of the wall from `from` to `to` degrees, between heights y0(h) and y1(h). `paint(g, W, H)`
 *  draws one tile, `tile` metres long. Used for brick, arches and leaves. */
export function facing(park, from, to, y0, y1, paint, { tile = 8, out = 0.07, w = 256, h = 128 } = {}) {
  const cv = canvas(w, h); paint(cv.getContext('2d'), w, h);
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = THREE.RepeatWrapping; map.anisotropy = 8;
  const pos = [], uv = [], idx = [], cuts = [from];
  for (let c = Math.ceil(from / STEP) * STEP; c < to; c += STEP) if (c > from) cuts.push(c);
  cuts.push(to);
  let u = 0, last = null;
  cuts.forEach((phi, i) => {
    const [x, z] = onWall(park, phi, -out), hh = wallH(park, phi);
    if (last) u += Math.hypot(x - last[0], z - last[1]) / tile;
    last = [x, z];
    pos.push(x, y0(hh), z, x, y1(hh), z); uv.push(u, 0, u, 1);
    if (i) { const k = (i - 1) * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide }));
}

// ------------------------------------------------------------ the far land
/** A ridge of hills at distance `r`: `height(phi)` is its skyline. */
export function ridge(batch, r, from, to, height, color) {
  for (let p = from; p < to; p += 3) {
    const [x0, z0] = polar(r, p), [x1, z1] = polar(r, p + 3);
    batch.quad([x0, -1, z0], [x1, -1, z1], [x1, height(p + 3), z1], [x0, height(p), z0], color);
  }
}
/** A flat sheet lying on the ground between `near(phi)` and `far` metres from home plate: water, a promenade. */
export function sheet(batch, from, to, near, far, color, y = 0.04) {
  for (let p = from; p < to; p += 3) {
    const at = (phi, r) => { const [x, z] = polar(r, phi); return [x, y, z]; };
    const end = (q) => (typeof far === 'function' ? far(q) : far);
    batch.quad(at(p, near(p)), at(p + 3, near(p + 3)), at(p + 3, end(p + 3)), at(p, end(p)), color);
  }
}

// ------------------------------------------------------------ the skyline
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
export function airy(material, air, sky = 0) {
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
export function crownClump(detail) {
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

/**
 * A city or a landscape in simple shapes, behind the park. Draw into `glass`, `stone`, `solid` and `glow` (usually through `site`),
 * then take `meshes()`. `tall` scales every height.
 */
export function cityKit(look, { tall = 1 } = {}) {
  const night = look.lights > 0.3;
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
    const put = (geo) => geo.scale(1, tall, 1).rotateY(yaw).translate(x, 0, z);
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
  const towers = (batch, rows) => {
    const map = facade(false, rows), emi = facade(true, rows);
    const m = airy(new THREE.MeshLambertMaterial({ vertexColors: true, fog: thick, map, emissive: 0xffffff, emissiveMap: emi, emissiveIntensity: look.glass * (look.lights > 0.8 ? 1.05 : 0.85) }), air, rows ? 0.22 : 0.04);
    return batch.mesh(m);
  };
  const meshes = () => {
    const out = [towers(glass, true), towers(stone, false), solid.mesh(paint({}))];
    if (glow.pos.length) out.push(glow.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, fog: thick })));
    return out;
  };
  return { night, air, thick, glass, stone, solid, glow, lit, site, meshes };
}

export function ground(color = 0x55624c, radius = 700) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(radius, 32), new THREE.MeshLambertMaterial({ color })); m.rotation.x = -Math.PI / 2; m.position.y = -0.3; return m;
}

/** A belt of clumped trees from `from` to `to` degrees, starting `near` metres behind the wall. */
export function treeBelt(park, rnd, { air, thick }, tier, { count = 170, from = -80, to = 65, near = 42, depth = 90, greens = [0x3a6a36, 0x4a7a3c, 0x2f5c34, 0x5c7c34, 0x46783f] } = {}) {
  const n = tier === 'low' ? count / 2 - 5 : count, mesh = new THREE.InstancedMesh(crownClump(tier === 'high' ? 1 : 0), airy(new THREE.MeshLambertMaterial({ vertexColors: true, fog: thick }), air), n);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color(), tones = greens;
  for (let i = 0; i < n; i++) {
    const phi = from + rnd() * (to - from), r = wallR(park, Math.max(-45, Math.min(45, phi))) + near + rnd() * depth, [x, z] = polar(r, phi), k = 0.7 + rnd() * 0.55;
    M.compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(up, rnd() * TAU), new THREE.Vector3(k, k * (0.8 + rnd() * 0.5), k)); mesh.setMatrixAt(i, M);
    c.setHex(tones[Math.floor(rnd() * tones.length)]).offsetHSL(0, 0, (rnd() - 0.5) * 0.06); mesh.setColorAt(i, c);
  }
  return mesh;
}
