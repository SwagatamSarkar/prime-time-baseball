// Short games that start late, in a tight spot. The goal of each is to win it. Pure.
export const CHALLENGES = [
  { id: 'walkoff', name: 'Walk it off', text: 'Last inning, one run down, a runner on second, one out. Bat and win it.', human: 'home', half: 'bot', score: [3, 2], outs: 1, on: [2] },
  { id: 'rally', name: 'The comeback', text: 'Last inning, two runs down, nobody on. Start the rally.', human: 'home', half: 'bot', score: [4, 2], outs: 0, on: [] },
  { id: 'slam', name: 'Bases loaded', text: 'Last inning, three runs down, bases loaded, two outs. One swing can win it.', human: 'home', half: 'bot', score: [5, 2], outs: 2, on: [1, 2, 3] },
  { id: 'closer', name: 'Close it out', text: 'Last inning, one run up, a runner on first. Pitch and get three outs.', human: 'home', half: 'top', score: [2, 3], outs: 0, on: [1] },
  { id: 'jam', name: 'Out of the jam', text: 'Last inning, one run up, bases loaded, one out. Pitch your way out.', human: 'home', half: 'top', score: [2, 3], outs: 1, on: [1, 2, 3] },
];
export const challengeById = (id) => CHALLENGES.find((c) => c.id === id) || null;

/** Puts a new three-inning match into the challenge's spot, before its first pitch. */
export function setUp(m, c) {
  const [away, home] = c.score, inning = m.g.innings, side = c.half === 'top' ? 'away' : 'home';
  const bases = [null, null, null];
  c.on.forEach((b, i) => { bases[b - 1] = m.lineups[side][8 - i].id; });
  const line = (runs, n) => Array.from({ length: n }, (_, i) => (i ? 0 : runs));
  m.g = { ...m.g, inning, half: c.half, outs: c.outs, bases, score: { away, home }, line: { away: line(away, inning), home: line(home, c.half === 'top' ? inning - 1 : inning) } };
  m.drain(); m.newBatter();
  return m;
}
