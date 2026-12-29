// How often the computer sends up a pinch hitter. Usage: node tools/pinch.mjs [games=300] [innings=9]
import { seedRandom } from '@prime-time/engine/core/rng.js';
import { simulate } from '../src/game.js';
import { TEAMS } from '../src/teams.js';

const N = Number(process.argv[2]) || 300, INN = Number(process.argv[3]) || 9;
let n = 0, games = 0;
for (let i = 0; i < N; i++) {
  seedRandom(7000 + i);
  const m = simulate({ away: TEAMS[i % 14].id, home: TEAMS[(i + 3) % 14].id, innings: INN, human: 'none' });
  n += m.stats.pinchHits.away + m.stats.pinchHits.home; games++;
}
console.log(`games ${games} of ${INN} innings · pinch hitters per team per game ${(n / games / 2).toFixed(2)}`);
