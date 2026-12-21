import { seedRandom, rand } from '@prime-time/engine/core/rng.js';
import { launch } from '../src/physics.js';
import { startPlay, stepPlay } from '../src/play.js';
import { parkById } from '../src/field.js';
import { fieldersOf, teamById } from '../src/teams.js';
const [ev, la, phi, seed] = process.argv.slice(2).map(Number);
seedRandom(seed || 1);
const park = parkById('harborview'), fl = fieldersOf(teamById('gulls'));
const b = launch(ev, la, phi, 0.25 + 0.75 * Math.min(1, Math.max(0, la / 30)), [0, 0.9, -0.35]);
const play = startPlay({ ball: b, park, fielders: fl, runners: [], batter: { id: 'b', speed: 0.5 }, outsBefore: 0, rnd: rand, diff: { error: 1 } }); play.la = la;
let n = 0, lastPrint = -1;
while (stepPlay(play) && n++ < 30000) {
  for (const e of play.events) console.log(play.t.toFixed(2), e.type, e.pos || '', e.base || '');
  play.events.length = 0;
  if (Math.floor(play.t * 2) !== lastPrint) { lastPrint = Math.floor(play.t * 2); const r = play.R[0]; console.log(' ', play.t.toFixed(1), 'ball', play.ball.state, play.ball.x.toFixed(0), play.ball.y.toFixed(1), play.ball.z.toFixed(0), 'chaser', play.plan && play.plan.f.pos, 'holder', play.holder, 'batter s', r.s.toFixed(2), r.state); }
}
console.log(play.result);
