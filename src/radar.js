// The field radar: a small top-down map of the park with the fielders, the runners and the ball, so you can see where everyone
// stands when the camera cannot show the whole ground. Screen only; it reads the stage and changes nothing.
import { fenceAt, BASES, MOUND_Z, FIELD_POS } from './field.js';

/** Maps the field (x, z in metres) onto a w by h canvas: home plate at the bottom middle, centre field at the top. */
export function radarMap(park, w, h, pad = 8) {
  let deep = 0, wide = 0;
  for (let phi = -45; phi <= 45; phi += 5) { const d = fenceAt(park, phi).d, r = phi * Math.PI / 180; deep = Math.max(deep, Math.cos(r) * d); wide = Math.max(wide, Math.abs(Math.sin(r)) * d); }
  const behind = 6, k = Math.min((w - 2 * pad) / (2 * wide), (h - 2 * pad) / (deep + behind));
  return (x, z) => [Math.max(3, Math.min(w - 3, w / 2 + x * k)), Math.max(3, Math.min(h - 3, h - pad - (behind - z) * k))];
}

/** What to plot, from the stage: fielders, everyone on the bases and in the box, and the ball if it is in view. */
export function radarMarks(stage) {
  const at = (f) => ({ x: f.root.position.x, z: f.root.position.z });
  return {
    fielders: Object.keys(FIELD_POS).map((pos) => at(stage.fielders[pos])),
    runners: [stage.batter, ...stage.runnerPool].filter((f) => f.root.visible).map(at),
    ball: stage.ball.group.visible ? { x: stage.ballPos.x, y: stage.ballPos.y, z: stage.ballPos.z } : null,
  };
}

export function drawRadar(canvas, park, marks) {
  const g = canvas.getContext('2d'), w = canvas.width, h = canvas.height, at = radarMap(park, w, h), u = w / 140;
  const line = (pts) => pts.forEach(([x, z], i) => (i ? g.lineTo(...at(x, z)) : g.moveTo(...at(x, z))));
  const dot = (p, r, fill, stroke) => { g.beginPath(); g.arc(...at(p.x, p.z), r * u, 0, 7); g.fillStyle = fill; g.fill(); if (stroke) { g.strokeStyle = stroke; g.lineWidth = u; g.stroke(); } };
  g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(8,14,24,0.74)'; g.fillRect(0, 0, w, h);
  // the grass inside the fence, then the infield, the foul lines and the bases
  const fence = []; for (let phi = -45; phi <= 45; phi += 5) { const d = fenceAt(park, phi).d, r = phi * Math.PI / 180; fence.push([Math.sin(r) * d, -Math.cos(r) * d]); }
  g.beginPath(); line([[0, 0], ...fence]); g.closePath(); g.fillStyle = 'rgba(70,150,70,0.45)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.5 * u; g.stroke();
  g.beginPath(); line(BASES); g.closePath(); g.fillStyle = 'rgba(190,145,95,0.75)'; g.fill();
  for (const [x, z] of BASES) { const [px, py] = at(x, z); g.fillStyle = '#fff'; g.fillRect(px - 2 * u, py - 2 * u, 4 * u, 4 * u); }
  dot({ x: 0, z: MOUND_Z }, 2, 'rgba(255,255,255,0.35)');
  for (const p of marks.fielders) dot(p, 3.6, '#4cc3ff', '#06121f');
  for (const p of marks.runners) dot(p, 3.6, '#ffd04a', '#06121f');
  // the ball grows with its height, over a mark on the ground under it
  if (marks.ball) dot(marks.ball, 2.6 + Math.min(3, marks.ball.y / 8), '#fff', '#ff5a46');
}
