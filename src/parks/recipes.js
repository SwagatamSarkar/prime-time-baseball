// Every park without its own plan is built here from a short recipe: an open centre field, its city's landmarks beyond it
// (landmarks.js), its own wall, and a city or country round the sides. The play camera sees only about 40 m up at 300 m out
// (5 degrees above level). Real places drawn as simple shapes: no names, no logos. Positive phi is toward right field.
import * as THREE from 'three';
import { forkRng } from '@prime-time/engine/core/rng.js';
import { wallR, polar } from '../wall.js';
import { seating, seatIn, roof, markers, lights, scoreboard, cityKit, ground, treeBelt, facing, flag, ridge, sheet, box, lambert, Batch } from './kit.js';
import { HEROES, put, tube } from './landmarks.js';

// ------------------------------------------------------------ the recipes
// wall: the wall's face. town: [towers, lowest, highest] on the two sides. land: the ground. water: a river, lake or sea
// across the middle. trees: how many. hills: colour of the far ridge. range: colour of far mountains, with snow or not.
// palms: along the back. cactus: round the desert. ships: small boats on the water. The landmarks are in landmarks.js.
const r = (wall, town, more = {}) => ({ wall, town, land: 0x55684a, trees: 60, ...more });
export const RECIPES = {
  gateway: r('brick', [22, 22, 40], { water: 0x55685a, trees: 40 }),
  midtown: r('pads', [46, 30, 74], { water: 0x2c4a66, land: 0x44484e, trees: 0 }),
  peachtree: r('pads', [22, 30, 90], { trees: 150 }),
  summit: r('pads', [16, 22, 60], { range: 0x596480, snow: true, trees: 70 }),
  sonoran: r('stone', [10, 24, 50], { land: 0xc29a6a, trees: 0, cactus: 70 }),
  bayou: r('pads', [24, 24, 62], { water: 0x4a6258, trees: 80 }),
  'capitol-mill': r('brick', [10, 18, 44], { trees: 120 }),
  prairie: r('planks', [8, 16, 40], { water: 0x4a6a78, land: 0x9aa25a, trees: 20 }),
  wasatch: r('pads', [12, 18, 40], { range: 0x6a6478, snow: true, land: 0x6a7a50, trees: 70 }),
  riverbend: r('planks', [8, 18, 40], { water: 0x3a6078, hills: 0x3c5a38, trees: 100 }),
  pinegrove: r('planks', [0, 0, 0], { land: 0x2f4a2e, hills: 0x34544a, trees: 190 }),
  gemcity: r('brick', [10, 16, 42], { trees: 80 }),
  harborwall: r('panels', [20, 30, 90], { water: 0x24506e, ships: true, trees: 20 }),
  soundside: r('pads', [22, 30, 80], { water: 0x2a5268, range: 0x5a6a82, snow: true, trees: 40 }),
  arroyo: r('pads', [12, 26, 66], { range: 0x7a7488, land: 0x8a8458, trees: 30, palms: 40 }),
  palmshore: r('pads', [18, 30, 96], { water: 0x1f8a9a, land: 0xd8c496, trees: 0, palms: 70 }),
  forgeyard: r('brick', [20, 30, 80], { water: 0x34505e, trees: 30 }),
  lakeshore: r('panels', [30, 22, 52], { water: 0x2f648e, trees: 20 }),
  millrace: r('stone', [20, 30, 80], { water: 0x3c5c70, trees: 60 }),
  embarcadero: r('pads', [20, 28, 80], { water: 0x2a6a90, trees: 0, palms: 50 }),
  songbird: r('brick', [20, 26, 80], { water: 0x3a5468, trees: 40 }),
  limestone: r('stone', [16, 24, 70], { land: 0x6a7448, hills: 0x6a6a48, trees: 90 }),
  goldbank: r('planks', [14, 22, 50], { water: 0x4a6a6a, trees: 130 }),
  wharfside: r('brick', [16, 22, 56], { water: 0x46625e, hills: 0x4a6444, trees: 50 }),
  grainside: r('brick', [10, 18, 46], { water: 0x2f5a7a, trees: 30 }),
  rosewood: r('ivy', [8, 18, 40], { hills: 0x2f4c38, land: 0x3c5a38, trees: 160 }),
  foothill: r('planks', [8, 16, 36], { land: 0x7a7a4a, hills: 0x7a6a44, trees: 60 }),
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

// ------------------------------------------------------------ the far mountains
function range(batch, rnd, color, snow) {
  for (const [x, w, h] of [[-190, 110, 55], [-105, 120, 70], [-10, 130, 80], [85, 105, 60], [170, 125, 66], [270, 100, 50], [-280, 100, 56]]) {
    const at = x + rnd() * 24 - 12, z = -620 - rnd() * 40;
    batch.add(new THREE.ConeGeometry(w, h, 7).translate(at, h / 2 - 1, z), color);
    if (snow) batch.add(new THREE.ConeGeometry(w * 0.36, h * 0.36, 7).translate(at, h * 0.82 - 0.6, z), 0xf4f6fa);
  }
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

/** The landmarks. After dark they are floodlit: its own colours, shaded by which way each face looks. */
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
  const own = { ...kit, solid: new Batch() };
  HEROES[park.id](own, rnd);
  grp.add(clear(own.solid, night));
  town(kit, rc, rnd);
  if (rc.hills !== undefined) ridge(solid, 660, -100, 100, (p) => 30 + 10 * Math.sin(p * 0.05 + park.id.length) + 6 * Math.sin(p * 0.13), rc.hills);
  if (rc.range !== undefined) range(solid, rnd, rc.range, rc.snow);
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
