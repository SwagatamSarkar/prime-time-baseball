// What becomes of the computer's bunts. Usage: node tools/bunts.mjs [games=300]
import { seedRandom } from '@prime-time/engine/core/rng.js';
import { Match, autoInput } from '../src/game.js';
import { TEAMS } from '../src/teams.js';

const N = Number(process.argv[2]) || 300;
const tries = { n: 0, miss: 0, tip: 0, hit: 0 }, plays = {};
let moved = 0, onBase = 0, on = 0;
for (let i = 0; i < N; i++) {
  seedRandom(5000 + i);
  const m = new Match({ away: TEAMS[i % 14].id, home: TEAMS[(i + 3) % 14].id, innings: 9, human: 'both' });
  let bunt = null;
  for (let n = 0; !m.done && n < 4_000_000; n++) {
    autoInput(m); m.step();
    for (const e of m.drain()) {
      if (e.type === 'bunt') { tries.n++; tries[e.result]++; }
      if (e.type === 'hit' && e.bunt) { bunt = true; on = m.g.bases.filter(Boolean).length; }
      if (e.type === 'result' && bunt) {
        bunt = null;
        const label = e.text.split(' · ')[0].replace(/^\d+-\d+$/, 'Foul');
        plays[label] = (plays[label] || 0) + 1;
      }
    }
  }
}
console.log(`games ${N}  bunt tries per team per game ${(tries.n / N / 2).toFixed(2)}  missed ${tries.miss}  tipped ${tries.tip}  in play ${tries.hit}`);
console.log(Object.entries(plays).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(100 * v / tries.hit).toFixed(0)}%`).join(' · '));
