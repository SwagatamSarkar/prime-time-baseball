// Pitchers who tire, and the computer's manager: when to go to the bullpen and for whom. Pure, and it draws no random numbers.
import { battingSide, fieldingSide, canChangePitcher } from './rules/index.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const SHORT_GAME = 0.42;   // a 3-inning game: stamina is this much of a 9-inning one
export const MIN_STAMINA = 18;    // and nobody tires before this many pitches

/** How many pitches a pitcher has in them before they start to tire, in a game of `innings`. */
export const staminaFor = (p, innings) => (innings >= 9 ? p.stamina : Math.max(MIN_STAMINA, Math.round(p.stamina * SHORT_GAME)));
/** 0 while fresh, rising to 1 once well past their stamina. */
export const tiredness = (pitches, stamina) => clamp((pitches - stamina) / (stamina * 0.4), 0, 1);
/** What the screen calls it. */
export const tiredWord = (t) => (t <= 0 ? 'fresh' : t < 0.5 ? 'tiring' : 'tired');
/** The pitcher as they throw now: slower, wilder and with less movement the more tired they are. */
export const worn = (p, t) => (t <= 0 ? p : { ...p, velocity: p.velocity - 0.3 * t, control: p.control - 0.3 * t, movement: p.movement - 0.25 * t });

export const TIRED_ENOUGH = 0.3;   // the computer takes a pitcher out from here
/**
 * The reliever the computer brings in, or null. `mound` is { role, pitches, runs, stamina } for the one pitching and `arms`
 * the relievers not yet used. It only moves before a batter's first pitch, and only when the three-batter rule allows.
 */
export function reliefChoice(g, mound, arms) {
  const side = fieldingSide(g);
  if (g.over || g.balls || g.strikes || !arms.length || !canChangePitcher(g, side)) return null;
  const lead = g.score[side] - g.score[battingSide(g)], last = g.inning >= g.innings;
  const t = tiredness(mound.pitches, mound.stamina);
  const by = (role) => arms.find((a) => a.role === role);
  // the closer comes in to protect a small lead in the last inning, at the start of it or with trouble brewing
  const save = last && lead >= 1 && lead <= 3 && mound.role !== 'closer' && (g.outs === 0 || t > 0 || g.bases.some(Boolean));
  if (save && by('closer')) return by('closer');
  const trouble = t > 0 && !!(g.bases[1] || g.bases[2]) && Math.abs(lead) <= 2;
  const hit = mound.runs >= (g.innings >= 9 ? 5 : 4);
  if (!(t >= TIRED_ENOUGH || trouble || hit)) return null;
  const order = last && Math.abs(lead) <= 3 ? ['closer', 'setup', 'long'] : g.inning >= g.innings - 1 ? ['setup', 'long'] : ['long', 'setup'];
  for (const role of order) if (by(role)) return by(role);
  return t >= 0.7 ? arms[0] : null;   // the closer is saved for the end unless there is nobody else and this one is spent
}
