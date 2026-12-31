// What stands beyond centre field at each recipe park: that city's own landmarks as simple shapes, no names or logos.
// Drawn about 300 m out. The play camera sees about 33 m up there on a wide screen, so tall buildings are drawn shorter
// than life. The scoreboard stands left of centre (x -48 to -4), so the main landmark of each park is right of centre.
// Positive x is toward right field; +z faces home plate.
import * as THREE from 'three';

export const Z = -300;

// ------------------------------------------------------------ pieces
function beam(batch, a, b, thick, color) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
  batch.add(new THREE.BoxGeometry(thick, len, thick).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), color);
}
export const put = (batch, w, h, d, x, y, z, color) => batch.add(new THREE.BoxGeometry(w, h, d).translate(x, y, z), color);
/** A drum or tapering shaft standing on `y`. */
export const tube = (batch, r0, r1, h, x, y, z, color, seg = 16) => batch.add(new THREE.CylinderGeometry(r1, r0, h, seg).translate(x, y + h / 2, z), color);
const cap = (batch, rad, x, y, z, color, sy = 1) => batch.add(new THREE.SphereGeometry(rad, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, sy, 1).translate(x, y, z), color);
/** A pointed roof on `y`: four sides face front unless told otherwise. */
const point = (batch, rad, h, x, y, z, color, seg = 4) => batch.add(new THREE.ConeGeometry(rad, h, seg).rotateY(Math.PI / 4).translate(x, y + h / 2, z), color);
/** A flat shape standing upright, from its outline [[x, y], ...]. */
function cutout(batch, outline, z, color, depth = 4) {
  batch.add(new THREE.ExtrudeGeometry(new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y))), { depth, bevelEnabled: false }).translate(0, 0, z), color);
}
function windows(k, x0, x1, step, y, z, size = 2.4) {
  for (let x = x0; x <= x1 + 0.01; x += step) put(k.solid, size, size * 1.25, 0.4, x, y, z, k.night ? 0xffd98a : 0x2c3646);
}
/** A tower block with floors marked on its front: dark bands by day, lit ones after dark. */
function block(k, w, h, x, z, color, { d = w * 0.7, y = 0, floor = 3.4 } = {}) {
  put(k.solid, w, h, d, x, y + h / 2, z, color);
  const band = new THREE.Color(color).multiplyScalar(0.62).getHex();
  for (let at = y + 2; at < y + h - 1; at += floor) put(k.night ? k.glow : k.solid, w * 0.86, 0.9, 0.3, x, at, z + d / 2 + 0.2, k.night ? 0xc8a860 : band);
}
/** A capitol: two wings, a porch of columns, a drum and a dome with a lantern. */
function capitol(k, x, z, s, stone, dome) {
  const at = (w, h, d, dx, y, dz, c) => put(k.solid, w * s, h * s, d * s, x + dx * s, y * s, z + dz * s, c);
  at(64, 11, 16, 0, 5.5, 0, stone); at(67, 1.4, 18, 0, 11.6, 0, 0xf4ecdc); at(24, 14, 20, 0, 7, 1, stone);
  for (let dx = -10; dx <= 10; dx += 4) tube(k.solid, 0.8 * s, 0.8 * s, 11 * s, x + dx * s, s, z + 12 * s, 0xf8f4ea, 8);
  cutout(k.solid, [[x - 13 * s, 12.4 * s], [x + 13 * s, 12.4 * s], [x, 17.5 * s]], z + 10 * s, 0xf4ecdc, 2 * s);
  windows(k, x - 30 * s, x - 15 * s, 5 * s, 6 * s, z + 8.4 * s, 2 * s); windows(k, x + 15 * s, x + 30 * s, 5 * s, 6 * s, z + 8.4 * s, 2 * s);
  tube(k.solid, 9 * s, 9 * s, 7 * s, x, 14 * s, z, stone);
  for (let a = -1.3; a <= 1.3; a += 0.43) at(1, 6, 1, Math.sin(a) * 9.4, 17.5, Math.cos(a) * 9.4, 0xf8f4ea);
  cap(k.solid, 9.8 * s, x, 21 * s, z, dome, 1.15); tube(k.solid, 2 * s, 2 * s, 3.4 * s, x, 31.6 * s, z, stone, 8); point(k.solid, 2.2 * s, 3.6 * s, x, 35 * s, z, dome, 8);
}
/** A broad mountain with an optional snow cap, `h` high. */
function mountain(k, x, z, w, h, color, snow = 0) {
  k.solid.add(new THREE.ConeGeometry(w, h, 9).translate(x, h / 2 - 1, z), color);
  if (snow) k.solid.add(new THREE.ConeGeometry(w * snow * 1.04, h * snow, 9).translate(x, h * (1 - snow / 2) - 0.6, z), 0xf4f6fa);
}
/** A hanging cable between two points, with hangers down to the deck. */
function cable(k, x0, y0, x1, y1, sag, deck, z, color, thick = 1) {
  const at = (u) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - 4 * sag * u * (1 - u), z];
  for (let i = 0; i < 16; i++) {
    beam(k.solid, at(i / 16), at((i + 1) / 16), thick, color); beam(k.solid, at(i / 16), [at(i / 16)[0], deck, z], 0.3, color);
    if (k.night) put(k.glow, 1.1, 1.1, 1.1, ...at(i / 16), 0xfff2cc);
  }
}
/** A steel truss span from x0 to x1 whose top chord rises to `top` in the middle, on a deck at `deck`. */
function truss(k, x0, x1, deck, top, z, color, panels = 8) {
  const w = (x1 - x0) / panels, high = (i) => deck + (top - deck) * (0.45 + 0.55 * Math.sin(Math.PI * i / panels));
  put(k.solid, x1 - x0, 1.8, 6, (x0 + x1) / 2, deck, z, color);
  for (let i = 0; i <= panels; i++) beam(k.solid, [x0 + i * w, deck, z + 3], [x0 + i * w, high(i), z + 3], 0.9, color);
  for (let i = 0; i < panels; i++) {
    beam(k.solid, [x0 + i * w, high(i), z + 3], [x0 + (i + 1) * w, high(i + 1), z + 3], 1.5, color);
    beam(k.solid, [x0 + i * w, i % 2 ? high(i) : deck, z + 3], [x0 + (i + 1) * w, i % 2 ? deck : high(i + 1), z + 3], 0.7, color);
  }
}
const piers = (k, x0, x1, step, h, z, color = 0xa89c8c) => { for (let x = x0; x <= x1; x += step) put(k.solid, 5, h, 9, x, h / 2, z, color); };
/** A tall ship or a small pennant. */
function pennant(batch, x, y, z, color, s) { put(batch, 0.2 * s, 4 * s, 0.2 * s, x, y + 2 * s, z, 0xd8dcde); batch.quad([x, y + 4 * s, z], [x + 2.6 * s, y + 3.6 * s, z], [x + 2.6 * s, y + 2.7 * s, z], [x, y + 2.4 * s, z], color); }

// ------------------------------------------------------------ the parks
export const HEROES = {
  // St. Louis: the steel arch, with the domed courthouse seen through it
  gateway(k) {
    const pt = (u) => [14 + (u - 0.5) * 84, 36 * (1 - Math.pow(Math.abs(u - 0.5) * 2, 2.2)), Z + 10];
    for (let i = 0; i < 32; i++) beam(k.solid, pt(i / 32), pt((i + 1) / 32), 4.6 - 2.2 * Math.sin((i + 0.5) / 32 * Math.PI), 0xdce3ea);
    capitol(k, 14, Z - 40, 0.62, 0xd8c8ac, 0x5c8a72);
    for (const [x, w, h] of [[-78, 16, 18], [68, 18, 22], [90, 14, 16]]) block(k, w, h, x, Z - 30, 0x9a6a52);
  },
  // New York: the stepped tower with a mast, the arched steel crown, and an elevated train past right field
  midtown(k) {
    const lime = 0xc8beac;
    block(k, 22, 13, 14, Z, lime); block(k, 15, 12, 14, Z, lime, { y: 13 }); block(k, 9.5, 5, 14, Z, lime, { y: 25 });
    tube(k.solid, 3, 1.6, 4, 14, 30, Z, 0x9aa4b0, 8); tube(k.solid, 0.8, 0.2, 5, 14, 34, Z, 0xe8eef4, 6);
    block(k, 10, 22, 41, Z + 6, 0xaeb4bc);
    for (let i = 0; i < 5; i++) { const w = 9.6 - i * 1.8; tube(k.solid, w / 2, w / 2.6, 2.4, 41, 22 + i * 2.2, Z + 6, i % 2 ? 0xdfe6ee : 0xb8c4d0, 4); }
    point(k.solid, 1.2, 8, 41, 32.6, Z + 6, 0xe8eef4);
    for (const [x, w, h, c] of [[-92, 12, 27, 0x6a7a90], [-76, 14, 20, 0x8a5a48], [-60, 11, 30, 0x7890ac], [62, 13, 24, 0x8a9ab0], [-3, 9, 17, 0x8a5a48]]) block(k, w, h, x, Z - 26, c);
    put(k.solid, 130, 1.6, 7, 116, 9, Z + 60, 0x2c3a34); for (let x = 54; x <= 180; x += 14) put(k.solid, 1.4, 9, 1.4, x, 4.5, Z + 60, 0x2c3a34);
    for (let c = 0; c < 4; c++) { const x = 70 + c * 17; put(k.solid, 16, 5, 5, x, 12.4, Z + 60, 0xb8c0c8); windows(k, x - 6, x + 6, 3, 13, Z + 62.7, 1.8); }
  },
  // Atlanta: the tower with the gold lattice point, the round dark hotel tower, the gold-domed capitol
  peachtree(k) {
    const granite = 0x9a5e50, gold = 0xe8b93c;
    block(k, 12, 23, 14, Z, granite); for (const s of [-1, 1]) put(k.solid, 2, 24, 2, 14 + s * 6, 12, Z + 4, 0xb07060);
    for (const [dx, dz] of [[-5.4, 3.6], [5.4, 3.6], [-5.4, -3.6], [5.4, -3.6]]) beam(k.solid, [14 + dx, 23, Z + dz], [14, 34, Z], 1.1, gold);
    for (const y of [26, 29]) { const r = 6 * (34 - y) / 11; put(k.solid, r * 1.8, 0.6, r * 1.2, 14, y, Z, gold); }
    tube(k.solid, 0.5, 0.2, 5, 14, 33, Z, gold, 6);
    tube(k.solid, 6, 6, 28, 38, 0, Z - 6, 0x3c4a5c, 20); for (let y = 3; y < 28; y += 3.6) tube(k.solid, 6.15, 6.15, 0.6, 38, y, Z - 6, k.night ? 0xc8a860 : 0x6a7e94, 20);
    tube(k.solid, 7, 7, 3, 38, 28, Z - 6, 0x8a96a8, 20);
    capitol(k, -66, Z - 10, 0.72, 0xe0d4bc, gold);
    block(k, 11, 19, -5, Z - 24, 0x7890ac); block(k, 12, 25, 60, Z - 28, 0x8a9ab0);
  },
  // Denver: the tall clock tower and brick warehouses, the snow range behind (drawn by the recipe)
  summit(k) {
    const brick = 0xc0946a;
    block(k, 9.5, 22, 16, Z, brick, { d: 9.5 }); put(k.solid, 11.5, 1.2, 11.5, 16, 22.6, Z, 0xf0e4cc);
    put(k.solid, 8.6, 7, 8.6, 16, 26.6, Z, brick);
    k.glow.add(new THREE.CircleGeometry(2.8, 20).translate(16, 27, Z + 4.5), k.night ? 0xfff0c0 : 0xf8f6ee);
    put(k.solid, 0.5, 2.2, 0.3, 16, 28, Z + 4.8, 0x14181c); put(k.solid, 1.7, 0.5, 0.3, 16.8, 27, Z + 4.8, 0x14181c);
    put(k.solid, 10, 1, 10, 16, 30.6, Z, 0xf0e4cc); point(k.solid, 6.2, 6, 16, 31, Z, 0x8a3a2c);
    for (const [x, w, h] of [[-70, 30, 11], [-36, 24, 9], [46, 32, 12], [82, 26, 9]]) { put(k.solid, w, h, 14, x, h / 2, Z + 8, 0x9a5240); put(k.solid, w + 1, 1, 15, x, h, Z + 8, 0xd8c8ac); windows(k, x - w / 2 + 3, x + w / 2 - 3, 4.4, h * 0.55, Z + 15.4, 2); }
  },
  // Phoenix: the camel-backed mountain (a head and a higher hump) over a low downtown
  sonoran(k) {
    const rock = 0x9a5638, dark = 0x83452f;
    // left to right: the head with its rock knob, the dip of the neck, then the long higher hump
    cutout(k.solid, [[-290, 0], [-215, 14], [-178, 34], [-160, 44], [-146, 36], [-128, 42], [-104, 40], [-70, 18], [-34, 15], [0, 26], [38, 44], [74, 52], [108, 53], [136, 46], [160, 48], [196, 30], [250, 14], [320, 0]], -590, rock, 30);
    cutout(k.solid, [[20, 0], [52, 30], [86, 44], [102, 34], [128, 38], [170, 0]], -556, dark, 6);
    cutout(k.solid, [[-236, 0], [-168, 28], [-150, 22], [-100, 0]], -556, dark, 6);
    for (const [x, w, h, c] of [[-84, 14, 14, 0xc8b49a], [-66, 10, 19, 0x7890ac], [56, 12, 17, 0x8a9ab0], [72, 16, 11, 0xc89a6a]]) block(k, w, h, x, Z - 20, c);
  },
  // Houston: the stepped red-gabled tower, the glass tower with a stepped crown, the home-run train on its arches in left
  bayou(k) {
    const red = 0xa8584a;
    for (const [x, w, h] of [[8, 9, 15], [17, 9, 20], [26, 9, 25]]) { block(k, w, h, x, Z, red, { d: 10 }); point(k.solid, w * 0.72, 7, x, h, Z, 0x7a3a30); tube(k.solid, 0.3, 0.1, 3, x, h + 6.6, Z, 0xd8dee4, 5); }
    block(k, 11, 25, 46, Z - 10, 0x6a8aa8); for (const [w, y] of [[9, 25], [7, 27.6], [4.6, 30.2]]) put(k.solid, w, 2.6, w * 0.6, 46, y + 1.3, Z - 10, 0xc8d4dc);
    block(k, 12, 32, 68, Z - 30, 0x8a9ab0);
    const stone = 0xb8704c, z = Z + 40;
    put(k.solid, 92, 2.4, 6, -90, 11, z, stone); for (let x = -134; x <= -46; x += 11) put(k.solid, 2.6, 11, 6, x, 5.5, z, stone);
    for (let x = -128.5; x < -46; x += 11) for (let i = 0; i < 6; i++) { const a = (j) => [x - 4.2 + 8.4 * j / 6, 6 + 4 * Math.sin(Math.PI * j / 6), z + 3]; beam(k.solid, a(i), a(i + 1), 1.4, stone); }
    k.solid.add(new THREE.CylinderGeometry(2.6, 2.6, 12, 12).rotateZ(Math.PI / 2).translate(-78, 16, z), 0x1c2026);
    put(k.solid, 7, 7.5, 5.4, -87.5, 16, z, 0xc0342c); put(k.solid, 8.4, 1, 6, -87.5, 20.3, z, 0x1c2026); put(k.solid, 3, 2.6, 5.6, -87.5, 17.4, z + 0.1, k.night ? 0xffd98a : 0xbfe0f0);
    tube(k.solid, 0.9, 1.6, 4, -74, 18, z, 0x1c2026, 10);
    for (const x of [-90, -85, -79, -74]) k.solid.add(new THREE.CylinderGeometry(1.5, 1.5, 0.8, 10).rotateX(Math.PI / 2).translate(x, 13.6, z + 2.8), 0xd8a02c);
    put(k.solid, 9, 4.4, 5, -100, 14.6, z, 0xf08a24);
  },
  // Raleigh: the glass tower with its spire, the old stone capitol with a green dome, a mill chimney
  'capitol-mill'(k) {
    block(k, 12, 25, 14, Z, 0x6a90b0); cutout(k.solid, [[8, 25], [20, 25], [20, 31]], Z - 3, 0x9ac0d8, 6);
    tube(k.solid, 0.7, 0.15, 9, 19, 30, Z, 0xe8eef4, 6);
    block(k, 11, 19, 34, Z - 14, 0xc8b49a); put(k.solid, 11.6, 2.4, 8.4, 34, 20.2, Z - 14, 0xc0342c);
    block(k, 10, 15, -4, Z - 20, 0x8a5a48);
    capitol(k, -70, Z, 0.62, 0xc8bca4, 0x5c8a72);
    put(k.solid, 40, 11, 14, 72, 5.5, Z, 0xb8583c); for (let x = 57; x <= 87; x += 10) point(k.solid, 6, 5, x, 11, Z, 0x4a4446);
    tube(k.solid, 3, 2.2, 30, 60, 0, Z - 12, 0xb8583c, 12); tube(k.solid, 2.6, 2.6, 2, 60, 27, Z - 12, 0xf2ead8, 12); windows(k, 56, 88, 6.4, 6, Z + 7.4, 2);
  },
  // Omaha: the pale stepped tower, the dark slab, and the long curving footbridge on its two masts over the river
  prairie(k) {
    block(k, 13, 22, 14, Z - 10, 0xd8d0c0); block(k, 10, 8, 14, Z - 10, 0xd8d0c0, { y: 22 }); block(k, 6, 4, 14, Z - 10, 0xd8d0c0, { y: 30 });
    block(k, 12, 25, -62, Z - 20, 0x4a4038); put(k.solid, 12.6, 2, 9, -62, 26, Z - 20, 0xd8d0c0);
    for (const [x, w, h] of [[-80, 11, 15], [-4, 10, 17], [30, 9, 13]]) block(k, w, h, x, Z - 26, 0xa8785c);
    const at = (u) => [18 + u * 130, 8 + 2 * Math.sin(u * Math.PI), Z + 40 + 14 * Math.sin(u * Math.PI * 2)];
    for (let i = 0; i < 26; i++) { beam(k.solid, at(i / 26), at((i + 1) / 26), 2.2, 0xd8dee4); if (i % 4 === 0) put(k.solid, 1, at(i / 26)[1], 1, at(i / 26)[0], at(i / 26)[1] / 2, at(i / 26)[2], 0x8a8f98); }
    for (const [u, lean] of [[0.3, -5], [0.68, 5]]) {
      const [x, y, z] = at(u), top = [x + lean, 32, z];
      beam(k.solid, [x, 0, z - 2], top, 1.8, 0xf4f6fa);
      for (const d of [-0.22, -0.14, -0.07, 0.07, 0.14, 0.22]) beam(k.solid, [top[0], top[1] - Math.abs(d) * 26, top[2]], at(u + d), 0.35, 0xf4f6fa);
      if (k.night) put(k.glow, 1.6, 1.6, 1.6, ...top, 0xfff2cc);
    }
    for (let x = -130; x <= -100; x += 8) { tube(k.solid, 4, 4, 17, x, 0, Z, 0xd8d4c8); cap(k.solid, 4, x, 17, Z, 0x9aa0a4); }
  },
  // Salt Lake City: the six-spired granite temple and the domed capitol on its hill, under the range (drawn by the recipe)
  wasatch(k) {
    const granite = 0xe4e0d8, spire = 0xc4c8cc;
    put(k.solid, 24, 15, 16, 18, 7.5, Z, granite); windows(k, 9, 27, 4.5, 8, Z + 8.4, 2);
    for (const [x, z, h, r] of [[7, 8, 25, 2.6], [18, 8, 30, 3], [29, 8, 25, 2.6], [11, -8, 21, 2.4], [18, -8, 24, 2.4], [25, -8, 21, 2.4]]) {
      put(k.solid, r * 2, h - 6, r * 2, x, (h - 6) / 2, Z + z, granite); tube(k.solid, r, r * 0.8, 4, x, h - 6, Z + z, granite, 8); point(k.solid, r, 7, x, h - 2, Z + z, spire, 8);
    }
    put(k.solid, 0.7, 2.6, 0.7, 18, 36.4, Z + 8, 0xe8b93c);
    k.solid.add(new THREE.SphereGeometry(46, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.4, 0.22, 0.6).translate(-70, -1, Z - 40), 0x5a7040);
    capitol(k, -70, Z - 40, 0.68, 0xd8d0c0, 0x8a9a9a);
    for (const [x, w, h] of [[46, 12, 17], [62, 11, 13]]) block(k, w, h, x, Z - 16, 0x8a9ab0);
  },
  // Chattanooga: the long blue footbridge, the aquarium's glass peaks behind it, the flat-topped mountain
  riverbend(k) {
    for (let x = -172; x < 172; x += 49) truss(k, x, x + 49, 9, 19, Z + 30, 0x3f78b8, 7);
    piers(k, -172, 172, 49, 9, Z + 30, 0xb0a490);
    put(k.solid, 34, 12, 18, 18, 6, Z - 30, 0xd8c8ac);
    point(k.solid, 12, 16, 9, 12, Z - 30, 0x6ac0c8); point(k.solid, 14, 21, 27, 12, Z - 30, 0x58b0c0);
    for (const x of [-52, 56, 72]) block(k, 12, 15 + (x > 60 ? 6 : 0), x, Z - 40, 0x9a6a52);
    cutout(k.solid, [[-340, 0], [-250, 34], [-150, 62], [-58, 70], [-50, 52], [-20, 30], [40, 0]], -640, 0x3c5a48, 10);
    put(k.solid, 92, 6, 2, -106, 64, -629, 0xa89c8c);
  },
  // Eugene: the wooded butte, the football bowl over the right-field corner, tall firs and a wooden lodge
  pinegrove(k, rnd) {
    mountain(k, 30, -600, 150, 66, 0x41684c); mountain(k, -40, -590, 100, 34, 0x36584a);
    for (let i = 0; i < 80; i++) {
      const x = -170 + rnd() * 340, mid = x > -20 && x < 80, z = Z + rnd() * 36 - 18, h = mid ? 9 + rnd() * 7 : 20 + rnd() * 17;
      const t = new THREE.Color(0x2c4a32).offsetHSL(0, 0, (rnd() - 0.5) * 0.07).getHex();
      for (const [y, w, hh] of [[0.12, 0.24, 0.5], [0.38, 0.19, 0.42], [0.62, 0.13, 0.38]]) k.solid.add(new THREE.ConeGeometry(h * w, h * hh, 7).translate(x, h * (y + hh / 2), z), t);
    }
    put(k.solid, 34, 10, 14, 24, 5, Z + 26, 0x8a5a3a); point(k.solid, 21, 9, 24, 10, Z + 26, 0x5a3a2c); windows(k, 12, 36, 6, 5.5, Z + 33.4, 2);
    for (let i = 0; i < 5; i++) { const h = 5.5 + i * 3.6; put(k.solid, 66 + i * 6, h, 6, 126, h / 2, Z + 70 - i * 6, i % 2 ? 0xb8bcc2 : 0x9aa0a8); }
    put(k.solid, 92, 2.4, 8, 126, 22, Z + 44, 0x1f5a34);
    for (const x of [86, 166]) { put(k.solid, 1.2, 33, 1.2, x, 16.5, Z + 46, 0x6a727c); put(k.glow, 7, 3.4, 1, x, 34, Z + 46, k.night ? 0xfff2cc : 0xdfe6ee); }
  },
  // Dayton: the tall dark tower with fins, the columned old courthouse, brick works and a steeple
  gemcity(k) {
    block(k, 13, 31, 14, Z - 14, 0x4a3a30); for (let x = 9; x <= 19; x += 2.5) put(k.solid, 0.8, 31, 1, x, 15.5, Z - 9, 0x8a7460);
    block(k, 11, 21, 33, Z - 22, 0xc8b49a);
    put(k.solid, 30, 3, 18, -68, 1.5, Z, 0xa89c8c); put(k.solid, 26, 10, 13, -68, 8, Z - 2, 0xe4d8c0);
    for (let x = -80; x <= -56; x += 4) tube(k.solid, 1.1, 1, 10, x, 3, Z + 7, 0xf4ecdc, 8);
    put(k.solid, 30, 1.6, 18, -68, 13.8, Z, 0xf4ecdc); cutout(k.solid, [[-83, 14.6], [-53, 14.6], [-68, 21]], Z + 7, 0xe4d8c0, 2);
    put(k.solid, 8, 20, 8, 56, 10, Z, 0x9a5240); point(k.solid, 6, 13, 56, 20, Z, 0x3f6a58);
    put(k.solid, 30, 10, 12, 82, 5, Z, 0x8a4a3a); windows(k, 70, 94, 6, 5.5, Z + 6.4, 2); tube(k.solid, 2.2, 1.7, 27, 92, 0, Z - 10, 0xb8583c, 10);
  },
  // Boston: the two tall towers, the old clock tower by the harbour, the cable bridge with its split white pylons
  harborwall(k) {
    block(k, 11, 30, 10, Z - 20, 0x8a94a0); put(k.solid, 12.6, 1.6, 9, 10, 30.8, Z - 20, 0xc8d0d8); tube(k.solid, 0.4, 0.15, 6, 10, 31, Z - 20, 0xd8dee4, 6);
    block(k, 8, 33, 28, Z - 10, 0x4a86b8, { d: 6, floor: 2.6 });
    put(k.solid, 20, 11, 16, -66, 5.5, Z, 0xd0c8ba); block(k, 9, 17, -66, Z, 0xd8d0c0, { y: 11, d: 9 });
    k.glow.add(new THREE.CircleGeometry(2.6, 18).translate(-66, 24.4, Z + 4.8), k.night ? 0xfff0c0 : 0x2c323a);
    point(k.solid, 6.4, 7, -66, 28, Z, 0x9a8a70);
    put(k.solid, 140, 2.2, 8, 116, 9, Z + 20, 0x7a808a);
    for (const x of [70, 128]) {
      const z = Z + 20;
      for (const s of [-1, 1]) beam(k.solid, [x + s * 7, 0, z], [x, 21, z], 2.6, 0xf2f0ea);
      put(k.solid, 3, 12, 3, x, 26.5, z, 0xf2f0ea); point(k.solid, 2.2, 4, x, 32, z, 0xf2f0ea);
      for (let i = 1; i <= 6; i++) for (const s of [-1, 1]) beam(k.solid, [x, 21 + i * 1.5, z], [x + s * i * 4.6, 9, z + 3], 0.35, 0xf2f0ea);
    }
    for (const [x, w, h] of [[-90, 14, 12], [-44, 16, 10], [46, 12, 15]]) block(k, w, h, x, Z - 16, 0x9a5a44);
  },
  // Seattle: the flying-saucer tower, the orange port cranes, the great snow volcano
  soundside(k) {
    const white = 0xe4e8ec, x = 16;
    for (const [dx, dz] of [[-7, 5], [7, 5], [0, -7]]) { beam(k.solid, [x + dx, 0, Z + dz], [x + dx * 0.18, 17, Z + dz * 0.18], 1.9, white); beam(k.solid, [x + dx * 0.18, 17, Z + dz * 0.18], [x + dx * 0.55, 28, Z + dz * 0.55], 1.6, white); }
    tube(k.solid, 1.8, 1.8, 28, x, 0, Z, 0xc8ced6, 10); tube(k.solid, 4, 11, 3, x, 26, Z, white, 28); tube(k.solid, 11, 11, 1.4, x, 29, Z, 0xe0662c, 28);
    tube(k.solid, 10, 3, 3.4, x, 30.4, Z, white, 28); tube(k.solid, 0.5, 0.2, 6, x, 33.6, Z, white, 6);
    for (let a = -1.5; a <= 1.5; a += 0.3) put(k.glow, 1.8, 1.1, 0.5, x + Math.sin(a) * 10.4, 28.4, Z + Math.cos(a) * 10.4, k.night ? 0xffd98a : 0x7ab0d8);
    for (const cx of [-124, -96, -70]) {
      const red = 0xd8502c;
      for (const s of [-1, 1]) beam(k.solid, [cx + s * 6, 0, Z], [cx + s * 3, 18, Z], 1.6, red);
      put(k.solid, 9, 2, 5, cx, 18, Z, red); beam(k.solid, [cx, 18, Z], [cx, 28, Z], 1.2, red); beam(k.solid, [cx - 8, 19, Z], [cx + 20, 22, Z], 1.4, red);
      beam(k.solid, [cx, 28, Z], [cx + 19, 22, Z], 0.4, 0x8a929c); put(k.solid, 5, 3, 4, cx - 6, 20.5, Z, 0xf2f0ea);
    }
    mountain(k, 150, -650, 130, 80, 0x66788e, 0.58);
    for (const [bx, w, h] of [[-44, 11, 22], [-30, 9, 16], [48, 12, 24], [64, 10, 18]]) block(k, w, h, bx, Z - 34, 0x7890a8);
  },
  // Los Angeles: the white domed observatory on its hill, the white stepped city hall, mountains behind (drawn by the recipe)
  arroyo(k) {
    k.solid.add(new THREE.SphereGeometry(42, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.5, 0.4, 0.7).translate(30, -1, Z - 12), 0x6c6c40);
    const c = 0xfff6e0;
    put(k.solid, 46, 7, 14, 24, 19, Z - 8, c); put(k.solid, 15, 10, 16, 24, 20.5, Z - 8, c); cap(k.solid, 7, 24, 25.5, Z - 8, 0x8fb0a0);
    for (const s of [-1, 1]) { tube(k.solid, 4.4, 4.4, 8, 24 + s * 23, 16.5, Z - 8, c); cap(k.solid, 4.8, 24 + s * 23, 24.5, Z - 8, 0x8fb0a0); }
    windows(k, 4, 44, 4.4, 19, Z - 0.6, 1.5);
    block(k, 24, 10, -68, Z, 0xece4d4, { d: 14 }); block(k, 10, 15, -68, Z, 0xece4d4, { y: 10, d: 9 }); block(k, 7, 4, -68, Z, 0xece4d4, { y: 25, d: 7 }); point(k.solid, 5.4, 6, -68, 29, Z, 0xd8cfbc);
    for (const [x, w, h] of [[-96, 11, 24], [-46, 9, 19]]) block(k, w, h, x, Z - 20, 0x7890ac);
    tube(k.solid, 5, 5, 32, -108, 0, Z - 30, 0x9ab0c4, 16); cap(k.solid, 5, -108, 32, Z - 30, 0xc8d8e4, 0.6);
  },
  // Miami: the peach bell tower with its cupola, pastel hotels along the far shore
  palmshore(k) {
    const peach = 0xf0c8a0;
    put(k.solid, 26, 9, 16, 16, 4.5, Z, peach); windows(k, 6, 26, 4, 4.5, Z + 8.4, 2);
    block(k, 9, 13, 16, Z, peach, { y: 9, d: 9 }); put(k.solid, 11, 1, 11, 16, 22.5, Z, 0xfff0dc);
    for (const [dx, dz] of [[-3, 3], [3, 3], [-3, -3], [3, -3]]) put(k.solid, 1.2, 5, 1.2, 16 + dx, 25.5, Z + dz, 0xfff0dc);
    put(k.solid, 8.4, 1, 8.4, 16, 28.4, Z, 0xfff0dc); tube(k.solid, 3, 3, 2.6, 16, 29, Z, peach, 8); cap(k.solid, 3.4, 16, 31.6, Z, 0xc8704c, 1.2); tube(k.solid, 0.3, 0.1, 3, 16, 35, Z, 0xfff0dc, 5);
    const tones = [0x9fdcd0, 0xf6b8c4, 0xf8e8a8, 0xbcd0f4, 0xf6c8a0, 0xf6d8c8];
    [-116, -94, -72, -50, 48, 70, 92, 114].forEach((x, i) => {
      const h = 12 + (i * 7) % 9, t = tones[i % tones.length];
      put(k.solid, 18, h, 14, x, h / 2, Z + 14, t); put(k.solid, 10, 3.4, 14, x, h + 1.7, Z + 14, t); put(k.solid, 2.2, h + 8, 2, x, (h + 8) / 2, Z + 21.4, 0xffffff);
      for (let y = 4; y < h - 2; y += 4.4) put(k.night ? k.glow : k.solid, 15, 1.6, 0.4, x, y, Z + 21.2, k.night ? 0xff8ac0 : 0x4a7a92);
    });
    for (const [x, w, h] of [[-30, 10, 26], [34, 11, 29], [52, 9, 23]]) block(k, w, h, x, Z - 40, 0x8ac0d0);
  },
  // Detroit: the cluster of dark glass cylinders by the river, the blue-green suspension bridge in left
  forgeyard(k) {
    const glass = 0x3c5a78, floors = (x, z, r, h) => { for (let y = 3; y < h; y += 3.2) tube(k.solid, r + 0.12, r + 0.12, 0.5, x, y, z, k.night ? 0xb89a58 : 0x8ab0cc, 20); };
    for (const [dx, dz] of [[-13, 7], [13, 7], [-12, -9], [12, -9]]) { tube(k.solid, 5, 5, 22, 20 + dx, 0, Z + dz, glass, 20); floors(20 + dx, Z + dz, 5, 22); }
    tube(k.solid, 7, 7, 31, 20, 0, Z, 0x486a8c, 24); floors(20, Z, 7, 31); tube(k.solid, 5, 5, 3, 20, 31, Z, 0x8aa4bc, 24);
    put(k.solid, 40, 6, 22, 20, 3, Z + 4, 0x8a8f98);
    const teal = 0x2c8a90, z = Z + 10;
    put(k.solid, 180, 2.2, 8, -116, 10, z, teal);
    for (const x of [-148, -68]) { for (const s of [-1, 1]) put(k.solid, 2.6, 30, 4, x + s * 4, 15, z, teal); for (const y of [20, 29]) put(k.solid, 10, 2, 4, x, y, z, teal); }
    cable(k, -196, 11, -148, 30, 2, 11, z + 3, teal); cable(k, -148, 30, -68, 30, 17, 11, z + 3, teal); cable(k, -68, 30, -28, 11, 2, 11, z + 3, teal);
    for (const [x, w, h, c] of [[52, 12, 24, 0x9a6a52], [68, 10, 18, 0xc8b49a], [86, 12, 27, 0x6a7a90]]) block(k, w, h, x, Z - 26, c);
  },
  // Toronto: the very tall slim tower with its pod two thirds of the way up, the white round roof beside it
  lakeshore(k) {
    const concrete = 0xd0d4d8, x = 8;
    tube(k.solid, 3.6, 1.5, 23, x, 0, Z, concrete, 6);
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.52; beam(k.solid, [x + Math.cos(a) * 7, 0, Z + Math.sin(a) * 7], [x + Math.cos(a) * 1.4, 20, Z + Math.sin(a) * 1.4], 1.3, concrete); }
    tube(k.solid, 2.2, 6, 2.2, x, 21.4, Z, 0xeef0f2, 24); tube(k.solid, 6, 6, 2.4, x, 23.6, Z, k.night ? 0x5a4a30 : 0x4a5a6a, 24); tube(k.solid, 6, 3.4, 1.4, x, 26, Z, 0xeef0f2, 24);
    tube(k.solid, 1.3, 0.9, 5, x, 27, Z, concrete, 8); tube(k.solid, 2.4, 2.4, 1.6, x, 31, Z, 0xeef0f2, 16); tube(k.solid, 0.8, 0.2, 8, x, 32.4, Z, 0xd8302c, 6);
    for (let a = -1.4; a <= 1.4; a += 0.35) put(k.glow, 1.1, 1, 0.4, x + Math.sin(a) * 6.2, 24.8, Z + Math.cos(a) * 6.2, k.night ? 0xffd98a : 0x9ac8e8);
    tube(k.solid, 24, 24, 8, 44, 0, Z - 4, 0xa8b0b8, 30); cap(k.solid, 24.4, 44, 8, Z - 4, 0xf2f4f6, 0.45);
    for (const [bx, w, h] of [[-84, 12, 25], [-68, 10, 19], [-54, 12, 30], [-8, 9, 16], [82, 11, 27], [98, 12, 21]]) block(k, w, h, bx, Z - 34, 0x7088a4);
  },
  // Minneapolis: the low stone arch bridge across the river, the blue glass tower behind it, a brick flour mill
  millrace(k) {
    const stone = 0xc8b498, z = Z + 36;
    put(k.solid, 340, 2.4, 9, 0, 11.6, z, stone); put(k.solid, 340, 1, 10, 0, 13.3, z, 0xa89478);
    for (let x = -160; x <= 160; x += 24) {
      put(k.solid, 4, 11, 11, x, 5.5, z, stone);
      for (let i = 0; i < 8; i++) { const at = (u) => [x + 2 + u * 20, 4 + 6.4 * Math.sin(u * Math.PI), z + 4]; if (x < 160) beam(k.solid, at(i / 8), at((i + 1) / 8), 1.8, stone); }
    }
    tube(k.solid, 7, 7, 34, 16, 0, Z - 30, 0x4a80b8, 8); for (let y = 4; y < 34; y += 3.4) tube(k.solid, 7.15, 7.15, 0.5, 16, y, Z - 30, k.night ? 0xc8a860 : 0x9ac0dc, 8);
    tube(k.solid, 5, 5, 2.4, 16, 34, Z - 30, 0x9ac0dc, 8);
    block(k, 10, 27, 36, Z - 40, 0xc0a080); cap(k.solid, 5, 36, 27, Z - 40, 0xd8c0a0, 0.8);
    block(k, 11, 23, -2, Z - 44, 0x8a9ab0); block(k, 12, 19, 56, Z - 36, 0x6a7a90);
    block(k, 30, 15, -78, Z - 6, 0xa8503c, { d: 14 }); tube(k.solid, 3.4, 3.4, 22, -58, 0, Z - 6, 0xd8ccb4, 12); cap(k.solid, 3.4, -58, 22, Z - 6, 0x8a8f98);
  },
  // San Diego: the curving blue bay bridge on slender piers, the old sailing ship, the brick supply building in left
  embarcadero(k, rnd) {
    const blue = 0x2f78c0, at = (u) => [-190 + u * 190, 8 + 20 * Math.sin(u * Math.PI * 0.62), Z - 60 + 50 * Math.sin(u * Math.PI)];
    for (let i = 0; i < 24; i++) { beam(k.solid, at(i / 24), at((i + 1) / 24), 3, blue); if (i % 2) { const [x, y, z] = at(i / 24); put(k.solid, 1.8, y, 1.8, x, y / 2, z, 0x8ab4dc); } }
    put(k.solid, 26, 17, 16, -76, 8.5, Z + 40, 0xa8503c); put(k.solid, 28, 1.2, 17, -76, 17.4, Z + 40, 0xe8dcc4);
    for (let y = 4; y < 16; y += 4.6) windows(k, -86, -66, 4, y, Z + 48.4, 2);
    for (const [x, s] of [[24, 0.9], [76, 0.62]]) {
      put(k.solid, 60 * s, 7 * s, 12, x, 3.5 * s, Z, 0x2a1c18); put(k.solid, 62 * s, 1.4, 13, x, 7 * s, Z, 0xf2f0ea);
      beam(k.solid, [x + 30 * s, 7 * s, Z], [x + 46 * s, 14 * s, Z], 1.2, 0x8a6a4a);
      for (const dx of [-18, 0, 18]) {
        put(k.solid, 1.4, 32 * s, 1.4, x + dx * s, 7 * s + 16 * s, Z, 0x3a2418);
        for (const [y, w] of [[15, 15], [25, 12], [33, 8]]) { put(k.solid, w * s, 7.4 * s, 1.2, x + dx * s, y * s + 2, Z + 1, 0xfffdf4); put(k.solid, (w + 1.6) * s, 0.7, 1.6, x + dx * s, (y + 3.9) * s + 2, Z + 1.2, 0x3a2418); }
        pennant(k.solid, x + dx * s, 39 * s - 2, Z, 0xd8262f, s);
      }
    }
    for (let i = 0; i < 9; i++) { const x = -150 + rnd() * 300, z = Z + 30 + rnd() * 30; put(k.solid, 5, 1.2, 2, x, 0.8, z, 0xf2f0ea); k.solid.quad([x, 1, z], [x + 4, 2, z], [x, 11, z], [x, 11, z], 0xffffff); }
    for (const [x, w, h] of [[-46, 10, 24], [-58, 9, 18], [106, 11, 26], [-112, 12, 22]]) block(k, w, h, x, Z - 30, 0x8ab0c8);
  },
  // Nashville: the tower with two pointed ears, the guitar-shaped scoreboard in right centre
  songbird(k) {
    const stone = 0x8a7a70;
    block(k, 17, 24, 14, Z, stone, { d: 11 });
    cutout(k.solid, [[5.5, 24], [8, 30], [11, 27], [14, 28.4], [17, 27], [20, 30], [22.5, 24]], Z - 3, 0x6a7488, 7);
    for (const x of [7.6, 20.4]) { tube(k.solid, 1.3, 0.5, 6, x, 28, Z, 0x9aa4b4, 6); tube(k.solid, 0.35, 0.1, 5, x, 33.6, Z, 0xd8dee4, 5); }
    const z = -176, lit = k.night ? k.glow : k.solid, wood = 0xd8761c, disc = (x, y, r, c, dz) => lit.add(new THREE.CircleGeometry(r, 26).translate(x, y, z + dz), c);
    disc(26, 8, 6, 0xf4efdc, 0); disc(34, 9.4, 4.6, 0xf4efdc, 0.02); disc(26, 8, 5, wood, 0.2); disc(34, 9.4, 3.7, wood, 0.22); disc(28.4, 8.4, 1.9, 0x14101c, 0.3);
    beam(lit, [36, 10, z], [50, 15, z], 2, 0x5a2c14); beam(lit, [49.4, 14.8, z], [55, 16.8, z], 3.2, 0xf4efdc); beam(lit, [25, 7.6, z + 0.4], [51, 15.4, z + 0.4], 0.3, 0xf4f4f4);
    for (const x of [27, 34]) put(k.solid, 1.2, 4, 1.2, x, 2, z - 0.4, 0x3a404a);
    for (const [bx, w, h, c] of [[-92, 12, 20, 0x7890ac], [-72, 10, 27, 0x8a9ab0], [-52, 14, 15, 0x9a5a48], [42, 9, 22, 0x6a7a90], [68, 12, 29, 0x88a0b8], [88, 10, 17, 0x9a5a48]]) block(k, w, h, bx, Z - 30, c);
  },
  // Austin: the pink granite capitol, the blue glass tower with its folded crown
  limestone(k) {
    capitol(k, 16, Z, 0.92, 0xd89078, 0xd08470);
    block(k, 11, 25, 58, Z - 8, 0x5a94c0, { d: 8 });
    cutout(k.solid, [[52.5, 25], [58, 33], [58, 25]], Z - 8, 0x9cc8e4, 4); cutout(k.solid, [[58, 25], [58, 33], [63.5, 25]], Z - 10, 0x6aa0c8, 6);
    for (const [x, w, h] of [[-90, 11, 19], [-74, 9, 27], [-58, 12, 16], [78, 10, 22]]) block(k, w, h, x, Z - 24, 0x8a9cb0);
  },
  // Sacramento: the gold lift bridge with its two square towers, the white capitol across the river
  goldbank(k) {
    const gold = 0xe4ac1c, z = Z + 24;
    for (const x of [2, 40]) {
      for (const dx of [-4, 4]) for (const dz of [-3, 3]) put(k.solid, 1.8, 31, 1.8, x + dx, 15.5, z + dz, gold);
      for (const y of [16, 24, 31]) put(k.solid, 10.6, 1.6, 8, x, y, z, gold);
      beam(k.solid, [x - 4, 16, z + 3], [x + 4, 24, z + 3], 0.7, gold); beam(k.solid, [x + 4, 24, z + 3], [x - 4, 31, z + 3], 0.7, gold);
      point(k.solid, 4.4, 3.4, x, 32, z, gold); put(k.solid, 12, 8, 12, x, 4, z, 0xb8ac98);
    }
    truss(k, 6, 36, 12, 18, z, gold, 6); truss(k, -44, -2, 9, 17, z, gold, 7); truss(k, 44, 86, 9, 17, z, gold, 7);
    piers(k, -44, 86, 130, 9, z);
    capitol(k, -78, Z - 30, 0.66, 0xece8dc, 0xe8e4d8);
    for (const [x, w, h] of [[20, 10, 21], [62, 12, 26], [80, 10, 17]]) block(k, w, h, x, Z - 40, 0x8a9ab0);
  },
  // Louisville: the white paddle steamer and the steel truss bridges over the wide river
  wharfside(k) {
    const white = 0xf4f2ee, x = 18, z = Z + 20;
    put(k.solid, 62, 4.6, 16, x, 2.3, z, 0x8a2c24); put(k.solid, 54, 6, 13, x, 7.6, z, white); put(k.solid, 42, 5.4, 11, x - 2, 13.3, z, white); put(k.solid, 13, 4.6, 8, x - 4, 18.3, z, white);
    for (const [x0, x1, y] of [[x - 24, x + 24, 7.6], [x - 20, x + 16, 13.3]]) windows(k, x0, x1, 4, y, z + (y > 12 ? 5.8 : 6.8), 1.8);
    for (const y of [10.6, 16]) put(k.solid, 56, 0.6, 15, x, y, z, 0xc0342c);
    for (const dx of [8, 16]) { tube(k.solid, 1.7, 1.7, 15, x + dx, 16, z, 0x22262c, 10); tube(k.solid, 2.5, 2.5, 1.6, x + dx, 30.4, z, 0xc0342c, 10); }
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; beam(k.solid, [x + 36, 7, z + 8], [x + 36 + Math.cos(a) * 7, 7 + Math.sin(a) * 7, z + 8], 1.2, 0xc0342c); }
    for (const [a, c] of [[-184, 0x8a929c], [-116, 0x8a929c], [-48, 0x8a929c]]) truss(k, a, a + 68, 13, 27, Z - 50, c, 8);
    for (const a of [52, 114]) truss(k, a, a + 62, 13, 24, Z - 50, 0x5a7288, 8);
    piers(k, -184, 176, 68, 13, Z - 50);
  },
  // Buffalo: the tan stepped city hall with its coloured crown, grain elevators by the lake
  grainside(k) {
    const tan = 0xd8b888;
    block(k, 26, 12, -66, Z, tan, { d: 14 }); block(k, 13, 15, -66, Z, tan, { y: 12, d: 11 }); for (const s of [-1, 1]) block(k, 6, 9, -66 + s * 9.5, Z, tan, { y: 12, d: 9 });
    [0xc0542c, 0xe0a030, 0x3f8a6a].forEach((c, i) => tube(k.solid, 6.4 - i * 1.6, 5 - i * 1.5, 2.4, -66, 27 + i * 2.4, Z, c, 12));
    for (let x = 4; x <= 54; x += 10) { tube(k.solid, 5.2, 5.2, 24, x, 0, Z, 0xbcb6a8); cap(k.solid, 5.2, x, 24, Z, 0x9aa0a4, 0.5); }
    put(k.solid, 62, 4.4, 7, 29, 28.6, Z, 0x8a5a48); put(k.solid, 10, 34, 10, 66, 17, Z, 0xbcb6a8); point(k.solid, 7.4, 4, 66, 34, Z, 0x8a5a48);
    windows(k, 4, 54, 7, 28.6, Z + 3.8, 1.6);
    for (const x of [96, 120, -130]) {
      tube(k.solid, 1.2, 0.8, 26, x, 0, Z - 20, 0xeef0f2, 8);
      for (let i = 0; i < 3; i++) { const a = i * 2.094 + x; beam(k.solid, [x, 26, Z - 18.6], [x + Math.cos(a) * 11, 26 + Math.sin(a) * 11, Z - 18.6], 1, 0xffffff); }
    }
  },
  // Portland: the green suspension bridge with its pointed arches, the sharp snow volcano
  rosewood(k) {
    const green = 0x3f9a78, z = Z + 10;
    put(k.solid, 340, 2, 8, 20, 9, z, green);
    for (const x of [2, 62]) {
      for (const s of [-1, 1]) put(k.solid, 3, 25, 5, x + s * 5, 12.5, z, green);
      beam(k.solid, [x - 5, 19, z], [x, 25, z], 2, green); beam(k.solid, [x, 25, z], [x + 5, 19, z], 2, green);
      beam(k.solid, [x - 5, 24, z], [x, 31, z], 2.4, green); beam(k.solid, [x, 31, z], [x + 5, 24, z], 2.4, green);
      for (const s of [-1, 1]) point(k.solid, 2.4, 6, x + s * 5, 25, z, green);
      tube(k.solid, 0.4, 0.15, 4, x, 31, z, green, 5); piers(k, x, x, 1, 9, z + 1);
    }
    cable(k, -44, 10, -3, 27, 3, 10, z + 3, green); cable(k, 7, 27, 57, 27, 16, 10, z + 3, green); cable(k, 67, 27, 108, 10, 3, 10, z + 3, green);
    mountain(k, 56, -630, 112, 74, 0x4a6488, 0.55);
  },
  // Boise: the sandstone capitol, the depot's bell tower, the flat-topped butte with its white cross
  foothill(k) {
    capitol(k, 12, Z, 0.86, 0xd8c4a0, 0xc8b088);
    put(k.solid, 0.8, 2.4, 0.8, 12, 33.6, Z, 0xe8b93c);
    block(k, 8, 22, 56, Z + 6, 0xd8c0a0, { d: 8 }); put(k.solid, 6, 3, 6, 56, 23.5, Z + 6, 0xd8c0a0); cap(k.solid, 3.6, 56, 25, Z + 6, 0xa8503c, 1.1);
    put(k.solid, 30, 8, 11, 58, 4, Z + 14, 0xd8c0a0); put(k.solid, 31, 1.6, 12, 58, 8.4, Z + 14, 0xa8503c);
    cutout(k.solid, [[40, 0], [78, 34], [88, 40], [150, 40], [164, 30], [220, 0]], -520, 0x8a7448, 20);
    put(k.solid, 2.2, 17, 2, 112, 48, -498, 0xffffff); put(k.solid, 9, 2.2, 2, 112, 52, -498, 0xffffff);
    for (const [x, w, h] of [[-72, 12, 15], [-54, 10, 20]]) block(k, w, h, x, Z - 20, 0x9a6a52);
  },
};
