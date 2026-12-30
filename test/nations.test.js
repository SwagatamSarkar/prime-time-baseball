import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEAMS, NATIONS, teamById, teamName, rosterOf, benchOf, bullpenOf } from '../src/teams.js';
import { PARKS } from '../src/field.js';
import { playMatch } from '../tools/lib/trace.mjs';

test('sixteen nations, each with its own ids, names and a full squad', () => {
  assert.equal(NATIONS.length, 16);
  assert.equal(new Set([...TEAMS, ...NATIONS].map((t) => t.id)).size, TEAMS.length + 16);
  assert.equal(new Set(NATIONS.map((t) => t.abbr)).size, 16);
  for (const t of NATIONS) {
    assert.equal(teamById(t.id), t); assert.equal(teamName(t), t.nick); assert.ok(PARKS.some((p) => p.id === t.park), t.id);
    const squad = [...rosterOf(t).hitters, rosterOf(t).pitcher, ...benchOf(t), ...bullpenOf(t).relievers];
    assert.equal(new Set(squad.map((p) => p.name)).size, squad.length, t.id);
    for (const p of squad) assert.ok(t.names.last.includes(p.name.split(' ').slice(1).join(' ')), `${t.id} ${p.name}`);
  }
});

test('every nation can finish a game', () => {
  NATIONS.forEach((t, i) => assert.ok(playMatch(50 + i, { away: t.id, home: NATIONS[(i + 1) % 16].id, innings: 3, human: 'none' }).trace));
});
