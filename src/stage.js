// The people and the ball on the field, placed from the match each frame. The match decides everything; the stage only draws it:
// nine fielders, the batter in the box, up to five runners and the ball. Poses come from players.js.
import * as THREE from 'three';
import { buildFigure, dress, pose, buildBall } from './players.js';
import { FIELD_POS, POSITIONS, BASES, MOUND_Z, PLATE_Z } from './field.js';
import { SWING_LAG } from './bat.js';
import { stealAt, stealFrom, LEAD, PICK } from './steal.js';
import { buildRigFigure, dressRig, reuseRig, drivePitcher, driveBatter, driveCatcher, driveFielder, driveRunner, ghostRig } from './rigfigures.js';
import { teamById } from './teams.js';

const dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
const THROW_AT = 0.45;   // seconds after the catch that the catcher's arm starts forward
const SLIDE_FROM = 2.6;  // metres short of the base where a runner goes down
const REACH = 1.6;       // how far ahead of their feet a runner diving back reaches
const PAST = 0.7;        // how far past the bag the covering fielder stands

const TURN = 10;         // radians a second, the fastest a fielder or runner turns
const WARM = { every: 1.8, windup: 0.9, flight: 0.45 };   // seconds: a warm-up throw, its windup and its flight

// how far players grow with distance (metres from the camera, and the share added)
const FAR_FROM = 22, FAR_TO = 70, FAR_TALL = 0.55, FAR_THICK = 0.55;
// an upright phone's view of a play is small, so there a far player grows by this many times those shares
export const UPRIGHT_PLAY = 2.2;

export class Stage {
  /** `rig` is null (the old figures), or 'smooth' or 'classic': everyone on the engine's rig. `detail` is the graphics level. */
  constructor(scene, { rig = null, detail = 'standard' } = {}) {
    this.group = new THREE.Group(); scene.add(this.group);
    this.fielders = {}; this.runnerPool = []; this.runnerOf = new Map();
    POSITIONS.forEach((pos, i) => {
      const role = { P: 'pitcher', C: 'catcher' }[pos] || 'fielder', scale = pos === '1B' ? 1.04 : 1.02;
      const f = rig ? buildRigFigure(this.group, { role, build: rig, skin: pos === 'P' ? 0 : pos === 'C' ? 2 : i % 5, scale, detail, outfield: ['LF', 'CF', 'RF'].includes(pos) })
        : buildFigure({ skin: i % 5, scale: pos === 'P' || pos === '1B' ? 1.04 : 1 });
      f.pos = pos; this.fielders[pos] = f; this.group.add(f.root); const h = FIELD_POS[pos]; f.x = h[0]; f.z = h[1];
    });
    this.batter = rig ? buildRigFigure(this.group, { role: 'batter', build: rig, skin: 1 }) : buildFigure({ skin: 1, scale: 1.02 }); this.group.add(this.batter.root);
    // a play has at most three runners and the batter
    for (let i = 0; i < (rig ? 4 : 6); i++) {
      const f = rig ? buildRigFigure(this.group, { role: 'runner', build: rig, skin: (i + 2) % 5, detail }) : buildFigure({ skin: (i + 2) % 5 });
      this._show(f, false); this.runnerPool.push(f); this.group.add(f.root);
    }
    this.ball = buildBall(); this.group.add(this.ball.group);
    this.ballPos = new THREE.Vector3(0, 1, MOUND_Z); this.ballShown = false; this.ballKind = 'none';
    this.wu = null; this.follow = 0; this.activePlay = null; this.swingDone = 0; this.cheer = 0; this.warm = null;
    this.t = 0; this.teams = null; this.last = new Map();
  }
  /** Everything that moves, for the replay recorder. */
  get roots() { return [this.group]; }

  dressAll(m) {
    this.teams = { fielding: teamById(m.teams[m.fielding].id), batting: teamById(m.teams[m.batting].id) };
    const fa = m.fielding === 'away', ba = m.batting === 'away';
    for (const f of Object.values(this.fielders)) (f.isRig ? dressRig : dress)(f, this.teams.fielding, { away: fa });
    (this.batter.isRig ? dressRig : dress)(this.batter, this.teams.batting, { away: ba, batting: true });
    for (const f of this.runnerPool) (f.isRig ? dressRig : dress)(f, this.teams.batting, { away: ba, batting: true });
  }
  /** A reliever comes in: a different person, who jogs to the mound from the first or third base side. */
  newArm(m) {
    const f = this.fielders.P, left = m.fielding === 'home';   // the home bullpen is down the right side, the visitors' down the left
    const role = m.pitcher.role;
    f.x = left ? 7 : -7; f.z = MOUND_Z - 2.5; f.px = null; f.vs = 0; f.throwT = -1; f.root.position.set(f.x, 0, f.z);
    f.heading = Math.atan2(-f.x, MOUND_Z - f.z);
    if (f.isRig) { reuseRig(f, { skin: { long: 1, setup: 3, closer: 2 }[role] ?? 0 }); f.k = 0; f.k0 = undefined; f.after = 9; f.yaw = f.heading; }
    this.wu = null; this.follow = 0;
  }
  /** The pitcher's warm-up throws in the break between half innings, with nobody in the box. */
  warmUp(on) {
    this.warm = on ? { t: 0 } : null; this._show(this.batter, !on); this.ball.clearTrail(); if (!on) this.wu = null;
  }
  /** A new batter steps in. */
  newBatter(m) {
    this.activePlay = null; this.ballShown = false; this.ball.clearTrail(); this.ballKind = 'none'; this.wu = null; this.follow = 0; this.swingDone = 0; this.warm = null;
    this.toSpots();
    for (const [id, f] of [...this.runnerOf]) if (!m.g.bases.includes(id)) { this.runnerOf.delete(id); f.used = false; this._show(f, false); }
    m.g.bases.forEach((id) => { if (id) this.runnerFor(id); });
    const b = this.batter, left = m.batter.hand === 'L';
    const same = b.isRig && b.root.visible && b.mirrored === left;   // in the same box: ease from the last stance, do not pop into it
    this._show(b, true); b.mirrored = left; if (b.isRig) { b.rig.setMirror(left); b.b = 0; b.swingT = null; b.mode = ''; if (!same) b.carry.reset(); } else b.root.scale.x = left ? -1.02 : 1.02; b.x = left ? 0.82 : -0.82; b.z = 0.05; b.root.rotation.y = left ? -Math.PI / 2 : Math.PI / 2;
    b.root.position.set(b.x, 0, b.z);
  }
  /**
   * Anyone who left their spot is put back on it at once: the next delivery can start before they would have run back, and the camera
   * cuts between a play and the next pitch, so the jump is not seen.
   */
  toSpots() {
    for (const pos of POSITIONS) {
      const f = this.fielders[pos], [x, z] = FIELD_POS[pos];
      if (dist(f.x, f.z, x, z) <= 0.05) continue;
      f.x = x; f.z = z; f.px = null; f.vs = 0; f.thr = 0; f.throwT = -1; f.root.position.set(x, 0, z);
      f.heading = Math.atan2(-x, (pos === 'C' ? -10 : 0) - z); f.root.rotation.set(0, f.heading, 0);
      if (f.isRig) { reuseRig(f); f.k = 0; f.k0 = undefined; f.after = 9; f.yaw = f.heading; }
    }
  }
  /**
   * Far players are drawn taller and thicker, so a play can be followed on a small screen: nothing changes within FAR_FROM of the
   * camera, and the full size is reached FAR_TO from it. Waiting for a pitch, the pitcher, batter and catcher keep their true size,
   * so the release point and the zone stay right. `big` multiplies the growth (`UPRIGHT_PLAY` after a hit on an upright phone).
   */
  fit(eye, big = 1) {
    const P = this.fielders.P, C = this.fielders.C;
    for (const f of [...Object.values(this.fielders), this.batter, ...this.runnerPool]) {
      if (!f.isRig) continue;
      const held = !this.activePlay && (f === P || f === C || f === this.batter);
      const k = held ? 0 : Math.round(Math.max(0, Math.min(1, (f.root.position.distanceTo(eye) - FAR_FROM) / (FAR_TO - FAR_FROM))) * 50) / 50 * big;
      if (k !== (f.far || 0)) { f.far = k; f.rig.setKit({ height: f.baseScale * (1 + FAR_TALL * k), girth: 1 + FAR_THICK * k }); }
    }
  }
  /** The catcher crouches between the broadcast camera and the zone: see-through there while you aim. `rect` as in `ghostRig`. */
  ghostCatcher(rect) { const c = this.fielders.C; if (c.isRig) ghostRig(c, rect); }
  _hand(f, left) { if (f.mirrored === left) return; f.mirrored = left; if (f.isRig) f.rig.setMirror(left); else f.root.scale.x = Math.abs(f.root.scale.x) * (left ? -1 : 1); }
  _show(f, on) { if (f.isRig) f.show(on); else f.root.visible = on; }
  runnerFor(id) { let f = this.runnerOf.get(id); if (!f) { f = this.runnerPool.find((r) => !r.used) || this.runnerPool[0]; f.used = true; f.id = id; this.runnerOf.set(id, f); f.phase = 0; f.px = null; if (f.isRig) reuseRig(f); } this._show(f, true); return f; }
  onEvent(e, m) {
    if (e.type === 'half') { this.dressAll(m); }
    else if (e.type === 'batter') this.newBatter(m);
    else if (e.type === 'windup') { this.wu = { t: 0, dur: Math.max(0.2, m.timer) }; this.ball.clearTrail(); }
    else if (e.type === 'release') { this.follow = 0.55; this.ballShown = true; this.ballKind = 'pitch'; this.wu = null; }
    else if (e.type === 'hit') { this.activePlay = m.play; this.ballKind = 'play'; this.ball.clearTrail(); const r = this.runnerFor(m.batter.id); r.px = null; if (r.isRig) reuseRig(r, { skin: 1 }); }   // the batter's own skin
    else if (e.type === 'swing') { this.swingStart = m.tFlight; }
    else if (e.type === 'result' && !this.activePlay && this.ballKind === 'pitch') this.ballKind = 'glove';
  }

  _face(f, x, z, v, dt, tx, tz) {                 // heading: along the motion when moving, else toward (tx, tz)
    let want = f.heading;
    if (v > 0.9 && f.px != null) want = Math.atan2(x - f.px, z - f.pz);
    else if (tx !== undefined) want = Math.atan2(tx - x, tz - z);
    let d = want - f.heading; d = Math.atan2(Math.sin(d), Math.cos(d)); f.heading += Math.max(-TURN * dt, Math.min(TURN * dt, d * Math.min(1, dt * 12)));   // a body turns, it does not flick round
    f.root.rotation.y = f.heading;
  }
  _put(f, x, z, dt, tx, tz, mode, extra = {}) {
    const v = f.px == null || dt <= 0 ? 0 : Math.hypot(x - f.px, z - f.pz) / dt;
    f.vs = (f.vs ?? 0) + (v - (f.vs ?? 0)) * Math.min(1, dt * 10);
    f.root.position.x = x; f.root.position.z = z; this._face(f, x, z, f.vs, dt, tx, tz);
    if (f.isRig) { f.px = x; f.pz = z; f.x = x; f.z = z; ({ pitcher: drivePitcher, catcher: driveCatcher, fielder: driveFielder, runner: driveRunner })[f.role](f, this.match, { play: this.activePlay, wu: this.wu, mode, p: extra.p, dt, t: this.t, ball: this.ballPos }); return; }
    const y = f.root.position.y; pose(f, mode || (f.vs > 0.9 ? 'run' : 'ready'), { v: f.vs, dt, t: this.t, ...extra }); f.root.position.y += y * 0; f.px = x; f.pz = z; f.x = x; f.z = z;
  }

  /** Place everything for this frame. `snap` is play.js's snapshot while a ball is in play (or null). */
  update(m, snap, dt) {
    this.match = m;
    this.t += dt; if (this.wu) this.wu.t += dt; if (this.follow > 0) this.follow -= dt;
    const live = this.activePlay && snap;
    if (this.warm) { this.warm.t += dt; const t = this.warm.t % WARM.every; this.wu = t < WARM.windup ? { t, dur: WARM.windup, warm: true } : null; }
    const flight = m.phase === 'flight' || m.phase === 'windup' || m.phase === 'ready' || m.phase === 'meter' || (m.phase === 'result' && !this.activePlay);

    // fielders
    for (const pos of POSITIONS) {
      const f = this.fielders[pos], h = FIELD_POS[pos];
      // a left-handed pitcher is the same figure mirrored: throwing arm, glove and stride (the ball already leaves from that side)
      if (pos === 'P') this._hand(f, m.pitcher.hand === 'L');
      if (live) {
        const s = snap.F.find((q) => q.pos === pos);
        if (s) {
          f.vs = f.vs ?? 0; const was = f.thr || 0;
          if (s.throwing && !was) f.throwT = 0; f.thr = s.throwing ? 1 : 0; if (f.throwT >= 0) f.throwT += dt;
          const mode = s.dive ? 'dive' : f.throwT >= 0 && f.throwT < 0.4 ? 'throw' : null;
          this._put(f, s.x, s.z, dt, snap.ball.x, snap.ball.z, mode, { p: f.throwT / 0.4 });
          if (f.throwT >= 0.4) f.throwT = -1;
          continue;
        }
      }
      // otherwise the fielder is at (or walking back to) his spot
      // on a steal, one infielder goes to cover the base and the catcher throws there
      const down = m.throwDown || m.running, cover = down && pos === (down.from === 1 ? 'SS' : '3B') ? BASES[down.from + 1] : null;
      // on a throw over, the first or second base side covers the runner's own base
      const pick = m.pick && pos === (m.pick.from === 1 ? '1B' : 'SS') ? BASES[m.pick.from] : null;
      // they stand just past the bag from the runner, so the slide or the dive is not hidden behind them
      const past = (bag, from) => { const x = bag[0] - from[0], z = bag[1] - from[1], l = Math.hypot(x, z); return [bag[0] + x / l * PAST, bag[1] + z / l * PAST]; };
      const to = pick ? past(pick, BASES[(m.pick.from + 1) % 4]) : cover ? past(cover, BASES[down.from]) : h;
      let x = f.x, z = f.z; const dx = to[0] - x, dz = to[1] - z, d = Math.hypot(dx, dz);
      // they get going and pull up: the speed builds, and falls away so as to arrive at rest (quicker off the mark on a throw over)
      const top = pick ? 13 : 8, acc = pick ? 40 : 22;
      if (d > 0.05) { f.go = Math.min(top, (f.go || 0) + acc * dt, Math.sqrt(2 * acc * d)); const step = Math.min(d, f.go * dt); x += dx / d * step; z += dz / d * step; } else { x = to[0]; z = to[1]; f.go = 0; }
      let mode = d > 0.3 ? 'run' : 'ready', extra = {}, tx = 0, tz = 0;
      if (pos === 'C' && d <= 0.3) { mode = 'crouch'; tz = -10; }
      if (pos === 'P' && d <= 0.3) {
        tz = 0; mode = 'set';
        if (this.wu) { mode = 'windup'; extra = { p: this.wu.t / this.wu.dur }; }
        else if (this.follow > 0) { mode = 'windup'; extra = { p: 1.1 + (0.55 - this.follow) * 0.2 }; }
      }
      f.throwT = -1;
      if (cover && d <= 0.3) { tx = 0; tz = 0; }
      // the glove goes down as the ball gets there
      if (pick && m.pick.t > PICK.arrive - 0.15) mode = 'tag';
      if (cover && d <= 0.6 && m.throwDown && m.throwDown.t > m.throwDown.dur - 0.3) mode = 'tag';
      if (pos === 'P' && m.pick) {
        const k = m.pick.t - PICK.release + 0.25, b = BASES[m.pick.from];
        tx = b[0]; tz = b[1];
        mode = k >= 0 && k < 0.4 ? 'throw' : k >= 0.4 ? 'ready' : 'set';
        if (mode === 'throw') { f.throwT = k; extra = { p: k / 0.4 }; }
      }
      if (pos === 'C' && m.throwDown) {
        const k = m.throwDown.t - THROW_AT, b = BASES[m.throwDown.from + 1];
        if (k > -0.25) { tx = b[0]; tz = b[1]; }
        if (k >= 0 && k < 0.4) { mode = 'throw'; f.throwT = k; extra = { p: k / 0.4 }; }
      }
      this._put(f, x, z, dt, tx, tz, mode, extra);
    }

    // the batter in the box
    const b = this.batter;
    // he is left in the box for the follow-through, until the sim's batter-runner sets off
    if (live && !snap.R.some((r) => r.isBatter && r.delay > 0)) this._show(b, false);
    if (b.isRig) {
      if (b.root.visible) { b.root.position.set(b.x, 0, b.z); driveBatter(b, m, { wu: this.wu, dt, t: this.t, ball: this.ballPos }); }
    } else if (b.root.visible) {
      let mode = 'stance', p = 0;
      if (m.swung && (m.phase === 'flight' || m.phase === 'play' || m.phase === 'result')) { mode = 'swing'; p = Math.min(1.2, (m.tFlight + (live ? snap.t : 0) - m.swung.tPress) / SWING_LAG); if (m.phase === 'result') p = 1.1; }
      pose(b, mode, { p, dt, t: this.t });
      b.root.position.set(b.x, b.root.position.y, b.z);
    }

    // runners
    if (live) {
      for (const r of snap.R) {
        const f = this.runnerFor(r.id);
        if (r.state === 'out') this._show(f, r.s < 4 && snap.t - (r.outT ?? 0) < 3);
        const wait = r.isBatter && r.delay > 0 && r.s === 0;
        this._put(f, r.x, r.z, dt, r.x, r.z - 5, wait ? 'stance' : null);
        if (wait) this._show(f, false);
      }
    } else {
      this.runnerOf.forEach((f, id) => { if (!m.g.bases.includes(id) && (m.phase === 'ready' || m.phase === 'flight' || m.phase === 'windup')) this._show(f, false); });
      m.g.bases.forEach((id, base) => {
        if (!id) return;
        const f = this.runnerFor(id), bp = BASES[base + 1], nx = BASES[(base + 2) % 4];
        const dx = nx[0] - bp[0], dz = nx[1] - bp[1], dl = Math.hypot(dx, dz);
        // a runner who went on the pitch is on the way, or has arrived
        const run = m.running && m.running.id === id ? m.running : null;
        if (run) {
          const a = BASES[run.from], b = BASES[run.from + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), at = base === run.from ? len : stealAt(run), u = at / len;
          const left = len - at, slide = left < SLIDE_FROM;
          this._put(f, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, dt, b[0], b[1], slide ? 'slide' : 'ready', { p: (SLIDE_FROM - left) / SLIDE_FROM });
          return;
        }
        // the runner who could be sent takes a real lead; on a throw over they dive back to the bag
        const goer = base + 1 === stealFrom(m.g);
        let lead = goer ? LEAD[base + 1] : 1.7;
        if (m.pick && m.pick.id === id && m.pick.t > PICK.release) {
          const u = Math.min(1, (m.pick.t - PICK.release) / (PICK.arrive - PICK.release + (m.pick.out ? 0.2 : -0.05)));
          lead += (REACH - lead) * u;
          this._put(f, bp[0] + dx / dl * lead, bp[1] + dz / dl * lead, dt, bp[0], bp[1], 'diveback', { p: u });
          return;
        }
        this._put(f, bp[0] + dx / dl * lead, bp[1] + dz / dl * lead, dt, nx[0], nx[1], 'ready');
      });
    }

    // the ball
    const bl = this.ball;
    this.inGlove = false;   // a throw to a base has arrived: the screen stops marking the ball, which would hide the tag
    bl.seen.visible = !!m.pitch && !this.warm && !m.pick && !m.throwDown && (this.ballKind === 'glove' || (this.ballKind === 'pitch' && m.phase === 'flight'));   // a pitch shows through the catcher
    if (m.pick && m.pick.t > PICK.release - 0.3) {
      // in the pitcher's hand, on its way, then in the glove at the bag
      const b = BASES[m.pick.from], u = Math.max(0, Math.min(1, (m.pick.t - PICK.release) / (PICK.arrive - PICK.release)));
      const x = b[0] * u, z = MOUND_Z + (b[1] - MOUND_Z) * u, y = 1.6 - 1.2 * u + 4 * 0.5 * u * (1 - u);
      this.inGlove = u >= 1; this.ballPos.set(x, y, z); bl.set(x, y, z, 0.03); bl.group.visible = u > 0;
      if (u > 0 && u < 1) bl.pushTrail(x, y, z); else bl.clearTrail();
    } else if (m.throwDown) {
      // in the catcher's mitt, then on its way, then in the glove at the base
      const { t, dur, from } = m.throwDown, b = BASES[from + 1], u = Math.max(0, Math.min(1, (t - THROW_AT - 0.2) / (dur - THROW_AT - 0.3)));
      const x = b[0] * u, z = 0.9 + (b[1] - 0.9) * u, y = 1.2 - 0.5 * u + 4 * 1.2 * u * (1 - u);
      this.inGlove = u >= 1; this.ballPos.set(x, y, z); bl.set(x, y, z, 0.03); bl.group.visible = true;
      if (u > 0 && u < 1) bl.pushTrail(x, y, z); else bl.clearTrail();
    } else if (this.ballKind === 'pitch' && m.pitch && (m.phase === 'flight')) {
      const tg = m.pitch.tAtZ(1.05), t = Math.min(m.tFlight, tg), [x, y, z] = m.pitch.at(t);
      this.ballPos.set(x, y, z); bl.set(x, y, z, 0.03); bl.pushTrail(x, y, z); bl.group.visible = true;
    } else if (this.ballKind === 'glove' && m.pitch) {
      const [x, y, z] = m.pitch.at(m.pitch.tAtZ(1.05)); this.ballPos.set(x, y, z); bl.set(x, y, z, 0.03); bl.group.visible = true; bl.clearTrail();
    } else if (this.ballKind === 'play' && live) {
      const q = snap.ball; this.ballPos.set(q.x, q.y, q.z); bl.set(q.x, q.y, q.z, 0.03); bl.pushTrail(q.x, q.y, q.z); bl.group.visible = true;
    } else if (this.warm) {
      const u = (this.warm.t % WARM.every - WARM.windup) / WARM.flight;   // from the hand to the catcher's mitt, where it stays a moment
      const k = Math.max(0, Math.min(1, u)), x = (m.pitcher.hand === 'L' ? 0.5 : -0.5) * (1 - k), y = 1.8 - 1.2 * k, z = MOUND_Z + 1.4 + (0.9 - MOUND_Z - 1.4) * k;
      this.ballPos.set(x, y, z); bl.set(x, y, z, 0.03); bl.group.visible = u > 0 && u < 1.6;
      if (u > 0 && u < 1) bl.pushTrail(x, y, z); else bl.clearTrail();
    } else bl.group.visible = false;
  }
}
export { dist, PLATE_Z };
