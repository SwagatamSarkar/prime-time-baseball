// How the computer uses its bullpen. Usage: node tools/bullpen.mjs [games=300] [innings=9]
import { seedRandom } from '@prime-time/engine/core/rng.js';
import { Match } from '../src/game.js';
import { TEAMS } from '../src/teams.js';

const N = Number(process.argv[2]) || 300, INN = Number(process.argv[3]) || 9;
const roles = {}, starter = [];
let changes = 0, tiredPitches = 0, pitches = 0;
for (let i = 0; i < N; i++) {
  seedRandom(7000 + i);
  const m = new Match({ away: TEAMS[i % 14].id, home: TEAMS[(i + 3) % 14].id, innings: INN, human: 'none' });
  const out = new Set();
  for (let n = 0; !m.done && n < 2_000_000; n++) {
    m.step();
    for (const e of m.drain()) {
      if (e.type === 'release') { pitches++; if (m.tired > 0) tiredPitches++; }
      if (e.type === 'pitchingChange') {
        roles[e.pitcher.role] = (roles[e.pitcher.role] || 0) + 1; changes++;
        if (e.out.role === 'starter') { out.add(e.side); starter.push(m.stats.pitches[e.side]); }
      }
    }
  }
  for (const s of ['away', 'home']) if (!out.has(s)) starter.push(m.stats.pitches[s]);
}
const per = (x) => (x / N / 2).toFixed(2);
console.log(`games ${N} of ${INN} innings · changes per team per game ${per(changes)} (long ${per(roles.long || 0)}, setup ${per(roles.setup || 0)}, closer ${per(roles.closer || 0)}) · starter's pitches ${(starter.reduce((a, b) => a + b, 0) / starter.length).toFixed(0)} · thrown while tired ${(100 * tiredPitches / pitches).toFixed(1)}%`);
