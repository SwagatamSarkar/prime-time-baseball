// Named scoring situations. `man(start, base)` is a runner who held `start` at the pitch (0 is the batter) and finished on
// `base` (4 is home). `out` is one out on the play.
import test from 'node:test';
import assert from 'node:assert/strict';
import { scorePlay, newGame, apply } from '../src/rules/index.js';

const man = (start, base, over = {}) => ({ id: `r${start}`, start, base, s: base, state: base === 4 ? 'scored' : 'hold', ...over });
const gone = (start, base = start) => man(start, base, { state: 'out' });
const out = (start, how, over = {}) => ({ id: `r${start}`, how, force: how === 'force', t: 1, beforeFirst: start === 0 && how !== 'tag', ...over });
const play = (runners, { outs = [], outsBefore = 0, misplays = [], fielder = 'CF', end = null, foulCatch = false } = {}) => scorePlay({
  end, outsBefore, outs, R: runners, la: 30, errors: misplays.length, misplays, firstFielder: fielder, foulCatch,
  scored: runners.filter((r) => r.state === 'scored').map((r) => ({ id: r.id, t: 2 })),
});
const slip = (over) => ({ savedBatter: false, savedRunner: false, heading: {}, ...over });

const CASES = [
  ['a clean single', play([man(0, 1)]), { kind: 'single', label: 'Single', errorCount: 0 }],
  ['single, a runner thrown out going for an extra base from the outfield', play([man(0, 1), gone(1, 2)], { outs: [out(1, 'tag')] }), { kind: 'single' }],
  ['single, batter thrown out trying for second', play([gone(0, 1), man(2, 3)], { outs: [out(0, 'tag')] }), { kind: 'single', label: 'Single, out at second' }],
  ['a force at second: no hit', play([man(0, 1), gone(1)], { outs: [out(1, 'force')], fielder: 'SS' }), { kind: 'fc', label: "Fielder's choice" }],
  ['an infielder cuts down the man going to third: no hit', play([man(0, 1), gone(2)], { outs: [out(2, 'tag')], fielder: '3B' }), { kind: 'fc' }],
  ['double play on the ground', play([gone(0), gone(1)], { outs: [out(1, 'force'), out(0, 'force')], fielder: 'SS' }), { kind: 'dp', label: 'Double play' }],
  ['catch and double off', play([gone(0), gone(1)], { outs: [out(0, 'flyout'), out(1, 'doubled', { force: false })] }), { kind: 'dp', label: 'Double play' }],
  ['triple play', play([gone(0), gone(1), gone(2)], { outs: [out(0, 'flyout'), out(1, 'doubled', { force: false }), out(2, 'doubled', { force: false })] }), { kind: 'dp', label: 'Triple play' }],
  ['sacrifice fly', play([gone(0), man(3, 4)], { outs: [out(0, 'flyout')] }), { kind: 'out', label: 'Sacrifice fly', runs: 1 }],
  ['a caught third out scores nobody', play([gone(0), man(3, 4)], { outs: [out(0, 'flyout')], outsBefore: 2 }), { runs: 0 }],
  ['foul fly caught, runner tags and scores', play([gone(0), man(3, 4)], { outs: [out(0, 'flyout')], foulCatch: true }), { kind: 'foulout', label: 'Sacrifice fly', runs: 1 }],
  ['a fumble that let the batter reach, with a runner on', play([man(0, 1), man(1, 2)], { misplays: [slip({ savedBatter: true })] }), { kind: 'error', errorCount: 1 }],
  ['single, then a wild throw gives the batter second', play([man(0, 2)], { misplays: [slip({ thrown: true, heading: { r0: 1 } })] }), { kind: 'single', errorCount: 1 }],
  ['single, then a fumble lets the batter take second', play([man(0, 2)], { misplays: [slip({ ordinary: true, heading: { r0: 1 } })] }), { kind: 'single', errorCount: 1 }],
  ['a fumble that changed nothing is not an error', play([man(0, 2)], { misplays: [slip({ ordinary: true, heading: { r0: 2 } })] }), { kind: 'double', errorCount: 0 }],
];
for (const [name, got, want] of CASES) test(`scoring: ${name}`, () => { for (const [k, v] of Object.entries(want)) assert.equal(got[k], v, k); });

const lastOfNinth = (score) => ({ ...newGame({ innings: 9 }), inning: 9, half: 'bot', score, bases: ['r1', 'r2', null] });
const end = (g, result) => apply(g, { type: 'play', result });

test('a game-ending double counts only the winning run, and is scored as a single if that runner had one base to go', () => {
  const g = lastOfNinth({ away: 3, home: 3 }); g.bases = [null, null, 'r3'];
  const r = end(g, play([man(0, 2), man(3, 4)]));
  assert.equal(r.outcome.runs, 1); assert.equal(r.outcome.playKind, 'single'); assert.equal(r.state.score.home, 4); assert.equal(r.state.winner, 'home');
});

test('a game-ending triple with two runners counts just the runs needed, from the lead runner', () => {
  const r = end(lastOfNinth({ away: 3, home: 3 }), play([man(0, 3), man(1, 4), man(2, 4)]));
  assert.equal(r.outcome.runs, 1); assert.deepEqual(r.outcome.scorers, ['r2']); assert.equal(r.outcome.playKind, 'double');
});

test('a game-ending home run counts every runner', () => {
  const r = end(lastOfNinth({ away: 3, home: 3 }), play([man(0, 4), man(1, 4), man(2, 4)], { end: 'homer' }));
  assert.equal(r.outcome.runs, 3); assert.equal(r.state.score.home, 6);
});
