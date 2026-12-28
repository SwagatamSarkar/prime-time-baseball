// Runners. `runners` are { base, state, isBatter }: `base` is the last base reached, `state` includes 'out' and 'scored'.

/** Must this runner advance, so that touching the next base with the ball puts them out? */
export function isForced(runners, r) {
  if (r.state === 'out' || r.state === 'scored') return false;
  if (r.isBatter && r.base === 0) return true;
  for (let k = 0; k < r.base; k++) if (!runners.some((o) => o !== r && o.state !== 'out' && o.state !== 'scored' && Math.round(o.base) === k && (k > 0 || o.isBatter))) return false;
  return !r.isBatter || r.base === 0;
}
