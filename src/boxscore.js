// What each player did in this game, tallied from the match's events for the final graphic. Pure; it only reads.
const HITS = { single: 1, double: 2, triple: 3, homer: 4 };

export class BoxScore {
  constructor() { this.reset(); }
  reset() { this.bat = new Map(); this.arm = new Map(); this.batter = null; this.pitcher = null; }
  onEvent(e, m) {
    // who is up and who is throwing are noted at the release: by the time of the result the match may have moved on
    if (e.type === 'release') { this.batter = m.batter; this.pitcher = m.pitcher; return; }
    if (e.type === 'batter') { this.batter = m.batter; this.pitcher = m.pitcher; return; }   // an intentional walk has no release
    if (e.type !== 'result' || !this.batter) return;
    const row = (map, p, zero) => { if (!map.has(p.id)) map.set(p.id, { name: p.name, ...zero }); return map.get(p.id); };
    if (HITS[e.kind]) { const b = row(this.bat, this.batter, { hits: 0, hr: 0, bases: 0 }); b.hits++; b.bases += HITS[e.kind]; if (e.kind === 'homer') b.hr++; }
    const arm = () => row(this.arm, this.pitcher, { k: 0, bb: 0 });
    if (e.kind === 'strikeout') arm().k++;
    if (e.kind === 'walk' || e.kind === 'ibb') arm().bb++;
  }
  /** Up to two lines for the final card: the best bat and the pitcher with the most strikeouts. */
  leaders() {
    const out = [], best = (map, by) => [...map.values()].sort((a, b) => by(b) - by(a))[0];
    const b = best(this.bat, (x) => x.bases * 10 + x.hits), p = best(this.arm, (x) => x.k);
    if (b) out.push({ title: 'Top bat', name: b.name, line: `${b.hits} ${b.hits === 1 ? 'hit' : 'hits'}${b.hr ? `, ${b.hr} HR` : ''}` });
    if (p?.k) out.push({ title: 'Top arm', name: p.name, line: `${p.k} K` });
    return out;
  }
}
