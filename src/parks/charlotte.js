// Crown Field, Charlotte: the first park built to its own plan. A roofed two-deck stand round the infield, a low open
// outfield (lawn, and a small bleacher in right), and Uptown beyond it as it looks from home plate, with the crowned
// tower as the landmark. Real places drawn as simple shapes: no names, no logos. Positive phi is toward right field.
import * as THREE from 'three';
import { forkRng } from '@prime-time/engine/core/rng.js';
import { seating, seatIn, roof, markers, lights, scoreboard, cityKit, ground, treeBelt, lambert } from './kit.js';

// ------------------------------------------------------------ the stands
/** Each block of seats: the arc it covers, how far behind the wall it starts, its depth, its front height and how steeply it climbs. */
const BLOCKS = [
  { id: 'lowerR', from: 48, to: 180, back: 2.2, depth: 10, rows: 9, y: (h) => h + 0.9, rise: 0.55, share: 0.3 },
  { id: 'lowerL', from: -180, to: -48, back: 2.2, depth: 10, rows: 9, y: (h) => h + 0.9, rise: 0.55, share: 0.3 },
  { id: 'upperR', from: 105, to: 180, back: 13.5, depth: 8, rows: 6, y: () => 9.6, rise: 0.75, share: 0.09 },
  { id: 'upperL', from: -180, to: -105, back: 13.5, depth: 8, rows: 6, y: () => 9.6, rise: 0.75, share: 0.09 },
  { id: 'right', from: 15, to: 45, back: 4, depth: 8, rows: 7, y: (h) => h - 0.4, rise: 0.55, share: 0.14 },
  { id: 'lawn', from: -48, to: 12, back: 3.5, depth: 11, rows: 1, y: () => 1.6, rise: 0.3, share: 0.08, lawn: true },
];
function stands(park) {
  const s = seating(park, BLOCKS);
  roof(s, park);
  return s.mesh(lambert());
}

const TOWERS = [[-146, 26], [-92, 20], [-52, 18], [47, 18], [92, 20], [146, 26]];

// ------------------------------------------------------------ the scoreboard, just left of centre (near enough to the middle to be in the play camera's picture)
/** A small gold crown, the park's own mark. */
function crownMark(g, x, y, w, h) {
  g.fillStyle = '#f2c94c'; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + h * 0.2); g.lineTo(x + w * 0.25, y + h * 0.6); g.lineTo(x + w * 0.5, y);
  g.lineTo(x + w * 0.75, y + h * 0.6); g.lineTo(x + w, y + h * 0.2); g.lineTo(x + w, y + h); g.closePath(); g.fill();
}
const board = (park, home, away) => scoreboard(park, home, away, { phi: -6, w: 25.6, h: 12, y: 12.8, welcome: 'Welcome to Charlotte', mark: crownMark });

// ------------------------------------------------------------ Uptown
/** Every tower's height is scaled by this, so the crown stays in the picture on an upright phone. */
const TALL = 0.82;
function uptown(park, look, tier) {
  const rnd = forkRng(17, 'uptown'), grp = new THREE.Group(), kit = cityKit(look, { tall: TALL });
  const { night, glass, stone, solid, glow, lit } = kit, site = (phi, r) => kit.site(phi, r);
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
  grp.add(...kit.meshes());
  // the ground, and the trees of the park across the street
  grp.add(ground(), treeBelt(park, rnd, kit, tier));
  return grp;
}

/** What the cameras need to know: how high a landscape screen looks in the sweep (to keep the tower tops), where the crowd
 *  shot looks on each side (left field is lawn and scoreboard), and that the outfield is open. */
const camera = { skyY: 40, cheer: [-64, 30] };
export const CHARLOTTE = { seat: seatIn(BLOCKS), stands, lights: (park, look) => lights(park, look, TOWERS), scoreboard: board, backdrop: uptown, extras: (park) => markers(park), camera };
