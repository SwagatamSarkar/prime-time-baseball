// How a park looks at each hour and in each weather, as plain numbers (no three.js, so it can be tested). view.js and main.js read it.
export const TIME_LABEL = { day: 'Day game', dusk: 'Twilight', night: 'Night game' };
export const WEATHER_LABEL = { clear: 'Clear', overcast: 'Overcast', rain: 'Rain', fog: 'Fog' };

const BASE = {
  day:   { top: 0x3f86d8, mid: 0x7db8f0, horizon: 0xcfe6f6, fog: 0xbcd8ee, hemiSky: 0xcfe4ff, hemiGround: 0x6a7a4a, hemi: 0.95, sun: 1.55, sunColor: 0xfff4de, sunDir: [-60, 120, 70], stars: 0, lights: 0, glass: 0, body: 0xfff3c8, bodyR: 14, bodyAt: [-170, 150, -240], fogNear: 220, fogFar: 760, exposure: 1.0 },
  dusk:  { top: 0x27386e, mid: 0xc26a62, horizon: 0xf6a860, fog: 0xd89a78, hemiSky: 0xe8b090, hemiGround: 0x4a4a4a, hemi: 0.82, sun: 1.05, sunColor: 0xffb070, sunDir: [120, 38, -70], stars: 0.25, lights: 0.65, glass: 0.55, body: 0xffd49a, bodyR: 22, bodyAt: [150, 34, -260], fogNear: 200, fogFar: 700, exposure: 1.0 },
  night: { top: 0x040812, mid: 0x0b1530, horizon: 0x1c2c4c, fog: 0x0e1a30, hemiSky: 0x6a7aa8, hemiGround: 0x25302a, hemi: 0.62, sun: 1.45, sunColor: 0xe6eeff, sunDir: [0, 130, 40], stars: 1, lights: 1, glass: 1, body: 0xeef2ff, bodyR: 8, bodyAt: [-190, 170, -250], fogNear: 200, fogFar: 640, exposure: 1.0 },
};
const mixc = (a, b, t) => { const f = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t); return (f(16) << 16) | (f(8) << 8) | f(0); };
const grey = (c, amt, lum = 0) => { const l = Math.round(((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11 + lum); return mixc(c, (l << 16) | (l << 8) | l, amt); };

/** Light, sky and fog for a time of day and a weather. */
export function lookFor(time = 'day', weather = 'clear') {
  const b = BASE[time] || BASE.day, o = { ...b, sunDir: [...b.sunDir], rain: 0, cloud: 0.25, haze: 0 };
  if (weather === 'overcast') { o.top = grey(b.top, 0.75, 10); o.mid = grey(b.mid, 0.8, 10); o.horizon = grey(b.horizon, 0.7); o.fog = grey(b.fog, 0.7); o.sun *= 0.4; o.hemi *= 1.08; o.cloud = 0.95; o.bodyR = 0; o.fogNear *= 0.8; o.fogFar *= 0.75; o.stars *= 0.1; }
  else if (weather === 'rain') { o.top = grey(b.top, 0.85, -25); o.mid = grey(b.mid, 0.85, -20); o.horizon = grey(b.horizon, 0.8, -15); o.fog = grey(b.fog, 0.8, -15); o.sun *= time === 'night' ? 0.8 : 0.3; o.hemi *= 0.95; o.cloud = 1; o.rain = 1; o.bodyR = 0; o.fogNear *= 0.35; o.fogFar *= 0.42; o.stars = 0; o.exposure = 0.95; }
  else if (weather === 'fog') { o.top = grey(mixc(b.top, b.fog, 0.6), 0.6); o.mid = o.horizon = o.fog = grey(b.fog, 0.6, time === 'night' ? 0 : 25); o.sun *= 0.5; o.cloud = 0.6; o.haze = 1; o.bodyR = 0; o.fogNear = 25; o.fogFar = 175; o.stars = 0; }
  return o;
}

/** Pick the hour for a game: the park's usual hour, unless asked for another. */
export const timeFor = (park, want) => (want && want !== 'auto' ? want : park.time);
