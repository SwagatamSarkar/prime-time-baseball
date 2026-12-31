// Northside Grounds, Chicago. A leaf-covered wall, open bleachers across the outfield, the tall hand-turned scoreboard over
// centre with its clock and flags, brick flats with seats on their roofs across the street, the lake off to the right and the
// downtown towers far away. Real places drawn as simple shapes: no names, no logos. Positive phi is toward right field.
import * as THREE from 'three';
import { forkRng } from '@prime-time/engine/core/rng.js';
import { wallR, polar } from '../wall.js';
import { seating, seatIn, roof, markers, lights, scoreboard, cityKit, ground, treeBelt, facing, flag, sheet, box, lambert, Batch } from './kit.js';

const BLOCKS = [
  { id: 'lowerR', from: 48, to: 180, back: 2.2, depth: 10, rows: 9, y: (h) => h + 0.9, rise: 0.55, share: 0.26 },
  { id: 'lowerL', from: -180, to: -48, back: 2.2, depth: 10, rows: 9, y: (h) => h + 0.9, rise: 0.55, share: 0.26 },
  { id: 'upperR', from: 90, to: 180, back: 13.5, depth: 8, rows: 6, y: () => 9.8, rise: 0.75, share: 0.1 },
  { id: 'upperL', from: -180, to: -90, back: 13.5, depth: 8, rows: 6, y: () => 9.8, rise: 0.75, share: 0.1 },
  { id: 'bleachL', from: -45, to: -7, back: 2, depth: 10, rows: 9, y: (h) => h + 0.3, rise: 0.5, share: 0.14 },
  { id: 'bleachR', from: 7, to: 45, back: 2, depth: 10, rows: 9, y: (h) => h + 0.3, rise: 0.5, share: 0.14 },
];

/** Leaves all over the wall. */
function ivy(g, W, H) {
  const rnd = forkRng(31, 'ivy');
  g.fillStyle = '#2c5a28'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 1100; i++) {
    g.fillStyle = ['#3c7a30', '#4e8e38', '#23491f', '#5f9c40', '#33682a'][Math.floor(rnd() * 5)];
    const x = rnd() * W, y = rnd() * H, r = 3 + rnd() * 4, a = rnd() * 3.14;
    for (const dx of [-W, 0, W]) { g.beginPath(); g.ellipse(x + dx, y, r, r * 0.65, a, 0, 6.3); g.fill(); }
  }
}
function stands(park) {
  const s = seating(park, BLOCKS);
  roof(s, park, { from: 96, y: 16.6 });
  // the dark green backdrop for the hitter's eye, under the board
  for (let p = -7; p < 7; p += 3.5) {
    const at = (phi, out, y) => { const [x, z] = polar(wallR(park, phi) + out, phi); return [x, y, z]; };
    s.quad(at(p, 2.5, 0), at(p + 3.5, 2.5, 0), at(p + 3.5, 8, 7.6), at(p, 8, 7.6), 0x1f4a2a);
  }
  for (let p = -44; p <= 44; p += 11) { const [x, z] = polar(wallR(park, p) + 12.5, p); if (Math.abs(p) > 7) flag(s, x, 7.6, z, p < 0 ? 0x0d6a5a : 0xf4f4ee, 0.8); }
  return s.mesh(lambert());
}
const TOWERS = [[-146, 26], [-100, 24], [-58, 20], [58, 20], [100, 24], [146, 26]];

function compass(g, x, y, w, h) {
  const cx = x + w / 2, cy = y + h / 2;
  g.fillStyle = '#f4f4ee';
  for (let i = 0; i < 4; i++) { g.save(); g.translate(cx, cy); g.rotate(i * Math.PI / 2); g.beginPath(); g.moveTo(0, -h * 0.62); g.lineTo(7, 0); g.lineTo(-7, 0); g.closePath(); g.fill(); g.restore(); }
}
const BOARD = { phi: -4, back: 14, w: 22, h: 10, y: 11.8 };
/** The tall board in centre, hand-turned in its look: green, with a clock and flags above. */
function board(park, home, away) {
  const made = scoreboard(park, home, away, { ...BOARD, welcome: 'Welcome to Chicago', mark: compass, bg: '#1c4630' });
  const top = BOARD.y + BOARD.h / 2 + 1.4, extra = new Batch();
  extra.add(new THREE.CylinderGeometry(2, 2, 0.6, 20).rotateX(Math.PI / 2).translate(0, top + 1.8, -0.4), 0x1c4630);
  extra.add(new THREE.CylinderGeometry(1.6, 1.6, 0.1, 20).rotateX(Math.PI / 2).translate(0, top + 1.8, -0.05), 0xf4f4ee);
  extra.add(box(0.18, 1.2, 0.1, 0, top + 2.3, 0.05), 0x14181c); extra.add(box(0.9, 0.2, 0.1, 0.4, top + 1.8, 0.05), 0x14181c);
  for (const [x, c] of [[-10, 0x0d6a5a], [-6, 0xf4f4ee], [6, 0xb01c2e], [10, 0xf2c230]]) flag(extra, x, top, -0.7, c, 0.9);
  made.mesh.add(extra.mesh(lambert()));
  return made;
}

// ------------------------------------------------------------ across the street
const BRICKS = [0x9a4a38, 0xb0674a, 0x8a5a48, 0xc9b49a, 0x7c3c32, 0xa88a70, 0xd6cdbc];
/** A row of flats along an arc `out` metres behind the wall, some with stands of people on their roofs. */
function flats(park, kit, rnd, { from, to, out, step, lo, hi, roofs }) {
  const { stone, solid } = kit;
  for (let p = from; p <= to; p += step) {
    const phi = p + rnd() * 1.2 - 0.6, r = wallR(park, Math.max(-45, Math.min(45, phi))) + out + rnd() * 6, t = kit.site(phi, r);
    const w = r * step * Math.PI / 180 * (0.78 + rnd() * 0.14), h = lo + rnd() * (hi - lo), brick = BRICKS[Math.floor(rnd() * BRICKS.length)];
    t.block(stone, w, 10, 0, h, brick); t.block(solid, w + 0.8, 10.8, h, h + 0.8, 0xe4ddcc);
    t.block(solid, w * 0.3, 1.6, 0, h * 0.92, brick, (rnd() < 0.5 ? -1 : 1) * w * 0.24);                      // a bay window stack
    if (!roofs || rnd() < 0.3) { t.block(solid, 3, 3, h + 0.8, h + 3, 0x6c6a68, (rnd() - 0.5) * w * 0.4); continue; }
    for (let row = 0; row < 3; row++) {
      const y = h + 0.8 + row * 1.1;
      t.shape(solid, new THREE.BoxGeometry(w * 0.86, 0.35, 2).translate(0, y + 0.4, 2.6 - row * 2.2), 0x4a5058);
      for (let x = -w * 0.4; x < w * 0.4; x += 1.1) if (rnd() < 0.7) t.shape(solid, new THREE.BoxGeometry(0.6, 1, 0.5).translate(x, y + 1.05, 2.6 - row * 2.2), [0x0d6a5a, 0xf4f4ee, 0xb01c2e, 0x1c3a8a, 0xd9a45a][Math.floor(rnd() * 5)]);
    }
  }
}
function backdrop(park, look, tier) {
  const rnd = forkRng(37, 'northside'), grp = new THREE.Group(), kit = cityKit(look), { night, glass, stone, solid, glow, lit, site } = kit;
  const water = new Batch();
  sheet(water, 24, 110, () => 250, 700, night ? 0x10243e : 0x3d86b8);
  grp.add(water.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  for (let i = 0; i < 9; i++) { const p = 34 + rnd() * 55, [x, z] = polar(290 + rnd() * 220, p); solid.quad([x, 0.5, z], [x + 3.5, 0.5, z], [x + 0.4, 9, z], [x + 0.4, 9, z], 0xffffff); }
  flats(park, kit, rnd, { from: -62, to: 62, out: 34, step: 6.2, lo: 10, hi: 15, roofs: true });
  flats(park, kit, rnd, { from: -76, to: 34, out: 72, step: 5.4, lo: 11, hi: 20, roofs: false });
  for (const s of [-1, 1]) for (let p = 66; p <= 118; p += 8) { const t = site(s * p, 150 + rnd() * 20); t.block(stone, 17, 11, 0, 10 + rnd() * 6, BRICKS[Math.floor(rnd() * BRICKS.length)]); }
  { // a church tower among the flats, left of the board
    const t = site(-13, 215);
    t.block(stone, 9, 9, 0, 24, 0xc9b49a); t.cone(solid, 6.4, 13, 4, 0x4f7a68, 0, 24);
  }
  // downtown, far to the south-east: the black stepped tower with two masts, the tapered one, and the crowd of them
  { const t = site(-19, 520), dark = 0x39434f; for (const [w, h, dx] of [[28, 40, 0], [21, 52, -2], [13, 60, -5]]) t.block(glass, w, w * 0.8, 0, h, dark, dx); for (const dx of [-9, -2]) t.block(solid, 0.9, 0.9, 60, 74, 0xe8e8e8, dx); }
  { const t = site(15, 500), dark = 0x3c4654, g = new THREE.CylinderGeometry(9.5, 16, 56, 4).rotateY(Math.PI / 4).translate(0, 28, 0); t.shape(solid, g, dark); for (let y = 6; y < 54; y += 12) for (const k of [-1, 1]) t.shape(solid, new THREE.BoxGeometry(1, 17, 1).rotateZ(k * 0.95).translate(0, y + 6, 13 - y * 0.07), 0x8a96a4); for (const dx of [-3, 3]) t.block(solid, 0.8, 0.8, 56, 68, 0xe8e8e8, dx); if (night) t.block(lit, 14, 14, 52, 54, 0xfff0c0); }
  for (let i = 0; i < 22; i++) {
    const p = -68 + rnd() * 84, t = site(p, 430 + rnd() * 140), w = 16 + rnd() * 14, h = 20 + rnd() * 32;
    t.block(rnd() < 0.6 ? glass : stone, w, w * 0.8, 0, h, [0x8a9ab0, 0xb8b4ac, 0x6a7a90, 0xa8bccc][Math.floor(rnd() * 4)]);
  }
  if (night) for (let p = -60; p <= 60; p += 8) { const [x, z] = polar(wallR(park, Math.max(-45, Math.min(45, p))) + 26, p); solid.add(box(0.2, 6, 0.2, x, 3, z), 0x3a404a); glow.add(box(0.8, 0.8, 0.8, x, 6.3, z), 0xffdc9a); }
  grp.add(...kit.meshes(), ground(0x55584e), treeBelt(park, rnd, kit, tier, { count: 90, from: -100, to: 100, near: 19, depth: 8 }));
  return grp;
}

export const NORTHSIDE = {
  seat: seatIn(BLOCKS), stands, lights: (park, look) => lights(park, look, TOWERS, { h: 32 }), scoreboard: board, backdrop,
  extras: (park) => new THREE.Group().add(facing(park, -46, 46, () => 0.02, (h) => h - 0.03, ivy, { tile: 6 }), facing(park, 46, 128, () => 0.02, (h) => h - 0.03, ivy, { tile: 6 }), facing(park, -128, -46, () => 0.02, (h) => h - 0.03, ivy, { tile: 6 }), markers(park)),
  boards: [],
  camera: { skyY: 24, cheer: [-30, 30], fromField: true },
};
