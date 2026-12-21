import { seedRandom, rand } from '@prime-time/engine/core/rng.js';
import { launch } from '../src/physics.js';
import { startPlay, stepPlay } from '../src/play.js';
import { parkById } from '../src/field.js';
import { fieldersOf, teamById } from '../src/teams.js';
seedRandom(9);
const park = parkById('harborview'), fl = fieldersOf(teamById('gulls'));
const bins = {};
const run = (ev, la, phi) => { const b = launch(ev, la, phi, 0.25 + 0.75 * Math.min(1, Math.max(0, la / 30)), [0, 0.9, -0.35]); const play = startPlay({ ball: b, park, fielders: fl, runners: [], batter: { id: 'b', speed: 0.5 }, outsBefore: 0, rnd: rand, diff: { error: 1 } }); play.la = la; let n = 0; while (stepPlay(play) && n++ < 30000); return play.result; };
for (const la of [0, 8, 15, 25, 35, 50]) for (const ev of [28, 36, 44]) {
  const t = {}; let N = 0;
  for (let i = 0; i < 60; i++) { const phi = (rand() - 0.5) * 80; const r = run(ev + (rand() - .5) * 4, la + (rand() - .5) * 6, phi); if (r.kind === 'foul' || r.kind === 'foulout') continue; N++; t[r.kind] = (t[r.kind] || 0) + 1; }
  console.log(`la ${la} ev ${ev} n ${N}:`, Object.entries(t).map(([k, v]) => `${k} ${(100 * v / N).toFixed(0)}%`).join('  '));
}
