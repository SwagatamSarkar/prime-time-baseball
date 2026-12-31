// Every park without its own plan is built here from a short recipe: an open centre field, one landmark beyond it, its own
// wall, and a city or country round the sides. The play camera sees only about 40 m up at 300 m out (5 degrees above level),
// so landmarks are kept low and wide. Real places drawn as simple shapes: no names, no logos. Positive phi is toward right field.
import * as THREE from 'three';
import { forkRng } from '@prime-time/engine/core/rng.js';
import { wallR, polar } from '../wall.js';
import { seating, seatIn, roof, markers, lights, scoreboard, cityKit, ground, treeBelt, facing, flag, ridge, sheet, box, lambert, Batch } from './kit.js';

// ------------------------------------------------------------ the recipes
// hero: the landmark. tint: its colour. wall: the wall's face. town: [towers, lowest, highest] on the two sides.
// lit: a landmark that was hard to make out is drawn clear of the city's haze, and floodlit after dark.
// land: the ground. water: a river, lake or sea across the middle. trees: how many. hills: colour of the far ridge. palms: along the back.
const r = (hero, tint, wall, town, more = {}) => ({ hero, tint, wall, town, land: 0x55684a, trees: 60, ...more });
export const RECIPES = {
  gateway: r('arch', 0xdce3ea, 'brick', [22, 22, 62], { water: 0x55685a, trees: 40 }),
  midtown: r('suspension', 0xb8a48c, 'pads', [46, 38, 130], { water: 0x2c4a66, land: 0x44484e, trees: 0 }),
  peachtree: r('dome', 0xe8b93c, 'pads', [22, 36, 110], { trees: 150 }),
  summit: r('range', 0x596480, 'pads', [16, 22, 72], { snow: true, trees: 70 }),
  sonoran: r('mesa', 0x8a3e28, 'stone', [10, 28, 70], { land: 0xc29a6a, trees: 0, cactus: 70, hills: 0x9a6a58 }),
  bayou: r('bigdome', 0xe6e8ea, 'pads', [24, 34, 116], { water: 0x4a6258, trees: 80 }),
  'capitol-mill': r('mill', 0xc8583a, 'brick', [10, 18, 44], { trees: 120, lit: true }),
  prairie: r('elevators', 0xd8d4c8, 'planks', [5, 16, 34], { land: 0x9aa25a, trees: 20 }),
  wasatch: r('range', 0x6a6478, 'pads', [12, 18, 48], { snow: true, land: 0x6a7a50, trees: 70, spires: true }),
  riverbend: r('truss', 0xc8482c, 'planks', [8, 18, 40], { water: 0x3a6078, hills: 0x3c5a38, trees: 100, lit: true }),
  pinegrove: r('firs', 0x2c4a32, 'planks', [0, 0, 0], { land: 0x2f4a2e, hills: 0x34544a, trees: 190 }),
  gemcity: r('clocktower', 0x9a5240, 'brick', [10, 16, 42], { trees: 80 }),
  harborwall: r('lighthouse', 0xf2f0ea, 'panels', [20, 30, 100], { water: 0x24506e, ships: true, trees: 20 }),
  soundside: r('needle', 0xe4e8ec, 'pads', [22, 30, 90], { water: 0x2a5268, range: 0x5a6a82, snow: true, trees: 40 }),
  arroyo: r('observatory', 0xfff6e0, 'pads', [12, 26, 76], { land: 0x8a8458, trees: 30, palms: 40, hills: 0x7a7048, lit: true }),
  palmshore: r('deco', 0xf6d8c8, 'pads', [18, 30, 96], { water: 0x1f8a9a, land: 0xd8c496, trees: 0, palms: 70 }),
  forgeyard: r('mill', 0x8a4434, 'brick', [20, 30, 96], { water: 0x34505e, trees: 30 }),
  lakeshore: r('needle', 0xc8ccd4, 'panels', [30, 40, 118], { water: 0x2f648e, trees: 20 }),
  millrace: r('archbridge', 0xc8b498, 'stone', [20, 30, 90], { water: 0x3c5c70, trees: 60 }),
  embarcadero: r('tallship', 0xfffdf4, 'pads', [20, 28, 88], { water: 0x2a6a90, trees: 0, palms: 50 }),
  songbird: r('truss', 0xa048d0, 'brick', [20, 26, 92], { water: 0x3a5468, trees: 40, lit: true }),
  limestone: r('dome', 0xe0704c, 'stone', [16, 24, 84], { land: 0x6a7448, hills: 0x6a6a48, trees: 90, lit: true }),
  goldbank: r('truss', 0xe0a820, 'planks', [14, 22, 58], { water: 0x4a6a6a, trees: 130 }),
  wharfside: r('steamboat', 0xf4f2ee, 'brick', [16, 22, 64], { water: 0x46625e, hills: 0x4a6444, trees: 50 }),
  grainside: r('elevators', 0xbcb6a8, 'brick', [10, 18, 52], { water: 0x2f5a7a, trees: 30 }),
  rosewood: r('peak', 0x34487c, 'ivy', [8, 18, 46], { snow: true, hills: 0x2f4c38, land: 0x3c5a38, trees: 160, lit: true }),
  foothill: r('dome', 0x24a890, 'planks', [8, 16, 40], { land: 0x7a7a4a, range: 0x54482f, trees: 60, lit: true }),
};

// ------------------------------------------------------------ the stands: seats round the sides, an open middle
function blocksFor(park) {
  const big = park.cap > 0.8, mid = park.cap > 0.4, rows = big ? 9 : mid ? 8 : 6, depth = big ? 10 : mid ? 9 : 7;
  const side = { back: 2.2, depth, rows, y: (h) => h + 0.9, rise: 0.55, share: 0.3 };
  const out = [{ ...side, id: 'lowerR', from: 46, to: 180 }, { ...side, id: 'lowerL', from: -180, to: -46 }];
  if (mid) {
    const up = { back: depth + 3.5, depth: big ? 8 : 6, rows: big ? 6 : 4, y: () => 9.8, rise: 0.75, share: 0.09 }, a = big ? 92 : 122;
    out.push({ ...up, id: 'upperR', from: a, to: 180 }, { ...up, id: 'upperL', from: -180, to: -a });
  }
  const bleach = { back: 3, depth: big ? 9 : 7, rows: big ? 8 : 5, y: (h) => h + 0.2, rise: 0.48, share: 0.1 };
  out.push({ ...bleach, id: 'bleachL', from: -45, to: -18 }, { ...bleach, id: 'bleachR', from: 18, to: 45 });
  out.push({ id: 'lawn', from: -18, to: 18, back: 3, depth: 8, rows: 1, y: () => 1.2, rise: 0.2, share: 0.04, lawn: true });
  return out;
}

// ------------------------------------------------------------ wall faces: one tile each, painted on a canvas
const css = (n, l = 0) => '#' + new THREE.Color(n).offsetHSL(0, 0, l).getHexString();
const FACES = {
  brick(g, W, H, c, rnd) {
    g.fillStyle = '#c9bcae'; g.fillRect(0, 0, W, H);
    for (let y = 0, row = 0; y < H; y += 16, row++) for (let x = -32 * (row % 2); x < W; x += 64) { g.fillStyle = css(c, (rnd() - 0.5) * 0.1); g.fillRect(x + 2, y + 2, 60, 12); }
  },
  stone(g, W, H, c, rnd) {
    g.fillStyle = css(c, -0.1); g.fillRect(0, 0, W, H);
    for (let y = 0, row = 0; y < H; y += 32, row++) for (let x = -24 * (row % 2); x < W; x += 51.2) { g.fillStyle = css(c, (rnd() - 0.35) * 0.18); g.fillRect(x + 2, y + 3, 48, 27); }
  },
  planks(g, W, H, c, rnd) {
    for (let x = 0; x < W; x += 16) { g.fillStyle = css(c, (rnd() - 0.5) * 0.09); g.fillRect(x, 0, 16, H); g.fillStyle = css(c, -0.14); g.fillRect(x, 0, 2, H); }
  },
  panels(g, W, H, c) {
    g.fillStyle = css(c); g.fillRect(0, 0, W, H);
    g.fillStyle = css(c, 0.09); g.fillRect(0, 0, 4, H); g.fillRect(0, H * 0.3, W, 2); g.fillStyle = css(c, -0.1); g.fillRect(4, 0, 4, H);
  },
  pads(g, W, H, c) {
    g.fillStyle = css(c); g.fillRect(0, 0, W, H);
    g.fillStyle = css(c, -0.12); for (let x = 0; x < W; x += 64) g.fillRect(x, 0, 5, H);
    g.fillStyle = css(c, 0.1); g.fillRect(0, 0, W, 8);
  },
  ivy(g, W, H, c, rnd) {
    g.fillStyle = '#2c5a28'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) { g.fillStyle = ['#3c7a30', '#4e8e38', '#23491f', '#5f9c40'][Math.floor(rnd() * 4)]; g.beginPath(); g.arc(rnd() * W, rnd() * H, 2.5 + rnd() * 3, 0, 6.3); g.fill(); }
  },
};
function wallFaces(park, face) {
  const grp = new THREE.Group();
  for (const [from, to] of [[-128, -46], [-46, 46], [46, 128]]) {
    const rnd = forkRng(41, 'wall' + park.id);
    grp.add(facing(park, from, to, () => 0.02, (h) => h - 0.03, (g, W, H) => FACES[face](g, W, H, park.look.wall, rnd), { tile: 6 }));
  }
  return grp;
}

// ------------------------------------------------------------ the landmarks, standing about 300 m out in straight centre
const Z = -300;
function beam(batch, a, b, thick, color) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
  batch.add(new THREE.BoxGeometry(thick, len, thick).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), color);
}
const put = (batch, w, h, d, x, y, z, color) => batch.add(box(w, h, d, x, y, z), color);
const tube = (batch, r0, r1, h, x, y, z, color, seg = 16) => batch.add(new THREE.CylinderGeometry(r1, r0, h, seg).translate(x, y + h / 2, z), color);
const cap = (batch, rad, x, y, z, color) => batch.add(new THREE.SphereGeometry(rad, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(x, y, z), color);
const gable = (batch, rad, h, seg, x, y, z, color) => batch.add(new THREE.ConeGeometry(rad, h, seg).rotateY(Math.PI / 4).translate(x, y + h / 2, z), color);
/** A cone with a snow cap. */
function mountain(batch, x, z, w, h, color, snow) {
  batch.add(new THREE.ConeGeometry(w, h, 7).translate(x, h / 2 - 1, z), color);
  if (snow) batch.add(new THREE.ConeGeometry(w * 0.36, h * 0.36, 7).translate(x, h * 0.82 - 0.6, z), 0xf4f6fa);
}
/** A row of lit windows. */
function windows(batch, x0, x1, step, y, z, night, size = 2.4) {
  for (let x = x0; x <= x1 + 0.01; x += step) put(batch, size, size * 1.25, 0.4, x, y, z, night ? 0xffd98a : 0x2c3646);
}

const HEROES = {
  arch(k, c) {
    const pt = (u) => [(u - 0.5) * 116, 46 * (1 - Math.pow(Math.abs(u - 0.5) * 2, 2.2)), Z];
    for (let i = 0; i < 28; i++) beam(k.solid, pt(i / 28), pt((i + 1) / 28), 5.5 - 2.4 * Math.sin((i + 0.5) / 28 * Math.PI), c);
    put(k.solid, 36, 12, 16, 0, 6, Z - 30, 0xd8c8ac); gable(k.solid, 9, 9, 4, 0, 12, Z - 30, 0x4f7a68);
  },
  suspension(k, c) {
    for (const x of [-48, 48]) {
      for (const s of [-1, 1]) put(k.solid, 5, 42, 7, x + s * 6, 21, Z, c);
      put(k.solid, 19, 6, 8, x, 39, Z, c); put(k.solid, 19, 3, 8, x, 24, Z, c);
    }
    put(k.solid, 500, 3, 9, 0, 11, Z, 0x5a6470);
    for (const [x0, y0, x1, y1, sag] of [[-130, 12, -48, 42, 4], [-48, 42, 48, 42, 27], [48, 42, 130, 12, 4]]) {
      const at = (u) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - 4 * sag * u * (1 - u), Z + 4];
      for (let i = 0; i < 16; i++) { beam(k.solid, at(i / 16), at((i + 1) / 16), 1, 0x39424e); beam(k.solid, at(i / 16), [at(i / 16)[0], 11, Z + 4], 0.35, 0x39424e); if (k.night) put(k.glow, 1.2, 1.2, 1.2, ...at(i / 16), 0xfff2cc); }
    }
  },
  truss(k, c) {
    const top = (x) => 14 + 24 * Math.max(0, Math.cos(x / 75 * Math.PI / 2));
    put(k.solid, 480, 2.4, 10, 0, 12, Z, 0x4a5058);
    for (let x = -72; x < 72; x += 12) for (const z of [Z - 4, Z + 4]) {
      beam(k.solid, [x, top(x), z], [x + 12, top(x + 12), z], 2, c); beam(k.solid, [x, 12, z], [x, top(x), z], 1.3, c);
      beam(k.solid, [x, x < 0 ? 12 : top(x), z], [x + 12, x < 0 ? top(x + 12) : 12, z], 0.9, c);
      if (k.night && z > Z) put(k.glow, 1.3, 1.3, 1.3, x, top(x) + 1.4, z, 0xfff2cc);
    }
    for (let x = -192; x <= 192; x += 48) put(k.solid, 7, 12, 12, x, 6, Z, 0xa89c8c);
  },
  archbridge(k, c) {
    put(k.solid, 420, 4, 12, 0, 22, Z, c); put(k.solid, 420, 2, 13, 0, 25, Z, 0xa89478);
    for (let x = -168; x <= 168; x += 42) {
      put(k.solid, 8, 22, 14, x, 11, Z, c);
      for (let i = 0; i < 10; i++) { const at = (u) => [x + 4 + u * 34, 6 + 14 * Math.sin(u * Math.PI), Z + 5]; beam(k.solid, at(i / 10), at((i + 1) / 10), 3, c); }
    }
    for (let x = -160; x <= 160; x += 20) { put(k.solid, 0.8, 5, 0.8, x, 28, Z + 5, 0x2c323a); put(k.glow, 1.6, 1.6, 1.6, x, 31, Z + 5, k.night ? 0xffd98a : 0xf4f0e0); }
  },
  dome(k, c) {                                                                  // a statehouse
    const stone = 0xe4d8c0;
    put(k.solid, 92, 15, 24, 0, 7.5, Z, stone); put(k.solid, 96, 2, 26, 0, 16, Z, 0xf4ecdc); put(k.solid, 34, 21, 28, 0, 10.5, Z + 2, stone);
    for (let x = -14; x <= 14; x += 4) tube(k.solid, 1, 1, 16, x, 1, Z + 17, 0xf8f4ea, 8);
    put(k.solid, 34, 2, 6, 0, 18, Z + 16, 0xf8f4ea);
    windows(k.solid, -44, -20, 6, 8, Z + 12.4, k.night); windows(k.solid, 20, 44, 6, 8, Z + 12.4, k.night);
    tube(k.solid, 12, 12, 9, 0, 21, Z, stone); cap(k.solid, 13, 0, 30, Z, c); tube(k.solid, 2.4, 2.4, 5, 0, 42, Z, stone, 8); gable(k.solid, 2.4, 5, 6, 0, 47, Z, c);
  },
  bigdome(k, c) {
    tube(k.solid, 62, 60, 18, 0, 0, Z - 20, 0x8a929c, 28);
    k.solid.add(new THREE.SphereGeometry(61, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.4, 1).translate(0, 18, Z - 20), c);
    for (let a = -1.4; a <= 1.4; a += 0.2) put(k.solid, 2, 18, 2, Math.sin(a) * 62, 9, Z - 20 + Math.cos(a) * 62, 0xd8dee4);
    for (let a = -1.3; a <= 1.3; a += 0.2) put(k.night ? k.glow : k.solid, 7, 4, 1, Math.sin(a) * 62.4, 11, Z - 20 + Math.cos(a) * 62.4, k.night ? 0x70c0f0 : 0x3a5a7a);
  },
  observatory(k, c) {                                                           // a white building with domes on a hill
    k.solid.add(new THREE.SphereGeometry(70, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.5, 0.3, 0.7).translate(0, -1, Z), 0x6c6c40);
    put(k.solid, 66, 9, 16, 0, 23.5, Z, c); put(k.solid, 22, 13, 18, 0, 25.5, Z, c);
    cap(k.solid, 10, 0, 32, Z, 0x8fb0a0); for (const s of [-1, 1]) { tube(k.solid, 6, 6, 11, s * 33, 20, Z, c); cap(k.solid, 6.4, s * 33, 31, Z, 0x8fb0a0); }
    windows(k.solid, -28, 28, 5.6, 23.5, Z + 9.4, k.night, 1.8);
  },
  mill(k, c) {                                                                  // brick works with saw-tooth roofs and two stacks
    put(k.solid, 100, 18, 22, 0, 9, Z, c);
    for (let x = -42; x <= 42; x += 14) gable(k.solid, 8, 8, 4, x, 18, Z, 0x4a4446);
    windows(k.solid, -46, 46, 7.6, 6, Z + 11.4, k.night); windows(k.solid, -46, 46, 7.6, 13, Z + 11.4, k.night);
    for (const [x, h] of [[-30, 46], [34, 38]]) { tube(k.solid, 4, 3, h, x, 0, Z - 16, c); tube(k.solid, 3.6, 3.6, 3, x, h - 4, Z - 16, 0xf2ead8); }
    for (const [dx, dz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) beam(k.solid, [62 + dx * 1.4, 0, Z + dz * 1.4], [62 + dx, 26, Z + dz], 0.8, 0x3a404a);
    tube(k.solid, 8, 8, 11, 62, 26, Z, 0xd8d0c0); gable(k.solid, 9, 6, 8, 62, 37, Z, 0x8a3a2c);
  },
  elevators(k, c) {
    for (let x = -50; x <= 10; x += 10) { tube(k.solid, 5.4, 5.4, 36, x, 0, Z, c); cap(k.solid, 5.4, x, 36, Z, 0x9aa0a4); }
    put(k.solid, 66, 6, 7, -20, 42, Z, 0x8a5a48); put(k.solid, 12, 52, 12, 20, 26, Z, c); gable(k.solid, 9, 7, 4, 20, 52, Z, 0x8a5a48);
    windows(k.solid, -48, 8, 8, 42, Z + 3.8, k.night, 1.8);
    for (const x of [48, 72, -82]) {
      tube(k.solid, 1.4, 0.9, 34, x, 0, Z, 0xeef0f2, 8);
      for (let i = 0; i < 3; i++) { const a = i * 2.094 + x; beam(k.solid, [x, 34, Z + 1.6], [x + Math.cos(a) * 15, 34 + Math.sin(a) * 15, Z + 1.6], 1.2, 0xffffff); }
    }
  },
  clocktower(k, c) {
    put(k.solid, 62, 15, 20, 0, 7.5, Z, c); put(k.solid, 66, 2, 22, 0, 16, Z, 0xf0e4cc);
    windows(k.solid, -27, 27, 6, 8, Z + 10.4, k.night);
    put(k.solid, 15, 40, 15, 0, 20, Z + 4, c); put(k.solid, 17, 2, 17, 0, 40, Z + 4, 0xf0e4cc);
    k.glow.add(new THREE.CircleGeometry(5, 20).translate(0, 32, Z + 11.8), k.night ? 0xfff0c0 : 0xf8f6ee);
    put(k.solid, 0.8, 4, 0.4, 0, 33.6, Z + 12.2, 0x14181c); put(k.solid, 3, 0.8, 0.4, 1.4, 32, Z + 12.2, 0x14181c);
    gable(k.solid, 11, 15, 4, 0, 41, Z + 4, 0x3f6a58);
    for (const x of [-52, 50]) { put(k.solid, 18, 20 + (x > 0 ? 6 : 0), 14, x, 10, Z, 0xb08a6c); gable(k.solid, 12, 8, 4, x, x > 0 ? 26 : 20, Z, 0x5a4a48); }
  },
  lighthouse(k, c) {
    put(k.solid, 70, 5, 34, -10, 2.5, Z, 0x6e6a64);
    for (let i = 0; i < 6; i++) tube(k.solid, 8 - i * 0.6, 7.4 - i * 0.6, 6, -10, 5 + i * 6, Z, i % 2 ? 0xc0342c : c);
    tube(k.solid, 6, 6, 1, -10, 41, Z, 0x2c323a); tube(k.glow, 3, 3, 4, -10, 42, Z, k.night ? 0xfff2b0 : 0xbfe0f0, 8); gable(k.solid, 4.4, 4, 8, -10, 46, Z, 0xc0342c);
    put(k.solid, 16, 9, 12, -30, 9.5, Z, c); gable(k.solid, 11, 6, 4, -30, 14, Z, 0xc0342c);
    for (const x of [28, 58]) { put(k.solid, 22, 11, 14, x, 5.5, Z, 0x8a4a3a); gable(k.solid, 14, 7, 4, x, 11, Z, 0x4a4446); windows(k.solid, x - 8, x + 8, 5.4, 6, Z + 7.4, k.night, 1.8); }
  },
  needle(k, c) {                                                                // a viewing tower; the pod sits low enough to see
    for (const [dx, dz] of [[-12, 8], [12, 8], [0, -12]]) beam(k.solid, [dx, 0, Z + dz], [0, 32, Z], 3, c);
    tube(k.solid, 3, 2.4, 70, 0, 0, Z, c, 10); tube(k.solid, 5, 17, 5, 0, 29, Z, c, 24); tube(k.solid, 17, 17, 2, 0, 34, Z, 0xd8602c, 24); tube(k.solid, 14, 4, 5, 0, 36, Z, c, 24);
    for (let a = -1.5; a <= 1.5; a += 0.3) put(k.glow, 2.4, 1.6, 0.6, Math.sin(a) * 16.4, 33.2, Z + Math.cos(a) * 16.4, k.night ? 0xffd98a : 0x7ab0d8);
    tube(k.solid, 0.6, 0.3, 18, 0, 70, Z, 0xeeeeee, 6);
  },
  deco(k, c) {                                                                  // pastel hotels along the far shore
    const tones = [c, 0x9fdcd0, 0xf6b8c4, 0xf8e8a8, 0xbcd0f4, 0xf6c8a0];
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * 22, h = 17 + (i * 7) % 13, t = tones[i % tones.length];
      put(k.solid, 18, h, 14, x, h / 2, Z, t); put(k.solid, 10, 4, 14, x, h + 2, Z, t); put(k.solid, 2.4, h + 9, 2, x, (h + 9) / 2, Z + 7.4, 0xffffff);
      for (let y = 5; y < h - 2; y += 5) put(k.night ? k.glow : k.solid, 15, 1.8, 0.4, x, y, Z + 7.2, k.night ? 0xff8ac0 : 0x4a7a92);
    }
  },
  tallship(k, c, rnd) {
    for (const [x, s] of [[-12, 1.25], [56, 0.8]]) {
      put(k.solid, 60 * s, 8 * s, 12, x, 4 * s, Z, 0x5a3422); put(k.solid, 62 * s, 1.6, 13, x, 8 * s, Z, 0xf2c230);
      beam(k.solid, [x + 30 * s, 8 * s, Z], [x + 46 * s, 15 * s, Z], 1.2, 0x8a6a4a);
      for (const dx of [-18, 0, 18]) {
        put(k.solid, 1.8, 34 * s, 1.8, x + dx * s, 8 * s + 17 * s, Z, 0x3a2418);
        for (const y of [20, 31, 40]) put(k.solid, 16 * s, 0.9, 1.6, x + dx * s, y * s + 2, Z + 1.2, 0x3a2418);
        for (const [y, w] of [[16, 15], [27, 12], [36, 8]]) put(k.solid, w * s, 8 * s, 1.2, x + dx * s, y * s + 2, Z + 1, c);
        flag(k.solid, x + dx * s, 42 * s - 2, Z, 0xd8262f, s);
      }
    }
    for (let i = 0; i < 9; i++) { const x = -150 + rnd() * 300, z = Z + 20 + rnd() * 30; put(k.solid, 5, 1.2, 2, x, 0.8, z, 0xf2f0ea); k.solid.quad([x, 1, z], [x + 4, 2, z], [x, 11, z], [x, 11, z], 0xffffff); }
  },
  steamboat(k, c) {
    put(k.solid, 76, 6, 16, 0, 3, Z, 0x8a2c24); put(k.solid, 66, 8, 13, 0, 10, Z, c); put(k.solid, 52, 7, 11, -2, 17.5, Z, c); put(k.solid, 16, 6, 8, -4, 24, Z, c);
    for (const [x0, x1, y] of [[-30, 30, 10], [-25, 21, 17.5]]) windows(k.solid, x0, x1, 5, y, Z + (y > 12 ? 5.8 : 6.8), k.night, 2.2);
    for (const y of [14, 21]) put(k.solid, 68, 0.8, 15, 0, y, Z, 0xc0342c);
    for (const x of [8, 18]) { tube(k.solid, 2.2, 2.2, 22, x, 21, Z, 0x22262c, 10); tube(k.solid, 3.2, 3.2, 2, x, 42, Z, 0xc0342c, 10); }
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; beam(k.solid, [44, 9, Z + 8], [44 + Math.cos(a) * 9, 9 + Math.sin(a) * 9, Z + 8], 1.4, 0xc0342c); }
    put(k.solid, 300, 3, 8, 0, 14, Z - 70, 0x5a6a7a); for (let x = -144; x <= 144; x += 36) put(k.solid, 4, 13, 6, x, 6.5, Z - 70, 0xa89c8c);
  },
  firs(k, c, rnd) {                                                             // tall trees and a lodge
    for (let i = 0; i < 90; i++) {
      const x = -170 + rnd() * 340, mid = Math.abs(x) < 34, z = Z + (mid ? -50 : 0) + rnd() * 40 - 20, h = mid ? 22 + rnd() * 10 : 28 + rnd() * 22;
      const t = new THREE.Color(c).offsetHSL(0, 0, (rnd() - 0.5) * 0.07).getHex();
      for (const [y, w, hh] of [[0.12, 0.24, 0.5], [0.38, 0.19, 0.42], [0.62, 0.13, 0.38]]) k.solid.add(new THREE.ConeGeometry(h * w, h * hh, 7).translate(x, h * (y + hh / 2), z), t);
    }
    put(k.solid, 40, 11, 14, 0, 5.5, Z, 0x8a5a3a); gable(k.solid, 24, 12, 4, 0, 11, Z, 0x5a3a2c); windows(k.solid, -15, 15, 6, 6, Z + 7.4, k.night);
  },
  range(k, c, rnd, rc) {
    for (const [x, w, h] of [[-190, 110, 55], [-105, 120, 72], [-10, 130, 88], [85, 105, 62], [170, 125, 78], [270, 100, 52], [-280, 100, 58]]) mountain(k.solid, x + rnd() * 24 - 12, -620 - rnd() * 40, w, h, c, rc.snow);
  },
  peak(k, c, rnd, rc) { mountain(k.solid, 0, -610, 150, 96, c, rc.snow); mountain(k.solid, -190, -640, 110, 52, c, false); mountain(k.solid, 200, -640, 120, 46, c, false); },
  mesa(k, c, rnd) {
    for (const [x, w, h] of [[-40, 74, 42], [70, 30, 52], [120, 18, 34], [-170, 66, 30], [200, 50, 26]]) {
      const z = -390 - rnd() * 50;
      tube(k.solid, w * 0.9, w * 0.66, h, x * 1.3, 0, z, c, 9); tube(k.solid, w * 0.66, w * 0.64, 6, x * 1.3, h, z, 0xd8905c, 9); tube(k.solid, w * 0.8, w * 0.75, 4, x * 1.3, h * 0.45, z, 0x8a4430, 9);
    }
  },
};

/** The play camera cuts the sky off low, so each landmark is pressed down until its top is in the picture. */
const TALL = { arch: 0.7, dome: 0.72, needle: 0.66, lighthouse: 0.72, tallship: 0.86, truss: 0.82, suspension: 0.76, range: 0.56, peak: 0.56, clocktower: 0.68, mill: 0.76, elevators: 0.7, observatory: 0.8, mesa: 0.9, steamboat: 0.82, firs: 0.75 };
function landmark(kit, name, tint, rnd, rc) {
  const batches = [kit.solid, kit.glow], start = batches.map((b) => b.pos.length), tall = TALL[name] ?? 1;
  HEROES[name](kit, tint, rnd, rc);
  batches.forEach((b, n) => { for (let i = start[n] + 1; i < b.pos.length; i += 3) b.pos[i] *= tall; });
}

// ------------------------------------------------------------ the sides: a town, palms, cactus
function town(k, rc, rnd) {
  const [n, lo, hi] = rc.town;
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? 1 : -1, p = side * (16 + rnd() * 64), dist = 270 + rnd() * 200 + (Math.abs(p) < 24 ? 120 : 0), t = k.site(p, dist);
    const w = 14 + rnd() * 14, h = lo + rnd() * rnd() * (hi - lo), glassy = hi > 60 && rnd() < 0.55;
    const tones = glassy ? [0x8a9ab0, 0x6a7a90, 0xa8bccc, 0x7890ac] : [0xb8b4ac, 0x9a6a52, 0xc8b49a, 0x8a5a48, 0xd0c8ba];
    t.block(glassy ? k.glass : k.stone, w, w * 0.75, 0, h, tones[Math.floor(rnd() * tones.length)]);
    if (h > 40) t.block(k.solid, w * 0.45, w * 0.4, h, h + 3, 0x6c737c);
  }
}
function palm(batch, x, z, h) {
  tube(batch, 0.45, 0.28, h, x, 0, z, 0x8a6a4a, 6);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), at = (d, side, y) => [x + c * d - s * side, h + y, z + s * d + c * side];
    batch.quad(at(0, -0.4, 0.3), at(0, 0.4, 0.3), at(2.4, 0.6, 0.7), at(2.4, -0.6, 0.7), 0x3f7a38);
    batch.quad(at(2.4, -0.6, 0.7), at(2.4, 0.6, 0.7), at(4.6, 0.05, -1), at(4.6, -0.05, -1), 0x4c8a3e);
  }
}
function cactus(batch, x, z, h) {
  put(batch, 1.1, h, 1.1, x, h / 2, z, 0x4a7a44);
  for (const [s, y] of [[-1, 0.45], [1, 0.6]]) { put(batch, 1.6, 0.8, 0.8, x + s * 1.2, h * y, z, 0x4a7a44); put(batch, 0.8, h * 0.32, 0.8, x + s * 1.9, h * (y + 0.14), z, 0x4a7a44); }
}

/** A landmark with no haze on it. After dark it is floodlit: its own colours, shaded by which way each face looks. */
function clear(batch, night) {
  const mesh = batch.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }));
  if (!night) return mesh;
  const g = mesh.geometry, n = g.attributes.normal, col = g.attributes.color;
  for (let i = 0; i < col.count; i++) { const k = 0.5 + 0.25 * Math.max(0, n.getZ(i)) + 0.1 * Math.max(0, n.getY(i)); col.setXYZ(i, col.getX(i) * k, col.getY(i) * k, col.getZ(i) * k); }
  mesh.material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false });
  return mesh;
}

function backdrop(park, rc, look, tier) {
  const rnd = forkRng(53, 'recipe' + park.id), grp = new THREE.Group(), kit = cityKit(look), { night, solid, glow } = kit, low = tier === 'low';
  if (rc.water !== undefined) {
    const water = new Batch(), colour = new THREE.Color(rc.water).multiplyScalar(night ? 0.45 : 1).getHex();
    sheet(water, -110, 110, (p) => wallR(park, Math.max(-45, Math.min(45, p))) + 75, 560, colour, 0.06);
    grp.add(water.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
    for (let i = 0; i < (low ? 40 : 110); i++) {
      const p = -55 + rnd() * 110, [x, z] = polar(225 + rnd() * 260, p), w = 1.5 + rnd() * 4;
      (night ? glow : solid).quad([x - w, 0.14, z], [x + w, 0.14, z], [x + w, 0.14, z + 0.8], [x - w, 0.14, z + 0.8], night ? (rnd() < 0.5 ? 0x5a6a8a : 0x8a6a40) : 0xc0dce8);
    }
  }
  if (rc.lit) {
    const own = { ...kit, solid: new Batch() };
    landmark(own, rc.hero, rc.tint, rnd, rc);
    grp.add(clear(own.solid, night));
  } else landmark(kit, rc.hero, rc.tint, rnd, rc);
  town(kit, rc, rnd);
  if (rc.hills !== undefined) ridge(solid, 660, -100, 100, (p) => 30 + 10 * Math.sin(p * 0.05 + park.id.length) + 6 * Math.sin(p * 0.13), rc.hills);
  if (rc.range !== undefined) landmark(kit, 'range', rc.range, rnd, rc);
  if (rc.spires) for (const x of [-9, 0, 9]) { put(solid, 6, 22 + (x ? 0 : 8), 8, x, x ? 11 : 15, -360, 0xe8e2d4); gable(solid, 4.6, 14, 4, x, x ? 22 : 30, -360, 0xc8ced4); }
  if (rc.ships) for (let i = 0; i < 8; i++) { const [x, z] = polar(235 + rnd() * 60, -34 + rnd() * 68); put(solid, 8, 1.6, 3, x, 1, z, i % 3 ? 0xf2f0ea : 0x14305a); solid.quad([x, 1.6, z], [x + 4, 3, z], [x, 12, z], [x, 12, z], 0xffffff); }
  const count = (n) => Math.round(n * (low ? 0.5 : 1));
  for (let i = 0; i < count(rc.palms || 0); i++) { const s = i % 2 ? 1 : -1, [x, z] = polar(175 + rnd() * 45, s * (14 + rnd() * 72)); palm(solid, x, z, 7 + rnd() * 5); }
  for (let i = 0; i < count(rc.cactus || 0); i++) { const [x, z] = polar(165 + rnd() * 200, -90 + rnd() * 180); cactus(solid, x, z, 4 + rnd() * 6); }
  if (night) for (let p = -80; p <= 80; p += 8) { if (Math.abs(p) < 12) continue; const [x, z] = polar(wallR(park, Math.max(-45, Math.min(45, p))) + 28, p); put(solid, 0.2, 6, 0.2, x, 3, z, 0x3a404a); put(glow, 0.8, 0.8, 0.8, x, 6.3, z, 0xffdc9a); }
  grp.add(...kit.meshes(), ground(rc.land));
  if (rc.trees) for (const [from, to] of [[-100, -17], [17, 100]]) grp.add(treeBelt(park, rnd, kit, tier, { count: rc.trees, from, to, near: 24, depth: 45 }));
  return grp;
}

// ------------------------------------------------------------ one park from one recipe
function mark(g, x, y, w, h) { g.fillStyle = '#f4f4ee'; g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w, y + h / 2); g.lineTo(x + w / 2, y + h); g.lineTo(x, y + h / 2); g.closePath(); g.fill(); }
const TOWERS = [[-146, 26], [-94, 20], [-54, 18], [54, 18], [94, 20], [146, 26]];

function plan(id, rc) {
  let cache = null;
  const blocks = (park) => (cache ||= blocksFor(park));
  return {
    seat: (park, rnd) => seatIn(blocks(park))(park, rnd),
    stands(park) {
      const s = seating(park, blocks(park));
      if (park.cap > 0.3) roof(s, park, { from: park.cap > 0.8 ? 100 : 128, y: park.cap > 0.4 ? 16.4 : 11, post: park.cap > 0.4 ? 18.2 : 12.8 });
      for (const p of [-40, -31, -23, 23, 31, 40]) { const [x, z] = polar(wallR(park, p) + 11.5, p); flag(s, x, 6, z, p % 2 ? park.look.wallTop : 0xf4f4ee, 0.75); }
      return s.mesh(lambert());
    },
    lights: (park, look) => lights(park, look, park.cap > 0.4 ? TOWERS : TOWERS.filter((_, i) => i % 3 !== 1), { h: park.cap > 0.4 ? 34 : 26 }),
    // the board stands off to the left, so the middle stays open for the landmark
    scoreboard: (park, home, away) => scoreboard(park, home, away, { phi: -6, back: 16, w: 17.6, h: 7.6, y: 9.6, welcome: `Welcome to ${park.city}`, mark }),
    backdrop: (park, look, tier) => backdrop(park, rc, look, tier),
    extras: (park) => new THREE.Group().add(wallFaces(park, rc.wall), markers(park)),
    camera: { skyY: 24, cheer: [-30, 30], fromField: true },
  };
}
export const RECIPE_PARKS = Object.fromEntries(Object.entries(RECIPES).map(([id, rc]) => [id, plan(id, rc)]));
