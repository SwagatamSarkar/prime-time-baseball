// How often the computer steals, how often it is safe, and how often a runner is picked off. Usage: node tools/steals.mjs [games=200]
import { seedRandom } from '@prime-time/engine/core/rng.js';
import { simulate } from '../src/game.js';
import { TEAMS } from '../src/teams.js';

const N = Number(process.argv[2]) || 200;
let sb = 0, cs = 0, po = 0;
for (let i = 0; i < N; i++) {
  seedRandom(5000 + i);
  const m = simulate({ away: TEAMS[i % 14].id, home: TEAMS[(i + 3) % 14].id, innings: 9, human: 'both' });
  sb += m.stats.steals.home + m.stats.steals.away; cs += m.stats.caught.home + m.stats.caught.away;
  po += m.stats.pickedOff.home + m.stats.pickedOff.away;
}
console.log(`games ${N}  stolen bases per team per game ${(sb / N / 2).toFixed(2)}  caught ${(cs / N / 2).toFixed(2)}  success ${(100 * sb / (sb + cs)).toFixed(0)}%  picked off ${(po / N / 2).toFixed(2)}`);
