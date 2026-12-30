// The international modes: a tour series (best of 3 or 5), an eight-nation knockout and the sixteen-nation Prime Time World Cup.
// Pure: a competition is plain data, the games the person is not in come from the seeded sim (passed in, so tests can use a quick
// one), and saving takes any storage. The draw and the pool schedule are the engine's, and so is the series score.
import { forkRng } from '@prime-time/engine/core/rng.js';
import { drawPots, roundRobin, shuffled } from '@prime-time/engine/modes/competition.js';
import { createSeries } from '@prime-time/engine/modes/series.js';
import { NATIONS, teamById } from '../teams.js';

export const KINDS = { series: 'Tour series', knockout: 'International Knockout', worldcup: 'Prime Time World Cup' };
export const STAGES = { game: 'Series', pool: 'Pool stage', quarters: 'Quarter-final', semis: 'Semi-final', final: 'Final' };
export const GROUPS = ['A', 'B', 'C', 'D'];
export const SERIES_LENGTHS = [3, 5];
export const cupKey = (kind) => `baseball-cup-${kind}`;
const isNation = (id) => NATIONS.some((n) => n.id === id);
const strength = (id) => teamById(id).strength;
const series = createSeries({ key: cupKey('series'), lengths: SERIES_LENGTHS, sides: (user, opp) => (user !== opp ? { user, opp } : null), cleanMatch: (m) => m });

const fixture = (cup, stage, home, away, extra = {}) => ({ id: `${stage}-${cup.fixtures.length}`, stage, home, away, result: null, ...extra });
const add = (cup, stage, pairs, extra) => { for (const [home, away] of pairs) cup.fixtures.push(fixture(cup, stage, home, away, extra)); };
const winnerOf = (f) => (f.result ? (f.result.home > f.result.away ? f.home : f.away) : null);
export const involves = (cup, f) => f.home === cup.user || f.away === cup.user;

/** A new competition. `seed` fixes the draw and every simulated result. */
export function newCup({ kind, user, opp = null, length = 3, innings = 3, seed = 1 }) {
  if (!KINDS[kind] || !isNation(user)) return null;
  const cup = { v: 1, kind, user, innings: innings === 9 ? 9 : 3, seed: seed >>> 0, fixtures: [] };
  const rnd = forkRng(cup.seed, 'draw');
  const others = NATIONS.map((n) => n.id).filter((id) => id !== user);
  if (kind === 'series') {
    if (!isNation(opp) || opp === user) return null;
    cup.opp = opp; cup.length = SERIES_LENGTHS.includes(length) ? length : 3;
    add(cup, 'game', [[user, opp]]);
  } else if (kind === 'knockout') {
    const field = shuffled([user, ...[...others].sort((a, b) => strength(b) - strength(a)).slice(0, 7)], rnd);
    add(cup, 'quarters', [0, 2, 4, 6].map((i) => [field[i], field[i + 1]]));
  } else {
    cup.groups = drawPots(NATIONS.map((n) => n.id), rnd, { rank: strength, groupNames: GROUPS, pots: 4 });
    const rounds = GROUPS.map((g) => roundRobin(cup.groups[g]));
    for (let r = 0; r < 3; r++) GROUPS.forEach((g, i) => add(cup, 'pool', rounds[i][r], { group: g, round: r }));
  }
  return cup;
}

/** A pool's standings: wins, then the game between two level sides, then run difference and runs scored. */
export function table(cup, group) {
  const rows = new Map(cup.groups[group].map((id) => [id, { id, played: 0, won: 0, lost: 0, for: 0, against: 0 }]));
  const games = cup.fixtures.filter((f) => f.stage === 'pool' && f.group === group && f.result);
  for (const f of games) for (const [id, mine, theirs] of [[f.home, f.result.home, f.result.away], [f.away, f.result.away, f.result.home]]) {
    const r = rows.get(id); r.played++; r.for += mine; r.against += theirs; if (mine > theirs) r.won++; else r.lost++;
  }
  const all = [...rows.values()], level = (w) => all.filter((r) => r.won === w);
  const headToHead = (a, b) => { if (level(a.won).length !== 2) return 0; const g = games.find((f) => (f.home === a.id && f.away === b.id) || (f.home === b.id && f.away === a.id)); return g ? (winnerOf(g) === a.id ? -1 : 1) : 0; };
  return all.sort((a, b) => b.won - a.won || headToHead(a, b) || (b.for - b.against) - (a.for - a.against) || b.for - a.for || a.id.localeCompare(b.id));
}

export function seriesScore(cup) {
  const matches = cup.fixtures.filter((f) => f.result).map((f) => ({ outcome: winnerOf(f) === cup.user ? 'won' : 'lost' }));
  return series.seriesState({ length: cup.length, matches });
}

/** The next round, or the next game of a series, once every game so far has a result. Returns whether one was added. */
function extend(cup) {
  if (cup.fixtures.some((f) => !f.result)) return false;
  if (cup.kind === 'series') {
    if (seriesScore(cup).over) return false;
    const n = cup.fixtures.length;
    add(cup, 'game', [n % 2 ? [cup.opp, cup.user] : [cup.user, cup.opp]]);
    return true;
  }
  const last = cup.fixtures[cup.fixtures.length - 1].stage;
  if (last === 'pool') {
    const top = Object.fromEntries(GROUPS.map((g) => [g, table(cup, g).map((r) => r.id)]));
    add(cup, 'quarters', [[top.A[0], top.B[1]], [top.C[0], top.D[1]], [top.B[0], top.A[1]], [top.D[0], top.C[1]]]);
    return true;
  }
  if (last === 'final') return false;
  const w = cup.fixtures.filter((f) => f.stage === last).map(winnerOf);
  if (last === 'quarters') add(cup, 'semis', [[w[0], w[1]], [w[2], w[3]]]);
  else add(cup, 'final', [[w[0], w[1]]]);
  return true;
}

/** The games being played now: the pool round, or the knockout stage, holding the first game without a result. */
function currentRound(cup) {
  const first = cup.fixtures.find((f) => !f.result);
  return first ? cup.fixtures.filter((f) => !f.result && f.stage === first.stage && f.round === first.round) : [];
}

/** The person's next game, or null when they have none left. */
export const nextFixture = (cup) => currentRound(cup).find((f) => involves(cup, f)) ?? null;

/** The seed of a simulated game: the same competition gives the same result. */
export function fixtureSeed(cup, f) {
  return Math.floor(forkRng(cup.seed, `game:${f.id}`)() * 0xffffffff) >>> 0;
}

/** Plays on until the person has a game to play or the competition is over. `sim(fixture, seed, innings)` returns { home, away }. */
function playOn(cup, sim) {
  for (let guard = 0; guard < 40; guard++) {
    const round = currentRound(cup);
    if (!round.length) { if (!extend(cup)) return cup; continue; }
    if (round.some((f) => involves(cup, f))) return cup;
    for (const f of round) f.result = sim(f, fixtureSeed(cup, f), cup.innings);
  }
  return cup;
}

/** The competition with the person's result added: the rest of that round is simulated, and the next one set up. */
export function record(src, fixtureId, result, sim) {
  const cup = structuredClone(src), f = cup.fixtures.find((x) => x.id === fixtureId);
  if (!f || f.result || nextFixture(src)?.id !== fixtureId || !(result.home >= 0 && result.away >= 0) || result.home === result.away) return src;
  const round = currentRound(cup);
  f.result = { home: result.home, away: result.away };
  for (const other of round) if (!other.result) other.result = sim(other, fixtureSeed(cup, other), cup.innings);
  return playOn(cup, sim);
}

/** Where things stand: whether it is over, who won, and whether the person is still in it. */
export function status(cup) {
  if (cup.kind === 'series') {
    const s = seriesScore(cup);
    return { over: s.over, champion: s.over ? (s.winner === 'user' ? cup.user : cup.opp) : null, out: false };
  }
  const final = cup.fixtures.find((f) => f.stage === 'final'), over = !!final?.result;
  return { over, champion: over ? winnerOf(final) : null, out: !nextFixture(cup) && (!over || winnerOf(final) !== cup.user) };
}

// ------------------------------------------------------------ saving
/** A clean competition from saved data, or null. */
export function normalizeCup(raw) {
  if (!raw || raw.v !== 1 || !KINDS[raw.kind] || !isNation(raw.user) || !Array.isArray(raw.fixtures) || !raw.fixtures.length) return null;
  const ok = raw.fixtures.every((f) => f && STAGES[f.stage] && isNation(f.home) && isNation(f.away) && f.home !== f.away && (f.result === null || (f.result.home >= 0 && f.result.away >= 0)));
  if (!ok || (raw.kind === 'series' && (!isNation(raw.opp) || !SERIES_LENGTHS.includes(raw.length))) || (raw.kind === 'worldcup' && !GROUPS.every((g) => raw.groups?.[g]?.length === 4 && raw.groups[g].every(isNation)))) return null;
  return raw;
}
export function loadCup(storage, kind) { try { return normalizeCup(JSON.parse(storage.getItem(cupKey(kind)) || 'null')); } catch { return null; } }
/** Saves a competition, or removes it when `cup` is null. */
export function saveCup(storage, kind, cup) { try { if (cup) storage.setItem(cupKey(kind), JSON.stringify(cup)); else storage.removeItem(cupKey(kind)); return true; } catch { return false; } }
