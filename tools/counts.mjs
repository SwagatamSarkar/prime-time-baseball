import { seedRandom } from '@prime-time/engine/core/rng.js';
import { Match, autoInput } from '../src/game.js';
import { isStrike } from '../src/pitch.js';
seedRandom(77);
const tab = {};
let zone = 0, pitches = 0, swings = 0, chase = 0, outz = 0;
for (let i = 0; i < 12; i++) {
  const m = new Match({ away: 'coyotes', home: 'gulls', innings: 9, human: 'both' });
  let n = 0;
  while (!m.done && n++ < 3000000) {
    autoInput(m); m.step();
    for (const e of m.drain()) {
      if (e.type === 'release') { const c = `${m.g.balls}-${m.g.strikes}`; tab[c] = (tab[c] || 0) + 1; pitches++; const [x, y] = e.pitch.at(e.pitch.flight); if (isStrike(x, y)) zone++; else outz++; }
      if (e.type === 'swing') { swings++; const [x, y] = m.pitch.at(m.pitch.flight); if (!isStrike(x, y)) chase++; }
    }
  }
}
console.log(tab, 'pitches', pitches, 'in zone', (zone / pitches * 100).toFixed(0) + '%', 'swing%', (swings / pitches * 100).toFixed(0), 'chase% of outside', (chase / outz * 100).toFixed(0));
