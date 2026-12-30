// Sim inning: the computer plays both sides, on the same match and the same fixed steps as a watched game, with nothing drawn or
// heard, to the end of the half-inning (one side's turn at bat). It stops on the last pitch's result, so the person is back in
// their seat before the next half begins. Pure.

/** Only between pitches: waiting for one, or on the result of one that did not end the half. */
export const canSim = (m) => !m.done && !m.g.over && (m.phase === 'ready' || (m.phase === 'result' && !m.endKind));

export function startSim(m) {
  const side = m.batting, sim = { side, human: m.opts.human, runs: m.g.score[side], hits: m.g.hits[side], stop: false };
  m.opts.human = 'none'; m.stealOrder = false; m.bunting = false;
  return sim;
}

const reached = (m, sim) => {
  if (m.phase === 'result') return sim.stop || m.g.over || m.endKind === 'half' || m.endKind === 'inning';
  return m.done || (sim.stop && m.phase === 'ready');
};

/** Up to `steps` steps, passing each event on. True once it has stopped and the person's side is theirs again. */
export function stepSim(m, sim, steps, onEvent = () => {}) {
  for (let i = 0; i < steps; i++) {
    m.step();
    for (const e of m.drain()) onEvent(e);
    if (reached(m, sim)) {
      m.opts.human = sim.human;
      if (m.phase === 'ready') m.timer = m.humanPitches ? 0.2 : 0.9;
      return true;
    }
  }
  return false;
}

/** What the half brought, for the line shown afterwards. */
export function simSummary(m, sim) {
  const runs = m.g.score[sim.side] - sim.runs, hits = m.g.hits[sim.side] - sim.hits;
  const n = (v, word) => `${v} ${word}${v === 1 ? '' : 's'}`;
  return `Simulated: ${n(runs, 'run')}, ${n(hits, 'hit')}`;
}
