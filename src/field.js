// The diamond and the parks. Pure data and geometry, no three.js.
//
// Coordinates: metres, y up. Home plate is the origin and the field lies toward -z, so a camera behind the plate that looks
// along -z sees first base on its right (+x). `phi` is the direction of a ball in degrees: 0 straight to centre field,
// negative toward left field (third base side), positive toward right field. Fair ground is |phi| <= 45 with z < 0.

export const BASE_DIST = 27.432;                    // 90 ft
const H = BASE_DIST / Math.SQRT2;
export const HOME = [0, 0], B1 = [H, -H], B2 = [0, -2 * H], B3 = [-H, -H];
export const BASES = [HOME, B1, B2, B3];             // index 0 is home, 1 first, 2 second, 3 third; 4 is home again
export const baseXZ = (i) => BASES[((i % 4) + 4) % 4];
export const MOUND_Z = -18.44;                       // 60 ft 6 in
export const PLATE_HALF = 0.2159;                    // plate is 17 in wide
export const ZONE = { x0: -0.253, x1: 0.253, y0: 0.46, y1: 1.14, cy: 0.8 }; // ball centre inside this = a strike
export const HIT_Z = -0.35;                          // the plane the bat meets the ball on
export const PLATE_Z = -0.22;                        // the front of the plate: where a pitch is called

/** Position along the base path, `s` in base lengths: 0 home, 1 first ... 4 home again. */
export function pathXZ(s) {
  const k = Math.max(0, Math.min(3.999999, s)), i = Math.floor(k), f = k - i;
  const a = baseXZ(i), b = baseXZ(i + 1);
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}

/** Where the nine fielders stand. */
export const FIELD_POS = {
  P: [0, MOUND_Z], C: [0, 1.4],
  '1B': [15.5, -21], '2B': [8.5, -35], SS: [-8.5, -35], '3B': [-16, -22],
  LF: [-35, -72], CF: [0, -85], RF: [35, -72],
};
export const POSITIONS = ['P', 'C', '1B', '2B', 'SS', '3B', 'LF', 'CF', 'RF'];

export const phiOf = (x, z) => Math.atan2(x, -z) * 180 / Math.PI;
export const isFair = (x, z) => z < 0 && Math.abs(x) <= -z + 1e-9;
export const fromPhi = (phiDeg, d) => { const r = phiDeg * Math.PI / 180; return [Math.sin(r) * d, -Math.cos(r) * d]; };

// Catmull-Rom through five control values at phi = -45, -22.5, 0, 22.5, 45 (clamped at the ends).
function spline(v, t) {
  const n = v.length - 1, x = Math.max(0, Math.min(1, t)) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i;
  const p0 = v[Math.max(0, i - 1)], p1 = v[i], p2 = v[i + 1], p3 = v[Math.min(n, i + 2)];
  return 0.5 * ((2 * p1) + (-p0 + p2) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (-p0 + 3 * p1 - 3 * p2 + p3) * f * f * f);
}

/** The fence at direction `phi`: { d: distance from home plate, h: wall height }. */
export function fenceAt(park, phi) {
  const t = (Math.max(-45, Math.min(45, phi)) + 45) / 90;
  return { d: spline(park.fence.d, t), h: spline(park.fence.h, t) };
}

// Thirty ballparks in real American and Canadian cities, sixteen "major" and fourteen "minor" (Triple-A down to Single-A). The names are generic on purpose
// (no real stadium brands). `fence.d` / `fence.h` are the distance and wall height at the left line, left-centre, centre, right-centre and
// right line. `skyline` picks the city backdrop drawn in view.js; `cap` (0..1) is how full and how big the stands are; `time` is the usual
// hour and `climate` weights the weather a random or daily game draws. A park built to its own plan (src/parks/) draws its own
// backdrop, so its `skyline` is not used; its cameras' settings live with it too, not here (these entries are fingerprinted).
const C = (grass, dirt, wall, wallTop, stands) => ({ grass, grass2: grass + 0x0a1208, dirt, wall, wallTop, stands });
export const LEVELS = { major: 'Major League', aaa: 'Triple-A', aa: 'Double-A', a: 'Single-A' };
export const PARKS = [
  { id: 'bayfront', name: 'Bayfront Park', city: 'San Francisco', st: 'CA', level: 'major', skyline: 'bay', time: 'dusk', cap: 1, climate: { clear: 3, overcast: 3, fog: 3, rain: 1 },
    fence: { d: [98, 109, 119, 110, 97], h: [2.4, 2.4, 3.6, 7.0, 7.0] }, look: C(0x3f8a3a, 0xb48a5a, 0x1c3a2c, 0xf2c230, 0x6c7a8a) },
  { id: 'northside', name: 'Northside Grounds', city: 'Chicago', st: 'IL', level: 'major', skyline: 'lakefront', time: 'day', cap: 1, climate: { clear: 4, overcast: 3, rain: 2, fog: 1 },
    fence: { d: [100, 110, 122, 112, 100], h: [3.4, 3.4, 3.4, 3.4, 3.4] }, look: C(0x438f3d, 0xb08052, 0x2f5a2c, 0xf0f0e0, 0x8a6a52) },
  { id: 'gateway', name: 'Gateway Field', city: 'St. Louis', st: 'MO', level: 'major', skyline: 'arch', time: 'night', cap: 1, climate: { clear: 4, overcast: 2, rain: 2 },
    fence: { d: [100, 112, 123, 113, 98], h: [2.7, 2.7, 2.7, 2.7, 2.7] }, look: C(0x3f8a3a, 0xa8794c, 0x8a1c2a, 0xffffff, 0x9a4a3a) },
  { id: 'midtown', name: 'Midtown Yard', city: 'New York', st: 'NY', level: 'major', skyline: 'metropolis', time: 'night', cap: 1, climate: { clear: 4, overcast: 3, rain: 2, fog: 1 },
    fence: { d: [96, 106, 122, 108, 92], h: [2.4, 2.4, 2.4, 2.4, 2.6] }, look: C(0x3a853a, 0xb0845a, 0x1a2a4a, 0xdcdcdc, 0x7a8896) },
  { id: 'peachtree', name: 'Peachtree Park', city: 'Atlanta', st: 'GA', level: 'major', skyline: 'sunbelt', time: 'day', cap: 1, climate: { clear: 5, overcast: 2, rain: 2 },
    fence: { d: [101, 112, 122, 112, 99], h: [3.0, 3.0, 3.0, 3.0, 3.0] }, look: C(0x3f8f3c, 0xb98a5c, 0x182c4a, 0xd8b04a, 0x9a8a80) },
  { id: 'summit', name: 'Summit Field', city: 'Denver', st: 'CO', level: 'major', skyline: 'peaks', time: 'dusk', cap: 1, climate: { clear: 5, overcast: 2, rain: 1 },
    fence: { d: [106, 120, 130, 122, 106], h: [3.4, 3.4, 3.4, 3.4, 3.4] }, look: C(0x3f8a42, 0xb27a4a, 0x2a2060, 0xc0a8f0, 0x7a7a8a) },
  { id: 'sonoran', name: 'Sonoran Park', city: 'Phoenix', st: 'AZ', level: 'major', skyline: 'mesa', time: 'dusk', cap: 1, climate: { clear: 8, overcast: 1 },
    fence: { d: [100, 111, 122, 112, 100], h: [2.4, 2.4, 2.4, 2.4, 2.4] }, look: C(0x4d8a3c, 0xc27a4a, 0x7a3a24, 0xf0d8a8, 0x9a6a50) },
  { id: 'bayou', name: 'Bayou Park', city: 'Houston', st: 'TX', level: 'major', skyline: 'sunbelt', time: 'night', cap: 1, climate: { clear: 3, overcast: 3, rain: 4, fog: 1 },
    fence: { d: [95, 108, 125, 110, 99], h: [6.4, 3.0, 3.0, 3.0, 3.0] }, look: C(0x3a8a3a, 0xa87a4c, 0x1a3a5a, 0xf08a24, 0x7a8088) },
  { id: 'capitol-mill', name: 'Capitol Mill Field', city: 'Raleigh', st: 'NC', level: 'aaa', skyline: 'smalltown', time: 'night', cap: 0.55, climate: { clear: 5, overcast: 2, rain: 2 },
    fence: { d: [99, 110, 120, 110, 98], h: [2.6, 2.6, 2.6, 2.6, 2.6] }, look: C(0x3f8a3a, 0xb08052, 0x5a1c1c, 0xffffff, 0x8a8a90) },
  { id: 'prairie', name: 'Prairie Yard', city: 'Omaha', st: 'NE', level: 'aaa', skyline: 'grain', time: 'dusk', cap: 0.55, climate: { clear: 5, overcast: 3, rain: 1, fog: 1 },
    fence: { d: [100, 111, 122, 111, 100], h: [2.4, 2.4, 2.4, 2.4, 2.4] }, look: C(0x49903a, 0xb48454, 0x2a4a2a, 0xe8d068, 0x8a8478) },
  { id: 'wasatch', name: 'Wasatch Park', city: 'Salt Lake City', st: 'UT', level: 'aaa', skyline: 'peaks', time: 'day', cap: 0.5, climate: { clear: 6, overcast: 2, fog: 1 },
    fence: { d: [101, 114, 125, 114, 102], h: [2.4, 2.4, 2.4, 2.4, 2.4] }, look: C(0x3f8f40, 0xb98a5c, 0x1a3a6a, 0xffffff, 0x8a8f98) },
  { id: 'riverbend', name: 'Riverbend Field', city: 'Chattanooga', st: 'TN', level: 'aa', skyline: 'riverbridge', time: 'night', cap: 0.35, climate: { clear: 4, overcast: 3, rain: 2, fog: 2 },
    fence: { d: [95, 106, 118, 106, 97], h: [2.4, 2.4, 2.4, 2.4, 2.4] }, look: C(0x3f8a3a, 0xaa7c50, 0x2c4a3a, 0xf2f2f2, 0x84888c) },
  { id: 'pinegrove', name: 'Pine Grove Park', city: 'Eugene', st: 'OR', level: 'a', skyline: 'pines', time: 'day', cap: 0.25, climate: { overcast: 4, rain: 4, clear: 3, fog: 2 },
    fence: { d: [93, 104, 115, 104, 93], h: [2.4, 2.4, 2.4, 2.4, 2.4] }, look: C(0x2f7a35, 0xa0764c, 0x1c3a2a, 0xe0c060, 0x7a6a58) },
  { id: 'gemcity', name: 'Gem City Field', city: 'Dayton', st: 'OH', level: 'a', skyline: 'steeple', time: 'dusk', cap: 0.25, climate: { clear: 4, overcast: 3, rain: 2 },
    fence: { d: [92, 102, 113, 103, 92], h: [2.4, 2.4, 2.4, 2.4, 2.4] }, look: C(0x3f8a3a, 0xb08052, 0x3a2a60, 0xf0e0a0, 0x908a84) },
  { id: 'crownfield', name: 'Crown Field', city: 'Charlotte', st: 'NC', level: 'aaa', skyline: 'sunbelt', time: 'dusk', cap: 0.55, climate: { clear: 5, overcast: 2, rain: 2, fog: 1 },
    fence: { d: [100, 113, 121, 106, 96], h: [3.0, 3.0, 2.6, 4.2, 4.2] }, look: C(0x3f8c3c, 0xaf7a50, 0x3c1436, 0xd9dde3, 0x87808c) },
  { id: 'harborwall', name: 'Harbor Wall Park', city: 'Boston', st: 'MA', level: 'major', skyline: 'steeple', time: 'night', cap: 1, climate: { clear: 4, overcast: 3, rain: 2, fog: 1 },
    fence: { d: [95, 108, 119, 112, 96], h: [9.0, 6.0, 3.0, 1.8, 1.8] }, look: C(0x3a873a, 0xab7c52, 0x1f4a36, 0xf4f0e0, 0x6d7a70) },
  { id: 'soundside', name: 'Soundside Park', city: 'Seattle', st: 'WA', level: 'major', skyline: 'peaks', time: 'dusk', cap: 1, climate: { overcast: 4, rain: 3, clear: 3, fog: 1 },
    fence: { d: [101, 115, 123, 116, 99], h: [2.4, 2.4, 2.4, 2.4, 2.4] }, look: C(0x33803a, 0xa0764c, 0x123a36, 0x9fd3c7, 0x5f7078) },
  { id: 'arroyo', name: 'Arroyo Stadium', city: 'Los Angeles', st: 'CA', level: 'major', skyline: 'mesa', time: 'dusk', cap: 1, climate: { clear: 8, overcast: 1, fog: 1 },
    fence: { d: [101, 113, 121, 113, 101], h: [1.8, 2.4, 2.4, 2.4, 1.8] }, look: C(0x438f3c, 0xc08455, 0x1f4fb5, 0xffd04a, 0x8a93a6) },
  { id: 'palmshore', name: 'Palm Shore Park', city: 'Miami', st: 'FL', level: 'major', skyline: 'sunbelt', time: 'night', cap: 1, climate: { clear: 4, overcast: 2, rain: 4 },
    fence: { d: [105, 117, 124, 115, 103], h: [3.0, 3.0, 3.0, 3.0, 3.0] }, look: C(0x3f9040, 0xb4875a, 0x0a5a68, 0xff7a59, 0x708a90) },
  { id: 'forgeyard', name: 'Forge Yard', city: 'Detroit', st: 'MI', level: 'major', skyline: 'riverbridge', time: 'day', cap: 1, climate: { clear: 4, overcast: 3, rain: 2 },
    fence: { d: [104, 113, 128, 111, 100], h: [2.2, 2.6, 2.6, 2.6, 2.2] }, look: C(0x3b863a, 0xaa7a50, 0x22303f, 0xe2761b, 0x767a82) },
  { id: 'lakeshore', name: 'Lakeshore Dome Yard', city: 'Toronto', st: 'ON', level: 'major', skyline: 'lakefront', time: 'night', cap: 1, climate: { clear: 4, overcast: 4, rain: 2 },
    fence: { d: [100, 114, 122, 114, 100], h: [3.0, 3.0, 3.0, 3.0, 3.0] }, look: C(0x3a8c44, 0xae7e54, 0x1d3d8f, 0xbfe1ff, 0x747e92) },
  { id: 'millrace', name: 'Millrace Field', city: 'Minneapolis', st: 'MN', level: 'major', skyline: 'lakefront', time: 'day', cap: 1, climate: { clear: 5, overcast: 3, rain: 2 },
    fence: { d: [103, 115, 123, 112, 100], h: [2.4, 2.4, 2.4, 7.0, 7.0] }, look: C(0x3d8b3c, 0xb08052, 0x2b3f2c, 0xe8d8b0, 0x8a6f60) },
  { id: 'embarcadero', name: 'Embarcadero Park', city: 'San Diego', st: 'CA', level: 'major', skyline: 'bay', time: 'dusk', cap: 1, climate: { clear: 7, overcast: 2, fog: 1 },
    fence: { d: [102, 111, 121, 119, 98], h: [2.4, 2.4, 2.4, 3.4, 3.0] }, look: C(0x428c3e, 0xbd8c5c, 0x12365a, 0x39c0c8, 0x8d8578) },
  { id: 'songbird', name: 'Songbird Park', city: 'Nashville', st: 'TN', level: 'aaa', skyline: 'riverbridge', time: 'night', cap: 0.55, climate: { clear: 4, overcast: 2, rain: 2 },
    fence: { d: [100, 112, 122, 110, 99], h: [2.4, 2.4, 2.4, 2.4, 2.4] }, look: C(0x3f8a3a, 0xb08052, 0x3b1f5e, 0xf2b632, 0x827a8c) },
  { id: 'limestone', name: 'Limestone Field', city: 'Austin', st: 'TX', level: 'aaa', skyline: 'sunbelt', time: 'dusk', cap: 0.55, climate: { clear: 6, overcast: 2, rain: 1 },
    fence: { d: [101, 113, 124, 113, 101], h: [3.0, 2.4, 2.4, 2.4, 3.0] }, look: C(0x4a8c3a, 0xc07a48, 0x5a3418, 0xf7ead0, 0x9a8a74) },
  { id: 'goldbank', name: 'Goldbank Field', city: 'Sacramento', st: 'CA', level: 'aaa', skyline: 'smalltown', time: 'dusk', cap: 0.5, climate: { clear: 7, overcast: 2, fog: 1 },
    fence: { d: [100, 110, 123, 110, 100], h: [2.6, 2.6, 2.6, 2.6, 2.6] }, look: C(0x44903c, 0xb98a5c, 0x23452f, 0xd9a520, 0x8a8270) },
  { id: 'wharfside', name: 'Wharfside Park', city: 'Louisville', st: 'KY', level: 'aaa', skyline: 'riverbridge', time: 'night', cap: 0.5, climate: { clear: 4, overcast: 3, rain: 2, fog: 1 },
    fence: { d: [99, 111, 121, 112, 98], h: [2.4, 2.4, 2.4, 2.4, 2.4] }, look: C(0x3f8a3a, 0xaa7c50, 0x0e5f76, 0xf4f4f4, 0x848a90) },
  { id: 'grainside', name: 'Grainside Park', city: 'Buffalo', st: 'NY', level: 'aa', skyline: 'grain', time: 'day', cap: 0.35, climate: { overcast: 4, clear: 3, rain: 2, fog: 1 },
    fence: { d: [99, 111, 123, 110, 98], h: [2.4, 2.4, 2.4, 2.4, 2.4] }, look: C(0x3a863c, 0xa87a50, 0x1c3c78, 0xf28c28, 0x7c8088) },
  { id: 'rosewood', name: 'Rosewood Grounds', city: 'Portland', st: 'OR', level: 'aa', skyline: 'pines', time: 'day', cap: 0.35, climate: { overcast: 4, rain: 4, clear: 3, fog: 2 },
    fence: { d: [97, 108, 119, 108, 97], h: [2.4, 2.4, 2.4, 2.4, 2.4] }, look: C(0x32803a, 0xa0764c, 0x5c2038, 0x9ec48a, 0x7a6a68) },
  { id: 'foothill', name: 'Foothill Field', city: 'Boise', st: 'ID', level: 'a', skyline: 'peaks', time: 'dusk', cap: 0.25, climate: { clear: 6, overcast: 2, rain: 1 },
    fence: { d: [96, 107, 117, 107, 96], h: [2.4, 2.4, 2.4, 2.4, 2.4] }, look: C(0x3f853a, 0xb08052, 0x3d3a36, 0x7fb4e0, 0x8a847c) },
];
export const TIMES = ['day', 'dusk', 'night'];
export const WEATHERS = ['clear', 'overcast', 'rain'];
/** The weather a park tends to draw (a seeded pick from its climate weights). No fog is drawn: a foggy draw is a clear day. */
export function weatherFor(park, rnd) {
  const w = Object.entries(park.climate || { clear: 1 }), total = w.reduce((a, [, n]) => a + n, 0);
  let r = rnd() * total; for (const [k, n] of w) { if ((r -= n) < 0) return k === 'fog' ? 'clear' : k; } return w[0][0];
}
export const parkById = (id) => PARKS.find((p) => p.id === id) || PARKS[0];

/** Checks a park entry; returns a list of problems (empty when fine). */
export function validatePark(p) {
  const bad = [];
  if (!p.id || !p.name) bad.push('needs id and name');
  for (const k of ['d', 'h']) if (!p.fence || !Array.isArray(p.fence[k]) || p.fence[k].length !== 5) bad.push(`fence.${k} needs 5 values`);
  if (!bad.length) {
    for (let phi = -45; phi <= 45; phi += 5) {
      const f = fenceAt(p, phi);
      if (!(f.d > 85 && f.d < 150)) bad.push(`fence distance ${f.d.toFixed(1)} at ${phi} is not playable`);
      if (!(f.h >= 1.5 && f.h <= 12)) bad.push(`wall height ${f.h.toFixed(1)} at ${phi}`);
    }
  }
  if (!p.look) bad.push('needs look');
  if (!p.city || !LEVELS[p.level] || !p.skyline) bad.push('needs city, level and skyline');
  return bad;
}
