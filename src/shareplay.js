// Seeds for a game: a random one, today's daily game, or one from a share link. The link format, the date key and the daily
// seed come from the engine; this file only decides what a baseball link carries (the seed, the build, the teams, the length).
import { randomSeed } from '@prime-time/engine/core/rng.js';
import { dateKey, dailySeed, makeShareHash, readShareParams, shareNote } from '@prime-time/engine/modes/share.js';
import { TEAMS, NATIONS } from './teams.js';

export const SHARE_KEY = 'baseball';
const ids = [...TEAMS, ...NATIONS].map((t) => t.id);
// the daily game keeps drawing from the first fourteen clubs, so adding a club does not change which game a day gets
const daily = TEAMS.slice(0, 14).map((t) => t.id);
const pick = (seed, salt) => daily[(seed >>> (salt * 3)) % daily.length];

/** Today's game: the same two teams, park and length for everyone on the same date and build. */
export function dailyGame(date, build) {
  const seed = dailySeed(date, build);
  let away = pick(seed, 1), home = pick(seed, 2);
  if (away === home) home = daily[(daily.indexOf(home) + 1) % daily.length];
  return { kind: 'daily', date, seed, away, home, innings: 3 };
}
export const randomGame = (setup = {}) => ({ kind: 'random', seed: randomSeed(), ...setup });
export const linkFor = ({ seed, build, away, home, innings, park, time, weather }) => makeShareHash(SHARE_KEY, { a: away || '', h: home || '', i: String(innings || 3), p: park || '', t: time || '', w: weather || '' }, seed, build);
export function gameFromLink(text) {
  const r = readShareParams(text, SHARE_KEY);
  if (!r) return null;
  const get = (k) => (r.params && typeof r.params.get === 'function' ? r.params.get(k) : null);
  const a = get('a'), h = get('h'), i = Number(get('i'));
  return { kind: 'shared', seed: r.seed, build: r.build, away: ids.includes(a) ? a : null, home: ids.includes(h) ? h : null, innings: i === 9 || i === 1 ? i : 3, park: get('p') || null, time: get('t') || null, weather: get('w') || null };
}
export { dateKey, shareNote };
