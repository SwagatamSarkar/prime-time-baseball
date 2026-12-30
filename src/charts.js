// Where each pitch crossed the plate and where each batted ball came down, and the two pictures of them. Pure; it only reads.
import { fenceAt, ZONE } from './field.js';

export class ChartLog {
  constructor() { this.reset(); }
  reset() { this.pitches = []; this.hits = []; this.now = null; this.hit = null; }
  onEvent(e, m) {
    if (e.type === 'release') { this.now = { bat: m.batting, field: m.fielding, type: e.ptype }; this.hit = null; return; }
    if (!this.now) return;
    const pitch = (x, y, res) => { this.last = { ...this.now, x, y, res }; this.pitches.push(this.last); };
    const l = m.lastLoc || [0, ZONE.cy];
    if (e.type === 'take') pitch(e.x, e.y, e.strike ? 'strike' : 'ball');
    else if (e.type === 'whiff') pitch(l[0], l[1], 'whiff');
    else if (e.type === 'tip') pitch(l[0], l[1], 'foul');
    else if (e.type === 'hit') {
      pitch(l[0], l[1], 'play');
      const at = m.play?.pred?.landed || m.play?.pred?.last;
      if (at) { this.hit = { side: this.now.bat, x: at.x, z: at.z, kind: null }; this.hits.push(this.hit); }
    } else if (e.type === 'result' && this.hit && !this.hit.kind) {
      this.hit.kind = e.kind;
      if (e.kind === 'foul' && this.last) this.last.res = 'foul';
    }
  }
  batted(side) { return this.hits.filter((h) => !side || h.side === side); }
  thrown(side) { return this.pitches.filter((p) => !side || p.field === side); }
}

export const HIT_COLOR = { single: '#ffffff', double: '#5fc0ff', triple: '#5fc0ff', homer: '#ffd23f', foul: '#8b98a8' };
export const PITCH_COLOR = { strike: '#ff5d5d', whiff: '#ff5d5d', ball: '#5ddc7a', foul: '#ffd23f', play: '#5fc0ff' };
const n = (v) => Math.round(v * 10) / 10;

/** The field from above, home plate at the bottom, with a dot and a line for each batted ball. */
export function spraySvg(park, hits) {
  const arc = [];
  for (let phi = -45; phi <= 45; phi += 5) { const r = fenceAt(park, phi).d, a = phi * Math.PI / 180; arc.push(`${n(Math.sin(a) * r)} ${n(-Math.cos(a) * r)}`); }
  const balls = hits.map((h) => {
    const x = n(Math.max(-100, Math.min(100, h.x))), z = n(Math.max(-148, Math.min(12, h.z))), c = HIT_COLOR[h.kind] || '#ff7b6b';
    return `<path d="M0 0L${x} ${z}" stroke="${c}" stroke-width="0.8" opacity=".55"/><circle cx="${x}" cy="${z}" r="3" fill="${c}"/>`;
  }).join('');
  return `<svg class="spray" viewBox="-102 -152 204 168" role="img" aria-label="Spray chart: ${hits.length} batted balls"><path d="M0 0L${arc.join('L')}Z" fill="#1f5b34" stroke="#cfe8d5" stroke-width="1"/><path d="M0 0L19.4 -19.4 0 -38.8 -19.4 -19.4Z" fill="#a9763f"/>${balls}</svg>`;
}
/** The strike zone as the catcher sees it. */
export function pitchSvg(pitches) {
  const X = (x) => n(Math.max(-58, Math.min(58, x * 100))), Y = (y) => n(-Math.max(4, Math.min(168, y * 100)));
  const dots = pitches.map((p) => `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="3.6" fill="${PITCH_COLOR[p.res]}"${p.res === 'whiff' ? ' stroke="#fff" stroke-width="1.4"' : ''}/>`).join('');
  return `<svg class="pmap" viewBox="-62 -172 124 176" role="img" aria-label="Pitch map: ${pitches.length} pitches"><rect x="-62" y="-172" width="124" height="176" fill="#0b1422"/><rect x="${X(ZONE.x0)}" y="${Y(ZONE.y1)}" width="${n((ZONE.x1 - ZONE.x0) * 100)}" height="${n((ZONE.y1 - ZONE.y0) * 100)}" fill="none" stroke="#fff" stroke-width="1.2"/>${dots}</svg>`;
}
export const HIT_KEY = [['Single', HIT_COLOR.single], ['Extra base', HIT_COLOR.double], ['Home run', HIT_COLOR.homer], ['Out', '#ff7b6b'], ['Foul', HIT_COLOR.foul]];
export const PITCH_KEY = [['Strike', PITCH_COLOR.strike], ['Ball', PITCH_COLOR.ball], ['Foul', PITCH_COLOR.foul], ['In play', PITCH_COLOR.play]];
