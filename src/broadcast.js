// The TV graphics: score bug, count, bases, batter and pitcher cards, the pitch tracker, the replay tag, bumpers and the
// play-by-play caption. Plain DOM; nothing here touches the sim. `statLine` turns a player's ratings into a believable stat line.
import { esc } from '@prime-time/engine/core/esc.js';
import { teamName } from './teams.js';
import { PITCH_TYPES } from './pitch.js';
import * as R from './rules/index.js';

const rate = (v, lo, hi) => lo + (hi - lo) * v;
const dot3 = (n) => n.toFixed(3).replace(/^0/, '');
/** Season-style numbers from ratings (invented, stable for a player). */
export function statLine(p) {
  if (p.pos === 'P') { const era = rate(1 - (0.5 * p.control + 0.5 * p.movement), 2.1, 5.6); return `${p.hand}HP · ${Math.round(rate(p.velocity, 87, 99))} mph · ERA ${era.toFixed(2)}`; }
  const avg = 0.19 + 0.13 * p.contact + 0.03 * p.eye, hr = Math.round(4 + p.power * 38), sb = Math.round(p.speed * 28);
  return `${p.pos} · ${p.hand === 'L' ? 'bats L' : 'bats R'} · AVG ${dot3(avg)} · HR ${hr} · SB ${sb}`;
}
export const pitchName = (t) => (PITCH_TYPES[t] ? PITCH_TYPES[t].name : t);

const SAY = {
  strike: ['Strike.', 'Right down the middle.', 'He paints the corner.', 'Called strike.'],
  ball: ['Ball.', 'Just off the plate.', 'He missed his spot.', 'Low and away.'],
  whiff: ['Swing and a miss!', 'He swung through it.', 'Way out in front.', 'Fooled him completely.'],
  foul: ['Fouled back.', 'Just foul.', 'Fouled off.'],
  single: ['A base hit!', 'Dropped in for a single.', 'He finds a hole.'],
  double: ['Into the gap! That will be a double.', 'Off the wall, and he is in with a double.'],
  triple: ['He is going to try for three... and he gets it!', 'A triple!'],
  homer: ['Gone! That ball is gone!', 'See you later! A home run!', 'High, deep, and out of here!'],
  out: ['And that one is caught.', 'Fielded, and an easy out.', 'Routine play, one away.'],
  strikeout: ['Strike three! He is out!', 'Punched out!', 'Sits him down.'],
  walk: ['Ball four. He takes his base.', 'He draws the walk.'],
  dp: ['Around the horn... a double play!', 'Two for the price of one!'],
  error: ['Booted! And everyone is safe.', 'That is going to be an error.'],
  fc: ['Fielder\'s choice, the lead runner is out.'],
  hbp: ['He is hit by the pitch. Take your base.'],
  ibb: ['They want no part of him. Intentional walk.'],
  droppedThird: ['It got away from the catcher, and he beats it to first!'],
  stolenBase: ['He takes off... and he is in there!', 'Safe! He steals it.'],
  bunt: ['Squares to bunt...', 'He shows bunt.'],
  pickoff: ['Picked off! They caught him napping.', 'Snap throw, and he is out!'],
  caughtStealing: ['The throw has him! Caught stealing.', 'Gunned down.'],
  foulout: ['Popped up and caught in foul ground.'],
};
export const say = (k, rnd = Math.random) => { const a = SAY[k] || SAY.out; return a[Math.floor(rnd() * a.length)]; };

export class Broadcast {
  constructor($) {
    this.$ = $; this.bannerT = 0; this.capT = 0; this.lowerT = 0; this.dots = []; this.flip = false; this.speech = false; this.lastCap = '';
    this.zone = $('tracker'); this.zg = this.zone.getContext ? this.zone.getContext('2d') : null;
  }
  setSpeech(on) { this.speech = !!on && typeof speechSynthesis !== 'undefined'; }
  speak(text) { if (!this.speech || !text) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.rate = 1.05; u.pitch = 0.9; u.volume = 0.8; speechSynthesis.speak(u); } catch { /* no speech here */ } }

  // ------------------------------------------------------------ the score bug
  bug(m, mood = null) {
    const g = m.g, a = m.teams.away, h = m.teams.home, bat = m.batting;
    const row = (t, side) => `<div class="tm ${bat === side ? 'at' : ''}"><i style="background:#${t.colors.primary.toString(16).padStart(6, '0')};border-color:#${t.colors.secondary.toString(16).padStart(6, '0')}"></i><b>${esc(t.abbr)}</b><span>${g.score[side]}</span></div>`;
    const dots = (n, max, cls) => Array.from({ length: max }, (_, i) => `<u class="${cls} ${i < n ? 'on' : ''}"></u>`).join('');
    const b = g.bases, on = (i) => (b[i] ? 'on' : '');
    const tag = R.halfLabel(g).replace('Top', '▲').replace('Bottom', '▼');
    this.$('bug').innerHTML = `${row(a, 'away')}${row(h, 'home')}
      <div class="mid"><div class="inn">${esc(tag)}</div>
      <svg viewBox="0 0 40 34" class="dia"><rect class="bs ${on(1)}" x="22" y="12" width="9" height="9" transform="rotate(45 26.5 16.5)"/><rect class="bs ${on(1) ? 'on' : ''}" x="0" y="0" width="0" height="0"/><rect class="bs ${on(1) && false ? '' : ''}" x="0" y="0" width="0" height="0"/><rect class="bs ${b[1] ? 'on' : ''}" x="15.5" y="3" width="9" height="9" transform="rotate(45 20 7.5)"/><rect class="bs ${b[2] ? 'on' : ''}" x="4" y="12" width="9" height="9" transform="rotate(45 8.5 16.5)"/></svg>
      <div class="cnt"><span>${g.balls}-${g.strikes}</span><span class="outs">${dots(g.outs, 2, 'o')}</span></div></div>`;
    if (mood) this.situation(m, mood);
    // bases are drawn above: 1B on the right, 2B on top, 3B on the left (b[0] is first)
    this.$('bug').querySelector('.dia').innerHTML = `<rect class="bs ${b[1] ? 'on' : ''}" x="15.5" y="3" width="9" height="9" transform="rotate(45 20 7.5)"/><rect class="bs ${b[0] ? 'on' : ''}" x="26" y="14" width="9" height="9" transform="rotate(45 30.5 18.5)"/><rect class="bs ${b[2] ? 'on' : ''}" x="5" y="14" width="9" height="9" transform="rotate(45 9.5 18.5)"/>`;
    const wp = R.winProbability(g), hw = Math.round(wp * 100);
    this.$('wp').innerHTML = `<small>Win probability</small><div class="wpbar"><i style="width:${100 - hw}%;background:#${a.colors.primary.toString(16).padStart(6, '0')}"></i><i style="width:${hw}%;background:#${h.colors.primary.toString(16).padStart(6, '0')}"></i></div><div class="wpt"><span>${esc(a.abbr)} ${100 - hw}%</span><span>${esc(h.abbr)} ${hw}%</span></div>`;
  }
  /** The bottom row of the score bug: who has the momentum, and how tense it is. */
  situation(m, { pressure, momentum }) {
    const hex = (t) => '#' + t.colors.secondary.toString(16).padStart(6, '0'), side = momentum >= 0 ? 'home' : 'away', t = m.teams[side];
    const size = Math.round(Math.abs(momentum) * 50), has = size >= 6;
    this.$('bug').insertAdjacentHTML('beforeend', `<div class="situ p${pressure.level}">
      <span class="who">${has ? esc(t.abbr) : 'Even'}</span><span class="mo" title="Momentum"><i style="${side === 'home' ? 'left' : 'right'}:50%;width:${has ? size : 0}%;background:${hex(t)}"></i></span>
      <span class="pr" title="Pressure">${[0, 1, 2].map((i) => `<u class="${i < pressure.level ? 'on' : ''}"></u>`).join('')}<b>${pressure.label}</b></span></div>`);
  }
  linescore(m) {
    const g = m.g, n = Math.max(g.innings, g.line.away.length, g.line.home.length), cols = Array.from({ length: n }, (_, i) => i + 1);
    const cell = (side, i) => (g.line[side][i] ?? (i < g.line[side].length ? 0 : '')) ;
    const row = (side) => `<tr><th>${esc(m.teams[side].abbr)}</th>${cols.map((c, i) => `<td>${cell(side, i)}</td>`).join('')}<td class="rhe">${g.score[side]}</td><td class="rhe">${g.hits[side]}</td><td class="rhe">${g.errors[side]}</td></tr>`;
    return `<table class="line"><tr><th></th>${cols.map((c) => `<th>${c}</th>`).join('')}<th>R</th><th>H</th><th>E</th></tr>${row('away')}${row('home')}</table>`;
  }

  // ------------------------------------------------------------ cards
  lower(html, ms = 4200) { const el = this.$('lower'); el.innerHTML = html; el.classList.add('show'); clearTimeout(this.lowerT); this.lowerT = setTimeout(() => el.classList.remove('show'), ms); }
  batterCard(m) {
    const b = m.batter, t = m.teams[m.batting], order = R.batterIndex(m.g) + 1;
    this.lower(`<div class="chip" style="background:#${t.colors.primary.toString(16).padStart(6, '0')}">${esc(t.abbr)}</div><div><b>#${b.num} ${esc(b.name)}</b><span>${esc(statLine(b))}</span></div><em>${order}${['th','st','nd','rd'][order] || 'th'} in the order</em>`);
  }
  pitcherCard(m, ms = 4200) {
    const p = m.pitcher, t = m.teams[m.fielding];
    this.lower(`<div class="chip" style="background:#${t.colors.primary.toString(16).padStart(6, '0')}">${esc(t.abbr)}</div><div><b>#${p.num} ${esc(p.name)}</b><span>${esc(statLine(p))}</span></div><em>Pitch count ${m.stats.pitches[m.fielding]}</em>`, ms);
  }
  banner(text, kind = '', ms = 1700) {
    const el = this.$('banner'); el.className = 'show ' + kind; el.innerHTML = `<span>${esc(text)}</span>`; clearTimeout(this.bannerT); this.bannerT = setTimeout(() => { el.className = ''; }, ms);
  }
  caption(text, ms = 3200) {
    if (!text || text === this.lastCap && this.capT) return; this.lastCap = text;
    const el = this.$('cap'); el.textContent = text; el.classList.add('show'); clearTimeout(this.capT); this.capT = setTimeout(() => { el.classList.remove('show'); this.lastCap = ''; this.capT = 0; }, ms);
    this.speak(text);
  }
  bumper(html, ms = 2600, cls = '') { const el = this.$('bumper'); el.className = 'show ' + cls; el.innerHTML = html; clearTimeout(this._bt); if (ms > 0) this._bt = setTimeout(() => this.hideBumper(), ms); }
  hideBumper() { this.$('bumper').className = ''; }
  replayTag(on, text = 'REPLAY') { const el = this.$('rtag'); el.textContent = text; el.className = on ? 'show' : ''; this.$('wipe').className = on ? 'go' : 'go'; setTimeout(() => { this.$('wipe').className = ''; }, 520); }

  hideBanner() { clearTimeout(this.bannerT); this.$('banner').className = ''; }

  // ------------------------------------------------------------ the pitch tracker (K-zone)
  clearDots() { this.dots.length = 0; this.drawZone(); }
  addDot(x, y, strike, type) { this.dots.push({ x, y, strike, type }); this.drawZone(); }
  drawZone(live) {
    const g = this.zg; if (!g) return; const c = this.zone, W = c.width, H = c.height;
    g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(8,14,24,0.74)'; g.fillRect(0, 0, W, H);
    const cx = W / 2, sx = W / 1.5, X = (x) => cx + (this.flip ? -x : x) * sx, Y = (y) => H - 14 - (y - 0.15) * ((H - 28) / 1.55);
    g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 2; g.strokeRect(cx - 0.253 * sx, Y(1.14), 0.506 * sx, (1.14 - 0.46) * ((H - 28) / 1.55));
    g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 1; for (const k of [1 / 3, 2 / 3]) { g.beginPath(); g.moveTo(X(-0.253 + 0.506 * k), Y(1.14)); g.lineTo(X(-0.253 + 0.506 * k), Y(0.46)); g.moveTo(X(-0.253), Y(0.46 + 0.68 * k)); g.lineTo(X(0.253), Y(0.46 + 0.68 * k)); g.stroke(); }
    g.beginPath(); g.moveTo(X(-0.22), Y(0.12)); g.lineTo(X(0.22), Y(0.12)); g.strokeStyle = 'rgba(255,255,255,0.5)'; g.stroke();
    this.dots.slice(-8).forEach((d, i, a) => { const k = (i + 1) / a.length; g.beginPath(); g.arc(X(d.x), Y(d.y), 6 + 2 * k, 0, 7); g.fillStyle = d.strike ? `rgba(255,86,70,${0.35 + 0.65 * k})` : `rgba(90,200,255,${0.35 + 0.65 * k})`; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = i === a.length - 1 ? 2 : 0.6; g.stroke(); });
    if (live) { g.beginPath(); g.arc(X(live[0]), Y(live[1]), 9, 0, 7); g.strokeStyle = '#ffd04a'; g.lineWidth = 2; g.stroke(); }
  }
  pitchInfo(mph, name) { this.$('pinfo').innerHTML = `<b>${mph}</b><small>MPH</small><span>${esc(name)}</span>`; this.$('pinfo').classList.add('show'); }
  hidePitchInfo() { this.$('pinfo').classList.remove('show'); }
  teamLine(t) { return esc(teamName(t)); }
}
