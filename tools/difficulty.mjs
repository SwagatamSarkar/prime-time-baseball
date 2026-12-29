// How hard each difficulty is for a person, in numbers. Two stand-ins, both against the computer over many games:
//   batting:  a player with a thumb's error (aim off by about 18 cm each way, timing by 0.09 s; AIM= and TIME= change them) who swings at strikes
//   pitching: a player who picks spots like the computer and releases near the mark, against the computer batter. They change
//             pitchers as the computer would; KEEP=1 leaves the starter in all game
// Usage: node tools/difficulty.mjs [games]
import { seedRandom, rand } from '@prime-time/engine/core/rng.js';
import { Match, autoInput } from '../src/game.js';
import { gauss, SWING_LAG } from '../src/bat.js';
import { zoneDistance } from '../src/pitch.js';
import { DIFFICULTIES } from '../src/teams.js';

const N = Number(process.argv[2]) || 40, AIM = Number(process.env.AIM || 0.18), TIME = Number(process.env.TIME || 0.09);

function person(m) {
  if (m.phase !== 'flight' || !m.humanBats) return autoInput(m);
  if (m.swung) return;
  if (m.botPlan?.pitch !== m.pitch) {
    const [bx, by] = m.pitch.at(m.pitch.tHit), zd = zoneDistance(bx, by);
    m.botPlan = { pitch: m.pitch, swing: rand() < (zd <= 1 ? 0.8 : 0.3), tPress: Math.max(0.1, m.pitch.tHit - SWING_LAG + gauss(rand) * TIME), rx: bx + gauss(rand) * AIM, ry: by - 0.03 + gauss(rand) * AIM };
  }
  const p = m.botPlan;
  if (p.swing && m.tFlight >= p.tPress) m.doSwing(p.rx, p.ry);
}

const rows = {};
for (const difficulty of DIFFICULTIES) {
  const bat = { swings: 0, met: 0, fair: 0, pa: 0, k: 0, h: 0 }, pit = { swings: 0, met: 0, pa: 0, k: 0, h: 0, runs: 0, games: 0 };
  for (let i = 0; i < N; i++) {
    seedRandom(5000 + i);
    const m = new Match({ away: 'coyotes', home: 'gulls', innings: 3, difficulty, human: 'home' });
    if (process.env.KEEP) m.bullpens.home = [];
    for (let n = 0; !m.done && n < 1_000_000; n++) {
      person(m); const batting = m.humanBats, side = batting ? bat : pit; m.step();
      for (const e of m.drain()) {
        if (e.type === 'swing') side.swings++;
        if (e.type === 'hit' || e.type === 'tip') side.met++;
        if (e.type === 'result' && e.pa) { side.pa++; if (e.kind === 'strikeout') side.k++; if (['single', 'double', 'triple', 'homer'].includes(e.kind)) side.h++; }
      }
    }
    pit.runs += m.g.score.away; pit.games++;
  }
  const pc = (a, b) => `${(100 * a / b).toFixed(0)}%`;
  rows[difficulty] = { 'you bat: swings that touch it': pc(bat.met, bat.swings), 'you bat: hits': pc(bat.h, bat.pa), 'you bat: strikeouts': pc(bat.k, bat.pa), 'you pitch: CPU touches it': pc(pit.met, pit.swings), 'you pitch: CPU hits': pc(pit.h, pit.pa), 'you pitch: strikeouts': pc(pit.k, pit.pa), 'CPU runs a game': +(pit.runs / pit.games).toFixed(2) };
}
console.table(rows);
