import { seedRandom, rand } from '@prime-time/engine/core/rng.js';
import { launch, predict } from '../src/physics.js';
import { startPlay, stepPlay } from '../src/play.js';
import { parkById } from '../src/field.js';
import { fieldersOf, teamById } from '../src/teams.js';
seedRandom(1);
const park = parkById('harborview');
for (const [ev, la, phi] of [[48, 28, 0], [48, 28, -20], [50, 30, 10], [44, 25, 0], [38, 25, 30], [46, 18, -35]]) {
  const b = launch(ev, la, phi, 0.9, [0, 0.9, -0.35]);
  const pr = predict(b, park);
  const play = startPlay({ ball: b, park, fielders: fieldersOf(teamById('gulls')), runners: [], batter: { id: 'b', speed: 0.5 }, outsBefore: 0, rnd: rand, diff: { error: 1 } });
  let n = 0; while (stepPlay(play) && n++ < 20000);
  console.log(ev, la, phi, 'pred end', pr.end, 'land', pr.landed && Math.hypot(pr.landed.x, pr.landed.z).toFixed(0), '->', play.result.kind, play.result.label, 't', play.t.toFixed(1), 'fair', play.fair);
}
