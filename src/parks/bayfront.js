// Bayfront Park, San Francisco. A tall brick arcade in right with a few rows on top and the water just past it, low seats in
// centre so the bay shows from home plate, and across it the grey suspension bridge with the East Bay hills behind. Real places
// drawn as simple shapes: no names, no logos. Positive phi is toward right field.
import * as THREE from 'three';
import { forkRng } from '@prime-time/engine/core/rng.js';
import { wallR, polar } from '../wall.js';
import { seating, seatIn, roof, markers, lights, scoreboard, cityKit, ground, facing, flag, ridge, sheet, box, lambert, Batch } from './kit.js';

const BLOCKS = [
  { id: 'lowerR', from: 48, to: 180, back: 2.2, depth: 10, rows: 9, y: (h) => h + 0.9, rise: 0.55, share: 0.27 },
  { id: 'lowerL', from: -180, to: -48, back: 2.2, depth: 10, rows: 9, y: (h) => h + 0.9, rise: 0.55, share: 0.27 },
  { id: 'upperR', from: 96, to: 180, back: 13.5, depth: 9, rows: 7, y: () => 10.4, rise: 0.75, share: 0.11 },
  { id: 'upperL', from: -180, to: -96, back: 13.5, depth: 9, rows: 7, y: () => 10.4, rise: 0.75, share: 0.11 },
  { id: 'left', from: -45, to: -15, back: 2.2, depth: 10, rows: 9, y: (h) => h + 0.5, rise: 0.55, share: 0.14 },
  { id: 'centre', from: -15, to: 12, back: 2, depth: 5, rows: 3, y: (h) => h - 0.9, rise: 0.4, share: 0.04 },
  { id: 'arcade', from: 15, to: 45, back: 0.8, depth: 4, rows: 3, y: (h) => h + 0.1, rise: 0.45, share: 0.06 },
];

function brickwork(g, W, H) {
  g.fillStyle = '#9c4a32'; g.fillRect(0, 0, W, H);
  for (let y = 0, row = 0; y < H; y += 8, row++) for (let x = (row % 2) * -9; x < W; x += 18) { g.fillStyle = ['#a8533a', '#8f422c', '#b05c3e'][(x * 7 + row * 5 + 300) % 3]; g.fillRect(x + 1, y + 1, 16, 6); }
}
/** Brick with arched openings: the arcade under the right-field seats. */
function arches(g, W, H) {
  brickwork(g, W, H);
  for (let i = 0; i < 2; i++) {
    const x = W / 4 + (i * W) / 2, half = W * 0.15, spring = H * 0.45;
    g.fillStyle = '#e8d9c0'; g.beginPath(); g.arc(x, spring, half + 7, Math.PI, 0); g.rect(x - half - 7, spring, 2 * half + 14, H - spring); g.fill();
    g.fillStyle = '#1b1410'; g.beginPath(); g.arc(x, spring, half, Math.PI, 0); g.rect(x - half, spring, 2 * half, H - spring); g.fill();
    g.strokeStyle = '#3a4a3e'; g.lineWidth = 3; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(x + k * half * 0.4, H); g.lineTo(x + k * half * 0.4, H * 0.55); g.stroke(); }
  }
  g.fillStyle = '#e8d9c0'; g.fillRect(0, 0, W, 6);
}

function stands(park) {
  const s = seating(park, BLOCKS);
  roof(s, park, { from: 120, y: 17.4 });
  for (let p = 18; p <= 45; p += 9) { const [x, z] = polar(wallR(park, p) + 5.2, p); flag(s, x, park.fence.h[4] + 0.9, z, p % 18 ? 0xf2c230 : 0x14305a, 0.9); }
  return s.mesh(lambert());
}
const TOWERS = [[-146, 26], [-92, 20], [-52, 18], [52, 16], [92, 20], [146, 26]];

function waveMark(g, x, y, w, h) {
  g.strokeStyle = '#f2c230'; g.lineWidth = 7;
  for (const k of [0, 1, 2]) { g.beginPath(); for (let i = 0; i <= w; i += 4) g.lineTo(x + i, y + 8 + k * (h / 3) + Math.sin(i / 7) * 5); g.stroke(); }
}
const board = (park, home, away) => scoreboard(park, home, away, { phi: -31, back: 17, w: 24, h: 10, y: 14.5, welcome: 'Welcome to San Francisco', mark: waveMark });

// ------------------------------------------------------------ the bay
const SPAN_Z = -430, TOP = 46, DECK = 13;
/** The bridge, running across the view: two braced towers, the deck, and cables hung between and out to the shores. */
function bridge(kit, solid, look) {
  const { glow, night } = kit, dark = look.lights > 0.8, steel = dark ? 0xc6d2e6 : night ? 0x4a3a52 : 0x9aa6b2, towers = [-74, 58];
  const put = (w, h, d, x, y, z = SPAN_Z) => solid.add(box(w, h, d, x, y, z), steel);
  const line = (a, b, thick, color = steel, batch = solid) => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), d = vb.clone().sub(va), len = d.length();
    const g = new THREE.BoxGeometry(thick, len, thick).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    batch.add(g, color);
  };
  put(900, 2.6, 9, 0, DECK); put(900, 0.8, 9.4, 0, DECK - 4);
  for (let x = -440; x <= 440; x += 11) line([x, DECK - 4, SPAN_Z + 4.6], [x + 11, DECK, SPAN_Z + 4.6], 0.5);       // the truss under the road
  for (const tx of towers) {
    for (const s of [-1, 1]) put(3.4, TOP, 3.4, tx + s * 5, TOP / 2);
    for (const y of [DECK + 2, DECK + 13, DECK + 24, TOP - 1]) put(12, 1.8, 3, tx, y);
    for (const y of [DECK + 2, DECK + 13, DECK + 24]) { line([tx - 5, y, SPAN_Z + 1.6], [tx + 5, y + 10, SPAN_Z + 1.6], 0.8); line([tx + 5, y, SPAN_Z + 1.6], [tx - 5, y + 10, SPAN_Z + 1.6], 0.8); }
    put(16, DECK - 1, 9, tx, (DECK - 1) / 2);
    if (night) glow.add(box(1.6, 1.6, 1.6, tx, TOP + 1.6, SPAN_Z), 0xff5a46);
  }
  // cables: from each tower sagging to the next, with hangers down to the deck
  const spans = [[-205, DECK + 1, towers[0], TOP], [towers[0], TOP, towers[1], TOP], [towers[1], TOP, 190, DECK + 1], [-340, DECK + 18, -205, DECK + 1], [190, DECK + 1, 330, DECK + 18]];
  for (const [x0, y0, x1, y1] of spans) {
    const sag = y0 === y1 ? TOP - DECK - 3 : 6, at = (u) => y0 + (y1 - y0) * u - sag * 4 * u * (1 - u);
    for (let i = 0; i < 14; i++) {
      const u = i / 14, w = (i + 1) / 14, x = x0 + (x1 - x0) * u, y = at(u);
      line([x, y, SPAN_Z + 4], [x0 + (x1 - x0) * w, at(w), SPAN_Z + 4], 0.9);
      if (y > DECK + 2) line([x, y, SPAN_Z + 4], [x, DECK, SPAN_Z + 4], 0.3);
      if (night) glow.add(box(1.1, 1.1, 1.1, x, y + 0.6, SPAN_Z + 4.5), 0xfff2cc);
    }
  }
  if (night) for (let x = -430; x <= 430; x += 14) glow.add(box(1, 1, 1, x, DECK + 2.2, SPAN_Z + 4.6), 0xffc870);
}
/** A palm: a leaning trunk and a crown of drooping fronds. */
function palm(batch, x, z, h) {
  batch.add(new THREE.CylinderGeometry(0.28, 0.45, h, 6).translate(x, h / 2, z), 0x8a6a4a);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), at = (d, side, y) => [x + c * d - s * side, h + y, z + s * d + c * side];
    batch.quad(at(0, -0.35, 0.3), at(0, 0.35, 0.3), at(2.2, 0.55, 0.7), at(2.2, -0.55, 0.7), 0x3f7a38);
    batch.quad(at(2.2, -0.55, 0.7), at(2.2, 0.55, 0.7), at(4.2, 0.05, -0.9), at(4.2, -0.05, -0.9), 0x4c8a3e);
  }
}
function backdrop(park, look, tier) {
  const rnd = forkRng(29, 'bay'), grp = new THREE.Group(), kit = cityKit(look), { night, glass, stone, solid, glow, lit, site } = kit;
  const dark = look.lights > 0.8, water = new Batch(), shore = (p) => wallR(park, Math.max(-45, Math.min(45, p))) + (p > 8 && p < 60 ? 11 : 62 + Math.max(0, -p) * 0.6);
  sheet(water, -105, 105, shore, 660, dark ? 0x1d4478 : night ? 0x6a86b0 : 0x2f6c98);
  sheet(solid, -105, 105, (p) => shore(p) - 9, shore, 0x8a8278);                                                 // the quay
  for (let p = -105; p < 105; p += 3) { const [a, b] = polar(shore(p), p), [c, d] = polar(shore(p + 3), p + 3); solid.quad([a, 0.04, b], [c, 0.04, d], [c, 0.9, d], [a, 0.9, b], 0x6a625a); }
  grp.add(water.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: dark ? 0x0c2244 : look.lights > 0.3 ? 0x1c2c4a : 0 })));
  for (let i = 0; i < (tier === 'low' ? 60 : 160); i++) {                                                    // light on the water
    const p = -40 + rnd() * 90, r = shore(p) + 8 + rnd() * rnd() * 300, [x, z] = polar(r, p), w = 1.5 + rnd() * 5;
    (dark ? glow : solid).quad([x - w, 0.12, z], [x + w, 0.12, z], [x + w, 0.12, z + 0.7], [x - w, 0.12, z + 0.7], dark ? (rnd() < 0.5 ? 0x9ab4e0 : 0xe0b060) : night ? 0xe8a878 : 0xbfe0f0);
  }
  for (let i = 0; i < 16; i++) {                                                                             // boats in the cove and out on the bay
    const p = 6 + rnd() * 48, r = shore(p) + 5 + rnd() * rnd() * 130, [x, z] = polar(r, p), w = 1.6 + rnd() * 1.4;
    solid.add(box(w * 2.4, 0.9, w, x, 0.6, z, rnd() * 3), i % 4 ? 0xf2f0ea : 0x14305a);
    if (i % 2) { solid.add(box(0.14, w * 3.6, 0.14, x, w * 1.8 + 1, z), 0xe8e8e8); solid.quad([x + 0.1, w * 3.6 + 1, z], [x + w * 1.7, 1.6, z], [x + 0.1, 1.6, z], [x + 0.1, 1.6, z], i % 4 === 1 ? 0xffffff : 0xf6c8a0); }
  }
  for (let p = 16; p <= 58; p += 5.5) { const [x, z] = polar(shore(p) - 3.5, p); palm(solid, x, z, 7 + rnd() * 2); }
  const span = new Batch(); bridge(kit, span, look);
  grp.add(span.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: look.lights > 0.8 ? 0x3a4660 : 0 })));   // floodlit after dark
  // the East Bay: hills all along the far shore, with houses on them
  const hills = (a, b, c) => (p) => a + b * Math.sin(p * 0.052 + c) + b * 0.5 * Math.sin(p * 0.14 + c * 2);
  ridge(solid, 690, -100, 100, hills(44, 9, 1.3), dark ? 0x5c689a : night ? 0xc4a0c0 : 0x8088a8);
  ridge(solid, 650, -100, 100, hills(24, 8, 4.1), dark ? 0x3e4a70 : night ? 0xa08090 : 0x6a7e58);
  for (let i = 0; i < 150; i++) { const p = -70 + rnd() * 140, [x, z] = polar(646, p), y = 3 + rnd() * rnd() * 20; (night ? glow : solid).add(box(3, 2.2, 1, x, y, z, -p * Math.PI / 180), night ? 0xffd9a0 : 0xe4dccf); }
  // the port: tall white cranes on the right
  for (const [p, r] of [[17, 505], [21, 520], [25.5, 500]]) {
    const t = site(p, r), red = 0xd8d4cc;
    for (const dx of [-6, 6]) t.block(solid, 1.8, 1.8, 0, 30, red, dx);
    t.block(solid, 15, 3, 22, 25, red); t.block(solid, 4, 4, 30, 34, 0xc4503a); t.block(solid, 30, 1.6, 34, 35.6, red, 8); t.block(solid, 1, 1, 35, 44, red);
  }
  // the city off to the left: the pointed tower and its neighbours
  const pyramid = site(-30, 340);
  pyramid.cone(solid, 17, 74, 4, 0xe6e2d8, 0, 0); pyramid.cone(lit, 2.2, 13, 4, night ? 0xfff0c0 : 0xd8dee4, 0, 72);
  for (const [p, r, w, h, c, batch] of [[-60, 300, 22, 62, 0x8a98ac, glass], [-52, 330, 20, 84, 0xc8c0b4, stone], [-44, 300, 18, 48, 0x9a7a6a, stone], [-39, 385, 24, 70, 0x7890ac, glass],
    [-22, 395, 18, 40, 0xb8b0a4, stone], [-66, 270, 26, 34, 0xc2a892, stone], [-72, 330, 20, 52, 0x8aa0b8, glass], [56, 330, 30, 26, 0x9a6a52, stone], [68, 300, 26, 36, 0xc0b4a4, stone]]) {
    const t = site(p, r); t.block(batch, w, w * 0.8, 0, h, c); t.block(solid, w * 0.45, w * 0.4, h, h + 3, 0x6c737c);
  }
  grp.add(...kit.meshes(), ground(0x5a6450));
  return grp;
}

export const BAYFRONT = {
  seat: seatIn(BLOCKS), stands, lights: (park, look) => lights(park, look, TOWERS), scoreboard: board, backdrop,
  extras: (park) => new THREE.Group().add(facing(park, 14, 45, () => 2.3, (h) => h - 0.05, arches, { tile: 9 }), markers(park)),
  camera: { skyY: 34, cheer: [-30, 62], fromField: true },
};
