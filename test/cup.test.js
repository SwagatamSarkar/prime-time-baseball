import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newCup, record, nextFixture, status, table, seriesScore, loadCup, saveCup, GROUPS } from '../src/modes/cup.js';
import { simFixture } from '../src/modes/cupsim.js';
import { NATIONS } from '../src/teams.js';

const quick = (f, seed) => ({ home: (seed % 7) + 1, away: (seed % 7) + (seed % 2 ? 0 : 2) });
const user = 'nat-jpn';
const playOut = (cup, win, sim = quick) => {
  for (let i = 0; i < 12; i++) {
    const f = nextFixture(cup); if (!f) return cup;
    const home = f.home === cup.user;
    cup = record(cup, f.id, { home: home === win ? 5 : 2, away: home === win ? 2 : 5 }, sim);
  }
  return cup;
};

test('a World Cup: four pools of four, and a winner takes it in six games', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const cup = newCup({ kind: 'worldcup', user, seed });
    assert.deepEqual([...GROUPS.flatMap((g) => cup.groups[g])].sort(), NATIONS.map((n) => n.id).sort());
    assert.equal(cup.fixtures.length, 24);
    const done = playOut(cup, true);
    assert.equal(done.fixtures.filter((f) => f.home === user || f.away === user).length, 6);
    assert.equal(done.fixtures.length, 31);
    assert.deepEqual(status(done), { over: true, champion: user, out: false });
    for (const g of GROUPS) assert.equal(table(done, g).reduce((n, r) => n + r.won, 0), 6);
    assert.deepEqual(playOut(newCup({ kind: 'worldcup', user, seed }), true), done, 'the same seed gives the same cup');
  }
});

test('a beaten side is out and the cup is still played to the end', () => {
  const done = playOut(newCup({ kind: 'worldcup', user, seed: 9 }), false);
  const s = status(done);
  assert.equal(s.over, true); assert.equal(s.out, true); assert.notEqual(s.champion, user);
});

test('a knockout takes three wins, and one defeat ends it', () => {
  const cup = newCup({ kind: 'knockout', user, seed: 3 });
  assert.equal(cup.fixtures.length, 4);
  assert.equal(status(playOut(cup, true)).champion, user);
  const lost = playOut(newCup({ kind: 'knockout', user, seed: 3 }), false);
  assert.equal(status(lost).out, true); assert.equal(status(lost).over, true);
});

test('a series ends as soon as one side cannot catch up, swapping home each game', () => {
  const cup = newCup({ kind: 'series', user, opp: 'nat-usa', length: 5, seed: 1 });
  const done = playOut(cup, true);
  assert.equal(done.fixtures.length, 3); assert.equal(seriesScore(done).userWins, 3); assert.equal(status(done).champion, user);
  assert.deepEqual(done.fixtures.map((f) => f.home), [user, 'nat-usa', user]);
});

test('bad input is refused and a saved competition comes back as it was', () => {
  assert.equal(newCup({ kind: 'series', user, opp: user }), null);
  assert.equal(newCup({ kind: 'worldcup', user: 'gulls' }), null);
  const cup = newCup({ kind: 'knockout', user, seed: 5 }), f = nextFixture(cup);
  assert.equal(record(cup, f.id, { home: 3, away: 3 }, quick), cup, 'no ties');
  assert.equal(record(cup, 'nope', { home: 1, away: 0 }, quick), cup);
  const store = new Map(), storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) };
  saveCup(storage, 'knockout', cup); assert.deepEqual(loadCup(storage, 'knockout'), cup);
  store.set('baseball-cup-knockout', '{"v":1}'); assert.equal(loadCup(storage, 'knockout'), null);
});

test('simulated games come from the real sim, never level, and repeat from their seed', () => {
  const f = { home: 'nat-usa', away: 'nat-cub' };
  for (const seed of [1, 2, 3]) { const r = simFixture(f, seed, 3); assert.notEqual(r.home, r.away); assert.deepEqual(simFixture(f, seed, 3), r); }
});
