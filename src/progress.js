// What a person has done over many games: wins and losses, the daily-game streak, badges, challenges cleared. The counting is
// pure; load and save take the storage.
export const KEY = 'baseball-progress';
export const BADGES = {
  school: ['Rookie school', 'Finish every lesson in Learn to play'],
  hit: ['First hit', 'Get a hit'],
  homer: ['Going, going, gone', 'Hit a home run'],
  strikeout: ['Sit down', 'Strike a batter out'],
  walk: ['Good eye', 'Draw a walk'],
  win: ['First win', 'Win a game'],
  streak3: ['Regular', 'Play the daily game three days running'],
  challenge: ['Clutch', 'Clear a challenge'],
  long: ['Moonshot', 'Hit one 400 feet in batting practice'],
};
export const fresh = () => ({ welcomed: false, wins: 0, losses: 0, streak: { last: '', n: 0, best: 0 }, badges: {}, challenges: {} });
export function normalize(raw) {
  const p = fresh();
  if (!raw || typeof raw !== 'object') return p;
  const num = (v) => (Number.isInteger(v) && v >= 0 ? v : 0);
  return { welcomed: !!raw.welcomed, wins: num(raw.wins), losses: num(raw.losses), streak: { last: String(raw.streak?.last || ''), n: num(raw.streak?.n), best: num(raw.streak?.best) }, badges: { ...raw.badges }, challenges: { ...raw.challenges } };
}
export function load(storage) { try { return normalize(JSON.parse(storage.getItem(KEY))); } catch { return fresh(); } }
export function save(storage, p) { try { storage.setItem(KEY, JSON.stringify(p)); } catch { /* private window */ } }

/** Gives a badge. Returns its name the first time, else ''. */
export function award(p, id) {
  if (!BADGES[id] || p.badges[id]) return '';
  p.badges[id] = true; return BADGES[id][0];
}
/** The badge a result earns for the person who was `human` ('home' or 'away'), batting side `bat`. */
export function badgeFor(kind, human, bat) {
  if (human !== 'home' && human !== 'away') return null;
  if (human === bat) return ['single', 'double', 'triple'].includes(kind) ? 'hit' : kind === 'homer' ? 'homer' : kind === 'walk' ? 'walk' : null;
  return kind === 'strikeout' ? 'strikeout' : null;
}
const dayNumber = (key) => { const d = String(key).replace(/\D/g, ''); return d.length === 8 ? Date.UTC(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6)) / 864e5 : NaN; };
/** A daily game finished on `date` (the engine's date key). */
export function playedDaily(p, date) {
  const s = p.streak;
  if (s.last === date) return;
  s.n = dayNumber(date) - dayNumber(s.last) === 1 ? s.n + 1 : 1;
  s.last = date; s.best = Math.max(s.best, s.n);
}
