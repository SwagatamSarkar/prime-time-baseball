// What a side may do before the next pitch, for buttons and the computer opponent. Pure.
import { fieldingSide, battingSide, MAX_THROWS_OVER } from './state.js';
import { canSteal } from './advance.js';
import { canChangePitcher } from './bench.js';

export function legalActions(g) {
  if (g.over) return [];
  const list = [];
  for (const from of [1, 2, 3]) if (canSteal(g, from)) list.push({ type: 'steal', side: battingSide(g), from });
  list.push({ type: 'bunt', side: battingSide(g) }, { type: 'pinchHit', side: battingSide(g) });
  g.bases.forEach((id, i) => { if (id) list.push({ type: 'pinchRun', side: battingSide(g), outId: id, from: i + 1 }); });
  list.push({ type: 'intentionalWalk', side: fieldingSide(g) });
  g.bases.forEach((id, i) => { if (id && g.throwsOver < MAX_THROWS_OVER) list.push({ type: 'pickoff', side: fieldingSide(g), from: i + 1 }); });
  if (canChangePitcher(g, fieldingSide(g))) list.push({ type: 'changePitcher', side: fieldingSide(g) });
  return list;
}
