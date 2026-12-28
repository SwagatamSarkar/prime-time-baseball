// Runners moving without a ball in play: steals, pickoffs, wild pitches and passed balls. Pure; `g` is changed in place
// by apply.js, which works on a copy. `from` is 1, 2 or 3.

/** May the runner on `from` try to steal? The next base must be empty (home always is). */
export const canSteal = (g, from) => !!g.bases[from - 1] && (from === 3 || !g.bases[from]);

/** Every runner moves up one base. Returns the runs that score. */
export function advanceAll(g) {
  const [a, b, c] = g.bases;
  g.bases = [null, a, b];
  return c ? 1 : 0;
}
